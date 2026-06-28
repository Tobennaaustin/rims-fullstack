export type Role = 'ADMINISTRATOR' | 'SALES_CLERK' | 'INVENTORY_CLERK';
export type PaymentMethod = 'CASH' | 'TRANSFER' | 'CARD';
export type MovementType = 'STOCK_IN' | 'SALE' | 'ADJUSTMENT';

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: PaginationMeta;
  errors?: { field: string; message: string }[];
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AuthUser {
  id: string;
  username: string;
  fullName: string;
  email?: string;
  role: Role;
}

export interface LoginResponse {
  user: AuthUser;
  tokens: { accessToken: string; refreshToken: string };
}

export interface UserRecord extends AuthUser {
  isActive: boolean;
  createdAt: string;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  description?: string;
  sellingPrice: number;
  costPrice: number;
  reorderLevel: number;
  imageUrl?: string;
  isActive: boolean;
  quantityInStock?: number;
  createdAt: string;
}

export interface InventoryRow {
  _id: string;
  quantityInStock: number;
  product: {
    _id: string;
    name: string;
    category: string;
    reorderLevel: number;
    costPrice: number;
    sellingPrice: number;
  };
}

export interface Movement {
  id: string;
  type: MovementType;
  quantity: number;
  balanceAfter: number;
  reason?: string;
  reference?: string;
  performedBy?: { username: string; fullName: string } | string;
  createdAt: string;
}

export interface Supplier {
  id: string;
  companyName: string;
  contactPerson: string;
  phone: string;
  email?: string;
  address?: string;
  isActive: boolean;
  createdAt: string;
}

export interface Customer {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  address?: string;
  creditBalance: number;
  isActive: boolean;
  createdAt: string;
}

export interface SaleItem {
  id: string;
  product: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface Sale {
  id: string;
  receiptNo: string;
  customer?: { fullName: string; phone?: string } | string | null;
  soldBy?: { username: string; fullName: string } | string;
  subTotal: number;
  vatRate: number;
  vatAmount: number;
  totalAmount: number;
  amountPaid: number;
  changeGiven: number;
  paymentMethod: PaymentMethod;
  saleDate: string;
  items?: SaleItem[];
}

export interface DashboardSummary {
  sales: {
    today: { count: number; total: number };
    week: { count: number; total: number };
    month: { count: number; total: number };
  };
  counts: {
    activeProducts: number;
    activeCustomers: number;
    activeSuppliers: number;
    lowStockCount: number;
  };
  recentSales: Sale[];
  topProducts: { productId: string; productName: string; quantitySold: number; revenue: number }[];
}

export interface TrendPoint {
  date: string;
  total: number;
  count: number;
}

export interface ReportColumn {
  header: string;
  key: string;
  align?: 'left' | 'right' | 'center';
  money?: boolean;
}

export interface ReportMeta {
  title: string;
  subtitle?: string;
  columns: ReportColumn[];
  rows: Record<string, unknown>[];
  summary?: { label: string; value: string }[];
}
