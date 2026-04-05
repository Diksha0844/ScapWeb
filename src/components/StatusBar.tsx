'use client';

import { useMemo } from 'react';
import toast from 'react-hot-toast';
import { useEditorStore } from '@/store/editorStore';
import { cn } from '@/lib/utils';
import { findLanguageById } from '@/lib/languages';
import { AlertCircle, CheckCircle2, Info, Save } from 'lucide-react';

export default function StatusBar() {
  const { code, language, isDarkMode: dl, jsonError, error, saveToHistory, tabSize } = useEditorStore();

  const stats = useMemo(() => {
    const lines = code ? code.split('\n').length : 0;
    const chars = code.length;
    const words = code.trim() ? code.trim().split(/\s+/).length : 0;
    const bytes = new Blob([code]).size;
    return { lines, chars, words, bytes };
  }, [code]);

  const langObj = findLanguageById(language);
  const langLabel = langObj?.label ?? language;

  return (
    <div
      className={cn(
        'flex items-center justify-between px-4 h-7 text-xs shrink-0 select-none border-t',
        dl
          ? 'bg-[#0d1117] border-[#30363d] text-[#8b949e]'
          : 'bg-[#f6f8fa] border-[#d0d7de] text-[#57606a]'
      )}
    >
      {/* Left: error / status message */}
      <div className="flex items-center gap-2 min-w-0">
        {jsonError ? (
          <>
            <AlertCircle size={11} className="shrink-0 text-[#f85149]" />
            <span className="text-[#f85149] truncate">JSON Error: {jsonError}</span>
          </>
        ) : error ? (
          <>
            <AlertCircle size={11} className="shrink-0 text-[#f85149]" />
            <span className="text-[#f85149] truncate">{error}</span>
          </>
        ) : code.trim() ? (
          <>
            <CheckCircle2 size={11} className="shrink-0 text-[#3fb950]" />
            <span className="text-[#3fb950]">Ready</span>
          </>
        ) : (
          <>
            <Info size={11} className="shrink-0 opacity-40" />
            <span className="opacity-40">Paste or type your code…</span>
          </>
        )}
      </div>

      {/* Right: stats */}
      <div className="flex items-center gap-4 shrink-0">
        <Stat label="Ln" value={stats.lines.toLocaleString()} />
        <Stat label="Ch" value={stats.chars.toLocaleString()} />
        <Stat label="Words" value={stats.words.toLocaleString()} />
        <Stat
          label="Size"
          value={stats.bytes > 1024
            ? `${(stats.bytes / 1024).toFixed(1)} KB`
            : `${stats.bytes} B`}
        />
        <Stat label="Tab" value={String(tabSize)} />
        <div className={cn(
          'flex items-center gap-1 font-medium',
          dl ? 'text-[#58a6ff]' : 'text-[#0969da]'
        )}>
          <span>{langLabel}</span>
        </div>
        <span>UTF-8</span>
        {code.trim() && (
          <button
            onClick={() => { saveToHistory(); toast.success('Saved to history!'); }}
            title="Save to history"
            className={cn(
              'flex items-center gap-1 px-1.5 py-0.5 rounded transition-colors',
              dl ? 'hover:bg-[#21262d] text-[#8b949e]' : 'hover:bg-[#e1e4e8] text-[#57606a]'
            )}
          >
            <Save size={11} />
            <span>Save</span>
          </button>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <span>
      <span className="opacity-50">{label}: </span>
      <span className="font-medium">{value}</span>
    </span>
  );
}
