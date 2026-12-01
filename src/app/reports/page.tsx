'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { API_BASE } from '@/lib/api';
import { useCurrency } from '@/context/currency-context';
import { AdminLayout } from '@/components/layout/admin-layout';
import {
  ActionButton,
  PageHeader,
  SectionHeader,
  StandardCard,
  StatCard,
  StatusBadge,
} from '@/components/ui/design-system';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  DollarSign,
  Download,
  Package,
  Percent,
  RefreshCw,
  ShoppingCart,
  TrendingDown,
} from '@/components/icons/fa-icons';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from '@/components/ui/toast';

function authHeaders(): HeadersInit {
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

const fmt = (n: number) => (n ?? 0).toLocaleString();
const fmtPct = (n: number) => `${(n ?? 0).toFixed(1)}%`;

interface AnalyticsData {
  summary: {
    totalRevenue: number;
    totalOrders: number;
    avgOrderValue: number;
    conversionRate: number;
  };
  monthlyTrend: { month: string; revenue: number; orders: number; returns: number }[];
  orders: {
    pending: number;
    confirmed: number;
    processing: number;
    shipped: number;
    delivered: number;
    cancelled: number;
    total: number;
  };
  payments: {
    paid: number;
    failed: number;
    refunded: number;
    totalRevenue: number;
  };
  returns: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
  };
  inventory: {
    total: number;
    lowStock: number;
    outOfStock: number;
    lowStockProducts: string[];
  };
  users: {
    total: number;
    active: number;
    new: number;
    inactive: number;
  };
  products: {
    total: number;
    topProducts: { name: string; sales: number }[];
  };
}

interface TooltipPayloadItem {
  name?: string;
  value?: number | string;
  color?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
  fmtCurrency: (val: number) => string;
}

function CustomTooltip({ active, payload, label, fmtCurrency }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs shadow-lg font-sans">
      <p className="mb-1.5 font-semibold text-slate-900">{label}</p>
      <div className="space-y-1">
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color }} className="font-medium">
            {p.name}:{' '}
            {typeof p.value === 'number' && p.name?.toLowerCase().includes('revenue')
              ? fmtCurrency(p.value)
              : typeof p.value === 'number'
                ? fmt(p.value)
                : p.value}
          </p>
        ))}
      </div>
    </div>
  );
}

interface MetricCardProps {
  label: string;
  value: string;
  change?: string;
  up?: boolean;
  colorClass?: string;
  note?: string;
}

function MetricCard({ label, value, change, up, colorClass, note }: MetricCardProps) {
  return (
    <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 font-sans">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
      <p className={`mt-2 truncate text-xl font-bold ${colorClass ?? 'text-slate-900'}`}>{value}</p>
      {(change || note) && (
        <p
          className={`mt-1 flex items-center gap-1 text-xs font-semibold ${
            up === undefined
              ? 'text-slate-500'
              : up
                ? 'text-emerald-600'
                : 'text-rose-600'
          }`}
        >
          {up === true && <ArrowUpRight className="h-3 w-3" />}
          {up === false && <ArrowDownRight className="h-3 w-3" />}
          {change ?? note}
        </p>
      )}
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 rounded-xl bg-slate-100" />
        ))}
      </div>
      <div className="h-72 rounded-xl bg-slate-100" />
    </div>
  );
}

