import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { LuPackage, LuUsers, LuTruck, LuTriangleAlert, LuReceipt } from 'react-icons/lu';
import { useDashboardSummary, useSalesTrend } from './dashboard.api';
import { PageHeader, StatCard } from '@/components/common';
import { Card, CenteredSpinner, ErrorState, EmptyState, Badge } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { formatMoney, formatDate } from '@/lib/utils';

export function DashboardPage() {
  const { user } = useAuth();
  const summary = useDashboardSummary();
  const trend = useSalesTrend(14);

  if (summary.isLoading) return <CenteredSpinner label="Loading dashboard…" />;
  if (summary.isError || !summary.data)
    return <ErrorState message="Couldn't load the dashboard." onRetry={() => summary.refetch()} />;

  const { sales, counts, recentSales, topProducts } = summary.data;
  const chartData = (trend.data?.series ?? []).map((p) => ({
    date: formatDate(p.date, 'dd MMM'),
    total: p.total,
  }));

  return (
    <div>
      <PageHeader
        title={`Good day, ${user?.fullName.split(' ')[0] ?? ''}`}
        subtitle="Here's how the restaurant is doing right now."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Today's sales"
          value={formatMoney(sales.today.total)}
          hint={`${sales.today.count} transaction${sales.today.count === 1 ? '' : 's'}`}
          tone="ember"
          icon={<LuReceipt />}
        />
        <StatCard label="This week" value={formatMoney(sales.week.total)} hint={`${sales.week.count} sales`} icon={<LuReceipt />} />
        <StatCard label="This month" value={formatMoney(sales.month.total)} hint={`${sales.month.count} sales`} tone="basil" icon={<LuReceipt />} />
        <StatCard
          label="Low stock"
          value={counts.lowStockCount}
          hint="items at/below reorder"
          tone={counts.lowStockCount > 0 ? 'amber' : 'basil'}
          icon={<LuTriangleAlert />}
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold">Sales — last 14 days</h2>
            <Badge tone="ember">Revenue</Badge>
          </div>
          {chartData.length === 0 ? (
            <EmptyState title="No sales yet" description="Completed sales will chart here." />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={chartData} margin={{ left: -16, right: 8, top: 4 }}>
                <defs>
                  <linearGradient id="emberFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#c2410c" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#c2410c" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#26201d12" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#26201d80' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#26201d80' }} tickLine={false} axisLine={false} width={56} />
                <Tooltip
                  formatter={(v: number) => formatMoney(v)}
                  contentStyle={{ borderRadius: 10, border: '1px solid #26201d18', fontSize: 13 }}
                />
                <Area type="monotone" dataKey="total" stroke="#c2410c" strokeWidth={2} fill="url(#emberFill)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card>
          <h2 className="mb-4 font-display text-base font-semibold">Top sellers (30d)</h2>
          {topProducts.length === 0 ? (
            <EmptyState title="No data yet" />
          ) : (
            <ul className="space-y-3">
              {topProducts.map((p, i) => (
                <li key={p.productId} className="flex items-center gap-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-ember-50 font-mono text-xs font-bold text-ember-700">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-espresso-900">{p.productName}</p>
                    <p className="text-xs text-espresso-900/50">{p.quantitySold} sold</p>
                  </div>
                  <span className="font-mono text-sm font-semibold text-espresso-900">{formatMoney(p.revenue)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold">Recent sales</h2>
            <Link to="/sales" className="text-sm font-medium text-ember-700 hover:underline">
              View all
            </Link>
          </div>
          {recentSales.length === 0 ? (
            <EmptyState title="No sales recorded" description="New sales will appear here as they happen." />
          ) : (
            <div className="divide-y divide-espresso-900/5">
              {recentSales.map((s) => (
                <div key={s.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="font-mono text-sm font-medium text-espresso-900">{s.receiptNo}</p>
                    <p className="text-xs text-espresso-900/50">{formatDate(s.saleDate, 'dd MMM, HH:mm')}</p>
                  </div>
                  <span className="font-mono text-sm font-semibold text-espresso-900">{formatMoney(s.totalAmount)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-1">
          <StatCard label="Products" value={counts.activeProducts} tone="espresso" icon={<LuPackage />} />
          <StatCard label="Customers" value={counts.activeCustomers} tone="espresso" icon={<LuUsers />} />
          <StatCard label="Suppliers" value={counts.activeSuppliers} tone="espresso" icon={<LuTruck />} />
        </div>
      </div>
    </div>
  );
}
