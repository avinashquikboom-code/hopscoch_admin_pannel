'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { DataTable, type ColumnDef } from '@/components/ui/data-table';
import { AdminLayout } from '@/components/layout/admin-layout';
import { PageHeader, StatCard, ActionButton } from '@/components/ui/design-system';
import {
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  Edit2,
  Globe,
  Layers,
  Loader2,
  Mail,
  Phone,
  Plus,
  Power,
  RefreshCw,
  Search,
  Star,
  Trash2,
  X,
  XCircle,
} from '@/components/icons/fa-icons';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001';

interface Warehouse {
  id: number;
  name: string;
  code: string;
  address: string;
  city: string;
  state: string;
  country: string;
  pincode: string;
  phone: string;
  email: string;
  status: 'ACTIVE' | 'INACTIVE';
  isDefault: boolean;
  shiprocketPickupName?: string | null;
  createdAt: string;
  _count?: {
    inventory?: number;
    movements?: number;
  };
}

interface WarehouseFormState {
  name: string;
  code: string;
  address: string;
  city: string;
  state: string;
  country: string;
  pincode: string;
  phone: string;
  email: string;
  status: 'ACTIVE' | 'INACTIVE';
  isDefault: boolean;
  shiprocketPickupName: string;
}

type StatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

function createInitialForm(): WarehouseFormState {
  return {
    name: '',
    code: `WRH-${Math.floor(1000 + Math.random() * 9000)}`,
    address: '',
    city: '',
    state: '',
    country: 'India',
    pincode: '',
    phone: '',
    email: '',
    status: 'ACTIVE',
    isDefault: false,
    shiprocketPickupName: '',
  };
}

function authHeaders(): HeadersInit {
  if (typeof window === 'undefined') return {};
  const token = localStorage.getItem('token');
  return token
    ? { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
    : { 'Content-Type': 'application/json' };
}

async function smartFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const headers = { ...authHeaders(), ...(options.headers || {}) };
  let res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (res.status === 404) {
    let fallbackPath = path;
    if (path.startsWith('/api/admin/')) {
      fallbackPath = path.replace('/api/admin/', '/api/v1/admin/');
    } else if (path.startsWith('/api/v1/admin/')) {
      fallbackPath = path.replace('/api/v1/admin/', '/api/admin/');
    } else if (path.startsWith('/api/inventory/')) {
      fallbackPath = path.replace('/api/inventory/', '/api/v1/inventory/');
    } else if (path.startsWith('/api/v1/inventory/')) {
      fallbackPath = path.replace('/api/v1/inventory/', '/api/inventory/');
    }
    if (fallbackPath !== path) {
      res = await fetch(`${API_BASE}${fallbackPath}`, { ...options, headers });
    }
  }
  return res;
}

function parseWarehousesResponse(json: unknown): Warehouse[] {
  if (!json || typeof json !== 'object') return [];
  const data = (json as { data?: unknown }).data;
  if (Array.isArray(data)) return data as Warehouse[];
  if (data && typeof data === 'object' && Array.isArray((data as { warehouses?: unknown }).warehouses)) {
    return (data as { warehouses: Warehouse[] }).warehouses;
  }
  return [];
}