function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export default function ReportsPage() {
  const { fmt: fmtCurrency } = useCurrency();
  const [dateRange, setDateRange] = useState('30days');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<AnalyticsData | null>(null);

  const fetchAnalytics = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      try {
        const res = await fetch(
          `${API_BASE}/api/admin/analytics/full?date_range=${dateRange}`,
          { headers: authHeaders() }
        );
        const json: unknown = await res.json();
        if (!res.ok) {
          const msg =
            json && typeof json === 'object' && 'message' in json
              ? String((json as { message?: unknown }).message)
              : 'Failed to load analytics';
          throw new Error(msg);
        }
        const payload =
          json && typeof json === 'object' && 'data' in json
            ? (json as { data: AnalyticsData }).data
            : (json as AnalyticsData);
        setData(payload);
      } catch (err: unknown) {
        setError(getErrorMessage(err, 'Failed to load analytics'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [dateRange]
  );

  useEffect(() => {
    let cancelled = false;
    async function loadInitial() {
      try {
        const res = await fetch(
          `${API_BASE}/api/admin/analytics/full?date_range=${dateRange}`,
          { headers: authHeaders() }
        );
        const json: unknown = await res.json();
        if (!res.ok) {
          const msg =
            json && typeof json === 'object' && 'message' in json
              ? String((json as { message?: unknown }).message)
              : 'Failed to load analytics';
          throw new Error(msg);
        }
        const payload =
          json && typeof json === 'object' && 'data' in json
            ? (json as { data: AnalyticsData }).data
            : (json as AnalyticsData);
        if (!cancelled) {
          setData(payload);
          setError(null);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(getErrorMessage(err, 'Failed to load analytics'));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    void loadInitial();
    return () => {
      cancelled = true;
    };
  }, [dateRange]);

  const handleExportReport = () => {
    if (!data) {
      toast.error('No analytics data available to export');
      return;
    }
    const lines = [
      'Section,Metric,Value',
      `Summary,Total Revenue,${data.summary.totalRevenue}`,
      `Summary,Total Orders,${data.summary.totalOrders}`,
      `Summary,Average Order Value,${data.summary.avgOrderValue}`,
      `Summary,Conversion Rate,${data.summary.conversionRate}%`,
      `Payments,Paid,${data.payments.paid}`,
      `Payments,Failed,${data.payments.failed}`,
      `Payments,Refunded,${data.payments.refunded}`,
      `Inventory,Total SKUs,${data.inventory.total}`,
      `Inventory,Low Stock,${data.inventory.lowStock}`,
      `Inventory,Out of Stock,${data.inventory.outOfStock}`,
      '',
      'Month,Revenue,Orders,Returns',
      ...(data.monthlyTrend ?? []).map(
        (m) => `${m.month},${m.revenue},${m.orders},${m.returns}`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `executive_analytics_${dateRange}_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Executive Analytics report exported');
  };

  const d = data;

  const customerPieData = d
    ? [
        { name: 'Active', value: d.users.active, color: '#0F766E' },
        { name: 'New', value: d.users.new, color: '#14B8A6' },
        { name: 'Inactive', value: d.users.inactive, color: '#94A3B8' },
      ]
    : [];

  return (
    <AdminLayout>
      <div className="space-y-6 pb-12">
        {/* Standardized Page Header */}
        <PageHeader
          titlePart1="Executive Analytics"
          titlePart2="& Financial Report"
          badgeText="Reports Command Center"
          subtitle="Track revenue, order volume, financial health, inventory, and customer insights across all channels."
          icon={<BarChart3 className="h-5 w-5" />}
          actions={
            <>
              <select
                aria-label="Report date range"
                className="h-10 cursor-pointer rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 shadow-xs outline-none focus:border-[#14B8A6] focus:ring-2 focus:ring-[#14B8A6]/20"
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
              >
                <option value="7days">Last 7 Days</option>
                <option value="30days">Last 30 Days</option>
                <option value="90days">Last 90 Days</option>
                <option value="1year">Last Year</option>
              </select>
              <ActionButton
                variant="outline"
                onClick={() => void fetchAnalytics(true)}
                disabled={refreshing || loading}
                icon={<RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />}
              >
                Refresh
              </ActionButton>
              <ActionButton
                variant="primary"
                onClick={handleExportReport}
                disabled={loading || !data}
                icon={<Download className="h-4 w-4" />}
              >
                Export CSV
              </ActionButton>
            </>
          }
        />

        {error && (
          <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Top KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            featured
            tone="teal"
            label="Total Revenue"
            value={d ? fmtCurrency(d.summary.totalRevenue) : '—'}
            subtitle="Fulfilled orders"
            icon={<DollarSign className="h-5 w-5" />}
            loading={loading}
          />
          <StatCard
            tone="sky"
            label="Total Orders"
            value={d ? fmt(d.summary.totalOrders) : '—'}
            subtitle={`${d?.orders.pending ?? 0} pending`}
            icon={<ShoppingCart className="h-5 w-5" />}
            loading={loading}
          />
          <StatCard
            tone="amber"
            label="Avg Order Value"
            value={d ? fmtCurrency(d.summary.avgOrderValue) : '—'}
            subtitle="Per transaction"
            icon={<BarChart3 className="h-5 w-5" />}
            loading={loading}
          />
          <StatCard
            tone="emerald"
            label="Conversion Rate"
            value={d ? fmtPct(d.summary.conversionRate) : '—'}
            subtitle="Orders ÷ customers"
            icon={<Percent className="h-5 w-5" />}
            loading={loading}
          />
        </div>

        {/* Reports & Charts Panel */}
        <StandardCard padding="lg">
          <Tabs defaultValue="sales" className="w-full">
            <TabsList className="mb-6 flex h-auto w-full justify-start gap-1 overflow-x-auto rounded-xl bg-slate-100/80 p-1 lg:w-fit">
              {[
                { value: 'sales', color: 'bg-[#0F766E]', label: 'Sales' },
                { value: 'customers', color: 'bg-sky-500', label: 'Customers' },
                { value: 'products', color: 'bg-[#14B8A6]', label: 'Products' },
                { value: 'inventory', color: 'bg-amber-500', label: 'Inventory' },
                { value: 'orders', color: 'bg-cyan-500', label: 'Orders' },
                { value: 'payments', color: 'bg-emerald-500', label: 'Payments' },
                { value: 'returns', color: 'bg-rose-500', label: 'Returns' },
              ].map((t) => (
                <TabsTrigger
                  key={t.value}
                  value={t.value}
                  className="flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-slate-600 data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-xs"
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${t.color}`} />
                  <span>{t.label}</span>
                </TabsTrigger>
              ))}
            </TabsList>

            {/* SALES */}
            <TabsContent value="sales" className="mt-0 space-y-6">
              {loading ? (
                <LoadingSkeleton />
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <MetricCard label="Total Revenue" value={fmtCurrency(d?.summary.totalRevenue ?? 0)} up />
                    <MetricCard label="Total Orders" value={fmt(d?.summary.totalOrders ?? 0)} up />
                    <MetricCard label="Avg Order Value" value={fmtCurrency(d?.summary.avgOrderValue ?? 0)} up />
                    <MetricCard label="Conversion Rate" value={fmtPct(d?.summary.conversionRate ?? 0)} />
                  </div>
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5">
                    <SectionHeader
                      title="Revenue & Orders — Last 6 Months"
                      description="Monthly revenue trend paired with total order volume"
                      className="mb-4"
                    />
                    <ResponsiveContainer width="100%" height={300}>
                      <AreaChart data={d?.monthlyTrend ?? []}>
                        <defs>
                          <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#0F766E" stopOpacity={0.18} />
                            <stop offset="95%" stopColor="#0F766E" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                        <Tooltip content={<CustomTooltip fmtCurrency={fmtCurrency} />} />
                        <Legend />
                        <Area
                          type="monotone"
                          dataKey="revenue"
                          stroke="#0F766E"
                          strokeWidth={2}
                          fill="url(#revGrad)"
                          name="Revenue"
                        />
                        <Line
                          type="monotone"
                          dataKey="orders"
                          stroke="#0284C7"
                          strokeWidth={2}
                          dot={false}
                          name="Orders"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </>
              )}
            </TabsContent>

            {/* CUSTOMERS */}
            <TabsContent value="customers" className="mt-0 space-y-6">
              {loading ? (
                <LoadingSkeleton />
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <MetricCard label="Total Customers" value={fmt(d?.users.total ?? 0)} up />
                    <MetricCard
                      label="Active"
                      value={fmt(d?.users.active ?? 0)}
                      colorClass="text-emerald-600"
                      up
                    />
                    <MetricCard label="New (This Period)" value={fmt(d?.users.new ?? 0)} up />
                    <MetricCard
                      label="Inactive"
                      value={fmt(d?.users.inactive ?? 0)}
                      colorClass="text-rose-600"
                      up={false}
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5">
                      <h3 className="mb-4 text-sm font-semibold text-slate-900">
                        Customer Segmentation
                      </h3>
                      <ResponsiveContainer width="100%" height={220}>
                        <PieChart>
                          <Pie
                            data={customerPieData}
                            cx="50%"
                            cy="50%"
                            innerRadius={50}
                            outerRadius={85}
                            paddingAngle={4}
                            dataKey="value"
                          >
                            {customerPieData.map((entry, index) => (
                              <Cell key={index} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip content={<CustomTooltip fmtCurrency={fmtCurrency} />} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="mt-2 flex flex-wrap justify-center gap-5">
                        {customerPieData.map((item) => (
                          <div key={item.name} className="flex items-center gap-1.5">
                            <div
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: item.color }}
                            />
                            <span className="text-xs text-slate-600">
                              {item.name} ({item.value})
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5">
                      <h3 className="mb-4 text-sm font-semibold text-slate-900">Key Breakdown</h3>
                      <div className="space-y-2.5">
                        {[
                          { label: 'Total Customers', value: fmt(d?.users.total ?? 0), bar: 'bg-[#0F766E]' },
                          { label: 'Active Customers', value: fmt(d?.users.active ?? 0), bar: 'bg-emerald-500' },
                          { label: 'New This Period', value: fmt(d?.users.new ?? 0), bar: 'bg-sky-500' },
                          { label: 'Inactive Customers', value: fmt(d?.users.inactive ?? 0), bar: 'bg-rose-500' },
                        ].map((m) => (
                          <div
                            key={m.label}
                            className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white p-3"
                          >
                            <div className="flex items-center gap-2.5">
                              <div className={`h-5 w-1.5 rounded-sm ${m.bar}`} />
                              <span className="text-sm font-medium text-slate-700">{m.label}</span>
                            </div>
                            <span className="text-sm font-bold text-slate-900">{m.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </TabsContent>

            {/* PRODUCTS */}
            <TabsContent value="products" className="mt-0 space-y-6">
              {loading ? (
                <LoadingSkeleton />
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <MetricCard label="Total Published" value={fmt(d?.products.total ?? 0)} up />
                    <MetricCard
                      label="Top Seller"
                      value={d?.products.topProducts?.[0]?.name ?? '—'}
                      note={`${d?.products.topProducts?.[0]?.sales ?? 0} units`}
                    />
                    <MetricCard
                      label="Low Stock SKUs"
                      value={fmt(d?.inventory.lowStock ?? 0)}
                      up={false}
                      colorClass="text-amber-600"
                    />
                  </div>
                  {(d?.products.topProducts?.length ?? 0) > 0 ? (
                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5">
                      <h3 className="mb-4 text-sm font-semibold text-slate-900">
                        Top Selling Products
                      </h3>
                      <ResponsiveContainer width="100%" height={280}>
                        <BarChart data={d?.products.topProducts ?? []} layout="vertical">
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                          <XAxis type="number" tick={{ fontSize: 11, fill: '#64748B' }} />
                          <YAxis
                            type="category"
                            dataKey="name"
                            tick={{ fontSize: 11, fill: '#334155' }}
                            width={120}
                          />
                          <Tooltip content={<CustomTooltip fmtCurrency={fmtCurrency} />} />
                          <Bar dataKey="sales" fill="#0F766E" radius={[0, 6, 6, 0]} name="Units Sold" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-10 text-center text-sm text-slate-500">
                      No order data yet for this period
                    </div>
                  )}
                </>
              )}
            </TabsContent>

            {/* INVENTORY */}
            <TabsContent value="inventory" className="mt-0 space-y-6">
              {loading ? (
                <LoadingSkeleton />
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <StatCard
                      tone="teal"
                      label="Total SKUs"
                      value={fmt(d?.inventory.total ?? 0)}
                      subtitle="All inventory items"
                      icon={<Package className="h-5 w-5" />}
                    />
                    <StatCard
                      tone="amber"
                      label="Low Stock"
                      value={fmt(d?.inventory.lowStock ?? 0)}
                      subtitle="≤ 5 units remaining"
                      icon={<AlertTriangle className="h-5 w-5" />}
                    />
                    <StatCard
                      tone="rose"
                      label="Out of Stock"
                      value={fmt(d?.inventory.outOfStock ?? 0)}
                      subtitle="0 units — needs restock"
                      icon={<TrendingDown className="h-5 w-5" />}
                    />
                  </div>
                  {(d?.inventory.lowStockProducts?.length ?? 0) > 0 && (
                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5">
                      <h3 className="mb-3 text-sm font-semibold text-slate-900">
                        Low Stock Alerts
                      </h3>
                      <div className="space-y-2">
                        {d?.inventory.lowStockProducts.map((product, i) => (
                          <div
                            key={i}
                            className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/60 p-3"
                          >
                            <span className="truncate text-sm font-medium text-slate-800">
                              {product}
                            </span>
                            <StatusBadge label="Low Stock" variant="warning" />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </TabsContent>

            {/* ORDERS */}
            <TabsContent value="orders" className="mt-0 space-y-6">
              {loading ? (
                <LoadingSkeleton />
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <MetricCard label="Total Orders" value={fmt(d?.orders.total ?? 0)} up />
                    <MetricCard
                      label="Pending"
                      value={fmt(d?.orders.pending ?? 0)}
                      up={false}
                      colorClass="text-amber-600"
                      note="Awaiting action"
                    />
                    <MetricCard
                      label="Confirmed"
                      value={fmt(d?.orders.confirmed ?? 0)}
                      up
                      colorClass="text-sky-600"
                    />
                    <MetricCard
                      label="Processing"
                      value={fmt(d?.orders.processing ?? 0)}
                      up
                      colorClass="text-[#0F766E]"
                    />
                    <MetricCard
                      label="Delivered"
                      value={fmt(d?.orders.delivered ?? 0)}
                      up
                      colorClass="text-emerald-600"
                    />
                    <MetricCard
                      label="Cancelled"
                      value={fmt(d?.orders.cancelled ?? 0)}
                      up={false}
                      colorClass="text-rose-600"
                    />
                  </div>
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5">
                    <h3 className="mb-4 text-sm font-semibold text-slate-900">
                      Monthly Orders Trend
                    </h3>
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={d?.monthlyTrend ?? []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                        <Tooltip content={<CustomTooltip fmtCurrency={fmtCurrency} />} />
                        <Bar dataKey="orders" fill="#0F766E" radius={[6, 6, 0, 0]} name="Orders" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </>
              )}
            </TabsContent>

            {/* PAYMENTS */}
            <TabsContent value="payments" className="mt-0 space-y-6">
              {loading ? (
                <LoadingSkeleton />
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <MetricCard
                      label="Payment Revenue"
                      value={fmtCurrency(d?.payments.totalRevenue ?? 0)}
                      up
                    />
                    <MetricCard
                      label="Successful"
                      value={fmt(d?.payments.paid ?? 0)}
                      up
                      colorClass="text-emerald-600"
                    />
                    <MetricCard
                      label="Failed"
                      value={fmt(d?.payments.failed ?? 0)}
                      up={false}
                      colorClass="text-rose-600"
                    />
                    <MetricCard
                      label="Refunded"
                      value={fmt(d?.payments.refunded ?? 0)}
                      up={false}
                      colorClass="text-amber-600"
                    />
                  </div>
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5">
                    <h3 className="mb-4 text-sm font-semibold text-slate-900">Revenue Trend</h3>
                    <ResponsiveContainer width="100%" height={280}>
                      <AreaChart data={d?.monthlyTrend ?? []}>
                        <defs>
                          <linearGradient id="payGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10B981" stopOpacity={0.18} />
                            <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                        <Tooltip content={<CustomTooltip fmtCurrency={fmtCurrency} />} />
                        <Area
                          type="monotone"
                          dataKey="revenue"
                          stroke="#10B981"
                          strokeWidth={2}
                          fill="url(#payGrad)"
                          name="Revenue"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </>
              )}
            </TabsContent>

            {/* RETURNS */}
            <TabsContent value="returns" className="mt-0 space-y-6">
              {loading ? (
                <LoadingSkeleton />
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <MetricCard label="Total Returns" value={fmt(d?.returns.total ?? 0)} />
                    <MetricCard
                      label="Pending Review"
                      value={fmt(d?.returns.pending ?? 0)}
                      up={false}
                      colorClass="text-amber-600"
                      note="Needs action"
                    />
                    <MetricCard
                      label="Approved"
                      value={fmt(d?.returns.approved ?? 0)}
                      up
                      colorClass="text-emerald-600"
                    />
                    <MetricCard
                      label="Rejected"
                      value={fmt(d?.returns.rejected ?? 0)}
                      up={false}
                      colorClass="text-rose-600"
                    />
                  </div>
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5">
                    <h3 className="mb-4 text-sm font-semibold text-slate-900">
                      Returns vs Orders — Last 6 Months
                    </h3>
                    <ResponsiveContainer width="100%" height={280}>
                      <LineChart data={d?.monthlyTrend ?? []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                        <Tooltip content={<CustomTooltip fmtCurrency={fmtCurrency} />} />
                        <Legend />
                        <Line
                          type="monotone"
                          dataKey="orders"
                          stroke="#0F766E"
                          strokeWidth={2}
                          dot={false}
                          name="Orders"
                        />
                        <Line
                          type="monotone"
                          dataKey="returns"
                          stroke="#F43F5E"
                          strokeWidth={2}
                          dot={false}
                          name="Returns"
                          strokeDasharray="4 2"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </>
              )}
            </TabsContent>
          </Tabs>
        </StandardCard>
      </div>
    </AdminLayout>
  );
}
