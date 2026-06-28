import { Router } from 'express';
import { productController } from './product.controller';
import { authenticate, authorize, validate } from '@/middlewares';
import { Permission } from '@/constants/roles';
import {
  createProductSchema,
  updateProductSchema,
  listProductsSchema,
  idParamSchema,
} from './product.validation';

const router = Router();

router.use(authenticate);

router.get('/', authorize(Permission.PRODUCT_READ), validate(listProductsSchema, 'query'), productController.list);
router.get('/categories', authorize(Permission.PRODUCT_READ), productController.categories);
router.post('/', authorize(Permission.PRODUCT_CREATE), validate(createProductSchema), productController.create);
router.get('/:id', authorize(Permission.PRODUCT_READ), validate(idParamSchema, 'params'), productController.getById);
router.patch(
  '/:id',
  authorize(Permission.PRODUCT_UPDATE),
  validate(idParamSchema, 'params'),
  validate(updateProductSchema),
  productController.update,
);
router.delete(
  '/:id',
  authorize(Permission.PRODUCT_DELETE),
  validate(idParamSchema, 'params'),
  productController.remove,
);

export const productRoutes = router;
