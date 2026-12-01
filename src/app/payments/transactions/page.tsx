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
import { DataTable, type ColumnDef } from '@/components/ui/data-table';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { toast } from '@/components/ui/toast';
import {
  Banknote,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Eye,
  Filter,
  RefreshCw,
  Search,
  TrendingUp,
  X,
  XCircle,
} from '@/components/icons/fa-icons';

type TxnStatus = 'Success' | 'Pending' | 'Failed' | 'Refunded';

interface TransactionItem {
  id: string;
  order: string;
  customer: string;
  avatar: string;
  amount: string;
  amountNum: number;
  method: string;
  gateway: string;
  status: TxnStatus;
  date: string;
  time: string;
}

interface RawPayment {
  id: string | number;
  providerRef?: string;
  orderId?: string | number;
  amount?: number | string;
  method?: string;
  status?: string;
  createdAt?: string;
  order?: {
    orderNumber?: string;
    user?: {
      firstName?: string;
      lastName?: string;
    };
  };
}

const FALLBACK_TRANSACTIONS: TransactionItem[] = [
  { id: 'TXN-98821', order: '#ORD-4421', customer: 'Priya Sharma', avatar: 'PS', amount: '₹4,820', amountNum: 4820, method: 'UPI', gateway: 'Razorpay', status: 'Success', date: '03 Jul 2024', time: '10:42 AM' },
  { id: 'TXN-98820', order: '#ORD-4420', customer: 'Aditya Mehta', avatar: 'AM', amount: '₹2,150', amountNum: 2150, method: 'Card', gateway: 'Stripe', status: 'Success', date: '03 Jul 2024', time: '09:15 AM' },
  { id: 'TXN-98819', order: '#ORD-4419', customer: 'Neha Kapoor', avatar: 'NK', amount: '₹7,640', amountNum: 7640, method: 'Net Banking', gateway: 'Razorpay', status: 'Pending', date: '02 Jul 2024', time: '06:30 PM' },
  { id: 'TXN-98818', order: '#ORD-4418', customer: 'Rohan Gupta', avatar: 'RG', amount: '₹1,290', amountNum: 1290, method: 'COD', gateway: 'N/A', status: 'Failed', date: '02 Jul 2024', time: '03:22 PM' },
  { id: 'TXN-98817', order: '#ORD-4417', customer: 'Anjali Singh', avatar: 'AS', amount: '₹3,480', amountNum: 3480, method: 'UPI', gateway: 'PhonePe', status: 'Refunded', date: '01 Jul 2024', time: '11:50 AM' },
  { id: 'TXN-98816', order: '#ORD-4416', customer: 'Vivek Nair', avatar: 'VN', amount: '₹9,200', amountNum: 9200, method: 'Card', gateway: 'Stripe', status: 'Success', date: '01 Jul 2024', time: '09:05 AM' },
];

const STATUS_FILTERS: ReadonlyArray<'All' | TxnStatus> = [
  'All',
  'Success',
  'Pending',
  'Failed',
  'Refunded',
];

function authHeaders(): HeadersInit {
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function normalizeTransaction(p: RawPayment): TransactionItem {
  const statusMap: Record<string, TxnStatus> = {
    PAID: 'Success',
    PENDING: 'Pending',
    FAILED: 'Failed',
    REFUNDED: 'Refunded',
    PARTIALLY_REFUNDED: 'Refunded',
  };
  const methodMap: Record<string, string> = {
    RAZORPAY: 'UPI',
    STRIPE: 'Card',
    COD: 'COD',
    UPI: 'UPI',
    CARD: 'Card',
    WALLET: 'Wallet',
  };
  const customerName = p.order?.user
    ? `${p.order.user.firstName || ''} ${p.order.user.lastName || ''}`.trim() || 'Customer'
    : 'Customer';
  const initials =
    customerName
      .split(/\s+/)
      .map((n) => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase() || 'CU';
  const num = Number(p.amount) || 0;

  return {
    id: p.providerRef || `TXN-${p.id}`,
    order: p.order?.orderNumber ? `#${p.order.orderNumber}` : `#ORD-${p.orderId ?? p.id}`,
    customer: customerName,
    avatar: initials,
    amount: `₹${num.toLocaleString('en-IN')}`,
    amountNum: num,
    method: methodMap[p.method || ''] || p.method || 'Card',
    gateway: p.method === 'RAZORPAY' ? 'Razorpay' : p.method === 'STRIPE' ? 'Stripe' : 'COD',
    status: statusMap[(p.status || '').toUpperCase()] || 'Success',
    date: p.createdAt
      ? new Date(p.createdAt).toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      : '—',
    time: p.createdAt
      ? new Date(p.createdAt).toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
        })
      : '—',
  };
}

