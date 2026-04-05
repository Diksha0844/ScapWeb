import { NextRequest, NextResponse } from 'next/server';
import * as cheerio from 'cheerio';
import https from 'https';
import http from 'http';
import puppeteer from 'puppeteer-core';
import { YoutubeTranscript } from 'youtube-transcript';

// Bypass SSL cert verification (Windows local dev environment)
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

// Chrome path for puppeteer fallback
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

// ─── Simple HTTP fetch (fast, no JS rendering) ───────────────────────────────
function fetchUrl(targetUrl: string): Promise<{ ok: boolean; status: number; text: string }> {
  return new Promise((resolve, reject) => {
    const parsedUrl = new URL(targetUrl);
    const isHttps = parsedUrl.protocol === 'https:';
    const mod = isHttps ? https : http;

    const options = {
      hostname: parsedUrl.hostname,
      port: parsedUrl.port || (isHttps ? 443 : 80),
      path: parsedUrl.pathname + parsedUrl.search,
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept-Encoding': 'identity',
      },
      rejectUnauthorized: false,
    };

    const request = mod.request(options, (res) => {
      if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        fetchUrl(new URL(res.headers.location, targetUrl).toString()).then(resolve).catch(reject);
        return;
      }

      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf-8');
        resolve({ ok: (res.statusCode || 0) >= 200 && (res.statusCode || 0) < 400, status: res.statusCode || 0, text });
      });
    });

    request.on('error', reject);
    request.setTimeout(15000, () => { request.destroy(); reject(new Error('Request timed out')); });
    request.end();
  });
}

