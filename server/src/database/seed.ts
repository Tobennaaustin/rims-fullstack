/**
 * Idempotent seed script. Creates the default admin + sample staff, a small
 * product catalogue with inventory, suppliers, and customers so the app is
 * demoable immediately after `npm run seed`.
 *
 * Usage: npm run seed
 */
import { connectDatabase, disconnectDatabase } from '@/config/database';
import { hashPassword } from '@/utils/password';
import { Role } from '@/constants/roles';
import {
  User,
  Product,
  Inventory,
  Supplier,
  Customer,
} from '@/models';
import { logger } from '@/shared/utils/logger';

const DEFAULT_PASSWORD = 'Password123';

async function seedUsers(): Promise<void> {
  const users = [
    { username: 'admin', fullName: 'System Administrator', email: 'admin@rims.local', role: Role.ADMINISTRATOR },
    { username: 'sales', fullName: 'Sade Okafor', email: 'sales@rims.local', role: Role.SALES_CLERK },
    { username: 'stock', fullName: 'Musa Bello', email: 'stock@rims.local', role: Role.INVENTORY_CLERK },
  ];
  for (const u of users) {
    const exists = await User.findOne({ username: u.username });
    if (exists) continue;
    await User.create({ ...u, passwordHash: await hashPassword(DEFAULT_PASSWORD) });
    logger.info(`Seeded user ${u.username}`);
  }
}

async function seedCatalogue(): Promise<void> {
  const products = [
    { name: 'Jollof Rice', category: 'Main', sellingPrice: 2500, costPrice: 1400, reorderLevel: 10, stock: 40 },
    { name: 'Fried Rice', category: 'Main', sellingPrice: 2500, costPrice: 1400, reorderLevel: 10, stock: 35 },
    { name: 'Grilled Chicken', category: 'Protein', sellingPrice: 1800, costPrice: 1100, reorderLevel: 15, stock: 8 },
    { name: 'Beef Suya', category: 'Protein', sellingPrice: 2000, costPrice: 1200, reorderLevel: 12, stock: 25 },
    { name: 'Chapman', category: 'Drinks', sellingPrice: 1200, costPrice: 600, reorderLevel: 20, stock: 50 },
    { name: 'Bottled Water', category: 'Drinks', sellingPrice: 300, costPrice: 120, reorderLevel: 30, stock: 18 },
    { name: 'Moi Moi', category: 'Sides', sellingPrice: 800, costPrice: 400, reorderLevel: 10, stock: 22 },
    { name: 'Plantain', category: 'Sides', sellingPrice: 700, costPrice: 300, reorderLevel: 10, stock: 5 },
  ];

  for (const p of products) {
    const exists = await Product.findOne({ name: p.name, category: p.category });
    if (exists) continue;
    const product = await Product.create({
      name: p.name,
      category: p.category,
      sellingPrice: p.sellingPrice,
      costPrice: p.costPrice,
      reorderLevel: p.reorderLevel,
      description: `${p.name} - freshly prepared`,
    });
    await Inventory.create({ product: product._id, quantityInStock: p.stock });
    logger.info(`Seeded product ${p.name} (stock ${p.stock})`);
  }
}

async function seedSuppliers(): Promise<void> {
  const suppliers = [
    { companyName: 'FreshFarm Produce Ltd', contactPerson: 'Ngozi Eze', phone: '08030000001', email: 'sales@freshfarm.ng' },
    { companyName: 'AquaPure Distributors', contactPerson: 'Tunde Adams', phone: '08030000002', email: 'orders@aquapure.ng' },
  ];
  for (const s of suppliers) {
    const exists = await Supplier.findOne({ companyName: s.companyName });
    if (!exists) {
      await Supplier.create(s);
      logger.info(`Seeded supplier ${s.companyName}`);
    }
  }
}

async function seedCustomers(): Promise<void> {
  const customers = [
    { fullName: 'Walk-in Customer', phone: '00000000000' },
    { fullName: 'Chidinma Obi', phone: '08120000001', email: 'chidinma@example.com' },
    { fullName: 'Emeka Nwosu', phone: '08120000002' },
  ];
  for (const c of customers) {
    const exists = await Customer.findOne({ phone: c.phone });
    if (!exists) {
      await Customer.create(c);
      logger.info(`Seeded customer ${c.fullName}`);
    }
  }
}

async function run(): Promise<void> {
  await connectDatabase();
  logger.info('Seeding database...');
  await seedUsers();
  await seedCatalogue();
  await seedSuppliers();
  await seedCustomers();
  logger.info('Seed complete. Default login -> admin / Password123');
  await disconnectDatabase();
  process.exit(0);
}

run().catch((err) => {
  logger.error('Seed failed', err);
  process.exit(1);
});
