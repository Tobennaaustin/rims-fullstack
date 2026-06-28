import { useState } from 'react';
import toast from 'react-hot-toast';
import { LuFileText, LuFileSpreadsheet, LuChartColumn } from 'react-icons/lu';
import { useReport, reportQuery, type ReportType, type ReportParams } from './reports.api';
import { PageHeader } from '@/components/common';
import { Button, Field, Input, Select, Card, CenteredSpinner, ErrorState, EmptyState } from '@/components/ui';
import { downloadFile, apiError } from '@/lib/api';
import { cn } from '@/lib/utils';

interface ReportDef {
  type: ReportType;
  label: string;
  needsRange: boolean;
  needsGranularity?: boolean;
  needsLimit?: boolean;
}

const REPORTS: ReportDef[] = [
  { type: 'sales', label: 'Sales', needsRange: true, needsGranularity: true },
  { type: 'top-products', label: 'Top products', needsRange: true, needsLimit: true },
  { type: 'inventory', label: 'Inventory', needsRange: false },
  { type: 'low-stock', label: 'Low stock', needsRange: false },
  { type: 'suppliers', label: 'Suppliers', needsRange: false },
  { type: 'customers', label: 'Customers', needsRange: true },
];

function formatCell(value: unknown, money?: boolean): string {
  if (value === null || value === undefined || value === '') return '—';
  if (money && typeof value === 'number')
    return value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  return String(value);
}

export function ReportsPage() {
  const [active, setActive] = useState<ReportDef>(REPORTS[0]);
  const [params, setParams] = useState<ReportParams>({ granularity: 'day', limit: 10 });
  const [downloading, setDownloading] = useState<'pdf' | 'excel' | null>(null);

  const report = useReport(active.type, params);

  const select = (def: ReportDef) => {
    setActive(def);
    report.refetch();
  };

  const handleDownload = async (format: 'pdf' | 'excel') => {
    setDownloading(format);
    try {
      const ext = format === 'pdf' ? 'pdf' : 'xlsx';
      await downloadFile(`/reports/${active.type}${reportQuery(params, format)}`, `${active.type}-report.${ext}`);
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div>
      <PageHeader title="Reports" subtitle="Preview, then export to PDF or Excel." />

      {/* Report type tabs */}
      <div className="mb-5 flex flex-wrap gap-2">
        {REPORTS.map((r) => (
          <button
            key={r.type}
            onClick={() => select(r)}
            className={cn(
              'rounded-lg border px-3.5 py-2 text-sm font-medium transition',
              active.type === r.type
                ? 'border-ember-600 bg-ember-600 text-white shadow-sm'
                : 'border-espresso-900/12 bg-white text-espresso-900/70 hover:bg-espresso-50',
            )}
          >
            {r.label}
          </button>
        ))}
      </div>

      {/* Filters */}
      <Card className="mb-5">
        <div className="flex flex-wrap items-end gap-3">
          {active.needsRange && (
            <>
              <Field label="From"><Input type="date" value={params.from ?? ''} onChange={(e) => setParams((p) => ({ ...p, from: e.target.value }))} /></Field>
              <Field label="To"><Input type="date" value={params.to ?? ''} onChange={(e) => setParams((p) => ({ ...p, to: e.target.value }))} /></Field>
            </>
          )}
          {active.needsGranularity && (
            <Field label="Group by">
              <Select
                value={params.granularity ?? 'day'}
                onChange={(e) => setParams((p) => ({ ...p, granularity: e.target.value as 'day' | 'week' | 'month' }))}
                options={[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }]}
              />
            </Field>
          )}
          {active.needsLimit && (
            <Field label="Top N">
              <Input type="number" min={1} max={50} value={params.limit ?? 10} onChange={(e) => setParams((p) => ({ ...p, limit: Number(e.target.value) }))} className="w-24" />
            </Field>
          )}
          <div className="ml-auto flex gap-2">
            <Button variant="outline" icon={<LuFileText />} loading={downloading === 'pdf'} onClick={() => handleDownload('pdf')}>PDF</Button>
            <Button variant="outline" icon={<LuFileSpreadsheet />} loading={downloading === 'excel'} onClick={() => handleDownload('excel')}>Excel</Button>
          </div>
        </div>
        {active.needsRange && <p className="mt-2 text-xs text-espresso-900/45">Leave dates empty to use the last 30 days.</p>}
      </Card>

      {/* Preview */}
      {report.isLoading ? (
        <CenteredSpinner label="Generating report…" />
      ) : report.isError || !report.data ? (
        <ErrorState message="Couldn't generate the report." onRetry={() => report.refetch()} />
      ) : (
        <Card className="p-0">
          <div className="border-b border-espresso-900/8 px-5 py-4">
            <h2 className="font-display text-base font-semibold">{report.data.title}</h2>
            {report.data.subtitle && <p className="text-sm text-espresso-900/55">{report.data.subtitle}</p>}
          </div>

          {report.data.rows.length === 0 ? (
            <EmptyState icon={<LuChartColumn />} title="No data for this report" description="Adjust the date range or filters and try again." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-sm">
                <thead>
                  <tr className="border-b border-espresso-900/8 bg-espresso-50/60 text-xs uppercase tracking-wide text-espresso-900/55">
                    {report.data.columns.map((c) => (
                      <th key={c.key} className={cn('px-4 py-2.5', c.align === 'right' ? 'text-right' : 'text-left')}>{c.header}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {report.data.rows.slice(0, 100).map((row, i) => (
                    <tr key={i} className="border-b border-espresso-900/5 last:border-0">
                      {report.data!.columns.map((c) => (
                        <td key={c.key} className={cn('px-4 py-2.5', c.align === 'right' ? 'text-right font-mono' : 'text-left', c.money && 'font-mono')}>
                          {formatCell(row[c.key], c.money)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {report.data.summary && report.data.summary.length > 0 && (
            <div className="flex flex-wrap gap-x-8 gap-y-2 border-t border-espresso-900/8 bg-espresso-50/40 px-5 py-4 text-sm">
              {report.data.summary.map((s) => (
                <div key={s.label}>
                  <span className="text-espresso-900/55">{s.label}: </span>
                  <span className="font-semibold text-espresso-900">{s.value}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
