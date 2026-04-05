import { NextRequest, NextResponse } from 'next/server';

const EMAIL_RE = /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/g;
const PHONE_RE = /(?:\+?\d{1,4}[\s\-.]?)?\(?\d{1,4}\)?[\s\-.]?\d{1,4}[\s\-.]?\d{1,9}/g;
const SOCIAL_RE = /https?:\/\/(?:www\.)?(?:twitter|x|facebook|instagram|linkedin|youtube|github|tiktok)\.com\/[^\s"'<>)]+/gi;
const URL_RE = /https?:\/\/[^\s"'<>)]+/gi;

function unique(arr: string[]): string[] {
  return Array.from(new Set(arr.map(s => s.trim()).filter(Boolean)));
}

function cleanPhone(raw: string[]): string[] {
  return unique(raw.filter(p => { const d = p.replace(/\D/g, ''); return d.length >= 7 && d.length <= 15; }));
}

interface TranscriptSegment {
  text: string;
  offset: number;
  duration: number;
}

// Parse SRT format
function parseSRT(content: string): TranscriptSegment[] {
  const segments: TranscriptSegment[] = [];
  const blocks = content.trim().split(/\n\s*\n/);

  for (const block of blocks) {
    const lines = block.trim().split('\n');
    if (lines.length < 2) continue;

    // Find the timestamp line (contains -->)
    const tsLine = lines.find(l => l.includes('-->'));
    if (!tsLine) continue;

    const [startStr, endStr] = tsLine.split('-->').map(s => s.trim());
    const startMs = parseTimestamp(startStr);
    const endMs = parseTimestamp(endStr);

    // Text is everything after the timestamp line
    const tsIndex = lines.indexOf(tsLine);
    const text = lines.slice(tsIndex + 1).join(' ').replace(/<[^>]*>/g, '').trim();
    if (text) {
      segments.push({ text, offset: startMs, duration: endMs - startMs });
    }
  }
  return segments;
}

// Parse VTT format
function parseVTT(content: string): TranscriptSegment[] {
  // Remove WEBVTT header and metadata
  const cleaned = content.replace(/^WEBVTT[\s\S]*?\n\n/, '').trim();
  return parseSRT(cleaned);
}

function parseTimestamp(ts: string): number {
  // Handles HH:MM:SS,mmm or HH:MM:SS.mmm or MM:SS,mmm or MM:SS.mmm
  const parts = ts.replace(',', '.').split(':');
  let hours = 0, minutes = 0, seconds = 0;

  if (parts.length === 3) {
    hours = parseInt(parts[0]) || 0;
    minutes = parseInt(parts[1]) || 0;
    seconds = parseFloat(parts[2]) || 0;
  } else if (parts.length === 2) {
    minutes = parseInt(parts[0]) || 0;
    seconds = parseFloat(parts[1]) || 0;
  }

  return Math.round((hours * 3600 + minutes * 60 + seconds) * 1000);
}

// Parse plain text as transcript (split into chunks)
function parseTextAsTranscript(content: string): TranscriptSegment[] {
  const segments: TranscriptSegment[] = [];
  const sentences = content.replace(/([.?!])\s+/g, '$1|SPLIT|').split('|SPLIT|').filter(s => s.trim().length > 5);

  let offset = 0;
  for (const sentence of sentences) {
    const words = sentence.trim().split(/\s+/).length;
    const duration = words * 400; // ~150 words per minute
    segments.push({ text: sentence.trim(), offset, duration });
    offset += duration;
  }
  return segments;
}

// ─── Lyrics lookup ───────────────────────────────────────────────────────────
async function fetchLyrics(title: string, artist: string): Promise<string | null> {
  // Try lyrics.ovh free API
  try {
    const res = await fetch(`https://api.lyrics.ovh/v1/${encodeURIComponent(artist)}/${encodeURIComponent(title)}`, {
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.lyrics && data.lyrics.trim().length > 50) {
        return data.lyrics.trim();
      }
    }
  } catch { /* timeout or error */ }

  // Try with cleaned title (remove parenthetical info, bitrate, website names)
  const cleanTitle = title
    .replace(/[-_]\d+$/, '')                     // Remove bitrate suffix like _128
    .replace(/\(.*?\)/g, '')                      // Remove parenthetical
    .replace(/\[.*?\]/g, '')                      // Remove brackets
    .replace(/(PagalWorld|Mp3|Songs?|Download).*$/i, '')  // Remove website names
    .replace(/[-_]/g, ' ')
    .trim();

  const cleanArtist = artist.split(',')[0].trim(); // Use first artist only

  if (cleanTitle !== title || cleanArtist !== artist) {
    try {
      const res = await fetch(`https://api.lyrics.ovh/v1/${encodeURIComponent(cleanArtist)}/${encodeURIComponent(cleanTitle)}`, {
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.lyrics && data.lyrics.trim().length > 50) {
          return data.lyrics.trim();
        }
      }
    } catch { /* timeout or error */ }
  }

  return null;
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    const fileName = file.name.toLowerCase();
    const fileSize = file.size;
    const fileType = file.type || '';

    // Detect audio/video binary files
    const isAudioVideo = fileType.startsWith('audio/') || fileType.startsWith('video/')
      || /\.(mp3|wav|mp4|mkv|avi|webm|ogg|flac|aac|m4a|wma|mov|wmv|opus|m4v|3gp)$/.test(fileName);

    if (isAudioVideo) {
      // Extract ID3/metadata from binary audio/video files
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      const raw = new TextDecoder('latin1').decode(bytes.slice(0, Math.min(4096, bytes.length)));

      // Parse ID3v2 tags
      let title = '', artist = '', album = '', year = '';
      const id3Fields = [
        { tag: 'TIT2', field: 'title' },
        { tag: 'TPE1', field: 'artist' },
        { tag: 'TALB', field: 'album' },
        { tag: 'TYER', field: 'year' },
        { tag: 'TDRC', field: 'year' },
      ];
      for (const { tag, field } of id3Fields) {
        const idx = raw.indexOf(tag);
        if (idx >= 0) {
          // ID3v2 frame: TAG(4) + SIZE(4) + FLAGS(2) + encoding(1) + text
          const textStart = idx + tag.length + 7;
          const textEnd = raw.indexOf('\x00', textStart + 1);
          const value = raw.slice(textStart, textEnd > textStart ? Math.min(textEnd, textStart + 200) : textStart + 200)
            .replace(/[\x00-\x1F\x7F-\x9F]/g, '').trim();
          if (value && value.length > 1) {
            if (field === 'title') title = value;
            else if (field === 'artist') artist = value;
            else if (field === 'album') album = value;
            else if (field === 'year') year = value;
          }
        }
      }

      // Also try ID3v1 (last 128 bytes)
      if (!title && bytes.length > 128) {
        const tail = new TextDecoder('latin1').decode(bytes.slice(bytes.length - 128));
        if (tail.startsWith('TAG')) {
          title = title || tail.slice(3, 33).replace(/\x00/g, '').trim();
          artist = artist || tail.slice(33, 63).replace(/\x00/g, '').trim();
          album = album || tail.slice(63, 93).replace(/\x00/g, '').trim();
          year = year || tail.slice(93, 97).replace(/\x00/g, '').trim();
        }
      }

      const ext = fileName.split('.').pop() || 'unknown';
      const displayTitle = title || file.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' ');

      const info: string[] = [];
      if (title) info.push(`Title: ${title}`);
      if (artist) info.push(`Artist: ${artist}`);
      if (album) info.push(`Album: ${album}`);
      if (year) info.push(`Year: ${year}`);
      info.push(`Format: ${ext.toUpperCase()}`);
      info.push(`Size: ${(fileSize / (1024 * 1024)).toFixed(2)} MB`);

      // Fetch lyrics online using title and artist from ID3 tags
      let lyrics: string | null = null;
      if (title || artist) {
        const searchTitle = title || file.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' ');
        const searchArtist = artist || '';
        lyrics = await fetchLyrics(searchTitle, searchArtist);
      }

      const hasLyrics = !!lyrics;
      const lyricsWordCount = lyrics ? lyrics.split(/\s+/).length : 0;

      // Build transcript segments from lyrics
      let lyricsSegments: TranscriptSegment[] = [];
      if (lyrics) {
        // Build line-by-line segments from lyrics text
        const lines = lyrics.split('\n').filter(l => l.trim());
        let offset = 0;
        for (const line of lines) {
          const words = line.trim().split(/\s+/).length;
          const duration = words * 500;
          lyricsSegments.push({ text: line.trim(), offset, duration });
          offset += duration;
        }
      }

      // Key topics from lyrics
      const lyricsTopics: string[] = [];
      if (lyrics) {
        const stopWords = new Set(['the','a','an','is','are','was','were','be','been','have','has','had','do','does','did','will','would','could','should','may','might','can','to','of','in','for','on','with','at','by','from','as','into','through','during','before','after','between','out','off','over','under','again','then','once','here','there','when','where','why','how','all','both','each','few','more','most','other','some','such','no','not','only','own','same','so','than','too','very','just','because','but','and','or','if','that','this','it','its','i','me','my','you','your','he','him','his','she','her','we','our','they','them','their','what','which','who','about','up','down','get','got','go','like','also','one','know','think','want','see','make','take']);
        const wf: Record<string, number> = {};
        lyrics.toLowerCase().replace(/[^a-zA-Z\s]/g, '').split(/\s+/).forEach(w => {
          if (w.length > 2 && !stopWords.has(w)) wf[w] = (wf[w] || 0) + 1;
        });
        lyricsTopics.push(...Object.entries(wf).sort((a, b) => b[1] - a[1]).slice(0, 20).map(([w, c]) => `${w} (${c})`));
      }

      return NextResponse.json({
        source_type: 'media_file',
        url: `file://${file.name}`,
        emails: [],
        phone_numbers: [],
        names: [],
        addresses: [],
        social_links: [],
        links: [],
        images: [],
        meta: {
          filename: file.name,
          format: ext.toUpperCase(),
          size: `${(fileSize / (1024 * 1024)).toFixed(2)} MB`,
          ...(title && { title }),
          ...(artist && { artist }),
          ...(album && { album }),
          ...(year && { year }),
          ...(hasLyrics && { lyrics_found: 'Yes' }),
        },
        headings: [],
        summary: `${displayTitle}${artist ? ` by ${artist}` : ''}${album ? ` — ${album}` : ''}. ${ext.toUpperCase()} file, ${(fileSize / (1024 * 1024)).toFixed(2)} MB.${hasLyrics ? ` Lyrics found (${lyricsWordCount} words).` : ''}`,
        important_information: info,
        transcript: lyricsSegments,
        transcript_text: lyrics || '',
        content_summary: hasLyrics
          ? [
              `Song: ${displayTitle}${artist ? ` by ${artist}` : ''}`,
              album ? `Album: ${album}` : '',
              `Lyrics: ${lyricsWordCount} words found`,
              '',
              '── LYRICS PREVIEW ──',
              lyrics!.split('\n').slice(0, 10).join('\n'),
              lyrics!.split('\n').length > 10 ? '...' : '',
            ].filter(Boolean).join('\n')
          : [
              `This is an ${ext.toUpperCase()} audio/video file.`,
              '',
              ...info,
              '',
              'Lyrics could not be found online for this song.',
              'Possible reasons:',
              '• Song title/artist not recognized from file metadata',
              '• Lyrics not available in the online database',
              '',
              'Tips:',
              '1. Rename the file to "Artist - Song Title.mp3" and re-upload',
              '2. Upload a subtitle file (.srt/.vtt) with the lyrics',
            ].join('\n'),
        key_topics: lyricsTopics,
        document_text: [
          `FILE: ${file.name}`,
          `TYPE: ${ext.toUpperCase()} ${fileType.startsWith('audio/') ? 'Audio' : 'Video'} File`,
          `SIZE: ${(fileSize / (1024 * 1024)).toFixed(2)} MB`,
          '',
          '── METADATA ─────────────────────────────────',
          '',
          ...info,
          '',
          ...(hasLyrics ? [
            '── SONG LYRICS ──────────────────────────────',
            '',
            lyrics!,
          ] : [
            'Lyrics not found. Upload a subtitle file (.srt, .vtt) for lyrics.',
          ]),
        ].join('\n'),
        media_info: {
          title: displayTitle,
          channel: artist || ext.toUpperCase() + ' file',
          duration: 'N/A',
          word_count: lyricsWordCount,
          language: 'auto',
        },
      });
    }

    // Text-based files (SRT, VTT, TXT, JSON)
    let content = '';
    try {
      const buffer = await file.arrayBuffer();
      content = new TextDecoder('utf-8').decode(buffer);
    } catch {
      return NextResponse.json({ error: 'Could not read file.' }, { status: 400 });
    }

    if (!content.trim()) {
      return NextResponse.json({ error: 'File is empty.' }, { status: 400 });
    }

    // Parse transcript based on file type
    let segments: TranscriptSegment[] = [];
    let format = 'text';

    if (fileName.endsWith('.srt')) {
      segments = parseSRT(content);
      format = 'SRT';
    } else if (fileName.endsWith('.vtt')) {
      segments = parseVTT(content);
      format = 'VTT';
    } else if (fileName.endsWith('.json')) {
      try {
        const json = JSON.parse(content);
        if (Array.isArray(json)) {
          segments = json.map((s: { text?: string; offset?: number; duration?: number; start?: number; end?: number }) => ({
            text: s.text || '',
            offset: s.offset || s.start || 0,
            duration: s.duration || ((s.end || 0) - (s.start || 0)) || 1000,
          })).filter((s: TranscriptSegment) => s.text.trim());
        }
        format = 'JSON';
      } catch {
        segments = parseTextAsTranscript(content);
      }
    } else {
      // Plain text, markdown, etc.
      segments = parseTextAsTranscript(content);
      format = 'Text';
    }

    const transcriptText = segments.map(s => s.text).join(' ');
    const wordCount = transcriptText.split(/\s+/).length;

    // Calculate duration
    const lastSeg = segments[segments.length - 1];
    const durationMs = lastSeg ? lastSeg.offset + lastSeg.duration : 0;
    const durationSec = Math.round(durationMs / 1000);
    const durationMin = Math.floor(durationSec / 60);
    const durationRemSec = durationSec % 60;

    // Extract data from transcript
    const emails = unique(transcriptText.match(EMAIL_RE) || []);
    const phoneNumbers = cleanPhone(transcriptText.match(PHONE_RE) || []);
    const socialLinks = unique(transcriptText.match(SOCIAL_RE) || []);
    const urls = unique(transcriptText.match(URL_RE) || []);
    const links = urls.map(u => ({ text: u, href: u }));

    // Key topics
    const stopWords = new Set(['the','a','an','is','are','was','were','be','been','have','has','had','do','does','did','will','would','could','should','may','might','can','to','of','in','for','on','with','at','by','from','as','into','through','during','before','after','between','out','off','over','under','again','then','once','here','there','when','where','why','how','all','both','each','few','more','most','other','some','such','no','not','only','own','same','so','than','too','very','just','because','but','and','or','if','that','this','it','its','i','me','my','you','your','he','him','his','she','her','we','our','they','them','their','what','which','who','about','up','down','get','got','go','like','also','one','two','know','think','want','see','make','take','really','something','thing','much','many','well','even','back','still','way','time','people','right','now','say','said','new','us','use']);
    const wordFreq: Record<string, number> = {};
    transcriptText.toLowerCase().replace(/[^a-zA-Z\s]/g, '').split(/\s+/).forEach(w => {
      if (w.length > 3 && !stopWords.has(w)) wordFreq[w] = (wordFreq[w] || 0) + 1;
    });
    const keyTopics = Object.entries(wordFreq).sort((a, b) => b[1] - a[1]).slice(0, 20).map(([word, count]) => `${word} (${count})`);

    // Build content summary
    const sentences = transcriptText.replace(/([.?!])\s+/g, '$1|').split('|').filter(s => s.trim().length > 20);
    const contentSummary = [
      `Uploaded ${format} file: ${file.name} (${(fileSize / 1024).toFixed(1)} KB)`,
      `Contains ${wordCount} words across ${segments.length} segments.`,
      durationMs > 0 ? `Estimated duration: ${durationMin}m ${durationRemSec}s` : '',
      '',
      sentences.length > 0 ? `Opening: ${sentences.slice(0, 3).join(' ').slice(0, 300)}` : '',
      sentences.length > 5 ? `Middle: ${sentences.slice(Math.floor(sentences.length / 2), Math.floor(sentences.length / 2) + 2).join(' ').slice(0, 300)}` : '',
      sentences.length > 3 ? `Closing: ${sentences.slice(-2).join(' ').slice(0, 300)}` : '',
    ].filter(Boolean).join('\n');

    // Build document text
    const docParts = [
      `FILE: ${file.name}`,
      `FORMAT: ${format}`,
      `SIZE: ${(fileSize / 1024).toFixed(1)} KB`,
      `WORDS: ${wordCount}`,
      `SEGMENTS: ${segments.length}`,
      durationMs > 0 ? `DURATION: ${durationMin}m ${durationRemSec}s` : '',
      '',
      '── FULL TRANSCRIPT ──────────────────────────',
      '',
    ];

    // Build paragraphs
    let currentPara = '';
    for (const seg of segments) {
      currentPara += (currentPara ? ' ' : '') + seg.text.trim();
      if (currentPara.split(/\s+/).length > 100) {
        docParts.push(currentPara);
        docParts.push('');
        currentPara = '';
      }
    }
    if (currentPara) docParts.push(currentPara);

    return NextResponse.json({
      source_type: 'media_file',
      url: `file://${file.name}`,
      emails,
      phone_numbers: phoneNumbers,
      names: [],
      addresses: [],
      social_links: socialLinks,
      links,
      images: [],
      meta: { filename: file.name, format, size: `${(fileSize / 1024).toFixed(1)} KB`, words: String(wordCount), segments: String(segments.length) },
      headings: [],
      summary: `${file.name}: ${wordCount} words, ${segments.length} segments${durationMs > 0 ? `, duration: ${durationMin}m ${durationRemSec}s` : ''}.`,
      important_information: [],
      transcript: segments,
      transcript_text: transcriptText,
      content_summary: contentSummary,
      key_topics: keyTopics,
      document_text: docParts.filter(Boolean).join('\n'),
      media_info: {
        title: file.name,
        channel: format + ' file',
        duration: durationMs > 0 ? `${durationMin}m ${durationRemSec}s` : 'N/A',
        word_count: wordCount,
        language: 'auto',
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
