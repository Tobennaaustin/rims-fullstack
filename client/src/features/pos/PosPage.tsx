import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  LuPlus,
  LuMinus,
  LuTrash2,
  LuShoppingCart,
  LuSearch,
  LuReceipt,
  LuUserPlus,
  LuX,
} from 'react-icons/lu';
import { usePosProducts, usePosCustomers, useCreateSale } from './pos.api';
import { PageHeader } from '@/components/common';
import { Button, Field, Input, Select, Badge, CenteredSpinner, EmptyState } from '@/components/ui';
import { Modal } from '@/components/ui/Modal';
import { apiError, api, tokenStore } from '@/lib/api';
import { PAYMENT_METHODS } from '@/lib/constants';
import { formatMoney, cn } from '@/lib/utils';
import type { Customer, PaymentMethod, Product, Sale } from '@/types';

interface CartLine {
  product: Product;
  quantity: number;
}

const VAT_RATE = Number(import.meta.env.VITE_VAT_RATE ?? 0.075);

export function PosPage() {
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [custSearch, setCustSearch] = useState('');
  const [custOpen, setCustOpen] = useState(false);
  const [method, setMethod] = useState<PaymentMethod>('CASH');
  const [amountPaid, setAmountPaid] = useState('');
  const [completed, setCompleted] = useState<Sale | null>(null);

  const products = usePosProducts(search);
  const customers = usePosCustomers(custSearch);
  const createSale = useCreateSale();

  const subTotal = useMemo(() => cart.reduce((s, l) => s + l.product.sellingPrice * l.quantity, 0), [cart]);
  const vat = Math.round((subTotal * VAT_RATE + Number.EPSILON) * 100) / 100;
  const total = Math.round((subTotal + vat + Number.EPSILON) * 100) / 100;
  const paid = Number(amountPaid) || 0;
  const change = paid > total ? Math.round((paid - total + Number.EPSILON) * 100) / 100 : 0;

  const addToCart = (product: Product) => {
    const stock = product.quantityInStock ?? 0;
    const existing = cart.find((l) => l.product.id === product.id);
    const nextQty = (existing?.quantity ?? 0) + 1;

    if (stock === 0) {
      toast.error('Out of stock');
      return;
    }
    if (nextQty > stock) {
      toast.error(`Only ${stock} left in stock`);
      return;
    }

    setCart((prev) => {
      const line = prev.find((l) => l.product.id === product.id);
      if (line) return prev.map((l) => (l.product.id === product.id ? { ...l, quantity: l.quantity + 1 } : l));
      return [...prev, { product, quantity: 1 }];
    });
  };

  const setQty = (id: string, delta: number) => {
    if (delta > 0) {
      const line = cart.find((l) => l.product.id === id);
      if (line) {
        const stock = line.product.quantityInStock ?? 0;
        if (line.quantity + delta > stock) {
          toast.error(`Only ${stock} left in stock`);
          return;
        }
      }
    }

    setCart((prev) =>
      prev
        .map((l) => (l.product.id === id ? { ...l, quantity: l.quantity + delta } : l))
        .filter((l) => l.quantity > 0),
    );
  };

  const removeLine = (id: string) => setCart((prev) => prev.filter((l) => l.product.id !== id));

  const reset = () => {
    setCart([]);
    setCustomer(null);
    setAmountPaid('');
    setMethod('CASH');
  };

  const checkout = async () => {
    if (cart.length === 0) return;
    if (paid < total) {
      toast.error('Amount paid is less than the total due.');
      return;
    }
    try {
      const sale = await createSale.mutateAsync({
        customerId: customer?.id,
        paymentMethod: method,
        amountPaid: paid,
        items: cart.map((l) => ({ productId: l.product.id, quantity: l.quantity })),
      });
      setCompleted(sale);
      reset();
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  const openReceipt = async (saleId: string, receiptNo: string) => {
    try {
      const res = await api.get(`/sales/${saleId}/receipt`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(res.data as Blob);
      window.open(url, '_blank');
    } catch {
      // Fallback: direct link with token-less attempt
      toast.error(`Couldn't open receipt ${receiptNo}.`);
      void tokenStore;
    }
  };

  return (
    <div>
      <PageHeader title="Point of Sale" subtitle="Build an order, take payment, print the receipt." />

      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
        {/* Product picker */}
        <div>
          <div className="relative mb-4">
            <LuSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-espresso-900/40" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search the menu…" className="pl-9" />
          </div>

          {products.isLoading ? (
            <CenteredSpinner label="Loading menu…" />
          ) : !products.data || products.data.length === 0 ? (
            <EmptyState icon={<LuShoppingCart />} title="No products found" description="Try another search." />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {products.data.map((p) => {
                const stock = p.quantityInStock ?? 0;
                const inCart = cart.find((l) => l.product.id === p.id)?.quantity ?? 0;
                const available = stock - inCart;
                const outOfStock = available <= 0;
                const lowStock = available > 0 && available <= p.reorderLevel;

                return (
                  <button
                    key={p.id}
                    onClick={() => addToCart(p)}
                    disabled={outOfStock}
                    className={cn(
                      'group flex flex-col rounded-xl border border-espresso-900/8 bg-white p-3 text-left shadow-card transition hover:border-ember-300 hover:shadow-pop',
                      outOfStock && 'cursor-not-allowed opacity-60',
                    )}
                  >
                    <div className="mb-1 flex items-start justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-espresso-900/45">{p.category}</span>
                      <Badge tone={outOfStock ? 'danger' : lowStock ? 'warning' : 'success'}>
                        {outOfStock ? 'Out of stock' : `${available} left`}
                      </Badge>
                    </div>
                    <span className="line-clamp-2 flex-1 font-medium text-espresso-900">{p.name}</span>
                    <span className="mt-2 font-mono text-sm font-bold text-ember-700">{formatMoney(p.sellingPrice)}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Cart */}
        <div className="lg:sticky lg:top-4 lg:self-start">
          <div className="flex flex-col rounded-xl border border-espresso-900/8 bg-white shadow-card">
            <div className="flex items-center justify-between border-b border-espresso-900/8 px-4 py-3">
              <h2 className="flex items-center gap-2 font-display font-semibold">
                <LuShoppingCart className="h-4 w-4" /> Order
              </h2>
              {cart.length > 0 && (
                <button onClick={reset} className="text-xs font-medium text-clay hover:underline">
                  Clear
                </button>
              )}
            </div>

            {/* Customer */}
            <div className="border-b border-espresso-900/8 px-4 py-3">
              {customer ? (
                <div className="flex items-center justify-between rounded-lg bg-espresso-50/70 px-3 py-2 text-sm">
                  <span className="font-medium">{customer.fullName}</span>
                  <button onClick={() => setCustomer(null)} aria-label="Remove customer"><LuX className="h-4 w-4 text-espresso-900/50" /></button>
                </div>
              ) : (
                <Button variant="outline" size="sm" className="w-full" icon={<LuUserPlus />} onClick={() => setCustOpen(true)}>
                  Attach customer (optional)
                </Button>
              )}
            </div>

            {/* Lines */}
            <div className="max-h-[36vh] overflow-y-auto px-2 py-2">
              {cart.length === 0 ? (
                <p className="px-2 py-8 text-center text-sm text-espresso-900/45">Tap menu items to add them.</p>
              ) : (
                cart.map((l) => (
                  <div key={l.product.id} className="flex items-center gap-2 rounded-lg px-2 py-2 hover:bg-espresso-50/50">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-espresso-900">{l.product.name}</p>
                      <p className="font-mono text-xs text-espresso-900/50">{formatMoney(l.product.sellingPrice)}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => setQty(l.product.id, -1)} className="rounded-md border border-espresso-900/12 p-1 hover:bg-espresso-50" aria-label="Decrease"><LuMinus className="h-3.5 w-3.5" /></button>
                      <span className="w-6 text-center font-mono text-sm font-semibold">{l.quantity}</span>
                      <button onClick={() => setQty(l.product.id, 1)} className="rounded-md border border-espresso-900/12 p-1 hover:bg-espresso-50" aria-label="Increase"><LuPlus className="h-3.5 w-3.5" /></button>
                      <button onClick={() => removeLine(l.product.id)} className="ml-1 rounded-md p-1 text-clay hover:bg-red-50" aria-label="Remove"><LuTrash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Totals + payment */}
            <div className="space-y-3 border-t border-espresso-900/8 px-4 py-4">
              <div className="space-y-1 text-sm">
                <Row label="Subtotal" value={formatMoney(subTotal)} />
                <Row label={`VAT (${(VAT_RATE * 100).toFixed(1)}%)`} value={formatMoney(vat)} />
                <div className="flex justify-between border-t border-espresso-900/8 pt-2 font-display text-base font-bold">
                  <span>Total</span>
                  <span className="font-mono">{formatMoney(total)}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Field label="Payment">
                  <Select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)} options={PAYMENT_METHODS as unknown as { value: string; label: string }[]} />
                </Field>
                <Field label="Amount paid">
                  <Input type="number" inputMode="decimal" value={amountPaid} onChange={(e) => setAmountPaid(e.target.value)} placeholder="0.00" />
                </Field>
              </div>

              {paid > 0 && (
                <div className={cn('flex justify-between rounded-lg px-3 py-2 text-sm font-medium', change >= 0 && paid >= total ? 'bg-basil-50 text-basil-700' : 'bg-amber-100 text-amber-800')}>
                  <span>{paid >= total ? 'Change' : 'Balance due'}</span>
                  <span className="font-mono">{formatMoney(paid >= total ? change : total - paid)}</span>
                </div>
              )}

              <Button className="w-full" size="lg" disabled={cart.length === 0} loading={createSale.isPending} onClick={checkout} icon={<LuReceipt />}>
                Charge {formatMoney(total)}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Customer picker */}
      <Modal open={custOpen} onClose={() => setCustOpen(false)} title="Attach a customer" size="sm">
        <Input autoFocus value={custSearch} onChange={(e) => setCustSearch(e.target.value)} placeholder="Search name or phone…" className="mb-3" />
        {customers.isLoading ? (
          <CenteredSpinner />
        ) : custSearch.length <= 1 ? (
          <p className="py-6 text-center text-sm text-espresso-900/45">Type to search customers.</p>
        ) : !customers.data || customers.data.length === 0 ? (
          <p className="py-6 text-center text-sm text-espresso-900/45">No matches.</p>
        ) : (
          <ul className="space-y-1">
            {customers.data.map((c) => (
              <li key={c.id}>
                <button
                  onClick={() => { setCustomer(c); setCustOpen(false); setCustSearch(''); }}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-espresso-50"
                >
                  <span className="font-medium">{c.fullName}</span>
                  <span className="text-espresso-900/50">{c.phone}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Modal>

      {/* Completion */}
      <Modal
        open={Boolean(completed)}
        onClose={() => setCompleted(null)}
        title="Sale completed"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setCompleted(null)}>New order</Button>
            {completed && (
              <Button icon={<LuReceipt />} onClick={() => openReceipt(completed.id, completed.receiptNo)}>
                Open receipt
              </Button>
            )}
          </>
        }
      >
        {completed && (
          <div className="text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-basil-50 text-basil-600">
              <LuReceipt className="h-6 w-6" />
            </div>
            <p className="font-mono text-sm text-espresso-900/60">{completed.receiptNo}</p>
            <p className="mt-1 font-display text-2xl font-bold">{formatMoney(completed.totalAmount)}</p>
            <div className="mt-3 flex justify-center gap-2">
              <Badge tone="ember">{completed.paymentMethod}</Badge>
              {completed.changeGiven > 0 && <Badge tone="success">Change {formatMoney(completed.changeGiven)}</Badge>}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-espresso-900/70">
      <span>{label}</span>
      <span className="font-mono">{value}</span>
    </div>
  );
}
