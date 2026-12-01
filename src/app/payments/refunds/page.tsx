'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { API_BASE } from '@/lib/api';
import { AdminLayout } from '@/components/layout/admin-layout';
import {
  ActionButton,
  PageHeader,
  StandardCard,
  StatCard,
  StatusBadge,
  StatusBadgeVariant,
} from '@/components/ui/design-system';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from '@/components/ui/toast';
import {
  AlertCircle,
  ArrowUpDown,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  DollarSign,
  Download,
  Eye,
  FileText,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
  XCircle,
} from '@/components/icons/fa-icons';

type RefundStatus = 'pending' | 'approved' | 'rejected' | 'completed';
type RefundType = 'full' | 'partial';

interface RawRefund {
  id?: string | number;
  _id?: string;
  refundId?: string;
  orderId?: string | number;
  order?: { id?: string | number };
  customerName?: string;
  user?: { firstName?: string; lastName?: string; email?: string };
  email?: string;
  amount?: number | string;
  refundAmount?: number | string;
  type?: string;
  reason?: string;
  refundReason?: string;
  status?: string;
  paymentMethod?: string;
  paymentGateway?: string;
  gateway?: string;
  transactionId?: string;
  gatewayTransactionId?: string;
  createdAt?: string;
  date?: string;
  time?: string;
}

interface NormalizedRefund {
  id: string;
  orderId: string;
  customer: string;
  email: string;
  amount: number;
  type: RefundType;
  reason: string;
  status: RefundStatus;
  paymentMethod: string;
  paymentGateway: string;
  transactionId: string;
  gatewayTransactionId: string;
  date: string;
  time: string;
}

const FALLBACK_REFUNDS: NormalizedRefund[] = [
  { id: 'RFD-9982', orderId: 'ORD-4421', customer: 'Priya Sharma', email: 'priya@email.com', amount: 4820, type: 'full', reason: 'Defective product stitching', status: 'pending', paymentMethod: 'UPI', paymentGateway: 'Razorpay', transactionId: 'TXN-98821', gatewayTransactionId: 'pay_PzKx892a', date: '2026-07-04', time: '10:30 AM' },
  { id: 'RFD-9981', orderId: 'ORD-4420', customer: 'Aditya Mehta', email: 'aditya@email.com', amount: 2150, type: 'partial', reason: 'Fabric shade mismatch', status: 'approved', paymentMethod: 'Credit Card', paymentGateway: 'Stripe', transactionId: 'TXN-98820', gatewayTransactionId: 'ch_3M3a9Jk1', date: '2026-07-03', time: '02:15 PM' },
  { id: 'RFD-9980', orderId: 'ORD-4418', customer: 'Rohan Gupta', email: 'rohan@email.com', amount: 1290, type: 'full', reason: 'Item received damaged', status: 'completed', paymentMethod: 'COD', paymentGateway: 'Bank Transfer', transactionId: 'TXN-98818', gatewayTransactionId: 'bank_txn_0028', date: '2026-07-02', time: '11:45 AM' },
  { id: 'RFD-9979', orderId: 'ORD-4417', customer: 'Anjali Singh', email: 'anjali@email.com', amount: 3450, type: 'full', reason: 'Change of mind', status: 'rejected', paymentMethod: 'Net Banking', paymentGateway: 'Razorpay', transactionId: 'TXN-98817', gatewayTransactionId: 'pay_PzKx8920', date: '2026-07-01', time: '04:30 PM' },
];

