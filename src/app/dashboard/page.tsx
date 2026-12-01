'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useCurrency } from '@/context/currency-context';
import { AdminLayout } from '@/components/layout/admin-layout';
import { PageHeader, StatusBadge } from '@/components/ui/design-system';
import { cn } from '@/lib/utils';
import { DataTable, type ColumnDef } from '@/components/ui/data-table';
import { motion } from 'framer-motion';
import api, { API_BASE, getImageUrl } from '@/lib/api';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CheckCircle,
  ChevronRight,
  Clock,
  CreditCard,
  Package,
  RefreshCw,
  ShoppingBag,
  Users,
  Wallet,
  XCircle,
} from '@/components/icons/fa-icons';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Sector,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const BRAND = '#0F766E';
const CATEGORY_COLORS = ['#0F766E', '#14B8A6', '#2DD4BF', '#0284C7', '#94A3B8'];
const ORDER_PIE_COLORS = ['#0F766E', '#0284C7', '#F59E0B', '#F43F5E'];

const compact = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

function authHeaders(): HeadersInit {
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

interface DashStats {
  totalRevenue?: number;
  revenueGrowth?: number;
  totalOrders?: number;
  ordersGrowth?: number;
  totalCustomers?: number;
  customersGrowth?: number;
  totalProducts?: number;
  productsGrowth?: number;
  pendingOrders?: number;
  deliveredOrders?: number;
  cancelledOrders?: number;
  lowStockCount?: number;
  monthlySales?: Array<{ month: string; revenue: number; orders: number }>;
  categoryBreakdown?: Array<{ name?: string; category?: string; value?: number; count?: number; sales?: number }>;
  topProducts?: Array<{
    id?: string | number;
    name?: string;
    productName?: string;
    sales?: number;
    totalSales?: number;
    revenue?: number;
    image?: string;
    thumbnailUrl?: string;
    thumbnail?: string;
    images?: Array<{ url?: string }>;
  }>;
  recentOrders?: Array<{
    id?: string;
    orderNumber?: string;
    customerName?: string;
    user?: { firstName?: string; lastName?: string };
    status?: string;
    totalAmount?: number;
    total?: number;
    createdAt?: string;
  }>;
}

interface FullAnalytics {
  payments?: { paid?: number; failed?: number; refunded?: number; totalRevenue?: number };
  returns?: { total?: number; pending?: number; approved?: number; rejected?: number };
  inventory?: { total?: number; lowStock?: number; outOfStock?: number };
  users?: { total?: number; active?: number; new?: number; inactive?: number };
}

interface PaymentDashStats {
  captured?: number;
  failed?: number;
  refunded?: number;
  total?: number;
}

function AnimatedNumber({
  value,
  format = (n) => n.toLocaleString(),
}: {
  value?: number | null;
  format?: (n: number) => string;
}) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (value == null || Number.isNaN(Number(value))) return;
    const target = Number(value);
    const start = performance.now();
    let frameId = 0;
    const tick = (now: number) => {
      const p = Math.min((now - start) / 650, 1);
      setDisplay(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) frameId = requestAnimationFrame(tick);
    };
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value]);

  if (value == null) return <span>—</span>;
  return <span>{format(display)}</span>;
}

function GrowthChip({ value, invert = false }: { value?: number | null; invert?: boolean }) {
  if (value == null || Number.isNaN(Number(value))) {
    return <span className="text-[11px] text-slate-400">Live</span>;
  }
  const up = value >= 0;
  const good = invert ? !up : up;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums',
        good ? 'bg-teal-50 text-[#0F766E]' : 'bg-rose-50 text-rose-600'
      )}
    >
      {up ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
      {up ? '+' : ''}
      {value}%
    </span>
  );
}

