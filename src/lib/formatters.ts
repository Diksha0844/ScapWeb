import type { FormatResult, SqlFormatOptions } from '@/types';

// ─── Beautify ─────────────────────────────────────────────────────────────────
export async function beautify(code: string, language: string, sqlOptions?: SqlFormatOptions): Promise<FormatResult> {
  if (!code.trim()) return { code };

  try {
    switch (language) {
      // ── JavaScript / JSX ──────────────────────────────────────────
      case 'javascript':
      case 'jsx': {
        const prettier  = await import('prettier/standalone');
        const babel     = await import('prettier/plugins/babel');
        const estree    = await import('prettier/plugins/estree');
        const result = await (prettier as any).format(code, {
          parser: 'babel',
          plugins: [babel, estree],
          semi: true,
          singleQuote: true,
          trailingComma: 'es5',
          tabWidth: 2,
          printWidth: 100,
        });
        return { code: result };
      }

      // ── TypeScript / TSX ──────────────────────────────────────────
      case 'typescript':
      case 'tsx': {
        const prettier    = await import('prettier/standalone');
        const typescript  = await import('prettier/plugins/typescript');
        const estree      = await import('prettier/plugins/estree');
        const result = await (prettier as any).format(code, {
          parser: 'typescript',
          plugins: [typescript, estree],
          semi: true,
          singleQuote: true,
          trailingComma: 'es5',
          tabWidth: 2,
          printWidth: 100,
        });
        return { code: result };
      }

      // ── JSON ──────────────────────────────────────────────────────
      case 'json': {
        const parsed = JSON.parse(code);
        return { code: JSON.stringify(parsed, null, 2) };
      }

      // ── HTML ──────────────────────────────────────────────────────
      case 'html': {
        const prettier  = await import('prettier/standalone');
        const html      = await import('prettier/plugins/html');
        const result = await (prettier as any).format(code, {
          parser: 'html',
          plugins: [html],
          tabWidth: 2,
          printWidth: 120,
        });
        return { code: result };
      }

      // ── CSS / Less / SCSS ─────────────────────────────────────────
      case 'css':
      case 'less':
      case 'scss': {
        const prettier = await import('prettier/standalone');
        const postcss  = await import('prettier/plugins/postcss');
        const result = await (prettier as any).format(code, {
          parser: language === 'css' ? 'css' : language,
          plugins: [postcss],
          tabWidth: 2,
        });
        return { code: result };
      }

      // ── T-SQL (SQL Server) — uses PoorSQL formatter ─────────────
      case 'tsql': {
        const poorSql = await import('poor-mans-t-sql-formatter');
        const opts = sqlOptions ?? {
          indent: '    ', maxLineWidth: 999, spacesPerTab: 4,
          statementBreaks: 2, clauseBreaks: 1,
          expandCommaLists: true, trailingCommas: false,
          spaceAfterExpandedComma: false, expandBooleanExpressions: true,
          expandCaseStatements: true, expandBetweenConditions: true,
          expandInLists: false, breakJoinOnSections: false,
          uppercaseKeywords: true, keywordStandardization: false,
        };
        const result = poorSql.formatSql(code, opts);
        return { code: result.text ?? code };
      }

      // ── SQL / MySQL / PL/SQL / PostgreSQL ───────────────────────
      case 'sql':
      case 'mysql':
      case 'plsql':
      case 'postgresql': {
        const { format } = await import('sql-formatter');
        const dialectMap = {
          sql:        'sql',
          mysql:      'mysql',
          plsql:      'plsql',
          postgresql: 'postgresql',
        } as const;
        const dialect = dialectMap[language as keyof typeof dialectMap] ?? 'sql';
        const result = format(code, {
          language: dialect,
          tabWidth: 4,
          keywordCase: 'upper',
          linesBetweenQueries: 1,
        });
        return { code: result };
      }

      // ── XML ───────────────────────────────────────────────────────
      case 'xml': {
        return { code: beautifyXml(code) };
      }

      default:
        return { code };
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { code, error: message };
  }
}

// ─── Minify ───────────────────────────────────────────────────────────────────
export function minify(code: string, language: string): FormatResult {
  if (!code.trim()) return { code };

  try {
    switch (language) {
      case 'json': {
        const parsed = JSON.parse(code);
        return { code: JSON.stringify(parsed) };
      }
      case 'css':
      case 'less':
      case 'scss':
        return { code: minifyCss(code) };
      case 'html':
        return { code: minifyHtml(code) };
      case 'javascript':
      case 'jsx':
      case 'typescript':
      case 'tsx':
        return { code: minifyJs(code) };
      default:
        return { code };
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { code, error: message };
  }
}

// ─── Validate JSON ────────────────────────────────────────────────────────────
export function validateJson(code: string): string | null {
  try {
    JSON.parse(code);
    return null;
  } catch (err) {
    return err instanceof Error ? err.message : 'Invalid JSON';
  }
}

// ─── Internal helpers ─────────────────────────────────────────────────────────
function beautifyXml(xml: string): string {
  let indent = 0;
  const lines: string[] = [];
  const tokens = xml.replace(/>\s*</g, '>\n<').split('\n');

  for (const raw of tokens) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('</')) {
      indent = Math.max(0, indent - 1);
    }
    lines.push('  '.repeat(indent) + line);
    if (line.startsWith('<') && !line.startsWith('</') &&
        !line.startsWith('<!') && !line.startsWith('<?') &&
        !line.endsWith('/>') && !line.includes('</')) {
      indent++;
    }
  }
  return lines.join('\n');
}

function minifyCss(css: string): string {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '') // remove comments
    .replace(/\s+/g, ' ')
    .replace(/\s*([{};:,>~+])\s*/g, '$1')
    .replace(/;\s*}/g, '}')
    .trim();
}

function minifyHtml(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\s+/g, ' ')
    .replace(/>\s+</g, '><')
    .trim();
}

function minifyJs(js: string): string {
  // Basic minification – remove comments and collapse whitespace
  return js
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/[^\n]*/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([=+\-*/%&|^!<>?:,;{}()[\]])\s*/g, '$1')
    .trim();
}
