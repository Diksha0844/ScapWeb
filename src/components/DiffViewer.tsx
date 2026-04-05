'use client';

import { useCallback } from 'react';
import { DiffEditor } from '@monaco-editor/react';
import { useEditorStore } from '@/store/editorStore';
import { draculaThemeData, monokaiThemeData } from '@/lib/themes';
import { findLanguageById } from '@/lib/languages';
import type { editor as MonacoEditor } from 'monaco-editor';

export default function DiffViewer() {
  const {
    code, diffCode, setDiffCode,
    language,
    theme, fontFamily, fontSize, showLineNumbers, wordWrap,
    isDarkMode,
  } = useEditorStore();

  const langObj    = findLanguageById(language);
  const monacoLang = langObj?.monacoId ?? 'plaintext';

  const handleBeforeMount = useCallback((monaco: typeof import('monaco-editor')) => {
    monaco.editor.defineTheme('dracula', draculaThemeData as MonacoEditor.IStandaloneThemeData);
    monaco.editor.defineTheme('monokai', monokaiThemeData as MonacoEditor.IStandaloneThemeData);
  }, []);

  return (
    <div className="w-full h-full flex flex-col overflow-hidden">
      {/* Labels */}
      <div
        className="grid grid-cols-2 text-xs font-semibold uppercase tracking-wider px-4 py-1 shrink-0"
        style={{
          background: isDarkMode ? '#161b22' : '#f6f8fa',
          borderBottom: `1px solid ${isDarkMode ? '#30363d' : '#d0d7de'}`,
          color: isDarkMode ? '#8b949e' : '#57606a',
        }}
      >
        <span className="pl-8">Original</span>
        <span className="pl-8">Modified  <span className="font-normal">(editable)</span></span>
      </div>

      <div className="flex-1 overflow-hidden">
        <DiffEditor
          height="100%"
          language={monacoLang}
          original={code}
          modified={diffCode}
          theme={theme}
          beforeMount={handleBeforeMount}
          onMount={(editor) => {
            const modifiedEditor = editor.getModifiedEditor();
            modifiedEditor.onDidChangeModelContent(() => {
              setDiffCode(modifiedEditor.getValue());
            });
          }}
          options={{
            fontSize,
            fontFamily: `'${fontFamily}', Consolas, monospace`,
            fontLigatures: true,
            lineNumbers:   showLineNumbers ? 'on' : 'off',
            wordWrap:      wordWrap ? 'on' : 'off',
            renderSideBySide: true,
            automaticLayout: true,
            scrollBeyondLastLine: false,
            minimap: { enabled: false },
            padding: { top: 12, bottom: 12 },
          }}
        />
      </div>
    </div>
  );
}
