import { Router } from 'express';
import { dashboardController } from './dashboard.controller';
import { authenticate, authorize } from '@/middlewares';
import { Permission } from '@/constants/roles';

const router = Router();

router.use(authenticate, authorize(Permission.DASHBOARD_READ));

router.get('/summary', dashboardController.summary);
router.get('/sales-trend', dashboardController.salesTrend);

export const dashboardRoutes = router;
