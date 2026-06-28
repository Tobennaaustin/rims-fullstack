import { useState } from 'react';
import toast from 'react-hot-toast';
import { LuReceipt, LuChartColumn } from 'react-icons/lu';
import { useSales, useSale } from './sales.api';
import { PageHeader, SearchInput } from '@/components/common';
import { Button, Badge, Field, Input, CenteredSpinner, ErrorState, EmptyState } from '@/components/ui';
import { DataTable, Pagination } from '@/components/ui/Table';
import { Modal } from '@/components/ui/Modal';
import { api } from '@/lib/api';
import { formatMoney, formatDate, formatDateTime } from '@/lib/utils';
import type { Sale } from '@/types';

function refName(ref: Sale['customer'] | Sale['soldBy']): string {
  if (!ref) return '—';
  if (typeof ref === 'string') return '—';
  if ('fullName' in ref && ref.fullName) return ref.fullName;
  if ('username' in ref && ref.username) return ref.username;
  return '—';
}

async function openReceipt(saleId: string, receiptNo: string) {
  try {
    const res = await api.get(`/sales/${saleId}/receipt`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(res.data as Blob);
    window.open(url, '_blank');
  } catch {
    toast.error(`Couldn't open receipt ${receiptNo}.`);
  }
}

function SaleDetail({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { data, isLoading } = useSale(id);
  return (
    <Modal
      open={Boolean(id)}
      onClose={onClose}
      title={data ? data.receiptNo : 'Sale'}
      description={data ? formatDateTime(data.saleDate) : undefined}
      size="md"
      footer={data && <Button icon={<LuReceipt />} onClick={() => openReceipt(data.id, data.receiptNo)}>Open receipt</Button>}
    >
      {isLoading || !data ? (
        <CenteredSpinner />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
            <div><span className="text-espresso-900/50">Cashier</span><p className="font-medium">{refName(data.soldBy)}</p></div>
            <div><span className="text-espresso-900/50">Customer</span><p className="font-medium">{refName(data.customer)}</p></div>
            <div><span className="text-espresso-900/50">Payment</span><p><Badge tone="ember">{data.paymentMethod}</Badge></p></div>
          </div>

          <div className="overflow-hidden rounded-lg border border-espresso-900/8">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-espresso-50/60 text-left text-xs uppercase tracking-wide text-espresso-900/55">
                  <th className="px-3 py-2">Item</th>
                  <th className="px-3 py-2 text-right">Qty</th>
                  <th className="px-3 py-2 text-right">Price</th>
                  <th className="px-3 py-2 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {data.items?.map((it) => (
                  <tr key={it.id} className="border-t border-espresso-900/5">
                    <td className="px-3 py-2">{it.productName}</td>
                    <td className="px-3 py-2 text-right font-mono">{it.quantity}</td>
                    <td className="px-3 py-2 text-right font-mono">{formatMoney(it.unitPrice)}</td>
                    <td className="px-3 py-2 text-right font-mono">{formatMoney(it.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="ml-auto max-w-xs space-y-1 text-sm">
            <Row label="Subtotal" value={formatMoney(data.subTotal)} />
            <Row label={`VAT (${(data.vatRate * 100).toFixed(1)}%)`} value={formatMoney(data.vatAmount)} />
            <div className="flex justify-between border-t border-espresso-900/8 pt-1 font-display text-base font-bold">
              <span>Total</span><span className="font-mono">{formatMoney(data.totalAmount)}</span>
            </div>
            <Row label="Paid" value={formatMoney(data.amountPaid)} />
            <Row label="Change" value={formatMoney(data.changeGiven)} />
          </div>
        </div>
      )}
    </Modal>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between text-espresso-900/70"><span>{label}</span><span className="font-mono">{value}</span></div>;
}

export function SalesPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [detailId, setDetailId] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useSales({ page, search: search || undefined, from: from || undefined, to: to || undefined });

  return (
    <div>
      <PageHeader title="Sales" subtitle="Every completed transaction." />

      <div className="mb-4 flex flex-wrap items-end gap-3">
        <SearchInput value={search} onChange={(v) => { setPage(1); setSearch(v); }} placeholder="Search receipt no…" className="max-w-xs flex-1" />
        <Field label="From"><Input type="date" value={from} onChange={(e) => { setPage(1); setFrom(e.target.value); }} /></Field>
        <Field label="To"><Input type="date" value={to} onChange={(e) => { setPage(1); setTo(e.target.value); }} /></Field>
        {(from || to) && <Button variant="ghost" size="md" onClick={() => { setFrom(''); setTo(''); }}>Reset dates</Button>}
      </div>

      {isLoading ? (
        <CenteredSpinner label="Loading sales…" />
      ) : isError ? (
        <ErrorState message="Couldn't load sales." onRetry={refetch} />
      ) : data && data.items.length === 0 ? (
        <EmptyState icon={<LuChartColumn />} title="No sales found" description="Try widening your filters, or make a sale in the POS." />
      ) : (
        <>
          <DataTable
            rows={data!.items}
            keyOf={(s) => s.id}
            onRowClick={(s) => setDetailId(s.id)}
            columns={[
              { header: 'Receipt', cell: (s) => <span className="font-mono font-medium text-espresso-900">{s.receiptNo}</span> },
              { header: 'Customer', cell: (s) => refName(s.customer) },
              { header: 'Cashier', cell: (s) => <span className="text-espresso-900/70">{refName(s.soldBy)}</span> },
              { header: 'Payment', cell: (s) => <Badge tone="neutral">{s.paymentMethod}</Badge> },
              { header: 'Date', cell: (s) => <span className="text-espresso-900/70">{formatDate(s.saleDate, 'dd MMM, HH:mm')}</span> },
              { header: 'Total', align: 'right', cell: (s) => <span className="font-mono font-semibold">{formatMoney(s.totalAmount)}</span> },
              {
                header: '',
                align: 'right',
                cell: (s) => (
                  <div onClick={(e) => e.stopPropagation()}>
                    <Button size="sm" variant="ghost" onClick={() => openReceipt(s.id, s.receiptNo)} aria-label="Receipt" icon={<LuReceipt />} />
                  </div>
                ),
              },
            ]}
          />
          <Pagination meta={data!.meta} onPage={setPage} />
        </>
      )}

      <SaleDetail id={detailId} onClose={() => setDetailId(null)} />
    </div>
  );
}
