'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { API_BASE } from '@/lib/api';
import { StatusBadge, type StatusBadgeVariant } from '@/components/ui/design-system';
import { DataTable, type ColumnDef } from '@/components/ui/data-table';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { toast } from '@/components/ui/toast';
import { cn } from '@/lib/utils';
import {
  ShippingPage,
  StatGrid,
  StatTile,
  Panel,
  LButton,
  SearchInput,
  EmptyState,
  Notice,
} from '@/components/shipping/shipping-ui';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  MapPin,
  Package,
  RefreshCw,
  Truck,
  Hash,
} from '@/components/icons/fa-icons';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

interface RawShipmentOrder {
  id: number | string;
  orderNumber?: string;
  status?: string;
  created_at?: string;
  createdAt?: string;
  invoiceUrl?: string;
  user?: { firstName?: string; lastName?: string };
  address?: { city?: string };
  shipment?: {
    shipmentId?: string;
    courier?: string;
    awb?: string;
    status?: string;
    labelUrl?: string;
    invoiceUrl?: string;
  };
}

interface NormalizedShipment {
  id: number | string;
  shipment_id: string;
  orderId: number;
  orderNumber: string;
  customer: string;
  courier: string;
  awb: string;
  status: string;
  date: string;
  city: string;
  labelUrl: string;
  invoiceUrl: string;
}

interface ShippingStats {
  pending: number;
  inTransit: number;
  delivered: number;
  rto: number;
  returns: number;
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

function normalizeShipment(raw: RawShipmentOrder): NormalizedShipment {
  const shipment = raw.shipment || {};
  const rawDate = raw.created_at || raw.createdAt;
  return {
    id: raw.id || `ORD-${raw.id}`,
    shipment_id: shipment.shipmentId || '',
    orderId: Number(raw.id),
    orderNumber: raw.orderNumber || String(raw.id),
    customer: `${raw.user?.firstName || ''} ${raw.user?.lastName || ''}`.trim() || 'Customer',
    courier: shipment.courier || 'Not assigned',
    awb: shipment.awb || '',
    status: (shipment.status || raw.status || 'PENDING').toUpperCase(),
    date: rawDate ? new Date(rawDate).toLocaleDateString('en-CA') : '—',
    // Previously defaulted to "Mumbai", which mislabelled orders with no address.
    city: raw.address?.city || 'Unknown',
    labelUrl: shipment.labelUrl || '',
    invoiceUrl: shipment.invoiceUrl || raw.invoiceUrl || '',
  };
}

function getStatusVariant(status: string): StatusBadgeVariant {
  switch (status.toUpperCase()) {
    case 'DELIVERED':
    case 'COMPLETED':
      return 'success';
    case 'SHIPPED':
    case 'IN_TRANSIT':
    case 'OUT_FOR_DELIVERY':
    case 'AWB_ASSIGNED':
    case 'CREATED':
    case 'PROCESSING':
      return 'info';
    case 'PENDING':
    case 'CONFIRMED':
      return 'warning';
    case 'CANCELLED':
    case 'RTO':
      return 'danger';
    default:
      return 'neutral';
  }
}

const docUrl = (u: string) => (u.startsWith('http') ? u : `${API_BASE}${u}`);
const isClosed = (s: NormalizedShipment) => ['DELIVERED', 'COMPLETED', 'CANCELLED', 'RTO'].includes(s.status);

type Filter = 'ALL' | 'NO_SHIPMENT' | 'NO_AWB' | 'PENDING' | 'PROCESSING' | 'AWB_ASSIGNED' | 'SHIPPED' | 'DELIVERED';

const tooltipStyle = {
  backgroundColor: '#FFFFFF',
  border: '1px solid #E2E8F0',
  borderRadius: '0.75rem',
  fontSize: '12px',
};

export default function ShippingDashboardPage() {
  const [shipmentsList, setShipmentsList] = useState<NormalizedShipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('ALL');
  const [selectedShipment, setSelectedShipment] = useState<NormalizedShipment | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [activeSlice, setActiveSlice] = useState<number | undefined>(undefined);
  const [stats, setStats] = useState<ShippingStats>({ pending: 0, inTransit: 0, delivered: 0, rto: 0, returns: 0, total: 0 });

  const fetchAll = useCallback(async (isRefresh = false): Promise<NormalizedShipment[]> => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const [statsRes, listRes] = await Promise.all([
        fetch(`${API_BASE}/api/v1/admin/shipping/dashboard`, { headers: authHeaders() }),
        fetch(`${API_BASE}/api/v1/admin/shipping/all`, { headers: authHeaders() }),
      ]);

      const statsJson: unknown = await statsRes.json().catch(() => ({}));
      if (statsRes.ok && statsJson && typeof statsJson === 'object' && 'data' in statsJson) {
        const d = (statsJson as { data?: Partial<ShippingStats> }).data;
        if (d) {
          setStats({
            pending: Number(d.pending) || 0,
            inTransit: Number(d.inTransit) || 0,
            delivered: Number(d.delivered) || 0,
            rto: Number(d.rto) || 0,
            returns: Number(d.returns) || 0,
            total: Number(d.total) || 0,
          });
        }
      }

      const listJson: unknown = await listRes.json().catch(() => ({}));
      if (!listRes.ok) {
        const msg =
          listJson && typeof listJson === 'object' && 'message' in listJson
            ? String((listJson as { message?: unknown }).message)
            : 'Failed to load shipments';
        throw new Error(msg);
      }

      const rawList =
        listJson &&
        typeof listJson === 'object' &&
        'data' in listJson &&
        Array.isArray((listJson as { data?: { shipments?: unknown } }).data?.shipments)
          ? (listJson as { data: { shipments: RawShipmentOrder[] } }).data.shipments
          : [];
      const normalized = rawList.map(normalizeShipment);
      setShipmentsList(normalized);
      return normalized;
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to load shipping dashboard'));
      return [];
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchAll();
  }, [fetchAll]);

