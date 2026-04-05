'use client';

import { useEditorStore } from '@/store/editorStore';
import { cn } from '@/lib/utils';
import { Code2, Moon, Sun, Github, RefreshCcw } from 'lucide-react';

export default function Header() {
  const { isDarkMode, setTheme, clearCode, code } = useEditorStore();
  const dl = isDarkMode;

  const handleThemeToggle = () => {
    // setTheme already updates isDarkMode internally
    setTheme(dl ? 'light' : 'vs-dark');
  };

  return (
    <header
      className={cn(
        'flex items-center justify-between px-4 h-12 shrink-0 border-b select-none',
        dl
          ? 'bg-[#0d1117] border-[#30363d] text-[#e6edf3]'
          : 'bg-white border-[#d0d7de] text-[#24292f]'
      )}
    >
      {/* ── Brand ──────────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-2.5">
        <div className="flex items-center justify-center w-7 h-7 rounded-md bg-[#1f6feb]">
          <Code2 size={16} className="text-white" />
        </div>
        <div className="flex items-baseline gap-1.5">
          <span className="text-base font-bold tracking-tight">ScapWeb</span>
          <span className={cn('text-xs font-medium', dl ? 'text-[#8b949e]' : 'text-[#57606a]')}>
            Code Formatter
          </span>
        </div>
      </div>

      {/* ── Badges ─────────────────────────────────────────────────────────── */}
      <div className="hidden md:flex items-center gap-2 text-xs">
        {['Prettier', 'Monaco Editor', 'SQL Formatter'].map(b => (
          <span
            key={b}
            className={cn(
              'px-2 py-0.5 rounded-full font-medium',
              dl
                ? 'bg-[#21262d] text-[#8b949e] border border-[#30363d]'
                : 'bg-[#f6f8fa] text-[#57606a] border border-[#d0d7de]'
            )}
          >
            {b}
          </span>
        ))}
        <span className={cn(
          'px-2 py-0.5 rounded-full font-semibold',
          dl
            ? 'bg-[#1f6feb22] text-[#58a6ff] border border-[#1f6feb44]'
            : 'bg-[#ddf4ff] text-[#0969da] border border-[#54aeff44]'
        )}>
          v1.0
        </span>
      </div>

      {/* ── Right controls ─────────────────────────────────────────────────── */}
      <div className="flex items-center gap-2">
        {/* New / Clear */}
        {code && (
          <button
            onClick={() => { if (confirm('Clear the editor?')) clearCode(); }}
            title="Clear editor"
            className={cn(
              'flex items-center gap-1.5 px-3 h-7 rounded text-xs font-medium transition-colors',
              dl
                ? 'text-[#8b949e] hover:bg-[#21262d] hover:text-[#e6edf3]'
                : 'text-[#57606a] hover:bg-[#f6f8fa] hover:text-[#24292f]'
            )}
          >
            <RefreshCcw size={12} />
            New
          </button>
        )}

        {/* Dark / Light toggle */}
        <button
          onClick={handleThemeToggle}
          title={dl ? 'Switch to Light mode' : 'Switch to Dark mode'}
          className={cn(
            'flex items-center justify-center w-7 h-7 rounded transition-colors',
            dl
              ? 'text-[#8b949e] hover:bg-[#21262d] hover:text-[#f1c40f]'
              : 'text-[#57606a] hover:bg-[#f6f8fa] hover:text-[#9b870c]'
          )}
        >
          {dl ? <Sun size={16} /> : <Moon size={16} />}
        </button>

        {/* GitHub link */}
        <a
          href="https://github.com"
          target="_blank"
          rel="noopener noreferrer"
          title="GitHub"
          className={cn(
            'flex items-center justify-center w-7 h-7 rounded transition-colors',
            dl
              ? 'text-[#8b949e] hover:bg-[#21262d] hover:text-[#e6edf3]'
              : 'text-[#57606a] hover:bg-[#f6f8fa] hover:text-[#24292f]'
          )}
        >
          <Github size={16} />
        </a>
      </div>
    </header>
  );
}
