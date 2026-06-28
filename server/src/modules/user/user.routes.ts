import { Router } from 'express';
import { userController } from './user.controller';
import { authenticate, authorize, validate } from '@/middlewares';
import { Permission } from '@/constants/roles';
import {
  createUserSchema,
  updateUserSchema,
  listUsersSchema,
  idParamSchema,
} from './user.validation';

const router = Router();

router.use(authenticate);

router.get('/', authorize(Permission.USER_READ), validate(listUsersSchema, 'query'), userController.list);
router.post('/', authorize(Permission.USER_CREATE), validate(createUserSchema), userController.create);
router.get('/:id', authorize(Permission.USER_READ), validate(idParamSchema, 'params'), userController.getById);
router.patch(
  '/:id',
  authorize(Permission.USER_UPDATE),
  validate(idParamSchema, 'params'),
  validate(updateUserSchema),
  userController.update,
);
router.delete('/:id', authorize(Permission.USER_DELETE), validate(idParamSchema, 'params'), userController.remove);

export const userRoutes = router;