  // ── Derived data ───────────────────────────────────────────────────────────
  const statusPieData = useMemo(
    () => [
      { name: 'Delivered', value: stats.delivered, color: '#0F766E' },
      { name: 'In transit', value: stats.inTransit, color: '#0284C7' },
      { name: 'Pending', value: stats.pending, color: '#F59E0B' },
      { name: 'RTO / returns', value: stats.rto + stats.returns, color: '#F43F5E' },
    ],
    [stats]
  );
  const statusPieTotal = statusPieData.reduce((s, d) => s + d.value, 0);
  const pieSlices = statusPieTotal > 0 ? statusPieData.filter((d) => d.value > 0) : [{ name: 'None', value: 1, color: '#E2E8F0' }];
  const hoveredSlice = activeSlice != null && statusPieTotal > 0 ? pieSlices[activeSlice] : undefined;

  const courierBarData = useMemo(() => {
    const counts: Record<string, number> = {};
    shipmentsList.forEach((s) => {
      counts[s.courier] = (counts[s.courier] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, count]) => ({ name: name.slice(0, 14), count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [shipmentsList]);

  const cityData = useMemo(() => {
    const counts: Record<string, number> = {};
    shipmentsList.forEach((s) => {
      counts[s.city] = (counts[s.city] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([city, shipments]) => ({ city, shipments }))
      .sort((a, b) => b.shipments - a.shipments)
      .slice(0, 6);
  }, [shipmentsList]);
  const cityMax = Math.max(1, ...cityData.map((c) => c.shipments));

  const needsShipment = shipmentsList.filter((s) => !isClosed(s) && !s.shipment_id).length;
  const needsAwb = shipmentsList.filter((s) => !isClosed(s) && s.shipment_id && !s.awb).length;

  const filteredShipments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return shipmentsList.filter((s) => {
      const matches =
        filter === 'ALL'
          ? true
          : filter === 'NO_SHIPMENT'
          ? !isClosed(s) && !s.shipment_id
          : filter === 'NO_AWB'
          ? !isClosed(s) && !!s.shipment_id && !s.awb
          : s.status === filter;
      if (!matches) return false;
      if (!q) return true;
      return (
        s.customer.toLowerCase().includes(q) ||
        String(s.id).toLowerCase().includes(q) ||
        s.courier.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q) ||
        s.status.toLowerCase().includes(q) ||
        s.awb.toLowerCase().includes(q)
      );
    });
  }, [shipmentsList, searchQuery, filter]);

  const columns: ColumnDef<NormalizedShipment>[] = [
    {
      accessorKey: 'id',
      header: 'Order',
      cell: ({ row }) => (
        <div>
          <p className="font-mono text-xs font-bold text-foreground">#{row.original.orderNumber}</p>
          <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <Calendar className="h-3 w-3" />
            {row.original.date}
          </p>
        </div>
      ),
    },
    {
      accessorKey: 'customer',
      header: 'Customer',
      cell: ({ row }) => (
        <div>
          <p className="text-sm font-medium text-foreground">{row.original.customer}</p>
          <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <MapPin className="h-3 w-3" />
            {row.original.city}
          </p>
        </div>
      ),
    },
    {
      accessorKey: 'courier',
      header: 'Courier',
      cell: ({ row }) => (
        <span className={cn('text-xs', row.original.courier === 'Not assigned' ? 'text-muted-foreground' : 'font-medium text-foreground')}>
          {row.original.courier}
        </span>
      ),
    },
    {
      accessorKey: 'awb',
      header: 'AWB',
      cell: ({ row }) =>
        row.original.awb ? (
          <span className="font-mono text-xs text-foreground">{row.original.awb}</span>
        ) : row.original.shipment_id ? (
          <span className="text-xs text-amber-600">Needs AWB</span>
        ) : (
          <span className="text-xs text-muted-foreground">No shipment</span>
        ),
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => <StatusBadge label={row.original.status.replace(/_/g, ' ')} variant={getStatusVariant(row.original.status)} dot />,
    },
  ];

  const handleShipmentAction = async (action: string, orderId: number) => {
    setActionLoading(action);
    try {
      const res = await fetch(`${API_BASE}/api/v1/admin/shipping/${action}`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ orderId }),
      });
      const data: unknown = await res.json().catch(() => ({}));
      if (res.ok) {
        toast.success(`${action.toUpperCase()} action processed successfully.`);
        const payload =
          data && typeof data === 'object' && 'data' in data
            ? (data as { data?: { invoiceUrl?: string; invoice_url?: string; labelUrl?: string } }).data
            : undefined;
        const url = payload?.invoiceUrl || payload?.invoice_url || payload?.labelUrl;
        if (url) window.open(docUrl(url), '_blank');

        const updatedList = await fetchAll(true);
        if (selectedShipment) {
          const updatedSelected = updatedList.find((s) => s.orderId === orderId);
          if (updatedSelected) setSelectedShipment(updatedSelected);
        }
      } else {
        const msg =
          data && typeof data === 'object' && 'message' in data
            ? String((data as { message?: unknown }).message)
            : `Action ${action} failed.`;
        toast.error(msg);
      }
    } catch (err: unknown) {
      toast.error(`Error: ${getErrorMessage(err, 'Unknown error')}`);
    } finally {
      setActionLoading(null);
    }
  };

