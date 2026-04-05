'use client';

import { useRef, useCallback } from 'react';
import MonacoEditorComp from '@monaco-editor/react';
import { useEditorStore } from '@/store/editorStore';
import { draculaThemeData, monokaiThemeData } from '@/lib/themes';
import { findLanguageById } from '@/lib/languages';
import type { editor as MonacoEditor } from 'monaco-editor';

// ─── CodeEditor ───────────────────────────────────────────────────────────────
export default function CodeEditor() {
  const {
    code, setCode,
    language,
    theme, fontFamily, fontSize, tabSize, showLineNumbers, wordWrap, minimap,
    isDarkMode,
  } = useEditorStore();

  const monacoRef  = useRef<typeof import('monaco-editor') | null>(null);
  const editorRef  = useRef<MonacoEditor.IStandaloneCodeEditor | null>(null);

  // ── Register custom themes once Monaco is ready ───────────────────────────
  const handleBeforeMount = useCallback((monaco: typeof import('monaco-editor')) => {
    monacoRef.current = monaco;
    monaco.editor.defineTheme('dracula', draculaThemeData as MonacoEditor.IStandaloneThemeData);
    monaco.editor.defineTheme('monokai', monokaiThemeData as MonacoEditor.IStandaloneThemeData);
  }, []);

  const handleMount = useCallback((
    editor: MonacoEditor.IStandaloneCodeEditor,
    monaco: typeof import('monaco-editor')
  ) => {
    editorRef.current = editor;
    // Keyboard shortcut: Ctrl+S → format
    editor.addCommand(
      monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS,
      () => useEditorStore.getState().formatCode()
    );
    editor.focus();
  }, []);

  // Map language id to Monaco language id
  const langObj = findLanguageById(language);
  const monacoLang = langObj?.monacoId ?? 'plaintext';

  return (
    <div id="monaco-wrapper" className="w-full h-full overflow-hidden">
      <MonacoEditorComp
        height="100%"
        width="100%"
        language={monacoLang}
        value={code}
        theme={theme}
        loading={
          <div
            className="w-full h-full flex items-center justify-center text-sm"
            style={{ background: isDarkMode ? '#1e1e1e' : '#ffffff', color: isDarkMode ? '#6e7681' : '#999' }}
          >
            <span className="animate-pulse">Initialising editor...</span>
          </div>
        }
        beforeMount={handleBeforeMount}
        onMount={handleMount}
        onChange={(val) => setCode(val ?? '')}
        options={{
          fontSize,
          fontFamily: `'${fontFamily}', Consolas, 'Courier New', monospace`,
          fontLigatures: true,
          lineNumbers:   showLineNumbers ? 'on' : 'off',
          wordWrap:      wordWrap ? 'on' : 'off',
          minimap:       { enabled: minimap },
          scrollBeyondLastLine: false,
          automaticLayout:      true,
          tabSize,
          guides: { indentation: true },
          renderWhitespace:     'selection',
          bracketPairColorization: { enabled: true },
          suggestOnTriggerCharacters: true,
          formatOnPaste:        true,
          cursorBlinking:       'smooth',
          cursorSmoothCaretAnimation: 'on',
          smoothScrolling:      true,
          scrollbar: {
            useShadows:           false,
            verticalScrollbarSize: 8,
            horizontalScrollbarSize: 8,
          },
          padding: { top: 12, bottom: 12 },
        }}
      />
    </div>
  );
}
