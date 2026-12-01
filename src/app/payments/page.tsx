'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { API_BASE } from '@/lib/api';
import { AdminLayout } from '@/components/layout/admin-layout';
import {
  ActionButton,
  PageHeader,
  SectionHeader,
  StandardCard,
  StatCard,
  StatusBadge,
  StatusBadgeVariant,
} from '@/components/ui/design-system';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  ColumnDef,
  SortingState,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from '@/components/ui/toast';
import {
  AlertCircle,
  ArrowUpDown,
  Calendar,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  DollarSign,
  Download,
  Info,
  RefreshCw,
  Search,
  User,
  X,
  XCircle,
} from '@/components/icons/fa-icons';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

interface RawPayment {
  id: number | string;
  orderId?: number | string;
  amount?: number | string;
  refundedAmount?: number | string;
  method?: string;
  status?: string;
  createdAt?: string;
  providerRef?: string | null;
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
  refundId?: string | null;
  order?: {
    orderNumber?: string;
    user?: {
      firstName?: string;
      lastName?: string;
      email?: string;
    };
  };
}

interface NormalizedPayment {
  id: number | string;
  orderId: number | string | undefined;
  orderNumber: string;
  customer: string;
  email: string;
  amount: string;
  amountNum: number;
  refundedAmount: number;
  method: string;
  status: string;
  date: string;
  gateway: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  refundId: string;
}

interface DashboardStats {
  captured: number;
  failed: number;
  refunded: number;
  total: number;
}

