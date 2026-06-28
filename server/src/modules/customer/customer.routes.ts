import { Router } from 'express';
import { customerController } from './customer.controller';
import { authenticate, authorize, validate } from '@/middlewares';
import { Permission } from '@/constants/roles';
import {
  createCustomerSchema,
  updateCustomerSchema,
  listCustomersSchema,
  idParamSchema,
} from './customer.validation';

const router = Router();

router.use(authenticate);

router.get('/', authorize(Permission.CUSTOMER_READ), validate(listCustomersSchema, 'query'), customerController.list);
router.post('/', authorize(Permission.CUSTOMER_CREATE), validate(createCustomerSchema), customerController.create);
router.get('/:id', authorize(Permission.CUSTOMER_READ), validate(idParamSchema, 'params'), customerController.getById);
router.get(
  '/:id/history',
  authorize(Permission.CUSTOMER_READ),
  validate(idParamSchema, 'params'),
  customerController.history,
);
router.patch(
  '/:id',
  authorize(Permission.CUSTOMER_UPDATE),
  validate(idParamSchema, 'params'),
  validate(updateCustomerSchema),
  customerController.update,
);
router.delete(
  '/:id',
  authorize(Permission.CUSTOMER_DELETE),
  validate(idParamSchema, 'params'),
  customerController.remove,
);

export const customerRoutes = router;