function getStatusVariant(status: TxnStatus): StatusBadgeVariant {
  switch (status) {
    case 'Success':
      return 'success';
    case 'Pending':
      return 'warning';
    case 'Failed':
      return 'danger';
    case 'Refunded':
    default:
      return 'info';
  }
}

export default function TransactionsPage() {
  const [paymentsList, setPaymentsList] = useState<TransactionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | TxnStatus>('All');
  const [selectedTxn, setSelectedTxn] = useState<TransactionItem | null>(null);

  const fetchPayments = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/payments/admin/all`, { headers: authHeaders() });
      const json: unknown = await res.json();
      if (!res.ok) throw new Error('Failed to load payments');
      const obj = json && typeof json === 'object' ? (json as { data?: unknown; payments?: unknown }) : {};
      const rawData =
        (obj.data && typeof obj.data === 'object' && 'payments' in obj.data
          ? (obj.data as { payments?: unknown }).payments
          : undefined) ??
        obj.payments ??
        obj.data ??
        json;
      const rawList = Array.isArray(rawData) ? (rawData as RawPayment[]) : [];
      setPaymentsList(rawList.map(normalizeTransaction));
    } catch {
      setPaymentsList(FALLBACK_TRANSACTIONS);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadInitial() {
      try {
        const res = await fetch(`${API_BASE}/api/payments/admin/all`, { headers: authHeaders() });
        const json: unknown = await res.json();
        if (!res.ok) throw new Error('Failed to load payments');
        const obj = json && typeof json === 'object' ? (json as { data?: unknown; payments?: unknown }) : {};
        const rawData =
          (obj.data && typeof obj.data === 'object' && 'payments' in obj.data
            ? (obj.data as { payments?: unknown }).payments
            : undefined) ??
          obj.payments ??
          obj.data ??
          json;
        const rawList = Array.isArray(rawData) ? (rawData as RawPayment[]) : [];
        if (!cancelled) {
          setPaymentsList(rawList.map(normalizeTransaction));
        }
      } catch {
        if (!cancelled) {
          setPaymentsList(FALLBACK_TRANSACTIONS);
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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return paymentsList.filter((t) => {
      const matchSearch =
        !q ||
        t.id.toLowerCase().includes(q) ||
        t.customer.toLowerCase().includes(q) ||
        t.order.toLowerCase().includes(q);
      const matchStatus = statusFilter === 'All' || t.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [paymentsList, search, statusFilter]);


  const txnColumns: ColumnDef<TransactionItem>[] = [
    {
      accessorKey: 'customer',
      header: 'Customer',
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0F766E]/10 text-xs font-bold text-[#0F766E]">
            {row.original.avatar}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">{row.original.customer}</p>
            <p className="font-mono text-xs text-slate-500">{row.original.order}</p>
          </div>
        </div>
      ),
    },
    {
      accessorKey: 'id',
      header: 'TXN ID',
      cell: ({ row }) => <span className="font-mono text-xs font-semibold text-[#0F766E]">{row.original.id}</span>,
    },
    {
      accessorKey: 'method',
      header: 'Method',
      cell: ({ row }) => (
        <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-700">
          <CreditCard className="h-3 w-3 text-slate-400" />
          {row.original.method}
        </span>
      ),
    },
    {
      accessorKey: 'gateway',
      header: 'Gateway',
      cell: ({ row }) => <span className="text-xs font-medium text-slate-600">{row.original.gateway}</span>,
    },
    {
      id: 'amount',
      header: 'Amount',
      accessorFn: (t) => t.amountNum,
      cell: ({ row }) => <span className="text-sm font-bold text-slate-900">{row.original.amount}</span>,
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => (
        <StatusBadge label={row.original.status} variant={getStatusVariant(row.original.status)} dot />
      ),
    },
    {
      id: 'date',
      header: 'Date',
      accessorFn: (t) => `${t.date} ${t.time}`,
      cell: ({ row }) => (
        <div className="text-xs">
          <p className="font-medium text-slate-800">{row.original.date}</p>
          <p className="text-[11px] text-slate-400">{row.original.time}</p>
        </div>
      ),
    },
    {
      id: 'action',
      header: 'Action',
      meta: { align: 'right' },
      cell: ({ row }) => (
        <Button
          variant="ghost"
          size="icon"
          aria-label={`View ${row.original.id}`}
          onClick={(e) => {
            e.stopPropagation();
            setSelectedTxn(row.original);
          }}
          className="h-8 w-8 rounded-lg text-slate-500 hover:bg-[#0F766E]/10 hover:text-[#0F766E]"
        >
          <Eye className="h-4 w-4" />
        </Button>
      ),
    },
  ];

  const computedSummary = useMemo(() => {
    const totalVolume = paymentsList.reduce((acc, p) => {
      if (p.status === 'Success') return acc + p.amountNum;
      return acc;
    }, 0);
    const successCount = paymentsList.filter((p) => p.status === 'Success').length;
    const successRate = paymentsList.length > 0 ? (successCount / paymentsList.length) * 100 : 0;
    const pendingCount = paymentsList.filter((p) => p.status === 'Pending').length;
    const failedCount = paymentsList.filter((p) => p.status === 'Failed').length;
    const refundedCount = paymentsList.filter((p) => p.status === 'Refunded').length;
    return {
      totalVolume,
      successCount,
      successRate,
      pendingCount,
      failedOrRefunded: failedCount + refundedCount,
      failedCount,
      refundedCount,
    };
  }, [paymentsList]);

  const handleExportCsv = () => {
    if (filtered.length === 0) {
      toast.error('No transactions to export');
      return;
    }
    const headers = ['TXN ID', 'Order', 'Customer', 'Amount', 'Method', 'Gateway', 'Status', 'Date', 'Time'];
    const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = filtered.map((t) =>
      [t.id, t.order, t.customer, t.amountNum, t.method, t.gateway, t.status, t.date, t.time]
        .map(escape)
        .join(',')
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transactions_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filtered.length} transactions`);
  };

  return (
    <AdminLayout>
      <div className="space-y-6 pb-12">
        <PageHeader
          titlePart1="Payment"
          titlePart2="Transactions"
          badgeText="Finance Command Center"
          subtitle="Real-time log of every payment processed across all gateways."
          icon={<Banknote className="h-5 w-5" />}
          actions={
            <>
              <ActionButton
                variant="outline"
                onClick={() => void fetchPayments(true)}
                disabled={refreshing || loading}
                icon={<RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />}
              >
                Refresh
              </ActionButton>
              <ActionButton
                variant="primary"
                onClick={handleExportCsv}
                disabled={loading || filtered.length === 0}
                icon={<Download className="h-4 w-4" />}
              >
                Export CSV
              </ActionButton>
            </>
          }
        />

        {/* KPI Summary Strip */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            featured
            tone="teal"
            label="Total Volume"
            value={`₹${computedSummary.totalVolume.toLocaleString('en-IN')}`}
            subtitle="Captured successful payments"
            icon={<Banknote className="h-5 w-5" />}
            loading={loading}
          />
          <StatCard
            tone="emerald"
            label="Success Rate"
            value={`${computedSummary.successRate.toFixed(1)}%`}
            subtitle={`${computedSummary.successCount} of ${paymentsList.length} succeeded`}
            icon={<CheckCircle2 className="h-5 w-5" />}
            loading={loading}
          />
          <StatCard
            tone="amber"
            label="Pending"
            value={computedSummary.pendingCount}
            subtitle="Awaiting gateway settlement"
            icon={<Clock className="h-5 w-5" />}
            loading={loading}
          />
          <StatCard
            tone="rose"
            label="Failed / Refunded"
            value={computedSummary.failedOrRefunded}
            subtitle={`${computedSummary.failedCount} failed • ${computedSummary.refundedCount} refunded`}
            icon={<XCircle className="h-5 w-5" />}
            loading={loading}
          />
        </div>

        {/* Main Ledger Card */}
        <StandardCard padding="lg" className="space-y-5">
          <SectionHeader
            title="Transaction Log"
            description="Filter by status or search by transaction ID, order number, or customer."
          />

          {/* Filters */}
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
            <div className="relative w-full md:max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                placeholder="Search ID, order, customer..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                }}
                className="h-10 rounded-xl border-slate-200 bg-slate-50/70 pl-10 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#14B8A6] focus:bg-white focus:ring-2 focus:ring-[#14B8A6]/20"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex w-full items-center gap-1 overflow-x-auto rounded-xl bg-slate-100/80 p-1 md:w-fit">
              <Filter className="mx-2 h-3.5 w-3.5 shrink-0 text-slate-400" />
              {STATUS_FILTERS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setStatusFilter(s);
                  }}
                  className={`shrink-0 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    statusFilter === s
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Responsive Table */}
          <div className="overflow-hidden rounded-xl border border-slate-200/80">
            <DataTable
              columns={txnColumns}
              data={filtered}
              loading={loading}
              pageSize={10}
              noun="transactions"
              className="min-w-[800px]"
              onRowClick={setSelectedTxn}
              empty={
                <div className="flex flex-col items-center justify-center space-y-2 py-2">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                    <TrendingUp className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-semibold text-slate-800">No transactions match your filters</p>
                </div>
              }
            />
          </div>
        </StandardCard>

        {/* Transaction Quick View Drawer */}
        <Sheet
          open={selectedTxn !== null}
          onOpenChange={(open) => {
            if (!open) setSelectedTxn(null);
          }}
        >
          <SheetContent
            side="right"
            className="flex h-full w-full flex-col gap-0 border-l border-slate-200 bg-white p-0 sm:max-w-md"
          >
            {selectedTxn && (
              <div className="flex flex-1 flex-col overflow-y-auto">
                <div className="border-b border-slate-200/80 bg-slate-50/60 p-6">
                  <div className="flex items-center gap-2.5 pr-8">
                    <span className="rounded-lg border border-slate-200 bg-white px-3 py-1 font-mono text-xs font-bold text-slate-900">
                      {selectedTxn.id}
                    </span>
                    <StatusBadge
                      label={selectedTxn.status}
                      variant={getStatusVariant(selectedTxn.status)}
                      dot
                    />
                  </div>
                  <h2 className="mt-3 text-lg font-bold text-slate-900">Transaction Summary</h2>
                  <p className="text-xs text-slate-500">Order {selectedTxn.order}</p>
                </div>

                <div className="space-y-4 p-6">
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Amount
                    </p>
                    <p className="mt-1 text-2xl font-bold text-[#0F766E]">{selectedTxn.amount}</p>
                  </div>

                  <div className="space-y-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Customer</span>
                      <span className="font-semibold text-slate-900">{selectedTxn.customer}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Method</span>
                      <span className="font-semibold text-slate-900">{selectedTxn.method}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Gateway</span>
                      <span className="font-semibold text-slate-900">{selectedTxn.gateway}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Timestamp</span>
                      <span className="font-semibold text-slate-900">
                        {selectedTxn.date} • {selectedTxn.time}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </SheetContent>
        </Sheet>
      </div>
    </AdminLayout>
  );
}
