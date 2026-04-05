'use client';

import { useState, useEffect, useCallback } from 'react';
import { Toaster, toast } from 'react-hot-toast';
import Link from 'next/link';
import {
  Globe, Search, Mail, Phone, Link2, Image, FileText, Hash,
  Copy, Download, Loader2, ArrowLeft, Moon, Sun, X, ChevronDown,
  Share2, MessageSquareText, Play, FileUp, MonitorPlay, Headphones,
} from 'lucide-react';
import { cn, copyToClipboard, downloadFile } from '@/lib/utils';
import { useEditorStore } from '@/store/editorStore';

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
}

type Tab = 'all' | 'emails' | 'phones' | 'links' | 'images' | 'meta' | 'headings' | 'social' | 'transcript' | 'json';

const WEB_TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'all',        label: 'Overview',    icon: <FileText size={14} /> },
  { id: 'emails',     label: 'Emails',      icon: <Mail size={14} /> },
  { id: 'phones',     label: 'Phones',      icon: <Phone size={14} /> },
  { id: 'links',      label: 'Links',       icon: <Link2 size={14} /> },
  { id: 'images',     label: 'Images',      icon: <Image size={14} /> },
  { id: 'social',     label: 'Social',      icon: <Share2 size={14} /> },
  { id: 'meta',       label: 'Meta',        icon: <Hash size={14} /> },
  { id: 'headings',   label: 'Headings',    icon: <FileText size={14} /> },
  { id: 'json',       label: 'Raw JSON',    icon: <FileText size={14} /> },
];

const MEDIA_TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'all',         label: 'Overview',    icon: <FileText size={14} /> },
  { id: 'transcript',  label: 'Transcript',  icon: <MessageSquareText size={14} /> },
  { id: 'emails',      label: 'Emails',      icon: <Mail size={14} /> },
  { id: 'phones',      label: 'Phones',      icon: <Phone size={14} /> },
  { id: 'links',       label: 'Links',       icon: <Link2 size={14} /> },
  { id: 'social',      label: 'Social',      icon: <Share2 size={14} /> },
  { id: 'images',      label: 'Images',      icon: <Image size={14} /> },
  { id: 'meta',        label: 'Meta',        icon: <Hash size={14} /> },
  { id: 'json',        label: 'Raw JSON',    icon: <FileText size={14} /> },
];

// ─── Extract Options ──────────────────────────────────────────────────────────
const WEB_EXTRACT_OPTIONS = [
  { id: 'emails',                label: 'Emails' },
  { id: 'phone_numbers',        label: 'Phone Numbers' },
  { id: 'social_links',         label: 'Social Links' },
  { id: 'links',                label: 'All Links' },
  { id: 'images',               label: 'Images' },
  { id: 'meta',                 label: 'Meta Tags' },
  { id: 'headings',             label: 'Headings' },
  { id: 'summary',              label: 'Summary' },
  { id: 'important_information', label: 'Important Info' },
];

const MEDIA_EXTRACT_OPTIONS = [
  { id: 'transcript',           label: 'Transcript' },
  { id: 'emails',               label: 'Emails' },
  { id: 'phone_numbers',        label: 'Phone Numbers' },
  { id: 'social_links',         label: 'Social Links' },
  { id: 'links',                label: 'All Links' },
  { id: 'images',               label: 'Thumbnails / Images' },
  { id: 'meta',                 label: 'Meta Tags' },
  { id: 'summary',              label: 'Summary' },
  { id: 'important_information', label: 'Important Info' },
];

// ─── Section mode ─────────────────────────────────────────────────────────────
type SectionMode = 'media' | 'web';

