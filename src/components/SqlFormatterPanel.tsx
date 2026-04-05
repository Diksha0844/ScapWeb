'use client';

import { useState, useEffect, useCallback } from 'react';
import { useEditorStore } from '@/store/editorStore';
import { cn } from '@/lib/utils';
import { X, Database, RotateCcw, Play, Copy } from 'lucide-react';
import { beautify } from '@/lib/formatters';
import { copyToClipboard } from '@/lib/utils';
import toast from 'react-hot-toast';
import type { SqlFormatOptions } from '@/types';

const SAMPLE_SQL = `CREATE PROCEDURE [dbo].[sp_GetOrders] ( @company_id INT, @cust_id INT = NULL, @start_dt DATE, @end_dt DATE ) AS BEGIN SET NOCOUNT ON; DECLARE @total INT; SELECT O.order_id, O.order_dt, C.cust_nm, O.total_amt, ISNULL(P.paid_amt, 0) AS paid, (O.total_amt - ISNULL(P.paid_amt, 0)) AS balance, CASE WHEN ISNULL(P.paid_amt, 0) = O.total_amt THEN 'Paid' WHEN ISNULL(P.paid_amt, 0) > 0 THEN 'Partial' ELSE 'Unpaid' END AS status FROM tbl_Order O LEFT JOIN ( SELECT order_id, SUM(pay_amt) AS paid_amt FROM tbl_Payment GROUP BY order_id ) P ON O.order_id = P.order_id LEFT JOIN tbl_Customer C ON O.cust_id = C.cust_id WHERE O.company_id = @company_id AND O.order_dt BETWEEN @start_dt AND @end_dt AND O.is_del = 0; IF @cust_id IS NOT NULL BEGIN SET @total = (SELECT COUNT(*) FROM tbl_Order WHERE cust_id = @cust_id AND is_del = 0); SELECT @total AS total_orders; END END`;

