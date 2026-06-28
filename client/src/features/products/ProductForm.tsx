import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { useSaveProduct } from './products.api';
import { apiError } from '@/lib/api';
import { Modal } from '@/components/ui/Modal';
import { Button, Field, Input, Textarea } from '@/components/ui';
import type { Product } from '@/types';

interface FormValues {
  name: string;
  category: string;
  description?: string;
  sellingPrice: number;
  costPrice: number;
  reorderLevel: number;
  openingStock?: number;
}

export function ProductForm({
  open,
  onClose,
  product,
}: {
  open: boolean;
  onClose: () => void;
  product?: Product | null;
}) {
  const save = useSaveProduct();
  const editing = Boolean(product);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    values: product
      ? {
          name: product.name,
          category: product.category,
          description: product.description ?? '',
          sellingPrice: product.sellingPrice,
          costPrice: product.costPrice,
          reorderLevel: product.reorderLevel,
        }
      : { name: '', category: '', sellingPrice: 0, costPrice: 0, reorderLevel: 5, openingStock: 0 },
  });

  const submit = handleSubmit(async (values) => {
    const body: Record<string, unknown> = {
      name: values.name,
      category: values.category,
      description: values.description || undefined,
      sellingPrice: Number(values.sellingPrice),
      costPrice: Number(values.costPrice),
      reorderLevel: Number(values.reorderLevel),
    };
    if (!editing) body.openingStock = Number(values.openingStock ?? 0);
    try {
      await save.mutateAsync({ id: product?.id, body });
      toast.success(editing ? 'Product updated' : 'Product created');
      reset();
      onClose();
    } catch (err) {
      toast.error(apiError(err));
    }
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit product' : 'New product'}
      description={editing ? undefined : 'Add a menu item and set its opening stock.'}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} loading={save.isPending}>
            {editing ? 'Save changes' : 'Create product'}
          </Button>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" required error={errors.name?.message}>
            <Input {...register('name', { required: 'Required' })} placeholder="Jollof Rice" />
          </Field>
          <Field label="Category" required error={errors.category?.message}>
            <Input {...register('category', { required: 'Required' })} placeholder="Mains" />
          </Field>
        </div>
        <Field label="Description" error={errors.description?.message}>
          <Textarea {...register('description')} placeholder="Optional notes about this item" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Selling price" required error={errors.sellingPrice?.message}>
            <Input type="number" step="0.01" {...register('sellingPrice', { required: 'Required', min: { value: 0.01, message: '> 0' } })} />
          </Field>
          <Field label="Cost price" required error={errors.costPrice?.message}>
            <Input type="number" step="0.01" {...register('costPrice', { required: 'Required', min: { value: 0, message: '≥ 0' } })} />
          </Field>
          <Field label="Reorder level" error={errors.reorderLevel?.message}>
            <Input type="number" {...register('reorderLevel', { min: { value: 0, message: '≥ 0' } })} />
          </Field>
        </div>
        {!editing && (
          <Field label="Opening stock" hint="Initial quantity on hand (creates a stock-in entry).">
            <Input type="number" {...register('openingStock', { min: { value: 0, message: '≥ 0' } })} />
          </Field>
        )}
      </form>
    </Modal>
  );
}