function Panel({
  title,
  subtitle,
  href,
  action,
  className,
  children,
  delay = 0,
}: {
  title: string;
  subtitle?: string;
  href?: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
  delay?: number;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.3, ease: 'easeOut' }}
      className={cn(
        'flex min-w-0 flex-col rounded-2xl border border-slate-200/80 bg-white shadow-xs transition-all hover:shadow-sm',
        className
      )}
    >
      <header className="flex items-start justify-between gap-3 px-5 pt-5 pb-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900 sm:text-[15px]">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {action}
          {href && (
            <Link
              href={href}
              className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold text-[#0F766E] hover:text-[#115E59]"
            >
              View
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </header>
      <div className="flex-1 px-5 pb-5">{children}</div>
    </motion.section>
  );
}

function Shimmer({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-xl bg-slate-100', className)} />;
}

export default function DashboardPage() {
  const [dashData, setDashData] = useState<DashStats | null>(null);
  const [reportData, setReportData] = useState<DashStats | null>(null);
  const [fullAnalytics, setFullAnalytics] = useState<FullAnalytics | null>(null);
  const [paymentStats, setPaymentStats] = useState<PaymentDashStats | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [metric, setMetric] = useState<'revenue' | 'orders'>('revenue');
  const [chartType, setChartType] = useState<'area' | 'bar' | 'line'>('area');
  const [activeSlice, setActiveSlice] = useState<number | undefined>(undefined);

  const { fmt: formatCurrency, currencySymbol, currencyCode } = useCurrency();

  const loadDashboard = useCallback(async () => {
    setError(null);
    const [dash, report, full, pay] = await Promise.allSettled([
      api.dashboard.getStats(),
      api.reports.getDashboard(),
      fetch(`${API_BASE}/api/admin/analytics/full?date_range=30days`, {
        headers: authHeaders(),
      }).then((r) => r.json()),
      fetch(`${API_BASE}/api/v1/admin/payments/dashboard`, {
        headers: authHeaders(),
      }).then((r) => r.json()),
    ]);

    const errorMsgs: string[] = [];
    if (dash.status === 'fulfilled') {
      const v = dash.value as { data?: DashStats } & DashStats;
      setDashData(v?.data ?? v ?? {});
    } else {
      errorMsgs.push('Stats unavailable');
    }

    if (report.status === 'fulfilled') {
      const v = report.value as { data?: DashStats } & DashStats;
      setReportData(v?.data ?? v ?? {});
    }

    if (full.status === 'fulfilled') {
      const v = full.value as { data?: FullAnalytics } & FullAnalytics;
      setFullAnalytics(v?.data ?? v ?? null);
    }

    if (pay.status === 'fulfilled') {
      const v = pay.value as { data?: PaymentDashStats } & PaymentDashStats;
      setPaymentStats(v?.data ?? v ?? null);
    }

    if (errorMsgs.length > 0) setError(errorMsgs.join(' | '));
    setLastUpdated(new Date());
    setLoading(false);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      const [dash, report, full, pay] = await Promise.allSettled([
        api.dashboard.getStats(),
        api.reports.getDashboard(),
        fetch(`${API_BASE}/api/admin/analytics/full?date_range=30days`, {
          headers: authHeaders(),
        }).then((r) => r.json()),
        fetch(`${API_BASE}/api/v1/admin/payments/dashboard`, {
          headers: authHeaders(),
        }).then((r) => r.json()),
      ]);

      if (cancelled) return;

      if (dash.status === 'fulfilled') {
        const v = dash.value as { data?: DashStats } & DashStats;
        setDashData(v?.data ?? v ?? {});
      } else {
        setError('Stats unavailable');
      }

      if (report.status === 'fulfilled') {
        const v = report.value as { data?: DashStats } & DashStats;
        setReportData(v?.data ?? v ?? {});
      }

      if (full.status === 'fulfilled') {
        const v = full.value as { data?: FullAnalytics } & FullAnalytics;
        setFullAnalytics(v?.data ?? v ?? null);
      }

      if (pay.status === 'fulfilled') {
        const v = pay.value as { data?: PaymentDashStats } & PaymentDashStats;
        setPaymentStats(v?.data ?? v ?? null);
      }

      setLastUpdated(new Date());
      setLoading(false);
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleManualRefresh = () => {
    setLoading(true);
    void loadDashboard();
  };

  // ── Derived Metrics ────────────────────────────────────────────────────────
  const moneyLocale = currencyCode === 'INR' ? 'en-IN' : undefined;
  const formatMoneyWhole = (n: number) => `${currencySymbol}${n.toLocaleString(moneyLocale)}`;

  const rawSales = dashData?.monthlySales ?? reportData?.monthlySales ?? [];
  const salesData =
    rawSales.length > 0
      ? rawSales
      : ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((month) => ({
          month,
          revenue: 0,
          orders: 0,
        }));
  const hasSales = rawSales.some((d) => (d.revenue || 0) > 0 || (d.orders || 0) > 0);

  const pending = Number(dashData?.pendingOrders || 0);
  const delivered = Number(dashData?.deliveredOrders || 0);
  const cancelled = Number(dashData?.cancelledOrders || 0);
  const lowStock = Number(dashData?.lowStockCount || fullAnalytics?.inventory?.lowStock || 0);
  const totalOrders = Number(dashData?.totalOrders || 0);
  const otherOrders = Math.max(totalOrders - pending - delivered - cancelled, 0);
  const pipelineTotal = pending + delivered + cancelled + otherOrders;

  const orderPieData = [
    { name: 'Delivered', value: delivered, color: ORDER_PIE_COLORS[0] },
    { name: 'In Progress', value: otherOrders, color: ORDER_PIE_COLORS[1] },
    { name: 'Pending', value: pending, color: ORDER_PIE_COLORS[2] },
    { name: 'Cancelled', value: cancelled, color: ORDER_PIE_COLORS[3] },
  ];

  // Category Breakdown
  const categoryData = (dashData?.categoryBreakdown ?? reportData?.categoryBreakdown ?? [])
    .map((c) => ({
      name: c.name || c.category || 'Uncategorised',
      value: Number(c.value || c.count || c.sales || 0),
    }))
    .sort((a, b) => b.value - a.value);
  const categoryTotal = categoryData.reduce((s, c) => s + c.value, 0);
  const categorySlices = (
    categoryData.length > 5
      ? [
          ...categoryData.slice(0, 4),
          {
            name: 'Other',
            value: categoryData.slice(4).reduce((s, c) => s + c.value, 0),
          },
        ]
      : categoryData
  ).map((c, i) => ({ ...c, color: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }));
  const hovered = activeSlice != null ? categorySlices[activeSlice] : undefined;

  // Payments Bar Data
  const capturedAmt = Number(paymentStats?.captured ?? fullAnalytics?.payments?.totalRevenue ?? dashData?.totalRevenue ?? 0);
  const failedAmt = Number(paymentStats?.failed ?? 0);
  const refundedAmt = Number(paymentStats?.refunded ?? 0);
  const paymentBarData = [
    { name: 'Captured', amount: capturedAmt, fill: '#0F766E' },
    { name: 'Refunded', amount: refundedAmt, fill: '#F59E0B' },
    { name: 'Failed', amount: failedAmt, fill: '#F43F5E' },
  ];

  // Inventory Pie Data
  const totalSkus = Number(fullAnalytics?.inventory?.total ?? dashData?.totalProducts ?? 0);
  const outOfStock = Number(fullAnalytics?.inventory?.outOfStock ?? 0);
  const healthySkus = Math.max(totalSkus - lowStock - outOfStock, 0);
  const inventoryPieData = [
    { name: 'In Stock', value: healthySkus, color: '#0F766E' },
    { name: 'Low Stock', value: lowStock, color: '#F59E0B' },
    { name: 'Out of Stock', value: outOfStock, color: '#F43F5E' },
  ];

  // Customers & Returns Bar Data
  const customerBarData = [
    { name: 'Active', count: Number(fullAnalytics?.users?.active ?? dashData?.totalCustomers ?? 0), fill: '#0F766E' },
    { name: 'New', count: Number(fullAnalytics?.users?.new ?? 0), fill: '#14B8A6' },
    { name: 'Inactive', count: Number(fullAnalytics?.users?.inactive ?? 0), fill: '#94A3B8' },
  ];

  const topProducts = (dashData?.topProducts ?? reportData?.topProducts ?? []).slice(0, 5);
  const topProductsChartData = topProducts.map((p) => ({
    name: (p.name || p.productName || 'Product').slice(0, 14),
    sales: Number(p.sales ?? p.totalSales ?? 0),
  }));

  const recentOrders = (dashData?.recentOrders ?? []).slice(0, 6);

  const secondaryKpis = [
    {
      title: 'Orders',
      value: dashData?.totalOrders,
      growth: dashData?.ordersGrowth,
      icon: ShoppingBag,
      href: '/orders',
    },
    {
      title: 'Customers',
      value: dashData?.totalCustomers,
      growth: dashData?.customersGrowth,
      icon: Users,
      href: '/customers',
    },
    {
      title: 'Products',
      value: dashData?.totalProducts,
      growth: dashData?.productsGrowth,
      icon: Package,
      href: '/products',
    },
    {
      title: 'Payments Settled',
      value: paymentStats?.total ?? fullAnalytics?.payments?.paid ?? 0,
      growth: null,
      icon: CreditCard,
      href: '/payments',
    },
  ];

  const attention = [
    {
      label: 'Orders waiting to be processed',
      value: pending,
      href: '/orders',
      icon: Clock,
      tone: 'amber' as const,
    },
    {
      label: 'Products low on stock',
      value: lowStock,
      href: '/inventory',
      icon: AlertTriangle,
      tone: 'amber' as const,
    },
    {
      label: 'Pending return requests',
      value: Number(fullAnalytics?.returns?.pending ?? 0),
      href: '/returns',
      icon: RefreshCw,
      tone: 'amber' as const,
    },
    {
      label: 'Cancelled orders',
      value: cancelled,
      href: '/orders',
      icon: XCircle,
      tone: 'rose' as const,
    },
  ];

  const statusVariant = (status?: string) => {
    switch (status?.toLowerCase()) {
      case 'delivered':
      case 'completed':
        return 'success' as const;
      case 'processing':
      case 'confirmed':
      case 'shipped':
        return 'info' as const;
      case 'pending':
        return 'warning' as const;
      case 'cancelled':
      case 'returned':
        return 'danger' as const;
      default:
        return 'neutral' as const;
    }
  };

  const timeAgo = (d?: string) => {
    if (!d || !lastUpdated) return '';
    const mins = Math.max(0, Math.floor((lastUpdated.getTime() - new Date(d).getTime()) / 60000));
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  type RecentOrder = (typeof recentOrders)[number];
  const orderCustomer = (o: RecentOrder) =>
    o.customerName || `${o.user?.firstName || ''} ${o.user?.lastName || ''}`.trim() || 'Customer';

  const recentOrderColumns: ColumnDef<RecentOrder>[] = [
    {
      id: 'order',
      header: 'Order',
      accessorFn: (o) => o.createdAt || '',
      cell: ({ row }) => (
        <div>
          <p className="font-mono text-xs font-bold text-slate-900 tabular-nums">
            #{row.original.orderNumber || row.original.id?.slice(0, 8)}
          </p>
          <p className="text-[11px] text-slate-400">{timeAgo(row.original.createdAt)}</p>
        </div>
      ),
    },
    {
      id: 'customer',
      header: 'Customer',
      accessorFn: orderCustomer,
      cell: ({ getValue }) => {
        const name = String(getValue());
        return (
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-50 text-[11px] font-bold text-[#0F766E]">
              {name.charAt(0).toUpperCase()}
            </span>
            <span className="max-w-[160px] truncate text-xs font-medium text-slate-700">{name}</span>
          </div>
        );
      },
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => (
        <StatusBadge
          label={(row.original.status || 'unknown').toLowerCase()}
          variant={statusVariant(row.original.status)}
          dot
        />
      ),
    },
    {
      id: 'amount',
      header: 'Amount',
      accessorFn: (o) => Number(o.totalAmount || o.total || 0),
      meta: { align: 'right' },
      cell: ({ getValue }) => (
        <span className="text-xs font-bold text-slate-900 tabular-nums">{formatCurrency(Number(getValue()))}</span>
      ),
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6 pb-12">
        <PageHeader
          showClock={true}
          badgeText="Live Platform Command Center"
          titlePart1="Dashboard"
          titlePart2="Overview"
          subtitle="Real-time visual command center across sales, orders, payments, inventory, and customers."
          icon={<BarChart3 className="h-5 w-5" />}
          actions={
            <div className="flex items-center gap-3">
              {lastUpdated && (
                <span className="hidden items-center gap-1.5 text-[11px] text-slate-500 sm:inline-flex">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#14B8A6] opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-[#0F766E]" />
                  </span>
                  Updated {lastUpdated.toLocaleTimeString()}
                </span>
              )}
              <button
                type="button"
                onClick={handleManualRefresh}
                disabled={loading}
                className="flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 shadow-xs transition-all hover:border-[#0F766E]/40 hover:bg-teal-50/70 hover:text-[#0F766E] disabled:opacity-50"
              >
                <RefreshCw className={cn('h-3.5 w-3.5 text-[#0F766E]', loading && 'animate-spin')} />
                {loading ? 'Refreshing…' : 'Refresh'}
              </button>
            </div>
          }
        />

        {error && (
          <div className="flex items-center gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <XCircle className="h-4 w-4 shrink-0" />
            <span>{error} — showing available live data.</span>
          </div>
        )}

        {/* ── Row 1: Revenue Hero Graph (Area/Bar/Line) + 4 Module KPI Cards ── */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="relative min-w-0 overflow-hidden rounded-2xl border border-[#0F766E]/20 bg-white shadow-xs lg:col-span-8"
          >
            <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#0F766E] via-[#14B8A6] to-[#5EEAD4]" />
            <div className="flex flex-col gap-4 px-5 pt-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <span className="rounded-lg bg-[#0F766E] p-1.5 text-white">
                    <Wallet className="h-3.5 w-3.5" />
                  </span>
                  Total Revenue
                </div>
                {loading ? (
                  <Shimmer className="mt-3 h-9 w-48" />
                ) : (
                  <p className="mt-2 truncate text-3xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-[34px]">
                    <AnimatedNumber value={dashData?.totalRevenue} format={formatMoneyWhole} />
                  </p>
                )}
                <div className="mt-1.5 flex items-center gap-2">
                  {!loading && <GrowthChip value={dashData?.revenueGrowth} />}
                  <span className="text-[11px] text-slate-400">vs last month</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Metric Toggle */}
                <div className="inline-flex rounded-lg border border-slate-200/70 bg-slate-100 p-0.5 text-xs">
                  {(['revenue', 'orders'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMetric(m)}
                      className={cn(
                        'cursor-pointer rounded-md px-3 py-1 font-medium capitalize transition-all',
                        metric === m
                          ? 'bg-white text-[#0F766E] shadow-xs'
                          : 'text-slate-500 hover:text-slate-800'
                      )}
                    >
                      {m}
                    </button>
                  ))}
                </div>

                {/* Graph Type Toggle */}
                <div className="inline-flex rounded-lg border border-slate-200/70 bg-slate-100 p-0.5 text-xs">
                  {(['area', 'bar', 'line'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setChartType(t)}
                      className={cn(
                        'cursor-pointer rounded-md px-2.5 py-1 font-medium capitalize transition-all',
                        chartType === t
                          ? 'bg-white text-[#0F766E] shadow-xs'
                          : 'text-slate-500 hover:text-slate-800'
                      )}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="relative mt-3 h-[265px] w-full min-w-0 px-2 pb-3">
              {loading ? (
                <Shimmer className="mx-3 h-full" />
              ) : (
                <>
                  <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    {chartType === 'bar' ? (
                      <BarChart data={salesData} margin={{ left: 0, right: 12, top: 12, bottom: 0 }}>
                        <CartesianGrid stroke="#EEF2F6" vertical={false} />
                        <XAxis dataKey="month" tick={{ fill: '#64748B', fontSize: 12 }} tickLine={false} axisLine={false} />
                        <YAxis width={48} tick={{ fill: '#94A3B8', fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(v) => compact.format(v)} />
                        <Tooltip
                          formatter={(v) => [
                            metric === 'revenue' ? formatCurrency(Number(v)) : Number(v).toLocaleString(),
                            metric === 'revenue' ? 'Revenue' : 'Orders',
                          ]}
                          contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '0.75rem', fontSize: '12px' }}
                        />
                        <Bar dataKey={metric} fill={BRAND} radius={[6, 6, 0, 0]} />
                      </BarChart>
                    ) : chartType === 'line' ? (
                      <LineChart data={salesData} margin={{ left: 0, right: 12, top: 12, bottom: 0 }}>
                        <CartesianGrid stroke="#EEF2F6" vertical={false} />
                        <XAxis dataKey="month" tick={{ fill: '#64748B', fontSize: 12 }} tickLine={false} axisLine={false} />
                        <YAxis width={48} tick={{ fill: '#94A3B8', fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(v) => compact.format(v)} />
                        <Tooltip
                          formatter={(v) => [
                            metric === 'revenue' ? formatCurrency(Number(v)) : Number(v).toLocaleString(),
                            metric === 'revenue' ? 'Revenue' : 'Orders',
                          ]}
                          contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '0.75rem', fontSize: '12px' }}
                        />
                        <Line type="monotone" dataKey={metric} stroke={BRAND} strokeWidth={2.5} dot={{ r: 3, fill: BRAND }} />
                      </LineChart>
                    ) : (
                      <AreaChart data={salesData} margin={{ left: 0, right: 12, top: 12, bottom: 0 }}>
                        <defs>
                          <linearGradient id="dashFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={BRAND} stopOpacity={0.22} />
                            <stop offset="100%" stopColor={BRAND} stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid stroke="#EEF2F6" vertical={false} />
                        <XAxis dataKey="month" tick={{ fill: '#64748B', fontSize: 12 }} tickLine={false} axisLine={false} />
                        <YAxis width={48} tick={{ fill: '#94A3B8', fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(v) => compact.format(v)} />
                        <Tooltip
                          cursor={{ stroke: '#CBD5E1', strokeDasharray: '3 3' }}
                          formatter={(v) => [
                            metric === 'revenue' ? formatCurrency(Number(v)) : Number(v).toLocaleString(),
                            metric === 'revenue' ? 'Revenue' : 'Orders',
                          ]}
                          contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '0.75rem', fontSize: '12px' }}
                        />
                        <Area
                          type="monotone"
                          dataKey={metric}
                          stroke={BRAND}
                          strokeWidth={2.5}
                          fill="url(#dashFill)"
                          dot={false}
                          activeDot={{ r: 5, fill: BRAND, stroke: '#fff', strokeWidth: 2 }}
                        />
                      </AreaChart>
                    )}
                  </ResponsiveContainer>
                  {!hasSales && (
                    <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-slate-400">
                      No sales recorded yet
                    </p>
                  )}
                </>
              )}
            </div>
          </motion.section>

          {/* 4 Quick Module KPIs */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1">
            {secondaryKpis.map((k, i) => (
              <motion.div
                key={k.title}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 + i * 0.05, duration: 0.3 }}
              >
                <Link
                  href={k.href}
                  className="group flex h-full items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs transition-all hover:border-[#0F766E]/35 hover:shadow-sm"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-teal-200/70 bg-teal-50 text-[#0F766E]">
                    <k.icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-slate-500">{k.title}</p>
                    {loading ? (
                      <Shimmer className="mt-1.5 h-6 w-20" />
                    ) : (
                      <p className="text-xl font-bold tracking-tight text-slate-900 tabular-nums">
                        <AnimatedNumber value={k.value} />
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    {!loading && <GrowthChip value={k.growth} />}
                    <ChevronRight className="h-3.5 w-3.5 text-slate-300 transition-colors group-hover:text-[#0F766E]" />
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>

        {/* ── Row 2: 3 Pie / Bar Visual Charts (Orders, Categories, Payments) ── */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {/* 1. Order Status Pie Chart */}
          <Panel
            title="Order Status Breakdown"
            subtitle={loading ? undefined : `${pipelineTotal.toLocaleString()} total orders`}
            href="/orders"
            delay={0.1}
          >
            {loading ? (
              <Shimmer className="h-[220px] w-full" />
            ) : (
              <div className="space-y-4">
                <div className="relative mx-auto h-[190px] w-full max-w-[240px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={
                          pipelineTotal > 0
                            ? orderPieData.filter((d) => d.value > 0)
                            : [{ name: 'No orders', value: 1, color: '#E2E8F0' }]
                        }
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={78}
                        paddingAngle={pipelineTotal > 0 ? 3 : 0}
                        cornerRadius={5}
                        stroke="none"
                      >
                        {(pipelineTotal > 0
                          ? orderPieData.filter((d) => d.value > 0)
                          : [{ color: '#E2E8F0' }]
                        ).map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#FFFFFF',
                          border: '1px solid #E2E8F0',
                          borderRadius: '0.75rem',
                          fontSize: '12px',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xl font-bold text-slate-900 tabular-nums">
                      {pipelineTotal.toLocaleString()}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500">Orders</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-xs">
                  {orderPieData.map((s) => (
                    <div key={s.name} className="flex items-center justify-between rounded-lg bg-slate-50/70 px-2.5 py-1.5">
                      <span className="flex items-center gap-1.5 text-slate-600">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                        {s.name}
                      </span>
                      <span className="font-semibold text-slate-900 tabular-nums">{s.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Panel>

          {/* 2. Sales by Category Donut Chart */}
          <Panel
            title="Sales by Category"
            subtitle={
              loading || categoryTotal === 0
                ? 'Share of units sold'
                : `${categoryTotal.toLocaleString()} units sold`
            }
            href="/categories"
            delay={0.15}
          >
            {loading ? (
              <Shimmer className="h-[220px] w-full" />
            ) : categoryData.length === 0 ? (
              <p className="py-16 text-center text-sm text-slate-400">No category data yet</p>
            ) : (
              <div className="space-y-4">
                <div className="relative mx-auto h-[190px] w-full max-w-[240px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={
                          categoryTotal > 0
                            ? categorySlices
                            : [{ name: 'No sales', value: 1, color: '#E2E8F0' }]
                        }
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={78}
                        paddingAngle={categorySlices.length > 1 && categoryTotal > 0 ? 3 : 0}
                        cornerRadius={5}
                        stroke="none"
                        activeIndex={categoryTotal > 0 ? activeSlice : undefined}
                        activeShape={(props: unknown) => {
                          const p = props as { outerRadius: number } & Record<string, unknown>;
                          return <Sector {...p} outerRadius={p.outerRadius + 6} />;
                        }}
                        onMouseEnter={(_, i) => setActiveSlice(i)}
                        onMouseLeave={() => setActiveSlice(undefined)}
                      >
                        {(categoryTotal > 0 ? categorySlices : [{ color: '#E2E8F0' }]).map(
                          (s, i) => (
                            <Cell
                              key={i}
                              fill={s.color}
                              className="cursor-pointer outline-none"
                              opacity={activeSlice == null || activeSlice === i ? 1 : 0.35}
                            />
                          )
                        )}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-xl font-bold text-slate-900 tabular-nums">
                      {hovered
                        ? `${categoryTotal > 0 ? Math.round((hovered.value / categoryTotal) * 100) : 0}%`
                        : categoryTotal.toLocaleString()}
                    </span>
                    <span className="max-w-[90px] truncate text-[11px] font-medium text-slate-500">
                      {hovered ? hovered.name : 'Units sold'}
                    </span>
                  </div>
                </div>
                <div className="space-y-2 border-t border-slate-100 pt-3">
                  {categorySlices.slice(0, 4).map((c) => {
                    const pct = categoryTotal > 0 ? Math.round((c.value / categoryTotal) * 100) : 0;
                    return (
                      <div key={c.name} className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1.5 truncate text-slate-600">
                          <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: c.color }} />
                          <span className="truncate">{c.name}</span>
                        </span>
                        <span className="font-semibold text-slate-900 tabular-nums">{pct}%</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </Panel>

          {/* 3. Payments & Refunds Bar Chart */}
          <Panel
            title="Payments & Settlements"
            subtitle="Captured vs Refunded vs Failed"
            href="/payments"
            delay={0.2}
          >
            {loading ? (
              <Shimmer className="h-[220px] w-full" />
            ) : (
              <div className="space-y-4">
                <div className="h-[190px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={paymentBarData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                      <CartesianGrid stroke="#EEF2F6" vertical={false} />
                      <XAxis dataKey="name" tick={{ fill: '#64748B', fontSize: 11 }} tickLine={false} axisLine={false} />
                      <YAxis tick={{ fill: '#94A3B8', fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={(v) => compact.format(v)} />
                      <Tooltip
                        formatter={(v) => formatCurrency(Number(v))}
                        contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '0.75rem', fontSize: '12px' }}
                      />
                      <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
                        {paymentBarData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center text-xs">
                  {paymentBarData.map((p) => (
                    <div key={p.name} className="rounded-lg bg-slate-50/70 p-2">
                      <p className="text-[11px] text-slate-500">{p.name}</p>
                      <p className="mt-0.5 truncate font-bold text-slate-900 tabular-nums">
                        {formatMoneyWhole(p.amount)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Panel>
        </div>

        {/* ── Row 3: Inventory Health Pie + Customer Segments Bar + Top Products Bar ── */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {/* Inventory & Warehouse Health Pie */}
          <Panel
            title="Inventory & Stock Health"
            subtitle="SKU availability across warehouses"
            href="/inventory"
            delay={0.22}
          >
            {loading ? (
              <Shimmer className="h-[200px] w-full" />
            ) : (
              <div className="space-y-4">
                <div className="relative mx-auto h-[170px] w-full max-w-[220px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={
                          totalSkus > 0
                            ? inventoryPieData.filter((d) => d.value > 0)
                            : [{ name: 'No SKUs', value: 1, color: '#E2E8F0' }]
                        }
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={45}
                        outerRadius={70}
                        paddingAngle={3}
                        stroke="none"
                      >
                        {(totalSkus > 0
                          ? inventoryPieData.filter((d) => d.value > 0)
                          : [{ color: '#E2E8F0' }]
                        ).map((entry, i) => (
                          <Cell key={i} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '0.75rem', fontSize: '12px' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-lg font-bold text-slate-900 tabular-nums">{totalSkus}</span>
                    <span className="text-[11px] text-slate-500">SKUs</span>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center text-xs">
                  {inventoryPieData.map((item) => (
                    <div key={item.name} className="rounded-lg bg-slate-50/70 p-2">
                      <p className="truncate text-[11px] text-slate-500">{item.name}</p>
                      <p className="mt-0.5 font-bold text-slate-900 tabular-nums">{item.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Panel>

          {/* Customer Segments Bar */}
          <Panel
            title="Customer Segments"
            subtitle="Active vs new vs inactive shoppers"
            href="/customers"
            delay={0.25}
          >
            {loading ? (
              <Shimmer className="h-[200px] w-full" />
            ) : (
              <div className="space-y-4">
                <div className="h-[170px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={customerBarData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                      <CartesianGrid stroke="#EEF2F6" vertical={false} />
                      <XAxis dataKey="name" tick={{ fill: '#64748B', fontSize: 11 }} tickLine={false} axisLine={false} />
                      <YAxis tick={{ fill: '#94A3B8', fontSize: 10 }} tickLine={false} axisLine={false} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '0.75rem', fontSize: '12px' }}
                      />
                      <Bar dataKey="count" name="Customers" radius={[6, 6, 0, 0]}>
                        {customerBarData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center text-xs">
                  {customerBarData.map((c) => (
                    <div key={c.name} className="rounded-lg bg-slate-50/70 p-2">
                      <p className="text-[11px] text-slate-500">{c.name}</p>
                      <p className="mt-0.5 font-bold text-slate-900 tabular-nums">{c.count}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Panel>

          {/* Top Products Bar Graph */}
          <Panel
            title="Top Products Velocity"
            subtitle="Best sellers by units sold"
            href="/products"
            delay={0.28}
          >
            {loading ? (
              <Shimmer className="h-[200px] w-full" />
            ) : topProductsChartData.length === 0 ? (
              <p className="py-16 text-center text-sm text-slate-400">No product sales yet</p>
            ) : (
              <div className="h-[225px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topProductsChartData} layout="vertical" margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                    <CartesianGrid stroke="#EEF2F6" horizontal={false} />
                    <XAxis type="number" tick={{ fill: '#94A3B8', fontSize: 10 }} tickLine={false} axisLine={false} />
                    <YAxis type="category" dataKey="name" width={88} tick={{ fill: '#334155', fontSize: 11 }} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '0.75rem', fontSize: '12px' }}
                    />
                    <Bar dataKey="sales" name="Units Sold" fill="#0F766E" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Panel>
        </div>

        {/* ── Row 4: Needs Attention + Top Products List + Recent Orders ────── */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <Panel
            title="Needs Attention & Top Sellers"
            subtitle="Action items & leading catalog items"
            className="lg:col-span-5"
            delay={0.3}
          >
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Shimmer key={i} className="h-11" />
                ))}
              </div>
            ) : (
              <div className="space-y-5">
                <ul className="space-y-1">
                  {attention.map((a) => {
                    const active = a.value > 0;
                    return (
                      <li key={a.label}>
                        <Link
                          href={a.href}
                          className="group -mx-2 flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-slate-50"
                        >
                          <span
                            className={cn(
                              'rounded-lg p-1.5',
                              !active && 'bg-slate-100 text-slate-400',
                              active && a.tone === 'amber' && 'bg-amber-50 text-amber-600',
                              active && a.tone === 'rose' && 'bg-rose-50 text-rose-600'
                            )}
                          >
                            <a.icon className="h-3.5 w-3.5" />
                          </span>
                          <span className={cn('flex-1 text-xs sm:text-sm', active ? 'text-slate-700' : 'text-slate-400')}>
                            {a.label}
                          </span>
                          <span className={cn('text-sm font-semibold tabular-nums', active ? 'text-slate-900' : 'text-slate-400')}>
                            {a.value.toLocaleString()}
                          </span>
                          <ChevronRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-[#0F766E]" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>

                {topProducts.length > 0 && (
                  <div className="border-t border-slate-100 pt-4">
                    <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Top Selling Products
                    </p>
                    <ol className="divide-y divide-slate-100">
                      {topProducts.slice(0, 3).map((p, i) => {
                        const img = getImageUrl(p.image || p.thumbnailUrl || p.thumbnail || p.images?.[0]?.url);
                        return (
                          <li key={p.id ?? i} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200/70 bg-slate-50 text-slate-400">
                              {img ? (
                                <img
                                  src={img}
                                  alt={p.name || 'Product'}
                                  className="h-full w-full object-cover"
                                  onError={(e) => {
                                    e.currentTarget.style.display = 'none';
                                  }}
                                />
                              ) : (
                                <Package className="h-4 w-4" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-semibold text-slate-900">
                                {p.name || p.productName}
                              </p>
                              <p className="text-[11px] text-slate-500 tabular-nums">
                                {(p.sales ?? p.totalSales ?? 0).toLocaleString()} sold
                              </p>
                            </div>
                            <p className="shrink-0 text-xs font-bold text-[#0F766E] tabular-nums">
                              {p.revenue != null ? formatCurrency(p.revenue) : '—'}
                            </p>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                )}
              </div>
            )}
          </Panel>

          <Panel
            title="Recent Orders"
            subtitle="Latest placed orders across your store"
            href="/orders"
            className="lg:col-span-7"
            delay={0.35}
          >
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Shimmer key={i} className="h-10" />
                ))}
              </div>
            ) : recentOrders.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <CheckCircle className="h-8 w-8 text-slate-300" />
                <p className="mt-2 text-sm text-slate-400">No orders yet</p>
              </div>
            ) : (
              <div className="admin-table-scroll -mx-5 overflow-x-auto">
                <DataTable columns={recentOrderColumns} data={recentOrders} pageSize={false} className="min-w-[480px]" />
              </div>
            )}
          </Panel>
        </div>
      </div>
    </AdminLayout>
  );
}
