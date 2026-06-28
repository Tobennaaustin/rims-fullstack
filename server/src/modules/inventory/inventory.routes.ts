import { Router } from 'express';
import { inventoryController } from './inventory.controller';
import { authenticate, authorize, validate } from '@/middlewares';
import { Permission } from '@/constants/roles';
import {
  stockInSchema,
  adjustStockSchema,
  listInventorySchema,
  movementsQuerySchema,
  productIdParamSchema,
} from './inventory.validation';

const router = Router();

router.use(authenticate);

router.get('/', authorize(Permission.INVENTORY_READ), validate(listInventorySchema, 'query'), inventoryController.list);
router.get('/low-stock', authorize(Permission.INVENTORY_READ), inventoryController.lowStock);
router.post('/stock-in', authorize(Permission.INVENTORY_MANAGE), validate(stockInSchema), inventoryController.stockIn);
router.post('/adjust', authorize(Permission.INVENTORY_MANAGE), validate(adjustStockSchema), inventoryController.adjust);
router.get(
  '/:productId',
  authorize(Permission.INVENTORY_READ),
  validate(productIdParamSchema, 'params'),
  inventoryController.getByProduct,
);
router.get(
  '/:productId/movements',
  authorize(Permission.INVENTORY_READ),
  validate(productIdParamSchema, 'params'),
  validate(movementsQuerySchema, 'query'),
  inventoryController.movements,
);

export const inventoryRoutes = router;
