import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute, RequirePermission } from '@/components/layout/ProtectedRoute';
import { AppLayout } from '@/components/layout/AppLayout';
import { LoginPage } from '@/features/auth/LoginPage';
import { CenteredSpinner } from '@/components/ui';
import type { Permission } from '@/lib/constants';

const DashboardPage = lazy(() => import('@/features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const PosPage = lazy(() => import('@/features/pos/PosPage').then((m) => ({ default: m.PosPage })));
const SalesPage = lazy(() => import('@/features/sales/SalesPage').then((m) => ({ default: m.SalesPage })));
const ProductsPage = lazy(() => import('@/features/products/ProductsPage').then((m) => ({ default: m.ProductsPage })));
const InventoryPage = lazy(() => import('@/features/inventory/InventoryPage').then((m) => ({ default: m.InventoryPage })));
const SuppliersPage = lazy(() => import('@/features/suppliers/SuppliersPage').then((m) => ({ default: m.SuppliersPage })));
const CustomersPage = lazy(() => import('@/features/customers/CustomersPage').then((m) => ({ default: m.CustomersPage })));
const ReportsPage = lazy(() => import('@/features/reports/ReportsPage').then((m) => ({ default: m.ReportsPage })));
const UsersPage = lazy(() => import('@/features/users/UsersPage').then((m) => ({ default: m.UsersPage })));

function guard(permission: Permission, element: React.ReactNode) {
  return <RequirePermission permission={permission}>{element}</RequirePermission>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route
          element={
            <Suspense fallback={<CenteredSpinner label="Loading…" />}>
              <PageOutlet />
            </Suspense>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="pos" element={guard('sale:create', <PosPage />)} />
          <Route path="sales" element={guard('sale:read', <SalesPage />)} />
          <Route path="products" element={guard('product:read', <ProductsPage />)} />
          <Route path="inventory" element={guard('inventory:read', <InventoryPage />)} />
          <Route path="suppliers" element={guard('supplier:manage', <SuppliersPage />)} />
          <Route path="customers" element={guard('customer:manage', <CustomersPage />)} />
          <Route path="reports" element={guard('report:read', <ReportsPage />)} />
          <Route path="users" element={guard('user:manage', <UsersPage />)} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

// Nested layout route so Suspense wraps the lazy page elements.
import { Outlet } from 'react-router-dom';
function PageOutlet() {
  return <Outlet />;
}