function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export default function WarehousesPage() {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Slide-over drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingWarehouse, setEditingWarehouse] = useState<Warehouse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<WarehouseFormState>(createInitialForm);

  // Action busy states
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [settingDefaultId, setSettingDefaultId] = useState<number | null>(null);

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<Warehouse | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchWarehouses = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    try {
      const res = await smartFetch('/api/admin/warehouses');
      const json: unknown = await res.json();
      if (!res.ok) {
        const msg =
          json && typeof json === 'object' && 'message' in json
            ? String((json as { message?: unknown }).message)
            : 'Failed to load warehouses';
        throw new Error(msg);
      }
      setWarehouses(parseWarehousesResponse(json));
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Failed to fetch warehouses'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadInitial() {
      try {
        const res = await smartFetch('/api/admin/warehouses');
        const json: unknown = await res.json();
        if (!res.ok) {
          const msg =
            json && typeof json === 'object' && 'message' in json
              ? String((json as { message?: unknown }).message)
              : 'Failed to load warehouses';
          throw new Error(msg);
        }
        if (!cancelled) {
          setWarehouses(parseWarehousesResponse(json));
        }
      } catch (err: unknown) {
        if (!cancelled) {
          toast.error(getErrorMessage(err, 'Failed to fetch warehouses'));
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

  const stats = useMemo(() => {
    const total = warehouses.length;
    const active = warehouses.filter((w) => w.status === 'ACTIVE').length;
    const inactive = total - active;
    const defaultHub = warehouses.find((w) => w.isDefault) || null;
    const totalInventoryItems = warehouses.reduce(
      (sum, w) => sum + (w._count?.inventory ?? 0),
      0
    );
    return { total, active, inactive, defaultHub, totalInventoryItems };
  }, [warehouses]);

  const filteredWarehouses = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return warehouses.filter((w) => {
      const matchesStatus = statusFilter === 'ALL' || w.status === statusFilter;
      if (!matchesStatus) return false;
      if (!query) return true;
      return (
        w.name.toLowerCase().includes(query) ||
        w.code.toLowerCase().includes(query) ||
        w.city.toLowerCase().includes(query) ||
        w.state.toLowerCase().includes(query) ||
        w.pincode.toLowerCase().includes(query) ||
        (w.shiprocketPickupName && w.shiprocketPickupName.toLowerCase().includes(query))
      );
    });
  }, [warehouses, statusFilter, searchQuery]);

  const openAddDrawer = () => {
    setEditingWarehouse(null);
    setForm(createInitialForm());
    setDrawerOpen(true);
  };

  const openEditDrawer = (wh: Warehouse) => {
    setEditingWarehouse(wh);
    setForm({
      name: wh.name || '',
      code: wh.code || '',
      address: wh.address || '',
      city: wh.city || '',
      state: wh.state || '',
      country: wh.country || 'India',
      pincode: wh.pincode || '',
      phone: wh.phone || '',
      email: wh.email || '',
      status: wh.status || 'ACTIVE',
      isDefault: Boolean(wh.isDefault),
      shiprocketPickupName: wh.shiprocketPickupName || '',
    });
    setDrawerOpen(true);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.name.trim()) {
      toast.error('Warehouse name is required');
      return;
    }
    if (!form.address.trim() || !form.city.trim() || !form.state.trim() || !form.pincode.trim()) {
      toast.error('Complete address, city, state, and pincode are required');
      return;
    }
    if (!form.phone.trim() || !form.email.trim()) {
      toast.error('Contact phone and email are required');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        name: form.name.trim(),
        code: form.code.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        country: form.country.trim() || 'India',
        pincode: form.pincode.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        shiprocketPickupName: form.shiprocketPickupName.trim() || null,
      };

      const isEdit = Boolean(editingWarehouse);
      const url = isEdit
        ? `/api/admin/warehouses/${editingWarehouse!.id}`
        : '/api/admin/warehouses';
      const method = isEdit ? 'PUT' : 'POST';

      const res = await smartFetch(url, {
        method,
        body: JSON.stringify(payload),
      });
      const json: unknown = await res.json();

      if (!res.ok) {
        const msg =
          json && typeof json === 'object' && 'message' in json
            ? String((json as { message?: unknown }).message)
            : `Failed to ${isEdit ? 'update' : 'create'} warehouse`;
        throw new Error(msg);
      }

      toast.success(
        isEdit ? 'Warehouse updated successfully' : 'Warehouse created successfully'
      );
      setDrawerOpen(false);
      await fetchWarehouses(true);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Failed to save warehouse'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (wh: Warehouse) => {
    const newStatus = wh.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    if (wh.isDefault && newStatus === 'INACTIVE') {
      toast.error('Cannot deactivate the default warehouse. Set another warehouse as default first.');
      return;
    }

    setTogglingId(wh.id);
    try {
      const res = await smartFetch(`/api/admin/warehouses/${wh.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });
      const json: unknown = await res.json();
      if (!res.ok) {
        const msg =
          json && typeof json === 'object' && 'message' in json
            ? String((json as { message?: unknown }).message)
            : 'Failed to update status';
        throw new Error(msg);
      }
      toast.success(`Warehouse marked ${newStatus.toLowerCase()}`);
      setWarehouses((prev) =>
        prev.map((item) => (item.id === wh.id ? { ...item, status: newStatus } : item))
      );
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Failed to toggle warehouse status'));
    } finally {
      setTogglingId(null);
    }
  };

  const handleSetDefault = async (wh: Warehouse) => {
    if (wh.isDefault) return;
    setSettingDefaultId(wh.id);
    try {
      let res = await smartFetch(`/api/admin/warehouses/${wh.id}`, {
        method: 'PUT',
        body: JSON.stringify({ isDefault: true, status: 'ACTIVE' }),
      });

      if (!res.ok && res.status === 404) {
        res = await smartFetch(`/api/inventory/warehouses/${wh.id}/set-default`, {
          method: 'POST',
        });
      }

      const json: unknown = await res.json();
      if (!res.ok) {
        const msg =
          json && typeof json === 'object' && 'message' in json
            ? String((json as { message?: unknown }).message)
            : 'Failed to set default warehouse';
        throw new Error(msg);
      }

      toast.success(`${wh.name} is now the default dispatch hub`);
      setWarehouses((prev) =>
        prev.map((item) => ({
          ...item,
          isDefault: item.id === wh.id,
          status: item.id === wh.id ? 'ACTIVE' : item.status,
        }))
      );
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Failed to update default warehouse'));
    } finally {
      setSettingDefaultId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    if (deleteTarget.isDefault) {
      toast.error('Cannot delete the default warehouse.');
      setDeleteTarget(null);
      return;
    }

    setDeleting(true);
    try {
      const res = await smartFetch(`/api/admin/warehouses/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      const json: unknown = await res.json();
      if (!res.ok) {
        const msg =
          json && typeof json === 'object' && 'message' in json
            ? String((json as { message?: unknown }).message)
            : 'Failed to delete warehouse';
        throw new Error(msg);
      }
      toast.success(`Warehouse "${deleteTarget.name}" removed`);
      setWarehouses((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Failed to delete warehouse'));
    } finally {
      setDeleting(false);
    }
  };

  const warehouseColumns: ColumnDef<Warehouse>[] = [
    {
      accessorKey: 'name',
      header: 'Warehouse',
      meta: { className: 'align-top' },
      cell: ({ row }) => {
        const wh = row.original;
        return (
          <div className="flex items-start gap-3">
            <div
              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                wh.isDefault ? 'bg-[#0F766E]/10 text-[#0F766E] ring-1 ring-[#0F766E]/20' : 'bg-slate-100 text-slate-600'
              }`}
            >
              <Building2 className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-slate-900">{wh.name}</span>
                {wh.isDefault && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#0F766E]/10 px-2 py-0.5 text-[11px] font-semibold text-[#0F766E]">
                    <Star className="h-3 w-3" />
                    Default
                  </span>
                )}
              </div>
              <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-700">{wh.code}</span>
                {typeof wh._count?.inventory === 'number' && <span>{wh._count.inventory} SKUs</span>}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      id: 'location',
      header: 'Location & Address',
      accessorFn: (wh) => `${wh.city}, ${wh.state}`,
      meta: { className: 'align-top whitespace-normal' },
      cell: ({ row }) => {
        const wh = row.original;
        return (
          <div className="max-w-[240px] space-y-0.5">
            <p className="font-medium text-slate-800">
              {wh.city}, {wh.state}
            </p>
            <p className="line-clamp-2 text-xs text-slate-500">{wh.address}</p>
            <p className="text-xs font-medium text-slate-600">
              {wh.country} — {wh.pincode}
            </p>
          </div>
        );
      },
    },
    {
      id: 'contact',
      header: 'Contact',
      enableSorting: false,
      meta: { className: 'align-top' },
      cell: ({ row }) => (
        <div className="space-y-1 text-xs text-slate-600">
          <div className="flex items-center gap-1.5">
            <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span>{row.original.phone}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="max-w-[180px] truncate">{row.original.email}</span>
          </div>
        </div>
      ),
    },
    {
      accessorKey: 'shiprocketPickupName',
      header: 'Shiprocket Pickup',
      meta: { className: 'align-top' },
      cell: ({ row }) =>
        row.original.shiprocketPickupName ? (
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700">
            <Globe className="h-3.5 w-3.5 text-[#0F766E]" />
            {row.original.shiprocketPickupName}
          </span>
        ) : (
          <span className="text-xs italic text-slate-400">Not linked</span>
        ),
    },
    {
      accessorKey: 'status',
      header: 'Status',
      meta: { className: 'align-top' },
      cell: ({ row }) => {
        const wh = row.original;
        const isBusyToggle = togglingId === wh.id;
        return (
          <button
            type="button"
            onClick={() => void handleToggleStatus(wh)}
            disabled={isBusyToggle}
            title={
              wh.isDefault
                ? 'Default warehouse must stay active'
                : `Click to mark ${wh.status === 'ACTIVE' ? 'Inactive' : 'Active'}`
            }
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors disabled:opacity-60 ${
              wh.status === 'ACTIVE'
                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {isBusyToggle ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : wh.status === 'ACTIVE' ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <XCircle className="h-3.5 w-3.5" />
            )}
            <span>{wh.status === 'ACTIVE' ? 'Active' : 'Inactive'}</span>
          </button>
        );
      },
    },
    {
      id: 'actions',
      header: 'Actions',
      meta: { align: 'right', className: 'align-top' },
      cell: ({ row }) => {
        const wh = row.original;
        const isBusyDefault = settingDefaultId === wh.id;
        return (
          <div className="inline-flex items-center justify-end gap-1.5">
            {!wh.isDefault && (
              <button
                type="button"
                onClick={() => void handleSetDefault(wh)}
                disabled={isBusyDefault}
                title="Set as Default Dispatch Hub"
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-[#0F766E]/40 hover:bg-[#0F766E]/5 hover:text-[#0F766E] disabled:opacity-50"
              >
                {isBusyDefault ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Star className="h-3.5 w-3.5" />}
                <span>Set Default</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => openEditDrawer(wh)}
              title="Edit warehouse"
              aria-label={`Edit ${wh.name}`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              <Edit2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setDeleteTarget(wh)}
              disabled={wh.isDefault}
              aria-label={`Delete ${wh.name}`}
              title={wh.isDefault ? 'Default warehouse cannot be deleted' : 'Delete warehouse'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-rose-600 transition-colors hover:border-rose-200 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6 pb-12">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Page Header */}
        <PageHeader
          titlePart1="Warehouse"
          titlePart2="Management"
          badgeText="Inventory Logistics"
          subtitle="Configure fulfillment hubs, Shiprocket pickup locations, and default dispatch routing."
          icon={<Building2 className="h-5 w-5" />}
          actions={
            <>
              <ActionButton
                variant="outline"
                onClick={() => void fetchWarehouses(true)}
                disabled={refreshing || loading}
                icon={<RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />}
              >
                Refresh
              </ActionButton>
              <ActionButton
                variant="primary"
                onClick={openAddDrawer}
                icon={<Plus className="h-4 w-4" />}
              >
                Add Warehouse
              </ActionButton>
            </>
          }
        />

        {/* KPI Summary Strip */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard
            tone="slate"
            label="Total Warehouses"
            value={`${stats.total} ${stats.total === 1 ? 'facility' : 'facilities'}`}
            subtitle={`${stats.totalInventoryItems.toLocaleString()} inventory SKU links across hubs`}
            icon={<Layers className="h-5 w-5" />}
            loading={loading}
          />
          <StatCard
            tone="emerald"
            label="Active Facilities"
            value={stats.active}
            subtitle={`${stats.total > 0 ? Math.round((stats.active / stats.total) * 100) : 0}% online • ${stats.inactive} inactive`}
            icon={<CheckCircle2 className="h-5 w-5" />}
            loading={loading}
          />
          <StatCard
            featured
            tone="teal"
            label="Default Dispatch Hub"
            value={stats.defaultHub ? stats.defaultHub.name : 'No default assigned'}
            subtitle={
              stats.defaultHub
                ? `${stats.defaultHub.city}, ${stats.defaultHub.state} • ${stats.defaultHub.code}`
                : 'Select a primary hub for automatic fulfillment'
            }
            icon={<Star className="h-5 w-5" />}
            loading={loading}
            className="sm:col-span-2 lg:col-span-1"
          />
        </div>

        {/* Filter & Search Toolbar */}
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs md:flex-row md:items-center md:justify-between">
          {/* Status Filter Tabs */}
          <div className="inline-flex w-full items-center gap-1 rounded-xl bg-slate-100/80 p-1 md:w-auto">
            {(
              [
                { key: 'ALL', label: 'All', count: stats.total },
                { key: 'ACTIVE', label: 'Active', count: stats.active },
                { key: 'INACTIVE', label: 'Inactive', count: stats.inactive },
              ] as const
            ).map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all md:flex-initial sm:text-sm ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                      active
                        ? 'bg-[#0F766E]/10 text-[#0F766E]'
                        : 'bg-slate-200/80 text-slate-600'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search Input */}
          <div className="relative w-full md:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, code, city, pincode..."
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#14B8A6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/20"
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

        {/* Warehouses Table Card */}
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          {loading ? (
            <div className="divide-y divide-slate-100 p-4 sm:p-6">
              {[1, 2, 3, 4].map((row) => (
                <div key={row} className="flex items-center justify-between gap-4 py-4">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 animate-pulse rounded-xl bg-slate-200/80" />
                    <div className="space-y-2">
                      <div className="h-4 w-40 animate-pulse rounded bg-slate-200/80" />
                      <div className="h-3 w-28 animate-pulse rounded bg-slate-100" />
                    </div>
                  </div>
                  <div className="hidden h-4 w-48 animate-pulse rounded bg-slate-100 md:block" />
                  <div className="h-6 w-20 animate-pulse rounded-full bg-slate-100" />
                </div>
              ))}
            </div>
          ) : filteredWarehouses.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <Building2 className="h-7 w-7" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900">
                {warehouses.length === 0
                  ? 'No warehouses configured yet'
                  : 'No matching warehouses'}
              </h3>
              <p className="mt-1 max-w-sm text-sm text-slate-500">
                {warehouses.length === 0
                  ? 'Add your first fulfillment center to track stock levels and enable Shiprocket pickups.'
                  : 'Try adjusting your search query or switching the status filter tab.'}
              </p>
              {warehouses.length === 0 ? (
                <button
                  type="button"
                  onClick={openAddDrawer}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#0D655E]"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add First Warehouse</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setStatusFilter('ALL');
                  }}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Reset filters
                </button>
              )}
            </div>
          ) : (
            <DataTable
              columns={warehouseColumns}
              data={filteredWarehouses}
              pageSize={20}
              noun="warehouses"
              className="min-w-[820px]"
              getRowId={(wh) => String(wh.id)}
              rowClassName={(wh) => (wh.isDefault ? 'bg-[#0F766E]/[0.025]' : undefined)}
            />
          )}
        </div>
      </div>

      {/* Right-Side Add / Edit Warehouse Drawer */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent
          side="right"
          className="flex w-full flex-col gap-0 border-l border-slate-200 bg-white p-0 sm:max-w-lg"
        >
          <SheetHeader className="border-b border-slate-200/80 px-6 py-5 text-left">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F766E]/10 text-[#0F766E]">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <SheetTitle className="text-lg font-bold text-slate-900">
                  {editingWarehouse ? 'Edit Warehouse' : 'Add New Warehouse'}
                </SheetTitle>
                <SheetDescription className="text-xs text-slate-500">
                  {editingWarehouse
                    ? `Updating details for ${editingWarehouse.name}`
                    : 'Register a fulfillment center and pickup location.'}
                </SheetDescription>
              </div>
            </div>
          </SheetHeader>

          <form onSubmit={handleSubmitForm} className="flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              {/* Basic Information */}
              <div className="space-y-4">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Facility Identity
                </h4>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Warehouse Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="e.g. Mumbai Central Hub"
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#14B8A6] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/20"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Code
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={form.code}
                      className="h-10 w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs font-semibold text-slate-600"
                    />
                  </div>
                </div>
              </div>

              {/* Address Details */}
              <div className="space-y-4 border-t border-slate-100 pt-4">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Location &amp; Address
                </h4>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Street Address <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="Plot No, Industrial Estate, Landmark..."
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#14B8A6] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/20"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      City <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      placeholder="Mumbai"
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#14B8A6] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/20"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      State <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={form.state}
                      onChange={(e) => setForm({ ...form, state: e.target.value })}
                      placeholder="Maharashtra"
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#14B8A6] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/20"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Pincode <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={form.pincode}
                      onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                      placeholder="400001"
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#14B8A6] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/20"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Country
                    </label>
                    <input
                      type="text"
                      value={form.country}
                      onChange={(e) => setForm({ ...form, country: e.target.value })}
                      placeholder="India"
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#14B8A6] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/20"
                    />
                  </div>
                </div>
              </div>

              {/* Contact & Logistics */}
              <div className="space-y-4 border-t border-slate-100 pt-4">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Contact &amp; Shipping Integration
                </h4>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Contact Phone <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#14B8A6] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/20"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Contact Email <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="warehouse@company.com"
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#14B8A6] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/20"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Shiprocket Pickup Location Name
                  </label>
                  <input
                    type="text"
                    value={form.shiprocketPickupName}
                    onChange={(e) =>
                      setForm({ ...form, shiprocketPickupName: e.target.value })
                    }
                    placeholder="Exact pickup nickname from Shiprocket dashboard"
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#14B8A6] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/20"
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    Used when generating AWB &amp; pickup schedules via Shiprocket.
                  </p>
                </div>
              </div>

              {/* Operational Settings */}
              <div className="space-y-3 border-t border-slate-100 pt-4">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Operational Settings
                </h4>

                <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Power className="h-4 w-4 text-slate-500" />
                    <div>
                      <p className="text-sm font-semibold text-slate-800">Facility Status</p>
                      <p className="text-xs text-slate-500">
                        Active warehouses can receive and fulfill orders
                      </p>
                    </div>
                  </div>
                  <select
                    value={form.status}
                    disabled={form.isDefault}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as 'ACTIVE' | 'INACTIVE',
                      })
                    }
                    className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-800 focus:border-[#14B8A6] focus:outline-none disabled:opacity-60"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                  </select>
                </div>

                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 transition-colors hover:bg-slate-100/70">
                  <div className="flex items-center gap-3">
                    <Star className="h-4 w-4 text-[#0F766E]" />
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        Set as Default Warehouse
                      </p>
                      <p className="text-xs text-slate-500">
                        Automatically selected for new orders and pickups
                      </p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={form.isDefault}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        isDefault: e.target.checked,
                        status: e.target.checked ? 'ACTIVE' : form.status,
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 accent-[#0F766E]"
                  />
                </label>
              </div>
            </div>

            {/* Sticky Drawer Footer */}
            <div className="flex items-center justify-end gap-3 border-t border-slate-200/80 bg-slate-50/70 px-6 py-4">
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                disabled={submitting}
                className="inline-flex h-10 items-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#0F766E] px-5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#0D655E] disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" />
                    <span>{editingWarehouse ? 'Save Changes' : 'Create Warehouse'}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </SheetContent>
      </Sheet>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-bold text-slate-900">Delete Warehouse</h3>
                <p className="mt-1.5 text-sm text-slate-600">
                  Are you sure you want to remove{' '}
                  <span className="font-semibold text-slate-900">{deleteTarget.name}</span> (
                  <span className="font-mono text-xs">{deleteTarget.code}</span>)? This action
                  cannot be undone.
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="inline-flex h-9 items-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleDelete()}
                disabled={deleting}
                className="inline-flex h-9 items-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {deleting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4" />
                    <span>Delete</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    </AdminLayout>
  );
}
