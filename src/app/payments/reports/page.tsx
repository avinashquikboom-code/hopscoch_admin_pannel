'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { API_BASE } from '@/lib/api';
import { DataTable, type ColumnDef } from '@/components/ui/data-table';
import { AdminLayout } from '@/components/layout/admin-layout';
import {
  ActionButton,
  PageHeader,
  SectionHeader,
  StandardCard,
  StatCard,
  StatusBadge,
} from '@/components/ui/design-system';
import {
  BarChart3,
  CreditCard,
  DollarSign,
  FileText,
  RefreshCw,
  XCircle,
} from '@/components/icons/fa-icons';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

interface GatewayPerformance {
  name: string;
  success: number;
  failed: number;
  refunded: number;
}

interface RecentPayment {
  id: string | number;
  orderNumber: string;
  customerName: string;
  amount: number;
  status: string;
}

const gatewayColumns: ColumnDef<GatewayPerformance>[] = [
  {
    accessorKey: 'name',
    header: 'Gateway',
    cell: ({ row }) => <span className="text-sm font-semibold text-slate-900">{row.original.name}</span>,
  },
  {
    accessorKey: 'success',
    header: 'Success',
    cell: ({ row }) => <span className="text-xs font-bold text-emerald-600">{row.original.success}</span>,
  },
  {
    accessorKey: 'failed',
    header: 'Failed',
    cell: ({ row }) => <span className="text-xs font-bold text-rose-600">{row.original.failed}</span>,
  },
  {
    accessorKey: 'refunded',
    header: 'Refunds',
    cell: ({ row }) => <span className="text-xs font-bold text-amber-600">{row.original.refunded}</span>,
  },
  {
    id: 'rate',
    header: 'Rate',
    accessorFn: (g) => {
      const total = (g.success || 0) + (g.failed || 0) + (g.refunded || 0);
      return total > 0 ? ((g.success || 0) / total) * 100 : 100;
    },
    cell: ({ getValue }) => {
      const rate = Number(getValue()).toFixed(1);
      return (
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-16 rounded-full bg-slate-200">
            <div className="h-1.5 rounded-full bg-[#0F766E]" style={{ width: `${rate}%` }} />
          </div>
          <span className="text-xs font-semibold text-slate-700">{rate}%</span>
        </div>
      );
    },
  },
];

const recentColumns: ColumnDef<RecentPayment>[] = [
  {
    accessorKey: 'orderNumber',
    header: 'Order',
    cell: ({ row }) => <span className="font-mono font-bold text-slate-800">{row.original.orderNumber}</span>,
  },
  {
    accessorKey: 'customerName',
    header: 'Customer',
    cell: ({ row }) => <span className="font-medium text-slate-700">{row.original.customerName}</span>,
  },
  {
    accessorKey: 'amount',
    header: 'Amount',
    cell: ({ row }) => <span className="font-bold text-[#0F766E]">₹{row.original.amount}</span>,
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => (
      <StatusBadge label={row.original.status} variant={row.original.status === 'PAID' ? 'success' : 'warning'} />
    ),
  },
];

interface PaymentReportData {
  summary?: {
    totalRevenue: number;
    totalRefunds: number;
    totalFailed: number;
    totalCount: number;
  };
  monthlyRevenue?: Array<{ month: string; revenue: number; refunds: number; failed: number }>;
  gatewayData?: GatewayPerformance[];
  payments?: RecentPayment[];
}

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

