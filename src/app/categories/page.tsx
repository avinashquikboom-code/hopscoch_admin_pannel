'use client';

import React, {
  useState,
  Fragment,
  useMemo,
  useEffect,
  useCallback,
} from 'react';
import { API_BASE, getImageUrl } from '@/lib/api';
import { AdminLayout } from '@/components/layout/admin-layout';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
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
  SheetTrigger,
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
  Edit,
  Trash2,
  Eye,
  Save,
  ChevronRight,
  ChevronDown,
  ChevronLeft,
  Layers,
  FolderOpen,
  Tag,
  Hash,
  AlignLeft,
  FolderTree,
  Globe,
  Sparkles,
  ListCollapse,
  EyeOff,
  X,
  ArrowUpDown,
  AlertTriangle,
  Package,
  RefreshCw,
  XCircle,
} from '@/components/icons/fa-icons';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';

interface SubCategoryItem {
  id: string;
  name: string;
  slug: string;
  productCount: number;
}

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  order: number;
  isVisible: boolean;
  productCount: number;
  iconUrl: string;
  bannerUrl: string;
  children: SubCategoryItem[];
}

type VisibilityFilter = 'all' | 'visible' | 'hidden';

function authHeaders(): HeadersInit {
  const token =
    typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

/**
 * Uploads one category image to S3 via the admin upload endpoint and returns its URL.
 * Throws with the server's message on failure, so a failed upload is never saved
 * silently as "no image". The original file is uploaded unmodified (no crop/resize).
 */
async function uploadCategoryImage(file: File): Promise<string> {
  const token =
    typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
  const fd = new FormData();
  // `folder` must precede `file` so multer has parsed it when the controller runs.
  fd.append('folder', 'categories');
  fd.append('file', file);
  const res = await fetch(`${API_BASE}/api/admin/upload`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: fd,
  });
  const isJson = (res.headers.get('content-type') || '').includes('application/json');
  const json = isJson ? await res.json().catch(() => null) : null;
  if (!res.ok) {
    throw new Error(json?.message || `Image upload failed for "${file.name}" (HTTP ${res.status})`);
  }
  const url: string = json?.data?.url || json?.url || '';
  if (!url) throw new Error(`Image upload for "${file.name}" returned no URL`);
  return url;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalizeCategory(raw: any): CategoryItem {
  return {
    id: String(raw.id || raw._id || Math.random()),
    name: raw.name || 'Unnamed Category',
    slug: raw.slug || raw.name?.toLowerCase().replace(/\s+/g, '-') || '',
    description: raw.description || '',
    order: Number(raw.order || raw.sortOrder || raw.displayOrder || 1),
    isVisible: raw.isVisible ?? raw.isFeatured ?? raw.isActive ?? true,
    productCount: Number(raw.productCount ?? raw._count?.products ?? 0),
    iconUrl: raw.iconUrl || raw.icon_url || '',
    bannerUrl: raw.bannerUrl || raw.banner_url || '',
    children: Array.isArray(raw.children)
      ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
        raw.children.map((c: any) => ({
          id: String(c.id || c._id || Math.random()),
          name: c.name || '',
          slug: c.slug || '',
          productCount: Number(c.productCount ?? c._count?.products ?? 0),
        }))
      : [],
  };
}

export default function CategoriesPage() {
  const [categoriesList, setCategoriesList] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [visibilityFilter, setVisibilityFilter] =
    useState<VisibilityFilter>('all');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<string[]>([]);
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    order: '1',
    isVisible: true,
  });
  const [iconFile, setIconFile] = useState<File | null>(null);
  const [bannerFiles, setBannerFiles] = useState<File[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<CategoryItem | null>(
    null
  );

  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editSlug, setEditSlug] = useState('');
  const [editOrder, setEditOrder] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editIconFile, setEditIconFile] = useState<File | null>(null);
  const [editBannerFile, setEditBannerFile] = useState<File | null>(null);
  const [isSavingCategory, setIsSavingCategory] = useState(false);
  const [sorting, setSorting] = useState<SortingState>([]);

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/categories`, {
        headers: authHeaders(),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Failed to load categories');
      const raw = json.data ?? json.categories ?? json ?? [];
      setCategoriesList(Array.isArray(raw) ? raw.map(normalizeCategory) : []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load categories');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/categories`, {
          headers: authHeaders(),
        });
        const json = await res.json();
        if (!active) return;
        if (!res.ok)
          throw new Error(json.message || 'Failed to load categories');
        const raw = json.data ?? json.categories ?? json ?? [];
        setCategoriesList(Array.isArray(raw) ? raw.map(normalizeCategory) : []);
      } catch (e: unknown) {
        if (active) {
          setError(
            e instanceof Error ? e.message : 'Failed to load categories'
          );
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

  const toggleCategory = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedCategories((prev) =>
      prev.includes(id)
        ? prev.filter((catId) => catId !== id)
        : [...prev, id]
    );
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    let iconUrl = '';
    let bannerUrl = '';

    try {
      if (iconFile) {
        iconUrl = await uploadCategoryImage(iconFile);
      }
      if (bannerFiles.length > 0) {
        const uploadedUrls: string[] = [];
        for (const file of bannerFiles) {
          uploadedUrls.push(await uploadCategoryImage(file));
        }
        bannerUrl = uploadedUrls.join(',');
      }
    } catch (err: unknown) {
      // Do not create the category without the images the admin selected.
      toast.error(err instanceof Error ? err.message : 'Category image upload failed');
      return;
    }

    const body = {
      name: formData.name,
      slug: formData.slug || formData.name.toLowerCase().replace(/\s+/g, '-'),
      description: formData.description,
      order: parseInt(formData.order, 10) || 1,
      isVisible: formData.isVisible,
      iconUrl,
      bannerUrl,
    };
    try {
      const res = await fetch(`${API_BASE}/api/categories`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const json = await res.json();
        throw new Error(json.message || 'Failed to create category');
      }

      toast.success('Category added successfully');
      await fetchCategories();
      setIsAddOpen(false);
      setIconFile(null);
      setBannerFiles([]);
      setFormData({
        name: '',
        slug: '',
        description: '',
        order: '1',
        isVisible: true,
      });
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to create category'
      );
    }
  };

  const handleToggleVisibility = async (catId: string) => {
    const target = categoriesList.find((c) => c.id === catId);
    if (!target) return;

    const newVisibility = !target.isVisible;
    setCategoriesList((prev) =>
      prev.map((c) =>
        c.id === catId ? { ...c, isVisible: newVisibility } : c
      )
    );
    setSelectedCategory((prev) =>
      prev && prev.id === catId ? { ...prev, isVisible: newVisibility } : prev
    );
    try {
      const res = await fetch(`${API_BASE}/api/categories/${catId}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ isVisible: newVisibility }),
      });

      if (!res.ok) {
        throw new Error('Failed to update visibility');
      }

      toast.success(
        `Category ${newVisibility ? 'made visible' : 'hidden'} successfully`
      );
    } catch (e: unknown) {
      toast.error(
        e instanceof Error ? e.message : 'Failed to update visibility'
      );
      setCategoriesList((prev) =>
        prev.map((c) =>
          c.id === catId ? { ...c, isVisible: target.isVisible } : c
        )
      );
    }
  };

  const handleDeleteCategory = async (catId: string) => {
    try {
      const res = await fetch(`${API_BASE}/api/categories/${catId}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });

      if (!res.ok) {
        throw new Error('Failed to delete category');
      }

      setCategoriesList((prev) => prev.filter((c) => c.id !== catId));
      setSelectedCategory(null);
      toast.success('Category deleted successfully');
    } catch (e: unknown) {
      toast.error(
        e instanceof Error ? e.message : 'Failed to delete category'
      );
    }
  };

  const handleSaveCategory = async () => {
    if (!selectedCategory || isSavingCategory) return;
    setIsSavingCategory(true);

    try {
      // Only send image fields when the admin picked a replacement, so saving
      // text edits never clears or overwrites an existing image.
      const imagePatch: { iconUrl?: string; bannerUrl?: string } = {};
      if (editIconFile) {
        imagePatch.iconUrl = await uploadCategoryImage(editIconFile);
      }
      if (editBannerFile) {
        // Replace the main (first) banner, keep any additional banners.
        const newMain = await uploadCategoryImage(editBannerFile);
        const rest = (selectedCategory.bannerUrl || '').split(',').filter(Boolean).slice(1);
        imagePatch.bannerUrl = [newMain, ...rest].join(',');
      }

      const updated: CategoryItem = {
        ...selectedCategory,
        name: editName,
        slug: editSlug,
        order: parseInt(editOrder, 10) || 1,
        description: editDesc,
        ...imagePatch,
      };

      const res = await fetch(
        `${API_BASE}/api/categories/${selectedCategory.id}`,
        {
          method: 'PUT',
          headers: authHeaders(),
          body: JSON.stringify({
            name: editName,
            slug: editSlug,
            order: parseInt(editOrder, 10) || 1,
            description: editDesc,
            ...imagePatch,
          }),
        }
      );

      if (!res.ok) {
        const json = await res.json().catch(() => null);
        throw new Error(json?.message || 'Failed to update category');
      }

      setCategoriesList((prev) =>
        prev.map((c) => (c.id === selectedCategory.id ? updated : c))
      );
      setSelectedCategory(updated);
      setIsEditing(false);
      setEditIconFile(null);
      setEditBannerFile(null);
      toast.success('Category updated successfully');
    } catch (e: unknown) {
      toast.error(
        e instanceof Error ? e.message : 'Failed to update category'
      );
    } finally {
      setIsSavingCategory(false);
    }
  };

  const stats = useMemo(() => {
    const totalCount = categoriesList.length;
    const subcount = categoriesList.reduce(
      (acc, cat) => acc + (cat.children?.length || 0),
      0
    );
    const visibleCount = categoriesList.filter((c) => c.isVisible).length;
    const hiddenCount = totalCount - visibleCount;
    const totalProductCount = categoriesList.reduce(
      (acc, cat) => acc + (cat.productCount || 0),
      0
    );
    return {
      totalCount,
      subcount,
      visibleCount,
      hiddenCount,
      totalProductCount,
    };
  }, [categoriesList]);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return categoriesList.filter((category) => {
      const matchesSearch =
        !q ||
        category.name.toLowerCase().includes(q) ||
        category.slug.toLowerCase().includes(q);
      if (!matchesSearch) return false;
      if (visibilityFilter === 'visible') return category.isVisible;
      if (visibilityFilter === 'hidden') return !category.isVisible;
      return true;
    });
  }, [categoriesList, searchQuery, visibilityFilter]);

  const categoryColumns = useMemo<ColumnDef<CategoryItem>[]>(
    () => [
      { accessorKey: 'name', header: 'Name' },
      { accessorKey: 'slug', header: 'Slug' },
      { accessorKey: 'productCount', header: 'Products' },
      { accessorKey: 'order', header: 'Order' },
    ],
    []
  );

  const catTable = useReactTable({
    data: filteredCategories,
    columns: categoryColumns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 10 } },
  });

  const filterTabs: { key: VisibilityFilter; label: string; count: number }[] =
    [
      { key: 'all', label: 'All', count: stats.totalCount },
      { key: 'visible', label: 'Visible', count: stats.visibleCount },
      { key: 'hidden', label: 'Hidden', count: stats.hiddenCount },
    ];

  return (
    <AdminLayout>
      <div className="space-y-6 pb-12">
        <PageHeader
          titlePart1="Category"
          titlePart2="Management"
          badgeText="Categories Command Center"
          subtitle="Organize products into collections, departments, and subcategories."
          actions={
            <div className="flex items-center gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={fetchCategories}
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
                Add Category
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

        {/* 4-Card KPI Summary Grid */}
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
                    Departments
                  </span>
                  <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1.5 tabular-nums">
                    {stats.totalCount}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Primary categories
                  </p>
                </div>
                <div className="h-11 w-11 rounded-xl bg-[#0F766E] text-white flex items-center justify-center shrink-0 shadow-sm shadow-[#0F766E]/25">
                  <Layers className="h-5 w-5" />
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
                    Subcategories
                  </span>
                  <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1.5 tabular-nums">
                    {stats.subcount}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Mapped child nodes
                  </p>
                </div>
                <div className="h-11 w-11 rounded-xl bg-teal-50 border border-teal-200/70 text-[#0F766E] flex items-center justify-center shrink-0">
                  <FolderOpen className="h-5 w-5" />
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
                <div className="min-w-0">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Visible Online
                  </span>
                  <p className="text-2xl sm:text-3xl font-bold text-[#0F766E] mt-1.5 tabular-nums">
                    {stats.visibleCount}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {stats.hiddenCount} hidden
                  </p>
                </div>
                <div className="h-11 w-11 rounded-xl bg-teal-50 border border-teal-200/70 text-[#0F766E] flex items-center justify-center shrink-0">
                  <Globe className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18, duration: 0.35 }}
          >
            <Card className="border-slate-200/80 rounded-2xl bg-white shadow-sm hover:border-[#0F766E]/35 transition-all">
              <CardContent className="p-5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Total Products
                  </span>
                  <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1.5 tabular-nums">
                    {loading ? '—' : stats.totalProductCount}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Across departments
                  </p>
                </div>
                <div className="h-11 w-11 rounded-xl bg-teal-50 border border-teal-200/70 text-[#0F766E] flex items-center justify-center shrink-0">
                  <Package className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Categories Table Card */}
        <Card className="border-slate-200/80 rounded-2xl bg-white shadow-sm overflow-hidden">
          <CardContent className="p-5 sm:p-6 space-y-5">
            {/* Toolbar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100/90 border border-slate-200/70">
                  {filterTabs.map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setVisibilityFilter(tab.key)}
                      className={cn(
                        'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer',
                        visibilityFilter === tab.key
                          ? 'bg-white text-[#0F766E] shadow-xs font-semibold'
                          : 'text-slate-600 hover:text-slate-900'
                      )}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={cn(
                          'px-1.5 py-0.5 rounded-full text-[10px] font-semibold tabular-nums',
                          visibilityFilter === tab.key
                            ? 'bg-teal-50 text-[#0F766E]'
                            : 'bg-slate-200/70 text-slate-600'
                        )}
                      >
                        {tab.count}
                      </span>
                    </button>
                  ))}
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-xl h-9 px-3.5 text-xs font-semibold border-slate-200 text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
                  onClick={() =>
                    setExpandedCategories(
                      expandedCategories.length > 0
                        ? []
                        : categoriesList.map((c) => c.id)
                    )
                  }
                >
                  <ListCollapse className="h-3.5 w-3.5 text-[#0F766E]" />
                  {expandedCategories.length > 0
                    ? 'Collapse All'
                    : 'Expand All'}
                </Button>
              </div>

              <div className="relative w-full lg:max-w-sm group">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 group-focus-within:text-[#0F766E] transition-colors" />
                <Input
                  placeholder="Search categories by name or slug..."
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
                      <TableHead className="w-12 py-3.5" />
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-600 py-3.5">
                        <Button
                          variant="ghost"
                          onClick={() =>
                            catTable
                              .getColumn('name')
                              ?.toggleSorting(
                                catTable.getColumn('name')?.getIsSorted() ===
                                  'asc'
                              )
                          }
                          className="p-0 font-semibold hover:bg-transparent text-xs uppercase tracking-wider text-slate-600"
                        >
                          Category Name{' '}
                          <ArrowUpDown className="ml-1.5 h-3 w-3" />
                        </Button>
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-600 py-3.5">
                        Slug
                      </TableHead>
                      <TableHead className="text-center font-semibold text-xs uppercase tracking-wider text-slate-600 py-3.5">
                        <Button
                          variant="ghost"
                          onClick={() =>
                            catTable
                              .getColumn('productCount')
                              ?.toggleSorting(
                                catTable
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
                            catTable
                              .getColumn('order')
                              ?.toggleSorting(
                                catTable.getColumn('order')?.getIsSorted() ===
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
                    ) : catTable.getRowModel().rows.length ? (
                      catTable.getRowModel().rows.map((row) => {
                        const category = row.original;
                        const isExpanded = expandedCategories.includes(
                          category.id
                        );
                        return (
                          <Fragment key={row.id}>
                            <TableRow
                              onClick={() => setSelectedCategory(category)}
                              className="hover:bg-teal-50/35 border-b border-slate-100 transition-colors cursor-pointer group/row"
                            >
                              <TableCell
                                className="py-3.5"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  onClick={(e) => toggleCategory(category.id, e)}
                                  className="h-8 w-8 rounded-lg hover:bg-slate-100 text-slate-500"
                                  aria-label={`Toggle subcategories for ${category.name}`}
                                >
                                  {isExpanded ? (
                                    <ChevronDown className="h-4 w-4 text-[#0F766E]" />
                                  ) : (
                                    <ChevronRight className="h-4 w-4" />
                                  )}
                                </Button>
                              </TableCell>

                              <TableCell className="py-3.5">
                                <div className="flex items-center gap-3">
                                  {category.iconUrl ? (
                                    <img
                                      src={getImageUrl(category.iconUrl)}
                                      alt={category.name}
                                      className="w-8 h-8 rounded-lg object-cover border border-slate-200 flex-shrink-0"
                                    />
                                  ) : (
                                    <div className="w-8 h-8 rounded-lg bg-teal-50 border border-teal-200/70 flex items-center justify-center text-[#0F766E] shrink-0">
                                      <Layers className="h-4 w-4" />
                                    </div>
                                  )}
                                  <div className="min-w-0">
                                    <span className="font-semibold text-sm text-slate-900 block truncate">
                                      {category.name}
                                    </span>
                                    {category.children.length > 0 && (
                                      <span className="text-[11px] text-slate-400">
                                        {category.children.length} subcategories
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </TableCell>

                              <TableCell className="py-3.5">
                                <span className="font-mono font-semibold text-xs bg-slate-100 border border-slate-200/80 text-slate-700 px-2.5 py-1 rounded-lg select-all group-hover/row:border-[#0F766E]/30 transition-colors">
                                  {category.slug}
                                </span>
                              </TableCell>

                              <TableCell className="py-3.5 text-center text-sm font-semibold text-slate-900 tabular-nums">
                                {category.productCount} products
                              </TableCell>

                              <TableCell className="py-3.5 text-center text-sm text-slate-600 tabular-nums">
                                #{category.order}
                              </TableCell>

                              <TableCell className="py-3.5 text-center">
                                <Badge
                                  className={cn(
                                    'rounded-full px-2.5 py-0.5 text-[11px] font-semibold border select-none',
                                    category.isVisible
                                      ? 'bg-teal-50 text-[#0F766E] border-teal-200'
                                      : 'bg-slate-100 text-slate-600 border-slate-200'
                                  )}
                                >
                                  {category.isVisible ? 'Visible' : 'Hidden'}
                                </Badge>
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
                                        aria-label={`Actions for ${category.name}`}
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
                                      onClick={() =>
                                        setSelectedCategory(category)
                                      }
                                      className="p-2 rounded-lg hover:bg-slate-50 cursor-pointer text-xs font-medium"
                                    >
                                      <Eye className="mr-2 h-3.5 w-3.5 text-[#0F766E]" />
                                      View Details
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() =>
                                        handleToggleVisibility(category.id)
                                      }
                                      className="p-2 rounded-lg hover:bg-slate-50 cursor-pointer text-xs font-medium"
                                    >
                                      {category.isVisible ? (
                                        <>
                                          <EyeOff className="mr-2 h-3.5 w-3.5 text-amber-500" />
                                          Hide Online
                                        </>
                                      ) : (
                                        <>
                                          <Globe className="mr-2 h-3.5 w-3.5 text-[#0F766E]" />
                                          Make Visible
                                        </>
                                      )}
                                    </DropdownMenuItem>
                                    <Separator className="my-1 bg-slate-100" />
                                    <DropdownMenuItem
                                      onClick={() =>
                                        handleDeleteCategory(category.id)
                                      }
                                      className="p-2 rounded-lg hover:bg-rose-50 text-rose-600 cursor-pointer text-xs font-medium"
                                    >
                                      <Trash2 className="mr-2 h-3.5 w-3.5 text-rose-600" />
                                      Delete
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </TableCell>
                            </TableRow>

                            {/* Nested Subcategories */}
                            {isExpanded &&
                              category.children &&
                              category.children.map((child) => (
                                <TableRow
                                  key={child.id}
                                  className="bg-slate-50/60 hover:bg-slate-100/70 border-b border-slate-100 cursor-pointer"
                                  onClick={() =>
                                    setSelectedCategory({
                                      ...category,
                                      name: `${category.name} > ${child.name}`,
                                      slug: child.slug,
                                      productCount: child.productCount,
                                      children: [],
                                    })
                                  }
                                >
                                  <TableCell className="py-3" />
                                  <TableCell className="py-3 pl-8">
                                    <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
                                      <FolderTree className="h-3.5 w-3.5 text-[#0F766E]" />
                                      <span>{child.name}</span>
                                    </div>
                                  </TableCell>
                                  <TableCell className="py-3">
                                    <span className="font-mono text-[11px] bg-white border border-slate-200 text-slate-600 px-2 py-0.5 rounded-md select-all">
                                      {child.slug}
                                    </span>
                                  </TableCell>
                                  <TableCell className="py-3 text-center text-xs font-medium text-slate-600 tabular-nums">
                                    {child.productCount} products
                                  </TableCell>
                                  <TableCell className="py-3 text-center text-xs text-slate-400">
                                    —
                                  </TableCell>
                                  <TableCell className="py-3 text-center">
                                    <Badge className="bg-teal-50 text-[#0F766E] border-teal-200 rounded-full px-2 py-0.5 text-[10px] font-semibold border">
                                      Active
                                    </Badge>
                                  </TableCell>
                                  <TableCell
                                    className="py-3 text-right"
                                    onClick={(e) => e.stopPropagation()}
                                  />
                                </TableRow>
                              ))}
                          </Fragment>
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
                              No matching categories found
                            </p>
                            <p className="text-xs text-slate-400">
                              Try adjusting your search query or visibility
                              filter.
                            </p>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>

              {filteredCategories.length > 0 && (
                <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 bg-slate-50/70 text-xs">
                  <span className="text-slate-500 font-medium">
                    Showing {catTable.getRowModel().rows.length} of{' '}
                    {filteredCategories.length} categories
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8 rounded-lg border-slate-200 bg-white"
                      onClick={() => catTable.previousPage()}
                      disabled={!catTable.getCanPreviousPage()}
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </Button>
                    <span className="px-2.5 font-semibold text-slate-700 text-xs tabular-nums">
                      {catTable.getState().pagination.pageIndex + 1} /{' '}
                      {catTable.getPageCount() || 1}
                    </span>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8 rounded-lg border-slate-200 bg-white"
                      onClick={() => catTable.nextPage()}
                      disabled={!catTable.getCanNextPage()}
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Add Category Slide Drawer */}
        <Sheet open={isAddOpen} onOpenChange={setIsAddOpen}>
          <SheetContent
            side="right"
            className="w-full sm:max-w-[480px] p-0 overflow-hidden flex flex-col h-full bg-white border-l border-slate-200"
          >
            <SheetHeader className="p-6 border-b border-slate-100">
              <SheetTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[#0F766E]" />
                Add New Category
              </SheetTitle>
              <SheetDescription className="text-sm text-slate-500">
                Create a new product category or department to organize your
                store inventory.
              </SheetDescription>
            </SheetHeader>
            <form
              onSubmit={handleAddCategory}
              className="flex flex-col flex-1 overflow-hidden"
            >
              <div className="flex-1 overflow-y-auto p-6 space-y-5">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="name"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1"
                  >
                    Category Name <span className="text-rose-500">*</span>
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
                      placeholder="Enter category name"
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
                        placeholder="summer-collection"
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
                    Description
                  </Label>
                  <div className="relative">
                    <AlignLeft className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <Textarea
                      id="description"
                      rows={4}
                      value={formData.description}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          description: e.target.value,
                        })
                      }
                      placeholder="Describe this category to help customers understand what products it contains..."
                      className="pl-10 rounded-xl border-slate-200 focus:border-[#0F766E] resize-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="icon"
                      className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Category Icon
                    </Label>
                    <div className="flex items-center gap-2">
                      <Input
                        id="icon"
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            setIconFile(e.target.files[0]);
                          }
                        }}
                        className="rounded-xl border-slate-200 cursor-pointer pt-2 text-xs"
                      />
                      {iconFile && (
                        <div className="w-10 h-10 rounded-lg border border-slate-200 overflow-hidden flex-shrink-0 relative group">
                          <img
                            src={URL.createObjectURL(iconFile)}
                            alt="icon preview"
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => setIconFile(null)}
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
                      Banners (Multiple)
                    </Label>
                    <div className="flex flex-col gap-2">
                      <Input
                        id="banner"
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={(e) => {
                          if (e.target.files) {
                            const selectedFiles = Array.from(e.target.files);
                            setBannerFiles((prev) => [
                              ...prev,
                              ...selectedFiles,
                            ]);
                          }
                        }}
                        className="rounded-xl border-slate-200 cursor-pointer pt-2 text-xs"
                      />
                      {bannerFiles.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-1">
                          {bannerFiles.map((file, index) => (
                            <div
                              key={index}
                              className="w-10 h-10 rounded-lg border border-slate-200 overflow-hidden flex-shrink-0 relative group"
                            >
                              <img
                                src={URL.createObjectURL(file)}
                                alt={`banner preview ${index}`}
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setBannerFiles((prev) =>
                                    prev.filter((_, i) => i !== index)
                                  )
                                }
                                className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2.5 pt-1">
                  <Checkbox
                    id="isVisible"
                    checked={formData.isVisible}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, isVisible: !!checked })
                    }
                    className="rounded border-slate-300 data-[state=checked]:bg-[#0F766E] data-[state=checked]:border-[#0F766E]"
                  />
                  <Label
                    htmlFor="isVisible"
                    className="text-sm font-medium text-slate-700 cursor-pointer select-none"
                  >
                    Make this category visible on the website immediately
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
                  Save Category
                </Button>
              </SheetFooter>
            </form>
          </SheetContent>
        </Sheet>

        {/* Quick View Category Details Drawer */}
        <Sheet
          open={selectedCategory !== null}
          onOpenChange={(open) => {
            if (!open) {
              setSelectedCategory(null);
              setIsEditing(false);
            }
          }}
        >
          <SheetTrigger nativeButton={false} render={<span />} />
          <SheetContent
            side="right"
            className="w-full sm:max-w-xl p-0 overflow-hidden flex flex-col h-full bg-white border-l border-slate-200"
          >
            {selectedCategory && (
              <>
                <div className="p-6 border-b border-slate-100 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono font-bold text-sm bg-slate-100 border border-slate-200 px-3 py-1 rounded-lg select-all">
                        {selectedCategory.slug}
                      </span>
                      <Badge
                        className={cn(
                          'rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                          selectedCategory.isVisible
                            ? 'bg-teal-50 text-[#0F766E] border-teal-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        )}
                      >
                        {selectedCategory.isVisible ? 'Visible' : 'Hidden'}
                      </Badge>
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
                            handleSaveCategory();
                          } else {
                            setEditName(selectedCategory.name);
                            setEditSlug(selectedCategory.slug);
                            setEditOrder(String(selectedCategory.order));
                            setEditDesc(selectedCategory.description);
                            setEditIconFile(null);
                            setEditBannerFile(null);
                            setIsEditing(true);
                          }
                        }}
                        title={
                          isEditing
                            ? 'Save Category Details'
                            : 'Edit Category Details'
                        }
                      >
                        {isEditing ? (
                          <Save className="h-4 w-4" />
                        ) : (
                          <Edit className="h-4 w-4" />
                        )}
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-9 w-9 rounded-lg border-slate-200"
                        onClick={() =>
                          handleToggleVisibility(selectedCategory.id)
                        }
                        title="Toggle Visibility"
                      >
                        {selectedCategory.isVisible ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Globe className="h-4 w-4" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 rounded-lg text-rose-500 hover:bg-rose-50"
                        onClick={() =>
                          handleDeleteCategory(selectedCategory.id)
                        }
                        title="Delete Category"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <div>
                    {isEditing ? (
                      <div className="space-y-3 mt-2">
                        <div className="space-y-1">
                          <Label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                            Category Name
                          </Label>
                          <Input
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="h-10 rounded-xl border-slate-200 focus:border-[#0F766E]"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                              Category Slug
                            </Label>
                            <Input
                              value={editSlug}
                              onChange={(e) => setEditSlug(e.target.value)}
                              className="h-10 rounded-xl border-slate-200 focus:border-[#0F766E]"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                              Position Order
                            </Label>
                            <Input
                              type="number"
                              value={editOrder}
                              onChange={(e) => setEditOrder(e.target.value)}
                              className="h-10 rounded-xl border-slate-200 focus:border-[#0F766E]"
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <>
                        <h2 className="text-xl font-bold text-slate-900">
                          {selectedCategory.name} Department
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Hierarchy Position Order: {selectedCategory.order}
                        </p>
                      </>
                    )}
                  </div>
                </div>

                <ScrollArea className="flex-1 p-6 space-y-6 h-full overflow-y-auto">
                  {selectedCategory.bannerUrl ? (
                    (() => {
                      const banners = selectedCategory.bannerUrl
                        .split(',')
                        .filter(Boolean);
                      return (
                        <div className="space-y-2 mb-4">
                          <div className="w-full h-36 rounded-xl border border-slate-200 overflow-hidden relative">
                            <img
                              src={getImageUrl(banners[0])}
                              alt={selectedCategory.name}
                              className="w-full h-full object-cover"
                            />
                            <span className="absolute bottom-3 right-3 text-xs font-semibold bg-white/90 text-slate-800 px-2.5 py-0.5 rounded-md border border-slate-200">
                              Main Banner
                            </span>
                          </div>
                          {banners.length > 1 && (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                              {banners.slice(1).map((bUrl, bIdx) => (
                                <div
                                  key={bIdx}
                                  className="h-16 rounded-lg border border-slate-200 overflow-hidden relative"
                                >
                                  <img
                                    src={getImageUrl(bUrl)}
                                    alt={`Banner ${bIdx + 2}`}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })()
                  ) : selectedCategory.iconUrl ? (
                    <div className="w-full h-36 rounded-xl border border-slate-200 overflow-hidden relative mb-4 flex items-center justify-center bg-slate-50">
                      <img
                        src={getImageUrl(selectedCategory.iconUrl)}
                        alt={selectedCategory.name}
                        className="w-16 h-16 object-cover rounded-lg"
                      />
                      <span className="absolute bottom-3 right-3 text-xs font-semibold bg-white/90 text-slate-800 px-2.5 py-0.5 rounded-md border border-slate-200">
                        Department Icon
                      </span>
                    </div>
                  ) : null}

                  <div className="grid grid-cols-2 gap-4">
                    <Card className="border-slate-200/80 bg-slate-50/70 shadow-none rounded-xl">
                      <CardContent className="p-4">
                        <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                          <Layers className="h-3.5 w-3.5 text-[#0F766E]" />
                          Total Products
                        </span>
                        <h4 className="text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">
                          {selectedCategory.productCount} SKUs
                        </h4>
                      </CardContent>
                    </Card>

                    <Card className="border-slate-200/80 bg-slate-50/70 shadow-none rounded-xl">
                      <CardContent className="p-4">
                        <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                          <FolderTree className="h-3.5 w-3.5 text-[#0F766E]" />
                          Subcategories
                        </span>
                        <h4 className="text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">
                          {selectedCategory.children?.length || 0} Sub
                        </h4>
                      </CardContent>
                    </Card>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Department Scope
                    </h3>
                    {isEditing ? (
                      <textarea
                        rows={4}
                        value={editDesc}
                        onChange={(e) => setEditDesc(e.target.value)}
                        className="w-full p-3 rounded-xl border border-slate-200 bg-white text-sm focus:border-[#0F766E] outline-none resize-none"
                      />
                    ) : (
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {selectedCategory.description ||
                          'No customized description set for this department.'}
                      </p>
                    )}
                  </div>

                  {isEditing && (
                    <div className="space-y-3">
                      <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        Replace Images
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Leave empty to keep the current image. The website shows the main banner
                        (or the icon if there is no banner) inside a circle, so use a square image
                        with the subject centred.
                      </p>
                      {(
                        [
                          ['Category Icon', editIconFile, setEditIconFile, selectedCategory.iconUrl],
                          ['Main Banner', editBannerFile, setEditBannerFile, (selectedCategory.bannerUrl || '').split(',')[0]],
                        ] as const
                      ).map(([label, file, setFile, current]) => (
                        <div key={label} className="flex items-center gap-3">
                          <div className="w-14 h-14 rounded-full border border-slate-200 overflow-hidden flex-shrink-0 bg-slate-50">
                            {file ? (
                              <img src={URL.createObjectURL(file)} alt={`${label} preview`} className="w-full h-full object-cover object-center" />
                            ) : current ? (
                              <img src={getImageUrl(current)} alt={`Current ${label}`} className="w-full h-full object-cover object-center" />
                            ) : null}
                          </div>
                          <div className="flex-1 space-y-1">
                            <Label className="text-[11px] font-semibold text-slate-600">{label}</Label>
                            <Input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              disabled={isSavingCategory}
                              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                              className="rounded-xl border-slate-200 cursor-pointer pt-2 text-xs"
                            />
                          </div>
                          {file && (
                            <button type="button" onClick={() => setFile(null)} className="text-slate-400 hover:text-slate-700" title="Keep current image">
                              <X className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {selectedCategory.children &&
                    selectedCategory.children.length > 0 && (
                      <div className="space-y-3">
                        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                          Mapped Subcategories
                        </h3>
                        <div className="border border-slate-200/80 rounded-xl overflow-hidden bg-slate-50/40 divide-y divide-slate-100">
                          {selectedCategory.children.map((child, idx) => (
                            <div
                              key={idx}
                              className="flex items-center justify-between p-3.5 bg-white"
                            >
                              <div className="flex items-center gap-2">
                                <FolderTree className="h-4 w-4 text-[#0F766E]" />
                                <span className="text-sm font-semibold text-slate-900">
                                  {child.name}
                                </span>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="text-xs text-slate-500 tabular-nums">
                                  {child.productCount} SKUs
                                </span>
                                <span className="font-mono text-[10px] bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md text-slate-600">
                                  {child.slug}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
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