export default function ExtractPage() {
  const { isDarkMode, setTheme } = useEditorStore();
  const dl = isDarkMode;

  const [section, setSection] = useState<SectionMode>('web');

  // Media section state
  const [mediaUrl, setMediaUrl]           = useState('');
  const [mediaLoading, setMediaLoading]   = useState(false);
  const [mediaResult, setMediaResult]     = useState<ExtractionResult | null>(null);
  const [mediaError, setMediaError]       = useState<string | null>(null);
  const [mediaTab, setMediaTab]           = useState<Tab>('all');
  const [mediaSelected, setMediaSelected] = useState<string[]>([]);
  const [mediaShowOpts, setMediaShowOpts] = useState(false);

  // Web section state
  const [webUrl, setWebUrl]           = useState('');
  const [webLoading, setWebLoading]   = useState(false);
  const [webResult, setWebResult]     = useState<ExtractionResult | null>(null);
  const [webError, setWebError]       = useState<string | null>(null);
  const [webTab, setWebTab]           = useState<Tab>('all');
  const [webSelected, setWebSelected] = useState<string[]>([]);
  const [webShowOpts, setWebShowOpts] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) { root.classList.add('dark'); root.classList.remove('light-mode'); }
    else { root.classList.remove('dark'); root.classList.add('light-mode'); }
  }, [isDarkMode]);

  const handleExtract = useCallback(async (
    mode: SectionMode,
    url: string,
    selected: string[],
    setLoading: (v: boolean) => void,
    setError: (v: string | null) => void,
    setResult: (v: ExtractionResult | null) => void,
    setTab: (v: Tab) => void,
  ) => {
    if (!url.trim()) { toast.error('Enter a URL'); return; }
    setLoading(true);
    setError(null);
    setResult(null);
    setTab('all');

    try {
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: url.trim(),
          extract: selected.length ? selected : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Extraction failed');
      setResult(data);
      toast.success('Extraction complete');
      // For media, auto-switch to transcript tab if available
      if (mode === 'media' && data.transcript?.length) {
        setTab('transcript');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  const getCount = (result: ExtractionResult | null, key: keyof ExtractionResult): number => {
    if (!result) return 0;
    const val = result[key];
    if (Array.isArray(val)) return val.length;
    if (typeof val === 'object' && val !== null) return Object.keys(val).length;
    return val ? 1 : 0;
  };

  const toggleOption = (list: string[], setList: (v: string[]) => void, id: string) => {
    setList(list.includes(id) ? list.filter(x => x !== id) : [...list, id]);
  };

  // ─── Section tab ──────────────────────────────────────────────────────────────
  const SectionTab = ({ mode, icon, label, desc }: { mode: SectionMode; icon: React.ReactNode; label: string; desc: string }) => (
    <button
      onClick={() => setSection(mode)}
      className={cn(
        'flex-1 flex items-center gap-3 px-5 py-4 rounded-xl border-2 transition-all',
        section === mode
          ? dl
            ? 'border-[#1f6feb] bg-[#1f6feb10]'
            : 'border-[#0969da] bg-[#0969da08]'
          : dl
            ? 'border-[#30363d] bg-[#161b22] hover:border-[#484f58]'
            : 'border-[#d0d7de] bg-white hover:border-[#8c959f]'
      )}
    >
      <div className={cn(
        'flex items-center justify-center w-10 h-10 rounded-lg shrink-0',
        section === mode
          ? mode === 'media' ? 'bg-[#da3633] text-white' : 'bg-[#1f6feb] text-white'
          : dl ? 'bg-[#21262d] text-[#8b949e]' : 'bg-[#f6f8fa] text-[#57606a]'
      )}>
        {icon}
      </div>
      <div className="text-left">
        <div className={cn('text-sm font-semibold', section === mode ? (dl ? 'text-[#e6edf3]' : 'text-[#24292f]') : dl ? 'text-[#8b949e]' : 'text-[#57606a]')}>
          {label}
        </div>
        <div className={cn('text-xs', dl ? 'text-[#484f58]' : 'text-[#8c959f]')}>
          {desc}
        </div>
      </div>
    </button>
  );

  return (
    <div
      className="flex flex-col h-full overflow-hidden"
      style={{ background: dl ? '#0d1117' : '#ffffff', color: dl ? '#e6edf3' : '#24292f' }}
    >
      {/* ── Header ───────────────────────────────────────────────────────────── */}
      <header className={cn(
        'flex items-center justify-between px-4 h-12 shrink-0 border-b select-none',
        dl ? 'bg-[#0d1117] border-[#30363d]' : 'bg-white border-[#d0d7de]'
      )}>
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className={cn(
              'flex items-center gap-1.5 px-2 h-7 rounded text-xs font-medium transition-colors',
              dl ? 'text-[#8b949e] hover:bg-[#21262d] hover:text-[#e6edf3]'
                 : 'text-[#57606a] hover:bg-[#f6f8fa] hover:text-[#24292f]'
            )}
          >
            <ArrowLeft size={14} />
            Editor
          </Link>
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center w-7 h-7 rounded-md bg-[#da3633]">
              <Globe size={16} className="text-white" />
            </div>
            <span className="text-base font-bold tracking-tight">ScapWeb</span>
            <span className={cn('text-xs font-medium', dl ? 'text-[#8b949e]' : 'text-[#57606a]')}>
              Data Extractor
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {['Cheerio', 'Web Scraper', 'YouTube'].map(b => (
            <span key={b} className={cn(
              'hidden md:inline-flex px-2 py-0.5 rounded-full text-xs font-medium',
              dl ? 'bg-[#21262d] text-[#8b949e] border border-[#30363d]'
                 : 'bg-[#f6f8fa] text-[#57606a] border border-[#d0d7de]'
            )}>{b}</span>
          ))}
          <button
            onClick={() => setTheme(dl ? 'light' : 'vs-dark')}
            className={cn(
              'flex items-center justify-center w-7 h-7 rounded transition-colors',
              dl ? 'text-[#8b949e] hover:bg-[#21262d] hover:text-[#f1c40f]'
                 : 'text-[#57606a] hover:bg-[#f6f8fa] hover:text-[#9b870c]'
            )}
          >
            {dl ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </header>

      {/* ── Main content ─────────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto px-4 py-6">

          {/* ── Section Tabs ───────────────────────────────────────────────── */}
          <div className="flex gap-3 mb-6">
            <SectionTab
              mode="media"
              icon={<MonitorPlay size={20} />}
              label="Media Extractor"
              desc="YouTube, Video & Audio"
            />
            <SectionTab
              mode="web"
              icon={<Globe size={20} />}
              label="Web Extractor"
              desc="Website, Document & File"
            />
          </div>

          {/* ════════════════════════════════════════════════════════════════ */}
          {/* ── MEDIA SECTION ──────────────────────────────────────────────── */}
          {/* ════════════════════════════════════════════════════════════════ */}
          {section === 'media' && (
            <div className="animate-fade-in">
              {/* Section header */}
              <div className={cn(
                'flex items-center gap-3 mb-4 pb-3 border-b',
                dl ? 'border-[#21262d]' : 'border-[#e1e4e8]'
              )}>
                <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#da3633]">
                  <Play size={16} className="text-white ml-0.5" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold">Media Extractor</h2>
                  <p className={cn('text-xs', dl ? 'text-[#8b949e]' : 'text-[#57606a]')}>
                    Extract transcripts, metadata, and data from YouTube videos, audio, and video content
                  </p>
                </div>
              </div>

              {/* Supported platforms */}
              <div className="flex flex-wrap gap-2 mb-4">
                {[
                  { icon: <Play size={12} />, label: 'YouTube', color: '#FF0000' },
                  { icon: <MonitorPlay size={12} />, label: 'Video URLs', color: '#58a6ff' },
                  { icon: <Headphones size={12} />, label: 'Audio URLs', color: '#3fb950' },
                ].map(p => (
                  <span key={p.label} className={cn(
                    'flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border',
                    dl ? 'bg-[#21262d] border-[#30363d] text-[#8b949e]'
                       : 'bg-[#f6f8fa] border-[#d0d7de] text-[#57606a]'
                  )}>
                    <span style={{ color: p.color }}>{p.icon}</span>
                    {p.label}
                  </span>
                ))}
              </div>

              {/* URL Input */}
              <div className="mb-4">
                <label className={cn('block text-sm font-medium mb-2', dl ? 'text-[#c9d1d9]' : 'text-[#24292f]')}>
                  Enter video or audio URL
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Play size={16} className={cn(
                      'absolute left-3 top-1/2 -translate-y-1/2',
                      dl ? 'text-[#484f58]' : 'text-[#8c959f]'
                    )} />
                    <input
                      type="url"
                      value={mediaUrl}
                      onChange={e => setMediaUrl(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && !mediaLoading && handleExtract(
                        'media', mediaUrl, mediaSelected,
                        setMediaLoading, setMediaError, setMediaResult, setMediaTab
                      )}
                      placeholder="https://www.youtube.com/watch?v=..."
                      className={cn(
                        'w-full h-10 pl-10 pr-3 rounded-lg text-sm border outline-none transition-colors',
                        dl
                          ? 'bg-[#0d1117] border-[#30363d] text-[#e6edf3] placeholder:text-[#484f58] focus:border-[#da3633]'
                          : 'bg-white border-[#d0d7de] text-[#24292f] placeholder:text-[#8c959f] focus:border-[#cf222e]'
                      )}
                    />
                    {mediaUrl && (
                      <button
                        onClick={() => { setMediaUrl(''); setMediaResult(null); setMediaError(null); }}
                        className={cn('absolute right-3 top-1/2 -translate-y-1/2', dl ? 'text-[#484f58] hover:text-[#8b949e]' : 'text-[#8c959f] hover:text-[#57606a]')}
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                  <button
                    onClick={() => handleExtract(
                      'media', mediaUrl, mediaSelected,
                      setMediaLoading, setMediaError, setMediaResult, setMediaTab
                    )}
                    disabled={mediaLoading || !mediaUrl.trim()}
                    className={cn(
                      'flex items-center gap-2 px-5 h-10 rounded-lg text-sm font-medium transition-colors disabled:opacity-50',
                      'bg-[#da3633] text-white hover:bg-[#b62324]'
                    )}
                  >
                    {mediaLoading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
                    {mediaLoading ? 'Extracting...' : 'Extract'}
                  </button>
                </div>

                {/* Extract options */}
                <button
                  onClick={() => setMediaShowOpts(!mediaShowOpts)}
                  className={cn(
                    'flex items-center gap-1 mt-2 text-xs font-medium transition-colors',
                    dl ? 'text-[#8b949e] hover:text-[#c9d1d9]' : 'text-[#57606a] hover:text-[#24292f]'
                  )}
                >
                  <ChevronDown size={12} className={cn('transition-transform', mediaShowOpts && 'rotate-180')} />
                  {mediaSelected.length ? `${mediaSelected.length} filter${mediaSelected.length > 1 ? 's' : ''} selected` : 'Filter extraction (optional)'}
                </button>
                {mediaShowOpts && (
                  <div className={cn(
                    'flex flex-wrap gap-2 mt-2 p-3 rounded-lg border animate-fade-in',
                    dl ? 'bg-[#161b22] border-[#30363d]' : 'bg-[#f6f8fa] border-[#d0d7de]'
                  )}>
                    {MEDIA_EXTRACT_OPTIONS.map(opt => (
                      <button
                        key={opt.id}
                        onClick={() => toggleOption(mediaSelected, setMediaSelected, opt.id)}
                        className={cn(
                          'px-3 py-1 rounded-full text-xs font-medium border transition-colors',
                          mediaSelected.includes(opt.id)
                            ? 'bg-[#da3633] text-white border-[#da3633]'
                            : dl
                              ? 'bg-[#21262d] text-[#8b949e] border-[#30363d] hover:text-[#c9d1d9]'
                              : 'bg-white text-[#57606a] border-[#d0d7de] hover:text-[#24292f]'
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Error */}
              {mediaError && (
                <div className="mb-4 p-3 rounded-lg border border-[#f8514966] bg-[#f8514915] text-[#f85149] text-sm">
                  {mediaError}
                </div>
              )}

              {/* Results */}
              {mediaResult && (
                <ResultsPanel
                  result={mediaResult}
                  tabs={MEDIA_TABS}
                  activeTab={mediaTab}
                  setTab={setMediaTab}
                  getCount={getCount}
                  dl={dl}
                  accent="#da3633"
                />
              )}

              {/* Empty state */}
              {!mediaResult && !mediaLoading && !mediaError && (
                <div className={cn(
                  'flex flex-col items-center justify-center py-16 text-center',
                  dl ? 'text-[#484f58]' : 'text-[#8c959f]'
                )}>
                  <MonitorPlay size={48} className="mb-4 opacity-40" />
                  <p className="text-lg font-medium mb-1">Paste a video or audio URL</p>
                  <p className="text-sm">Extract transcripts, captions, metadata, and more from media content</p>
                </div>
              )}
            </div>
          )}

          {/* ════════════════════════════════════════════════════════════════ */}
          {/* ── WEB SECTION ────────────────────────────────────────────────── */}
          {/* ════════════════════════════════════════════════════════════════ */}
          {section === 'web' && (
            <div className="animate-fade-in">
              {/* Section header */}
              <div className={cn(
                'flex items-center gap-3 mb-4 pb-3 border-b',
                dl ? 'border-[#21262d]' : 'border-[#e1e4e8]'
              )}>
                <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#1f6feb]">
                  <Globe size={16} className="text-white" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold">Web Extractor</h2>
                  <p className={cn('text-xs', dl ? 'text-[#8b949e]' : 'text-[#57606a]')}>
                    Extract data from any website, webpage, document, or file URL
                  </p>
                </div>
              </div>

              {/* Supported types */}
              <div className="flex flex-wrap gap-2 mb-4">
                {[
                  { icon: <Globe size={12} />,    label: 'Websites',  color: '#58a6ff' },
                  { icon: <FileText size={12} />,  label: 'Documents', color: '#d2a8ff' },
                  { icon: <FileUp size={12} />,    label: 'Files',     color: '#3fb950' },
                  { icon: <Link2 size={12} />,     label: 'Any URL',   color: '#f0883e' },
                ].map(p => (
                  <span key={p.label} className={cn(
                    'flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border',
                    dl ? 'bg-[#21262d] border-[#30363d] text-[#8b949e]'
                       : 'bg-[#f6f8fa] border-[#d0d7de] text-[#57606a]'
                  )}>
                    <span style={{ color: p.color }}>{p.icon}</span>
                    {p.label}
                  </span>
                ))}
              </div>

              {/* URL Input */}
              <div className="mb-4">
                <label className={cn('block text-sm font-medium mb-2', dl ? 'text-[#c9d1d9]' : 'text-[#24292f]')}>
                  Enter website or document URL
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Globe size={16} className={cn(
                      'absolute left-3 top-1/2 -translate-y-1/2',
                      dl ? 'text-[#484f58]' : 'text-[#8c959f]'
                    )} />
                    <input
                      type="url"
                      value={webUrl}
                      onChange={e => setWebUrl(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && !webLoading && handleExtract(
                        'web', webUrl, webSelected,
                        setWebLoading, setWebError, setWebResult, setWebTab
                      )}
                      placeholder="https://example.com"
                      className={cn(
                        'w-full h-10 pl-10 pr-3 rounded-lg text-sm border outline-none transition-colors',
                        dl
                          ? 'bg-[#0d1117] border-[#30363d] text-[#e6edf3] placeholder:text-[#484f58] focus:border-[#1f6feb]'
                          : 'bg-white border-[#d0d7de] text-[#24292f] placeholder:text-[#8c959f] focus:border-[#0969da]'
                      )}
                    />
                    {webUrl && (
                      <button
                        onClick={() => { setWebUrl(''); setWebResult(null); setWebError(null); }}
                        className={cn('absolute right-3 top-1/2 -translate-y-1/2', dl ? 'text-[#484f58] hover:text-[#8b949e]' : 'text-[#8c959f] hover:text-[#57606a]')}
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                  <button
                    onClick={() => handleExtract(
                      'web', webUrl, webSelected,
                      setWebLoading, setWebError, setWebResult, setWebTab
                    )}
                    disabled={webLoading || !webUrl.trim()}
                    className={cn(
                      'flex items-center gap-2 px-5 h-10 rounded-lg text-sm font-medium transition-colors disabled:opacity-50',
                      'bg-[#1f6feb] text-white hover:bg-[#1a60d2]'
                    )}
                  >
                    {webLoading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
                    {webLoading ? 'Extracting...' : 'Extract'}
                  </button>
                </div>

                {/* Extract options */}
                <button
                  onClick={() => setWebShowOpts(!webShowOpts)}
                  className={cn(
                    'flex items-center gap-1 mt-2 text-xs font-medium transition-colors',
                    dl ? 'text-[#8b949e] hover:text-[#c9d1d9]' : 'text-[#57606a] hover:text-[#24292f]'
                  )}
                >
                  <ChevronDown size={12} className={cn('transition-transform', webShowOpts && 'rotate-180')} />
                  {webSelected.length ? `${webSelected.length} filter${webSelected.length > 1 ? 's' : ''} selected` : 'Filter extraction (optional)'}
                </button>
                {webShowOpts && (
                  <div className={cn(
                    'flex flex-wrap gap-2 mt-2 p-3 rounded-lg border animate-fade-in',
                    dl ? 'bg-[#161b22] border-[#30363d]' : 'bg-[#f6f8fa] border-[#d0d7de]'
                  )}>
                    {WEB_EXTRACT_OPTIONS.map(opt => (
                      <button
                        key={opt.id}
                        onClick={() => toggleOption(webSelected, setWebSelected, opt.id)}
                        className={cn(
                          'px-3 py-1 rounded-full text-xs font-medium border transition-colors',
                          webSelected.includes(opt.id)
                            ? 'bg-[#1f6feb] text-white border-[#1f6feb]'
                            : dl
                              ? 'bg-[#21262d] text-[#8b949e] border-[#30363d] hover:text-[#c9d1d9]'
                              : 'bg-white text-[#57606a] border-[#d0d7de] hover:text-[#24292f]'
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Error */}
              {webError && (
                <div className="mb-4 p-3 rounded-lg border border-[#f8514966] bg-[#f8514915] text-[#f85149] text-sm">
                  {webError}
                </div>
              )}

              {/* Results */}
              {webResult && (
                <ResultsPanel
                  result={webResult}
                  tabs={WEB_TABS}
                  activeTab={webTab}
                  setTab={setWebTab}
                  getCount={getCount}
                  dl={dl}
                  accent="#1f6feb"
                />
              )}

              {/* Empty state */}
              {!webResult && !webLoading && !webError && (
                <div className={cn(
                  'flex flex-col items-center justify-center py-16 text-center',
                  dl ? 'text-[#484f58]' : 'text-[#8c959f]'
                )}>
                  <Globe size={48} className="mb-4 opacity-40" />
                  <p className="text-lg font-medium mb-1">Enter a URL to get started</p>
                  <p className="text-sm">Extract emails, phone numbers, links, images, and more from any webpage</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <Toaster
        position="bottom-right"
        toastOptions={{
          duration: 2500,
          style: {
            background: dl ? '#21262d' : '#ffffff',
            color: dl ? '#e6edf3' : '#24292f',
            border: `1px solid ${dl ? '#30363d' : '#d0d7de'}`,
            borderRadius: '8px',
            fontSize: '13px',
            padding: '10px 14px',
          },
        }}
      />
    </div>
  );
}

// ─── Results Panel (shared between sections) ─────────────────────────────────
function ResultsPanel({
  result, tabs, activeTab, setTab, getCount, dl, accent,
}: {
  result: ExtractionResult;
  tabs: { id: Tab; label: string; icon: React.ReactNode }[];
  activeTab: Tab;
  setTab: (t: Tab) => void;
  getCount: (r: ExtractionResult | null, k: keyof ExtractionResult) => number;
  dl: boolean;
  accent: string;
}) {
  const handleCopyJSON = async () => {
    const ok = await copyToClipboard(JSON.stringify(result, null, 2));
    if (ok) toast.success('Copied JSON');
  };

  const handleDownloadJSON = () => {
    downloadFile(JSON.stringify(result, null, 2), 'extraction.json', 'application/json');
  };

  return (
    <div>
      {/* Tabs */}
      <div className={cn(
        'flex items-center gap-1 mb-4 pb-2 border-b overflow-x-auto',
        dl ? 'border-[#21262d]' : 'border-[#d0d7de]'
      )}>
        {tabs.map(t => {
          const count =
            t.id === 'all' ? null :
            t.id === 'emails' ? getCount(result, 'emails') :
            t.id === 'phones' ? getCount(result, 'phone_numbers') :
            t.id === 'links' ? getCount(result, 'links') :
            t.id === 'images' ? getCount(result, 'images') :
            t.id === 'social' ? getCount(result, 'social_links') :
            t.id === 'meta' ? getCount(result, 'meta') :
            t.id === 'headings' ? getCount(result, 'headings') :
            t.id === 'transcript' ? (result?.transcript?.length || 0) :
            null;

          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap transition-colors',
                activeTab === t.id
                  ? dl ? 'bg-[#21262d] text-[#e6edf3]' : 'bg-[#f6f8fa] text-[#24292f]'
                  : dl ? 'text-[#8b949e] hover:text-[#c9d1d9]' : 'text-[#57606a] hover:text-[#24292f]'
              )}
              style={activeTab === t.id ? { borderBottom: `2px solid ${accent}` } : undefined}
            >
              {t.icon}
              {t.label}
              {count !== null && count > 0 && (
                <span className={cn(
                  'px-1.5 py-0.5 rounded-full text-[10px] font-semibold',
                  dl ? 'bg-[#30363d] text-[#8b949e]' : 'bg-[#eaeef2] text-[#57606a]'
                )}>{count}</span>
              )}
            </button>
          );
        })}

        <div className="ml-auto flex items-center gap-1 shrink-0">
          <button onClick={handleCopyJSON} title="Copy JSON" className={cn(
            'flex items-center justify-center w-7 h-7 rounded transition-colors',
            dl ? 'text-[#8b949e] hover:bg-[#21262d]' : 'text-[#57606a] hover:bg-[#f6f8fa]'
          )}><Copy size={14} /></button>
          <button onClick={handleDownloadJSON} title="Download JSON" className={cn(
            'flex items-center justify-center w-7 h-7 rounded transition-colors',
            dl ? 'text-[#8b949e] hover:bg-[#21262d]' : 'text-[#57606a] hover:bg-[#f6f8fa]'
          )}><Download size={14} /></button>
        </div>
      </div>

      {/* Tab content */}
      <div className={cn(
        'rounded-lg border p-4',
        dl ? 'bg-[#161b22] border-[#30363d]' : 'bg-[#f6f8fa] border-[#d0d7de]'
      )}>
        {activeTab === 'all' && <OverviewTab result={result} dl={dl} />}
        {activeTab === 'emails' && <ListTab items={result.emails} label="email" dl={dl} />}
        {activeTab === 'phones' && <ListTab items={result.phone_numbers} label="phone number" dl={dl} />}
        {activeTab === 'links' && <LinksTab links={result.links} dl={dl} />}
        {activeTab === 'images' && <ImagesTab images={result.images} dl={dl} />}
        {activeTab === 'social' && <ListTab items={result.social_links} label="social link" dl={dl} isLink />}
        {activeTab === 'meta' && <MetaTab meta={result.meta} dl={dl} />}
        {activeTab === 'headings' && <ListTab items={result.headings} label="heading" dl={dl} />}
        {activeTab === 'transcript' && <TranscriptTab transcript={result.transcript} transcriptText={result.transcript_text} dl={dl} />}
        {activeTab === 'json' && <JSONTab result={result} dl={dl} />}
      </div>
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function OverviewTab({ result, dl }: { result: ExtractionResult; dl: boolean }) {
  const stats = [
    { label: 'Emails', count: result.emails.length, color: '#3fb950' },
    { label: 'Phone Numbers', count: result.phone_numbers.length, color: '#58a6ff' },
    { label: 'Links', count: result.links.length, color: '#d2a8ff' },
    { label: 'Images', count: result.images.length, color: '#f0883e' },
    { label: 'Social Links', count: result.social_links.length, color: '#f778ba' },
    { label: 'Headings', count: result.headings.length, color: '#79c0ff' },
    ...(result.transcript ? [{ label: 'Transcript Segments', count: result.transcript.length, color: '#f1c40f' }] : []),
  ];

  return (
    <div className="space-y-4">
      {result.summary && (
        <div>
          <h3 className={cn('text-xs font-semibold uppercase tracking-wide mb-1', dl ? 'text-[#8b949e]' : 'text-[#57606a]')}>Summary</h3>
          <p className="text-sm leading-relaxed">{result.summary}</p>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {stats.map(s => (
          <div key={s.label} className={cn(
            'p-3 rounded-lg border',
            dl ? 'bg-[#0d1117] border-[#30363d]' : 'bg-white border-[#d0d7de]'
          )}>
            <div className="text-2xl font-bold" style={{ color: s.color }}>{s.count}</div>
            <div className={cn('text-xs', dl ? 'text-[#8b949e]' : 'text-[#57606a]')}>{s.label}</div>
          </div>
        ))}
      </div>

      {result.important_information.length > 0 && (
        <div>
          <h3 className={cn('text-xs font-semibold uppercase tracking-wide mb-1', dl ? 'text-[#8b949e]' : 'text-[#57606a]')}>Important Information</h3>
          <ul className="space-y-1">
            {result.important_information.map((info, i) => (
              <li key={i} className="text-sm flex gap-2">
                <span className="text-[#3fb950]">-</span> {info}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function ListTab({ items, label, dl, isLink }: { items: string[]; label: string; dl: boolean; isLink?: boolean }) {
  if (!items.length) return <Empty dl={dl} label={label} />;
  return (
    <div className="space-y-1">
      {items.map((item, i) => (
        <div key={i} className={cn(
          'flex items-center justify-between gap-2 px-3 py-2 rounded text-sm',
          dl ? 'hover:bg-[#21262d]' : 'hover:bg-[#eaeef2]'
        )}>
          {isLink ? (
            <a href={item} target="_blank" rel="noopener noreferrer" className="text-[#58a6ff] hover:underline truncate">{item}</a>
          ) : (
            <span className="truncate">{item}</span>
          )}
          <button
            onClick={async () => { await copyToClipboard(item); toast.success('Copied'); }}
            className={cn('shrink-0', dl ? 'text-[#484f58] hover:text-[#8b949e]' : 'text-[#8c959f] hover:text-[#57606a]')}
          ><Copy size={12} /></button>
        </div>
      ))}
    </div>
  );
}

function LinksTab({ links, dl }: { links: { text: string; href: string }[]; dl: boolean }) {
  if (!links.length) return <Empty dl={dl} label="link" />;
  return (
    <div className="space-y-1 max-h-96 overflow-y-auto">
      {links.map((link, i) => (
        <div key={i} className={cn(
          'flex items-start gap-2 px-3 py-2 rounded text-sm',
          dl ? 'hover:bg-[#21262d]' : 'hover:bg-[#eaeef2]'
        )}>
          <Link2 size={12} className={cn('shrink-0 mt-1', dl ? 'text-[#484f58]' : 'text-[#8c959f]')} />
          <div className="min-w-0 flex-1">
            <div className="truncate font-medium">{link.text}</div>
            <a href={link.href} target="_blank" rel="noopener noreferrer" className="text-[#58a6ff] text-xs hover:underline truncate block">{link.href}</a>
          </div>
        </div>
      ))}
    </div>
  );
}

function ImagesTab({ images, dl }: { images: { alt: string; src: string }[]; dl: boolean }) {
  if (!images.length) return <Empty dl={dl} label="image" />;
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-96 overflow-y-auto">
      {images.map((img, i) => (
        <a key={i} href={img.src} target="_blank" rel="noopener noreferrer" className={cn(
          'rounded-lg border overflow-hidden group',
          dl ? 'border-[#30363d]' : 'border-[#d0d7de]'
        )}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img.src} alt={img.alt} className="w-full h-24 object-cover" loading="lazy" onError={e => (e.currentTarget.style.display = 'none')} />
          <div className={cn('px-2 py-1 text-[10px] truncate', dl ? 'text-[#8b949e]' : 'text-[#57606a]')}>
            {img.alt || img.src.split('/').pop()}
          </div>
        </a>
      ))}
    </div>
  );
}

function MetaTab({ meta, dl }: { meta: Record<string, string>; dl: boolean }) {
  const entries = Object.entries(meta);
  if (!entries.length) return <Empty dl={dl} label="meta tag" />;
  return (
    <div className="space-y-1">
      {entries.map(([key, val]) => (
        <div key={key} className={cn(
          'flex gap-3 px-3 py-2 rounded text-sm',
          dl ? 'hover:bg-[#21262d]' : 'hover:bg-[#eaeef2]'
        )}>
          <span className={cn('shrink-0 font-mono text-xs w-40 truncate', dl ? 'text-[#79c0ff]' : 'text-[#0550ae]')}>{key}</span>
          <span className="truncate">{val}</span>
        </div>
      ))}
    </div>
  );
}

function JSONTab({ result, dl }: { result: ExtractionResult; dl: boolean }) {
  return (
    <pre className={cn(
      'text-xs font-mono overflow-auto max-h-96 p-3 rounded-lg',
      dl ? 'bg-[#0d1117] text-[#c9d1d9]' : 'bg-white text-[#24292f]'
    )}>
      {JSON.stringify(result, null, 2)}
    </pre>
  );
}

function TranscriptTab({ transcript, transcriptText, dl }: { transcript?: TranscriptSegment[]; transcriptText?: string; dl: boolean }) {
  if (!transcript?.length) {
    return (
      <div className={cn('py-8 text-center text-sm', dl ? 'text-[#484f58]' : 'text-[#8c959f]')}>
        No transcript available. The video may not have captions enabled.
      </div>
    );
  }

  const formatTime = (ms: number) => {
    const totalSec = Math.floor(ms / 1000);
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    return `${min}:${sec.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className={cn('text-xs font-semibold uppercase tracking-wide', dl ? 'text-[#8b949e]' : 'text-[#57606a]')}>
            Full Transcript ({transcript.length} segments)
          </h3>
          <button
            onClick={async () => {
              if (transcriptText) {
                await copyToClipboard(transcriptText);
                toast.success('Transcript copied');
              }
            }}
            className={cn(
              'flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-colors',
              dl ? 'text-[#8b949e] hover:bg-[#21262d] hover:text-[#e6edf3]'
                 : 'text-[#57606a] hover:bg-[#eaeef2] hover:text-[#24292f]'
            )}
          >
            <Copy size={12} />
            Copy all
          </button>
        </div>
        <div className={cn(
          'p-3 rounded-lg text-sm leading-relaxed max-h-64 overflow-y-auto',
          dl ? 'bg-[#0d1117]' : 'bg-white'
        )}>
          {transcriptText}
        </div>
      </div>

      <div>
        <h3 className={cn('text-xs font-semibold uppercase tracking-wide mb-2', dl ? 'text-[#8b949e]' : 'text-[#57606a]')}>
          Timestamped Segments
        </h3>
        <div className="space-y-0.5 max-h-80 overflow-y-auto">
          {transcript.map((seg, i) => (
            <div key={i} className={cn(
              'flex gap-3 px-3 py-1.5 rounded text-sm',
              dl ? 'hover:bg-[#21262d]' : 'hover:bg-[#eaeef2]'
            )}>
              <span className={cn(
                'shrink-0 font-mono text-xs w-12 pt-0.5',
                dl ? 'text-[#58a6ff]' : 'text-[#0969da]'
              )}>
                {formatTime(seg.offset)}
              </span>
              <span>{seg.text}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Empty({ dl, label }: { dl: boolean; label: string }) {
  return (
    <div className={cn('py-8 text-center text-sm', dl ? 'text-[#484f58]' : 'text-[#8c959f]')}>
      No {label}s found
    </div>
  );
}
