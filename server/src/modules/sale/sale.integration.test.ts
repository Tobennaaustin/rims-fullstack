import { Types } from 'mongoose';
import { saleService } from '@/modules/sale/sale.service';
import { productService } from '@/modules/product/product.service';
import { inventoryService } from '@/modules/inventory/inventory.service';
import { inventoryRepository } from '@/modules/inventory/inventory.repository';
import { InventoryMovement } from '@/models';
import { PaymentMethod } from '@/constants';

const actorId = new Types.ObjectId().toString();

async function seedProduct(name: string, price: number, stock: number) {
  const product = await productService.create(
    { name, category: 'Mains', sellingPrice: price, costPrice: price / 2, openingStock: stock },
    actorId,
  );
  return product;
}

describe('POS sale flow', () => {
  it('completes a sale, deducts stock atomically and records the ledger', async () => {
    const jollof = await seedProduct('Jollof Rice', 1000, 10);
    const chicken = await seedProduct('Grilled Chicken', 1500, 5);

    const sale = await saleService.create(
      {
        paymentMethod: PaymentMethod.CASH,
        amountPaid: 5000,
        items: [
          { productId: jollof.id ?? jollof._id, quantity: 2 },
          { productId: chicken.id ?? chicken._id, quantity: 1 },
        ],
      } as never,
      actorId,
    );

    // Totals: subtotal 3500, VAT 7.5% = 262.5, total 3762.5, change 1237.5
    expect(sale.subTotal).toBe(3500);
    expect(sale.vatAmount).toBeCloseTo(262.5, 2);
    expect(sale.totalAmount).toBeCloseTo(3762.5, 2);
    expect(sale.changeGiven).toBeCloseTo(1237.5, 2);
    expect(sale.items).toHaveLength(2);
    expect(sale.receiptNo).toMatch(/^RCP-\d{8}-[A-Z0-9]{5}$/);

    const jollofStock = await inventoryRepository.findByProduct(String(jollof.id ?? jollof._id));
    const chickenStock = await inventoryRepository.findByProduct(String(chicken.id ?? chicken._id));
    expect(jollofStock?.quantityInStock).toBe(8);
    expect(chickenStock?.quantityInStock).toBe(4);

    // Ledger: opening stock-in + sale movement for each product.
    const movements = await InventoryMovement.find({ reference: sale.receiptNo });
    expect(movements).toHaveLength(2);
    expect(movements.every((m) => m.type === 'SALE' && m.quantity < 0)).toBe(true);
  });

  it('rejects a sale that exceeds available stock and rolls back', async () => {
    const drink = await seedProduct('Chapman', 800, 3);
    const id = String(drink.id ?? drink._id);

    await expect(
      saleService.create(
        {
          paymentMethod: PaymentMethod.CASH,
          amountPaid: 100000,
          items: [{ productId: id, quantity: 10 }],
        } as never,
        actorId,
      ),
    ).rejects.toThrow(/Insufficient stock/);

    // Stock must be untouched after the rolled-back transaction.
    const stock = await inventoryRepository.findByProduct(id);
    expect(stock?.quantityInStock).toBe(3);
    const saleMovements = await InventoryMovement.find({ product: id, type: 'SALE' });
    expect(saleMovements).toHaveLength(0);
  });

  it('rejects underpayment', async () => {
    const cake = await seedProduct('Cake Slice', 2000, 4);
    const id = String(cake.id ?? cake._id);
    await expect(
      saleService.create(
        {
          paymentMethod: PaymentMethod.CASH,
          amountPaid: 100,
          items: [{ productId: id, quantity: 1 }],
        } as never,
        actorId,
      ),
    ).rejects.toThrow(/less than the total due/);
  });
});

describe('inventory adjustments', () => {
  it('prevents stock from going negative', async () => {
    const item = await seedProduct('Suya', 500, 2);
    const id = String(item.id ?? item._id);
    await expect(
      inventoryService.adjust({ productId: id, delta: -5, reason: 'spoilage' } as never, actorId),
    ).rejects.toThrow(/negative/);
  });

  it('records a stock-in movement and updates the balance', async () => {
    const item = await seedProduct('Pounded Yam', 1200, 1);
    const id = String(item.id ?? item._id);
    const result = await inventoryService.stockIn(
      { productId: id, quantity: 9, reason: 'restock' } as never,
      actorId,
    );
    expect(result.quantityInStock).toBe(10);
  });
});
