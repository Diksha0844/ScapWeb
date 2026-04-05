'use client';

import { useState, useRef, useEffect } from 'react';
import toast from 'react-hot-toast';
import { useEditorStore } from '@/store/editorStore';
import { THEME_OPTIONS } from '@/lib/themes';
import LanguageSelector from './LanguageSelector';
import {
  Wand2, Minimize2, Clipboard, Download, Image as ImageIcon, GitCompare,
  History, ChevronDown, Share2, SlidersHorizontal,
  Scan, Loader2, Database,
} from 'lucide-react';
import { cn, copyToClipboard, downloadFile, exportAsImage, buildShareUrl } from '@/lib/utils';
import { findLanguageById } from '@/lib/languages';

// ─── Small reusable button ────────────────────────────────────────────────────
function TBtn({
  onClick, disabled, title, children, active, accent,
}: {
  onClick: () => void;
  disabled?: boolean;
  title?: string;
  children: React.ReactNode;
  active?: boolean;
  accent?: boolean;
}) {
  const dl = useEditorStore(s => s.isDarkMode);
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={cn(
        'flex items-center gap-1.5 px-3 h-8 rounded text-sm font-medium transition-all select-none',
        'disabled:opacity-40 disabled:cursor-not-allowed',
        accent
          ? 'bg-[#238636] text-white hover:bg-[#2ea043]'
          : active
            ? dl ? 'bg-[#1f6feb] text-white' : 'bg-[#0969da] text-white'
            : dl
              ? 'bg-[#21262d] text-[#e6edf3] hover:bg-[#30363d] border border-[#30363d]'
              : 'bg-white text-[#24292f] hover:bg-[#f6f8fa] border border-[#d0d7de]'
      )}
    >
      {children}
    </button>
  );
}

