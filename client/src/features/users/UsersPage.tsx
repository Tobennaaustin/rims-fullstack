import { useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { LuPlus, LuUserCog, LuPencil, LuUserX } from 'react-icons/lu';
import { useUsers, useSaveUser, useDeleteUser } from './users.api';
import { PageHeader, SearchInput } from '@/components/common';
import { Button, Badge, Field, Input, Select, CenteredSpinner, ErrorState, EmptyState } from '@/components/ui';
import { DataTable, Pagination } from '@/components/ui/Table';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { useAuth } from '@/context/AuthContext';
import { ROLE_LABELS } from '@/lib/constants';
import { apiError } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import type { Role, UserRecord } from '@/types';

const ROLE_OPTIONS = (Object.keys(ROLE_LABELS) as Role[]).map((r) => ({ value: r, label: ROLE_LABELS[r] }));

interface FormValues {
  username: string;
  fullName: string;
  email?: string;
  password?: string;
  role: Role;
  isActive?: boolean;
}

function UserForm({ open, onClose, user }: { open: boolean; onClose: () => void; user?: UserRecord | null }) {
  const save = useSaveUser();
  const editing = Boolean(user);
  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
    values: user
      ? { username: user.username, fullName: user.fullName, email: user.email ?? '', role: user.role, isActive: user.isActive }
      : { username: '', fullName: '', email: '', password: '', role: 'SALES_CLERK' },
  });

  const submit = handleSubmit(async (values) => {
    try {
      const body: Record<string, unknown> = editing
        ? { fullName: values.fullName, email: values.email || undefined, role: values.role, isActive: values.isActive }
        : { username: values.username, fullName: values.fullName, email: values.email || undefined, password: values.password, role: values.role };
      await save.mutateAsync({ id: user?.id, body });
      toast.success(editing ? 'User updated' : 'User created');
      onClose();
    } catch (err) {
      toast.error(apiError(err));
    }
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit user' : 'New user'}
      footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button onClick={submit} loading={save.isPending}>{editing ? 'Save' : 'Create user'}</Button></>}
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Username" required error={errors.username?.message}>
            <Input disabled={editing} {...register('username', { required: !editing && 'Required', minLength: { value: 3, message: 'Min 3 chars' } })} placeholder="jdoe" />
          </Field>
          <Field label="Full name" required error={errors.fullName?.message}>
            <Input {...register('fullName', { required: 'Required' })} />
          </Field>
        </div>
        <Field label="Email" error={errors.email?.message}>
          <Input type="email" {...register('email')} />
        </Field>
        {!editing && (
          <Field label="Password" required error={errors.password?.message} hint="Min 8 chars with upper, lower, and a number.">
            <Input type="password" {...register('password', { required: 'Required', minLength: { value: 8, message: 'Min 8 chars' } })} />
          </Field>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Role" required error={errors.role?.message}>
            <Select options={ROLE_OPTIONS} {...register('role', { required: 'Required' })} />
          </Field>
          {editing && (
            <Field label="Status">
              <Select
                options={[{ value: 'true', label: 'Active' }, { value: 'false', label: 'Inactive' }]}
                {...register('isActive', { setValueAs: (v) => v === 'true' || v === true })}
              />
            </Field>
          )}
        </div>
      </form>
    </Modal>
  );
}

export function UsersPage() {
  const { user: current } = useAuth();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<UserRecord | null>(null);
  const [toDelete, setToDelete] = useState<UserRecord | null>(null);
  const { data, isLoading, isError, refetch } = useUsers({ page, search: search || undefined });
  const del = useDeleteUser();

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await del.mutateAsync(toDelete.id);
      toast.success('User deactivated');
      setToDelete(null);
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Users"
        subtitle="Staff accounts and their roles."
        actions={<Button icon={<LuPlus />} onClick={() => { setEditing(null); setFormOpen(true); }}>New user</Button>}
      />
      <div className="mb-4 max-w-sm">
        <SearchInput value={search} onChange={(v) => { setPage(1); setSearch(v); }} placeholder="Search users…" />
      </div>

      {isLoading ? (
        <CenteredSpinner label="Loading users…" />
      ) : isError ? (
        <ErrorState message="Couldn't load users." onRetry={refetch} />
      ) : data && data.items.length === 0 ? (
        <EmptyState icon={<LuUserCog />} title="No users found" />
      ) : (
        <>
          <DataTable
            rows={data!.items}
            keyOf={(u) => u.id}
            columns={[
              {
                header: 'User',
                cell: (u) => (
                  <div>
                    <p className="font-medium text-espresso-900">{u.fullName} {u.id === current?.id && <span className="text-xs text-espresso-900/45">(you)</span>}</p>
                    <p className="text-xs text-espresso-900/50">@{u.username}</p>
                  </div>
                ),
              },
              { header: 'Email', cell: (u) => <span className="text-espresso-900/70">{u.email || '—'}</span> },
              { header: 'Role', cell: (u) => <Badge tone="ember">{ROLE_LABELS[u.role]}</Badge> },
              { header: 'Status', cell: (u) => <Badge tone={u.isActive ? 'success' : 'neutral'}>{u.isActive ? 'Active' : 'Inactive'}</Badge> },
              { header: 'Added', cell: (u) => <span className="text-espresso-900/60">{formatDate(u.createdAt)}</span> },
              {
                header: '',
                align: 'right',
                cell: (u) => (
                  <div className="flex justify-end gap-1">
                    <Button size="sm" variant="ghost" onClick={() => { setEditing(u); setFormOpen(true); }} aria-label="Edit" icon={<LuPencil />} />
                    {u.isActive && u.id !== current?.id && (
                      <Button size="sm" variant="ghost" onClick={() => setToDelete(u)} aria-label="Deactivate" icon={<LuUserX />} />
                    )}
                  </div>
                ),
              },
            ]}
          />
          <Pagination meta={data!.meta} onPage={setPage} />
        </>
      )}

      <UserForm open={formOpen} onClose={() => setFormOpen(false)} user={editing} />
      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        title="Deactivate user?"
        message={`"${toDelete?.fullName}" will no longer be able to sign in.`}
        confirmLabel="Deactivate"
        danger
        loading={del.isPending}
      />
    </div>
  );
}
