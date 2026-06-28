import { Router } from 'express';
import { reportController } from './report.controller';
import { authenticate, authorize, validate } from '@/middlewares';
import { Permission } from '@/constants/roles';
import {
  salesReportSchema,
  topProductsSchema,
  rangeReportSchema,
  simpleReportSchema,
} from './report.validation';

const router = Router();

router.use(authenticate, authorize(Permission.REPORT_READ));

router.get('/sales', validate(salesReportSchema, 'query'), reportController.sales);
router.get('/top-products', validate(topProductsSchema, 'query'), reportController.topProducts);
router.get('/inventory', validate(simpleReportSchema, 'query'), reportController.inventory);
router.get('/low-stock', validate(simpleReportSchema, 'query'), reportController.lowStock);
router.get('/suppliers', validate(simpleReportSchema, 'query'), reportController.suppliers);
router.get('/customers', validate(rangeReportSchema, 'query'), reportController.customers);

export const reportRoutes = router;
