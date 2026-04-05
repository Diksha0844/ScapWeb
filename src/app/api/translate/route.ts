import { NextRequest, NextResponse } from 'next/server';

async function translateText(text: string, targetLang: string): Promise<string> {
  // Split into small chunks to avoid URL length limits
  // Google Translate GET URL limit is ~2000 bytes; Hindi text is ~3 bytes/char encoded
  const maxChars = 500;
  const chunks: string[] = [];
  let remaining = text;

  while (remaining.length > 0) {
    if (remaining.length <= maxChars) {
      chunks.push(remaining);
      break;
    }
    // Find a break point (sentence end or space)
    let breakAt = -1;
    for (const sep of ['। ', '. ', '? ', '! ', '\n', ', ', ' ']) {
      const idx = remaining.lastIndexOf(sep, maxChars);
      if (idx > maxChars * 0.3) { breakAt = idx + sep.length; break; }
    }
    if (breakAt <= 0) breakAt = maxChars;
    chunks.push(remaining.slice(0, breakAt));
    remaining = remaining.slice(breakAt);
  }

  const translatedParts: string[] = [];
  for (const chunk of chunks) {
    const params = new URLSearchParams({
      client: 'gtx',
      sl: 'auto',
      tl: targetLang,
      dt: 't',
      q: chunk,
    });

    const url = `https://translate.googleapis.com/translate_a/single?${params.toString()}`;

    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });

    if (!res.ok) {
      translatedParts.push(chunk); // Keep original on error
      continue;
    }

    const data = await res.json();
    const translated = data[0]?.map((s: [string]) => s[0]).join('') || chunk;
    translatedParts.push(translated);
  }

  return translatedParts.join(' ');
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json() as {
      text?: string;
      segments?: string[];
      targetLang: string;
    };

    const { text, segments, targetLang } = body;

    if (!targetLang) {
      return NextResponse.json({ error: 'Target language is required' }, { status: 400 });
    }

    const result: { translatedText?: string; translatedSegments?: string[] } = {};

    // Translate full text
    if (text) {
      result.translatedText = await translateText(text, targetLang);
    }

    // Translate segments in newline-joined batches
    if (segments && segments.length > 0) {
      const translated: string[] = [];
      // Each segment is short, batch 20 at a time with newlines
      const batchSize = 20;

      for (let i = 0; i < segments.length; i += batchSize) {
        const batch = segments.slice(i, i + batchSize);
        const joined = batch.join('\n');
        try {
          const result = await translateText(joined, targetLang);
          const parts = result.split('\n');
          for (let j = 0; j < batch.length; j++) {
            translated.push(parts[j]?.trim() || batch[j]);
          }
        } catch {
          translated.push(...batch);
        }
      }
      result.translatedSegments = translated;
    }

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Translation failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
