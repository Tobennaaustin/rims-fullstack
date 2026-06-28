import { Router } from 'express';
import { supplierController } from './supplier.controller';
import { authenticate, authorize, validate } from '@/middlewares';
import { Permission } from '@/constants/roles';
import {
  createSupplierSchema,
  updateSupplierSchema,
  listSuppliersSchema,
  idParamSchema,
} from './supplier.validation';

const router = Router();

router.use(authenticate);

router.get('/', authorize(Permission.SUPPLIER_READ), validate(listSuppliersSchema, 'query'), supplierController.list);
router.post('/', authorize(Permission.SUPPLIER_CREATE), validate(createSupplierSchema), supplierController.create);
router.get(
  '/:id',
  authorize(Permission.SUPPLIER_READ),
  validate(idParamSchema, 'params'),
  supplierController.getById,
);
router.patch(
  '/:id',
  authorize(Permission.SUPPLIER_UPDATE),
  validate(idParamSchema, 'params'),
  validate(updateSupplierSchema),
  supplierController.update,
);
router.delete(
  '/:id',
  authorize(Permission.SUPPLIER_DELETE),
  validate(idParamSchema, 'params'),
  supplierController.remove,
);

export const supplierRoutes = router;
