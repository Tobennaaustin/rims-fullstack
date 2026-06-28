import { useState } from 'react';
import { LuBoxes, LuArrowDownLeft, LuSlidersHorizontal, LuHistory } from 'react-icons/lu';
import { useInventory } from './inventory.api';
import { StockInDialog, AdjustDialog, MovementsDialog } from './InventoryDialogs';
import { PageHeader, SearchInput } from '@/components/common';
import { Button, Badge, CenteredSpinner, ErrorState, EmptyState } from '@/components/ui';
import { DataTable, Pagination } from '@/components/ui/Table';
import { useAuth } from '@/context/AuthContext';
import { can } from '@/lib/constants';
import { cn } from '@/lib/utils';
import type { InventoryRow } from '@/types';

export function InventoryPage() {
  const { user } = useAuth();
  const manage = can(user?.role, 'inventory:manage');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [lowOnly, setLowOnly] = useState(false);
  const [stockInRow, setStockInRow] = useState<InventoryRow | null>(null);
  const [adjustRow, setAdjustRow] = useState<InventoryRow | null>(null);
  const [historyRow, setHistoryRow] = useState<InventoryRow | null>(null);

  const { data, isLoading, isError, refetch } = useInventory({
    page,
    search: search || undefined,
    lowStockOnly: lowOnly || undefined,
  });

  return (
    <div>
      <PageHeader title="Inventory" subtitle="Live stock levels and movement history." />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchInput value={search} onChange={(v) => { setPage(1); setSearch(v); }} placeholder="Search by product…" className="max-w-xs flex-1" />
        <button
          onClick={() => { setPage(1); setLowOnly((v) => !v); }}
          className={cn(
            'rounded-lg border px-3 py-2 text-sm font-medium transition',
            lowOnly ? 'border-amber-300 bg-amber-100 text-amber-800' : 'border-espresso-900/15 bg-white text-espresso-900/70 hover:bg-espresso-50',
          )}
        >
          Low stock only
        </button>
      </div>

      {isLoading ? (
        <CenteredSpinner label="Loading inventory…" />
      ) : isError ? (
        <ErrorState message="Couldn't load inventory." onRetry={refetch} />
      ) : data && data.items.length === 0 ? (
        <EmptyState icon={<LuBoxes />} title={lowOnly ? 'Nothing is low on stock' : 'No inventory records'} description={lowOnly ? 'Everything is above its reorder level.' : 'Create products to start tracking stock.'} />
      ) : (
        <>
          <DataTable
            rows={data!.items}
            keyOf={(r) => r._id}
            columns={[
              {
                header: 'Product',
                cell: (r) => (
                  <div>
                    <p className="font-medium text-espresso-900">{r.product.name}</p>
                    <p className="text-xs text-espresso-900/50">{r.product.category}</p>
                  </div>
                ),
              },
              { header: 'Reorder level', align: 'right', cell: (r) => <span className="font-mono text-espresso-900/60">{r.product.reorderLevel}</span> },
              {
                header: 'In stock',
                align: 'right',
                cell: (r) => {
                  const low = r.quantityInStock <= r.product.reorderLevel;
                  return <Badge tone={low ? 'warning' : 'success'}>{r.quantityInStock}</Badge>;
                },
              },
              {
                header: '',
                align: 'right',
                cell: (r) => (
                  <div className="flex justify-end gap-1">
                    <Button size="sm" variant="ghost" onClick={() => setHistoryRow(r)} aria-label="History" icon={<LuHistory />} />
                    {manage && (
                      <>
                        <Button size="sm" variant="ghost" onClick={() => setStockInRow(r)} aria-label="Add stock" icon={<LuArrowDownLeft />} />
                        <Button size="sm" variant="ghost" onClick={() => setAdjustRow(r)} aria-label="Adjust" icon={<LuSlidersHorizontal />} />
                      </>
                    )}
                  </div>
                ),
              },
            ]}
          />
          <Pagination meta={data!.meta} onPage={setPage} />
        </>
      )}

      <StockInDialog row={stockInRow} onClose={() => setStockInRow(null)} />
      <AdjustDialog row={adjustRow} onClose={() => setAdjustRow(null)} />
      <MovementsDialog row={historyRow} onClose={() => setHistoryRow(null)} />
    </div>
  );
}
