'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { beautify, minify, validateJson } from '@/lib/formatters';
import { detectLanguage, findLanguageById } from '@/lib/languages';
import { makeTitle } from '@/lib/utils';
import type { AppTheme, FontFamily, HistoryItem, SqlFormatOptions } from '@/types';

const MAX_HISTORY = 30;

const DEFAULT_SQL_FORMAT_OPTIONS: SqlFormatOptions = {
  indent:                   '    ',
  maxLineWidth:             999,
  spacesPerTab:             4,
  statementBreaks:          2,
  clauseBreaks:             1,
  expandCommaLists:         true,
  trailingCommas:           false,
  spaceAfterExpandedComma:  false,
  expandBooleanExpressions: true,
  expandCaseStatements:     true,
  expandBetweenConditions:  true,
  expandInLists:            false,
  breakJoinOnSections:      false,
  uppercaseKeywords:        true,
  keywordStandardization:   false,
};

interface EditorState {
  // ── Code & language ──────────────────────────────────────────────────────
  code: string;
  language: string;         // language id  (e.g. 'javascript')
  jsonError: string | null;

  // ── Diff mode ────────────────────────────────────────────────────────────
  isDiffMode: boolean;
  diffCode: string;

  // ── UI settings (persisted) ──────────────────────────────────────────────
  theme: AppTheme;
  fontFamily: FontFamily;
  fontSize: number;
  tabSize: number;
  showLineNumbers: boolean;
  wordWrap: boolean;
  minimap: boolean;
  isDarkMode: boolean;

  // ── SQL Formatter Options (persisted) ─────────────────────────────────
  sqlFormatOptions: SqlFormatOptions;

  // ── Navigation ────────────────────────────────────────────────────────────
  activeView: 'formatter' | 'extractor';

  // ── Panels ───────────────────────────────────────────────────────────────
  isHistoryOpen: boolean;
  isSqlPanelOpen: boolean;

  // ── Status ───────────────────────────────────────────────────────────────
  isFormatting: boolean;
  error: string | null;

  // ── History (persisted) ──────────────────────────────────────────────────
  history: HistoryItem[];

  // ── Actions ──────────────────────────────────────────────────────────────
  setCode:         (code: string) => void;
  setLanguage:     (lang: string) => void;
  setTheme:        (theme: AppTheme) => void;
  setFontFamily:   (font: FontFamily) => void;
  setFontSize:     (sz: number) => void;
  setTabSize:      (sz: number) => void;
  toggleLineNumbers: () => void;
  toggleWordWrap:  () => void;
  toggleMinimap:   () => void;
  toggleDarkMode:  () => void;
  toggleDiffMode:  () => void;
  setDiffCode:     (code: string) => void;
  setActiveView:   (view: 'formatter' | 'extractor') => void;
  toggleHistory:   () => void;
  closeHistory:    () => void;
  toggleSqlPanel:  () => void;
  closeSqlPanel:   () => void;
  formatCode:      () => Promise<void>;
  minifyCode:      () => void;
  autoDetect:      () => void;
  saveToHistory:   () => void;
  loadFromHistory: (id: string) => void;
  clearHistory:    () => void;
  clearCode:       () => void;
  setError:        (msg: string | null) => void;
  setSqlFormatOption: <K extends keyof SqlFormatOptions>(key: K, value: SqlFormatOptions[K]) => void;
  resetSqlFormatOptions: () => void;
}

