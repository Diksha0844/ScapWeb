import type { Language, LanguageGroup } from '@/types';

// ─── Master Language List ────────────────────────────────────────────────────
export const ALL_LANGUAGES: Language[] = [
  // Special
  { id: 'auto',        label: '🔍 Auto Detect', monacoId: 'plaintext', extension: 'txt',  canFormat: false, canMinify: false },
  { id: 'plaintext',   label: '📄 Plain Text',   monacoId: 'plaintext', extension: 'txt',  canFormat: false, canMinify: false },
  // A
  { id: 'apex',        label: 'Apex',            monacoId: 'apex',       extension: 'cls',  canFormat: false, canMinify: false },
  // B
  { id: 'bash',        label: 'Bash / Shell',    monacoId: 'shell',      extension: 'sh',   canFormat: false, canMinify: false },
  // C
  { id: 'c',           label: 'C',               monacoId: 'c',          extension: 'c',    canFormat: false, canMinify: false },
  { id: 'cpp',         label: 'C++',             monacoId: 'cpp',        extension: 'cpp',  canFormat: false, canMinify: false },
  { id: 'csharp',      label: 'C#',              monacoId: 'csharp',     extension: 'cs',   canFormat: false, canMinify: false },
  { id: 'css',         label: 'CSS',             monacoId: 'css',        extension: 'css',  canFormat: true,  canMinify: true  },
  { id: 'coffeescript',label: 'CoffeeScript',    monacoId: 'coffeescript',extension: 'coffee', canFormat: false, canMinify: false },
  // D
  { id: 'dart',        label: 'Dart',            monacoId: 'dart',       extension: 'dart', canFormat: false, canMinify: false },
  { id: 'dockerfile',  label: 'Dockerfile',      monacoId: 'dockerfile', extension: '',     canFormat: false, canMinify: false },
  // G
  { id: 'go',          label: 'Go',              monacoId: 'go',         extension: 'go',   canFormat: false, canMinify: false },
  { id: 'graphql',     label: 'GraphQL',         monacoId: 'graphql',    extension: 'graphql', canFormat: false, canMinify: false },
  // H
  { id: 'html',        label: 'HTML',            monacoId: 'html',       extension: 'html', canFormat: true,  canMinify: true  },
  // I
  { id: 'ini',         label: 'INI / Config',    monacoId: 'ini',        extension: 'ini',  canFormat: false, canMinify: false },
  // J
  { id: 'java',        label: 'Java',            monacoId: 'java',       extension: 'java', canFormat: false, canMinify: false },
  { id: 'javascript',  label: 'JavaScript',      monacoId: 'javascript', extension: 'js',   canFormat: true,  canMinify: true  },
  { id: 'json',        label: 'JSON',            monacoId: 'json',       extension: 'json', canFormat: true,  canMinify: true  },
  { id: 'jsx',         label: 'JSX / React',     monacoId: 'javascript', extension: 'jsx',  canFormat: true,  canMinify: true  },
  // K
  { id: 'kotlin',      label: 'Kotlin',          monacoId: 'kotlin',     extension: 'kt',   canFormat: false, canMinify: false },
  // L
  { id: 'less',        label: 'Less',            monacoId: 'less',       extension: 'less', canFormat: true,  canMinify: true  },
  { id: 'lua',         label: 'Lua',             monacoId: 'lua',        extension: 'lua',  canFormat: false, canMinify: false },
  // M
  { id: 'markdown',    label: 'Markdown',        monacoId: 'markdown',   extension: 'md',   canFormat: false, canMinify: false },
  // P
  { id: 'php',         label: 'PHP',             monacoId: 'php',        extension: 'php',  canFormat: false, canMinify: false },
  { id: 'powershell',  label: 'PowerShell',      monacoId: 'powershell', extension: 'ps1',  canFormat: false, canMinify: false },
  { id: 'python',      label: 'Python',          monacoId: 'python',     extension: 'py',   canFormat: false, canMinify: false },
  // R
  { id: 'r',           label: 'R',               monacoId: 'r',          extension: 'r',    canFormat: false, canMinify: false },
  { id: 'ruby',        label: 'Ruby',            monacoId: 'ruby',       extension: 'rb',   canFormat: false, canMinify: false },
  { id: 'rust',        label: 'Rust',            monacoId: 'rust',       extension: 'rs',   canFormat: false, canMinify: false },
  // S
  { id: 'scala',       label: 'Scala',           monacoId: 'scala',      extension: 'scala',canFormat: false, canMinify: false },
  { id: 'scss',        label: 'SCSS / Sass',     monacoId: 'scss',       extension: 'scss', canFormat: true,  canMinify: true  },
  { id: 'sql',         label: 'SQL',             monacoId: 'sql',        extension: 'sql',  canFormat: true,  canMinify: false },
  { id: 'tsql',        label: 'T-SQL (SQL Server)', monacoId: 'sql',     extension: 'sql',  canFormat: true,  canMinify: false },
  { id: 'mysql',       label: 'MySQL',           monacoId: 'sql',        extension: 'sql',  canFormat: true,  canMinify: false },
  { id: 'plsql',       label: 'PL/SQL (Oracle)', monacoId: 'sql',        extension: 'sql',  canFormat: true,  canMinify: false },
  { id: 'postgresql',  label: 'PostgreSQL',      monacoId: 'sql',        extension: 'sql',  canFormat: true,  canMinify: false },
  { id: 'swift',       label: 'Swift',           monacoId: 'swift',      extension: 'swift',canFormat: false, canMinify: false },
  // T
  { id: 'toml',        label: 'TOML',            monacoId: 'ini',        extension: 'toml', canFormat: false, canMinify: false },
  { id: 'tsx',         label: 'TSX / React',     monacoId: 'typescript', extension: 'tsx',  canFormat: true,  canMinify: true  },
  { id: 'typescript',  label: 'TypeScript',      monacoId: 'typescript', extension: 'ts',   canFormat: true,  canMinify: true  },
  // V
  { id: 'vbnet',       label: 'VB.NET',          monacoId: 'vb',         extension: 'vb',   canFormat: false, canMinify: false },
  // X
  { id: 'xml',         label: 'XML',             monacoId: 'xml',        extension: 'xml',  canFormat: true,  canMinify: false },
  // Y
  { id: 'yaml',        label: 'YAML',            monacoId: 'yaml',       extension: 'yaml', canFormat: false, canMinify: false },
];

