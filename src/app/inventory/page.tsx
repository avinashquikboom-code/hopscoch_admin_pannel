'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import { API_BASE } from '@/lib/api';
import { AdminLayout } from '@/components/layout/admin-layout';
import { PageHeader } from '@/components/layout/page-header';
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
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  ColumnDef,
  SortingState,
} from '@tanstack/react-table';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Search,
  AlertTriangle,
  RefreshCw,
  Package,
  CheckCircle2,
  MapPin,
  Hash,
  Plus,
  Sparkles,
  Sliders,
  Settings,
  Trash2,
  Edit,
  Save,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  XCircle,
} from '@/components/icons/fa-icons';
import { toast } from '@/components/ui/toast';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';

interface InventoryItem {
  id: string;
  variantId?: string | number;
  warehouseId?: string | number;
  sku: string;
  name: string;
  color: string | null;
  size: string | null;
  category: string;
  stock: number;
  minStock: number;
  location: string;
  description: string;
}

type StockFilter = 'all' | 'in_stock' | 'low_stock' | 'out_of_stock';

function authHeaders(): HeadersInit {
  const token =
    typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalizeInventory(raw: any): InventoryItem {
  const variant = raw.variant;
  const product = variant?.product;
  const category = product?.category;
  const warehouse = raw.warehouse;

  const productName =
    raw.name || raw.productName || product?.name || variant?.name || 'Item';
  const color = variant?.color;
  const size = variant?.size;
  const variantParts = [
    color && color !== 'Default' ? color : null,
    size && size !== 'One Size' ? size : null,
  ].filter(Boolean) as string[];
  const displayName =
    variantParts.length > 0
      ? `${productName} · ${variantParts.join(' / ')}`
      : productName;

  return {
    id: String(raw.id || raw._id || Math.random()),
    variantId: raw.variantId || variant?.id,
    warehouseId: raw.warehouseId || warehouse?.id,
    sku:
      raw.sku ||
      variant?.sku ||
      `INV-${String(raw.id || '').slice(0, 6) || '000'}`,
    name: displayName,
    color: color || null,
    size: size || null,
    category: raw.category || category?.name || 'General',
    stock: Number(
      raw.availableStock ?? raw.stock ?? raw.quantity ?? raw.quantityOnHand ?? 0
    ),
    minStock: Number(
      raw.minimumStock ?? raw.minStock ?? raw.reorderPoint ?? raw.threshold ?? 5
    ),
    location:
      raw.location || warehouse?.name || raw.warehouseLocation || 'Warehouse',
    description: raw.description || raw.notes || '',
  };
}

export default function InventoryPage() {
  const [inventoryList, setInventoryList] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [formData, setFormData] = useState({
    sku: '',
    name: '',
    category: 'Dresses',
    stock: '10',
    minStock: '5',
    location: 'Shelf A1',
    description: '',
  });
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [qtyInput, setQtyInput] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editSku, setEditSku] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editStock, setEditStock] = useState('');
  const [editMinStock, setEditMinStock] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);

  const fetchInventory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/inventory`, {
        headers: authHeaders(),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Failed to load inventory');
      const raw =
        json.data?.inventoryItems ??
        json.data ??
        json.items ??
        json.inventoryItems ??
        json ??
        [];
      setInventoryList(Array.isArray(raw) ? raw.map(normalizeInventory) : []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load inventory');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = {
      sku: formData.sku.toUpperCase().replace(/\s+/g, ''),
      name: formData.name,
      category: formData.category,
      stock: parseInt(formData.stock, 10) || 0,
      minStock: parseInt(formData.minStock, 10) || 5,
      location: formData.location,
      description: formData.description,
    };
    try {
      const res = await fetch(`${API_BASE}/api/inventory`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(body),
      });
      if (res.ok) {
        toast.success('Inventory item added successfully');
        await fetchInventory();
      } else {
        const json = await res.json();
        throw new Error(json.message || 'Failed to create inventory item');
      }
      setFormData({
        sku: '',
        name: '',
        category: 'Dresses',
        stock: '10',
        minStock: '5',
        location: 'Shelf A1',
        description: '',
      });
      setIsAddOpen(false);
    } catch (e: unknown) {
      toast.error(
        e instanceof Error ? e.message : 'Failed to create inventory item'
      );
    }
  };

  const handleAdjustStock = async (itemId: string, quantity: number) => {
    const item = inventoryList.find((i) => i.id === itemId);
    if (!item) return;

    const newStock = Math.max(0, item.stock + quantity);

    setInventoryList((prev) =>
      prev.map((i) => (i.id === itemId ? { ...i, stock: newStock } : i))
    );
    setSelectedItem((prev) =>
      prev && prev.id === itemId ? { ...prev, stock: newStock } : prev
    );

    try {
      const res = await fetch(`${API_BASE}/api/inventory/movements`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          variantId: Number(item.variantId),
          warehouseId: Number(item.warehouseId),
          type: 'ADJUSTMENT',
          quantityChange: quantity,
          reason: 'Manual adjustment from admin panel',
        }),
      });

      if (!res.ok) {
        const json = await res.json();
        throw new Error(json.message || 'Failed to adjust stock');
      }
      toast.success('Stock adjusted successfully');
    } catch (err: unknown) {
      console.error(err);
      toast.error(
        err instanceof Error ? err.message : 'Failed to adjust stock'
      );
      setInventoryList((prev) =>
        prev.map((i) => (i.id === itemId ? { ...i, stock: item.stock } : i))
      );
      setSelectedItem((prev) =>
        prev && prev.id === itemId ? { ...prev, stock: item.stock } : prev
      );
    }
  };

  const handleSaveThreshold = async (itemId: string, newMin: number) => {
    const item = inventoryList.find((i) => i.id === itemId);
    if (!item) return;

    setInventoryList((prev) =>
      prev.map((i) =>
        i.id === itemId ? { ...i, minStock: Math.max(0, newMin) } : i
      )
    );
    setSelectedItem((prev) =>
      prev && prev.id === itemId
        ? { ...prev, minStock: Math.max(0, newMin) }
        : prev
    );

    try {
      const res = await fetch(`${API_BASE}/api/inventory/threshold`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({
          inventoryItemId: Number(itemId),
          lowStockThreshold: Math.max(0, newMin),
        }),
      });

      if (!res.ok) {
        const json = await res.json();
        throw new Error(json.message || 'Failed to update threshold');
      }
      toast.success('Threshold updated successfully');
    } catch (err: unknown) {
      console.error(err);
      toast.error(
        err instanceof Error ? err.message : 'Failed to update threshold'
      );
      setInventoryList((prev) =>
        prev.map((i) =>
          i.id === itemId ? { ...i, minStock: item.minStock } : i
        )
      );
      setSelectedItem((prev) =>
        prev && prev.id === itemId ? { ...prev, minStock: item.minStock } : prev
      );
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    try {
      const res = await fetch(`${API_BASE}/api/inventory/${itemId}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (!res.ok) {
        throw new Error('Failed to delete inventory item');
      }
      setInventoryList((prev) => prev.filter((i) => i.id !== itemId));
      setSelectedItem(null);
      toast.success('Inventory item deleted successfully');
    } catch (e: unknown) {
      toast.error(
        e instanceof Error ? e.message : 'Failed to delete inventory item'
      );
    }
  };

  const handleSaveItem = async () => {
    if (!selectedItem) return;
    const updated: InventoryItem = {
      ...selectedItem,
      name: editName,
      sku: editSku,
      location: editLocation,
      stock: parseInt(editStock, 10) || 0,
      minStock: parseInt(editMinStock, 10) || 0,
      description: editDesc,
    };

    try {
      const res = await fetch(`${API_BASE}/api/inventory/${selectedItem.id}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({
          name: editName,
          sku: editSku,
          location: editLocation,
          stock: parseInt(editStock, 10) || 0,
          minStock: parseInt(editMinStock, 10) || 0,
          description: editDesc,
        }),
      });

      if (!res.ok) {
        throw new Error('Failed to update inventory item');
      }

      setInventoryList((prev) =>
        prev.map((i) => (i.id === selectedItem.id ? updated : i))
      );
      setSelectedItem(updated);
      setIsEditing(false);
      toast.success('Inventory item updated successfully');
    } catch (e: unknown) {
      toast.error(
        e instanceof Error ? e.message : 'Failed to update inventory item'
      );
    }
  };

  const stats = useMemo(() => {
    const totalCount = inventoryList.length;
    const inStockCount = inventoryList.filter(
      (i) => i.stock > i.minStock
    ).length;
    const lowStockCount = inventoryList.filter(
      (i) => i.stock > 0 && i.stock <= i.minStock
    ).length;
    const outOfStockCount = inventoryList.filter((i) => i.stock === 0).length;
    return {
      totalCount,
      inStockCount,
      lowStockCount,
      outOfStockCount,
    };
  }, [inventoryList]);

  const filteredInventory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return inventoryList.filter((item) => {
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q);

      if (!matchesSearch) return false;

      if (stockFilter === 'in_stock') return item.stock > item.minStock;
      if (stockFilter === 'low_stock')
        return item.stock > 0 && item.stock <= item.minStock;
      if (stockFilter === 'out_of_stock') return item.stock === 0;
      return true;
    });
  }, [inventoryList, searchQuery, stockFilter]);

  const inventoryColumns = useMemo<ColumnDef<InventoryItem>[]>(
    () => [
      { accessorKey: 'sku', header: 'SKU' },
      { accessorKey: 'name', header: 'Product' },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'location', header: 'Bin' },
      { accessorKey: 'stock', header: 'Stock' },
    ],
    []
  );

  const inventoryTable = useReactTable({
    data: filteredInventory,
    columns: inventoryColumns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 10 } },
  });

  const getStockBadge = (stock: number, minStock: number) => {
    if (stock === 0) {
      return (
        <Badge className="bg-rose-50 text-rose-700 border border-rose-200 rounded-full px-2.5 py-0.5 text-[11px] font-semibold">
          Out of Stock
        </Badge>
      );
    }
    if (stock <= minStock) {
      return (
        <Badge className="bg-amber-50 text-amber-700 border border-amber-200 rounded-full px-2.5 py-0.5 text-[11px] font-semibold">
          Low Stock
        </Badge>
      );
    }
    return (
      <Badge className="bg-teal-50 text-[#0F766E] border border-teal-200 rounded-full px-2.5 py-0.5 text-[11px] font-semibold">
        In Stock
      </Badge>
    );
  };

  const getStockBarColor = (stock: number, minStock: number) => {
    if (stock === 0) return 'bg-rose-500';
    if (stock <= minStock) return 'bg-amber-500';
    return 'bg-[#0F766E]';
  };

  const filterTabs: { key: StockFilter; label: string; count: number }[] = [
    { key: 'all', label: 'All SKUs', count: stats.totalCount },
    { key: 'in_stock', label: 'In Stock', count: stats.inStockCount },
    { key: 'low_stock', label: 'Low Stock', count: stats.lowStockCount },
    { key: 'out_of_stock', label: 'Out of Stock', count: stats.outOfStockCount },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6 pb-12">
        <PageHeader
          titlePart1="Product"
          titlePart2="Inventory"
          badgeText="Inventory Command Center"
          subtitle="Monitor real-time warehouse stock counts, adjust inventory levels, and configure alert thresholds."
          actions={
            <div className="flex items-center gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={fetchInventory}
                disabled={loading}
                className="rounded-full h-10 px-4 border-slate-200 bg-white text-slate-700 hover:bg-teal-50 hover:text-[#0F766E] hover:border-[#0F766E]/40 text-xs font-semibold cursor-pointer"
              >
                <RefreshCw
                  className={cn(
                    'h-3.5 w-3.5 mr-1.5 text-[#0F766E]',
                    loading && 'animate-spin'
                  )}
                />
                Refresh
              </Button>
              <Button
                type="button"
                onClick={() => setIsAddOpen(true)}
                className="rounded-full h-10 px-4 bg-[#0F766E] hover:bg-[#115E59] text-white flex items-center gap-2 cursor-pointer text-xs font-semibold shadow-sm shadow-[#0F766E]/20"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Item Record
              </Button>
            </div>
          }
        />

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm px-4 py-3 flex items-center gap-2.5">
            <XCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* 4-Card KPI Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
          >
            <Card className="relative overflow-hidden border-[#0F766E]/25 rounded-2xl bg-gradient-to-br from-teal-50/60 via-white to-white shadow-sm">
              <div className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-[#0F766E] via-[#14B8A6] to-[#2DD4BF]" />
              <CardContent className="p-5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Total SKUs
                  </span>
                  <p className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mt-1.5 tabular-nums">
                    {stats.totalCount}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Mapped variants
                  </p>
                </div>
                <div className="h-11 w-11 rounded-xl bg-[#0F766E] text-white flex items-center justify-center shrink-0 shadow-sm shadow-[#0F766E]/25">
                  <Package className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.06, duration: 0.35 }}
          >
            <Card className="border-slate-200/80 rounded-2xl bg-white shadow-sm hover:border-[#0F766E]/35 transition-all">
              <CardContent className="p-5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Healthy Stock
                  </span>
                  <p className="text-2xl sm:text-3xl font-bold text-[#0F766E] tracking-tight mt-1.5 tabular-nums">
                    {stats.inStockCount}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Above threshold
                  </p>
                </div>
                <div className="h-11 w-11 rounded-xl bg-teal-50 border border-teal-200/70 text-[#0F766E] flex items-center justify-center shrink-0">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12, duration: 0.35 }}
          >
            <Card className="border-slate-200/80 rounded-2xl bg-white shadow-sm hover:border-amber-300 transition-all">
              <CardContent className="p-5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Low Stock
                  </span>
                  <p className="text-2xl sm:text-3xl font-bold text-amber-600 tracking-tight mt-1.5 tabular-nums">
                    {stats.lowStockCount}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Needs restock
                  </p>
                </div>
                <div className="h-11 w-11 rounded-xl bg-amber-50 border border-amber-200/70 text-amber-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18, duration: 0.35 }}
          >
            <Card className="border-slate-200/80 rounded-2xl bg-white shadow-sm hover:border-rose-300 transition-all">
              <CardContent className="p-5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Out of Stock
                  </span>
                  <p className="text-2xl sm:text-3xl font-bold text-rose-600 tracking-tight mt-1.5 tabular-nums">
                    {stats.outOfStockCount}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Depleted SKUs
                  </p>
                </div>
                <div className="h-11 w-11 rounded-xl bg-rose-50 border border-rose-200/70 text-rose-600 flex items-center justify-center shrink-0">
                  <XCircle className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Warehouse Stock Ledger */}
        <Card className="border-slate-200/80 rounded-2xl bg-white shadow-sm overflow-hidden">
          <CardContent className="p-5 sm:p-6 space-y-5">
            {/* Toolbar: Filter Tabs + Search */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-100/90 border border-slate-200/70 w-fit">
                {filterTabs.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStockFilter(tab.key)}
                    className={cn(
                      'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer',
                      stockFilter === tab.key
                        ? 'bg-white text-[#0F766E] shadow-xs font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    )}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={cn(
                        'px-1.5 py-0.5 rounded-full text-[10px] font-semibold tabular-nums',
                        stockFilter === tab.key
                          ? 'bg-teal-50 text-[#0F766E]'
                          : 'bg-slate-200/70 text-slate-600'
                      )}
                    >
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>

              <div className="relative w-full lg:max-w-sm group">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 group-focus-within:text-[#0F766E] transition-colors" />
                <Input
                  placeholder="Search by SKU, variant, category, or bin..."
                  className="pl-10 bg-slate-50/70 border-slate-200 hover:border-slate-300 focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 h-10 rounded-xl transition-all"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            {/* Table */}
            <div className="border border-slate-200/80 rounded-xl overflow-hidden bg-white">
              <div className="admin-table-scroll overflow-x-auto">
                <Table>
                  <TableHeader className="bg-slate-50/90">
                    <TableRow className="hover:bg-transparent border-b border-slate-200/80">
                      <TableHead className="font-medium text-xs uppercase tracking-wider text-slate-500 py-3.5">
                        <Button
                          variant="ghost"
                          onClick={() =>
                            inventoryTable
                              .getColumn('sku')
                              ?.toggleSorting(
                                inventoryTable.getColumn('sku')?.getIsSorted() ===
                                  'asc'
                              )
                          }
                          className="p-0 font-semibold hover:bg-transparent text-xs uppercase tracking-wider text-slate-600"
                        >
                          SKU Code <ArrowUpDown className="ml-1.5 h-3 w-3" />
                        </Button>
                      </TableHead>
                      <TableHead className="font-medium text-xs uppercase tracking-wider text-slate-500 py-3.5">
                        <Button
                          variant="ghost"
                          onClick={() =>
                            inventoryTable
                              .getColumn('name')
                              ?.toggleSorting(
                                inventoryTable
                                  .getColumn('name')
                                  ?.getIsSorted() === 'asc'
                              )
                          }
                          className="p-0 font-semibold hover:bg-transparent text-xs uppercase tracking-wider text-slate-600"
                        >
                          Product Variant{' '}
                          <ArrowUpDown className="ml-1.5 h-3 w-3" />
                        </Button>
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-600 py-3.5">
                        Category
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-600 py-3.5">
                        Warehouse Bin
                      </TableHead>
                      <TableHead className="text-center font-medium text-xs uppercase tracking-wider text-slate-500 py-3.5">
                        <Button
                          variant="ghost"
                          onClick={() =>
                            inventoryTable
                              .getColumn('stock')
                              ?.toggleSorting(
                                inventoryTable
                                  .getColumn('stock')
                                  ?.getIsSorted() === 'asc'
                              )
                          }
                          className="p-0 font-semibold hover:bg-transparent text-xs uppercase tracking-wider text-slate-600"
                        >
                          Stock Level{' '}
                          <ArrowUpDown className="ml-1.5 h-3 w-3" />
                        </Button>
                      </TableHead>
                      <TableHead className="text-center font-semibold text-xs uppercase tracking-wider text-slate-600 py-3.5">
                        Status
                      </TableHead>
                      <TableHead className="text-right font-semibold text-xs uppercase tracking-wider text-slate-600 py-3.5 w-32">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      Array.from({ length: 6 }).map((_, idx) => (
                        <TableRow key={idx} className="border-b border-slate-100">
                          <TableCell colSpan={7} className="py-4">
                            <div className="h-5 bg-slate-100 rounded-md animate-pulse" />
                          </TableCell>
                        </TableRow>
                      ))
                    ) : inventoryTable.getRowModel().rows.length ? (
                      inventoryTable.getRowModel().rows.map((row) => {
                        const item = row.original;
                        const maxRef = Math.max(item.minStock * 3, 20);
                        const fillPct = Math.min(
                          100,
                          Math.round((item.stock / maxRef) * 100)
                        );
                        return (
                          <TableRow
                            key={row.id}
                            onClick={() => setSelectedItem(item)}
                            className="hover:bg-teal-50/35 border-b border-slate-100 transition-colors cursor-pointer group/row"
                          >
                            <TableCell className="py-3.5">
                              <span className="font-mono font-semibold text-xs bg-slate-100 border border-slate-200/80 text-slate-800 px-2.5 py-1 rounded-lg select-all group-hover/row:border-[#0F766E]/30 transition-colors">
                                {item.sku}
                              </span>
                            </TableCell>

                            <TableCell className="py-3.5">
                              <div className="font-medium text-sm text-slate-900">
                                {item.name}
                              </div>
                            </TableCell>

                            <TableCell className="py-3.5">
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-600">
                                {item.category}
                              </span>
                            </TableCell>

                            <TableCell className="py-3.5 text-sm text-slate-600">
                              <div className="flex items-center gap-1.5">
                                <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                <span>{item.location}</span>
                              </div>
                            </TableCell>

                            <TableCell className="py-3.5">
                              <div className="flex flex-col items-center gap-1">
                                <span className="font-semibold text-sm text-slate-900 tabular-nums">
                                  {item.stock} units
                                </span>
                                <div className="w-20 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                                  <div
                                    className={cn(
                                      'h-full rounded-full transition-all',
                                      getStockBarColor(item.stock, item.minStock)
                                    )}
                                    style={{ width: `${fillPct}%` }}
                                  />
                                </div>
                              </div>
                            </TableCell>

                            <TableCell className="py-3.5 text-center">
                              {getStockBadge(item.stock, item.minStock)}
                            </TableCell>

                            <TableCell
                              className="py-3.5 text-right"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedItem(item)}
                                className="rounded-lg h-8 px-3 cursor-pointer text-xs font-semibold border-slate-200 text-[#0F766E] hover:bg-teal-50 hover:border-[#0F766E]/40"
                              >
                                Adjust Stock
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    ) : (
                      <TableRow>
                        <TableCell
                          colSpan={7}
                          className="py-14 text-center text-sm text-slate-500"
                        >
                          <div className="flex flex-col items-center justify-center space-y-2.5">
                            <div className="p-3 rounded-full bg-slate-100 text-slate-400">
                              <AlertTriangle className="h-6 w-6" />
                            </div>
                            <p className="text-sm font-semibold text-slate-700">
                              No matching inventory items found
                            </p>
                            <p className="text-xs text-slate-400">
                              Try adjusting your search query or stock filter.
                            </p>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>

              {filteredInventory.length > 0 && (
                <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 bg-slate-50/70 text-xs">
                  <span className="text-slate-500 font-medium">
                    Showing {inventoryTable.getRowModel().rows.length} of{' '}
                    {filteredInventory.length} records
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8 rounded-lg border-slate-200 bg-white"
                      onClick={() => inventoryTable.previousPage()}
                      disabled={!inventoryTable.getCanPreviousPage()}
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </Button>
                    <span className="px-2.5 font-semibold text-slate-700 text-xs tabular-nums">
                      {inventoryTable.getState().pagination.pageIndex + 1} /{' '}
                      {inventoryTable.getPageCount() || 1}
                    </span>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8 rounded-lg border-slate-200 bg-white"
                      onClick={() => inventoryTable.nextPage()}
                      disabled={!inventoryTable.getCanNextPage()}
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Add Inventory Item Slide Drawer */}
        <Sheet open={isAddOpen} onOpenChange={setIsAddOpen}>
          <SheetContent
            side="right"
            className="w-full sm:max-w-[480px] p-0 overflow-hidden flex flex-col h-full bg-white border-l border-slate-200"
          >
            <SheetHeader className="p-6 border-b border-slate-100">
              <SheetTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[#0F766E]" />
                Add Inventory Item
              </SheetTitle>
              <SheetDescription className="text-sm text-slate-500">
                Map a specific SKU variant to a warehouse shelf bin location and
                initial stock levels.
              </SheetDescription>
            </SheetHeader>
            <form
              onSubmit={handleCreateItem}
              className="flex flex-col flex-1 overflow-hidden"
            >
              <div className="flex-1 overflow-y-auto p-6 space-y-5">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="sku"
                      className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      SKU Code
                    </Label>
                    <div className="relative">
                      <Hash className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <Input
                        id="sku"
                        required
                        value={formData.sku}
                        onChange={(e) =>
                          setFormData({ ...formData, sku: e.target.value })
                        }
                        placeholder="e.g. FCI-DR-01"
                        className="pl-10 h-11 rounded-xl border-slate-200 focus:border-[#0F766E]"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="location"
                      className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Bin Location
                    </Label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <Input
                        id="location"
                        value={formData.location}
                        onChange={(e) =>
                          setFormData({ ...formData, location: e.target.value })
                        }
                        placeholder="e.g. Shelf A5"
                        className="pl-10 h-11 rounded-xl border-slate-200 focus:border-[#0F766E]"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="name"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Product Variant Name
                  </Label>
                  <Input
                    id="name"
                    required
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    placeholder="e.g. Silk Cocktail Dress - S"
                    className="h-11 rounded-xl border-slate-200 focus:border-[#0F766E]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1.5 col-span-2">
                    <Label
                      htmlFor="category"
                      className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Category Department
                    </Label>
                    <select
                      id="category"
                      value={formData.category}
                      onChange={(e) =>
                        setFormData({ ...formData, category: e.target.value })
                      }
                      className="w-full h-11 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm focus:border-[#0F766E] outline-none cursor-pointer"
                    >
                      <option value="Dresses">Dresses</option>
                      <option value="Tops">Tops</option>
                      <option value="Bottoms">Bottoms</option>
                      <option value="Accessories">Accessories</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="stock"
                      className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Stock
                    </Label>
                    <Input
                      id="stock"
                      type="number"
                      value={formData.stock}
                      onChange={(e) =>
                        setFormData({ ...formData, stock: e.target.value })
                      }
                      className="h-11 rounded-xl border-slate-200 focus:border-[#0F766E]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="minStock"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Low Alert Threshold
                  </Label>
                  <Input
                    id="minStock"
                    type="number"
                    value={formData.minStock}
                    onChange={(e) =>
                      setFormData({ ...formData, minStock: e.target.value })
                    }
                    placeholder="5"
                    className="h-11 rounded-xl border-slate-200 focus:border-[#0F766E]"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="description"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Variant Details
                  </Label>
                  <textarea
                    id="description"
                    rows={4}
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    placeholder="Describe variant parameters for warehouse logistics..."
                    className="w-full p-3 rounded-xl border border-slate-200 bg-white text-sm focus:border-[#0F766E] outline-none resize-none"
                  />
                </div>
              </div>

              <SheetFooter className="p-5 bg-slate-50 border-t border-slate-100 flex gap-3 justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setIsAddOpen(false)}
                  className="rounded-xl h-10 px-5"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="rounded-xl h-10 px-6 bg-[#0F766E] hover:bg-[#115E59] text-white"
                >
                  Publish Item
                </Button>
              </SheetFooter>
            </form>
          </SheetContent>
        </Sheet>

        {/* Quick View / Adjust Stock Drawer */}
        <Sheet
          open={selectedItem !== null}
          onOpenChange={(open) => {
            if (!open) {
              setSelectedItem(null);
              setIsEditing(false);
            }
          }}
        >
          <SheetContent
            side="right"
            className="w-full sm:max-w-xl p-0 overflow-hidden flex flex-col h-full bg-white border-l border-slate-200"
          >
            {selectedItem && (
              <>
                <div className="p-6 border-b border-slate-100 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono font-bold text-sm bg-slate-100 border border-slate-200 px-3 py-1 rounded-lg select-all">
                        {isEditing ? editSku : selectedItem.sku}
                      </span>
                      {!isEditing &&
                        getStockBadge(selectedItem.stock, selectedItem.minStock)}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        className={cn(
                          'h-9 w-9 rounded-lg border-slate-200',
                          isEditing &&
                            'text-[#0F766E] border-[#0F766E]/40 bg-teal-50'
                        )}
                        onClick={() => {
                          if (isEditing) {
                            handleSaveItem();
                          } else {
                            setEditName(selectedItem.name);
                            setEditSku(selectedItem.sku);
                            setEditLocation(selectedItem.location);
                            setEditStock(String(selectedItem.stock));
                            setEditMinStock(String(selectedItem.minStock));
                            setEditDesc(selectedItem.description || '');
                            setIsEditing(true);
                          }
                        }}
                        title={
                          isEditing ? 'Save Item Details' : 'Edit Item Details'
                        }
                      >
                        {isEditing ? (
                          <Save className="h-4 w-4" />
                        ) : (
                          <Edit className="h-4 w-4" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 rounded-lg text-rose-500 hover:bg-rose-50"
                        onClick={() => handleDeleteItem(selectedItem.id)}
                        title="Delete Record"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <div>
                    {isEditing ? (
                      <div className="space-y-1.5 mt-2">
                        <Label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                          Item Name
                        </Label>
                        <Input
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="h-10 rounded-xl border-slate-200 focus:border-[#0F766E]"
                        />
                      </div>
                    ) : (
                      <>
                        <h2 className="text-xl font-bold text-slate-900">
                          {selectedItem.name}
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Bin Location: {selectedItem.location}
                        </p>
                      </>
                    )}
                  </div>
                </div>

                <ScrollArea className="flex-1 p-6 space-y-6 h-full overflow-y-auto">
                  {isEditing ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                            SKU Code
                          </Label>
                          <Input
                            value={editSku}
                            onChange={(e) => setEditSku(e.target.value)}
                            className="h-11 rounded-xl border-slate-200"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                            Bin Location
                          </Label>
                          <Input
                            value={editLocation}
                            onChange={(e) => setEditLocation(e.target.value)}
                            className="h-11 rounded-xl border-slate-200"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                            Current Stock
                          </Label>
                          <Input
                            type="number"
                            value={editStock}
                            onChange={(e) => setEditStock(e.target.value)}
                            className="h-11 rounded-xl border-slate-200"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                            Min Stock Threshold
                          </Label>
                          <Input
                            type="number"
                            value={editMinStock}
                            onChange={(e) => setEditMinStock(e.target.value)}
                            className="h-11 rounded-xl border-slate-200"
                          />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                          Description
                        </Label>
                        <textarea
                          rows={4}
                          value={editDesc}
                          onChange={(e) => setEditDesc(e.target.value)}
                          className="w-full p-3 rounded-xl border border-slate-200 bg-white text-sm focus:border-[#0F766E] outline-none resize-none"
                        />
                      </div>
                      <div className="flex gap-3 justify-end pt-4">
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={() => setIsEditing(false)}
                          className="rounded-xl h-10 px-5"
                        >
                          Cancel
                        </Button>
                        <Button
                          type="button"
                          onClick={handleSaveItem}
                          className="rounded-xl h-10 px-6 bg-[#0F766E] hover:bg-[#115E59] text-white"
                        >
                          Save Details
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-4">
                        <Card className="border-slate-200/80 bg-slate-50/70 rounded-xl shadow-none">
                          <CardContent className="p-4">
                            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                              <Package className="h-3.5 w-3.5 text-[#0F766E]" />
                              Stock Level
                            </span>
                            <h4
                              className={cn(
                                'text-2xl font-bold mt-1.5 tabular-nums',
                                selectedItem.stock === 0
                                  ? 'text-rose-600'
                                  : selectedItem.stock <= selectedItem.minStock
                                    ? 'text-amber-600'
                                    : 'text-slate-900'
                              )}
                            >
                              {selectedItem.stock} Units
                            </h4>
                          </CardContent>
                        </Card>

                        <Card className="border-slate-200/80 bg-slate-50/70 rounded-xl shadow-none">
                          <CardContent className="p-4">
                            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                              <Sliders className="h-3.5 w-3.5 text-[#0F766E]" />
                              Low Threshold
                            </span>
                            <h4 className="text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">
                              {selectedItem.minStock} Units
                            </h4>
                          </CardContent>
                        </Card>
                      </div>

                      {/* Stock adjuster controls */}
                      <div className="space-y-2.5">
                        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                          Adjust Quantity
                        </h3>
                        <Card className="border-slate-200/80 bg-slate-50/50 rounded-xl shadow-none">
                          <CardContent className="p-4 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                              <Button
                                type="button"
                                variant="outline"
                                className="h-10 w-10 p-0 text-slate-700 text-lg rounded-xl border-slate-200 bg-white font-bold"
                                onClick={() =>
                                  handleAdjustStock(selectedItem.id, -1)
                                }
                              >
                                -
                              </Button>
                              <Input
                                type="number"
                                placeholder="Qty"
                                className="w-20 h-10 text-center rounded-xl border-slate-200 bg-white font-mono font-bold"
                                value={qtyInput}
                                onChange={(e) => setQtyInput(e.target.value)}
                              />
                              <Button
                                type="button"
                                variant="outline"
                                className="h-10 w-10 p-0 text-slate-700 text-lg rounded-xl border-slate-200 bg-white font-bold"
                                onClick={() =>
                                  handleAdjustStock(selectedItem.id, 1)
                                }
                              >
                                +
                              </Button>
                              <Button
                                type="button"
                                className="h-10 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold px-4"
                                onClick={() => {
                                  const qty = parseInt(qtyInput, 10) || 0;
                                  if (qty !== 0) {
                                    handleAdjustStock(selectedItem.id, qty);
                                    setQtyInput('');
                                  }
                                }}
                              >
                                Apply
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      </div>

                      {/* Threshold Adjuster */}
                      <div className="space-y-2.5">
                        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                          Configure Alerts
                        </h3>
                        <div className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-2">
                          <Label
                            htmlFor="threshold"
                            className="text-xs font-semibold uppercase tracking-wider text-slate-600 flex items-center gap-1.5"
                          >
                            <Settings className="h-3.5 w-3.5 text-[#0F766E]" />
                            Warning Threshold Limit
                          </Label>
                          <Input
                            id="threshold"
                            type="number"
                            defaultValue={selectedItem.minStock}
                            onChange={(e) =>
                              handleSaveThreshold(
                                selectedItem.id,
                                parseInt(e.target.value, 10) || 0
                              )
                            }
                            className="h-10 rounded-xl border-slate-200 bg-white"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                          Item Description
                        </h3>
                        <p className="text-sm text-slate-600 leading-relaxed">
                          {selectedItem.description ||
                            'No description provided for this variant.'}
                        </p>
                      </div>
                    </>
                  )}
                </ScrollArea>
              </>
            )}
          </SheetContent>
        </Sheet>
      </div>
    </AdminLayout>
  );
}
