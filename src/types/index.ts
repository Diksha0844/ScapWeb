// ─── Theme ───────────────────────────────────────────────────────────────────
export type AppTheme = 'vs-dark' | 'light' | 'dracula' | 'monokai';

export interface ThemeOption {
  id: AppTheme;
  label: string;
  isDark: boolean;
  colors: {
    background: string;
    foreground: string;
    accent: string;
  };
}

// ─── Font ─────────────────────────────────────────────────────────────────────
export type FontFamily =
  | 'Fira Code'
  | 'JetBrains Mono'
  | 'Consolas'
  | 'Courier New'
  | 'monospace';

// ─── Language ─────────────────────────────────────────────────────────────────
export interface Language {
  id: string;
  label: string;
  monacoId: string;
  extension: string;
  canFormat: boolean;
  canMinify: boolean;
  /** Icon emoji or short code */
  icon?: string;
}

export interface LanguageGroup {
  label: string;
  languages: Language[];
}

// ─── History ──────────────────────────────────────────────────────────────────
export interface HistoryItem {
  id: string;
  code: string;
  language: string;
  timestamp: number;
  /** First 60 chars of the code as a preview title */
  title: string;
}

// ─── Formatter ────────────────────────────────────────────────────────────────
export interface FormatResult {
  code: string;
  error?: string;
}

// ─── SQL Formatter Options ────────────────────────────────────────────────────
export interface SqlFormatOptions {
  indent:                   string;
  maxLineWidth:             number;
  spacesPerTab:             number;
  statementBreaks:          number;
  clauseBreaks:             number;
  expandCommaLists:         boolean;
  trailingCommas:           boolean;
  spaceAfterExpandedComma:  boolean;
  expandBooleanExpressions: boolean;
  expandCaseStatements:     boolean;
  expandBetweenConditions:  boolean;
  expandInLists:            boolean;
  breakJoinOnSections:      boolean;
  uppercaseKeywords:        boolean;
  keywordStandardization:   boolean;
}

// ─── Editor Settings ──────────────────────────────────────────────────────────
export interface EditorSettings {
  theme: AppTheme;
  fontFamily: FontFamily;
  fontSize: number;
  showLineNumbers: boolean;
  wordWrap: boolean;
  minimap: boolean;
  tabSize: number;
}
