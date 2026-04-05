'use client';

import { useState, useCallback } from 'react';
import { toast } from 'react-hot-toast';
import {
  Globe, Search, Mail, Phone, Link2, Image, FileText, Hash,
  Copy, Download, Loader2, X, ChevronDown,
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

type Tab = 'all' | 'document' | 'summary' | 'emails' | 'phones' | 'links' | 'images' | 'meta' | 'headings' | 'social' | 'transcript' | 'json';

const WEB_TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'all',        label: 'Overview',    icon: <FileText size={14} /> },
  { id: 'document',   label: 'Document',    icon: <FileText size={14} /> },
  { id: 'summary',    label: 'Summary',     icon: <MessageSquareText size={14} /> },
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
  { id: 'document',    label: 'Document',    icon: <FileText size={14} /> },
  { id: 'summary',     label: 'Summary',     icon: <MessageSquareText size={14} /> },
  { id: 'transcript',  label: 'Transcript',  icon: <MessageSquareText size={14} /> },
  { id: 'emails',      label: 'Emails',      icon: <Mail size={14} /> },
  { id: 'phones',      label: 'Phones',      icon: <Phone size={14} /> },
  { id: 'links',       label: 'Links',       icon: <Link2 size={14} /> },
  { id: 'social',      label: 'Social',      icon: <Share2 size={14} /> },
  { id: 'images',      label: 'Images',      icon: <Image size={14} /> },
  { id: 'meta',        label: 'Meta',        icon: <Hash size={14} /> },
  { id: 'json',        label: 'Raw JSON',    icon: <FileText size={14} /> },
];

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

type SectionMode = 'media' | 'web';