// ─── Popular IDs (shown in top section of dropdown) ──────────────────────────
export const POPULAR_IDS = ['javascript', 'json', 'sql', 'tsql', 'mysql', 'html', 'css', 'python', 'csharp', 'typescript'];

// ─── Grouped for dropdown UI ─────────────────────────────────────────────────
export const LANGUAGE_GROUPS: LanguageGroup[] = [
  {
    label: '⭐ Popular',
    languages: [
      ALL_LANGUAGES.find(l => l.id === 'auto')!,
      ALL_LANGUAGES.find(l => l.id === 'plaintext')!,
      ...POPULAR_IDS.map(id => ALL_LANGUAGES.find(l => l.id === id)!),
    ],
  },
  {
    label: 'A – C',
    languages: ALL_LANGUAGES.filter(l =>
      ['apex', 'bash', 'c', 'cpp', 'csharp', 'css', 'coffeescript'].includes(l.id)
    ),
  },
  {
    label: 'D – J',
    languages: ALL_LANGUAGES.filter(l =>
      ['dart', 'dockerfile', 'go', 'graphql', 'html', 'ini', 'java', 'javascript', 'json', 'jsx'].includes(l.id)
    ),
  },
  {
    label: 'K – P',
    languages: ALL_LANGUAGES.filter(l =>
      ['kotlin', 'less', 'lua', 'markdown', 'php', 'powershell', 'python'].includes(l.id)
    ),
  },
  {
    label: 'R – Z',
    languages: ALL_LANGUAGES.filter(l =>
      ['r', 'ruby', 'rust', 'scala', 'scss', 'sql', 'tsql', 'mysql', 'plsql', 'postgresql', 'swift', 'toml', 'tsx', 'typescript', 'vbnet', 'xml', 'yaml'].includes(l.id)
    ),
  },
];

export function findLanguageById(id: string): Language | undefined {
  return ALL_LANGUAGES.find(l => l.id === id);
}

// ─── Heuristic language auto-detection ───────────────────────────────────────
export function detectLanguage(code: string): string {
  const t = code.trim();
  if (!t) return 'plaintext';

  // JSON
  if ((t.startsWith('{') || t.startsWith('[')) ) {
    try { JSON.parse(t); return 'json'; } catch { /* not JSON */ }
  }
  // HTML
  if (/<(!DOCTYPE\s+html|html[\s>]|head[\s>]|body[\s>]|div[\s>])/i.test(t)) return 'html';
  // XML
  if (/^<\?xml/i.test(t) || (/^<\w/.test(t) && /<\/\w+>/.test(t))) return 'xml';
  // T-SQL (SQL Server) — detect by @variables, DECLARE, SET NOCOUNT, sp_executesql, stored procedures
  if (/\b(CREATE|ALTER)\s+(PROCEDURE|PROC)\b/i.test(t)
      || (/(\bDECLARE\s+@|\bSET\s+NOCOUNT\b|\bsp_executesql\b|\bEXEC\s+sp_|@@\w+)/i.test(t) && /\b(SELECT|INSERT|UPDATE|DELETE|CREATE)\b/i.test(t))) return 'tsql';
  // SQL (generic)
  if (/\b(SELECT|INSERT\s+INTO|UPDATE\s+\w|DELETE\s+FROM|CREATE\s+(TABLE|DATABASE|INDEX)|DROP\s+(TABLE|DATABASE)|ALTER\s+TABLE|WITH\s+\w|UNION)\b/i.test(t)) return 'sql';
  // CSS
  if (!t.includes('<') && /[\w#.:*\[\]]+\s*\{[^}]*\}/.test(t)) return 'css';
  // TypeScript (before JS, because TS is a superset)
  if (/(:\s*(string|number|boolean|void|never|any|unknown)\b|interface\s+\w+\s*\{|type\s+\w+\s*=|<[A-Z]\w*>|\bas\s+(string|number|boolean|any|unknown|const)\b)/.test(t)) return 'typescript';
  // JavaScript
  if (/(const|let|var)\s+\w|function\s+\w|\bimport\b.+\bfrom\b|module\.exports|console\.log|=>\s*\{/.test(t)) return 'javascript';
  // Python
  if (/^\s*(def |class |import |from \w+ import|if __name__|@\w+\s*\ndef )/m.test(t)) return 'python';
  // Bash/Shell
  if (/^#!\s*\/bin\/(bash|sh|zsh)/.test(t) || /^\s*(echo|export|chmod|grep|awk|sed)\s/m.test(t)) return 'bash';
  // Markdown
  if (/^#{1,6}\s.+|^\*{1,2}.+\*{1,2}|^```/m.test(t)) return 'markdown';
  // YAML
  if (/^[\w-]+:\s*.+/m.test(t) && !t.includes(';') && !t.includes('{')) return 'yaml';

  return 'plaintext';
}
