'use client';

import { useEditorStore } from '@/store/editorStore';
import { cn, formatTimestamp } from '@/lib/utils';
import { X, Clock, Trash2, ArrowDownToLine } from 'lucide-react';
import { findLanguageById } from '@/lib/languages';

export default function HistoryPanel() {
  const {
    history, isHistoryOpen, closeHistory,
    loadFromHistory, clearHistory, isDarkMode: dl,
  } = useEditorStore();

  if (!isHistoryOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-30 bg-black/40 backdrop-blur-sm"
        onClick={closeHistory}
      />

      {/* Panel */}
      <aside
        className={cn(
          'fixed right-0 top-0 bottom-0 z-40 w-80 flex flex-col shadow-2xl animate-slide-in',
          dl
            ? 'bg-[#161b22] border-l border-[#30363d] text-[#e6edf3]'
            : 'bg-white border-l border-[#d0d7de] text-[#24292f]'
        )}
      >
        {/* Header */}
        <div className={cn(
          'flex items-center justify-between px-4 py-3 border-b shrink-0',
          dl ? 'border-[#30363d]' : 'border-[#d0d7de]'
        )}>
          <div className="flex items-center gap-2">
            <Clock size={16} className="opacity-60" />
            <h2 className="text-sm font-semibold">Recent Snippets</h2>
            <span className={cn(
              'text-xs px-1.5 py-0.5 rounded-full font-medium',
              dl ? 'bg-[#21262d] text-[#8b949e]' : 'bg-[#f6f8fa] text-[#57606a]'
            )}>
              {history.length}
            </span>
          </div>
          <div className="flex items-center gap-1">
            {history.length > 0 && (
              <button
                onClick={() => { if (confirm('Clear all history?')) clearHistory(); }}
                title="Clear history"
                className={cn(
                  'p-1.5 rounded transition-colors',
                  dl ? 'hover:bg-[#21262d] text-[#8b949e]' : 'hover:bg-[#f6f8fa] text-[#57606a]'
                )}
              >
                <Trash2 size={14} />
              </button>
            )}
            <button
              onClick={closeHistory}
              className={cn(
                'p-1.5 rounded transition-colors',
                dl ? 'hover:bg-[#21262d] text-[#8b949e]' : 'hover:bg-[#f6f8fa] text-[#57606a]'
              )}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto py-2">
          {history.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-3 px-8 text-center">
              <Clock size={32} className="opacity-20" />
              <p className="text-sm opacity-40">
                No history yet. Format or save a snippet to see it here.
              </p>
            </div>
          ) : (
            history.map(item => {
              const langObj = findLanguageById(item.language);
              return (
                <button
                  key={item.id}
                  onClick={() => loadFromHistory(item.id)}
                  className={cn(
                    'w-full text-left px-4 py-3 border-b transition-colors group',
                    dl
                      ? 'border-[#21262d] hover:bg-[#21262d]'
                      : 'border-[#f6f8fa] hover:bg-[#f6f8fa]'
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{item.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={cn(
                          'text-xs px-1.5 py-0.5 rounded font-medium',
                          dl ? 'bg-[#0d1117] text-[#8b949e]' : 'bg-[#f6f8fa] text-[#57606a]'
                        )}>
                          {langObj?.label ?? item.language}
                        </span>
                        <span className={cn('text-xs', dl ? 'text-[#8b949e]' : 'text-[#57606a]')}>
                          {formatTimestamp(item.timestamp)}
                        </span>
                      </div>
                    </div>
                    <ArrowDownToLine
                      size={14}
                      className="opacity-0 group-hover:opacity-60 shrink-0 mt-0.5 transition-opacity"
                    />
                  </div>
                  {/* Code preview */}
                  <pre className={cn(
                    'mt-2 text-xs rounded p-2 overflow-hidden font-mono leading-relaxed',
                    dl ? 'bg-[#0d1117] text-[#8b949e]' : 'bg-[#f6f8fa] text-[#57606a]',
                    'max-h-16'
                  )}>
                    {item.code.slice(0, 120)}
                  </pre>
                </button>
              );
            })
          )}
        </div>
      </aside>
    </>
  );
}