// ─── Puppeteer fetch (for JS-rendered / bot-protected pages) ──────────────────
async function fetchWithBrowser(targetUrl: string): Promise<{ ok: boolean; status: number; text: string; extractedText?: string; apiContent?: string }> {
  // Try multiple browser paths
  const browserPaths = [
    CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  ];

  let execPath = CHROME_PATH;
  const fs = await import('fs');
  for (const p of browserPaths) {
    if (fs.existsSync(p)) { execPath = p; break; }
  }

  const browser = await puppeteer.launch({
    executablePath: execPath,
    headless: 'new' as unknown as boolean,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--ignore-certificate-errors'],
  });

  try {
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    await page.setViewport({ width: 1280, height: 800 });

    // Intercept ALL XHR JSON responses to find article/content data
    let apiContent = '';
    const capturedJsons: Array<{ url: string; data: Record<string, unknown> }> = [];
    page.on('response', async (resp) => {
      try {
        const rUrl = resp.url();
        const ct = resp.headers()['content-type'] || '';
        if (!ct.includes('json') && !ct.includes('javascript')) return;
        if (rUrl.includes('.js') || rUrl.includes('analytics') || rUrl.includes('telemetry') || rUrl.includes('tracking')) return;

        const body = await resp.text();
        if (body.length < 500) return;

        try {
          const json = JSON.parse(body);
          capturedJsons.push({ url: rUrl.slice(0, 150), data: json });

          // Extract article body from common JSON structures
          const articleBody = json.body || json.articleBody || json.content?.body
            || json.data?.body || json.data?.content || json.result?.body || '';
          const abstract = json.abstract || json.description || json.summary
            || json.data?.description || json.seo?.description || '';
          const title = json.title || json.headline || json.data?.title
            || json.seo?.title || '';

          if (articleBody) {
            const ch = (await import('cheerio')).load(articleBody);
            const cleanText = ch.text().trim();
            if (cleanText.length > apiContent.length) {
              apiContent = (title ? title + '\n\n' : '') + (abstract ? abstract + '\n\n' : '') + cleanText;
            }
          } else if (!apiContent && abstract && abstract.length > 100) {
            // No body but has meaningful abstract
            apiContent = (title ? title + '\n\n' : '') + abstract;
          }

          // Handle slideshow (ss-) content from MSN
          if (json.slides && Array.isArray(json.slides)) {
            const cheerioMod = await import('cheerio');
            const slideTexts = json.slides.map((s: { title?: string; body?: string }) => {
              const ch = cheerioMod.load(s.body || '');
              return (s.title ? s.title + '\n' : '') + ch.text().trim();
            }).filter((t: string) => t.length > 20);
            if (slideTexts.join('\n\n').length > apiContent.length) {
              apiContent = (title ? title + '\n\n' : '') + slideTexts.join('\n\n');
            }
          }
        } catch { /* not valid JSON */ }
      } catch { /* ignore */ }
    });

    const response = await page.goto(targetUrl, { waitUntil: 'networkidle2', timeout: 30000 });
    await new Promise(r => setTimeout(r, 3000));

    // Try clicking "Continue reading", "Read more", "Show more" etc.
    try {
      await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button, a, [role="button"]'));
        for (const btn of buttons) {
          const text = (btn as HTMLElement).innerText?.toLowerCase() || '';
          if (text.includes('continue reading') || text.includes('read more') || text.includes('show more') || text.includes('see more')) {
            (btn as HTMLElement).click();
            break;
          }
        }
      });
      await new Promise(r => setTimeout(r, 2000));
    } catch { /* ignore click errors */ }

    // Try to scroll down to trigger lazy loading
    try {
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await new Promise(r => setTimeout(r, 1500));
    } catch { /* ignore */ }

    // Wait for any remaining XHR to complete
    await new Promise(r => setTimeout(r, 1000));

    // If apiContent is still empty, search ALL captured JSONs for long text fields
    if (!apiContent || apiContent.length < 200) {
      for (const { data } of capturedJsons) {
        const searchObj = (obj: unknown, depth: number): string => {
          if (depth > 3 || !obj || typeof obj !== 'object') return '';
          let best = '';
          for (const [, val] of Object.entries(obj as Record<string, unknown>)) {
            if (typeof val === 'string' && val.length > best.length && val.length > 200) {
              // Check if it looks like article content (has HTML or long sentences)
              if (val.includes('<p') || val.includes('</') || val.split(/[.!?]/).length > 3) {
                const ch = require('cheerio').load(val);
                const clean = ch.text().trim();
                if (clean.length > best.length) best = clean;
              }
            }
            if (typeof val === 'object' && val !== null) {
              const sub = searchObj(val, depth + 1);
              if (sub.length > best.length) best = sub;
            }
          }
          return best;
        };
        const found = searchObj(data, 0);
        if (found.length > apiContent.length) apiContent = found;
      }
    }

    const html = await page.content();
    const status = response?.status() || 200;

    // Extract visible text directly from the browser DOM
    const extractedText = await page.evaluate(() => {
      // Remove nav, header, footer, sidebar, ads
      const removeSelectors = ['nav', 'header', 'footer', 'aside', '[role="navigation"]', '[role="banner"]', '[role="contentinfo"]', '.ad', '.ads', '.advertisement', '.sidebar', '.cookie-banner', '.popup'];
      for (const sel of removeSelectors) {
        document.querySelectorAll(sel).forEach(el => el.remove());
      }

      // Try to get article content first
      const article = document.querySelector('article') || document.querySelector('[role="main"]') || document.querySelector('main') || document.querySelector('.article-body') || document.querySelector('.content');
      if (article && article.innerText.trim().length > 200) {
        return article.innerText.trim();
      }

      // Fall back to body text
      return document.body.innerText.trim();
    });

    return { ok: status >= 200 && status < 400, status, text: html, extractedText, apiContent: apiContent || undefined };
  } finally {
    await browser.close();
  }
}

// ─── Smart fetch: try simple first, fallback to browser ───────────────────────
async function smartFetch(targetUrl: string): Promise<{ ok: boolean; status: number; text: string; extractedText?: string; apiContent?: string }> {
  const simple = await fetchUrl(targetUrl);

  // Check if we got a real page with actual content
  const hasParagraphs = /<p[\s>]/i.test(simple.text);
  const hasArticle = /<article[\s>]/i.test(simple.text);
  const hasLinks = simple.text.includes('<a ') || simple.text.includes('<a\n');
  const hasContent = simple.text.length > 500;
  const isBlocked = !simple.ok
    || (!hasContent)
    || simple.text.includes('awsWafCookieDomainList')
    || simple.text.includes('cf-challenge')
    || simple.text.includes('challenge-platform')
    || simple.text.includes('_cf_chl_opt')
    || (simple.text.includes('<noscript>') && !hasLinks)
    || (simple.text.length < 3000 && !hasLinks);

  // Also try browser if the page has no readable content (JS-rendered sites)
  const needsBrowser = isBlocked || (!hasParagraphs && !hasArticle && simple.text.length > 5000);

  if (!needsBrowser) return simple;

  // Fallback to headless browser
  try {
    return await fetchWithBrowser(targetUrl);
  } catch {
    // If browser also fails, return what we got from simple fetch
    return simple;
  }
}

