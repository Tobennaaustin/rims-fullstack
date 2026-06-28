import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { LuArrowDownLeft, LuArrowUpRight, LuSlidersHorizontal } from 'react-icons/lu';
import { useStockIn, useAdjustStock, useMovements } from './inventory.api';
import { apiError } from '@/lib/api';
import { Modal } from '@/components/ui/Modal';
import { Button, Field, Input, Textarea, Badge, CenteredSpinner, EmptyState } from '@/components/ui';
import { formatDateTime } from '@/lib/utils';
import type { InventoryRow, MovementType } from '@/types';

export function StockInDialog({ row, onClose }: { row: InventoryRow | null; onClose: () => void }) {
  const stockIn = useStockIn();
  const { register, handleSubmit, reset, formState: { errors } } = useForm<{ quantity: number; reason?: string }>();

  const submit = handleSubmit(async (values) => {
    if (!row) return;
    try {
      await stockIn.mutateAsync({ productId: row.product._id, quantity: Number(values.quantity), reason: values.reason || undefined });
      toast.success('Stock added');
      reset();
      onClose();
    } catch (err) {
      toast.error(apiError(err));
    }
  });

  return (
    <Modal
      open={Boolean(row)}
      onClose={onClose}
      title="Add stock"
      description={row ? `${row.product.name} · currently ${row.quantityInStock} in stock` : ''}
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} loading={stockIn.isPending} icon={<LuArrowDownLeft />}>Add stock</Button>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Quantity received" required error={errors.quantity?.message}>
          <Input type="number" autoFocus {...register('quantity', { required: 'Required', min: { value: 1, message: '≥ 1' } })} />
        </Field>
        <Field label="Reason / reference" error={errors.reason?.message}>
          <Input {...register('reason')} placeholder="e.g. PO-1043, weekly delivery" />
        </Field>
      </form>
    </Modal>
  );
}

export function AdjustDialog({ row, onClose }: { row: InventoryRow | null; onClose: () => void }) {
  const adjust = useAdjustStock();
  const { register, handleSubmit, reset, formState: { errors } } = useForm<{ newQuantity: number; reason: string }>();

  const submit = handleSubmit(async (values) => {
    if (!row) return;
    try {
      await adjust.mutateAsync({ productId: row.product._id, newQuantity: Number(values.newQuantity), reason: values.reason });
      toast.success('Stock adjusted');
      reset();
      onClose();
    } catch (err) {
      toast.error(apiError(err));
    }
  });

  return (
    <Modal
      open={Boolean(row)}
      onClose={onClose}
      title="Adjust stock"
      description={row ? `${row.product.name} · currently ${row.quantityInStock} in stock` : ''}
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} loading={adjust.isPending} icon={<LuSlidersHorizontal />}>Apply adjustment</Button>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="New counted quantity" required error={errors.newQuantity?.message} hint="Set the actual quantity after a physical count.">
          <Input type="number" autoFocus {...register('newQuantity', { required: 'Required', min: { value: 0, message: '≥ 0' } })} />
        </Field>
        <Field label="Reason" required error={errors.reason?.message}>
          <Textarea {...register('reason', { required: 'A reason is required' })} placeholder="e.g. spoilage, stock count correction" />
        </Field>
      </form>
    </Modal>
  );
}

const MOVE_LABEL: Record<MovementType, { label: string; tone: 'success' | 'ember' | 'warning' }> = {
  STOCK_IN: { label: 'Stock in', tone: 'success' },
  SALE: { label: 'Sale', tone: 'ember' },
  ADJUSTMENT: { label: 'Adjustment', tone: 'warning' },
};

export function MovementsDialog({ row, onClose }: { row: InventoryRow | null; onClose: () => void }) {
  const { data, isLoading } = useMovements(row?.product._id ?? null);

  return (
    <Modal open={Boolean(row)} onClose={onClose} title="Stock movement history" description={row?.product.name} size="lg">
      {isLoading ? (
        <CenteredSpinner />
      ) : !data || data.length === 0 ? (
        <EmptyState title="No movements yet" description="Stock-ins, sales, and adjustments will appear here." />
      ) : (
        <ul className="space-y-2">
          {data.map((m) => {
            const meta = MOVE_LABEL[m.type];
            const positive = m.quantity > 0;
            return (
              <li key={m.id} className="flex items-center gap-3 rounded-lg border border-espresso-900/8 px-3 py-2.5">
                <span className={positive ? 'text-basil-600' : 'text-ember-600'}>
                  {positive ? <LuArrowDownLeft className="h-4 w-4" /> : <LuArrowUpRight className="h-4 w-4" />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                    {m.reason && <span className="truncate text-xs text-espresso-900/55">{m.reason}</span>}
                  </div>
                  <p className="mt-0.5 text-xs text-espresso-900/45">{formatDateTime(m.createdAt)}</p>
                </div>
                <div className="text-right">
                  <p className={`font-mono text-sm font-semibold ${positive ? 'text-basil-700' : 'text-ember-700'}`}>
                    {positive ? '+' : ''}
                    {m.quantity}
                  </p>
                  <p className="font-mono text-xs text-espresso-900/45">bal {m.balanceAfter}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Modal>
  );
}
