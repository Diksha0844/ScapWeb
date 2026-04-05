'use client';

import { useEffect } from 'react';
import dynamic from 'next/dynamic';
import { Toaster } from 'react-hot-toast';
import { useEditorStore } from '@/store/editorStore';
import { parseShareUrl } from '@/lib/utils';
import Header from '@/components/Header';
import Toolbar from '@/components/Toolbar';
import ErrorBanner from '@/components/ErrorBanner';
import StatusBar from '@/components/StatusBar';
import HistoryPanel from '@/components/HistoryPanel';
import SqlFormatterPanel from '@/components/SqlFormatterPanel';
import Sidebar from '@/components/Sidebar';
import ExtractorView from '@/components/ExtractorView';

// Lazy-load heavy editor components (ssr: false required for Monaco)
const CodeEditor = dynamic(() => import('@/components/CodeEditor'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center text-sm animate-pulse"
         style={{ background: '#1e1e1e', color: '#6e7681' }}>
      Loading editor...
    </div>
  ),
});
const DiffViewer = dynamic(() => import('@/components/DiffViewer'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center text-sm animate-pulse"
         style={{ background: '#1e1e1e', color: '#6e7681' }}>
      Loading diff viewer...
    </div>
  ),
});
const WelcomeOverlay = dynamic(() => import('@/components/WelcomeOverlay'), { ssr: false });

export default function Home() {
  const { isDarkMode, isDiffMode, activeView, setCode, setLanguage, setError, error } = useEditorStore();

  // ── Apply dark/light class to <html> ─────────────────────────────────────
  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
      root.classList.remove('light-mode');
    } else {
      root.classList.remove('dark');
      root.classList.add('light-mode');
    }
  }, [isDarkMode]);

  // ── Load shared snippet from URL hash ────────────────────────────────────
  useEffect(() => {
    const shared = parseShareUrl();
    if (shared) {
      setCode(shared.code);
      setLanguage(shared.language);
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Clear transient error after 6 s ──────────────────────────────────────
  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(null), 6000);
    return () => clearTimeout(t);
  }, [error, setError]);

  const dl = isDarkMode;

  return (
    <div
      className="flex h-full overflow-hidden"
      style={{
        background: dl ? '#0d1117' : '#ffffff',
        color:      dl ? '#e6edf3' : '#24292f',
      }}
    >
      {/* ── Sidebar navigation ─────────────────────────────────────────────── */}
      <Sidebar />

      {/* ── Main content area ──────────────────────────────────────────────── */}
      <div className="flex flex-col flex-1 overflow-hidden">

        {/* ── Formatter view ─────────────────────────────────────────────── */}
        {activeView === 'formatter' && (
          <>
            <Header />
            <Toolbar />
            <ErrorBanner />
            <main className="flex-1 overflow-hidden relative">
              {isDiffMode ? <DiffViewer /> : <CodeEditor />}
              <WelcomeOverlay />
            </main>
            <StatusBar />
          </>
        )}

        {/* ── Extractor view ─────────────────────────────────────────────── */}
        {activeView === 'extractor' && (
          <>
            <ExtractorHeader dl={dl} />
            <ExtractorView />
          </>
        )}
      </div>

      {/* ── Sliding panels ──────────────────────────────────────────────────── */}
      <HistoryPanel />
      <SqlFormatterPanel />

      {/* ── Toast notifications ────────────────────────────────────────────── */}
      <Toaster
        position="bottom-right"
        toastOptions={{
          duration: 2500,
          style: {
            background: dl ? '#21262d' : '#ffffff',
            color:      dl ? '#e6edf3' : '#24292f',
            border:     `1px solid ${dl ? '#30363d' : '#d0d7de'}`,
            borderRadius: '8px',
            fontSize:   '13px',
            padding:    '10px 14px',
          },
          success: {
            iconTheme: { primary: '#3fb950', secondary: 'transparent' },
          },
          error: {
            iconTheme: { primary: '#f85149', secondary: 'transparent' },
          },
        }}
      />
    </div>
  );
}

// ─── Extractor header (lightweight) ──────────────────────────────────────────
import { cn } from '@/lib/utils';
import { Globe } from 'lucide-react';

function ExtractorHeader({ dl }: { dl: boolean }) {
  return (
    <header
      className={cn(
        'flex items-center justify-between px-4 h-12 shrink-0 border-b select-none',
        dl ? 'bg-[#0d1117] border-[#30363d]' : 'bg-white border-[#d0d7de]'
      )}
    >
      <div className="flex items-center gap-2.5">
        <div className="flex items-center justify-center w-7 h-7 rounded-md bg-[#da3633]">
          <Globe size={16} className="text-white" />
        </div>
        <div className="flex items-baseline gap-1.5">
          <span className="text-base font-bold tracking-tight">ScapWeb</span>
          <span className={cn('text-xs font-medium', dl ? 'text-[#8b949e]' : 'text-[#57606a]')}>
            Data Extractor
          </span>
        </div>
      </div>
      <div className="hidden md:flex items-center gap-2 text-xs">
        {['Cheerio', 'Web Scraper', 'YouTube'].map(b => (
          <span key={b} className={cn(
            'px-2 py-0.5 rounded-full font-medium',
            dl ? 'bg-[#21262d] text-[#8b949e] border border-[#30363d]' : 'bg-[#f6f8fa] text-[#57606a] border border-[#d0d7de]'
          )}>{b}</span>
        ))}
      </div>
    </header>
  );
}
