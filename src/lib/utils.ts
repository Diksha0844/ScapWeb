import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// ─── Tailwind class merge helper ──────────────────────────────────────────────
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ─── Copy to clipboard ────────────────────────────────────────────────────────
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for older browsers
    const el = document.createElement('textarea');
    el.value = text;
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.focus();
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  }
}

// ─── Download file ────────────────────────────────────────────────────────────
export function downloadFile(content: string, filename: string, mime = 'text/plain') {
  const blob = new Blob([content], { type: mime });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ─── Shareable URL via URL hash (base64) ──────────────────────────────────────
export function buildShareUrl(code: string, language: string): string {
  const payload = JSON.stringify({ code, language });
  const encoded = btoa(unescape(encodeURIComponent(payload)));
  return `${window.location.origin}${window.location.pathname}#share=${encoded}`;
}

export function parseShareUrl(): { code: string; language: string } | null {
  const hash = window.location.hash;
  const match = hash.match(/^#share=(.+)$/);
  if (!match) return null;
  try {
    const decoded = decodeURIComponent(escape(atob(match[1])));
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

// ─── Export editor area as PNG ────────────────────────────────────────────────
export async function exportAsImage(elementId: string, filename = 'code.png') {
  const { toPng } = await import('html-to-image');
  const el = document.getElementById(elementId);
  if (!el) return;

  const dataUrl = await toPng(el, { quality: 1, pixelRatio: 2 });
  const a = document.createElement('a');
  a.download = filename;
  a.href = dataUrl;
  a.click();
}

// ─── Truncate for history preview ─────────────────────────────────────────────
export function makeTitle(code: string, maxLen = 60): string {
  const first = code.trim().split('\n')[0].trim();
  return first.length > maxLen ? first.slice(0, maxLen) + '…' : first || '(empty)';
}

// ─── Format a timestamp as "Mar 17, 14:35" ───────────────────────────────────
export function formatTimestamp(ts: number): string {
  return new Date(ts).toLocaleString(undefined, {
    month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}