function authHeaders(): HeadersInit {
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

function normalizePayment(raw: RawPayment): NormalizedPayment {
  const order = raw.order || {};
  const amountNum = Number(raw.amount) || 0;
  return {
    id: raw.id,
    orderId: raw.orderId,
    orderNumber: order.orderNumber || `ORD-${raw.orderId ?? raw.id}`,
    customer: order.user
      ? `${order.user.firstName || ''} ${order.user.lastName || ''}`.trim() || 'Customer'
      : 'Customer',
    email: order.user?.email || 'customer@email.com',
    amount: `₹${amountNum.toLocaleString('en-IN')}`,
    amountNum,
    refundedAmount: Number(raw.refundedAmount) || 0,
    method: raw.method || 'UPI',
    status: (raw.status || 'PENDING').toUpperCase(),
    date: raw.createdAt ? new Date(raw.createdAt).toLocaleDateString('en-CA') : '—',
    gateway: raw.providerRef ? 'Razorpay' : 'Manual',
    razorpayOrderId: raw.razorpayOrderId || '',
    razorpayPaymentId: raw.razorpayPaymentId || '',
    refundId: raw.refundId || '',
  };
}

function getStatusVariant(status: string): StatusBadgeVariant {
  switch (status.toUpperCase()) {
    case 'PAID':
      return 'success';
    case 'PENDING':
      return 'warning';
    case 'FAILED':
      return 'danger';
    case 'PARTIALLY_REFUNDED':
      return 'info';
    case 'REFUNDED':
    default:
      return 'neutral';
  }
}

export default function PaymentsDashboardPage() {
  const [txnList, setTxnList] = useState<NormalizedPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedTxn, setSelectedTxn] = useState<NormalizedPayment | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [refunding, setRefunding] = useState(false);
  const [sorting, setSorting] = useState<SortingState>([]);

  const [stats, setStats] = useState<DashboardStats>({
    captured: 0,
    failed: 0,
    refunded: 0,
    total: 0,
  });

  const fetchAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const [statsRes, txnsRes] = await Promise.all([
        fetch(`${API_BASE}/api/v1/admin/payments/dashboard`, { headers: authHeaders() }),
        fetch(`${API_BASE}/api/v1/admin/payments`, { headers: authHeaders() }),
      ]);

      const statsJson: unknown = await statsRes.json().catch(() => ({}));
      if (statsRes.ok && statsJson && typeof statsJson === 'object' && 'data' in statsJson) {
        const d = (statsJson as { data?: Partial<DashboardStats> }).data;
        if (d) {
          setStats({
            captured: Number(d.captured) || 0,
            failed: Number(d.failed) || 0,
            refunded: Number(d.refunded) || 0,
            total: Number(d.total) || 0,
          });
        }
      }

      const txnsJson: unknown = await txnsRes.json().catch(() => ({}));
      if (!txnsRes.ok) {
        const msg =
          txnsJson && typeof txnsJson === 'object' && 'message' in txnsJson
            ? String((txnsJson as { message?: unknown }).message)
            : 'Failed to load payments';
        throw new Error(msg);
      }
      const rawPayments =
        txnsJson &&
        typeof txnsJson === 'object' &&
        'data' in txnsJson &&
        Array.isArray((txnsJson as { data?: { payments?: unknown } }).data?.payments)
          ? ((txnsJson as { data: { payments: RawPayment[] } }).data.payments)
          : [];
      setTxnList(rawPayments.map(normalizePayment));
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to load payment dashboard'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadInitial() {
      try {
        const [statsRes, txnsRes] = await Promise.all([
          fetch(`${API_BASE}/api/v1/admin/payments/dashboard`, { headers: authHeaders() }),
          fetch(`${API_BASE}/api/v1/admin/payments`, { headers: authHeaders() }),
        ]);

        const statsJson: unknown = await statsRes.json().catch(() => ({}));
        if (
          !cancelled &&
          statsRes.ok &&
          statsJson &&
          typeof statsJson === 'object' &&
          'data' in statsJson
        ) {
          const d = (statsJson as { data?: Partial<DashboardStats> }).data;
          if (d) {
            setStats({
              captured: Number(d.captured) || 0,
              failed: Number(d.failed) || 0,
              refunded: Number(d.refunded) || 0,
              total: Number(d.total) || 0,
            });
          }
        }

        const txnsJson: unknown = await txnsRes.json().catch(() => ({}));
        if (!txnsRes.ok) {
          const msg =
            txnsJson && typeof txnsJson === 'object' && 'message' in txnsJson
              ? String((txnsJson as { message?: unknown }).message)
              : 'Failed to load payments';
          throw new Error(msg);
        }
        const rawPayments =
          txnsJson &&
          typeof txnsJson === 'object' &&
          'data' in txnsJson &&
          Array.isArray((txnsJson as { data?: { payments?: unknown } }).data?.payments)
            ? ((txnsJson as { data: { payments: RawPayment[] } }).data.payments)
            : [];
        if (!cancelled) {
          setTxnList(rawPayments.map(normalizePayment));
          setError(null);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(getErrorMessage(err, 'Failed to load payment dashboard'));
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
  }, []);

  const filteredTxns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return txnList.filter((t) => {
      const matchesStatus = statusFilter === 'ALL' || t.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        t.customer.toLowerCase().includes(q) ||
        t.orderNumber.toLowerCase().includes(q) ||
        t.method.toLowerCase().includes(q) ||
        t.status.toLowerCase().includes(q) ||
        String(t.id).toLowerCase().includes(q)
      );
    });
  }, [txnList, searchQuery, statusFilter]);

  const volumePieData = useMemo(
    () => [
      { name: 'Captured', value: stats.captured, color: '#0F766E' },
      { name: 'Refunded', value: stats.refunded, color: '#F59E0B' },
      { name: 'Failed', value: stats.failed, color: '#F43F5E' },
    ],
    [stats]
  );

  const volumePieTotal = useMemo(
    () => volumePieData.reduce((sum, item) => sum + item.value, 0),
    [volumePieData]
  );

  const methodBarData = useMemo(() => {
    const counts: Record<string, { name: string; count: number; amount: number }> = {};
    txnList.forEach((t) => {
      const key = t.method || 'Other';
      if (!counts[key]) counts[key] = { name: key.slice(0, 14), count: 0, amount: 0 };
      counts[key].count += 1;
      counts[key].amount += t.amountNum;
    });
    return Object.values(counts)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [txnList]);

  const statusCountBarData = useMemo(() => {
    const paid = txnList.filter((t) => t.status === 'PAID').length;
    const pending = txnList.filter((t) => t.status === 'PENDING').length;
    const failed = txnList.filter((t) => t.status === 'FAILED').length;
    const refunded = txnList.filter((t) => t.status.includes('REFUND')).length;
    return [
      { name: 'Paid', count: paid, fill: '#0F766E' },
      { name: 'Pending', count: pending, fill: '#F59E0B' },
      { name: 'Failed', count: failed, fill: '#F43F5E' },
      { name: 'Refunded', count: refunded, fill: '#0284C7' },
    ];
  }, [txnList]);

  const txnColumns = useMemo<ColumnDef<NormalizedPayment>[]>(
    () => [
      { accessorKey: 'orderNumber', header: 'Order' },
      { accessorKey: 'customer', header: 'Customer' },
      { accessorKey: 'amountNum', header: 'Amount' },
      { accessorKey: 'method', header: 'Method' },
      { accessorKey: 'date', header: 'Date' },
      { accessorKey: 'status', header: 'Status' },
    ],
    []
  );

  const txnTable = useReactTable({
    data: filteredTxns,
    columns: txnColumns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 10 } },
  });

  const handleRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTxn) return;

    const amt = parseFloat(refundAmount);
    if (isNaN(amt) || amt <= 0 || amt > selectedTxn.amountNum - selectedTxn.refundedAmount) {
      toast.error('Invalid refund amount.');
      return;
    }

    if (refundReason.trim().length < 10) {
      toast.error('Refund reason must be at least 10 characters.');
      return;
    }

    setRefunding(true);
    try {
      const res = await fetch(`${API_BASE}/api/v1/admin/payments/${selectedTxn.id}/refund`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          refundAmount: amt,
          refundReason: refundReason.trim(),
        }),
      });

      const data: unknown = await res.json().catch(() => ({}));
      if (res.ok) {
        toast.success('Refund processed successfully.');
        setRefundAmount('');
        setRefundReason('');
        setSelectedTxn(null);
        await fetchAll(true);
      } else {
        const msg =
          data && typeof data === 'object' && 'message' in data
            ? String((data as { message?: unknown }).message)
            : 'Failed to initiate refund.';
        toast.error(msg);
      }
    } catch (err: unknown) {
      toast.error(`Error processing refund: ${getErrorMessage(err, 'Unknown error')}`);
    } finally {
      setRefunding(false);
    }
  };

  const handleExportCsv = () => {
    if (filteredTxns.length === 0) {
      toast.error('No transactions to export');
      return;
    }
    const headers = ['Transaction ID', 'Order Reference', 'Customer', 'Email', 'Amount', 'Method', 'Date', 'Status'];
    const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = filteredTxns.map((t) =>
      [t.id, t.orderNumber, t.customer, t.email, t.amountNum, t.method, t.date, t.status]
        .map(escape)
        .join(',')
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payment_transactions_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filteredTxns.length} transactions`);
  };

  return (
    <AdminLayout>
      <div className="space-y-6 pb-12">
        <PageHeader
          titlePart1="Payments"
          titlePart2="Dashboard"
          badgeText="Transaction Command Center"
          subtitle="Monitor store settlement volume, analyze transaction health, and process online refunds."
          icon={<CreditCard className="h-5 w-5" />}
          actions={
            <>
              <ActionButton
                variant="outline"
                onClick={() => void fetchAll(true)}
                disabled={refreshing || loading}
                icon={<RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />}
              >
                Refresh
              </ActionButton>
              <ActionButton
                variant="primary"
                onClick={handleExportCsv}
                disabled={loading || filteredTxns.length === 0}
                icon={<Download className="h-4 w-4" />}
              >
                Export CSV
              </ActionButton>
            </>
          }
        />

        {error && (
          <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* KPI Summary Strip */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            featured
            tone="teal"
            label="Total Settle Volume"
            value={`₹${stats.captured.toLocaleString('en-IN')}`}
            subtitle="Captured online settlements"
            icon={<DollarSign className="h-5 w-5" />}
            loading={loading}
          />
          <StatCard
            tone="rose"
            label="Failed Transactions"
            value={`₹${stats.failed.toLocaleString('en-IN')}`}
            subtitle="Declined or timed out"
            icon={<XCircle className="h-5 w-5" />}
            loading={loading}
          />
          <StatCard
            tone="amber"
            label="Total Refunded"
            value={`₹${stats.refunded.toLocaleString('en-IN')}`}
            subtitle="Issued back to customers"
            icon={<RefreshCw className="h-5 w-5" />}
            loading={loading}
          />
          <StatCard
            tone="sky"
            label="Total Transactions"
            value={stats.total.toLocaleString('en-IN')}
            subtitle="All payment attempts"
            icon={<CreditCard className="h-5 w-5" />}
            loading={loading}
          />
        </div>

        {/* Visual Analytics Row: 3 Charts */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {/* 1. Settlement Volume Pie Chart */}
          <StandardCard padding="lg" className="space-y-4">
            <SectionHeader
              title="Settlement Volume Mix"
              description="Captured vs refunded vs failed volume"
            />
            <div className="relative mx-auto h-[185px] w-full max-w-[230px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={
                      volumePieTotal > 0
                        ? volumePieData.filter((d) => d.value > 0)
                        : [{ name: 'No volume', value: 1, color: '#E2E8F0' }]
                    }
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={76}
                    paddingAngle={volumePieTotal > 0 ? 3 : 0}
                    cornerRadius={5}
                    stroke="none"
                  >
                    {(volumePieTotal > 0
                      ? volumePieData.filter((d) => d.value > 0)
                      : [{ color: '#E2E8F0' }]
                    ).map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v) => `₹${Number(v).toLocaleString('en-IN')}`}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: '0.75rem',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="max-w-[100px] truncate text-base font-bold text-slate-900 tabular-nums">
                  ₹{stats.captured.toLocaleString('en-IN')}
                </span>
                <span className="text-[11px] font-medium text-slate-500">Captured</span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center text-xs">
              {volumePieData.map((v) => (
                <div key={v.name} className="rounded-lg bg-slate-50/70 p-2">
                  <p className="flex items-center justify-center gap-1 text-[11px] text-slate-500">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: v.color }} />
                    {v.name}
                  </p>
                  <p className="mt-0.5 truncate font-bold text-slate-900 tabular-nums">
                    ₹{v.value.toLocaleString('en-IN')}
                  </p>
                </div>
              ))}
            </div>
          </StandardCard>

          {/* 2. Payment Method Distribution */}
          <StandardCard padding="lg" className="space-y-4">
            <SectionHeader
              title="Payment Methods"
              description="Transaction count by payment rail"
            />
            {methodBarData.length === 0 ? (
              <p className="py-16 text-center text-sm text-slate-400">No payment method data yet</p>
            ) : (
              <div className="h-[245px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={methodBarData}
                    margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
                  >
                    <CartesianGrid stroke="#EEF2F6" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: '#64748B', fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      tick={{ fill: '#94A3B8', fontSize: 10 }}
                      tickLine={false}
                      axisLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        borderRadius: '0.75rem',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" name="Transactions" fill="#0F766E" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </StandardCard>

          {/* 3. Transaction Status Distribution */}
          <StandardCard padding="lg" className="space-y-4 md:col-span-2 xl:col-span-1">
            <SectionHeader
              title="Transaction Outcomes"
              description="Live count across payment statuses"
            />
            <div className="h-[245px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={statusCountBarData}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 0, bottom: 0 }}
                >
                  <CartesianGrid stroke="#EEF2F6" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fill: '#94A3B8', fontSize: 10 }}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={72}
                    tick={{ fill: '#334155', fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: '0.75rem',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="Transactions" radius={[0, 6, 6, 0]}>
                    {statusCountBarData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </StandardCard>
        </div>

        {/* Transactions Ledger */}
        <StandardCard padding="lg" className="space-y-5">
          <SectionHeader
            title="Transactions Log Ledger"
            description="Click any transaction row to inspect gateway details or issue a refund."
          />

          {/* Toolbar: Status Pills & Search */}
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
            <div className="flex w-full items-center gap-1 overflow-x-auto rounded-xl bg-slate-100/80 p-1 md:w-fit">
              {(['ALL', 'PAID', 'PENDING', 'FAILED', 'REFUNDED'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    statusFilter === status
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {status === 'ALL' ? 'All' : status}
                </button>
              ))}
            </div>

            <div className="relative w-full md:max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                placeholder="Search customer, order, method..."
                className="h-10 rounded-xl border-slate-200 bg-slate-50/70 pl-10 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#14B8A6] focus:bg-white focus:ring-2 focus:ring-[#14B8A6]/20"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Table */}
          <div className="overflow-hidden rounded-xl border border-slate-200/80">
            <Table className="min-w-[780px]">
              <TableHeader className="bg-slate-50/90">
                <TableRow className="border-b border-slate-200/80 hover:bg-transparent">
                  <TableHead className="py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Transaction ID
                  </TableHead>
                  <TableHead className="py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Order Reference
                  </TableHead>
                  <TableHead className="py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <button
                      type="button"
                      onClick={() =>
                        txnTable
                          .getColumn('customer')
                          ?.toggleSorting(txnTable.getColumn('customer')?.getIsSorted() === 'asc')
                      }
                      className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider text-slate-500 hover:text-slate-900"
                    >
                      Customer Name <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </TableHead>
                  <TableHead className="py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <button
                      type="button"
                      onClick={() =>
                        txnTable
                          .getColumn('amountNum')
                          ?.toggleSorting(txnTable.getColumn('amountNum')?.getIsSorted() === 'asc')
                      }
                      className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider text-slate-500 hover:text-slate-900"
                    >
                      Settle Amount <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </TableHead>
                  <TableHead className="py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Method
                  </TableHead>
                  <TableHead className="py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <button
                      type="button"
                      onClick={() =>
                        txnTable
                          .getColumn('date')
                          ?.toggleSorting(txnTable.getColumn('date')?.getIsSorted() === 'asc')
                      }
                      className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider text-slate-500 hover:text-slate-900"
                    >
                      Settle Date <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </TableHead>
                  <TableHead className="py-3.5 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Status
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <TableRow key={i} className="border-b border-slate-100">
                      {Array.from({ length: 7 }).map((__, j) => (
                        <TableCell key={j} className="py-4">
                          <div className="h-4 animate-pulse rounded bg-slate-200/70" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : txnTable.getRowModel().rows.length ? (
                  txnTable.getRowModel().rows.map((row) => {
                    const t = row.original;
                    return (
                      <TableRow
                        key={row.id}
                        onClick={() => setSelectedTxn(t)}
                        className="cursor-pointer border-b border-slate-100 transition-colors hover:bg-slate-50/80"
                      >
                        <TableCell className="py-4 font-mono text-xs font-bold text-slate-800">
                          {t.id}
                        </TableCell>
                        <TableCell className="py-4 font-mono text-xs text-slate-500">
                          {t.orderNumber}
                        </TableCell>
                        <TableCell className="py-4 text-sm font-semibold text-slate-900">
                          {t.customer}
                        </TableCell>
                        <TableCell className="py-4 text-sm font-bold text-slate-900">
                          {t.amount}
                        </TableCell>
                        <TableCell className="py-4 text-xs font-medium text-slate-600">
                          {t.method}
                        </TableCell>
                        <TableCell className="py-4 text-xs text-slate-600">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 text-slate-400" />
                            <span>{t.date}</span>
                          </div>
                        </TableCell>
                        <TableCell className="py-4 text-center">
                          <StatusBadge
                            label={t.status}
                            variant={getStatusVariant(t.status)}
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="py-14 text-center">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                          <Info className="h-6 w-6" />
                        </div>
                        <p className="text-sm font-semibold text-slate-800">
                          No transactions found
                        </p>
                        <p className="text-xs text-slate-500">
                          Try adjusting your search query or status filter.
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>

            {filteredTxns.length > 0 && (
              <div className="flex items-center justify-between border-t border-slate-200/80 bg-slate-50/70 px-4 py-2.5 text-xs">
                <span className="font-semibold text-slate-600">
                  {txnTable.getFilteredRowModel().rows.length} of {filteredTxns.length} transactions
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 rounded-lg border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                    onClick={() => txnTable.previousPage()}
                    disabled={!txnTable.getCanPreviousPage()}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </Button>
                  <span className="px-2 text-xs font-semibold text-slate-800">
                    {txnTable.getState().pagination.pageIndex + 1} / {txnTable.getPageCount() || 1}
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 rounded-lg border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                    onClick={() => txnTable.nextPage()}
                    disabled={!txnTable.getCanNextPage()}
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </StandardCard>

        {/* Quick View Details Drawer */}
        <Sheet
          open={selectedTxn !== null}
          onOpenChange={(open) => {
            if (!open) setSelectedTxn(null);
          }}
        >
          <SheetContent
            side="right"
            className="flex h-full w-full flex-col overflow-hidden border-l border-slate-200 bg-white p-0 sm:max-w-xl"
          >
            {selectedTxn && (
              <>
                <div className="flex flex-col gap-3 border-b border-slate-200/80 bg-slate-50/60 p-6">
                  <div className="flex items-center gap-2.5 pr-8">
                    <span className="rounded-lg border border-slate-200 bg-white px-3 py-1 font-mono text-sm font-bold text-slate-900">
                      TXN-{selectedTxn.id}
                    </span>
                    <StatusBadge
                      label={selectedTxn.status}
                      variant={getStatusVariant(selectedTxn.status)}
                    />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Transaction Receipt</h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Order Number: {selectedTxn.orderNumber}
                    </p>
                  </div>
                </div>

                <ScrollArea className="h-full flex-1 p-6">
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                        <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          <DollarSign className="h-3.5 w-3.5 text-[#0F766E]" /> Settle Amount
                        </span>
                        <p className="mt-1.5 text-xl font-bold text-slate-900">
                          {selectedTxn.amount}
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                        <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          <CreditCard className="h-3.5 w-3.5 text-[#0F766E]" /> Payment Method
                        </span>
                        <p className="mt-1.5 text-lg font-bold text-slate-900">
                          {selectedTxn.method}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Customer Details
                      </h3>
                      <div className="space-y-1.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                          <User className="h-4 w-4 text-[#0F766E]" />
                          <span>{selectedTxn.customer}</span>
                        </div>
                        <p className="text-xs text-slate-600">{selectedTxn.email}</p>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Gateway Auditing
                      </h3>
                      <div className="space-y-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 text-xs">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-slate-500">Payment Gateway</span>
                          <span className="font-semibold text-slate-900">
                            {selectedTxn.gateway}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-slate-500">Razorpay Order ID</span>
                          <span className="font-mono font-medium text-slate-800">
                            {selectedTxn.razorpayOrderId || 'None'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-slate-500">Razorpay Payment ID</span>
                          <span className="font-mono font-medium text-slate-800">
                            {selectedTxn.razorpayPaymentId || 'None'}
                          </span>
                        </div>
                        {selectedTxn.refundedAmount > 0 && (
                          <div className="flex items-center justify-between gap-3 border-t border-slate-200 pt-2 text-amber-700">
                            <span>Refunded Amount</span>
                            <span className="font-bold">
                              ₹{selectedTxn.refundedAmount.toLocaleString('en-IN')}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Refund Form if eligible */}
                    {selectedTxn.status === 'PAID' &&
                      selectedTxn.amountNum - selectedTxn.refundedAmount > 0 && (
                        <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs">
                          <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-700">
                            Process Online Refund
                          </h3>
                          <form onSubmit={handleRefund} className="space-y-4">
                            <div className="space-y-1.5">
                              <Label
                                htmlFor="refAmt"
                                className="text-xs font-semibold text-slate-700"
                              >
                                Refund Amount (Max ₹
                                {(
                                  selectedTxn.amountNum - selectedTxn.refundedAmount
                                ).toLocaleString('en-IN')}
                                )
                              </Label>
                              <Input
                                id="refAmt"
                                type="number"
                                step="0.01"
                                placeholder="Amount in ₹"
                                value={refundAmount}
                                onChange={(e) => setRefundAmount(e.target.value)}
                                required
                                className="h-10 rounded-xl border-slate-200 text-sm"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <Label
                                htmlFor="refReason"
                                className="text-xs font-semibold text-slate-700"
                              >
                                Refund Reason (Min 10 characters)
                              </Label>
                              <Input
                                id="refReason"
                                placeholder="Reason for refund..."
                                value={refundReason}
                                onChange={(e) => setRefundReason(e.target.value)}
                                required
                                className="h-10 rounded-xl border-slate-200 text-sm"
                              />
                            </div>
                            <ActionButton
                              type="submit"
                              variant="danger"
                              loading={refunding}
                              className="w-full"
                            >
                              {refunding ? 'Processing Refund...' : 'Initiate Razorpay Refund'}
                            </ActionButton>
                          </form>
                        </div>
                      )}
                  </div>
                </ScrollArea>
              </>
            )}
          </SheetContent>
        </Sheet>
      </div>
    </AdminLayout>
  );
}
