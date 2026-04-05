declare module 'poor-mans-t-sql-formatter' {
  interface FormatOptions {
    indent?: string;
    maxLineWidth?: number;
    spacesPerTab?: number;
    statementBreaks?: number;
    clauseBreaks?: number;
    expandCommaLists?: boolean;
    trailingCommas?: boolean;
    spaceAfterExpandedComma?: boolean;
    expandBooleanExpressions?: boolean;
    expandCaseStatements?: boolean;
    expandBetweenConditions?: boolean;
    expandInLists?: boolean;
    breakJoinOnSections?: boolean;
    uppercaseKeywords?: boolean;
    keywordStandardization?: boolean;
    formattingType?: 'standard' | 'identity' | 'obfuscation';
    includeText?: boolean;
    includeHtml?: boolean;
    includeHtmlPage?: boolean;
    includeTokenList?: boolean;
    includeParseTree?: boolean;
    errorOutputPrefix?: string;
  }

  interface FormatResult {
    text?: string;
    html?: string;
    htmlPage?: string;
    errorFound?: boolean;
  }

  export function formatSql(sql: string, options?: FormatOptions): FormatResult;
  export const optionReference: Record<string, unknown>;
}
