'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { API_BASE } from '@/lib/api';
import { AdminLayout } from '@/components/layout/admin-layout';
import {
  ActionButton,
  PageHeader,
  SectionHeader,
  StandardCard,
  StatCard,
} from '@/components/ui/design-system';
import {
  BarChart3,
  CreditCard,
  DollarSign,
  RefreshCw,
  ShoppingCart,
  TrendingUp,
} from '@/components/icons/fa-icons';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

type Period = 'Daily' | 'Weekly' | 'Monthly' | 'Yearly';

interface PaymentAnalyticsData {
  summary?: {
    revenue: string;
    orders: string;
    avgOrder: string;
    refundRate: string;
  };
  chartData?: Array<{ label: string; revenue: number; orders: number; refunds: number }>;
  gatewayPie?: Array<{ name: string; value: number; color?: string }>;
}

const PIE_COLORS = ['#0F766E', '#14B8A6', '#0284C7', '#F59E0B'];

function authHeaders(): HeadersInit {
  const token =
    typeof window !== 'undefined'
      ? localStorage.getItem('auth_token') ||
        localStorage.getItem('token') ||
        localStorage.getItem('admin_token')
      : null;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export default function PaymentAnalyticsPage() {
  const [period, setPeriod] = useState<Period>('Monthly');
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState<PaymentAnalyticsData | null>(null);

  const fetchAnalytics = useCallback(async (p: Period) => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/reports/payments/analytics?period=${p}`, {
        headers: authHeaders(),
      });
      const json: unknown = await res.json();
      if (
        json &&
        typeof json === 'object' &&
        'success' in json &&
        (json as { success?: boolean }).success
      ) {
        setAnalytics((json as { data?: PaymentAnalyticsData }).data ?? null);
      }
    } catch (err) {
      console.error('Failed to load payment analytics:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadInitial() {
      try {
        const res = await fetch(`${API_BASE}/reports/payments/analytics?period=${period}`, {
          headers: authHeaders(),
        });
        const json: unknown = await res.json();
        if (
          !cancelled &&
          json &&
          typeof json === 'object' &&
          'success' in json &&
          (json as { success?: boolean }).success
        ) {
          setAnalytics((json as { data?: PaymentAnalyticsData }).data ?? null);
        }
      } catch (err) {
        console.error('Failed to load payment analytics:', err);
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
  }, [period]);

  const stats = analytics?.summary || {
    revenue: '₹0.00L',
    orders: '0',
    avgOrder: '₹0',
    refundRate: '0.0%',
  };
  const currentData = analytics?.chartData || [];
  const gatewayPie = analytics?.gatewayPie || [
    { name: 'Razorpay', value: 70, color: '#0F766E' },
    { name: 'UPI', value: 20, color: '#14B8A6' },
    { name: 'COD', value: 10, color: '#0284C7' },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6 pb-12">
        <PageHeader
          titlePart1="Payment"
          titlePart2="Analytics"
          badgeText="Finance Command Center"
          subtitle="Deep-dive into revenue trends, refund ratios, and payment method share."
          icon={<TrendingUp className="h-5 w-5" />}
          actions={
            <>
              <div className="flex items-center gap-1 rounded-xl bg-slate-100/90 p-1">
                {(['Daily', 'Weekly', 'Monthly', 'Yearly'] as Period[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPeriod(p)}
                    className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                      period === p
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
              <ActionButton
                variant="outline"
                onClick={() => void fetchAnalytics(period)}
                disabled={loading}
                icon={<RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />}
              >
                Refresh
              </ActionButton>
            </>
          }
        />

        {/* KPI Summary Strip */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            featured
            tone="teal"
            label="Revenue"
            value={stats.revenue}
            subtitle={`Period: ${period.toLowerCase()}`}
            icon={<DollarSign className="h-5 w-5" />}
            loading={loading}
          />
          <StatCard
            tone="sky"
            label="Orders"
            value={stats.orders}
            subtitle={`Period: ${period.toLowerCase()}`}
            icon={<ShoppingCart className="h-5 w-5" />}
            loading={loading}
          />
          <StatCard
            tone="emerald"
            label="Avg Order Value"
            value={stats.avgOrder}
            subtitle="Per paid order"
            icon={<BarChart3 className="h-5 w-5" />}
            loading={loading}
          />
          <StatCard
            tone="amber"
            label="Refund Rate"
            value={stats.refundRate}
            subtitle="Share of total volume"
            icon={<CreditCard className="h-5 w-5" />}
            loading={loading}
          />
        </div>

        {/* Revenue Trend Chart */}
        <StandardCard padding="lg" className="space-y-4">
          <SectionHeader
            title={`Revenue Trend — ${period}`}
            description="Captured online and COD revenue over the selected timeframe"
          />
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={currentData}>
              <defs>
                <linearGradient id="anGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0F766E" stopOpacity={0.18} />
                  <stop offset="95%" stopColor="#0F766E" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
              <YAxis
                tick={{ fontSize: 11, fill: '#64748B' }}
                tickFormatter={(v) => `₹${(Number(v) / 1000).toFixed(0)}k`}
              />
              <Tooltip
                formatter={(v) => `₹${Number(v).toLocaleString('en-IN')}`}
                contentStyle={{
                  background: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: 12,
                  fontSize: 12,
                }}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                name="Revenue"
                stroke="#0F766E"
                fill="url(#anGrad)"
                strokeWidth={2.5}
                dot={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </StandardCard>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <StandardCard padding="lg" className="space-y-4 lg:col-span-2">
            <SectionHeader title="Orders vs Refunds" />
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={currentData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  contentStyle={{
                    background: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="orders" name="Orders" fill="#0F766E" radius={[6, 6, 0, 0]} />
                <Bar dataKey="refunds" name="Refunds" fill="#F59E0B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </StandardCard>

          <StandardCard padding="lg" className="flex flex-col items-center justify-between space-y-4">
            <SectionHeader title="Payment Method Share" className="w-full" />
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie
                  data={gatewayPie}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={42}
                  outerRadius={70}
                  paddingAngle={3}
                >
                  {gatewayPie.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.color || PIE_COLORS[index % PIE_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v) => `${v}%`}
                  contentStyle={{
                    background: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap justify-center gap-3 text-xs">
              {gatewayPie.map((g, i) => (
                <div key={g.name} className="flex items-center gap-1.5 font-medium text-slate-700">
                  <div
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: g.color || PIE_COLORS[i % PIE_COLORS.length] }}
                  />
                  <span>
                    {g.name} ({g.value}%)
                  </span>
                </div>
              ))}
            </div>
          </StandardCard>
        </div>
      </div>
    </AdminLayout>
  );
}