// ─── Types ────────────────────────────────────────────────────────────────────
interface TranscriptSegment {
  text: string;
  offset: number;
  duration: number;
}

interface ExtractionResult {
  source_type: string;
  url: string;
  emails: string[];
  phone_numbers: string[];
  names: string[];
  addresses: string[];
  social_links: string[];
  links: { text: string; href: string }[];
  images: { alt: string; src: string }[];
  meta: Record<string, string>;
  headings: string[];
  summary: string;
  important_information: string[];
  transcript?: TranscriptSegment[];
  transcript_text?: string;
  // Media-specific fields
  content_summary?: string;
  key_topics?: string[];
  document_text?: string;
  video_description?: string;
  media_info?: {
    title: string;
    channel: string;
    duration: string;
    word_count: number;
    language: string;
  };
}

// ─── Regex patterns ───────────────────────────────────────────────────────────
const EMAIL_RE    = /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/g;
const PHONE_RE    = /(?:\+?\d{1,4}[\s\-.]?)?\(?\d{1,4}\)?[\s\-.]?\d{1,4}[\s\-.]?\d{1,9}/g;
const SOCIAL_RE   = /https?:\/\/(?:www\.)?(?:twitter|x|facebook|instagram|linkedin|youtube|github|tiktok)\.com\/[^\s"'<>)]+/gi;

// ─── Helpers ──────────────────────────────────────────────────────────────────
function unique(arr: string[]): string[] {
  return Array.from(new Set(arr.map(s => s.trim()).filter(Boolean)));
}

function cleanPhone(raw: string[]): string[] {
  return unique(
    raw
      .map(p => p.trim())
      .filter(p => {
        const digits = p.replace(/\D/g, '');
        return digits.length >= 7 && digits.length <= 15;
      })
  );
}

function detectSourceType(url: string): string {
  const lower = url.toLowerCase();
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) return 'youtube';
  return 'webpage';
}

function buildSummary($: cheerio.CheerioAPI, url: string): string {
  const title = $('title').text().trim();
  const desc  = $('meta[name="description"]').attr('content')?.trim()
             || $('meta[property="og:description"]').attr('content')?.trim()
             || '';
  const h1    = $('h1').first().text().trim();

  const parts: string[] = [];
  if (title) parts.push(`Title: ${title}`);
  if (h1 && h1 !== title) parts.push(`Main heading: ${h1}`);
  if (desc) parts.push(`Description: ${desc}`);
  parts.push(`Source: ${url}`);
  return parts.join('. ');
}