  const handleExportCsv = () => {
    if (filteredShipments.length === 0) {
      toast.error('No shipments to export');
      return;
    }
    const headers = ['Order ID', 'Shipment Ref', 'Customer', 'City', 'Courier', 'AWB', 'Date', 'Status'];
    const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = filteredShipments.map((s) =>
      [s.id, s.shipment_id || 'Not Created', s.customer, s.city, s.courier, s.awb || '-', s.date, s.status].map(escape).join(',')
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shipments_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filteredShipments.length} shipments`);
  };

  const filters: { key: Filter; label: string; count?: number; warn?: boolean }[] = [
    { key: 'ALL', label: 'All', count: shipmentsList.length },
    { key: 'NO_SHIPMENT', label: 'Needs shipment', count: needsShipment, warn: needsShipment > 0 },
    { key: 'NO_AWB', label: 'Needs AWB', count: needsAwb, warn: needsAwb > 0 },
    { key: 'PROCESSING', label: 'Processing' },
    { key: 'AWB_ASSIGNED', label: 'AWB assigned' },
    { key: 'SHIPPED', label: 'Shipped' },
    { key: 'DELIVERED', label: 'Delivered' },
  ];

  // Fulfilment steps for the side sheet
  const sel = selectedShipment;
  const steps = sel
    ? [
        { label: 'Shipment created', done: !!sel.shipment_id, detail: sel.shipment_id || 'Not yet' },
        { label: 'AWB assigned', done: !!sel.awb, detail: sel.awb || 'Not yet' },
        {
          label: 'Picked up / in transit',
          done: ['SHIPPED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(sel.status),
          detail: sel.courier,
        },
        { label: 'Delivered', done: sel.status === 'DELIVERED', detail: sel.status === 'DELIVERED' ? 'Completed' : 'Not yet' },
      ]
    : [];

  return (
    <ShippingPage
      title="Shipping"
      accent="Dashboard"
      subtitle="Outgoing shipments, what needs action, and where parcels are going."
      actions={
        <>
          <LButton variant="secondary" onClick={() => void fetchAll(true)} disabled={refreshing || loading}>
            <RefreshCw className={cn('h-3.5 w-3.5', refreshing && 'animate-spin')} /> Refresh
          </LButton>
          <LButton onClick={handleExportCsv} disabled={loading || filteredShipments.length === 0}>
            <Download className="h-3.5 w-3.5" /> Export CSV
          </LButton>
        </>
      }
    >
      {error && <Notice message={{ type: 'error', text: error }} />}

      <StatGrid>
        <StatTile label="Total shipments" value={stats.total.toLocaleString()} sub="All logistics orders" icon={Truck} tone="slate" loading={loading} />
        <StatTile label="Pending dispatch" value={stats.pending.toLocaleString()} sub="Awaiting AWB or pickup" icon={Clock} tone="amber" loading={loading} delay={0.05} />
        <StatTile label="In transit" value={stats.inTransit.toLocaleString()} sub="With the courier" icon={Package} tone="cyan" loading={loading} delay={0.1} />
        <StatTile
          label="Delivered"
          value={stats.delivered.toLocaleString()}
          sub={`${stats.rto + stats.returns} RTO / returns`}
          icon={CheckCircle2}
          tone="teal"
          loading={loading}
          delay={0.15}
        />
      </StatGrid>

      {/* Action needed */}
      {!loading && (needsShipment > 0 || needsAwb > 0) && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 sm:flex-row sm:items-center"
        >
          <div className="flex items-center gap-2.5">
            <span className="rounded-lg bg-amber-500/15 p-2 text-amber-600">
              <AlertCircle className="h-4 w-4" />
            </span>
            <p className="text-sm font-medium text-foreground">Shipments waiting on you</p>
          </div>
          <div className="flex flex-wrap gap-2 sm:ml-auto">
            {needsShipment > 0 && (
              <LButton size="sm" variant="secondary" onClick={() => setFilter('NO_SHIPMENT')}>
                {needsShipment} need a shipment
              </LButton>
            )}
            {needsAwb > 0 && (
              <LButton size="sm" variant="secondary" onClick={() => setFilter('NO_AWB')}>
                {needsAwb} need an AWB
              </LButton>
            )}
          </div>
        </motion.div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Status donut */}
        <Panel title="Status mix" description="Shipments by delivery stage" className="lg:col-span-4" delay={0.05}>
          <div className="relative mx-auto h-[190px] w-full max-w-[220px]">
            {loading ? (
              <div className="h-full w-full animate-pulse rounded-full bg-muted" />
            ) : (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieSlices}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={58}
                      outerRadius={84}
                      startAngle={90}
                      endAngle={-270}
                      paddingAngle={pieSlices.length > 1 ? 3 : 0}
                      cornerRadius={6}
                      stroke="none"
                      animationBegin={150}
                      animationDuration={1000}
                      onMouseEnter={(_, i) => setActiveSlice(i)}
                      onMouseLeave={() => setActiveSlice(undefined)}
                    >
                      {pieSlices.map((d, i) => (
                        <Cell
                          key={d.name}
                          fill={d.color}
                          className="cursor-pointer outline-none transition-opacity"
                          opacity={activeSlice == null || activeSlice === i ? 1 : 0.35}
                        />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold text-foreground tabular-nums">
                    {hoveredSlice ? hoveredSlice.value : statusPieTotal}
                  </span>
                  <span className="text-[11px] text-muted-foreground">{hoveredSlice ? hoveredSlice.name : 'Shipments'}</span>
                </div>
              </>
            )}
          </div>
          <ul className="mt-4 grid grid-cols-2 gap-2 text-xs">
            {statusPieData.map((s) => (
              <li key={s.name} className="flex items-center justify-between rounded-lg bg-muted/50 px-2.5 py-1.5">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                  {s.name}
                </span>
                <span className="font-semibold text-foreground tabular-nums">{s.value}</span>
              </li>
            ))}
          </ul>
        </Panel>

        {/* Couriers */}
        <Panel title="Couriers" description="Shipments per courier partner" className="lg:col-span-4" delay={0.1}>
          {courierBarData.length === 0 ? (
            <EmptyState icon={Truck} title="No courier data yet" />
          ) : (
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={courierBarData} margin={{ top: 8, right: 4, left: -20, bottom: 0 }}>
                  <CartesianGrid stroke="#EEF2F6" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: '#64748B', fontSize: 11 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fill: '#94A3B8', fontSize: 10 }} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip cursor={{ fill: 'rgba(15,118,110,0.06)' }} contentStyle={tooltipStyle} />
                  <Bar dataKey="count" name="Shipments" fill="#0F766E" radius={[6, 6, 0, 0]} animationDuration={900} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>

        {/* Cities */}
        <Panel title="Top destinations" description="Cities receiving the most parcels" className="lg:col-span-4" delay={0.15}>
          {cityData.length === 0 ? (
            <EmptyState icon={MapPin} title="No destination data yet" />
          ) : (
            <ul className="space-y-3">
              {cityData.map((c, i) => (
                <li key={c.city}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 font-medium text-foreground">
                      <MapPin className="h-3 w-3 text-muted-foreground" />
                      {c.city}
                    </span>
                    <span className="tabular-nums text-muted-foreground">{c.shipments}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(c.shipments / cityMax) * 100}%` }}
                      transition={{ duration: 0.7, delay: 0.2 + i * 0.06, ease: 'easeOut' }}
                      className="h-full rounded-full bg-teal-600"
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {/* Ledger */}
      <Panel
        title="Shipments"
        description="Click a row to create a shipment, assign an AWB, schedule pickup or download documents"
        icon={Truck}
        flush
        delay={0.2}
        actions={<SearchInput value={searchQuery} onChange={setSearchQuery} placeholder="Order, customer, city, AWB…" />}
      >
        <div className="flex gap-1.5 overflow-x-auto border-b border-border/60 px-5 py-3 [scrollbar-width:none]">
          {filters.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={cn(
                'flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors',
                filter === f.key
                  ? 'border-teal-700 bg-teal-700 text-white'
                  : 'border-border/70 text-muted-foreground hover:text-foreground'
              )}
            >
              {f.label}
              {f.count != null && (
                <span
                  className={cn(
                    'rounded-full px-1.5 text-[10px] tabular-nums',
                    filter === f.key ? 'bg-white/20' : f.warn ? 'bg-amber-500/15 text-amber-700' : 'bg-muted'
                  )}
                >
                  {f.count}
                </span>
              )}
            </button>
          ))}
        </div>
        <DataTable
          columns={columns}
          data={filteredShipments}
          loading={loading}
          pageSize={10}
          noun="shipments"
          className="min-w-[760px]"
          getRowId={(s) => String(s.id)}
          onRowClick={setSelectedShipment}
          empty={<EmptyState icon={Package} title="No shipments found" hint="Try a different filter or search." />}
        />
      </Panel>

      {/* Shipment sheet */}
      <Sheet open={sel !== null} onOpenChange={(open) => !open && setSelectedShipment(null)}>
        <SheetContent side="right" className="flex h-full w-full flex-col gap-0 overflow-y-auto border-l border-border/60 bg-card p-0 sm:max-w-lg">
          {sel && (
            <>
              <SheetHeader className="space-y-0 border-b border-border/60 p-5 pr-12 text-left">
                <div className="flex items-center gap-2.5">
                  <span className="rounded-xl bg-teal-700 p-2.5 text-white">
                    <Truck className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <SheetTitle className="flex items-center gap-2 text-base font-semibold text-foreground">
                      Order #{sel.orderNumber}
                      <StatusBadge label={sel.status.replace(/_/g, ' ')} variant={getStatusVariant(sel.status)} dot />
                    </SheetTitle>
                    <SheetDescription className="mt-0.5 truncate text-xs text-muted-foreground">
                      {sel.customer} · {sel.city} · {sel.date}
                    </SheetDescription>
                  </div>
                </div>
              </SheetHeader>

              <div className="flex-1 space-y-6 p-5">
                {/* Progress */}
                <section>
                  <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Progress</h3>
                  <ol className="relative space-y-4 border-l border-border pl-5">
                    {steps.map((s, i) => (
                      <motion.li
                        key={s.label}
                        initial={{ opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.06 }}
                        className="relative"
                      >
                        <span
                          className={cn(
                            'absolute -left-[27px] top-0.5 flex h-4 w-4 items-center justify-center rounded-full border-2',
                            s.done ? 'border-teal-600 bg-teal-600' : 'border-border bg-card'
                          )}
                        >
                          {s.done && <CheckCircle2 className="h-2.5 w-2.5 text-white" />}
                        </span>
                        <p className={cn('text-sm font-medium', s.done ? 'text-foreground' : 'text-muted-foreground')}>{s.label}</p>
                        <p className="font-mono text-[11px] text-muted-foreground">{s.detail}</p>
                      </motion.li>
                    ))}
                  </ol>
                </section>

                {/* Details */}
                <section className="grid grid-cols-2 gap-3">
                  {[
                    { label: 'Shipment ID', value: sel.shipment_id || 'Not created', icon: Hash },
                    { label: 'AWB', value: sel.awb || 'Not assigned', icon: Package },
                    { label: 'Courier', value: sel.courier, icon: Truck },
                    { label: 'Destination', value: sel.city, icon: MapPin },
                  ].map((d) => (
                    <div key={d.label} className="rounded-xl border border-border/60 p-3">
                      <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                        <d.icon className="h-3 w-3" />
                        {d.label}
                      </p>
                      <p className="mt-1 truncate font-mono text-sm font-medium text-foreground">{d.value}</p>
                    </div>
                  ))}
                </section>

                {/* Actions */}
                <section>
                  <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Next step</h3>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {!sel.shipment_id && (
                      <LButton className="sm:col-span-2" disabled={!!actionLoading} onClick={() => void handleShipmentAction('create', sel.orderId)}>
                        {actionLoading === 'create' ? 'Creating…' : 'Create shipment'}
                      </LButton>
                    )}
                    {sel.shipment_id && !sel.awb && (
                      <LButton className="sm:col-span-2" disabled={!!actionLoading} onClick={() => void handleShipmentAction('awb', sel.orderId)}>
                        {actionLoading === 'awb' ? 'Generating…' : 'Generate AWB'}
                      </LButton>
                    )}
                    {sel.awb && (
                      <>
                        <LButton disabled={!!actionLoading} onClick={() => void handleShipmentAction('pickup', sel.orderId)}>
                          {actionLoading === 'pickup' ? 'Scheduling…' : 'Schedule pickup'}
                        </LButton>
                        <LButton
                          variant="danger"
                          disabled={!!actionLoading}
                          onClick={() => {
                            if (confirm(`Cancel the shipment for order #${sel.orderNumber}?`)) {
                              void handleShipmentAction('cancel', sel.orderId);
                            }
                          }}
                        >
                          {actionLoading === 'cancel' ? 'Cancelling…' : 'Cancel shipment'}
                        </LButton>
                      </>
                    )}
                  </div>
                </section>

                {sel.shipment_id && (
                  <section>
                    <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Documents</h3>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <LButton variant="secondary" disabled={!!actionLoading} onClick={() => void handleShipmentAction('label', sel.orderId)}>
                        <FileText className="h-3.5 w-3.5" /> {actionLoading === 'label' ? 'Generating…' : 'Generate label'}
                      </LButton>
                      <LButton variant="secondary" disabled={!!actionLoading} onClick={() => void handleShipmentAction('invoice', sel.orderId)}>
                        <FileText className="h-3.5 w-3.5" /> {actionLoading === 'invoice' ? 'Generating…' : 'Generate invoice'}
                      </LButton>
                    </div>
                    {(sel.labelUrl || sel.invoiceUrl) && (
                      <div className="mt-3 space-y-1.5 rounded-xl bg-muted/50 p-3">
                        {sel.labelUrl && (
                          <a href={docUrl(sel.labelUrl)} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-300">
                            <Download className="h-3.5 w-3.5" /> Download shipping label
                          </a>
                        )}
                        {sel.invoiceUrl && (
                          <a href={docUrl(sel.invoiceUrl)} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-300">
                            <Download className="h-3.5 w-3.5" /> Download customer invoice
                          </a>
                        )}
                      </div>
                    )}
                  </section>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </ShippingPage>
  );
}
