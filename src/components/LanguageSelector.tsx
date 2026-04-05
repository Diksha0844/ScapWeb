'use client';

import { useState, useRef, useEffect } from 'react';
import { useEditorStore } from '@/store/editorStore';
import { LANGUAGE_GROUPS } from '@/lib/languages';
import { ChevronDown, Search } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function LanguageSelector() {
  const { language, setLanguage, isDarkMode } = useEditorStore();
  const [open, setOpen]       = useState(false);
  const [query, setQuery]     = useState('');
  const containerRef          = useRef<HTMLDivElement>(null);
  const searchRef             = useRef<HTMLInputElement>(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Focus search when opened
  useEffect(() => {
    if (open) setTimeout(() => searchRef.current?.focus(), 60);
    else setQuery('');
  }, [open]);

  // Find the current label
  const currentLabel = (() => {
    for (const g of LANGUAGE_GROUPS) {
      const found = g.languages.find(l => l.id === language);
      if (found) return found.label;
    }
    return 'Plain Text';
  })();

  // Filter groups by query
  const filteredGroups = query.trim()
    ? LANGUAGE_GROUPS.map(g => ({
        ...g,
        languages: g.languages.filter(l =>
          l.label.toLowerCase().includes(query.toLowerCase())
        ),
      })).filter(g => g.languages.length > 0)
    : LANGUAGE_GROUPS;

  const dl = isDarkMode;

  return (
    <div ref={containerRef} className="relative">
      {/* Trigger */}
      <button
        onClick={() => setOpen(v => !v)}
        className={cn(
          'flex items-center gap-1.5 px-3 h-8 rounded text-sm font-medium transition-colors',
          dl
            ? 'bg-[#21262d] text-[#e6edf3] hover:bg-[#30363d] border border-[#30363d]'
            : 'bg-white text-[#24292f] hover:bg-[#f6f8fa] border border-[#d0d7de]'
        )}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className="max-w-[140px] truncate">{currentLabel}</span>
        <ChevronDown size={13} className={cn('transition-transform shrink-0', open && 'rotate-180')} />
      </button>

      {/* Dropdown */}
      {open && (
        <div
          className={cn(
            'absolute left-0 top-full mt-1 w-64 rounded-lg shadow-2xl z-50 overflow-hidden animate-fade-in',
            dl
              ? 'bg-[#161b22] border border-[#30363d] text-[#e6edf3]'
              : 'bg-white border border-[#d0d7de] text-[#24292f]'
          )}
        >
          {/* Search */}
          <div className={cn(
            'flex items-center gap-2 px-3 py-2 border-b',
            dl ? 'border-[#30363d]' : 'border-[#d0d7de]'
          )}>
            <Search size={13} className="opacity-50 shrink-0" />
            <input
              ref={searchRef}
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search languages…"
              className={cn(
                'flex-1 bg-transparent text-sm outline-none placeholder:opacity-40',
                dl ? 'text-[#e6edf3]' : 'text-[#24292f]'
              )}
            />
          </div>

          {/* List */}
          <div className="max-h-80 overflow-y-auto py-1">
            {filteredGroups.map(group => (
              <div key={group.label}>
                <div className={cn(
                  'px-3 py-1 text-[10px] font-semibold uppercase tracking-widest',
                  dl ? 'text-[#8b949e]' : 'text-[#57606a]'
                )}>
                  {group.label}
                </div>
                {group.languages.map(lang => (
                  <button
                    key={lang.id}
                    onClick={() => { setLanguage(lang.id); setOpen(false); }}
                    className={cn(
                      'w-full text-left px-4 py-1.5 text-sm transition-colors',
                      language === lang.id
                        ? dl
                          ? 'bg-[#1f6feb] text-white'
                          : 'bg-[#0969da] text-white'
                        : dl
                          ? 'hover:bg-[#21262d]'
                          : 'hover:bg-[#f6f8fa]'
                    )}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>
            ))}

            {filteredGroups.length === 0 && (
              <p className="px-4 py-3 text-sm opacity-50">No languages found</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
