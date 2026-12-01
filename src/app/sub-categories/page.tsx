'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { API_BASE, getImageUrl } from '@/lib/api';
import { AdminLayout } from '@/components/layout/admin-layout';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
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
  Table as TanTable,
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
  Sparkles,
  Save,
  Tag,
  Hash,
  FolderTree,
  Globe,
  Layers,
  Eye,
  AlertTriangle,
  Download,
  Upload,
  X,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  Package,
  RefreshCw,
  XCircle,
  AlignLeft,
  Loader2,
  Image as ImageIcon,
} from '@/components/icons/fa-icons';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';

/* ------------------------------------------------------------------ */
/* Types & helpers                                                     */
/* ------------------------------------------------------------------ */

interface SubCategoryItem {
  id: string;
  name: string;
  parentId: string;
  parentName: string;
  slug: string;
  count: number;
  isVisible: boolean;
  description: string;
  iconUrl: string;
  bannerUrl: string;
}

interface ParentCategory {
  id: string;
  name: string;
  iconUrl: string;
}

type VisibilityFilter = 'all' | 'visible' | 'hidden';

const EMPTY_FORM = {
  name: '',
  parentId: '',
  slug: '',
  isVisible: true,
  description: '',
};

function authHeaders(): HeadersInit {
  const token =
    typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function normalizeSubCategory(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  c: any,
  parent: ParentCategory
): SubCategoryItem {
  return {
    id: String(c.id || c._id || Math.random()),
    name: c.name || 'Subcategory',
    parentId: parent.id,
    parentName: parent.name,
    slug: c.slug || slugify(c.name || ''),
    count: Number(c.productCount ?? c._count?.products ?? 0),
    isVisible: c.isVisible ?? c.isActive ?? true,
    description: c.description || '',
    iconUrl: c.iconUrl || c.icon_url || '',
    bannerUrl: c.bannerUrl || c.banner_url || '',
  };
}

async function uploadFile(file: File): Promise<string> {
  const token =
    typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
  const body = new FormData();
  body.append('file', file);
  const res = await fetch(`${API_BASE}/api/admin/upload`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body,
  });
  if (!res.ok) throw new Error(`Failed to upload ${file.name}`);
  const json = await res.json();
  return json.data?.url || json.url || '';
}

