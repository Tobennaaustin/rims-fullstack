import { useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { LuPlus, LuTruck, LuPencil, LuTrash2 } from 'react-icons/lu';
import { useSuppliers, useSaveSupplier, useDeleteSupplier } from './suppliers.api';
import { PageHeader, SearchInput } from '@/components/common';
import { Button, Badge, Field, Input, Textarea, CenteredSpinner, ErrorState, EmptyState } from '@/components/ui';
import { DataTable, Pagination } from '@/components/ui/Table';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { apiError } from '@/lib/api';
import type { Supplier } from '@/types';

interface FormValues {
  companyName: string;
  contactPerson: string;
  phone: string;
  email?: string;
  address?: string;
}

function SupplierForm({ open, onClose, supplier }: { open: boolean; onClose: () => void; supplier?: Supplier | null }) {
  const save = useSaveSupplier();
  const editing = Boolean(supplier);
  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
    values: supplier
      ? { companyName: supplier.companyName, contactPerson: supplier.contactPerson, phone: supplier.phone, email: supplier.email ?? '', address: supplier.address ?? '' }
      : { companyName: '', contactPerson: '', phone: '', email: '', address: '' },
  });

  const submit = handleSubmit(async (values) => {
    try {
      await save.mutateAsync({ id: supplier?.id, body: { ...values, email: values.email || undefined, address: values.address || undefined } });
      toast.success(editing ? 'Supplier updated' : 'Supplier added');
      onClose();
    } catch (err) {
      toast.error(apiError(err));
    }
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit supplier' : 'New supplier'}
      footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button onClick={submit} loading={save.isPending}>{editing ? 'Save' : 'Add supplier'}</Button></>}
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Company name" required error={errors.companyName?.message}>
          <Input {...register('companyName', { required: 'Required' })} placeholder="Fresh Farms Ltd" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Contact person" required error={errors.contactPerson?.message}>
            <Input {...register('contactPerson', { required: 'Required' })} />
          </Field>
          <Field label="Phone" required error={errors.phone?.message}>
            <Input {...register('phone', { required: 'Required' })} />
          </Field>
        </div>
        <Field label="Email" error={errors.email?.message}>
          <Input type="email" {...register('email')} />
        </Field>
        <Field label="Address" error={errors.address?.message}>
          <Textarea {...register('address')} />
        </Field>
      </form>
    </Modal>
  );
}

export function SuppliersPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [toDelete, setToDelete] = useState<Supplier | null>(null);
  const { data, isLoading, isError, refetch } = useSuppliers({ page, search: search || undefined });
  const del = useDeleteSupplier();

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await del.mutateAsync(toDelete.id);
      toast.success('Supplier deactivated');
      setToDelete(null);
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Suppliers"
        subtitle="Vendors who replenish your stock."
        actions={<Button icon={<LuPlus />} onClick={() => { setEditing(null); setFormOpen(true); }}>New supplier</Button>}
      />
      <div className="mb-4 max-w-sm">
        <SearchInput value={search} onChange={(v) => { setPage(1); setSearch(v); }} placeholder="Search suppliers…" />
      </div>

      {isLoading ? (
        <CenteredSpinner label="Loading suppliers…" />
      ) : isError ? (
        <ErrorState message="Couldn't load suppliers." onRetry={refetch} />
      ) : data && data.items.length === 0 ? (
        <EmptyState icon={<LuTruck />} title="No suppliers yet" description="Add a vendor to track purchases." action={<Button icon={<LuPlus />} onClick={() => setFormOpen(true)}>New supplier</Button>} />
      ) : (
        <>
          <DataTable
            rows={data!.items}
            keyOf={(s) => s.id}
            columns={[
              { header: 'Company', cell: (s) => <span className="font-medium text-espresso-900">{s.companyName}</span> },
              { header: 'Contact', cell: (s) => <div><p>{s.contactPerson}</p><p className="text-xs text-espresso-900/50">{s.phone}</p></div> },
              { header: 'Email', cell: (s) => <span className="text-espresso-900/70">{s.email || '—'}</span> },
              { header: 'Status', cell: (s) => <Badge tone={s.isActive ? 'success' : 'neutral'}>{s.isActive ? 'Active' : 'Inactive'}</Badge> },
              {
                header: '',
                align: 'right',
                cell: (s) => (
                  <div className="flex justify-end gap-1">
                    <Button size="sm" variant="ghost" onClick={() => { setEditing(s); setFormOpen(true); }} aria-label="Edit" icon={<LuPencil />} />
                    {s.isActive && <Button size="sm" variant="ghost" onClick={() => setToDelete(s)} aria-label="Deactivate" icon={<LuTrash2 />} />}
                  </div>
                ),
              },
            ]}
          />
          <Pagination meta={data!.meta} onPage={setPage} />
        </>
      )}

      <SupplierForm open={formOpen} onClose={() => setFormOpen(false)} supplier={editing} />
      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        title="Deactivate supplier?"
        message={`"${toDelete?.companyName}" will be deactivated but kept for purchase history.`}
        confirmLabel="Deactivate"
        danger
        loading={del.isPending}
      />
    </div>
  );
}
