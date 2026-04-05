'use client';

import { useEditorStore } from '@/store/editorStore';
import { cn } from '@/lib/utils';
import { Code2, Globe, Database, Moon, Sun } from 'lucide-react';

export default function Sidebar() {
  const { isDarkMode, setTheme, activeView, setActiveView } = useEditorStore();
  const dl = isDarkMode;

  const navItems = [
    {
      id: 'formatter' as const,
      icon: <Code2 size={18} />,
      label: 'Code Formatter',
      color: '#1f6feb',
    },
    {
      id: 'extractor' as const,
      icon: <Globe size={18} />,
      label: 'Data Extractor',
      color: '#da3633',
    },
  ];

  return (
    <aside
      className={cn(
        'flex flex-col w-[180px] shrink-0 border-r select-none',
        dl
          ? 'bg-[#0d1117] border-[#30363d]'
          : 'bg-[#f6f8fa] border-[#d0d7de]'
      )}
    >
      {/* Logo */}
      <div className={cn(
        'flex items-center gap-2.5 px-4 h-12 shrink-0 border-b',
        dl ? 'border-[#30363d]' : 'border-[#d0d7de]'
      )}>
        <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-[#1f6feb]">
          <Database size={14} className="text-white" />
        </div>
        <span className="text-sm font-bold tracking-tight">ScapWeb</span>
      </div>

      {/* Nav items */}
      <nav className="flex flex-col gap-1 mt-3 px-2">
        {navItems.map(item => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveView(item.id)}
              className={cn(
                'flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all relative',
                isActive
                  ? 'text-white'
                  : dl
                    ? 'text-[#8b949e] hover:text-[#e6edf3] hover:bg-[#21262d]'
                    : 'text-[#57606a] hover:text-[#24292f] hover:bg-[#eaeef2]'
              )}
              style={isActive ? { background: item.color } : undefined}
            >
              {item.icon}
              {item.label}
              {/* Active indicator */}
              {isActive && (
                <div
                  className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full"
                  style={{ background: item.color, left: '-8px' }}
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Theme toggle */}
      <div className={cn(
        'flex items-center gap-2.5 px-4 py-3 border-t',
        dl ? 'border-[#30363d]' : 'border-[#d0d7de]'
      )}>
        <button
          onClick={() => setTheme(dl ? 'light' : 'vs-dark')}
          title={dl ? 'Light mode' : 'Dark mode'}
          className={cn(
            'flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs font-medium transition-colors w-full',
            dl
              ? 'text-[#8b949e] hover:bg-[#21262d] hover:text-[#f1c40f]'
              : 'text-[#57606a] hover:bg-[#eaeef2] hover:text-[#9b870c]'
          )}
        >
          {dl ? <Sun size={14} /> : <Moon size={14} />}
          {dl ? 'Light Mode' : 'Dark Mode'}
        </button>
      </div>
    </aside>
  );
}