export const useEditorStore = create<EditorState>()(
  persist(
    (set, get) => ({
      // ── Defaults ────────────────────────────────────────────────────────
      code:            '',
      language:        'plaintext',
      jsonError:       null,
      isDiffMode:      false,
      diffCode:        '',
      theme:           'vs-dark',
      fontFamily:      'Fira Code',
      fontSize:        14,
      tabSize:         2,
      showLineNumbers: true,
      wordWrap:        true,
      minimap:         false,
      isDarkMode:      true,
      activeView:      'formatter',
      sqlFormatOptions: { ...DEFAULT_SQL_FORMAT_OPTIONS },
      isHistoryOpen:   false,
      isSqlPanelOpen:  false,
      isFormatting:    false,
      error:           null,
      history:         [],

      // ── Setters ─────────────────────────────────────────────────────────
      setCode: (code) => {
        const currentLang = get().language;
        const jsonError =
          currentLang === 'json' && code.trim() ? validateJson(code) : null;
        set({ code, jsonError });

        // Auto-detect language when pasting code
        if (code.trim()) {
          const detected = detectLanguage(code);
          if (detected !== 'plaintext' && detected !== currentLang) {
            get().setLanguage(detected);
          }
        }
      },

      setLanguage: (language) => {
        const jsonError =
          language === 'json' && get().code.trim() ? validateJson(get().code) : null;
        set({ language, jsonError });
      },

      setTheme: (theme) => {
        const isDarkMode = theme !== 'light';
        set({ theme, isDarkMode });
      },

      setFontFamily:   (fontFamily)   => set({ fontFamily }),
      setFontSize:     (fontSize)     => set({ fontSize }),
      setTabSize:      (tabSize)      => set({ tabSize }),
      toggleLineNumbers: ()           => set(s => ({ showLineNumbers: !s.showLineNumbers })),
      toggleWordWrap:  ()             => set(s => ({ wordWrap: !s.wordWrap })),
      toggleMinimap:   ()             => set(s => ({ minimap: !s.minimap })),
      toggleDarkMode:  ()             => set(s => ({ isDarkMode: !s.isDarkMode })),
      toggleDiffMode:  ()             => set(s => ({ isDiffMode: !s.isDiffMode })),
      setDiffCode:     (diffCode)     => set({ diffCode }),
      setActiveView:   (activeView)   => set({ activeView }),
      toggleHistory:   ()             => set(s => ({ isHistoryOpen: !s.isHistoryOpen })),
      closeHistory:    ()             => set({ isHistoryOpen: false }),
      toggleSqlPanel:  ()             => set(s => ({ isSqlPanelOpen: !s.isSqlPanelOpen })),
      closeSqlPanel:   ()             => set({ isSqlPanelOpen: false }),
      setError:        (error)        => set({ error }),
      setSqlFormatOption: (key, value) => set(s => ({
        sqlFormatOptions: { ...s.sqlFormatOptions, [key]: value },
      })),
      resetSqlFormatOptions: () => set({ sqlFormatOptions: { ...DEFAULT_SQL_FORMAT_OPTIONS } }),

      // ── Format ──────────────────────────────────────────────────────────
      formatCode: async () => {
        const { code } = get();
        if (!code.trim()) return;

        // Always auto-detect before formatting to prevent wrong-parser errors
        let language = get().language;
        const detected = detectLanguage(code);
        if (detected !== 'plaintext' && detected !== language) {
          get().setLanguage(detected);
          language = detected;
        }

        const lang = findLanguageById(language);
        if (!lang?.canFormat) {
          set({ error: `Formatting is not supported for ${lang?.label ?? language}.` });
          return;
        }

        set({ isFormatting: true, error: null });
        try {
          const sqlOpts = (language === 'tsql') ? get().sqlFormatOptions : undefined;
          const result = await beautify(code, language, sqlOpts);
          if (result.error) {
            set({ error: result.error });
          } else {
            set({ code: result.code, jsonError: null });
            get().saveToHistory();
          }
        } finally {
          set({ isFormatting: false });
        }
      },

      // ── Minify ──────────────────────────────────────────────────────────
      minifyCode: () => {
        const { code, language } = get();
        if (!code.trim()) return;

        const lang = findLanguageById(language);
        if (!lang?.canMinify) {
          set({ error: `Minification is not supported for ${lang?.label ?? language}.` });
          return;
        }

        const result = minify(code, language);
        if (result.error) {
          set({ error: result.error });
        } else {
          set({ code: result.code });
        }
      },

      // ── Auto detect language ─────────────────────────────────────────────
      autoDetect: () => {
        const detected = detectLanguage(get().code);
        get().setLanguage(detected);
      },

      // ── History ─────────────────────────────────────────────────────────
      saveToHistory: () => {
        const { code, language, history } = get();
        if (!code.trim()) return;

        const item: HistoryItem = {
          id:        Date.now().toString(36) + Math.random().toString(36).slice(2),
          code,
          language,
          timestamp: Date.now(),
          title:     makeTitle(code),
        };

        const next = [item, ...history.filter(h => h.code !== code)].slice(0, MAX_HISTORY);
        set({ history: next });
      },

      loadFromHistory: (id) => {
        const item = get().history.find(h => h.id === id);
        if (item) {
          set({ code: item.code, language: item.language, isHistoryOpen: false, error: null });
        }
      },

      clearHistory: () => set({ history: [] }),

      clearCode: () => set({ code: '', jsonError: null, error: null }),
    }),
    {
      name: 'scapweb-editor',
      // Persist UI settings and history only (not transient state)
      partialize: (s) => ({
        theme:           s.theme,
        fontFamily:      s.fontFamily,
        fontSize:        s.fontSize,
        tabSize:         s.tabSize,
        showLineNumbers: s.showLineNumbers,
        wordWrap:        s.wordWrap,
        minimap:         s.minimap,
        isDarkMode:      s.isDarkMode,
        history:         s.history,
        language:        s.language,
        sqlFormatOptions: s.sqlFormatOptions,
      }),
    }
  )
);
