import { useState } from 'react';
import toast from 'react-hot-toast';
import { LuPlus, LuPackage, LuPencil, LuTrash2 } from 'react-icons/lu';
import { useProducts, useDeleteProduct } from './products.api';
import { ProductForm } from './ProductForm';
import { PageHeader, SearchInput } from '@/components/common';
import { Button, Badge, CenteredSpinner, ErrorState, EmptyState } from '@/components/ui';
import { DataTable, Pagination } from '@/components/ui/Table';
import { ConfirmDialog } from '@/components/ui/Modal';
import { useAuth } from '@/context/AuthContext';
import { can } from '@/lib/constants';
import { apiError } from '@/lib/api';
import { formatMoney } from '@/lib/utils';
import type { Product } from '@/types';

export function ProductsPage() {
  const { user } = useAuth();
  const manage = can(user?.role, 'product:manage');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [toDelete, setToDelete] = useState<Product | null>(null);

  const { data, isLoading, isError, refetch } = useProducts({ page, search: search || undefined });
  const del = useDeleteProduct();

  const openNew = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (p: Product) => {
    setEditing(p);
    setFormOpen(true);
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await del.mutateAsync(toDelete.id);
      toast.success('Product deactivated');
      setToDelete(null);
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Products"
        subtitle="Your menu and catalogue."
        actions={
          manage && (
            <Button icon={<LuPlus />} onClick={openNew}>
              New product
            </Button>
          )
        }
      />

      <div className="mb-4 max-w-sm">
        <SearchInput value={search} onChange={(v) => { setPage(1); setSearch(v); }} placeholder="Search products…" />
      </div>

      {isLoading ? (
        <CenteredSpinner label="Loading products…" />
      ) : isError ? (
        <ErrorState message="Couldn't load products." onRetry={refetch} />
      ) : data && data.items.length === 0 ? (
        <EmptyState
          icon={<LuPackage />}
          title={search ? 'No matching products' : 'No products yet'}
          description={search ? 'Try a different search.' : 'Add your first menu item to get started.'}
          action={manage && !search ? <Button icon={<LuPlus />} onClick={openNew}>New product</Button> : undefined}
        />
      ) : (
        <>
          <DataTable
            rows={data!.items}
            keyOf={(p) => p.id}
            columns={[
              {
                header: 'Product',
                cell: (p) => (
                  <div>
                    <p className="font-medium text-espresso-900">{p.name}</p>
                    <p className="text-xs text-espresso-900/50">{p.category}</p>
                  </div>
                ),
              },
              { header: 'Price', align: 'right', cell: (p) => <span className="font-mono">{formatMoney(p.sellingPrice)}</span> },
              { header: 'Cost', align: 'right', cell: (p) => <span className="font-mono text-espresso-900/60">{formatMoney(p.costPrice)}</span> },
              {
                header: 'Stock',
                align: 'right',
                cell: (p) => {
                  const qty = p.quantityInStock ?? 0;
                  const low = qty <= p.reorderLevel;
                  return <Badge tone={low ? 'warning' : 'success'}>{qty} in stock</Badge>;
                },
              },
              {
                header: 'Status',
                cell: (p) => <Badge tone={p.isActive ? 'success' : 'neutral'}>{p.isActive ? 'Active' : 'Inactive'}</Badge>,
              },
              ...(manage
                ? [
                    {
                      header: '',
                      align: 'right' as const,
                      cell: (p: Product) => (
                        <div className="flex justify-end gap-1">
                          <Button size="sm" variant="ghost" onClick={() => openEdit(p)} aria-label="Edit" icon={<LuPencil />} />
                          {p.isActive && (
                            <Button size="sm" variant="ghost" onClick={() => setToDelete(p)} aria-label="Deactivate" icon={<LuTrash2 />} />
                          )}
                        </div>
                      ),
                    },
                  ]
                : []),
            ]}
          />
          <Pagination meta={data!.meta} onPage={setPage} />
        </>
      )}

      <ProductForm open={formOpen} onClose={() => setFormOpen(false)} product={editing} />
      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        title="Deactivate product?"
        message={`"${toDelete?.name}" will be hidden from new sales but kept for historical records.`}
        confirmLabel="Deactivate"
        danger
        loading={del.isPending}
      />
    </div>
  );
}
