import { useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { LuPlus, LuUsers, LuPencil, LuTrash2, LuReceipt } from 'react-icons/lu';
import { useCustomers, useSaveCustomer, useDeleteCustomer, useCustomerHistory } from './customers.api';
import { PageHeader, SearchInput } from '@/components/common';
import { Button, Badge, Field, Input, Textarea, CenteredSpinner, ErrorState, EmptyState } from '@/components/ui';
import { DataTable, Pagination } from '@/components/ui/Table';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { apiError } from '@/lib/api';
import { formatMoney, formatDate } from '@/lib/utils';
import type { Customer } from '@/types';

interface FormValues {
  fullName: string;
  phone: string;
  email?: string;
  address?: string;
}

function CustomerForm({ open, onClose, customer }: { open: boolean; onClose: () => void; customer?: Customer | null }) {
  const save = useSaveCustomer();
  const editing = Boolean(customer);
  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
    values: customer
      ? { fullName: customer.fullName, phone: customer.phone, email: customer.email ?? '', address: customer.address ?? '' }
      : { fullName: '', phone: '', email: '', address: '' },
  });

  const submit = handleSubmit(async (values) => {
    try {
      await save.mutateAsync({ id: customer?.id, body: { ...values, email: values.email || undefined, address: values.address || undefined } });
      toast.success(editing ? 'Customer updated' : 'Customer added');
      onClose();
    } catch (err) {
      toast.error(apiError(err));
    }
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit customer' : 'New customer'}
      footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button onClick={submit} loading={save.isPending}>{editing ? 'Save' : 'Add customer'}</Button></>}
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" required error={errors.fullName?.message}>
            <Input {...register('fullName', { required: 'Required' })} />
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

function HistoryModal({ customer, onClose }: { customer: Customer | null; onClose: () => void }) {
  const { data, isLoading } = useCustomerHistory(customer?.id ?? null);
  return (
    <Modal open={Boolean(customer)} onClose={onClose} title="Purchase history" description={customer?.fullName} size="lg">
      {isLoading ? (
        <CenteredSpinner />
      ) : !data || data.sales.length === 0 ? (
        <EmptyState icon={<LuReceipt />} title="No purchases yet" description="This customer hasn't bought anything." />
      ) : (
        <>
          <div className="mb-4 flex gap-6 rounded-lg bg-espresso-50/60 px-4 py-3 text-sm">
            <div><span className="text-espresso-900/55">Orders</span> <span className="font-semibold">{data.summary.salesCount}</span></div>
          </div>
          <ul className="divide-y divide-espresso-900/8">
            {data.sales.map((s) => (
              <li key={s.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="font-mono text-sm font-medium">{s.receiptNo}</p>
                  <p className="text-xs text-espresso-900/50">{formatDate(s.saleDate, 'dd MMM yyyy, HH:mm')}</p>
                </div>
                <span className="font-mono text-sm font-semibold">{formatMoney(s.totalAmount)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Modal>
  );
}

export function CustomersPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [historyFor, setHistoryFor] = useState<Customer | null>(null);
  const [toDelete, setToDelete] = useState<Customer | null>(null);
  const { data, isLoading, isError, refetch } = useCustomers({ page, search: search || undefined });
  const del = useDeleteCustomer();

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await del.mutateAsync(toDelete.id);
      toast.success('Customer deactivated');
      setToDelete(null);
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Customers"
        subtitle="Regulars and their order history."
        actions={<Button icon={<LuPlus />} onClick={() => { setEditing(null); setFormOpen(true); }}>New customer</Button>}
      />
      <div className="mb-4 max-w-sm">
        <SearchInput value={search} onChange={(v) => { setPage(1); setSearch(v); }} placeholder="Search customers…" />
      </div>

      {isLoading ? (
        <CenteredSpinner label="Loading customers…" />
      ) : isError ? (
        <ErrorState message="Couldn't load customers." onRetry={refetch} />
      ) : data && data.items.length === 0 ? (
        <EmptyState icon={<LuUsers />} title="No customers yet" description="Add a customer to track their orders." action={<Button icon={<LuPlus />} onClick={() => setFormOpen(true)}>New customer</Button>} />
      ) : (
        <>
          <DataTable
            rows={data!.items}
            keyOf={(c) => c.id}
            onRowClick={(c) => setHistoryFor(c)}
            columns={[
              { header: 'Name', cell: (c) => <span className="font-medium text-espresso-900">{c.fullName}</span> },
              { header: 'Phone', cell: (c) => c.phone },
              { header: 'Email', cell: (c) => <span className="text-espresso-900/70">{c.email || '—'}</span> },
              { header: 'Status', cell: (c) => <Badge tone={c.isActive ? 'success' : 'neutral'}>{c.isActive ? 'Active' : 'Inactive'}</Badge> },
              {
                header: '',
                align: 'right',
                cell: (c) => (
                  <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                    <Button size="sm" variant="ghost" onClick={() => setHistoryFor(c)} aria-label="History" icon={<LuReceipt />} />
                    <Button size="sm" variant="ghost" onClick={() => { setEditing(c); setFormOpen(true); }} aria-label="Edit" icon={<LuPencil />} />
                    {c.isActive && <Button size="sm" variant="ghost" onClick={() => setToDelete(c)} aria-label="Deactivate" icon={<LuTrash2 />} />}
                  </div>
                ),
              },
            ]}
          />
          <Pagination meta={data!.meta} onPage={setPage} />
        </>
      )}

      <CustomerForm open={formOpen} onClose={() => setFormOpen(false)} customer={editing} />
      <HistoryModal customer={historyFor} onClose={() => setHistoryFor(null)} />
      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        title="Deactivate customer?"
        message={`"${toDelete?.fullName}" will be deactivated but kept for sales history.`}
        confirmLabel="Deactivate"
        danger
        loading={del.isPending}
      />
    </div>
  );
}