// ─── Download dropdown ────────────────────────────────────────────────────────
function DownloadMenu() {
  const { code, language, isDarkMode: dl } = useEditorStore();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const langObj = findLanguageById(language);
  const ext = langObj?.extension ?? 'txt';

  const downloads = [
    { label: `.${ext} (current language)`, filename: `code.${ext}` },
    { label: '.txt (plain text)',           filename: 'code.txt' },
    { label: '.json (JSON)',                filename: 'code.json' },
    { label: '.sql (SQL)',                  filename: 'code.sql' },
  ];

  return (
    <div ref={ref} className="relative">
      <TBtn onClick={() => setOpen(v => !v)} title="Download file">
        <Download size={14} />
        <ChevronDown size={12} className={cn('transition-transform', open && 'rotate-180')} />
      </TBtn>

      {open && (
        <div className={cn(
          'absolute right-0 top-full mt-1 w-52 rounded-lg shadow-2xl z-50 py-1 animate-fade-in',
          dl ? 'bg-[#161b22] border border-[#30363d] text-[#e6edf3]'
             : 'bg-white border border-[#d0d7de] text-[#24292f]'
        )}>
          {downloads.map(d => (
            <button
              key={d.filename}
              onClick={() => { downloadFile(code, d.filename); setOpen(false); }}
              className={cn(
                'w-full text-left px-4 py-2 text-sm transition-colors',
                dl ? 'hover:bg-[#21262d]' : 'hover:bg-[#f6f8fa]'
              )}
            >
              {d.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Settings popover ─────────────────────────────────────────────────────────
function SettingsMenu() {
  const {
    theme, setTheme, fontFamily, setFontFamily, fontSize, setFontSize,
    tabSize, setTabSize,
    showLineNumbers, toggleLineNumbers, wordWrap, toggleWordWrap,
    minimap, toggleMinimap, isDarkMode: dl,
  } = useEditorStore();

  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const Panel: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
    <div>
      <p className={cn('text-[10px] uppercase font-semibold tracking-widest mb-1.5', dl ? 'text-[#8b949e]' : 'text-[#57606a]')}>
        {label}
      </p>
      {children}
    </div>
  );

  const fonts = ['Fira Code', 'JetBrains Mono', 'Consolas', 'Courier New'];

  return (
    <div ref={ref} className="relative">
      <TBtn onClick={() => setOpen(v => !v)} title="Editor settings" active={open}>
        <SlidersHorizontal size={14} />
      </TBtn>

      {open && (
        <div className={cn(
          'absolute right-0 top-full mt-1 w-72 rounded-lg shadow-2xl z-50 p-4 space-y-4 animate-fade-in',
          dl ? 'bg-[#161b22] border border-[#30363d] text-[#e6edf3]'
             : 'bg-white border border-[#d0d7de] text-[#24292f]'
        )}>
          {/* Theme */}
          <Panel label="Theme">
            <div className="grid grid-cols-2 gap-1.5">
              {THEME_OPTIONS.map(t => (
                <button
                  key={t.id}
                  onClick={() => setTheme(t.id)}
                  className={cn(
                    'flex items-center gap-2 px-3 py-1.5 rounded text-sm transition-colors',
                    theme === t.id
                      ? 'bg-[#1f6feb] text-white'
                      : dl ? 'hover:bg-[#21262d]' : 'hover:bg-[#f6f8fa]'
                  )}
                >
                  <span
                    className="w-3 h-3 rounded-full shrink-0 ring-1 ring-white/20"
                    style={{ background: t.colors.background }}
                  />
                  {t.label}
                </button>
              ))}
            </div>
          </Panel>

          {/* Font family */}
          <Panel label="Font Family">
            <div className="grid grid-cols-2 gap-1.5">
              {fonts.map(f => (
                <button
                  key={f}
                  onClick={() => setFontFamily(f as never)}
                  style={{ fontFamily: f }}
                  className={cn(
                    'px-3 py-1.5 rounded text-sm transition-colors text-left',
                    fontFamily === f
                      ? 'bg-[#1f6feb] text-white'
                      : dl ? 'hover:bg-[#21262d]' : 'hover:bg-[#f6f8fa]'
                  )}
                >
                  {f}
                </button>
              ))}
            </div>
          </Panel>

          {/* Font size */}
          <Panel label={`Font Size (${fontSize}px)`}>
            <input
              type="range" min={10} max={24} value={fontSize}
              onChange={e => setFontSize(+e.target.value)}
              className="w-full accent-[#1f6feb]"
            />
            <div className="flex justify-between text-xs opacity-40 mt-0.5">
              <span>10</span><span>24</span>
            </div>
          </Panel>

          {/* Tab size */}
          <Panel label="Tab Size">
            <div className="flex gap-1.5">
              {[2, 4, 6, 8].map(sz => (
                <button
                  key={sz}
                  onClick={() => setTabSize(sz)}
                  className={cn(
                    'flex-1 py-1.5 rounded text-sm font-medium transition-colors',
                    tabSize === sz
                      ? 'bg-[#1f6feb] text-white'
                      : dl ? 'hover:bg-[#21262d] bg-[#0d1117]' : 'hover:bg-[#f6f8fa] bg-[#f6f8fa]'
                  )}
                >
                  {sz}
                </button>
              ))}
            </div>
          </Panel>

          {/* Toggles */}
          <Panel label="Editor Options">
            <div className="space-y-2.5">
              {[
                { label: 'Line Numbers',    value: showLineNumbers, toggle: toggleLineNumbers },
                { label: 'Word Wrap',       value: wordWrap,        toggle: toggleWordWrap    },
                { label: 'Minimap',         value: minimap,         toggle: toggleMinimap     },
              ].map(opt => (
                <div key={opt.label} className="flex items-center justify-between">
                  <span className="text-sm">{opt.label}</span>
                  <button
                    onClick={opt.toggle}
                    className={cn(
                      'relative w-[52px] h-[26px] rounded-full transition-all duration-300 cursor-pointer',
                      'focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1f6feb] focus-visible:ring-offset-1',
                      opt.value
                        ? 'bg-[#238636] shadow-[inset_0_1px_4px_rgba(0,0,0,0.2)]'
                        : dl
                          ? 'bg-[#30363d] shadow-[inset_0_1px_4px_rgba(0,0,0,0.3)]'
                          : 'bg-[#d0d7de] shadow-[inset_0_1px_4px_rgba(0,0,0,0.1)]'
                    )}
                    role="switch"
                    aria-checked={opt.value}
                  >
                    {/* ON label */}
                    <span className={cn(
                      'absolute left-1.5 top-1/2 -translate-y-1/2 text-[9px] font-bold uppercase tracking-wide transition-opacity duration-200',
                      opt.value ? 'opacity-100 text-white' : 'opacity-0'
                    )}>
                      ON
                    </span>
                    {/* OFF label */}
                    <span className={cn(
                      'absolute right-1.5 top-1/2 -translate-y-1/2 text-[9px] font-bold uppercase tracking-wide transition-opacity duration-200',
                      opt.value ? 'opacity-0' : dl ? 'opacity-60 text-[#8b949e]' : 'opacity-60 text-[#57606a]'
                    )}>
                      OFF
                    </span>
                    {/* Thumb */}
                    <span className={cn(
                      'absolute top-[3px] w-5 h-5 rounded-full bg-white shadow-md transition-all duration-300',
                      opt.value ? 'left-[27px]' : 'left-[3px]'
                    )} />
                  </button>
                </div>
              ))}
            </div>
          </Panel>

          {/* Keyboard shortcuts */}
          <Panel label="Keyboard Shortcuts">
            <div className="space-y-1">
              {[
                { keys: 'Ctrl + S', action: 'Format / Beautify' },
                { keys: 'Ctrl + Z', action: 'Undo' },
                { keys: 'Ctrl + Shift + Z', action: 'Redo' },
                { keys: 'Ctrl + D', action: 'Select next match' },
                { keys: 'Ctrl + /', action: 'Toggle comment' },
              ].map(s => (
                <div key={s.keys} className="flex items-center justify-between text-xs">
                  <span className="opacity-60">{s.action}</span>
                  <kbd className={cn(
                    'px-1.5 py-0.5 rounded text-[10px] font-mono font-medium',
                    dl ? 'bg-[#0d1117] text-[#8b949e]' : 'bg-[#f6f8fa] text-[#57606a]'
                  )}>
                    {s.keys}
                  </kbd>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      )}
    </div>
  );
}

// ─── Main Toolbar ─────────────────────────────────────────────────────────────
export default function Toolbar() {
  const {
    code, language, isDarkMode: dl,
    formatCode, minifyCode, autoDetect,
    isDiffMode, toggleDiffMode,
    isFormatting,
    toggleHistory, isHistoryOpen,
    toggleSqlPanel, isSqlPanelOpen,
    setDiffCode,
  } = useEditorStore();

  const langObj  = findLanguageById(language);
  const canFmt   = langObj?.canFormat  ?? false;
  const canMin   = langObj?.canMinify  ?? false;
  const hasCode  = Boolean(code.trim());

  const handleCopy = async () => {
    const ok = await copyToClipboard(code);
    ok ? toast.success('Copied to clipboard!') : toast.error('Copy failed');
  };

  const handleShare = () => {
    const url = buildShareUrl(code, language);
    copyToClipboard(url);
    toast.success('Share link copied!');
  };

  const handleExport = async () => {
    try {
      await exportAsImage('monaco-wrapper', `code-${Date.now()}.png`);
      toast.success('Image exported!');
    } catch {
      toast.error('Export failed');
    }
  };

  const handleFormat = async () => {
    await formatCode();
    const { error } = useEditorStore.getState();
    if (!error) toast.success('Code formatted!');
  };

  const handleMinify = () => {
    minifyCode();
    const { error } = useEditorStore.getState();
    if (!error) toast.success('Code minified!');
  };

  const handleDiff = () => {
    if (!isDiffMode) setDiffCode('');
    toggleDiffMode();
  };

  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-2 px-4 py-2 shrink-0 border-b',
        dl
          ? 'bg-[#161b22] border-[#30363d]'
          : 'bg-[#f6f8fa] border-[#d0d7de]'
      )}
    >
      {/* Language selector */}
      <LanguageSelector />

      {/* Auto-detect */}
      <TBtn onClick={autoDetect} disabled={!hasCode} title="Auto-detect language">
        <Scan size={14} />
        <span className="hidden sm:inline">Detect</span>
      </TBtn>

      <Divider dl={dl} />

      {/* Beautify */}
      <TBtn
        onClick={handleFormat}
        disabled={!hasCode || !canFmt || isFormatting}
        title={canFmt ? 'Beautify / Format code (Ctrl+S)' : 'Formatting not supported for this language'}
        accent
      >
        {isFormatting
          ? <Loader2 size={14} className="animate-spin" />
          : <Wand2 size={14} />
        }
        <span className="hidden sm:inline">{isFormatting ? 'Formatting…' : 'Beautify'}</span>
      </TBtn>

      {/* SQL Formatter Options (side panel) */}
      <TBtn onClick={toggleSqlPanel} title="SQL Formatter Settings" active={isSqlPanelOpen}>
        <Database size={14} />
        <span className="hidden sm:inline">SQL Options</span>
      </TBtn>

      {/* Minify */}
      <TBtn
        onClick={handleMinify}
        disabled={!hasCode || !canMin}
        title={canMin ? 'Minify code' : 'Minification not supported for this language'}
      >
        <Minimize2 size={14} />
        <span className="hidden sm:inline">Minify</span>
      </TBtn>

      <Divider dl={dl} />

      {/* Copy */}
      <TBtn onClick={handleCopy} disabled={!hasCode} title="Copy to clipboard">
        <Clipboard size={14} />
        <span className="hidden sm:inline">Copy</span>
      </TBtn>

      {/* Download */}
      <DownloadMenu />

      {/* Export image */}
      <TBtn onClick={handleExport} disabled={!hasCode} title="Export as PNG (Carbon-style)">
        <ImageIcon size={14} />
        <span className="hidden sm:inline">Export</span>
      </TBtn>

      <Divider dl={dl} />

      {/* Diff mode */}
      <TBtn onClick={handleDiff} title="Toggle diff / compare mode" active={isDiffMode}>
        <GitCompare size={14} />
        <span className="hidden sm:inline">Diff</span>
      </TBtn>

      {/* Settings */}
      <SettingsMenu />

      {/* Spacer */}
      <span className="flex-1" />

      {/* History */}
      <TBtn onClick={toggleHistory} title="View snippet history" active={isHistoryOpen}>
        <History size={14} />
        <span className="hidden sm:inline">History</span>
      </TBtn>

      {/* Share */}
      <TBtn onClick={handleShare} disabled={!hasCode} title="Copy shareable link">
        <Share2 size={14} />
        <span className="hidden sm:inline">Share</span>
      </TBtn>
    </div>
  );
}

function Divider({ dl }: { dl: boolean }) {
  return (
    <div className={cn('w-px h-6 shrink-0', dl ? 'bg-[#30363d]' : 'bg-[#d0d7de]')} />
  );
}