function buildContentSummary($: cheerio.CheerioAPI, pageText: string): string {
  // Extract meaningful paragraphs from the page
  const paragraphs: string[] = [];

  // Try multiple selectors for content
  const selectors = [
    'article p', 'main p', '.article-body p', '.content p', '.post-content p',
    '.story-body p', '[data-testid="article-body"] p', '.entry-content p',
    'p',
  ];

  for (const sel of selectors) {
    $(sel).each((_, el) => {
      const text = $(el).text().trim();
      if (text.length > 40) paragraphs.push(text);
    });
    if (paragraphs.length >= 3) break;
  }

  // If still no paragraphs, try divs with substantial text
  if (paragraphs.length === 0) {
    $('div, span, section').each((_, el) => {
      const text = $(el).text().trim();
      if (text.length > 100 && text.length < 2000 && !text.includes('{') && !text.includes('function')) {
        paragraphs.push(text);
      }
    });
  }

  // If still nothing, split pageText into meaningful chunks
  if (paragraphs.length === 0 && pageText.length > 100) {
    // Split by newlines first (browser-extracted text has natural line breaks)
    const lines = pageText.split(/\n+/).filter(l => l.trim().length > 40);
    if (lines.length > 0) {
      paragraphs.push(...lines.slice(0, 15));
    } else {
      // Fall back to sentence splitting
      const sentences = pageText.replace(/([.?!])\s+/g, '$1|').split('|').filter(s => s.trim().length > 30);
      paragraphs.push(...sentences.slice(0, 10));
    }
  }

  if (paragraphs.length === 0) return pageText.length > 50 ? pageText.slice(0, 1000) + '...' : '';

  // Deduplicate
  const seen = new Set<string>();
  const uniqueParas = paragraphs.filter(p => {
    const key = p.slice(0, 80);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  const summaryParts: string[] = [];
  const topParas = uniqueParas.slice(0, 5).map(p => p.slice(0, 400));
  summaryParts.push(topParas.join('\n\n'));

  const wordCount = pageText.split(/\s+/).length;
  summaryParts.push(`\n\nPage contains approximately ${wordCount} words.`);

  return summaryParts.join('');
}

function extractPageDocument($: cheerio.CheerioAPI, pageText: string, url: string): string {
  const title = $('title').text().trim();
  const parts: string[] = [];

  parts.push(`TITLE: ${title}`);
  parts.push(`SOURCE: ${url}`);
  parts.push('');

  // Extract headings with hierarchy
  const headings: string[] = [];
  $('h1, h2, h3').each((_, el) => {
    const tag = el.tagName?.toLowerCase() || 'h3';
    const text = $(el).text().trim();
    if (text) {
      const prefix = tag === 'h1' ? '# ' : tag === 'h2' ? '## ' : '### ';
      headings.push(prefix + text);
    }
  });
  if (headings.length) {
    parts.push('── HEADINGS ─────────────────────────────────');
    parts.push(headings.join('\n'));
    parts.push('');
  }

  // Extract article/main content paragraphs
  const paragraphs: string[] = [];
  $('article p, main p, .content p, .article-body p, .post-content p, p').each((_, el) => {
    const text = $(el).text().trim();
    if (text.length > 30) paragraphs.push(text);
  });

  if (paragraphs.length) {
    parts.push('── CONTENT ──────────────────────────────────');
    parts.push('');
    // Deduplicate
    const seen = new Set<string>();
    for (const p of paragraphs) {
      const key = p.slice(0, 100);
      if (!seen.has(key)) {
        seen.add(key);
        parts.push(p);
        parts.push('');
      }
    }
  } else if (pageText.length > 100) {
    parts.push('── CONTENT ──────────────────────────────────');
    parts.push('');
    // Use the pageText (which may be browser-extracted), format nicely
    const lines = pageText.split(/\n+/).filter(l => l.trim().length > 0);
    if (lines.length > 1) {
      parts.push(lines.slice(0, 200).join('\n'));
    } else {
      parts.push(pageText.slice(0, 10000));
    }
  }

  return parts.join('\n');
}

// ─── POST handler ─────────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { url, extract } = body as { url?: string; extract?: string[] };

    if (!url || typeof url !== 'string') {
      return NextResponse.json({ error: 'A valid URL is required.' }, { status: 400 });
    }

    // Validate URL
    let parsed: URL;
    try {
      parsed = new URL(url);
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error();
    } catch {
      return NextResponse.json({ error: 'Invalid URL. Must start with http:// or https://' }, { status: 400 });
    }

    // Fetch the page (smart: tries simple HTTP first, falls back to headless browser)
    const res = await smartFetch(parsed.toString());

    if (!res.ok) {
      return NextResponse.json(
        { error: `Failed to fetch URL (HTTP ${res.status})` },
        { status: 502 }
      );
    }

    const html = res.text;
    const $ = cheerio.load(html);

    // Remove scripts & styles for cleaner text extraction
    $('script, style, noscript').remove();

    const cheerioText = $('body').text().replace(/\s+/g, ' ').trim();

    // Use the best available text source:
    // 1. API-intercepted content (best — structured article data from XHR)
    // 2. Browser-extracted innerText (good — visible text from rendered page)
    // 3. Cheerio-parsed text (fallback — may be empty for JS-rendered pages)
    const pageText = (res.apiContent && res.apiContent.length > 200)
      ? res.apiContent
      : (res.extractedText && res.extractedText.length > 200 && res.extractedText.length > cheerioText.length / 3)
        ? res.extractedText
        : cheerioText;
    const sourceType = detectSourceType(url);

    // What to extract (default: everything)
    const defaultFields = ['emails', 'phone_numbers', 'names', 'social_links', 'links', 'images', 'meta', 'headings', 'summary', 'important_information'];
    if (sourceType === 'youtube') defaultFields.push('transcript');
    const fields = extract?.length
      ? extract.map(f => f.toLowerCase())
      : defaultFields;

    const result: ExtractionResult = {
      source_type: sourceType,
      url,
      emails: [],
      phone_numbers: [],
      names: [],
      addresses: [],
      social_links: [],
      links: [],
      images: [],
      meta: {},
      headings: [],
      summary: '',
      important_information: [],
    };

    // ── Emails ────────────────────────────────────────────────────────────────
    if (fields.includes('emails')) {
      const fromText = pageText.match(EMAIL_RE) || [];
      const fromHref: string[] = [];
      $('a[href^="mailto:"]').each((_, el) => {
        const mailto = $(el).attr('href')?.replace('mailto:', '').split('?')[0];
        if (mailto) fromHref.push(mailto);
      });
      result.emails = unique([...fromText, ...fromHref]);
    }

    // ── Phone numbers ─────────────────────────────────────────────────────────
    if (fields.includes('phone_numbers')) {
      const fromText = pageText.match(PHONE_RE) || [];
      const fromHref: string[] = [];
      $('a[href^="tel:"]').each((_, el) => {
        const tel = $(el).attr('href')?.replace('tel:', '');
        if (tel) fromHref.push(tel);
      });
      result.phone_numbers = cleanPhone([...fromText, ...fromHref]);
    }

    // ── Social links ──────────────────────────────────────────────────────────
    if (fields.includes('social_links')) {
      const fromHtml = html.match(SOCIAL_RE) || [];
      result.social_links = unique(fromHtml);
    }

    // ── Links ─────────────────────────────────────────────────────────────────
    if (fields.includes('links')) {
      const seen = new Set<string>();
      $('a[href]').each((_, el) => {
        const href = $(el).attr('href') || '';
        const text = $(el).text().trim().slice(0, 120);
        if (href && !href.startsWith('#') && !href.startsWith('javascript:') && !seen.has(href)) {
          seen.add(href);
          // Resolve relative URLs
          let fullHref = href;
          try { fullHref = new URL(href, url).toString(); } catch { /* keep as-is */ }
          result.links.push({ text: text || href, href: fullHref });
        }
      });
      result.links = result.links.slice(0, 100); // cap at 100
    }

    // ── Images ────────────────────────────────────────────────────────────────
    if (fields.includes('images')) {
      const seen = new Set<string>();
      $('img[src]').each((_, el) => {
        const src = $(el).attr('src') || '';
        const alt = $(el).attr('alt')?.trim() || '';
        if (src && !seen.has(src)) {
          seen.add(src);
          let fullSrc = src;
          try { fullSrc = new URL(src, url).toString(); } catch { /* keep */ }
          result.images.push({ alt, src: fullSrc });
        }
      });
      result.images = result.images.slice(0, 50);
    }

    // ── Meta tags ─────────────────────────────────────────────────────────────
    if (fields.includes('meta')) {
      const meta: Record<string, string> = {};
      meta.title = $('title').text().trim();
      $('meta[name], meta[property]').each((_, el) => {
        const key = $(el).attr('name') || $(el).attr('property') || '';
        const val = $(el).attr('content')?.trim() || '';
        if (key && val) meta[key] = val;
      });
      result.meta = meta;
    }

    // ── Headings ──────────────────────────────────────────────────────────────
    if (fields.includes('headings')) {
      $('h1, h2, h3').each((_, el) => {
        const t = $(el).text().trim();
        if (t) result.headings.push(t);
      });
      result.headings = result.headings.slice(0, 30);
    }

    // ── Summary ───────────────────────────────────────────────────────────────
    if (fields.includes('summary')) {
      result.summary = buildSummary($, url);
      // Generate content summary and document for web pages
      if (sourceType === 'webpage') {
        result.content_summary = buildContentSummary($, pageText);
        result.document_text = extractPageDocument($, pageText, url);
        // Extract key topics from page text
        const stopWords = new Set(['the','a','an','is','are','was','were','be','been','being','have','has','had','do','does','did','will','would','could','should','may','might','shall','can','need','to','of','in','for','on','with','at','by','from','as','into','through','during','before','after','above','below','between','out','off','over','under','again','then','once','here','there','when','where','why','how','all','both','each','few','more','most','other','some','such','no','nor','not','only','own','same','so','than','too','very','just','because','but','and','or','if','that','this','it','its','i','me','my','you','your','he','him','his','she','her','we','our','they','them','their','what','which','who','these','those','about','up','down','get','got','go','like','also','one','two','know','think','want','see','make','take','really','something','thing','much','many','well','even','back','still','way','time','people','right','now','say','said','new','us','use']);
        const wordFreq: Record<string, number> = {};
        pageText.toLowerCase().replace(/[^a-zA-Z\s]/g, '').split(/\s+/).forEach(w => {
          if (w.length > 3 && !stopWords.has(w)) wordFreq[w] = (wordFreq[w] || 0) + 1;
        });
        result.key_topics = Object.entries(wordFreq).sort((a, b) => b[1] - a[1]).slice(0, 20).map(([word, count]) => `${word} (${count})`);
      }
    }

    // ── Important information ─────────────────────────────────────────────────
    if (fields.includes('important_information')) {
      const items: string[] = [];
      // Structured data (JSON-LD)
      $('script[type="application/ld+json"]').each((_, el) => {
        try {
          const data = JSON.parse($(el).html() || '');
          if (data.name) items.push(`Name: ${data.name}`);
          if (data.description) items.push(`Description: ${data.description}`);
          if (data.address) items.push(`Address: ${typeof data.address === 'string' ? data.address : JSON.stringify(data.address)}`);
          if (data.telephone) items.push(`Phone: ${data.telephone}`);
          if (data.email) items.push(`Email: ${data.email}`);
        } catch { /* ignore invalid JSON-LD */ }
      });
      // Addresses from structured data
      if (items.some(i => i.startsWith('Address:'))) {
        result.addresses = items.filter(i => i.startsWith('Address:')).map(i => i.replace('Address: ', ''));
      }
      result.important_information = items;
    }

    // ── YouTube / Media — Full Content Extraction ─────────────────────────────
    if (sourceType === 'youtube') {
      // Extract video description from HTML
      const descMatch = html.match(/"shortDescription":"((?:[^"\\]|\\.)*)"/);
      if (descMatch) {
        try {
          result.video_description = JSON.parse(`"${descMatch[1]}"`);
        } catch {
          result.video_description = descMatch[1].replace(/\\n/g, '\n').replace(/\\"/g, '"');
        }
      }

      // Extract channel name
      const channelMatch = html.match(/"ownerChannelName":"((?:[^"\\]|\\.)*)"/);
      const channel = channelMatch ? channelMatch[1] : '';

      // Extract video title from meta
      const videoTitle = result.meta?.title || $('title').text().replace(' - YouTube', '').trim();

      // Fetch transcript with language fallbacks
      if (fields.includes('transcript')) {
        let segments: TranscriptSegment[] = [];
        let transcriptLang = 'en';

        try {
          const raw = await YoutubeTranscript.fetchTranscript(url);
          segments = raw.map((s: { text: string; offset: number; duration: number }) => ({
            text: s.text,
            offset: s.offset,
            duration: s.duration,
          }));
        } catch {
          // Try with different language configs
          const langs = ['en', 'hi', 'auto'];
          for (const lang of langs) {
            try {
              const raw = await YoutubeTranscript.fetchTranscript(url, { lang });
              segments = raw.map((s: { text: string; offset: number; duration: number }) => ({
                text: s.text,
                offset: s.offset,
                duration: s.duration,
              }));
              transcriptLang = lang;
              break;
            } catch { /* try next */ }
          }
        }

        if (segments.length > 0) {
          // Clean segments: remove binary/garbled text (common in music videos)
          const cleanedSegments = segments.filter(s => {
            const text = s.text;
            // Count non-printable / control characters and unusual symbols
            const nonPrintable = (text.match(/[^\x20-\x7E\u00A0-\u024F\u0900-\u097F\u0980-\u09FF\u0A00-\u0A7F\u0B00-\u0B7F\u0C00-\u0C7F\u0D00-\u0D7F\u4E00-\u9FFF\u3040-\u309F\u30A0-\u30FF\uAC00-\uD7AF]/g) || []).length;
            const ratio = text.length > 0 ? nonPrintable / text.length : 0;
            // If more than 30% of chars are non-printable, it's likely binary
            return ratio < 0.3 && text.trim().length > 0;
          });

          // Check if the transcript is mostly garbled (music/binary data)
          const totalText = cleanedSegments.map(s => s.text).join(' ');
          const isGarbled = cleanedSegments.length < segments.length * 0.3
            || (totalText.length > 100 && (totalText.match(/[^\x20-\x7E\u00A0-\u024F\u0900-\u097F\u0980-\u09FF]/g) || []).length / totalText.length > 0.2);

          if (isGarbled) {
            // This is likely a music video — extract ID3 metadata instead
            const rawText = segments.map(s => s.text).join(' ');
            const id3Title = rawText.match(/TIT2[^\x00]*?([\x20-\x7E\u00A0-\u024F]+)/)?.[1]?.trim();
            const id3Artist = rawText.match(/TPE1[^\x00]*?([\x20-\x7E\u00A0-\u024F]+)/)?.[1]?.trim();
            const id3Album = rawText.match(/TALB[^\x00]*?([\x20-\x7E\u00A0-\u024F]+)/)?.[1]?.trim();

            result.important_information.push('This appears to be a music video or audio file. No speech transcript available.');
            if (id3Title) result.important_information.push(`Song: ${id3Title}`);
            if (id3Artist) result.important_information.push(`Artist: ${id3Artist}`);
            if (id3Album) result.important_information.push(`Album: ${id3Album}`);

            result.content_summary = [
              'This is a music/audio video. No speech transcript is available.',
              '',
              id3Title ? `Song: ${id3Title}` : '',
              id3Artist ? `Artist: ${id3Artist}` : '',
              id3Album ? `Album: ${id3Album}` : '',
              '',
              `The video returned ${segments.length} transcript segments, but they contain binary audio data (ID3 tags), not spoken words.`,
            ].filter(Boolean).join('\n');

            // Don't show garbled transcript
            result.transcript = [];
            result.transcript_text = '';
          } else {
            result.transcript = cleanedSegments.length > 0 ? cleanedSegments : segments;
            result.transcript_text = (cleanedSegments.length > 0 ? cleanedSegments : segments).map(s => s.text).join(' ');
          }

          // Skip the rest if garbled
          if (isGarbled) {
            result.summary = `${videoTitle}${channel ? ` by ${channel}` : ''}. This is a music/audio video with no speech transcript. Source: ${url}`;
          } else {

          // Calculate duration
          const durationSec = Math.round((segments[segments.length - 1].offset + segments[segments.length - 1].duration) / 1000);
          const durationMin = Math.floor(durationSec / 60);
          const durationRemSec = durationSec % 60;
          const wordCount = result.transcript_text.split(/\s+/).length;

          // Media info
          result.media_info = {
            title: videoTitle,
            channel,
            duration: `${durationMin}m ${durationRemSec}s`,
            word_count: wordCount,
            language: transcriptLang,
          };

          // ── Build document text (full readable content) ──
          const docParts: string[] = [];
          docParts.push(`TITLE: ${videoTitle}`);
          if (channel) docParts.push(`CHANNEL: ${channel}`);
          docParts.push(`DURATION: ${durationMin}m ${durationRemSec}s`);
          docParts.push(`WORDS: ${wordCount}`);
          docParts.push(`SOURCE: ${url}`);
          docParts.push('');
          if (result.video_description) {
            docParts.push('── DESCRIPTION ──────────────────────────────');
            docParts.push(result.video_description);
            docParts.push('');
          }
          docParts.push('── FULL TRANSCRIPT ──────────────────────────');
          docParts.push('');

          // Build paragraph-style transcript (group by sentences)
          let currentParagraph = '';
          for (const seg of segments) {
            const text = seg.text.trim();
            if (!text) continue;
            currentParagraph += (currentParagraph ? ' ' : '') + text;
            // Break into paragraphs roughly every 200 words or at long pauses
            if (currentParagraph.split(/\s+/).length > 150 || text.endsWith('.') || text.endsWith('?') || text.endsWith('!')) {
              if (currentParagraph.split(/\s+/).length > 100) {
                docParts.push(currentParagraph);
                docParts.push('');
                currentParagraph = '';
              }
            }
          }
          if (currentParagraph) {
            docParts.push(currentParagraph);
            docParts.push('');
          }

          result.document_text = docParts.join('\n');

          // ── Generate content summary from transcript ──
          const fullText = result.transcript_text;
          const sentences = fullText.replace(/([.?!])\s+/g, '$1|').split('|').filter(s => s.trim().length > 20);
          const firstSentences = sentences.slice(0, 5).join(' ');
          const midIndex = Math.floor(sentences.length / 2);
          const midSentences = sentences.slice(midIndex, midIndex + 3).join(' ');
          const lastSentences = sentences.slice(-3).join(' ');

          const summaryParts: string[] = [];
          summaryParts.push(`This ${durationMin}+ minute video by ${channel || 'the creator'} titled "${videoTitle}" covers the following:`);
          summaryParts.push('');
          if (firstSentences) summaryParts.push(`Opening: ${firstSentences.slice(0, 300)}${firstSentences.length > 300 ? '...' : ''}`);
          if (midSentences) summaryParts.push(`Middle: ${midSentences.slice(0, 300)}${midSentences.length > 300 ? '...' : ''}`);
          if (lastSentences) summaryParts.push(`Closing: ${lastSentences.slice(0, 300)}${lastSentences.length > 300 ? '...' : ''}`);
          summaryParts.push('');
          summaryParts.push(`Total: ${wordCount} words across ${segments.length} transcript segments.`);

          result.content_summary = summaryParts.join('\n');

          // ── Extract key topics (frequent meaningful words) ──
          const stopWords = new Set(['the','a','an','is','are','was','were','be','been','being','have','has','had','do','does','did','will','would','could','should','may','might','shall','can','need','dare','to','of','in','for','on','with','at','by','from','as','into','through','during','before','after','above','below','between','out','off','over','under','again','further','then','once','here','there','when','where','why','how','all','both','each','few','more','most','other','some','such','no','nor','not','only','own','same','so','than','too','very','just','because','but','and','or','if','that','this','it','its','i','me','my','you','your','he','him','his','she','her','we','our','they','them','their','what','which','who','whom','these','those','am','about','up','down','get','got','go','going','come','like','also','one','two','three','know','think','want','see','look','make','take','really','something','thing','things','much','many','well','even','back','still','way','time','people','right','now','say','said','new','us','use','actually','lot','yeah','okay','um','uh','like','gonna','dont','thats','youre','ive','wont','cant','hes','shes','theyre','whats','theres','lets','heres','its','ill','youll','well','theyll','hell','shell','weve','theyve','hed','shed','wed','theyd','id','youd','shouldnt','couldnt','wouldnt','didnt','doesnt','isnt','arent','wasnt','werent','hasnt','havent','hadnt']);
          const wordFreq: Record<string, number> = {};
          fullText.toLowerCase().replace(/[^a-zA-Z\s]/g, '').split(/\s+/).forEach(w => {
            if (w.length > 3 && !stopWords.has(w)) {
              wordFreq[w] = (wordFreq[w] || 0) + 1;
            }
          });
          result.key_topics = Object.entries(wordFreq)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 20)
            .map(([word, count]) => `${word} (${count})`);

          // Extract data from transcript text
          const tEmails = fullText.match(EMAIL_RE) || [];
          result.emails = unique([...result.emails, ...tEmails]);
          const tPhones = fullText.match(PHONE_RE) || [];
          result.phone_numbers = cleanPhone([...result.phone_numbers, ...tPhones]);
          const tSocial = fullText.match(SOCIAL_RE) || [];
          result.social_links = unique([...result.social_links, ...tSocial]);
          const URL_RE = /https?:\/\/[^\s"'<>)]+/gi;
          const tUrls = fullText.match(URL_RE) || [];
          const existingHrefs = new Set(result.links.map(l => l.href));
          for (const u of tUrls) {
            if (!existingHrefs.has(u)) { existingHrefs.add(u); result.links.push({ text: u, href: u }); }
          }

          // Also extract from description
          if (result.video_description) {
            const dEmails = result.video_description.match(EMAIL_RE) || [];
            result.emails = unique([...result.emails, ...dEmails]);
            const dSocial = result.video_description.match(SOCIAL_RE) || [];
            result.social_links = unique([...result.social_links, ...dSocial]);
            const dUrls = result.video_description.match(URL_RE) || [];
            for (const u of dUrls) {
              if (!existingHrefs.has(u)) { existingHrefs.add(u); result.links.push({ text: u, href: u }); }
            }
          }

          // Update summary
          result.summary = `${videoTitle}${channel ? ` by ${channel}` : ''}. Duration: ${durationMin}m ${durationRemSec}s. ${wordCount} words transcribed. Source: ${url}`;
          } // close isGarbled else
        } else {
          result.important_information.push('Transcript: Could not fetch transcript (may be disabled or unavailable for this video)');
          result.content_summary = 'Transcript not available for this video. Captions may be disabled.';
        }
      }

      // Scan raw HTML for emails/phones
      const rawEmails = html.match(EMAIL_RE) || [];
      result.emails = unique([...result.emails, ...rawEmails]);
      const rawPhones = html.match(PHONE_RE) || [];
      result.phone_numbers = cleanPhone([...result.phone_numbers, ...rawPhones]);
    }

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
