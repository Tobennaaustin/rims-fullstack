import { Router } from 'express';
import { saleController } from './sale.controller';
import { authenticate, authorize, validate } from '@/middlewares';
import { Permission } from '@/constants/roles';
import { createSaleSchema, listSalesSchema, idParamSchema } from './sale.validation';

const router = Router();

router.use(authenticate);

router.get('/', authorize(Permission.SALE_READ), validate(listSalesSchema, 'query'), saleController.list);
router.post('/', authorize(Permission.SALE_CREATE), validate(createSaleSchema), saleController.create);
router.get('/:id', authorize(Permission.SALE_READ), validate(idParamSchema, 'params'), saleController.getById);
router.get(
  '/:id/receipt',
  authorize(Permission.SALE_READ),
  validate(idParamSchema, 'params'),
  saleController.receipt,
);

export const saleRoutes = router;
