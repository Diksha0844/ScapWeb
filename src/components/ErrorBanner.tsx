'use client';

import { useEditorStore } from '@/store/editorStore';
import { cn } from '@/lib/utils';
import { AlertTriangle, X } from 'lucide-react';

export default function ErrorBanner() {
  const { error, jsonError, setError, isDarkMode: dl } = useEditorStore();

  const message = error || jsonError;
  if (!message) return null;

  return (
    <div
      className={cn(
        'flex items-center gap-2 px-4 py-2 text-sm shrink-0 border-b animate-fade-in',
        dl
          ? 'bg-[#3d1f1f] border-[#f8514933] text-[#f85149]'
          : 'bg-[#fff1f0] border-[#ff818266] text-[#cf222e]'
      )}
    >
      <AlertTriangle size={14} className="shrink-0" />
      <span className="flex-1 truncate">{message}</span>
      <button
        onClick={() => setError(null)}
        className={cn(
          'p-0.5 rounded transition-colors shrink-0',
          dl ? 'hover:bg-[#f8514922]' : 'hover:bg-[#cf222e11]'
        )}
      >
        <X size={14} />
      </button>
    </div>
  );
}
