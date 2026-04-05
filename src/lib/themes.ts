import type { AppTheme, ThemeOption } from '@/types';
import type * as Monaco from 'monaco-editor';

// ─── Theme Option Metadata ────────────────────────────────────────────────────
export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'vs-dark',
    label: 'VS Code Dark',
    isDark: true,
    colors: { background: '#1e1e1e', foreground: '#d4d4d4', accent: '#569cd6' },
  },
  {
    id: 'light',
    label: 'VS Code Light',
    isDark: false,
    colors: { background: '#ffffff', foreground: '#000000', accent: '#0000ff' },
  },
  {
    id: 'dracula',
    label: 'Dracula',
    isDark: true,
    colors: { background: '#282a36', foreground: '#f8f8f2', accent: '#bd93f9' },
  },
  {
    id: 'monokai',
    label: 'Monokai',
    isDark: true,
    colors: { background: '#272822', foreground: '#f8f8f2', accent: '#a6e22e' },
  },
];

// ─── Dracula Theme Definition ─────────────────────────────────────────────────
export const draculaThemeData: Monaco.editor.IStandaloneThemeData = {
  base: 'vs-dark',
  inherit: true,
  rules: [
    { token: '',              foreground: 'f8f8f2', background: '282a36' },
    { token: 'comment',       foreground: '6272a4', fontStyle: 'italic'  },
    { token: 'string',        foreground: 'f1fa8c' },
    { token: 'string.escape', foreground: 'ff79c6' },
    { token: 'keyword',       foreground: 'ff79c6', fontStyle: 'bold'    },
    { token: 'number',        foreground: 'bd93f9' },
    { token: 'type',          foreground: '8be9fd', fontStyle: 'italic'  },
    { token: 'class',         foreground: '50fa7b' },
    { token: 'function',      foreground: '50fa7b' },
    { token: 'variable',      foreground: 'f8f8f2' },
    { token: 'operator',      foreground: 'ff79c6' },
    { token: 'constant',      foreground: 'bd93f9' },
    { token: 'tag',           foreground: 'ff79c6' },
    { token: 'attribute.name', foreground: '50fa7b' },
    { token: 'attribute.value', foreground: 'f1fa8c' },
    { token: 'delimiter',     foreground: 'f8f8f2' },
    { token: 'metatag',       foreground: 'ff79c6' },
  ],
  colors: {
    'editor.background':                '#282a36',
    'editor.foreground':                '#f8f8f2',
    'editorLineNumber.foreground':      '#6272a4',
    'editorLineNumber.activeForeground':'#f8f8f2',
    'editor.selectionBackground':       '#44475a',
    'editor.inactiveSelectionBackground':'#44475a80',
    'editorCursor.foreground':          '#f8f8f2',
    'editor.lineHighlightBackground':   '#44475a50',
    'editorIndentGuide.background':     '#44475a',
    'editorWhitespace.foreground':      '#3b3a4a',
    'scrollbarSlider.background':       '#44475a',
    'scrollbarSlider.hoverBackground':  '#6272a4',
    'scrollbarSlider.activeBackground': '#6272a4',
    'scrollbar.shadow':                 '#191a21',
    'editorBracketMatch.background':    '#44475a',
    'editorBracketMatch.border':        '#bd93f9',
    'titleBar.activeBackground':        '#21222c',
    'titleBar.activeForeground':        '#f8f8f2',
    'statusBar.background':             '#191a21',
    'statusBar.foreground':             '#f8f8f2',
  },
};

// ─── Monokai Theme Definition ─────────────────────────────────────────────────
export const monokaiThemeData: Monaco.editor.IStandaloneThemeData = {
  base: 'vs-dark',
  inherit: true,
  rules: [
    { token: '',              foreground: 'f8f8f2', background: '272822' },
    { token: 'comment',       foreground: '75715e', fontStyle: 'italic'  },
    { token: 'string',        foreground: 'e6db74' },
    { token: 'string.escape', foreground: 'ae81ff' },
    { token: 'keyword',       foreground: 'f92672', fontStyle: 'bold'    },
    { token: 'number',        foreground: 'ae81ff' },
    { token: 'type',          foreground: '66d9ef', fontStyle: 'italic'  },
    { token: 'class',         foreground: 'a6e22e' },
    { token: 'function',      foreground: 'a6e22e' },
    { token: 'variable',      foreground: 'f8f8f2' },
    { token: 'operator',      foreground: 'f92672' },
    { token: 'constant',      foreground: 'ae81ff' },
    { token: 'tag',           foreground: 'f92672' },
    { token: 'attribute.name', foreground: 'a6e22e' },
    { token: 'attribute.value', foreground: 'e6db74' },
    { token: 'delimiter',     foreground: 'f8f8f2' },
    { token: 'metatag',       foreground: 'f92672' },
    { token: 'regexp',        foreground: 'f92672' },
  ],
  colors: {
    'editor.background':                '#272822',
    'editor.foreground':                '#f8f8f2',
    'editorLineNumber.foreground':      '#75715e',
    'editorLineNumber.activeForeground':'#f8f8f2',
    'editor.selectionBackground':       '#49483e',
    'editor.inactiveSelectionBackground':'#49483e80',
    'editorCursor.foreground':          '#f8f8f2',
    'editor.lineHighlightBackground':   '#3e3d3280',
    'editorIndentGuide.background':     '#3b3a32',
    'editorWhitespace.foreground':      '#3b3a32',
    'scrollbarSlider.background':       '#49483e',
    'scrollbarSlider.hoverBackground':  '#75715e',
    'scrollbarSlider.activeBackground': '#75715e',
    'scrollbar.shadow':                 '#1e1f1c',
    'editorBracketMatch.background':    '#49483e',
    'editorBracketMatch.border':        '#a6e22e',
    'titleBar.activeBackground':        '#1e1f1c',
    'titleBar.activeForeground':        '#f8f8f2',
    'statusBar.background':             '#1e1f1c',
    'statusBar.foreground':             '#f8f8f2',
  },
};

export function isDarkTheme(theme: AppTheme): boolean {
  return theme !== 'light';
}

export function getThemeOption(id: AppTheme): ThemeOption {
  return THEME_OPTIONS.find(t => t.id === id) ?? THEME_OPTIONS[0];
}