function exportCsv(rows: SubCategoryItem[]) {
  const header = ['Name', 'Parent Category', 'Slug', 'Products', 'Status', 'Description'];
  const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const lines = [
    header.map(escape).join(','),
    ...rows.map((r) =>
      [r.name, r.parentName, r.slug, r.count, r.isVisible ? 'Visible' : 'Hidden', r.description]
        .map(escape)
        .join(',')
    ),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `subcategories-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/* ------------------------------------------------------------------ */
/* Small presentational pieces                                         */
/* ------------------------------------------------------------------ */

function FileThumb({ file, onRemove }: { file: File; onRemove: () => void }) {
  const src = useMemo(() => URL.createObjectURL(file), [file]);
  useEffect(() => () => URL.revokeObjectURL(src), [src]);
  return (
    <div className="w-14 h-14 rounded-lg border border-slate-200 overflow-hidden relative group shrink-0 bg-slate-50">
      {src && <img src={src} alt={file.name} className="w-full h-full object-cover" />}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${file.name}`}
        className="absolute inset-0 bg-slate-900/50 flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity text-white cursor-pointer"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function UploadZone({
  id,
  label,
  hint,
  multiple,
  onFiles,
}: {
  id: string;
  label: string;
  hint: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
}) {
  return (
    <label
      htmlFor={id}
      className="flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/60 px-4 py-5 text-center cursor-pointer hover:border-[#0F766E]/50 hover:bg-teal-50/40 transition-colors"
    >
      <div className="h-9 w-9 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[#0F766E]">
        <Upload className="h-4 w-4" />
      </div>
      <span className="text-xs font-semibold text-slate-700">{label}</span>
      <span className="text-[11px] text-slate-400">{hint}</span>
      <input
        id={id}
        type="file"
        accept="image/*"
        multiple={multiple}
        className="sr-only"
        onChange={(e) => {
          if (e.target.files?.length) onFiles(Array.from(e.target.files));
          e.target.value = '';
        }}
      />
    </label>
  );
}

function SortHeader({
  table,
  column,
  label,
  className,
}: {
  table: TanTable<SubCategoryItem>;
  column: string;
  label: string;
  className?: string;
}) {
  const col = table.getColumn(column);
  const sorted = col?.getIsSorted();
  return (
    <button
      type="button"
      onClick={() => col?.toggleSorting(sorted === 'asc')}
      className={cn(
        'inline-flex items-center gap-1.5 font-semibold text-xs uppercase tracking-wider cursor-pointer transition-colors',
        sorted ? 'text-[#0F766E]' : 'text-slate-600 hover:text-slate-900',
        className
      )}
    >
      {label}
      {sorted === 'asc' ? (
        <ArrowUp className="h-3 w-3" />
      ) : sorted === 'desc' ? (
        <ArrowDown className="h-3 w-3" />
      ) : (
        <ArrowUpDown className="h-3 w-3 opacity-60" />
      )}
    </button>
  );
}

function StatusBadge({ visible, className }: { visible: boolean; className?: string }) {
  return (
    <Badge
      className={cn(
        'rounded-full border px-2.5 py-0.5 text-[11px] font-semibold select-none gap-1.5',
        visible
          ? 'bg-teal-50 text-[#0F766E] border-teal-200'
          : 'bg-slate-100 text-slate-600 border-slate-200',
        className
      )}
    >
      <span
        className={cn(
          'h-1.5 w-1.5 rounded-full',
          visible ? 'bg-[#0F766E]' : 'bg-slate-400'
        )}
      />
      {visible ? 'Visible' : 'Hidden'}
    </Badge>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function SubCategoriesPage() {
  const [subCategoriesList, setSubCategoriesList] = useState<SubCategoryItem[]>([]);
  const [parentCategories, setParentCategories] = useState<ParentCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [parentFilter, setParentFilter] = useState<string>('all');
  const [visibilityFilter, setVisibilityFilter] = useState<VisibilityFilter>('all');
  const [sorting, setSorting] = useState<SortingState>([]);

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [slugTouched, setSlugTouched] = useState(false);
  const [iconFile, setIconFile] = useState<File | null>(null);
  const [bannerFiles, setBannerFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [selectedSubCategory, setSelectedSubCategory] = useState<SubCategoryItem | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editSlug, setEditSlug] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const [pendingDelete, setPendingDelete] = useState<SubCategoryItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  /* ---------------------------- data ---------------------------- */

  const fetchSubCategories = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/categories`, { headers: authHeaders() });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Failed to load categories');
      const raw = json.data ?? json.categories ?? json ?? [];
      const parents: ParentCategory[] = [];
      const list: SubCategoryItem[] = [];
      if (Array.isArray(raw)) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        raw.forEach((p: any) => {
          const parent: ParentCategory = {
            id: String(p.id || p._id),
            name: p.name || 'Unnamed',
            iconUrl: p.iconUrl || p.icon_url || '',
          };
          parents.push(parent);
          if (Array.isArray(p.children)) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            p.children.forEach((c: any) => list.push(normalizeSubCategory(c, parent)));
          }
        });
      }
      setParentCategories(parents);
      setSubCategoriesList(list);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load subcategories');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchSubCategories();
  }, [fetchSubCategories]);

  const patchLocal = (id: string, patch: Partial<SubCategoryItem>) => {
    setSubCategoriesList((prev) => prev.map((sc) => (sc.id === id ? { ...sc, ...patch } : sc)));
    setSelectedSubCategory((prev) => (prev && prev.id === id ? { ...prev, ...patch } : prev));
  };

  /* --------------------------- actions -------------------------- */

  const resetAddForm = () => {
    setFormData(EMPTY_FORM);
    setSlugTouched(false);
    setIconFile(null);
    setBannerFiles([]);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.parentId) {
      toast.error('Please select a parent category');
      return;
    }
    setIsSubmitting(true);
    try {
      let iconUrl = '';
      let bannerUrl = '';
      try {
        if (iconFile) iconUrl = await uploadFile(iconFile);
        if (bannerFiles.length) {
          const urls = await Promise.all(bannerFiles.map(uploadFile));
          bannerUrl = urls.filter(Boolean).join(',');
        }
      } catch (err) {
        console.error('Error uploading subcategory files:', err);
        toast.error('Some images failed to upload');
      }

      const res = await fetch(`${API_BASE}/api/categories/${formData.parentId}/children`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          name: formData.name.trim(),
          slug: formData.slug || slugify(formData.name),
          isVisible: formData.isVisible,
          description: formData.description,
          iconUrl,
          bannerUrl,
        }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.message || 'Failed to create subcategory');
      }
      toast.success('Subcategory added successfully');
      await fetchSubCategories();
      resetAddForm();
      setIsAddOpen(false);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to create subcategory');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleVisibility = async (id: string) => {
    const target = subCategoriesList.find((sc) => sc.id === id);
    if (!target) return;
    const next = !target.isVisible;
    patchLocal(id, { isVisible: next });
    try {
      const res = await fetch(`${API_BASE}/api/categories/${id}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ isVisible: next }),
      });
      if (!res.ok) throw new Error('Failed to update visibility');
      toast.success(`"${target.name}" is now ${next ? 'visible' : 'hidden'}`);
    } catch (e: unknown) {
      patchLocal(id, { isVisible: target.isVisible });
      toast.error(e instanceof Error ? e.message : 'Failed to update visibility');
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`${API_BASE}/api/categories/${pendingDelete.id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error('Failed to delete subcategory');
      setSubCategoriesList((prev) => prev.filter((sc) => sc.id !== pendingDelete.id));
      if (selectedSubCategory?.id === pendingDelete.id) setSelectedSubCategory(null);
      toast.success('Subcategory deleted successfully');
      setPendingDelete(null);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to delete subcategory');
    } finally {
      setIsDeleting(false);
    }
  };

  const startEditing = (sc: SubCategoryItem) => {
    setEditName(sc.name);
    setEditSlug(sc.slug);
    setEditDesc(sc.description);
    setIsEditing(true);
  };

  const handleSaveSubCategory = async () => {
    if (!selectedSubCategory) return;
    if (!editName.trim()) {
      toast.error('Name cannot be empty');
      return;
    }
    setIsSaving(true);
    try {
      const patch = { name: editName.trim(), slug: editSlug || slugify(editName), description: editDesc };
      const res = await fetch(`${API_BASE}/api/categories/${selectedSubCategory.id}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error('Failed to update subcategory');
      patchLocal(selectedSubCategory.id, patch);
      setIsEditing(false);
      toast.success('Subcategory updated successfully');
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to update subcategory');
    } finally {
      setIsSaving(false);
    }
  };

  /* --------------------------- derived -------------------------- */

  const stats = useMemo(() => {
    const total = subCategoriesList.length;
    const visible = subCategoriesList.filter((s) => s.isVisible).length;
    const products = subCategoriesList.reduce((acc, s) => acc + s.count, 0);
    const empty = subCategoriesList.filter((s) => s.count === 0).length;
    return { total, visible, hidden: total - visible, products, empty };
  }, [subCategoriesList]);

  const parentCounts = useMemo(() => {
    const map: Record<string, number> = {};
    subCategoriesList.forEach((s) => {
      map[s.parentId] = (map[s.parentId] || 0) + 1;
    });
    return map;
  }, [subCategoriesList]);

  // List scoped to the selected parent; visibility tab counts are based on it.
  const parentScoped = useMemo(
    () =>
      parentFilter === 'all'
        ? subCategoriesList
        : subCategoriesList.filter((s) => s.parentId === parentFilter),
    [subCategoriesList, parentFilter]
  );

  const filteredSubCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return parentScoped.filter((sc) => {
      if (visibilityFilter === 'visible' && !sc.isVisible) return false;
      if (visibilityFilter === 'hidden' && sc.isVisible) return false;
      if (!q) return true;
      return (
        sc.name.toLowerCase().includes(q) ||
        sc.parentName.toLowerCase().includes(q) ||
        sc.slug.toLowerCase().includes(q)
      );
    });
  }, [parentScoped, searchQuery, visibilityFilter]);

  const maxCount = useMemo(
    () => Math.max(1, ...subCategoriesList.map((s) => s.count)),
    [subCategoriesList]
  );

  const columns = useMemo<ColumnDef<SubCategoryItem>[]>(
    () => [
      { accessorKey: 'name' },
      { accessorKey: 'parentName' },
      { accessorKey: 'slug' },
      { accessorKey: 'count' },
      { accessorKey: 'isVisible' },
    ],
    []
  );

  const table = useReactTable({
    data: filteredSubCategories,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 10 } },
  });

  const filterTabs: { key: VisibilityFilter; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: parentScoped.length },
    { key: 'visible', label: 'Visible', count: parentScoped.filter((s) => s.isVisible).length },
    { key: 'hidden', label: 'Hidden', count: parentScoped.filter((s) => !s.isVisible).length },
  ];

  const hasActiveFilters =
    parentFilter !== 'all' || visibilityFilter !== 'all' || searchQuery.trim() !== '';

  const clearFilters = () => {
    setParentFilter('all');
    setVisibilityFilter('all');
    setSearchQuery('');
  };

  const openAddForParent = (parentId?: string) => {
    resetAddForm();
    if (parentId && parentId !== 'all') setFormData({ ...EMPTY_FORM, parentId });
    setIsAddOpen(true);
  };

  const { pageIndex, pageSize } = table.getState().pagination;
  const rangeStart = filteredSubCategories.length ? pageIndex * pageSize + 1 : 0;
  const rangeEnd = Math.min((pageIndex + 1) * pageSize, filteredSubCategories.length);

  const kpis = [
    {
      label: 'Subcategories',
      value: stats.total,
      hint: `Across ${parentCategories.length} departments`,
      icon: FolderTree,
      featured: true,
    },
    {
      label: 'Visible Online',
      value: stats.visible,
      hint: `${stats.hidden} hidden`,
      icon: Globe,
      accent: true,
    },
    {
      label: 'Mapped Products',
      value: stats.products,
      hint: 'Total SKUs in subcategories',
      icon: Package,
    },
    {
      label: 'Empty Subcategories',
      value: stats.empty,
      hint: 'No products mapped yet',
      icon: AlertTriangle,
      warn: stats.empty > 0,
    },
  ];

  /* ---------------------------- render -------------------------- */

  return (
    <AdminLayout>
      <div className="space-y-6 pb-12">
        <PageHeader
          titlePart1="Sub-Category"
          titlePart2="Management"
          badgeText="Sub-Categories Command Center"
          subtitle="Manage product sub-categories and how they map to parent departments."
          actions={
            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={fetchSubCategories}
                disabled={loading}
                className="rounded-full h-10 px-4 border-slate-200 bg-white text-slate-700 hover:bg-teal-50 hover:text-[#0F766E] hover:border-[#0F766E]/40 text-xs font-semibold cursor-pointer gap-2"
              >
                <RefreshCw className={cn('h-3.5 w-3.5 text-[#0F766E]', loading && 'animate-spin')} />
                Refresh
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => exportCsv(filteredSubCategories)}
                disabled={!filteredSubCategories.length}
                className="rounded-full h-10 px-4 border-slate-200 bg-white text-slate-700 hover:bg-teal-50 hover:text-[#0F766E] hover:border-[#0F766E]/40 text-xs font-semibold cursor-pointer gap-2"
              >
                <Download className="h-3.5 w-3.5 text-[#0F766E]" />
                Export
              </Button>
              <Button
                type="button"
                onClick={() => openAddForParent(parentFilter)}
                className="rounded-full h-10 px-4 bg-[#0F766E] hover:bg-[#115E59] text-white flex items-center gap-2 cursor-pointer text-xs font-semibold shadow-sm shadow-[#0F766E]/20"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Sub Category
              </Button>
            </div>
          }
        />

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm px-4 py-3 flex items-center justify-between gap-2.5">
            <span className="flex items-center gap-2.5">
              <XCircle className="h-4 w-4 shrink-0" />
              {error}
            </span>
            <button
              type="button"
              onClick={fetchSubCategories}
              className="text-xs font-semibold underline underline-offset-2 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* KPI grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {kpis.map((kpi, i) => {
            const Icon = kpi.icon;
            return (
              <motion.div
                key={kpi.label}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06, duration: 0.35 }}
              >
                <Card
                  className={cn(
                    'relative overflow-hidden rounded-2xl shadow-sm transition-all h-full',
                    kpi.featured
                      ? 'border-[#0F766E]/25 bg-gradient-to-br from-teal-50/60 via-white to-white'
                      : 'border-slate-200/80 bg-white hover:border-[#0F766E]/35'
                  )}
                >
                  {kpi.featured && (
                    <div className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-[#0F766E] via-[#14B8A6] to-[#2DD4BF]" />
                  )}
                  <CardContent className="p-5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                        {kpi.label}
                      </span>
                      <p
                        className={cn(
                          'text-2xl sm:text-3xl font-bold mt-1.5 tabular-nums',
                          kpi.accent ? 'text-[#0F766E]' : kpi.warn ? 'text-amber-600' : 'text-slate-900'
                        )}
                      >
                        {loading ? '—' : kpi.value}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1 truncate">{kpi.hint}</p>
                    </div>
                    <div
                      className={cn(
                        'h-11 w-11 rounded-xl flex items-center justify-center shrink-0',
                        kpi.featured
                          ? 'bg-[#0F766E] text-white shadow-sm shadow-[#0F766E]/25'
                          : kpi.warn
                            ? 'bg-amber-50 border border-amber-200/70 text-amber-600'
                            : 'bg-teal-50 border border-teal-200/70 text-[#0F766E]'
                      )}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-6 items-start">
          {/* Department rail */}
          <Card className="hidden lg:block border-slate-200/80 rounded-2xl bg-white shadow-sm overflow-hidden lg:sticky lg:top-4">
            <div className="px-4 pt-4 pb-3 border-b border-slate-100">
              <h3 className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-[#0F766E]" />
                Parent Departments
              </h3>
            </div>
            <div className="p-2 space-y-0.5 max-h-[560px] overflow-y-auto">
              <button
                type="button"
                onClick={() => setParentFilter('all')}
                className={cn(
                  'w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer',
                  parentFilter === 'all'
                    ? 'bg-teal-50 text-[#0F766E] font-semibold'
                    : 'text-slate-700 hover:bg-slate-50'
                )}
              >
                <span className="truncate">All departments</span>
                <span className="text-[11px] tabular-nums font-semibold">{stats.total}</span>
              </button>
              {loading
                ? Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="h-9 mx-1 my-1 rounded-lg bg-slate-100 animate-pulse" />
                  ))
                : parentCategories.map((p) => {
                    const active = parentFilter === p.id;
                    const n = parentCounts[p.id] || 0;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setParentFilter(p.id)}
                        className={cn(
                          'w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer group/parent',
                          active ? 'bg-teal-50 text-[#0F766E] font-semibold' : 'text-slate-700 hover:bg-slate-50'
                        )}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          {p.iconUrl ? (
                            <img
                              src={getImageUrl(p.iconUrl)}
                              alt=""
                              className="h-5 w-5 rounded object-cover border border-slate-200 shrink-0"
                            />
                          ) : (
                            <span className="h-5 w-5 rounded bg-slate-100 text-slate-500 flex items-center justify-center shrink-0">
                              <Layers className="h-3 w-3" />
                            </span>
                          )}
                          <span className="truncate">{p.name}</span>
                        </span>
                        <span
                          className={cn(
                            'text-[11px] tabular-nums font-semibold',
                            n === 0 && !active && 'text-slate-300'
                          )}
                        >
                          {n}
                        </span>
                      </button>
                    );
                  })}
            </div>
          </Card>

          {/* Main table card */}
          <Card className="border-slate-200/80 rounded-2xl bg-white shadow-sm overflow-hidden min-w-0">
            <CardContent className="p-5 sm:p-6 space-y-5">
              {/* Toolbar */}
              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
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
                        {tab.label}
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

                  {/* Parent select — visible where the rail is hidden */}
                  <select
                    value={parentFilter}
                    onChange={(e) => setParentFilter(e.target.value)}
                    aria-label="Filter by parent category"
                    className="lg:hidden h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none focus:border-[#0F766E] cursor-pointer"
                  >
                    <option value="all">All departments</option>
                    {parentCategories.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({parentCounts[p.id] || 0})
                      </option>
                    ))}
                  </select>

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="text-xs font-semibold text-[#0F766E] hover:text-[#115E59] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                      Clear filters
                    </button>
                  )}
                </div>

                <div className="relative w-full xl:max-w-xs group">
                  <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 group-focus-within:text-[#0F766E] transition-colors" />
                  <Input
                    placeholder="Search name, slug or parent..."
                    className="pl-10 pr-9 bg-slate-50/70 border-slate-200 hover:border-slate-300 focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 h-10 rounded-xl transition-all"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Table */}
              <div className="border border-slate-200/80 rounded-xl overflow-hidden bg-white">
                <div className="admin-table-scroll overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-slate-50/90">
                      <TableRow className="hover:bg-transparent border-b border-slate-200/80">
                        <TableHead className="py-3.5 pl-4">
                          <SortHeader table={table} column="name" label="Sub Category" />
                        </TableHead>
                        <TableHead className="py-3.5">
                          <SortHeader table={table} column="parentName" label="Parent" />
                        </TableHead>
                        <TableHead className="py-3.5 font-semibold text-xs uppercase tracking-wider text-slate-600">
                          Slug
                        </TableHead>
                        <TableHead className="py-3.5">
                          <SortHeader table={table} column="count" label="Products" />
                        </TableHead>
                        <TableHead className="py-3.5 font-semibold text-xs uppercase tracking-wider text-slate-600">
                          Visible
                        </TableHead>
                        <TableHead className="w-14 py-3.5" />
                      </TableRow>
                    </TableHeader>

                    <TableBody>
                      {loading ? (
                        Array.from({ length: 6 }).map((_, idx) => (
                          <TableRow key={idx} className="border-b border-slate-100">
                            <TableCell colSpan={6} className="py-4">
                              <div className="flex items-center gap-3">
                                <div className="h-9 w-9 rounded-lg bg-slate-100 animate-pulse" />
                                <div className="h-4 flex-1 bg-slate-100 rounded-md animate-pulse" />
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      ) : table.getRowModel().rows.length ? (
                        table.getRowModel().rows.map((row) => {
                          const sc = row.original;
                          return (
                            <TableRow
                              key={row.id}
                              onClick={() => setSelectedSubCategory(sc)}
                              className="hover:bg-teal-50/35 border-b border-slate-100 transition-colors cursor-pointer group/row"
                            >
                              <TableCell className="py-3 pl-4">
                                <div className="flex items-center gap-3 min-w-[200px]">
                                  {sc.iconUrl ? (
                                    <img
                                      src={getImageUrl(sc.iconUrl)}
                                      alt={sc.name}
                                      className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
                                    />
                                  ) : (
                                    <div className="w-9 h-9 rounded-lg bg-teal-50 border border-teal-200/70 flex items-center justify-center text-[#0F766E] shrink-0 text-xs font-bold uppercase">
                                      {sc.name.slice(0, 2)}
                                    </div>
                                  )}
                                  <div className="min-w-0">
                                    <span className="font-semibold text-sm text-slate-900 block truncate">
                                      {sc.name}
                                    </span>
                                    <span className="text-[11px] text-slate-400 block truncate max-w-[240px]">
                                      {sc.description || 'No description'}
                                    </span>
                                  </div>
                                </div>
                              </TableCell>

                              <TableCell className="py-3">
                                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200/80 px-2.5 py-1 rounded-full whitespace-nowrap">
                                  <Layers className="h-3 w-3 text-[#0F766E]" />
                                  {sc.parentName}
                                </span>
                              </TableCell>

                              <TableCell className="py-3">
                                <span className="font-mono text-xs text-slate-600 bg-white border border-slate-200 px-2 py-0.5 rounded-md select-all group-hover/row:border-[#0F766E]/30 transition-colors">
                                  {sc.slug}
                                </span>
                              </TableCell>

                              <TableCell className="py-3">
                                <div className="flex items-center gap-2.5 min-w-[110px]">
                                  <span
                                    className={cn(
                                      'text-sm font-semibold tabular-nums w-8',
                                      sc.count === 0 ? 'text-slate-400' : 'text-slate-900'
                                    )}
                                  >
                                    {sc.count}
                                  </span>
                                  <div className="h-1.5 flex-1 max-w-[80px] rounded-full bg-slate-100 overflow-hidden">
                                    <div
                                      className="h-full rounded-full bg-[#14B8A6]"
                                      style={{ width: `${(sc.count / maxCount) * 100}%` }}
                                    />
                                  </div>
                                </div>
                              </TableCell>

                              <TableCell className="py-3" onClick={(e) => e.stopPropagation()}>
                                <div className="flex items-center gap-2">
                                  <Switch
                                    checked={sc.isVisible}
                                    onCheckedChange={() => handleToggleVisibility(sc.id)}
                                    aria-label={`Toggle visibility for ${sc.name}`}
                                    className="data-checked:bg-[#0F766E] cursor-pointer"
                                  />
                                  <span
                                    className={cn(
                                      'text-[11px] font-semibold',
                                      sc.isVisible ? 'text-[#0F766E]' : 'text-slate-400'
                                    )}
                                  >
                                    {sc.isVisible ? 'Live' : 'Hidden'}
                                  </span>
                                </div>
                              </TableCell>

                              <TableCell className="py-3 text-right pr-3" onClick={(e) => e.stopPropagation()}>
                                <DropdownMenu>
                                  <DropdownMenuTrigger
                                    render={
                                      <button
                                        type="button"
                                        aria-label={`Actions for ${sc.name}`}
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
                                      onClick={() => setSelectedSubCategory(sc)}
                                      className="p-2 rounded-lg hover:bg-slate-50 cursor-pointer text-xs font-medium"
                                    >
                                      <Eye className="mr-2 h-3.5 w-3.5 text-[#0F766E]" />
                                      View Details
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => {
                                        setSelectedSubCategory(sc);
                                        startEditing(sc);
                                      }}
                                      className="p-2 rounded-lg hover:bg-slate-50 cursor-pointer text-xs font-medium"
                                    >
                                      <Edit className="mr-2 h-3.5 w-3.5 text-[#0F766E]" />
                                      Edit
                                    </DropdownMenuItem>
                                    <Separator className="my-1 bg-slate-100" />
                                    <DropdownMenuItem
                                      onClick={() => setPendingDelete(sc)}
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
                          <TableCell colSpan={6} className="py-14 text-center">
                            <div className="flex flex-col items-center justify-center space-y-2.5">
                              <div className="p-3 rounded-full bg-slate-100 text-slate-400">
                                <FolderTree className="h-6 w-6" />
                              </div>
                              {subCategoriesList.length === 0 && !error ? (
                                <>
                                  <p className="text-sm font-semibold text-slate-700">No subcategories yet</p>
                                  <p className="text-xs text-slate-400">
                                    Create your first subcategory to start organising products.
                                  </p>
                                  <Button
                                    type="button"
                                    onClick={() => openAddForParent()}
                                    className="mt-1 rounded-full h-9 px-4 bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold gap-1.5"
                                  >
                                    <Plus className="h-3.5 w-3.5" /> Add Sub Category
                                  </Button>
                                </>
                              ) : (
                                <>
                                  <p className="text-sm font-semibold text-slate-700">
                                    No matching subcategories
                                  </p>
                                  <p className="text-xs text-slate-400">
                                    Try a different search, department or visibility filter.
                                  </p>
                                  {hasActiveFilters && (
                                    <button
                                      type="button"
                                      onClick={clearFilters}
                                      className="text-xs font-semibold text-[#0F766E] hover:underline cursor-pointer"
                                    >
                                      Clear all filters
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>

                {filteredSubCategories.length > 0 && (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-slate-100 bg-slate-50/70 text-xs">
                    <span className="text-slate-500 font-medium tabular-nums">
                      Showing {rangeStart}–{rangeEnd} of {filteredSubCategories.length} subcategories
                    </span>
                    <div className="flex items-center gap-3">
                      <select
                        value={pageSize}
                        onChange={(e) => table.setPageSize(Number(e.target.value))}
                        aria-label="Rows per page"
                        className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none cursor-pointer"
                      >
                        {[10, 25, 50].map((n) => (
                          <option key={n} value={n}>
                            {n} / page
                          </option>
                        ))}
                      </select>
                      <div className="flex items-center gap-1.5">
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8 rounded-lg border-slate-200 bg-white"
                          onClick={() => table.previousPage()}
                          disabled={!table.getCanPreviousPage()}
                          aria-label="Previous page"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" />
                        </Button>
                        <span className="px-2 font-semibold text-slate-700 text-xs tabular-nums">
                          {pageIndex + 1} / {table.getPageCount() || 1}
                        </span>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8 rounded-lg border-slate-200 bg-white"
                          onClick={() => table.nextPage()}
                          disabled={!table.getCanNextPage()}
                          aria-label="Next page"
                        >
                          <ChevronRight className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ---------------- Add Sub Category drawer ---------------- */}
        <Sheet
          open={isAddOpen}
          onOpenChange={(open) => {
            if (!isSubmitting) setIsAddOpen(open);
          }}
        >
          <SheetContent
            side="right"
            className="w-full sm:max-w-[500px] p-0 overflow-hidden flex flex-col h-full bg-white border-l border-slate-200"
          >
            <SheetHeader className="p-6 border-b border-slate-100">
              <SheetTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[#0F766E]" />
                Add Sub Category
              </SheetTitle>
              <SheetDescription className="text-sm text-slate-500">
                Pick a parent department, name the subcategory, and optionally add artwork.
              </SheetDescription>
            </SheetHeader>

            <form onSubmit={handleCreate} className="flex flex-col flex-1 overflow-hidden">
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* Section: basics */}
                <section className="space-y-4">
                  <h4 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    Basics
                  </h4>

                  <div className="space-y-1.5">
                    <Label htmlFor="parent" className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Parent Department <span className="text-rose-500">*</span>
                    </Label>
                    <div className="relative">
                      <Layers className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                      <select
                        id="parent"
                        required
                        value={formData.parentId}
                        onChange={(e) => setFormData({ ...formData, parentId: e.target.value })}
                        className="w-full h-11 rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 outline-none cursor-pointer"
                      >
                        <option value="">Select parent category</option>
                        {parentCategories.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="name" className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Sub Category Name <span className="text-rose-500">*</span>
                    </Label>
                    <div className="relative">
                      <Tag className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <Input
                        id="name"
                        required
                        value={formData.name}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            name: e.target.value,
                            slug: slugTouched ? formData.slug : slugify(e.target.value),
                          })
                        }
                        placeholder="e.g. Casual Jackets"
                        className="pl-10 h-11 rounded-xl border-slate-200 focus:border-[#0F766E]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="slug" className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      URL Slug
                    </Label>
                    <div className="relative">
                      <Hash className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <Input
                        id="slug"
                        value={formData.slug}
                        onChange={(e) => {
                          setSlugTouched(true);
                          setFormData({ ...formData, slug: slugify(e.target.value) });
                        }}
                        placeholder="casual-jackets"
                        className="pl-10 h-11 rounded-xl border-slate-200 focus:border-[#0F766E] font-mono text-sm"
                      />
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Generated from the name automatically. Edit it to override.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="description" className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Description
                    </Label>
                    <div className="relative">
                      <AlignLeft className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                      <Textarea
                        id="description"
                        rows={3}
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        placeholder="What kind of products belong here?"
                        className="pl-10 rounded-xl border-slate-200 focus:border-[#0F766E] resize-none"
                      />
                    </div>
                  </div>
                </section>

                <Separator className="bg-slate-100" />

                {/* Section: media */}
                <section className="space-y-4">
                  <h4 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Media</h4>

                  <div className="space-y-2">
                    <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Icon</Label>
                    {iconFile ? (
                      <div className="flex items-center gap-3 p-2.5 rounded-xl border border-slate-200">
                        <FileThumb file={iconFile} onRemove={() => setIconFile(null)} />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-700 truncate">{iconFile.name}</p>
                          <p className="text-[11px] text-slate-400">{(iconFile.size / 1024).toFixed(0)} KB</p>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setIconFile(null)}
                          className="text-xs text-rose-600 hover:bg-rose-50"
                        >
                          Remove
                        </Button>
                      </div>
                    ) : (
                      <UploadZone
                        id="icon"
                        label="Upload icon"
                        hint="Square image, PNG or JPG"
                        onFiles={(files) => setIconFile(files[0])}
                      />
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center justify-between">
                      Banners
                      {bannerFiles.length > 0 && (
                        <span className="normal-case tracking-normal font-medium text-slate-400">
                          {bannerFiles.length} selected · first is main
                        </span>
                      )}
                    </Label>
                    <UploadZone
                      id="banner"
                      multiple
                      label="Upload banners"
                      hint="Wide images, you can pick several"
                      onFiles={(files) => setBannerFiles((prev) => [...prev, ...files])}
                    />
                    {bannerFiles.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {bannerFiles.map((file, index) => (
                          <FileThumb
                            key={`${file.name}-${index}`}
                            file={file}
                            onRemove={() => setBannerFiles((prev) => prev.filter((_, i) => i !== index))}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </section>

                <Separator className="bg-slate-100" />

                {/* Section: visibility */}
                <label
                  htmlFor="isVisible"
                  className="flex items-start justify-between gap-4 p-4 rounded-xl border border-slate-200 bg-slate-50/60 cursor-pointer"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-800">Publish immediately</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Show this subcategory on the storefront as soon as it is saved.
                    </p>
                  </div>
                  <Switch
                    id="isVisible"
                    checked={formData.isVisible}
                    onCheckedChange={(checked) => setFormData({ ...formData, isVisible: !!checked })}
                    className="data-checked:bg-[#0F766E] mt-0.5"
                  />
                </label>
              </div>

              <SheetFooter className="p-5 bg-slate-50 border-t border-slate-100 flex flex-row gap-3 justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setIsAddOpen(false)}
                  disabled={isSubmitting}
                  className="rounded-xl h-10 px-5"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-xl h-10 px-6 bg-[#0F766E] hover:bg-[#115E59] text-white gap-2"
                >
                  {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {isSubmitting ? 'Saving…' : 'Create Sub Category'}
                </Button>
              </SheetFooter>
            </form>
          </SheetContent>
        </Sheet>

        {/* ---------------- Details drawer ---------------- */}
        <Sheet
          open={selectedSubCategory !== null}
          onOpenChange={(open) => {
            if (!open) {
              setSelectedSubCategory(null);
              setIsEditing(false);
            }
          }}
        >
          <SheetTrigger nativeButton={false} render={<span />} />
          <SheetContent
            side="right"
            className="w-full sm:max-w-xl p-0 overflow-hidden flex flex-col h-full bg-white border-l border-slate-200"
          >
            {selectedSubCategory && (
              <>
                {/* Hero */}
                {(() => {
                  const banners = selectedSubCategory.bannerUrl.split(',').filter(Boolean);
                  return (
                    <div className="relative h-40 shrink-0 bg-gradient-to-br from-teal-50 via-white to-slate-50 border-b border-slate-100">
                      {banners[0] ? (
                        <img
                          src={getImageUrl(banners[0])}
                          alt={selectedSubCategory.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-300">
                          <ImageIcon className="h-10 w-10" />
                        </div>
                      )}
                      <div className="absolute -bottom-7 left-6">
                        {selectedSubCategory.iconUrl ? (
                          <img
                            src={getImageUrl(selectedSubCategory.iconUrl)}
                            alt=""
                            className="h-14 w-14 rounded-xl object-cover border-4 border-white shadow-sm bg-white"
                          />
                        ) : (
                          <div className="h-14 w-14 rounded-xl border-4 border-white shadow-sm bg-[#0F766E] text-white flex items-center justify-center text-sm font-bold uppercase">
                            {selectedSubCategory.name.slice(0, 2)}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}

                <div className="px-6 pt-10 pb-5 border-b border-slate-100 space-y-3">
                  {isEditing ? (
                    <div className="space-y-3">
                      <div className="space-y-1">
                        <Label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Name</Label>
                        <Input
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="h-10 rounded-xl border-slate-200 focus:border-[#0F766E]"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Slug</Label>
                        <Input
                          value={editSlug}
                          onChange={(e) => setEditSlug(slugify(e.target.value))}
                          className="h-10 rounded-xl border-slate-200 focus:border-[#0F766E] font-mono text-sm"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <Layers className="h-3 w-3 text-[#0F766E]" />
                        {selectedSubCategory.parentName}
                        <ChevronRight className="h-2.5 w-2.5" />
                        <span className="text-slate-700 font-medium">{selectedSubCategory.name}</span>
                      </div>
                      <h2 className="text-xl font-bold text-slate-900">{selectedSubCategory.name}</h2>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md select-all text-slate-600">
                          /{selectedSubCategory.slug}
                        </span>
                        <StatusBadge visible={selectedSubCategory.isVisible} />
                      </div>
                    </div>
                  )}
                </div>

                <ScrollArea className="flex-1 h-full overflow-y-auto">
                  <div className="p-6 space-y-6">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                        <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                          <Package className="h-3.5 w-3.5 text-[#0F766E]" /> Products
                        </span>
                        <p className="text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">
                          {selectedSubCategory.count}
                          <span className="text-sm font-medium text-slate-400 ml-1">SKUs</span>
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                        <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                          <Layers className="h-3.5 w-3.5 text-[#0F766E]" /> Parent
                        </span>
                        <p className="text-lg font-bold text-slate-900 mt-2 truncate">
                          {selectedSubCategory.parentName}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 p-4 rounded-xl border border-slate-200">
                      <div>
                        <p className="text-sm font-semibold text-slate-800">Storefront visibility</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {selectedSubCategory.isVisible
                            ? 'Customers can browse this subcategory.'
                            : 'Hidden from customers.'}
                        </p>
                      </div>
                      <Switch
                        checked={selectedSubCategory.isVisible}
                        onCheckedChange={() => handleToggleVisibility(selectedSubCategory.id)}
                        aria-label="Toggle visibility"
                        className="data-checked:bg-[#0F766E] cursor-pointer"
                      />
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Description</h3>
                      {isEditing ? (
                        <Textarea
                          rows={4}
                          value={editDesc}
                          onChange={(e) => setEditDesc(e.target.value)}
                          className="rounded-xl border-slate-200 focus:border-[#0F766E] resize-none"
                        />
                      ) : (
                        <p className="text-sm text-slate-600 leading-relaxed">
                          {selectedSubCategory.description || (
                            <span className="text-slate-400 italic">No description set for this subcategory.</span>
                          )}
                        </p>
                      )}
                    </div>

                    {(() => {
                      const banners = selectedSubCategory.bannerUrl.split(',').filter(Boolean);
                      if (banners.length < 2) return null;
                      return (
                        <div className="space-y-2">
                          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                            Banner Gallery ({banners.length})
                          </h3>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            {banners.map((b, i) => (
                              <div
                                key={i}
                                className="relative h-20 rounded-lg border border-slate-200 overflow-hidden"
                              >
                                <img src={getImageUrl(b)} alt={`Banner ${i + 1}`} className="w-full h-full object-cover" />
                                {i === 0 && (
                                  <span className="absolute bottom-1 left-1 text-[10px] font-semibold bg-white/90 text-slate-800 px-1.5 rounded">
                                    Main
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </ScrollArea>

                <div className="p-5 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setPendingDelete(selectedSubCategory)}
                    className="rounded-xl h-10 px-4 text-rose-600 hover:bg-rose-50 hover:text-rose-700 gap-2"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </Button>
                  {isEditing ? (
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setIsEditing(false)}
                        disabled={isSaving}
                        className="rounded-xl h-10 px-4"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        onClick={handleSaveSubCategory}
                        disabled={isSaving}
                        className="rounded-xl h-10 px-5 bg-[#0F766E] hover:bg-[#115E59] text-white gap-2"
                      >
                        {isSaving ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Save className="h-3.5 w-3.5" />
                        )}
                        Save Changes
                      </Button>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      onClick={() => startEditing(selectedSubCategory)}
                      className="rounded-xl h-10 px-5 bg-[#0F766E] hover:bg-[#115E59] text-white gap-2"
                    >
                      <Edit className="h-3.5 w-3.5" />
                      Edit Details
                    </Button>
                  )}
                </div>
              </>
            )}
          </SheetContent>
        </Sheet>

        {/* ---------------- Delete confirmation ---------------- */}
        <Dialog
          open={pendingDelete !== null}
          onOpenChange={(open) => {
            if (!open && !isDeleting) setPendingDelete(null);
          }}
        >
          <DialogContent className="sm:max-w-md bg-white border-slate-200 rounded-2xl">
            <DialogHeader>
              <div className="h-11 w-11 rounded-full bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center mb-1">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <DialogTitle className="text-lg font-bold text-slate-900">
                Delete &ldquo;{pendingDelete?.name}&rdquo;?
              </DialogTitle>
              <DialogDescription className="text-sm text-slate-500">
                This removes the subcategory from{' '}
                <span className="font-semibold text-slate-700">{pendingDelete?.parentName}</span>.
                {pendingDelete && pendingDelete.count > 0 && (
                  <>
                    {' '}
                    <span className="font-semibold text-rose-600">
                      {pendingDelete.count} product{pendingDelete.count === 1 ? ' is' : 's are'} mapped to it.
                    </span>
                  </>
                )}{' '}
                This cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="bg-slate-50 border-slate-100">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setPendingDelete(null)}
                disabled={isDeleting}
                className="rounded-xl"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white gap-2"
              >
                {isDeleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Delete Subcategory
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}