export default function SqlFormatterPanel() {
  const {
    code,
    sqlFormatOptions: opts, setSqlFormatOption, resetSqlFormatOptions,
    isSqlPanelOpen, closeSqlPanel,
    isDarkMode: dl,
  } = useEditorStore();

  // Use the current editor code if it looks like SQL, otherwise use sample
  const inputSql = (code.trim() && /\b(SELECT|CREATE|ALTER|INSERT|UPDATE|DELETE|DECLARE)\b/i.test(code)) ? code : SAMPLE_SQL;

  const [formatted, setFormatted] = useState('');
  const [previewTab, setPreviewTab] = useState<'before' | 'after'>('after');

  const formatPreview = useCallback(async () => {
    try {
      const result = await beautify(inputSql, 'tsql', opts);
      setFormatted(result.code);
    } catch {
      setFormatted('// Format error');
    }
  }, [inputSql, opts]);

  // Re-format preview whenever options change
  useEffect(() => {
    if (isSqlPanelOpen) {
      formatPreview();
    }
  }, [isSqlPanelOpen, formatPreview]);

  if (!isSqlPanelOpen) return null;

  const handleApplyAndClose = async () => {
    // Format the actual editor code with current options
    const { formatCode } = useEditorStore.getState();
    closeSqlPanel();
    await formatCode();
  };

  const handleCopyFormatted = async () => {
    const ok = await copyToClipboard(formatted);
    if (ok) toast.success('Copied formatted SQL');
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-30 bg-black/40 backdrop-blur-sm"
        onClick={closeSqlPanel}
      />

      {/* Panel — right side, wide */}
      <aside
        className={cn(
          'fixed right-0 top-0 bottom-0 z-40 flex shadow-2xl animate-slide-in',
          dl
            ? 'bg-[#161b22] border-l border-[#30363d] text-[#e6edf3]'
            : 'bg-white border-l border-[#d0d7de] text-[#24292f]'
        )}
        style={{ width: 'min(900px, 90vw)' }}
      >
        {/* ── Left: Settings ──────────────────────────────────────────── */}
        <div className={cn(
          'w-[300px] shrink-0 flex flex-col border-r',
          dl ? 'border-[#30363d]' : 'border-[#d0d7de]'
        )}>
          {/* Header */}
          <div className={cn(
            'flex items-center justify-between px-4 py-3 border-b shrink-0',
            dl ? 'border-[#30363d]' : 'border-[#d0d7de]'
          )}>
            <div className="flex items-center gap-2">
              <Database size={16} className="text-[#1f6feb]" />
              <h2 className="text-sm font-semibold">SQL Formatter</h2>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={resetSqlFormatOptions}
                title="Reset to defaults"
                className={cn(
                  'flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-colors',
                  dl ? 'hover:bg-[#21262d] text-[#8b949e]' : 'hover:bg-[#f6f8fa] text-[#57606a]'
                )}
              >
                <RotateCcw size={12} />
                Reset
              </button>
            </div>
          </div>

          {/* Options */}
          <div className="flex-1 overflow-y-auto px-3 py-2 space-y-0.5">
            <SectionLabel dl={dl}>Indentation</SectionLabel>
            <OptionRow label="Indent String" dl={dl}>
              <select
                value={opts.indent === '\t' ? 'tab' : `${opts.indent.length}`}
                onChange={e => {
                  const v = e.target.value;
                  setSqlFormatOption('indent', v === 'tab' ? '\t' : ' '.repeat(Number(v)));
                }}
                className={cn(
                  'px-2 py-1 rounded text-xs border',
                  dl ? 'bg-[#0d1117] border-[#30363d] text-[#e6edf3]' : 'bg-white border-[#d0d7de] text-[#24292f]'
                )}
              >
                <option value="tab">Tab (\t)</option>
                <option value="2">2 Spaces</option>
                <option value="4">4 Spaces</option>
                <option value="6">6 Spaces</option>
                <option value="8">8 Spaces</option>
              </select>
            </OptionRow>
            <NumberRow label="Spaces per Tab" optKey="spacesPerTab" min={1} max={8} opts={opts} set={setSqlFormatOption} dl={dl} />
            <NumberRow label="Max Line Width" optKey="maxLineWidth" min={40} max={999} opts={opts} set={setSqlFormatOption} dl={dl} />

            <SectionLabel dl={dl}>Line Breaks</SectionLabel>
            <NumberRow label="Statement Breaks" optKey="statementBreaks" min={0} max={5} opts={opts} set={setSqlFormatOption} dl={dl} />
            <NumberRow label="Clause Breaks" optKey="clauseBreaks" min={0} max={5} opts={opts} set={setSqlFormatOption} dl={dl} />

            <SectionLabel dl={dl}>Expansion Options</SectionLabel>
            <ToggleRow label="Expand Comma Lists"        optKey="expandCommaLists"         opts={opts} set={setSqlFormatOption} dl={dl} />
            <ToggleRow label="Trailing Commas"            optKey="trailingCommas"            opts={opts} set={setSqlFormatOption} dl={dl} />
            <ToggleRow label="Space After Comma"          optKey="spaceAfterExpandedComma"   opts={opts} set={setSqlFormatOption} dl={dl} />
            <ToggleRow label="Expand Boolean Expressions" optKey="expandBooleanExpressions"  opts={opts} set={setSqlFormatOption} dl={dl} />
            <ToggleRow label="Expand CASE Expressions"    optKey="expandCaseStatements"      opts={opts} set={setSqlFormatOption} dl={dl} />
            <ToggleRow label="Expand BETWEEN Conditions"  optKey="expandBetweenConditions"   opts={opts} set={setSqlFormatOption} dl={dl} />
            <ToggleRow label="Expand IN Lists"            optKey="expandInLists"             opts={opts} set={setSqlFormatOption} dl={dl} />
            <ToggleRow label="Break Join ON Sections"     optKey="breakJoinOnSections"       opts={opts} set={setSqlFormatOption} dl={dl} />

            <SectionLabel dl={dl}>Keywords</SectionLabel>
            <ToggleRow label="Uppercase Keywords"      optKey="uppercaseKeywords"      opts={opts} set={setSqlFormatOption} dl={dl} />
            <ToggleRow label="Keyword Standardization" optKey="keywordStandardization" opts={opts} set={setSqlFormatOption} dl={dl} />
          </div>

          {/* Apply button */}
          <div className={cn('px-3 py-3 border-t shrink-0', dl ? 'border-[#30363d]' : 'border-[#d0d7de]')}>
            <button
              onClick={handleApplyAndClose}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-[#238636] text-white hover:bg-[#2ea043] transition-colors"
            >
              <Play size={14} />
              Apply & Format Code
            </button>
          </div>
        </div>

        {/* ── Right: Preview ──────────────────────────────────────────── */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Preview header */}
          <div className={cn(
            'flex items-center justify-between px-4 py-3 border-b shrink-0',
            dl ? 'border-[#30363d]' : 'border-[#d0d7de]'
          )}>
            <div className="flex items-center gap-1">
              {(['before', 'after'] as const).map(t => (
                <button
                  key={t}
                  onClick={() => setPreviewTab(t)}
                  className={cn(
                    'px-3 py-1.5 rounded text-xs font-medium transition-colors',
                    previewTab === t
                      ? dl ? 'bg-[#21262d] text-[#e6edf3]' : 'bg-[#f6f8fa] text-[#24292f]'
                      : dl ? 'text-[#8b949e] hover:text-[#c9d1d9]' : 'text-[#57606a] hover:text-[#24292f]'
                  )}
                  style={previewTab === t ? { borderBottom: '2px solid #1f6feb' } : undefined}
                >
                  {t === 'before' ? 'Before (Original)' : 'After (Formatted)'}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={handleCopyFormatted}
                title="Copy formatted code"
                className={cn(
                  'flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-colors',
                  dl ? 'hover:bg-[#21262d] text-[#8b949e]' : 'hover:bg-[#f6f8fa] text-[#57606a]'
                )}
              >
                <Copy size={12} />
                Copy
              </button>
              <button
                onClick={closeSqlPanel}
                className={cn(
                  'p-1.5 rounded transition-colors',
                  dl ? 'hover:bg-[#21262d] text-[#8b949e]' : 'hover:bg-[#f6f8fa] text-[#57606a]'
                )}
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Code preview */}
          <div className="flex-1 overflow-auto p-4">
            <pre
              className={cn(
                'text-xs font-mono leading-relaxed whitespace-pre p-4 rounded-lg h-full overflow-auto',
                dl ? 'bg-[#0d1117] text-[#e6edf3]' : 'bg-[#f6f8fa] text-[#24292f]'
              )}
            >
              {previewTab === 'before' ? inputSql : formatted}
            </pre>
          </div>
        </div>
      </aside>
    </>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function SectionLabel({ dl, children }: { dl: boolean; children: React.ReactNode }) {
  return (
    <p className={cn(
      'text-[10px] uppercase font-semibold tracking-widest pt-2.5 pb-1',
      dl ? 'text-[#8b949e]' : 'text-[#57606a]'
    )}>
      {children}
    </p>
  );
}

function OptionRow({ label, dl, children }: { label: string; dl: boolean; children: React.ReactNode }) {
  return (
    <div className={cn(
      'flex items-center justify-between py-1.5 px-2 rounded transition-colors',
      dl ? 'hover:bg-[#21262d]' : 'hover:bg-[#f6f8fa]'
    )}>
      <span className="text-xs">{label}</span>
      {children}
    </div>
  );
}

function NumberRow({ label, optKey, min, max, opts, set, dl }: {
  label: string; optKey: keyof SqlFormatOptions; min: number; max: number;
  opts: SqlFormatOptions;
  set: <K extends keyof SqlFormatOptions>(key: K, value: SqlFormatOptions[K]) => void;
  dl: boolean;
}) {
  return (
    <div className={cn('flex items-center justify-between py-1.5 px-2 rounded transition-colors', dl ? 'hover:bg-[#21262d]' : 'hover:bg-[#f6f8fa]')}>
      <span className="text-xs">{label}</span>
      <input type="number" min={min} max={max} value={opts[optKey] as number}
        onChange={e => set(optKey, Number(e.target.value) as never)}
        className={cn('w-14 px-1.5 py-0.5 rounded text-xs text-center border',
          dl ? 'bg-[#0d1117] border-[#30363d] text-[#e6edf3]' : 'bg-white border-[#d0d7de] text-[#24292f]'
        )}
      />
    </div>
  );
}

function ToggleRow({ label, optKey, opts, set, dl }: {
  label: string; optKey: keyof SqlFormatOptions;
  opts: SqlFormatOptions;
  set: <K extends keyof SqlFormatOptions>(key: K, value: SqlFormatOptions[K]) => void;
  dl: boolean;
}) {
  const isOn = !!opts[optKey];
  return (
    <div className={cn('flex items-center justify-between py-1.5 px-2 rounded transition-colors', dl ? 'hover:bg-[#21262d]' : 'hover:bg-[#f6f8fa]')}>
      <span className="text-xs">{label}</span>
      <button
        onClick={() => set(optKey, !isOn as never)}
        className={cn(
          'relative w-[40px] h-[20px] rounded-full transition-all duration-300 cursor-pointer shrink-0',
          'focus:outline-none',
          isOn ? 'bg-[#238636]' : dl ? 'bg-[#30363d]' : 'bg-[#d0d7de]'
        )}
        role="switch" aria-checked={isOn}
      >
        <span className={cn('absolute left-0.5 top-1/2 -translate-y-1/2 text-[7px] font-bold uppercase transition-opacity', isOn ? 'opacity-100 text-white' : 'opacity-0')}>ON</span>
        <span className={cn('absolute right-0.5 top-1/2 -translate-y-1/2 text-[7px] font-bold uppercase transition-opacity', isOn ? 'opacity-0' : 'opacity-50')}>OFF</span>
        <span className={cn('absolute top-[2px] w-4 h-4 rounded-full bg-white shadow transition-all duration-300', isOn ? 'left-[20px]' : 'left-[2px]')} />
      </button>
    </div>
  );
}
