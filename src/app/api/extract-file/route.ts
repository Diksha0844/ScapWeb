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

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    const fileName = file.name;
    const fileType = file.type;
    const fileSize = file.size;

    // Read file content as text
    let text = '';
    try {
      const buffer = await file.arrayBuffer();
      text = new TextDecoder('utf-8').decode(buffer);
    } catch {
      return NextResponse.json({ error: 'Could not read file content. Only text-based files are supported.' }, { status: 400 });
    }

    if (!text.trim()) {
      return NextResponse.json({ error: 'File appears to be empty or binary.' }, { status: 400 });
    }

    // Extract data from the text
    const emails = unique(text.match(EMAIL_RE) || []);
    const phoneNumbers = cleanPhone(text.match(PHONE_RE) || []);
    const socialLinks = unique(text.match(SOCIAL_RE) || []);
    const urls = unique(text.match(URL_RE) || []);
    const links = urls.map(u => ({ text: u, href: u })).slice(0, 200);

    // Extract headings (markdown-style or caps lines)
    const headings: string[] = [];
    const lines = text.split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('#')) {
        headings.push(trimmed.replace(/^#+\s*/, ''));
      } else if (trimmed.length > 10 && trimmed.length < 100 && trimmed === trimmed.toUpperCase() && /[A-Z]/.test(trimmed)) {
        headings.push(trimmed);
      }
    }

    // Generate content summary
    const wordCount = text.split(/\s+/).length;
    const sentences = text.replace(/([.?!])\s+/g, '$1|').split('|').filter(s => s.trim().length > 20);
    const topSentences = sentences.slice(0, 5).map(s => s.trim().slice(0, 300));

    const contentSummary = [
      `File: ${fileName} (${(fileSize / 1024).toFixed(1)} KB, ${fileType || 'text'})`,
      `Contains approximately ${wordCount} words across ${lines.length} lines.`,
      '',
      topSentences.length ? 'Key excerpts:' : '',
      ...topSentences,
    ].join('\n');

    // Key topics
    const stopWords = new Set(['the','a','an','is','are','was','were','be','been','have','has','had','do','does','did','will','would','could','should','may','might','can','to','of','in','for','on','with','at','by','from','as','into','through','during','before','after','between','out','off','over','under','again','then','once','here','there','when','where','why','how','all','both','each','few','more','most','other','some','such','no','not','only','own','same','so','than','too','very','just','because','but','and','or','if','that','this','it','its','i','me','my','you','your','he','him','his','she','her','we','our','they','them','their','what','which','who','about','up','down','get','got','go','like','also','one','two','know','think','want','see','make','take','really','something','thing','much','many','well','even','back','still','way','time','people','right','now','say','said','new','us','use']);
    const wordFreq: Record<string, number> = {};
    text.toLowerCase().replace(/[^a-zA-Z\s]/g, '').split(/\s+/).forEach(w => {
      if (w.length > 3 && !stopWords.has(w)) wordFreq[w] = (wordFreq[w] || 0) + 1;
    });
    const keyTopics = Object.entries(wordFreq).sort((a, b) => b[1] - a[1]).slice(0, 20).map(([word, count]) => `${word} (${count})`);

    // Build document text
    const docText = [
      `FILE: ${fileName}`,
      `TYPE: ${fileType || 'text'}`,
      `SIZE: ${(fileSize / 1024).toFixed(1)} KB`,
      `WORDS: ${wordCount}`,
      `LINES: ${lines.length}`,
      '',
      '── CONTENT ──────────────────────────────────',
      '',
      text.slice(0, 50000), // Cap at 50k chars
    ].join('\n');

    return NextResponse.json({
      source_type: 'file',
      url: `file://${fileName}`,
      emails,
      phone_numbers: phoneNumbers,
      names: [],
      addresses: [],
      social_links: socialLinks,
      links,
      images: [],
      meta: {
        filename: fileName,
        type: fileType || 'text/plain',
        size: `${(fileSize / 1024).toFixed(1)} KB`,
        words: String(wordCount),
        lines: String(lines.length),
      },
      headings: headings.slice(0, 30),
      summary: `File: ${fileName}. ${wordCount} words, ${lines.length} lines. ${emails.length} emails, ${phoneNumbers.length} phone numbers, ${links.length} URLs found.`,
      important_information: [],
      content_summary: contentSummary,
      key_topics: keyTopics,
      document_text: docText,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
