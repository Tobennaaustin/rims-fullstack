import { Router, Request, Response } from 'express';
import { authRoutes } from '@/modules/auth/auth.routes';
import { userRoutes } from '@/modules/user/user.routes';
import { productRoutes } from '@/modules/product/product.routes';
import { inventoryRoutes } from '@/modules/inventory/inventory.routes';
import { supplierRoutes } from '@/modules/supplier/supplier.routes';
import { customerRoutes } from '@/modules/customer/customer.routes';
import { saleRoutes } from '@/modules/sale/sale.routes';
import { reportRoutes } from '@/modules/report/report.routes';
import { dashboardRoutes } from '@/modules/dashboard/dashboard.routes';

const router = Router();

router.get('/health', (_req: Request, res: Response) => {
  res.json({ success: true, message: 'RIMS API is healthy', timestamp: new Date().toISOString() });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/products', productRoutes);
router.use('/inventory', inventoryRoutes);
router.use('/suppliers', supplierRoutes);
router.use('/customers', customerRoutes);
router.use('/sales', saleRoutes);
router.use('/reports', reportRoutes);
router.use('/dashboard', dashboardRoutes);

export const apiRouter = router;