export default function PaymentReportsPage() {
  const [loading, setLoading] = useState(true);
  const [reportData, setReportData] = useState<PaymentReportData | null>(null);
  const [downloading, setDownloading] = useState(false);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/reports/payments`, { headers: authHeaders() });
      const json: unknown = await res.json();
      if (
        json &&
        typeof json === 'object' &&
        'success' in json &&
        (json as { success?: boolean }).success
      ) {
        setReportData((json as { data?: PaymentReportData }).data ?? null);
      }
    } catch (err) {
      console.error('Failed to load payment reports:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadInitial() {
      try {
        const res = await fetch(`${API_BASE}/reports/payments`, { headers: authHeaders() });
        const json: unknown = await res.json();
        if (
          !cancelled &&
          json &&
          typeof json === 'object' &&
          'success' in json &&
          (json as { success?: boolean }).success
        ) {
          setReportData((json as { data?: PaymentReportData }).data ?? null);
        }
      } catch (err) {
        console.error('Failed to load payment reports:', err);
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
  }, []);

  const handleDownloadCSV = async () => {
    setDownloading(true);
    try {
      const res = await fetch(`${API_BASE}/reports/payments/export`, {
        headers: authHeaders(),
      });
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `payment_report_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to download CSV report:', err);
    } finally {
      setDownloading(false);
    }
  };

  const monthlyRevenue = reportData?.monthlyRevenue || [
    { month: 'Current', revenue: 0, refunds: 0, failed: 0 },
  ];
  const gatewayData = reportData?.gatewayData || [
    { name: 'Razorpay', success: 0, failed: 0, refunded: 0 },
  ];
  const summary = reportData?.summary || {
    totalRevenue: 0,
    totalRefunds: 0,
    totalFailed: 0,
    totalCount: 0,
  };
  const transactions = reportData?.payments || [];

  return (
    <AdminLayout>
      <div className="space-y-6 pb-12">
        <PageHeader
          titlePart1="Payment"
          titlePart2="Reports"
          badgeText="Finance Command Center"
          subtitle="Revenue, refunds, failed payments, and gateway performance across all channels."
          icon={<BarChart3 className="h-5 w-5" />}
          actions={
            <>
              <ActionButton
                variant="outline"
                onClick={() => void fetchReports()}
                disabled={loading}
                icon={<RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />}
              >
                Refresh
              </ActionButton>
              <ActionButton
                variant="primary"
                onClick={() => void handleDownloadCSV()}
                loading={downloading}
                icon={<FileText className="h-4 w-4" />}
              >
                Export CSV
              </ActionButton>
            </>
          }
        />

        {/* Overview KPI Strip */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            featured
            tone="teal"
            label="Total Revenue"
            value={`₹${summary.totalRevenue.toLocaleString('en-IN')}`}
            subtitle="Settled payment revenue"
            icon={<DollarSign className="h-5 w-5" />}
            loading={loading}
          />
          <StatCard
            tone="amber"
            label="Total Refunds"
            value={`₹${summary.totalRefunds.toLocaleString('en-IN')}`}
            subtitle="Refunded to customers"
            icon={<RefreshCw className="h-5 w-5" />}
            loading={loading}
          />
          <StatCard
            tone="rose"
            label="Failed Payments"
            value={`₹${summary.totalFailed.toLocaleString('en-IN')}`}
            subtitle="Declined transactions"
            icon={<XCircle className="h-5 w-5" />}
            loading={loading}
          />
          <StatCard
            tone="sky"
            label="Total Transactions"
            value={summary.totalCount}
            subtitle="Processed payment attempts"
            icon={<CreditCard className="h-5 w-5" />}
            loading={loading}
          />
        </div>

        {/* Chart */}
        <StandardCard padding="lg" className="space-y-4">
          <SectionHeader
            title="Monthly Revenue vs Refunds vs Failed"
            description="Comparison of gross captured revenue against refunds and failed attempts"
          />
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={monthlyRevenue}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} />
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
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="revenue" name="Revenue" fill="#0F766E" radius={[6, 6, 0, 0]} />
              <Bar dataKey="refunds" name="Refunds" fill="#F59E0B" radius={[6, 6, 0, 0]} />
              <Bar dataKey="failed" name="Failed" fill="#F43F5E" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </StandardCard>

        {/* Gateway & Recent Transactions */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <StandardCard padding="none" className="overflow-hidden">
            <div className="border-b border-slate-200/80 px-5 py-4">
              <h3 className="text-sm font-semibold text-slate-900">Gateway Performance</h3>
            </div>
            <div className="admin-table-scroll overflow-x-auto">
              <DataTable columns={gatewayColumns} data={gatewayData} pageSize={false} className="min-w-[460px]" />
            </div>
          </StandardCard>

          <StandardCard padding="none" className="overflow-hidden">
            <div className="border-b border-slate-200/80 px-5 py-4">
              <h3 className="text-sm font-semibold text-slate-900">Recent Payment Transactions</h3>
            </div>
            <div className="admin-table-scroll max-h-[280px] overflow-x-auto overflow-y-auto">
              <DataTable
                columns={recentColumns}
                data={transactions.slice(0, 10)}
                pageSize={false}
                dense
                className="min-w-[440px] text-xs"
                empty="No recent payment transactions found"
              />
            </div>
          </StandardCard>
        </div>
      </div>
    </AdminLayout>
  );
}