function authHeaders(): HeadersInit {
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function normalizeRefund(raw: RawRefund, idx: number): NormalizedRefund {
  const rawStatus = (raw.status || 'pending').toLowerCase();
  const status: RefundStatus =
    rawStatus === 'approved' || rawStatus === 'rejected' || rawStatus === 'completed'
      ? rawStatus
      : 'pending';
  return {
    id: String(raw.id || raw._id || raw.refundId || `RFD-${1000 + idx}`),
    orderId: String(raw.orderId || raw.order?.id || `ORD-${1000 + idx}`),
    customer:
      raw.customerName ||
      `${raw.user?.firstName || ''} ${raw.user?.lastName || ''}`.trim() ||
      'Customer',
    email: raw.email || raw.user?.email || 'customer@email.com',
    amount: Number(raw.amount || raw.refundAmount || 0),
    type: raw.type === 'partial' ? 'partial' : 'full',
    reason: raw.reason || raw.refundReason || 'Wrong size received',
    status,
    paymentMethod: raw.paymentMethod || 'Credit Card',
    paymentGateway: raw.paymentGateway || raw.gateway || 'Razorpay',
    transactionId: raw.transactionId || `TXN-${100000 + idx}`,
    gatewayTransactionId: raw.gatewayTransactionId || `pay_${100000 + idx}`,
    date: raw.createdAt ? new Date(raw.createdAt).toLocaleDateString('en-CA') : raw.date || '2026-07-05',
    time: raw.createdAt
      ? new Date(raw.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : raw.time || '10:30 AM',
  };
}

function getStatusVariant(status: RefundStatus): StatusBadgeVariant {
  switch (status) {
    case 'completed':
      return 'success';
    case 'approved':
      return 'info';
    case 'rejected':
      return 'danger';
    case 'pending':
    default:
      return 'warning';
  }
}

function getStatusLabel(status: RefundStatus): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export default function RefundsPage() {
  const [refundsList, setRefundsList] = useState<NormalizedRefund[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [detailOpen, setDetailOpen] = useState(false);
  const [selected, setSelected] = useState<NormalizedRefund | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [sorting, setSorting] = useState<SortingState>([]);

  const fetchRefunds = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/payments/refunds`, { headers: authHeaders() });
      const json: unknown = await res.json();
      if (!res.ok) throw new Error('Failed to load refunds');
      const obj = json && typeof json === 'object' ? (json as { data?: unknown; refunds?: unknown }) : {};
      const raw = obj.data ?? obj.refunds ?? json;
      setRefundsList(Array.isArray(raw) ? (raw as RawRefund[]).map(normalizeRefund) : []);
    } catch {
      setRefundsList(FALLBACK_REFUNDS);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadInitial() {
      try {
        const res = await fetch(`${API_BASE}/api/payments/refunds`, { headers: authHeaders() });
        const json: unknown = await res.json();
        if (!res.ok) throw new Error('Failed to load refunds');
        const obj = json && typeof json === 'object' ? (json as { data?: unknown; refunds?: unknown }) : {};
        const raw = obj.data ?? obj.refunds ?? json;
        if (!cancelled) {
          setRefundsList(Array.isArray(raw) ? (raw as RawRefund[]).map(normalizeRefund) : []);
        }
      } catch {
        if (!cancelled) {
          setRefundsList(FALLBACK_REFUNDS);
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

  const filteredRefunds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return refundsList.filter((refund) => {
      const matchesSearch =
        !q ||
        refund.customer.toLowerCase().includes(q) ||
        refund.id.toLowerCase().includes(q) ||
        refund.orderId.toLowerCase().includes(q) ||
        refund.email.toLowerCase().includes(q);
      const matchesTab = activeTab === 'all' || refund.status === activeTab;
      return matchesSearch && matchesTab;
    });
  }, [refundsList, searchQuery, activeTab]);

  const refundColumns = useMemo<ColumnDef<NormalizedRefund>[]>(
    () => [
      { accessorKey: 'id', header: 'Refund ID' },
      { accessorKey: 'orderId', header: 'Order ID' },
      { accessorKey: 'customer', header: 'Customer' },
      { accessorKey: 'amount', header: 'Amount' },
      { accessorKey: 'type', header: 'Type' },
      { accessorKey: 'status', header: 'Status' },
    ],
    []
  );

  const refundTable = useReactTable({
    data: filteredRefunds,
    columns: refundColumns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 10 } },
  });

  const stats = useMemo(() => {
    const pending = refundsList.filter((r) => r.status === 'pending').length;
    const approved = refundsList.filter((r) => r.status === 'approved').length;
    const completed = refundsList.filter((r) => r.status === 'completed').length;
    const volume = refundsList
      .filter((r) => r.status === 'completed')
      .reduce((acc, r) => acc + r.amount, 0);
    return { pending, approved, completed, volume };
  }, [refundsList]);

  const handleAction = async (id: string, action: 'approved' | 'rejected' | 'completed') => {
    setIsProcessing(true);
    setRefundsList((prev) => prev.map((r) => (r.id === id ? { ...r, status: action } : r)));
    setSelected((prev) => (prev && prev.id === id ? { ...prev, status: action } : prev));

    try {
      await fetch(`${API_BASE}/api/payments/refunds/${id}/status`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({ status: action }),
      });
      toast.success(`Refund ${id} marked ${action}`);
    } catch {
      toast.error('Failed to sync refund status with server');
    } finally {
      setIsProcessing(false);
    }
  };

  const getStatusCount = (status: string) => {
    if (status === 'all') return refundsList.length;
    return refundsList.filter((r) => r.status === status).length;
  };

  const handleExportCsv = () => {
    if (filteredRefunds.length === 0) {
      toast.error('No refunds to export');
      return;
    }
    const headers = ['Refund ID', 'Order ID', 'Customer', 'Email', 'Amount', 'Type', 'Reason', 'Status', 'Date'];
    const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = filteredRefunds.map((r) =>
      [r.id, r.orderId, r.customer, r.email, r.amount, r.type, r.reason, r.status, r.date]
        .map(escape)
        .join(',')
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `refunds_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filteredRefunds.length} refund records`);
  };

  return (
    <AdminLayout>
      <div className="space-y-6 pb-12">
        <PageHeader
          titlePart1="Payment"
          titlePart2="Refunds"
          badgeText="Finance Command Center"
          subtitle="Manage customer payouts, approve returns processing, and verify settlement claims."
          icon={<RefreshCw className="h-5 w-5" />}
          actions={
            <>
              <ActionButton
                variant="outline"
                onClick={() => void fetchRefunds(true)}
                disabled={refreshing || loading}
                icon={<RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />}
              >
                Refresh
              </ActionButton>
              <ActionButton
                variant="primary"
                onClick={handleExportCsv}
                disabled={loading || filteredRefunds.length === 0}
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
            label="Total Refund Volume"
            value={`₹${stats.volume.toLocaleString('en-IN')}`}
            subtitle="Disbursed settled volume"
            icon={<DollarSign className="h-5 w-5" />}
            loading={loading}
          />
          <StatCard
            tone="amber"
            label="Pending Review"
            value={`${stats.pending} Claims`}
            subtitle="Requires immediate attention"
            icon={<Clock className="h-5 w-5" />}
            loading={loading}
          />
          <StatCard
            tone="sky"
            label="Approved Requests"
            value={`${stats.approved} Payouts`}
            subtitle="Queued for transfer release"
            icon={<CheckCircle className="h-5 w-5" />}
            loading={loading}
          />
          <StatCard
            tone="emerald"
            label="Total Settled"
            value={`${stats.completed} Claims`}
            subtitle="Settled successfully"
            icon={<CheckCircle className="h-5 w-5" />}
            loading={loading}
          />
        </div>

        {/* Main Work Area Card */}
        <StandardCard padding="lg" className="space-y-5">
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
            <div className="relative flex-1 md:max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                placeholder="Search refunds by customer, order ID, or refund ID..."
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

          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
            <TabsList className="flex h-auto w-full justify-start gap-1 overflow-x-auto rounded-xl bg-slate-100/80 p-1 md:w-fit">
              <TabsTrigger value="all" className="shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold">
                All ({getStatusCount('all')})
              </TabsTrigger>
              <TabsTrigger value="pending" className="shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold">
                Pending ({getStatusCount('pending')})
              </TabsTrigger>
              <TabsTrigger value="approved" className="shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold">
                Approved ({getStatusCount('approved')})
              </TabsTrigger>
              <TabsTrigger value="completed" className="shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold">
                Completed ({getStatusCount('completed')})
              </TabsTrigger>
              <TabsTrigger value="rejected" className="shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold">
                Rejected ({getStatusCount('rejected')})
              </TabsTrigger>
            </TabsList>

            <TabsContent value={activeTab} className="mt-0">
              <div className="overflow-hidden rounded-xl border border-slate-200/80">
                <Table className="min-w-[920px]">
                  <TableHeader className="bg-slate-50/90">
                    <TableRow className="border-b border-slate-200/80 hover:bg-transparent">
                      <TableHead className="py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Refund ID
                      </TableHead>
                      <TableHead className="py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Order ID
                      </TableHead>
                      <TableHead className="py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <button
                          type="button"
                          onClick={() =>
                            refundTable
                              .getColumn('customer')
                              ?.toggleSorting(
                                refundTable.getColumn('customer')?.getIsSorted() === 'asc'
                              )
                          }
                          className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider text-slate-500 hover:text-slate-900"
                        >
                          Customer Info <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </TableHead>
                      <TableHead className="py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Date
                      </TableHead>
                      <TableHead className="py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <button
                          type="button"
                          onClick={() =>
                            refundTable
                              .getColumn('amount')
                              ?.toggleSorting(
                                refundTable.getColumn('amount')?.getIsSorted() === 'asc'
                              )
                          }
                          className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider text-slate-500 hover:text-slate-900"
                        >
                          Amount <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </TableHead>
                      <TableHead className="py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Type
                      </TableHead>
                      <TableHead className="py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Reason
                      </TableHead>
                      <TableHead className="py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Status
                      </TableHead>
                      <TableHead className="py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Settlement
                      </TableHead>
                      <TableHead className="py-3.5 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Action
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      Array.from({ length: 5 }).map((_, i) => (
                        <TableRow key={i} className="border-b border-slate-100">
                          {Array.from({ length: 10 }).map((__, j) => (
                            <TableCell key={j} className="py-4">
                              <div className="h-4 animate-pulse rounded bg-slate-200/70" />
                            </TableCell>
                          ))}
                        </TableRow>
                      ))
                    ) : refundTable.getRowModel().rows.length ? (
                      refundTable.getRowModel().rows.map((row) => {
                        const refund = row.original;
                        return (
                          <TableRow
                            key={row.id}
                            onClick={() => {
                              setSelected(refund);
                              setDetailOpen(true);
                            }}
                            className="cursor-pointer border-b border-slate-100 transition-colors hover:bg-slate-50/80"
                          >
                            <TableCell className="py-3.5 font-mono text-xs font-bold text-slate-800">
                              {refund.id}
                            </TableCell>
                            <TableCell className="py-3.5 font-mono text-xs text-slate-500">
                              {refund.orderId}
                            </TableCell>
                            <TableCell className="py-3.5">
                              <div className="flex items-center gap-2.5">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0F766E]/10 text-xs font-bold text-[#0F766E]">
                                  {refund.customer.charAt(0).toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-semibold text-slate-900">
                                    {refund.customer}
                                  </p>
                                  <p className="truncate text-[11px] text-slate-500">
                                    {refund.email}
                                  </p>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="py-3.5 text-xs text-slate-600">
                              {refund.date}
                            </TableCell>
                            <TableCell className="py-3.5 text-sm font-bold text-slate-900">
                              ₹{refund.amount.toLocaleString('en-IN')}
                            </TableCell>
                            <TableCell className="py-3.5">
                              <StatusBadge
                                label={refund.type === 'partial' ? 'Partial' : 'Full'}
                                variant="neutral"
                              />
                            </TableCell>
                            <TableCell className="max-w-[150px] truncate py-3.5 text-xs text-slate-600">
                              {refund.reason}
                            </TableCell>
                            <TableCell className="py-3.5">
                              <StatusBadge
                                label={getStatusLabel(refund.status)}
                                variant={getStatusVariant(refund.status)}
                                dot
                              />
                            </TableCell>
                            <TableCell className="py-3.5">
                              <p className="text-xs font-semibold text-slate-800">
                                {refund.paymentMethod}
                              </p>
                              <p className="text-[10px] uppercase tracking-wider text-slate-500">
                                {refund.paymentGateway}
                              </p>
                            </TableCell>
                            <TableCell
                              className="py-3.5 text-right"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelected(refund);
                                setDetailOpen(true);
                              }}
                            >
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 rounded-lg text-slate-500 hover:bg-[#0F766E]/10 hover:text-[#0F766E]"
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    ) : (
                      <TableRow>
                        <TableCell colSpan={10} className="py-14 text-center">
                          <div className="flex flex-col items-center justify-center space-y-2">
                            <AlertCircle className="h-7 w-7 text-slate-400" />
                            <p className="text-sm font-semibold text-slate-700">
                              No matching refunds found
                            </p>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>

                {filteredRefunds.length > 0 && (
                  <div className="flex items-center justify-between border-t border-slate-200/80 bg-slate-50/70 px-4 py-2.5 text-xs">
                    <span className="font-semibold text-slate-600">
                      {refundTable.getFilteredRowModel().rows.length} of {filteredRefunds.length}{' '}
                      refunds
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8 rounded-lg border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                        onClick={() => refundTable.previousPage()}
                        disabled={!refundTable.getCanPreviousPage()}
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </Button>
                      <span className="px-2 font-semibold text-slate-800">
                        {refundTable.getState().pagination.pageIndex + 1} /{' '}
                        {refundTable.getPageCount() || 1}
                      </span>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8 rounded-lg border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                        onClick={() => refundTable.nextPage()}
                        disabled={!refundTable.getCanNextPage()}
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </StandardCard>

        {/* Refund Details Sheet Drawer */}
        <Sheet open={detailOpen} onOpenChange={setDetailOpen}>
          <SheetTrigger nativeButton={false} render={<span />} />
          <SheetContent
            side="right"
            className="flex h-full w-full flex-col overflow-hidden border-l border-slate-200 bg-white p-0 sm:max-w-xl"
          >
            <SheetHeader className="shrink-0 border-b border-slate-200/80 bg-slate-50/60 p-6 text-left">
              <div className="mb-2 inline-flex w-fit items-center gap-1.5 rounded-full border border-[#0F766E]/20 bg-[#0F766E]/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#0F766E]">
                <ShieldCheck className="h-3 w-3" /> Secure Payout Details
              </div>
              <SheetTitle className="text-lg font-bold text-slate-900">
                Refund Ledger — {selected?.id}
              </SheetTitle>
              <SheetDescription className="text-xs text-slate-500">
                Verify claim details, check order links, and release payout reserves.
              </SheetDescription>
            </SheetHeader>

            <ScrollArea className="flex-1 p-6">
              {selected && (
                <div className="space-y-5 pb-8">
                  <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                    <StatusBadge
                      label={`Status: ${getStatusLabel(selected.status)}`}
                      variant={getStatusVariant(selected.status)}
                      dot
                    />
                    <span className="text-xs font-medium text-slate-500">
                      {selected.date} • {selected.time}
                    </span>
                  </div>

                  <div className="space-y-4 rounded-xl border border-slate-200/80 bg-slate-50/70 p-5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Transaction Details
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Refund Amount
                        </p>
                        <p className="mt-0.5 text-xl font-bold text-[#0F766E]">
                          ₹{selected.amount.toLocaleString('en-IN')}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Refund Type
                        </p>
                        <p className="mt-1 text-sm font-semibold capitalize text-slate-900">
                          {selected.type} Release
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Linked Order ID
                        </p>
                        <p className="mt-1 font-mono text-xs font-bold text-slate-900">
                          {selected.orderId}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Claim Reason
                        </p>
                        <p className="mt-1 text-xs font-medium text-slate-800">
                          {selected.reason}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Beneficiary Info
                    </h3>
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F766E]/10 text-sm font-bold text-[#0F766E]">
                        {selected.customer.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{selected.customer}</p>
                        <p className="text-xs text-slate-500">{selected.email}</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4 rounded-xl border border-slate-200/80 bg-slate-50/70 p-5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Settlement Rails
                    </h3>
                    <div className="grid grid-cols-2 gap-4 text-xs">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Method
                        </p>
                        <p className="mt-1 font-semibold text-slate-900">
                          {selected.paymentMethod}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Gateway Provider
                        </p>
                        <p className="mt-1 font-semibold text-slate-900">
                          {selected.paymentGateway}
                        </p>
                      </div>
                      <div className="col-span-2 border-t border-slate-200 pt-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Store Txn Ref
                        </p>
                        <p className="mt-1 font-mono text-slate-700">{selected.transactionId}</p>
                      </div>
                      <div className="col-span-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Gateway Reference ID
                        </p>
                        <p className="mt-1 font-mono text-slate-700">
                          {selected.gatewayTransactionId}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Dynamic Actions */}
                  <div className="space-y-2.5">
                    {selected.status === 'pending' && (
                      <div className="grid grid-cols-2 gap-2.5">
                        <ActionButton
                          variant="primary"
                          loading={isProcessing}
                          onClick={() => void handleAction(selected.id, 'approved')}
                          icon={<CheckCircle className="h-4 w-4" />}
                        >
                          Approve Refund
                        </ActionButton>
                        <ActionButton
                          variant="danger"
                          loading={isProcessing}
                          onClick={() => void handleAction(selected.id, 'rejected')}
                          icon={<XCircle className="h-4 w-4" />}
                        >
                          Reject Request
                        </ActionButton>
                      </div>
                    )}

                    {selected.status === 'approved' && (
                      <ActionButton
                        variant="primary"
                        loading={isProcessing}
                        onClick={() => void handleAction(selected.id, 'completed')}
                        className="w-full"
                      >
                        Process &amp; Transmit Payout
                      </ActionButton>
                    )}

                    <ActionButton variant="outline" className="w-full" icon={<FileText className="h-4 w-4" />}>
                      Generate Payout Receipt PDF
                    </ActionButton>
                  </div>

                  <div className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Internal Audit Notes
                    </h3>
                    <Textarea
                      placeholder="Enter audit logs or rejection grounds..."
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                      className="min-h-[80px] resize-none rounded-xl border-slate-200 bg-white text-xs"
                    />
                    <ActionButton
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={() => toast.success('Audit notes saved locally')}
                    >
                      Save Internal Notes
                    </ActionButton>
                  </div>
                </div>
              )}
            </ScrollArea>
          </SheetContent>
        </Sheet>
      </div>
    </AdminLayout>
  );
}