export default function ExtractorView() {
  const { isDarkMode: dl } = useEditorStore();

  const [section, setSection] = useState<SectionMode>('web');

  const [mediaUrl, setMediaUrl]           = useState('');
  const [mediaLoading, setMediaLoading]   = useState(false);
  const [mediaResult, setMediaResult]     = useState<ExtractionResult | null>(null);
  const [mediaError, setMediaError]       = useState<string | null>(null);
  const [mediaTab, setMediaTab]           = useState<Tab>('all');
  const [mediaSelected, setMediaSelected] = useState<string[]>([]);
  const [mediaShowOpts, setMediaShowOpts] = useState(false);
  const [mediaFileUploading, setMediaFileUploading] = useState(false);

  const [webUrl, setWebUrl]           = useState('');
  const [webLoading, setWebLoading]   = useState(false);
  const [webResult, setWebResult]     = useState<ExtractionResult | null>(null);
  const [webError, setWebError]       = useState<string | null>(null);
  const [webTab, setWebTab]           = useState<Tab>('all');
  const [webSelected, setWebSelected] = useState<string[]>([]);
  const [webShowOpts, setWebShowOpts] = useState(false);
  const [fileUploading, setFileUploading] = useState(false);

  const handleMediaFileUpload = useCallback(async (file: File) => {
    setMediaFileUploading(true);
    setMediaError(null);
    setMediaResult(null);
    setMediaTab('all');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/extract-media', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Media extraction failed');
      setMediaResult(data);
      toast.success(`Extracted from ${file.name}`);
      setMediaTab(data.transcript?.length ? 'transcript' : 'document');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      setMediaError(msg);
      toast.error(msg);
    } finally {
      setMediaFileUploading(false);
    }
  }, []);

  const handleFileUpload = useCallback(async (file: File) => {
    setFileUploading(true);
    setWebError(null);
    setWebResult(null);
    setWebTab('all');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/extract-file', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'File extraction failed');
      setWebResult(data);
      toast.success(`Extracted from ${file.name}`);
      setWebTab('document');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      setWebError(msg);
      toast.error(msg);
    } finally {
      setFileUploading(false);
    }
  }, []);

  const handleExtract = useCallback(async (
    mode: SectionMode, url: string, selected: string[],
    setLoading: (v: boolean) => void, setError: (v: string | null) => void,
    setResult: (v: ExtractionResult | null) => void, setTab: (v: Tab) => void,
  ) => {
    if (!url.trim()) { toast.error('Enter a URL'); return; }
    setLoading(true); setError(null); setResult(null); setTab('all');
    try {
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim(), extract: selected.length ? selected : undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Extraction failed');
      setResult(data);
      toast.success('Extraction complete');
      if (mode === 'media' && data.transcript?.length) setTab('transcript');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      setError(msg); toast.error(msg);
    } finally { setLoading(false); }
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

  const SectionTab = ({ mode, icon, label, desc }: { mode: SectionMode; icon: React.ReactNode; label: string; desc: string }) => (
    <button
      onClick={() => setSection(mode)}
      className={cn(
        'flex-1 flex items-center gap-3 px-4 py-3 rounded-xl border-2 transition-all',
        section === mode
          ? dl ? 'border-[#1f6feb] bg-[#1f6feb10]' : 'border-[#0969da] bg-[#0969da08]'
          : dl ? 'border-[#30363d] bg-[#161b22] hover:border-[#484f58]' : 'border-[#d0d7de] bg-white hover:border-[#8c959f]'
      )}
    >
      <div className={cn(
        'flex items-center justify-center w-9 h-9 rounded-lg shrink-0',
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
        <div className={cn('text-xs', dl ? 'text-[#484f58]' : 'text-[#8c959f]')}>{desc}</div>
      </div>
    </button>
  );

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Section Tabs */}
        <div className="flex gap-3 mb-6">
          <SectionTab mode="media" icon={<MonitorPlay size={18} />} label="Media Extractor" desc="YouTube, Video & Audio" />
          <SectionTab mode="web" icon={<Globe size={18} />} label="Web Extractor" desc="Website, Document & File" />
        </div>

        {/* MEDIA SECTION */}
        {section === 'media' && (
          <div className="animate-fade-in">
            <div className={cn('flex items-center gap-3 mb-4 pb-3 border-b', dl ? 'border-[#21262d]' : 'border-[#e1e4e8]')}>
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#da3633]">
                <Play size={16} className="text-white ml-0.5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold">Media Extractor</h2>
                <p className={cn('text-xs', dl ? 'text-[#8b949e]' : 'text-[#57606a]')}>Extract transcripts, metadata from YouTube, video & audio</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 mb-4">
              {[
                { icon: <Play size={12} />, label: 'YouTube', color: '#FF0000' },
                { icon: <MonitorPlay size={12} />, label: 'Video URLs', color: '#58a6ff' },
                { icon: <Headphones size={12} />, label: 'Audio URLs', color: '#3fb950' },
              ].map(p => (
                <span key={p.label} className={cn('flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border', dl ? 'bg-[#21262d] border-[#30363d] text-[#8b949e]' : 'bg-[#f6f8fa] border-[#d0d7de] text-[#57606a]')}>
                  <span style={{ color: p.color }}>{p.icon}</span>{p.label}
                </span>
              ))}
            </div>

            <ExtractInput url={mediaUrl} setUrl={setMediaUrl} loading={mediaLoading} placeholder="https://www.youtube.com/watch?v=..."
              onExtract={() => handleExtract('media', mediaUrl, mediaSelected, setMediaLoading, setMediaError, setMediaResult, setMediaTab)}
              onClear={() => { setMediaUrl(''); setMediaResult(null); setMediaError(null); }}
              accentColor="#da3633" dl={dl}
            />

            {/* Media File Upload */}
            <div className="mb-4">
              <div className={cn(
                'flex items-center gap-3 px-4 py-3 rounded-lg border-2 border-dashed transition-colors cursor-pointer',
                dl ? 'border-[#30363d] hover:border-[#da363380] bg-[#161b2280]' : 'border-[#d0d7de] hover:border-[#cf222e80] bg-[#f6f8fa80]'
              )}
                onClick={() => document.getElementById('media-file-input')?.click()}
                onDragOver={e => { e.preventDefault(); e.stopPropagation(); }}
                onDrop={e => { e.preventDefault(); e.stopPropagation(); const f = e.dataTransfer.files[0]; if (f) handleMediaFileUpload(f); }}
              >
                <Headphones size={20} className={cn(dl ? 'text-[#8b949e]' : 'text-[#57606a]')} />
                <div className="flex-1">
                  <p className="text-sm font-medium">{mediaFileUploading ? 'Processing...' : 'Upload audio or video file'}</p>
                  <p className={cn('text-xs', dl ? 'text-[#484f58]' : 'text-[#8c959f]')}>
                    .mp3, .wav, .mp4, .mkv, .avi, .webm, .ogg, .flac, .aac, .m4a
                  </p>
                </div>
                {mediaFileUploading && <Loader2 size={16} className="animate-spin" />}
              </div>
              <input id="media-file-input" type="file" className="hidden"
                accept="audio/*,video/*,.mp3,.wav,.mp4,.mkv,.avi,.webm,.ogg,.flac,.aac,.m4a,.wma,.mov,.wmv,.srt,.vtt"
                onChange={e => { const f = e.target.files?.[0]; if (f) handleMediaFileUpload(f); e.target.value = ''; }}
              />
            </div>

            <FilterOptions show={mediaShowOpts} toggleShow={() => setMediaShowOpts(!mediaShowOpts)} selected={mediaSelected}
              options={MEDIA_EXTRACT_OPTIONS} toggleOption={(id) => toggleOption(mediaSelected, setMediaSelected, id)}
              accentColor="#da3633" dl={dl}
            />

            {mediaError && <ErrorBlock error={mediaError} />}
            {mediaResult && <ResultsPanel result={mediaResult} tabs={MEDIA_TABS} activeTab={mediaTab} setTab={setMediaTab} getCount={getCount} dl={dl} accent="#da3633" />}
            {!mediaResult && !mediaLoading && !mediaFileUploading && !mediaError && (
              <EmptyState icon={<MonitorPlay size={48} />} title="Paste a URL or upload an audio/video file" desc="Extract transcripts, captions, metadata from YouTube, video, or uploaded files" dl={dl} />
            )}
          </div>
        )}

        {/* WEB SECTION */}
        {section === 'web' && (
          <div className="animate-fade-in">
            <div className={cn('flex items-center gap-3 mb-4 pb-3 border-b', dl ? 'border-[#21262d]' : 'border-[#e1e4e8]')}>
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#1f6feb]">
                <Globe size={16} className="text-white" />
              </div>
              <div>
                <h2 className="text-sm font-semibold">Web Extractor</h2>
                <p className={cn('text-xs', dl ? 'text-[#8b949e]' : 'text-[#57606a]')}>Extract data from any website, document, or file URL</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 mb-4">
              {[
                { icon: <Globe size={12} />, label: 'Websites', color: '#58a6ff' },
                { icon: <FileText size={12} />, label: 'Documents', color: '#d2a8ff' },
                { icon: <FileUp size={12} />, label: 'Files', color: '#3fb950' },
                { icon: <Link2 size={12} />, label: 'Any URL', color: '#f0883e' },
              ].map(p => (
                <span key={p.label} className={cn('flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border', dl ? 'bg-[#21262d] border-[#30363d] text-[#8b949e]' : 'bg-[#f6f8fa] border-[#d0d7de] text-[#57606a]')}>
                  <span style={{ color: p.color }}>{p.icon}</span>{p.label}
                </span>
              ))}
            </div>

            <ExtractInput url={webUrl} setUrl={setWebUrl} loading={webLoading} placeholder="https://example.com"
              onExtract={() => handleExtract('web', webUrl, webSelected, setWebLoading, setWebError, setWebResult, setWebTab)}
              onClear={() => { setWebUrl(''); setWebResult(null); setWebError(null); }}
              accentColor="#1f6feb" dl={dl}
            />

            {/* File Upload */}
            <div className="mb-4">
              <div className={cn(
                'flex items-center gap-3 px-4 py-3 rounded-lg border-2 border-dashed transition-colors cursor-pointer',
                dl ? 'border-[#30363d] hover:border-[#484f58] bg-[#161b2280]' : 'border-[#d0d7de] hover:border-[#8c959f] bg-[#f6f8fa80]'
              )}
                onClick={() => document.getElementById('file-upload-input')?.click()}
                onDragOver={e => { e.preventDefault(); e.stopPropagation(); }}
                onDrop={e => {
                  e.preventDefault(); e.stopPropagation();
                  const file = e.dataTransfer.files[0];
                  if (file) handleFileUpload(file);
                }}
              >
                <FileUp size={20} className={cn(dl ? 'text-[#8b949e]' : 'text-[#57606a]')} />
                <div className="flex-1">
                  <p className="text-sm font-medium">{fileUploading ? 'Uploading...' : 'Upload a document'}</p>
                  <p className={cn('text-xs', dl ? 'text-[#484f58]' : 'text-[#8c959f]')}>
                    Drop a file here or click to browse — .txt, .csv, .json, .html, .xml, .md, .sql, .log
                  </p>
                </div>
                {fileUploading && <Loader2 size={16} className="animate-spin" />}
              </div>
              <input
                id="file-upload-input"
                type="file"
                className="hidden"
                accept=".txt,.csv,.json,.html,.htm,.xml,.md,.sql,.log,.js,.ts,.py,.css,.env,.yaml,.yml,.ini,.cfg,.conf,.sh,.bat"
                onChange={e => {
                  const file = e.target.files?.[0];
                  if (file) handleFileUpload(file);
                  e.target.value = '';
                }}
              />
            </div>

            <FilterOptions show={webShowOpts} toggleShow={() => setWebShowOpts(!webShowOpts)} selected={webSelected}
              options={WEB_EXTRACT_OPTIONS} toggleOption={(id) => toggleOption(webSelected, setWebSelected, id)}
              accentColor="#1f6feb" dl={dl}
            />

            {webError && <ErrorBlock error={webError} />}
            {webResult && <ResultsPanel result={webResult} tabs={WEB_TABS} activeTab={webTab} setTab={setWebTab} getCount={getCount} dl={dl} accent="#1f6feb" />}
            {!webResult && !webLoading && !fileUploading && !webError && (
              <EmptyState icon={<Globe size={48} />} title="Enter a URL or upload a document" desc="Extract emails, phone numbers, links, images, and more from any source" dl={dl} />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Shared sub-components ───────────────────────────────────────────────────

function ExtractInput({ url, setUrl, loading, placeholder, onExtract, onClear, accentColor, dl }: {
  url: string; setUrl: (v: string) => void; loading: boolean; placeholder: string;
  onExtract: () => void; onClear: () => void; accentColor: string; dl: boolean;
}) {
  return (
    <div className="mb-4">
      <label className={cn('block text-sm font-medium mb-2', dl ? 'text-[#c9d1d9]' : 'text-[#24292f]')}>
        Enter URL to extract data from
      </label>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Globe size={16} className={cn('absolute left-3 top-1/2 -translate-y-1/2', dl ? 'text-[#484f58]' : 'text-[#8c959f]')} />
          <input type="url" value={url} onChange={e => setUrl(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !loading && onExtract()}
            placeholder={placeholder}
            className={cn('w-full h-10 pl-10 pr-3 rounded-lg text-sm border outline-none transition-colors',
              dl ? 'bg-[#0d1117] border-[#30363d] text-[#e6edf3] placeholder:text-[#484f58] focus:border-[#1f6feb]'
                 : 'bg-white border-[#d0d7de] text-[#24292f] placeholder:text-[#8c959f] focus:border-[#0969da]'
            )}
          />
          {url && (
            <button onClick={onClear} className={cn('absolute right-3 top-1/2 -translate-y-1/2', dl ? 'text-[#484f58] hover:text-[#8b949e]' : 'text-[#8c959f] hover:text-[#57606a]')}>
              <X size={14} />
            </button>
          )}
        </div>
        <button onClick={onExtract} disabled={loading || !url.trim()}
          className="flex items-center gap-2 px-5 h-10 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 text-white hover:opacity-90"
          style={{ background: accentColor }}
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
          {loading ? 'Extracting...' : 'Extract'}
        </button>
      </div>
    </div>
  );
}

function FilterOptions({ show, toggleShow, selected, options, toggleOption, accentColor, dl }: {
  show: boolean; toggleShow: () => void; selected: string[];
  options: { id: string; label: string }[]; toggleOption: (id: string) => void;
  accentColor: string; dl: boolean;
}) {
  return (
    <div className="mb-4">
      <button onClick={toggleShow} className={cn('flex items-center gap-1 text-xs font-medium transition-colors', dl ? 'text-[#8b949e] hover:text-[#c9d1d9]' : 'text-[#57606a] hover:text-[#24292f]')}>
        <ChevronDown size={12} className={cn('transition-transform', show && 'rotate-180')} />
        {selected.length ? `${selected.length} filter${selected.length > 1 ? 's' : ''} selected` : 'Filter extraction (optional)'}
      </button>
      {show && (
        <div className={cn('flex flex-wrap gap-2 mt-2 p-3 rounded-lg border animate-fade-in', dl ? 'bg-[#161b22] border-[#30363d]' : 'bg-[#f6f8fa] border-[#d0d7de]')}>
          {options.map(opt => (
            <button key={opt.id} onClick={() => toggleOption(opt.id)}
              className={cn('px-3 py-1 rounded-full text-xs font-medium border transition-colors',
                selected.includes(opt.id)
                  ? 'text-white border-transparent' : dl ? 'bg-[#21262d] text-[#8b949e] border-[#30363d] hover:text-[#c9d1d9]' : 'bg-white text-[#57606a] border-[#d0d7de] hover:text-[#24292f]'
              )}
              style={selected.includes(opt.id) ? { background: accentColor, borderColor: accentColor } : undefined}
            >{opt.label}</button>
          ))}
        </div>
      )}
    </div>
  );
}

function ErrorBlock({ error }: { error: string }) {
  return <div className="mb-4 p-3 rounded-lg border border-[#f8514966] bg-[#f8514915] text-[#f85149] text-sm">{error}</div>;
}

function EmptyState({ icon, title, desc, dl }: { icon: React.ReactNode; title: string; desc: string; dl: boolean }) {
  return (
    <div className={cn('flex flex-col items-center justify-center py-16 text-center', dl ? 'text-[#484f58]' : 'text-[#8c959f]')}>
      <div className="mb-4 opacity-40">{icon}</div>
      <p className="text-lg font-medium mb-1">{title}</p>
      <p className="text-sm">{desc}</p>
    </div>
  );
}

function ResultsPanel({ result, tabs, activeTab, setTab, getCount, dl, accent }: {
  result: ExtractionResult; tabs: { id: Tab; label: string; icon: React.ReactNode }[];
  activeTab: Tab; setTab: (t: Tab) => void;
  getCount: (r: ExtractionResult | null, k: keyof ExtractionResult) => number;
  dl: boolean; accent: string;
}) {
  return (
    <div>
      <div className={cn('flex items-center gap-1 mb-4 pb-2 border-b overflow-x-auto', dl ? 'border-[#21262d]' : 'border-[#d0d7de]')}>
        {tabs.map(t => {
          const count = t.id === 'all' || t.id === 'document' || t.id === 'summary' || t.id === 'json' ? null
            : t.id === 'emails' ? getCount(result, 'emails') : t.id === 'phones' ? getCount(result, 'phone_numbers')
            : t.id === 'links' ? getCount(result, 'links') : t.id === 'images' ? getCount(result, 'images')
            : t.id === 'social' ? getCount(result, 'social_links') : t.id === 'meta' ? getCount(result, 'meta')
            : t.id === 'headings' ? getCount(result, 'headings') : t.id === 'transcript' ? (result?.transcript?.length || 0) : null;
          return (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={cn('flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap transition-colors',
                activeTab === t.id ? dl ? 'bg-[#21262d] text-[#e6edf3]' : 'bg-[#f6f8fa] text-[#24292f]' : dl ? 'text-[#8b949e] hover:text-[#c9d1d9]' : 'text-[#57606a] hover:text-[#24292f]'
              )}
              style={activeTab === t.id ? { borderBottom: `2px solid ${accent}` } : undefined}
            >
              {t.icon}{t.label}
              {count !== null && count > 0 && <span className={cn('px-1.5 py-0.5 rounded-full text-[10px] font-semibold', dl ? 'bg-[#30363d] text-[#8b949e]' : 'bg-[#eaeef2] text-[#57606a]')}>{count}</span>}
            </button>
          );
        })}
        <div className="ml-auto flex items-center gap-1 shrink-0">
          <button onClick={async () => { await copyToClipboard(JSON.stringify(result, null, 2)); toast.success('Copied JSON'); }} title="Copy JSON"
            className={cn('flex items-center justify-center w-7 h-7 rounded transition-colors', dl ? 'text-[#8b949e] hover:bg-[#21262d]' : 'text-[#57606a] hover:bg-[#f6f8fa]')}>
            <Copy size={14} />
          </button>
          <button onClick={() => downloadFile(JSON.stringify(result, null, 2), 'extraction.json', 'application/json')} title="Download JSON"
            className={cn('flex items-center justify-center w-7 h-7 rounded transition-colors', dl ? 'text-[#8b949e] hover:bg-[#21262d]' : 'text-[#57606a] hover:bg-[#f6f8fa]')}>
            <Download size={14} />
          </button>
        </div>
      </div>
      <div className={cn('rounded-lg border p-4', dl ? 'bg-[#161b22] border-[#30363d]' : 'bg-[#f6f8fa] border-[#d0d7de]')}>
        {activeTab === 'all' && <OverviewTab result={result} dl={dl} />}
        {activeTab === 'document' && <DocumentTab result={result} dl={dl} />}
        {activeTab === 'summary' && <SummaryTab result={result} dl={dl} />}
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

// ─── Result tab components ───────────────────────────────────────────────────

function DocumentTab({ result, dl }: { result: ExtractionResult; dl: boolean }) {
  if (!result.document_text) {
    return <div className={cn('py-8 text-center text-sm', dl ? 'text-[#484f58]' : 'text-[#8c959f]')}>No document content available. Transcript may be disabled for this video.</div>;
  }
  return (
    <div className="space-y-4">
      {/* Media info bar */}
      {result.media_info && (
        <div className={cn('flex flex-wrap gap-3 p-3 rounded-lg border', dl ? 'bg-[#0d1117] border-[#30363d]' : 'bg-white border-[#d0d7de]')}>
          {[
            { label: 'Channel', value: result.media_info.channel, color: '#f0883e' },
            { label: 'Duration', value: result.media_info.duration, color: '#58a6ff' },
            { label: 'Words', value: result.media_info.word_count.toLocaleString(), color: '#3fb950' },
            { label: 'Language', value: result.media_info.language.toUpperCase(), color: '#d2a8ff' },
          ].map(item => (
            <div key={item.label} className="flex items-center gap-1.5">
              <span className={cn('text-xs', dl ? 'text-[#8b949e]' : 'text-[#57606a]')}>{item.label}:</span>
              <span className="text-xs font-semibold" style={{ color: item.color }}>{item.value}</span>
            </div>
          ))}
        </div>
      )}

      {/* Full document content */}
      <div className="flex items-center justify-between">
        <h3 className={cn('text-xs font-semibold uppercase tracking-wide', dl ? 'text-[#8b949e]' : 'text-[#57606a]')}>
          Full Content (Document View)
        </h3>
        <button
          onClick={async () => { await copyToClipboard(result.document_text || ''); toast.success('Document copied'); }}
          className={cn('flex items-center gap-1 px-2 py-1 rounded text-xs font-medium', dl ? 'text-[#8b949e] hover:bg-[#21262d]' : 'text-[#57606a] hover:bg-[#eaeef2]')}
        >
          <Copy size={12} />Copy all
        </button>
      </div>
      <pre className={cn(
        'text-sm font-sans leading-relaxed whitespace-pre-wrap p-4 rounded-lg max-h-[600px] overflow-y-auto',
        dl ? 'bg-[#0d1117] text-[#e6edf3]' : 'bg-white text-[#24292f]'
      )}>
        {result.document_text}
      </pre>

      {/* Video description */}
      {result.video_description && (
        <div>
          <h3 className={cn('text-xs font-semibold uppercase tracking-wide mb-2', dl ? 'text-[#8b949e]' : 'text-[#57606a]')}>
            Video Description
          </h3>
          <div className={cn(
            'text-sm leading-relaxed whitespace-pre-wrap p-4 rounded-lg max-h-64 overflow-y-auto',
            dl ? 'bg-[#0d1117] text-[#c9d1d9]' : 'bg-white text-[#24292f]'
          )}>
            {result.video_description}
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryTab({ result, dl }: { result: ExtractionResult; dl: boolean }) {
  if (!result.content_summary && !result.key_topics?.length) {
    return <div className={cn('py-8 text-center text-sm', dl ? 'text-[#484f58]' : 'text-[#8c959f]')}>No summary available.</div>;
  }
  return (
    <div className="space-y-4">
      {/* Content Summary */}
      {result.content_summary && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className={cn('text-xs font-semibold uppercase tracking-wide', dl ? 'text-[#8b949e]' : 'text-[#57606a]')}>
              Content Summary
            </h3>
            <button
              onClick={async () => { await copyToClipboard(result.content_summary || ''); toast.success('Summary copied'); }}
              className={cn('flex items-center gap-1 px-2 py-1 rounded text-xs font-medium', dl ? 'text-[#8b949e] hover:bg-[#21262d]' : 'text-[#57606a] hover:bg-[#eaeef2]')}
            >
              <Copy size={12} />Copy
            </button>
          </div>
          <div className={cn(
            'text-sm leading-relaxed whitespace-pre-wrap p-4 rounded-lg',
            dl ? 'bg-[#0d1117] text-[#e6edf3]' : 'bg-white text-[#24292f]'
          )}>
            {result.content_summary}
          </div>
        </div>
      )}

      {/* Key Topics */}
      {result.key_topics && result.key_topics.length > 0 && (
        <div>
          <h3 className={cn('text-xs font-semibold uppercase tracking-wide mb-2', dl ? 'text-[#8b949e]' : 'text-[#57606a]')}>
            Key Topics & Frequent Words
          </h3>
          <div className="flex flex-wrap gap-2">
            {result.key_topics.map((topic, i) => (
              <span key={i} className={cn(
                'px-3 py-1.5 rounded-full text-xs font-medium border',
                i < 5
                  ? 'bg-[#1f6feb20] text-[#58a6ff] border-[#1f6feb44]'
                  : i < 10
                    ? 'bg-[#3fb95020] text-[#3fb950] border-[#3fb95044]'
                    : dl ? 'bg-[#21262d] text-[#8b949e] border-[#30363d]' : 'bg-[#f6f8fa] text-[#57606a] border-[#d0d7de]'
              )}>
                {topic}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Media info */}
      {result.media_info && (
        <div>
          <h3 className={cn('text-xs font-semibold uppercase tracking-wide mb-2', dl ? 'text-[#8b949e]' : 'text-[#57606a]')}>
            Media Information
          </h3>
          <div className={cn('grid grid-cols-2 gap-3', )}>
            {[
              { label: 'Title', value: result.media_info.title },
              { label: 'Channel', value: result.media_info.channel },
              { label: 'Duration', value: result.media_info.duration },
              { label: 'Word Count', value: result.media_info.word_count.toLocaleString() },
              { label: 'Language', value: result.media_info.language.toUpperCase() },
              { label: 'Transcript Segments', value: String(result.transcript?.length || 0) },
            ].map(item => (
              <div key={item.label} className={cn('p-3 rounded-lg border', dl ? 'bg-[#0d1117] border-[#30363d]' : 'bg-white border-[#d0d7de]')}>
                <div className={cn('text-xs mb-0.5', dl ? 'text-[#8b949e]' : 'text-[#57606a]')}>{item.label}</div>
                <div className="text-sm font-medium truncate">{item.value || '—'}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function OverviewTab({ result, dl }: { result: ExtractionResult; dl: boolean }) {
  const stats = [
    { label: 'Emails', count: result.emails.length, color: '#3fb950' },
    { label: 'Phone Numbers', count: result.phone_numbers.length, color: '#58a6ff' },
    { label: 'Links', count: result.links.length, color: '#d2a8ff' },
    { label: 'Images', count: result.images.length, color: '#f0883e' },
    { label: 'Social Links', count: result.social_links.length, color: '#f778ba' },
    { label: 'Headings', count: result.headings.length, color: '#79c0ff' },
    ...(result.transcript ? [{ label: 'Transcript', count: result.transcript.length, color: '#f1c40f' }] : []),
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
          <div key={s.label} className={cn('p-3 rounded-lg border', dl ? 'bg-[#0d1117] border-[#30363d]' : 'bg-white border-[#d0d7de]')}>
            <div className="text-2xl font-bold" style={{ color: s.color }}>{s.count}</div>
            <div className={cn('text-xs', dl ? 'text-[#8b949e]' : 'text-[#57606a]')}>{s.label}</div>
          </div>
        ))}
      </div>
      {result.important_information.length > 0 && (
        <div>
          <h3 className={cn('text-xs font-semibold uppercase tracking-wide mb-1', dl ? 'text-[#8b949e]' : 'text-[#57606a]')}>Important Information</h3>
          <ul className="space-y-1">{result.important_information.map((info, i) => <li key={i} className="text-sm flex gap-2"><span className="text-[#3fb950]">-</span> {info}</li>)}</ul>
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
        <div key={i} className={cn('flex items-center justify-between gap-2 px-3 py-2 rounded text-sm', dl ? 'hover:bg-[#21262d]' : 'hover:bg-[#eaeef2]')}>
          {isLink ? <a href={item} target="_blank" rel="noopener noreferrer" className="text-[#58a6ff] hover:underline truncate">{item}</a> : <span className="truncate">{item}</span>}
          <button onClick={async () => { await copyToClipboard(item); toast.success('Copied'); }} className={cn('shrink-0', dl ? 'text-[#484f58] hover:text-[#8b949e]' : 'text-[#8c959f] hover:text-[#57606a]')}><Copy size={12} /></button>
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
        <div key={i} className={cn('flex items-start gap-2 px-3 py-2 rounded text-sm', dl ? 'hover:bg-[#21262d]' : 'hover:bg-[#eaeef2]')}>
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
        <a key={i} href={img.src} target="_blank" rel="noopener noreferrer" className={cn('rounded-lg border overflow-hidden', dl ? 'border-[#30363d]' : 'border-[#d0d7de]')}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img.src} alt={img.alt} className="w-full h-24 object-cover" loading="lazy" onError={e => (e.currentTarget.style.display = 'none')} />
          <div className={cn('px-2 py-1 text-[10px] truncate', dl ? 'text-[#8b949e]' : 'text-[#57606a]')}>{img.alt || img.src.split('/').pop()}</div>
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
        <div key={key} className={cn('flex gap-3 px-3 py-2 rounded text-sm', dl ? 'hover:bg-[#21262d]' : 'hover:bg-[#eaeef2]')}>
          <span className={cn('shrink-0 font-mono text-xs w-40 truncate', dl ? 'text-[#79c0ff]' : 'text-[#0550ae]')}>{key}</span>
          <span className="truncate">{val}</span>
        </div>
      ))}
    </div>
  );
}

function JSONTab({ result, dl }: { result: ExtractionResult; dl: boolean }) {
  return <pre className={cn('text-xs font-mono overflow-auto max-h-96 p-3 rounded-lg', dl ? 'bg-[#0d1117] text-[#c9d1d9]' : 'bg-white text-[#24292f]')}>{JSON.stringify(result, null, 2)}</pre>;
}

const LANGUAGES = [
  { code: '', label: 'Original' },
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'Hindi' },
  { code: 'es', label: 'Spanish' },
  { code: 'fr', label: 'French' },
  { code: 'de', label: 'German' },
  { code: 'zh', label: 'Chinese' },
  { code: 'ja', label: 'Japanese' },
  { code: 'ko', label: 'Korean' },
  { code: 'ar', label: 'Arabic' },
  { code: 'pt', label: 'Portuguese' },
  { code: 'ru', label: 'Russian' },
  { code: 'bn', label: 'Bengali' },
  { code: 'ta', label: 'Tamil' },
  { code: 'te', label: 'Telugu' },
  { code: 'mr', label: 'Marathi' },
  { code: 'gu', label: 'Gujarati' },
  { code: 'kn', label: 'Kannada' },
  { code: 'ml', label: 'Malayalam' },
  { code: 'pa', label: 'Punjabi' },
  { code: 'ur', label: 'Urdu' },
  { code: 'it', label: 'Italian' },
  { code: 'nl', label: 'Dutch' },
  { code: 'tr', label: 'Turkish' },
  { code: 'th', label: 'Thai' },
  { code: 'vi', label: 'Vietnamese' },
];

function TranscriptTab({ transcript, transcriptText, dl }: { transcript?: TranscriptSegment[]; transcriptText?: string; dl: boolean }) {
  const [targetLang, setTargetLang] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [translatedSegments, setTranslatedSegments] = useState<string[]>([]);
  const [translating, setTranslating] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingIndex, setSpeakingIndex] = useState(-1);

  if (!transcript?.length) return <div className={cn('py-8 text-center text-sm', dl ? 'text-[#484f58]' : 'text-[#8c959f]')}>No transcript available.</div>;

  const fmt = (ms: number) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`; };

  const handleTranslate = async () => {
    if (!targetLang || !transcriptText) return;
    setTranslating(true);
    try {
      // Use server-side translate API to avoid CORS issues
      // Translate full text
      const textRes = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: transcriptText, targetLang }),
      });
      const textData = await textRes.json();
      if (!textRes.ok) throw new Error(textData.error || 'Translation failed');
      if (textData.translatedText) setTranslatedText(textData.translatedText);

      // Translate segments in batches (all segments)
      const allSegTexts = transcript.map(s => s.text);
      const allTranslated: string[] = [];
      const chunkSize = 50;

      for (let i = 0; i < allSegTexts.length; i += chunkSize) {
        const chunk = allSegTexts.slice(i, i + chunkSize);
        try {
          const segRes = await fetch('/api/translate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ segments: chunk, targetLang }),
          });
          const segData = await segRes.json();
          if (segData.translatedSegments) {
            allTranslated.push(...segData.translatedSegments);
          } else {
            allTranslated.push(...chunk);
          }
        } catch {
          allTranslated.push(...chunk);
        }
      }
      setTranslatedSegments(allTranslated);

      toast.success(`Translated to ${LANGUAGES.find(l => l.code === targetLang)?.label}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Translation failed');
    } finally {
      setTranslating(false);
    }
  };

  const detectLang = (text: string): string => {
    if (/[\u0900-\u097F]/.test(text)) return 'hi-IN';
    if (/[\u0980-\u09FF]/.test(text)) return 'bn-IN';
    if (/[\u0C00-\u0C7F]/.test(text)) return 'te-IN';
    if (/[\u0B80-\u0BFF]/.test(text)) return 'ta-IN';
    if (/[\u0A00-\u0A7F]/.test(text)) return 'pa-IN';
    if (/[\u0A80-\u0AFF]/.test(text)) return 'gu-IN';
    if (/[\u0B00-\u0B7F]/.test(text)) return 'or-IN';
    if (/[\u0D00-\u0D7F]/.test(text)) return 'ml-IN';
    if (/[\u0C80-\u0CFF]/.test(text)) return 'kn-IN';
    if (/[\u0600-\u06FF]/.test(text)) return 'ar';
    if (/[\u4E00-\u9FFF]/.test(text)) return 'zh-CN';
    if (/[\u3040-\u30FF]/.test(text)) return 'ja-JP';
    if (/[\uAC00-\uD7AF]/.test(text)) return 'ko-KR';
    return 'en-US';
  };

  const handleSpeak = (text: string, index: number = -1) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      toast.error('Text-to-speech not supported');
      return;
    }

    // Stop if already speaking same segment
    if (isSpeaking && speakingIndex === index) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      setSpeakingIndex(-1);
      return;
    }

    window.speechSynthesis.cancel();

    // Split long text into chunks (browsers have ~200 char limits on some voices)
    const maxChunk = 200;
    const chunks: string[] = [];
    let remaining = text;
    while (remaining.length > 0) {
      if (remaining.length <= maxChunk) {
        chunks.push(remaining);
        break;
      }
      // Find a good break point
      let breakAt = remaining.lastIndexOf(' ', maxChunk);
      if (breakAt < maxChunk / 2) breakAt = maxChunk;
      chunks.push(remaining.slice(0, breakAt));
      remaining = remaining.slice(breakAt).trimStart();
    }

    const lang = (targetLang && translatedText) ? targetLang : detectLang(text);

    // Find best matching voice
    const voices = window.speechSynthesis.getVoices();
    const matchVoice = voices.find(v => v.lang.startsWith(lang.split('-')[0])) || voices[0];

    let chunkIndex = 0;
    const speakNext = () => {
      if (chunkIndex >= chunks.length) {
        setIsSpeaking(false);
        setSpeakingIndex(-1);
        return;
      }
      const utterance = new SpeechSynthesisUtterance(chunks[chunkIndex]);
      utterance.lang = lang;
      if (matchVoice) utterance.voice = matchVoice;
      utterance.rate = 0.9;
      utterance.onend = () => { chunkIndex++; speakNext(); };
      utterance.onerror = () => { setIsSpeaking(false); setSpeakingIndex(-1); };
      window.speechSynthesis.speak(utterance);
    };

    setIsSpeaking(true);
    setSpeakingIndex(index);

    // Voices may not be loaded yet — wait for them
    if (voices.length === 0) {
      window.speechSynthesis.onvoiceschanged = () => speakNext();
    } else {
      speakNext();
    }
  };

  const handleSpeakAll = () => {
    const text = (targetLang && translatedText) ? translatedText : (transcriptText || '');
    handleSpeak(text.slice(0, 3000));
  };

  const handleStopSpeaking = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setSpeakingIndex(-1);
  };

  const displayText = (targetLang && translatedText) ? translatedText : transcriptText;
  const getSegText = (i: number, original: string) => {
    if (targetLang && translatedSegments[i]) return translatedSegments[i];
    return original;
  };

  return (
    <div className="space-y-4">
      {/* ── Toolbar: Translate + Read Aloud ────────────────────── */}
      <div className={cn('flex flex-wrap items-center gap-2 p-3 rounded-lg border', dl ? 'bg-[#0d1117] border-[#30363d]' : 'bg-white border-[#d0d7de]')}>
        {/* Translate */}
        <select
          value={targetLang}
          onChange={e => { setTargetLang(e.target.value); setTranslatedText(''); setTranslatedSegments([]); }}
          className={cn('px-2 py-1.5 rounded text-xs border', dl ? 'bg-[#161b22] border-[#30363d] text-[#e6edf3]' : 'bg-[#f6f8fa] border-[#d0d7de] text-[#24292f]')}
        >
          {LANGUAGES.map(l => (
            <option key={l.code} value={l.code}>{l.label}</option>
          ))}
        </select>
        <button
          onClick={handleTranslate}
          disabled={!targetLang || translating}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors disabled:opacity-40',
            'bg-[#1f6feb] text-white hover:bg-[#1a60d2]'
          )}
        >
          {translating ? <Loader2 size={12} className="animate-spin" /> : <Globe size={12} />}
          {translating ? 'Translating...' : 'Translate'}
        </button>

        <div className={cn('w-px h-5', dl ? 'bg-[#30363d]' : 'bg-[#d0d7de]')} />

        {/* Read Aloud */}
        <button
          onClick={isSpeaking ? handleStopSpeaking : handleSpeakAll}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors',
            isSpeaking ? 'bg-[#da3633] text-white hover:bg-[#b62324]' : dl ? 'bg-[#21262d] text-[#e6edf3] hover:bg-[#30363d]' : 'bg-[#f6f8fa] text-[#24292f] hover:bg-[#eaeef2]'
          )}
        >
          {isSpeaking ? <><X size={12} /> Stop</> : <><Play size={12} /> Read Aloud</>}
        </button>

        {targetLang && translatedText && (
          <span className={cn('text-xs', dl ? 'text-[#3fb950]' : 'text-[#1a7f37]')}>
            Translated to {LANGUAGES.find(l => l.code === targetLang)?.label}
          </span>
        )}
      </div>

      {/* ── Full Transcript ────────────────────────────────────── */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className={cn('text-xs font-semibold uppercase tracking-wide', dl ? 'text-[#8b949e]' : 'text-[#57606a]')}>
            Full Transcript ({transcript.length} segments)
            {targetLang && translatedText && <span className="text-[#58a6ff] ml-2">— {LANGUAGES.find(l => l.code === targetLang)?.label}</span>}
          </h3>
          <button onClick={async () => { await copyToClipboard((translatedText ? `ORIGINAL:\n${transcriptText}\n\nTRANSLATED (${LANGUAGES.find(l => l.code === targetLang)?.label}):\n${translatedText}` : transcriptText) || ''); toast.success('Copied'); }}
            className={cn('flex items-center gap-1 px-2 py-1 rounded text-xs font-medium', dl ? 'text-[#8b949e] hover:bg-[#21262d]' : 'text-[#57606a] hover:bg-[#eaeef2]')}>
            <Copy size={12} />Copy all
          </button>
        </div>

        {/* Show both original and translated when translated */}
        {targetLang && translatedText ? (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <p className={cn('text-[10px] uppercase font-semibold tracking-wide mb-1', dl ? 'text-[#f0883e]' : 'text-[#9a6700]')}>Original</p>
              <div className={cn('p-3 rounded-lg text-sm leading-relaxed max-h-64 overflow-y-auto', dl ? 'bg-[#0d1117] border border-[#30363d]' : 'bg-white border border-[#d0d7de]')}>
                {transcriptText}
              </div>
            </div>
            <div>
              <p className={cn('text-[10px] uppercase font-semibold tracking-wide mb-1', dl ? 'text-[#58a6ff]' : 'text-[#0969da]')}>
                {LANGUAGES.find(l => l.code === targetLang)?.label}
              </p>
              <div className={cn('p-3 rounded-lg text-sm leading-relaxed max-h-64 overflow-y-auto', dl ? 'bg-[#0d1117] border border-[#1f6feb44]' : 'bg-[#ddf4ff] border border-[#54aeff44]')}>
                {translatedText}
              </div>
            </div>
          </div>
        ) : (
          <div className={cn('p-3 rounded-lg text-sm leading-relaxed max-h-64 overflow-y-auto', dl ? 'bg-[#0d1117]' : 'bg-white')}>
            {transcriptText}
          </div>
        )}
      </div>

      {/* ── Timestamped Segments ────────────────────────────────── */}
      <div>
        <h3 className={cn('text-xs font-semibold uppercase tracking-wide mb-2', dl ? 'text-[#8b949e]' : 'text-[#57606a]')}>Timestamped Segments</h3>
        <div className="space-y-0.5 max-h-[500px] overflow-y-auto">
          {transcript.map((seg, i) => {
            const hasTranslation = targetLang && translatedSegments[i] && translatedSegments[i] !== seg.text;
            return (
              <div key={i} className={cn(
                'flex items-start gap-2 px-3 py-2 rounded text-sm group',
                speakingIndex === i ? (dl ? 'bg-[#1f6feb20]' : 'bg-[#ddf4ff]') : dl ? 'hover:bg-[#21262d]' : 'hover:bg-[#eaeef2]'
              )}>
                <span className={cn('shrink-0 font-mono text-xs w-12 pt-0.5', dl ? 'text-[#58a6ff]' : 'text-[#0969da]')}>{fmt(seg.offset)}</span>
                <div className="flex-1 min-w-0">
                  {/* Original text */}
                  <div>{seg.text}</div>
                  {/* Translated text below original */}
                  {hasTranslation && (
                    <div className={cn('mt-1 text-xs', dl ? 'text-[#58a6ff]' : 'text-[#0969da]')}>
                      {translatedSegments[i]}
                    </div>
                  )}
                </div>
                <button
                  onClick={() => handleSpeak(hasTranslation ? translatedSegments[i] : seg.text, i)}
                  title="Read this segment"
                  className={cn(
                    'shrink-0 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded mt-0.5',
                    speakingIndex === i ? 'opacity-100 text-[#da3633]' : dl ? 'text-[#8b949e] hover:text-[#e6edf3]' : 'text-[#57606a] hover:text-[#24292f]'
                  )}
                >
                  {speakingIndex === i ? <X size={12} /> : <Play size={12} />}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Empty({ dl, label }: { dl: boolean; label: string }) {
  return <div className={cn('py-8 text-center text-sm', dl ? 'text-[#484f58]' : 'text-[#8c959f]')}>No {label}s found</div>;
}
