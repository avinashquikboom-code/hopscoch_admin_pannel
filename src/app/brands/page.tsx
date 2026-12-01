'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import { API_BASE, getImageUrl } from '@/lib/api';
import { AdminLayout } from '@/components/layout/admin-layout';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from '@/components/ui/toast';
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Plus,
  Search,
  MoreVertical,
  Trash2,
  Eye,
  Star,
  Package,
  TrendingUp,
  Sparkles,
  Tag,
  Hash,
  Crown,
  Globe,
  EyeOff,
  AlertTriangle,
  X,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  XCircle,
} from '@/components/icons/fa-icons';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';

interface BrandItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  status: string;
  isFeatured: boolean;
  order: number;
  productCount: number;
  logoUrl: string;
  bannerUrl: string;
}

type BrandFilter = 'all' | 'active' | 'featured' | 'inactive';

function authHeaders(): HeadersInit {
  const token =
    typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalizeBrand(raw: any): BrandItem {
  return {
    id: String(raw.id || raw._id || Math.random()),
    name: raw.name || 'Unnamed Brand',
    slug: raw.slug || raw.name?.toLowerCase().replace(/\s+/g, '-') || '',
    description: raw.description || '',
    status: (
      raw.status || (raw.isActive !== false ? 'active' : 'inactive')
    ).toLowerCase(),
    isFeatured: raw.isFeatured ?? false,
    order: Number(raw.order || raw.displayOrder || 1),
    productCount: Number(raw.productCount ?? raw._count?.products ?? 0),
    logoUrl: raw.logoUrl || raw.logo_url || '',
    bannerUrl: raw.bannerUrl || raw.banner_url || '',
  };
}

const BRAND_AVATAR_STYLES = [
  'bg-teal-50 text-[#0F766E] border-teal-200/80',
  'bg-slate-100 text-slate-700 border-slate-200',
  'bg-cyan-50 text-cyan-700 border-cyan-200/80',
  'bg-amber-50 text-amber-700 border-amber-200/80',
];

export default function BrandsPage() {
  const [brandsList, setBrandsList] = useState<BrandItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [brandFilter, setBrandFilter] = useState<BrandFilter>('all');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    isFeatured: false,
    order: '1',
  });
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [selectedBrand, setSelectedBrand] = useState<BrandItem | null>(null);
  const [sorting, setSorting] = useState<SortingState>([]);

  const fetchBrands = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/brands`, {
        headers: authHeaders(),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Failed to load brands');
      const raw = json.data ?? json.brands ?? json ?? [];
      setBrandsList(Array.isArray(raw) ? raw.map(normalizeBrand) : []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load brands');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/brands`, {
          headers: authHeaders(),
        });
        const json = await res.json();
        if (!active) return;
        if (!res.ok) throw new Error(json.message || 'Failed to load brands');
        const raw = json.data ?? json.brands ?? json ?? [];
        setBrandsList(Array.isArray(raw) ? raw.map(normalizeBrand) : []);
      } catch (e: unknown) {
        if (active) {
          setError(e instanceof Error ? e.message : 'Failed to load brands');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, []);

  const handleCreateBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    let logoUrl = '';
    let bannerUrl = '';

    try {
      if (logoFile) {
        const logoFormData = new FormData();
        logoFormData.append('file', logoFile);
        const token =
          typeof window !== 'undefined'
            ? localStorage.getItem('auth_token')
            : null;
        const uploadHeaders: HeadersInit = token
          ? { Authorization: `Bearer ${token}` }
          : {};
        const logoRes = await fetch(`${API_BASE}/api/admin/upload`, {
          method: 'POST',
          headers: uploadHeaders,
          body: logoFormData,
        });
        if (logoRes.ok) {
          const logoJson = await logoRes.json();
          logoUrl = logoJson.data?.url || logoJson.url || '';
        }
      }

      if (bannerFile) {
        const bannerFormData = new FormData();
        bannerFormData.append('file', bannerFile);
        const token =
          typeof window !== 'undefined'
            ? localStorage.getItem('auth_token')
            : null;
        const uploadHeaders: HeadersInit = token
          ? { Authorization: `Bearer ${token}` }
          : {};
        const bannerRes = await fetch(`${API_BASE}/api/admin/upload`, {
          method: 'POST',
          headers: uploadHeaders,
          body: bannerFormData,
        });
        if (bannerRes.ok) {
          const bannerJson = await bannerRes.json();
          bannerUrl = bannerJson.data?.url || bannerJson.url || '';
        }
      }
    } catch (err) {
      console.error('Error uploading brand files:', err);
    }

    const body = {
      name: formData.name,
      slug: formData.slug || formData.name.toLowerCase().replace(/\s+/g, '-'),
      description: formData.description,
      isFeatured: formData.isFeatured,
      order: parseInt(formData.order, 10) || 1,
      status: 'active',
      logoUrl,
      bannerUrl,
    };
    try {
      const res = await fetch(`${API_BASE}/api/brands`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(body),
      });
      if (res.ok) {
        toast.success('Brand created successfully');
        await fetchBrands();
      } else {
        const json = await res.json().catch(() => ({}));
        toast.error(json.message || 'Failed to create brand');
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to create brand');
    }
    setFormData({
      name: '',
      slug: '',
      description: '',
      isFeatured: false,
      order: '1',
    });
    setLogoFile(null);
    setBannerFile(null);
    setIsAddOpen(false);
  };

  const handleToggleStatus = async (id: string) => {
    const target = brandsList.find((b) => b.id === id);
    if (!target) return;
    const nextStatus = target.status === 'active' ? 'inactive' : 'active';

    setBrandsList((prev) =>
      prev.map((b) => (b.id === id ? { ...b, status: nextStatus } : b))
    );
    setSelectedBrand((prev) =>
      prev && prev.id === id ? { ...prev, status: nextStatus } : prev
    );
    try {
      await fetch(`${API_BASE}/api/brands/${id}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ status: nextStatus }),
      });
      toast.success(`Brand marked ${nextStatus}`);
    } catch {
      toast.error('Failed to update brand status');
    }
  };

  const handleToggleFeatured = async (id: string) => {
    const target = brandsList.find((b) => b.id === id);
    if (!target) return;
    const nextFeatured = !target.isFeatured;

    setBrandsList((prev) =>
      prev.map((b) => (b.id === id ? { ...b, isFeatured: nextFeatured } : b))
    );
    setSelectedBrand((prev) =>
      prev && prev.id === id ? { ...prev, isFeatured: nextFeatured } : prev
    );
    try {
      await fetch(`${API_BASE}/api/brands/${id}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ isFeatured: nextFeatured }),
      });
      toast.success(
        nextFeatured ? 'Brand highlighted as featured' : 'Removed from featured'
      );
    } catch {
      toast.error('Failed to update featured status');
    }
  };

  const handleDeleteBrand = async (id: string) => {
    setBrandsList((prev) => prev.filter((b) => b.id !== id));
    setSelectedBrand(null);
    try {
      await fetch(`${API_BASE}/api/brands/${id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      toast.success('Brand deleted');
    } catch {
      toast.error('Failed to delete brand');
    }
  };

  const stats = useMemo(() => {
    const totalCount = brandsList.length;
    const featuredCount = brandsList.filter((b) => b.isFeatured).length;
    const activeCount = brandsList.filter((b) => b.status === 'active').length;
    const inactiveCount = totalCount - activeCount;
    return {
      totalCount,
      featuredCount,
      activeCount,
      inactiveCount,
    };
  }, [brandsList]);

  const filteredBrands = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return brandsList.filter((brand) => {
      const matchesSearch =
        !q ||
        brand.name.toLowerCase().includes(q) ||
        brand.slug.toLowerCase().includes(q);
      if (!matchesSearch) return false;
      if (brandFilter === 'active') return brand.status === 'active';
      if (brandFilter === 'inactive') return brand.status !== 'active';
      if (brandFilter === 'featured') return brand.isFeatured;
      return true;
    });
  }, [brandsList, searchQuery, brandFilter]);

  const brandColumns = useMemo<ColumnDef<BrandItem>[]>(
    () => [
      { accessorKey: 'name', header: 'Brand' },
      { accessorKey: 'slug', header: 'Slug' },
      { accessorKey: 'productCount', header: 'Products' },
      { accessorKey: 'order', header: 'Sort Order' },
      { accessorKey: 'status', header: 'Status' },
      { accessorKey: 'isFeatured', header: 'Featured' },
    ],
    []
  );

  const brandTable = useReactTable({
    data: filteredBrands,
    columns: brandColumns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 10 } },
  });

  const filterTabs: { key: BrandFilter; label: string; count: number }[] = [
    { key: 'all', label: 'All Labels', count: stats.totalCount },
    { key: 'active', label: 'Active', count: stats.activeCount },
    { key: 'featured', label: 'Featured', count: stats.featuredCount },
    { key: 'inactive', label: 'Inactive', count: stats.inactiveCount },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6 pb-12">
        <PageHeader
          titlePart1="Brand"
          titlePart2="Management"
          badgeText="Brands Command Center"
          subtitle="Manage and organize your product brands and label catalog classifications."
          actions={
            <div className="flex items-center gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={fetchBrands}
                disabled={loading}
                className="rounded-full h-10 px-4 border-slate-200 bg-white text-slate-700 hover:bg-teal-50 hover:text-[#0F766E] hover:border-[#0F766E]/40 text-xs font-semibold cursor-pointer gap-2"
              >
                <RefreshCw
                  className={cn(
                    'h-3.5 w-3.5 text-[#0F766E]',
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
                Add Brand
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

        {/* 3-Card KPI Summary Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
          >
            <Card className="relative overflow-hidden border-[#0F766E]/25 rounded-2xl bg-gradient-to-br from-teal-50/60 via-white to-white shadow-sm">
              <div className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-[#0F766E] via-[#14B8A6] to-[#2DD4BF]" />
              <CardContent className="p-5 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Total Brands
                  </span>
                  <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1.5 tabular-nums">
                    {stats.totalCount}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Registered labels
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
            <Card className="border-slate-200/80 rounded-2xl bg-white shadow-sm hover:border-amber-300 transition-all">
              <CardContent className="p-5 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Featured Brands
                  </span>
                  <p className="text-2xl sm:text-3xl font-bold text-amber-600 mt-1.5 tabular-nums">
                    {stats.featuredCount}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Homepage highlights
                  </p>
                </div>
                <div className="h-11 w-11 rounded-xl bg-amber-50 border border-amber-200/70 text-amber-600 flex items-center justify-center shrink-0">
                  <Star className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12, duration: 0.35 }}
          >
            <Card className="border-slate-200/80 rounded-2xl bg-white shadow-sm hover:border-[#0F766E]/35 transition-all">
              <CardContent className="p-5 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Active Status
                  </span>
                  <p className="text-2xl sm:text-3xl font-bold text-[#0F766E] mt-1.5 tabular-nums">
                    {stats.activeCount}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Live on storefront
                  </p>
                </div>
                <div className="h-11 w-11 rounded-xl bg-teal-50 border border-teal-200/70 text-[#0F766E] flex items-center justify-center shrink-0">
                  <TrendingUp className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Brands Table Card */}
        <Card className="border-slate-200/80 rounded-2xl bg-white shadow-sm overflow-hidden">
          <CardContent className="p-5 sm:p-6 space-y-5">
            {/* Toolbar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-100/90 border border-slate-200/70 w-full sm:w-fit">
                {filterTabs.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setBrandFilter(tab.key)}
                    className={cn(
                      'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer flex-1 sm:flex-initial',
                      brandFilter === tab.key
                        ? 'bg-white text-[#0F766E] shadow-xs font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    )}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={cn(
                        'px-1.5 py-0.5 rounded-full text-[10px] font-semibold tabular-nums',
                        brandFilter === tab.key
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
                  placeholder="Search brands by label or slug..."
                  className="pl-10 bg-slate-50/70 border-slate-200 hover:border-slate-300 focus:border-[#0F766E] h-10 rounded-xl transition-all"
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
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-600 py-3.5">
                        <Button
                          variant="ghost"
                          onClick={() =>
                            brandTable
                              .getColumn('name')
                              ?.toggleSorting(
                                brandTable.getColumn('name')?.getIsSorted() ===
                                  'asc'
                              )
                          }
                          className="p-0 font-semibold hover:bg-transparent text-xs uppercase tracking-wider text-slate-600"
                        >
                          Brand <ArrowUpDown className="ml-1.5 h-3 w-3" />
                        </Button>
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-600 py-3.5">
                        Slug
                      </TableHead>
                      <TableHead className="text-center font-semibold text-xs uppercase tracking-wider text-slate-600 py-3.5">
                        <Button
                          variant="ghost"
                          onClick={() =>
                            brandTable
                              .getColumn('productCount')
                              ?.toggleSorting(
                                brandTable
                                  .getColumn('productCount')
                                  ?.getIsSorted() === 'asc'
                              )
                          }
                          className="p-0 font-semibold hover:bg-transparent text-xs uppercase tracking-wider text-slate-600"
                        >
                          Products <ArrowUpDown className="ml-1.5 h-3 w-3" />
                        </Button>
                      </TableHead>
                      <TableHead className="text-center font-semibold text-xs uppercase tracking-wider text-slate-600 py-3.5">
                        <Button
                          variant="ghost"
                          onClick={() =>
                            brandTable
                              .getColumn('order')
                              ?.toggleSorting(
                                brandTable.getColumn('order')?.getIsSorted() ===
                                  'asc'
                              )
                          }
                          className="p-0 font-semibold hover:bg-transparent text-xs uppercase tracking-wider text-slate-600"
                        >
                          Sort Order <ArrowUpDown className="ml-1.5 h-3 w-3" />
                        </Button>
                      </TableHead>
                      <TableHead className="text-center font-semibold text-xs uppercase tracking-wider text-slate-600 py-3.5">
                        Status
                      </TableHead>
                      <TableHead className="text-center font-semibold text-xs uppercase tracking-wider text-slate-600 py-3.5">
                        Featured
                      </TableHead>
                      <TableHead className="w-16 py-3.5 text-right font-semibold text-xs uppercase tracking-wider text-slate-600">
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
                    ) : brandTable.getRowModel().rows.length ? (
                      brandTable.getRowModel().rows.map((row) => {
                        const brand = row.original;
                        const idx = row.index;
                        return (
                          <TableRow
                            key={row.id}
                            onClick={() => setSelectedBrand(brand)}
                            className="hover:bg-teal-50/35 border-b border-slate-100 transition-colors cursor-pointer group/row"
                          >
                            <TableCell className="py-3.5">
                              <div className="flex items-center gap-3">
                                {brand.logoUrl ? (
                                  <img
                                    src={getImageUrl(brand.logoUrl)}
                                    alt={brand.name}
                                    className="h-10 w-10 rounded-xl object-cover border border-slate-200 flex-shrink-0"
                                  />
                                ) : (
                                  <div
                                    className={cn(
                                      'h-10 w-10 rounded-xl border flex items-center justify-center font-bold text-xs flex-shrink-0',
                                      BRAND_AVATAR_STYLES[
                                        idx % BRAND_AVATAR_STYLES.length
                                      ]
                                    )}
                                  >
                                    {brand.name.substring(0, 2).toUpperCase()}
                                  </div>
                                )}
                                <div className="flex flex-col min-w-0">
                                  <p className="text-sm font-semibold text-slate-900 truncate">
                                    {brand.name}
                                  </p>
                                  <p className="text-xs text-slate-500 truncate">
                                    {brand.description || '—'}
                                  </p>
                                </div>
                              </div>
                            </TableCell>

                            <TableCell className="py-3.5">
                              <span className="font-mono font-semibold text-xs bg-slate-100 border border-slate-200/80 text-slate-700 px-2.5 py-1 rounded-lg select-all group-hover/row:border-[#0F766E]/30 transition-colors">
                                {brand.slug}
                              </span>
                            </TableCell>

                            <TableCell className="py-3.5 text-center font-semibold text-sm text-slate-900 tabular-nums">
                              {brand.productCount} SKUs
                            </TableCell>

                            <TableCell className="py-3.5 text-center text-sm text-slate-600 tabular-nums">
                              #{brand.order}
                            </TableCell>

                            <TableCell className="py-3.5 text-center">
                              <Badge
                                className={cn(
                                  'rounded-full px-2.5 py-0.5 text-[11px] font-semibold border select-none',
                                  brand.status === 'active'
                                    ? 'bg-teal-50 text-[#0F766E] border-teal-200'
                                    : 'bg-slate-100 text-slate-600 border-slate-200'
                                )}
                              >
                                {brand.status === 'active'
                                  ? 'Active'
                                  : 'Inactive'}
                              </Badge>
                            </TableCell>

                            <TableCell className="py-3.5">
                              <div className="flex justify-center">
                                {brand.isFeatured ? (
                                  <Star className="h-4 w-4 text-amber-500" />
                                ) : (
                                  <span className="text-slate-300 text-xs">
                                    —
                                  </span>
                                )}
                              </div>
                            </TableCell>

                            <TableCell
                              className="py-3.5 text-right"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <DropdownMenu>
                                <DropdownMenuTrigger
                                  render={
                                    <button
                                      type="button"
                                      aria-label={`Actions for ${brand.name}`}
                                      className="h-8 w-8 rounded-lg hover:bg-slate-100 inline-flex items-center justify-center cursor-pointer transition-colors text-slate-500"
                                    >
                                      <MoreVertical className="h-4 w-4" />
                                    </button>
                                  }
                                />
                                <DropdownMenuContent
                                  align="end"
                                  className="p-1.5 rounded-xl bg-white border border-slate-200 shadow-lg w-40"
                                >
                                  <DropdownMenuItem
                                    onClick={() => setSelectedBrand(brand)}
                                    className="p-2 rounded-lg hover:bg-slate-50 cursor-pointer text-xs font-medium"
                                  >
                                    <Eye className="mr-2 h-3.5 w-3.5 text-[#0F766E]" />
                                    View Details
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() =>
                                      handleToggleFeatured(brand.id)
                                    }
                                    className="p-2 rounded-lg hover:bg-slate-50 cursor-pointer text-xs font-medium"
                                  >
                                    <Star className="mr-2 h-3.5 w-3.5 text-amber-500" />
                                    {brand.isFeatured
                                      ? 'Unfeature'
                                      : 'Featured Brand'}
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => handleToggleStatus(brand.id)}
                                    className="p-2 rounded-lg hover:bg-slate-50 cursor-pointer text-xs font-medium"
                                  >
                                    {brand.status === 'active' ? (
                                      <>
                                        <EyeOff className="mr-2 h-3.5 w-3.5 text-amber-500" />
                                        Mark Inactive
                                      </>
                                    ) : (
                                      <>
                                        <Globe className="mr-2 h-3.5 w-3.5 text-[#0F766E]" />
                                        Activate Brand
                                      </>
                                    )}
                                  </DropdownMenuItem>
                                  <Separator className="my-1 bg-slate-100" />
                                  <DropdownMenuItem
                                    onClick={() => handleDeleteBrand(brand.id)}
                                    className="p-2 rounded-lg hover:bg-rose-50 text-rose-600 cursor-pointer text-xs font-medium"
                                  >
                                    <Trash2 className="mr-2 h-3.5 w-3.5 text-rose-600" />
                                    Delete
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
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
                              No matching brands found
                            </p>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>

              {filteredBrands.length > 0 && (
                <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 bg-slate-50/70 text-xs">
                  <span className="text-slate-500 font-medium">
                    Showing {brandTable.getRowModel().rows.length} of{' '}
                    {filteredBrands.length} records
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8 rounded-lg border-slate-200 bg-white"
                      onClick={() => brandTable.previousPage()}
                      disabled={!brandTable.getCanPreviousPage()}
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </Button>
                    <span className="px-2.5 font-semibold text-slate-700 text-xs tabular-nums">
                      {brandTable.getState().pagination.pageIndex + 1} /{' '}
                      {brandTable.getPageCount() || 1}
                    </span>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8 rounded-lg border-slate-200 bg-white"
                      onClick={() => brandTable.nextPage()}
                      disabled={!brandTable.getCanNextPage()}
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Add Brand Right Slide Drawer */}
        <Sheet open={isAddOpen} onOpenChange={setIsAddOpen}>
          <SheetContent
            side="right"
            className="w-full sm:max-w-[480px] p-0 overflow-hidden flex flex-col h-full bg-white border-l border-slate-200"
          >
            <SheetHeader className="p-6 border-b border-slate-100">
              <SheetTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[#0F766E]" />
                Add Brand Label
              </SheetTitle>
              <SheetDescription className="text-sm text-slate-500">
                Set brand name, slug details, order priorities and homepage
                highlighting visibility.
              </SheetDescription>
            </SheetHeader>
            <form
              onSubmit={handleCreateBrand}
              className="flex flex-col flex-1 overflow-hidden"
            >
              <div className="flex-1 overflow-y-auto p-6 space-y-5">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="name"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Brand Name
                  </Label>
                  <div className="relative">
                    <Tag className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      id="name"
                      required
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      placeholder="Enter brand name"
                      className="pl-10 h-11 rounded-xl border-slate-200 focus:border-[#0F766E]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="slug"
                      className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      URL Slug
                    </Label>
                    <div className="relative">
                      <Hash className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <Input
                        id="slug"
                        value={formData.slug}
                        onChange={(e) =>
                          setFormData({ ...formData, slug: e.target.value })
                        }
                        placeholder="fciseller-original"
                        className="pl-10 h-11 rounded-xl border-slate-200 focus:border-[#0F766E]"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="order"
                      className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Sort Order
                    </Label>
                    <Input
                      id="order"
                      type="number"
                      value={formData.order}
                      onChange={(e) =>
                        setFormData({ ...formData, order: e.target.value })
                      }
                      className="h-11 rounded-xl border-slate-200 focus:border-[#0F766E]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="description"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Brand Bio / Description
                  </Label>
                  <textarea
                    id="description"
                    rows={4}
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    placeholder="Describe this brand catalog focus..."
                    className="w-full p-3 rounded-xl border border-slate-200 bg-white text-sm focus:border-[#0F766E] outline-none resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="logo"
                      className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Brand Logo
                    </Label>
                    <div className="flex items-center gap-2">
                      <Input
                        id="logo"
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            setLogoFile(e.target.files[0]);
                          }
                        }}
                        className="rounded-xl border-slate-200 cursor-pointer pt-2 text-xs"
                      />
                      {logoFile && (
                        <div className="w-10 h-10 rounded-lg border border-slate-200 overflow-hidden flex-shrink-0 relative group">
                          <img
                            src={URL.createObjectURL(logoFile)}
                            alt="logo preview"
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => setLogoFile(null)}
                            className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="banner"
                      className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Brand Banner
                    </Label>
                    <div className="flex items-center gap-2">
                      <Input
                        id="banner"
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            setBannerFile(e.target.files[0]);
                          }
                        }}
                        className="rounded-xl border-slate-200 cursor-pointer pt-2 text-xs"
                      />
                      {bannerFile && (
                        <div className="w-10 h-10 rounded-lg border border-slate-200 overflow-hidden flex-shrink-0 relative group">
                          <img
                            src={URL.createObjectURL(bannerFile)}
                            alt="banner preview"
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => setBannerFile(null)}
                            className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2.5 pt-1">
                  <Checkbox
                    id="isFeatured"
                    checked={formData.isFeatured}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, isFeatured: !!checked })
                    }
                    className="rounded border-slate-300 data-[state=checked]:bg-[#0F766E] data-[state=checked]:border-[#0F766E]"
                  />
                  <Label
                    htmlFor="isFeatured"
                    className="text-sm font-medium text-slate-700 cursor-pointer select-none"
                  >
                    Highlight this brand as Featured on the homepage
                  </Label>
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
                  Save Brand
                </Button>
              </SheetFooter>
            </form>
          </SheetContent>
        </Sheet>

        {/* Quick View Details Right Slide Drawer */}
        <Sheet
          open={selectedBrand !== null}
          onOpenChange={(open) => {
            if (!open) setSelectedBrand(null);
          }}
        >
          <SheetContent
            side="right"
            className="w-full sm:max-w-xl p-0 overflow-hidden flex flex-col h-full bg-white border-l border-slate-200"
          >
            {selectedBrand && (
              <>
                <div className="p-6 border-b border-slate-100 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono font-bold text-sm bg-slate-100 border border-slate-200 px-3 py-1 rounded-lg select-all">
                        {selectedBrand.slug}
                      </span>
                      <Badge
                        className={cn(
                          'rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize',
                          selectedBrand.status === 'active'
                            ? 'bg-teal-50 text-[#0F766E] border-teal-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        )}
                      >
                        {selectedBrand.status}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        className={cn(
                          'h-9 w-9 rounded-lg border-slate-200',
                          selectedBrand.isFeatured &&
                            'text-amber-500 bg-amber-50 border-amber-200'
                        )}
                        onClick={() => handleToggleFeatured(selectedBrand.id)}
                        title="Toggle Featured"
                      >
                        <Star className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 rounded-lg text-rose-500 hover:bg-rose-50"
                        onClick={() => handleDeleteBrand(selectedBrand.id)}
                        title="Delete Brand"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">
                      {selectedBrand.name}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Hierarchy Position Order: #{selectedBrand.order}
                    </p>
                  </div>
                </div>

                <ScrollArea className="flex-1 p-6 space-y-6 h-full overflow-y-auto">
                  {selectedBrand.bannerUrl ? (
                    <div className="w-full h-36 rounded-xl border border-slate-200 overflow-hidden relative mb-4">
                      <img
                        src={getImageUrl(selectedBrand.bannerUrl)}
                        alt={selectedBrand.name}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-3 right-3 text-xs font-semibold bg-white/90 text-slate-800 px-2.5 py-0.5 rounded-md border border-slate-200">
                        Brand Banner
                      </span>
                    </div>
                  ) : selectedBrand.logoUrl ? (
                    <div className="w-full h-36 rounded-xl border border-slate-200 overflow-hidden relative mb-4 flex items-center justify-center bg-slate-50">
                      <img
                        src={getImageUrl(selectedBrand.logoUrl)}
                        alt={selectedBrand.name}
                        className="w-16 h-16 object-cover rounded-lg"
                      />
                      <span className="absolute bottom-3 right-3 text-xs font-semibold bg-white/90 text-slate-800 px-2.5 py-0.5 rounded-md border border-slate-200">
                        Brand Logo
                      </span>
                    </div>
                  ) : null}

                  <div className="grid grid-cols-2 gap-4">
                    <Card className="border-slate-200/80 bg-slate-50/70 shadow-none rounded-xl">
                      <CardContent className="p-4">
                        <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                          <Package className="h-3.5 w-3.5 text-[#0F766E]" />
                          Catalog Products
                        </span>
                        <h4 className="text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">
                          {selectedBrand.productCount} SKUs
                        </h4>
                      </CardContent>
                    </Card>

                    <Card className="border-slate-200/80 bg-slate-50/70 shadow-none rounded-xl">
                      <CardContent className="p-4">
                        <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                          <Crown className="h-3.5 w-3.5 text-[#0F766E]" />
                          Label Status
                        </span>
                        <h4 className="text-lg font-bold text-slate-900 mt-2 capitalize">
                          {selectedBrand.status}
                        </h4>
                      </CardContent>
                    </Card>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Brand Narrative
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {selectedBrand.description ||
                        'No narrative set for this label brand.'}
                    </p>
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
