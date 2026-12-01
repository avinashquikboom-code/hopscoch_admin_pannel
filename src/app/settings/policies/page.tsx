'use client';

import { useState, useEffect, useMemo } from 'react';
import { AdminLayout } from '@/components/layout/admin-layout';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DataTable, type ColumnDef } from '@/components/ui/data-table';
import { toast } from '@/components/ui/toast';
import { API_BASE } from '@/lib/api';
import {
  Shield,
  FileText,
  FolderTree,
  Plus,
  Edit2,
  Trash2,
  Eye,
  RefreshCw,
  Search,
  CheckCircle2,
  Loader2,
  Save,
} from '@/components/icons/fa-icons';
import { cn } from '@/lib/utils';

interface PolicyCategory {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  isActive: boolean;
  sortOrder: number;
  policies?: PolicyItem[];
  _count?: { policies: number };
}

interface PolicyItem {
  id: number;
  categoryId: number;
  category?: {
    id: number;
    name: string;
    slug: string;
  };
  title: string;
  slug: string;
  content: string;
  metaTitle?: string | null;
  metaDescription?: string | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

function authHeaders(): HeadersInit {
  const token =
    typeof window !== 'undefined'
      ? localStorage.getItem('auth_token') ||
        localStorage.getItem('admin_token') ||
        localStorage.getItem('token')
      : null;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export default function LegalPoliciesPage() {
  const [mainTab, setMainTab] = useState<'policies' | 'categories'>('policies');
  const [categories, setCategories] = useState<PolicyCategory[]>([]);
  const [policies, setPolicies] = useState<PolicyItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] =
    useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Right-side Category Drawer
  const [categoryDrawerOpen, setCategoryDrawerOpen] = useState(false);
  const [editingCategory, setEditingCategory] =
    useState<PolicyCategory | null>(null);
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    slug: '',
    description: '',
    sortOrder: 0,
    isActive: true,
  });

  // Right-side Policy Drawer
  const [policyDrawerOpen, setPolicyDrawerOpen] = useState(false);
  const [editingPolicy, setEditingPolicy] = useState<PolicyItem | null>(null);
  const [policyForm, setPolicyForm] = useState({
    categoryId: 0,
    title: '',
    slug: '',
    content: '',
    metaTitle: '',
    metaDescription: '',
    isActive: true,
  });

  // Right-side Preview Drawer
  const [previewPolicy, setPreviewPolicy] = useState<PolicyItem | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const catRes = await fetch(
        `${API_BASE}/api/v1/admin/policy-categories`,
        { headers: authHeaders() }
      ).catch(() => null);

      let loadedCategories: PolicyCategory[] = [];
      if (catRes && catRes.ok) {
        const json = await catRes.json();
        loadedCategories = json.data || [];
      } else {
        const pubCatRes = await fetch(
          `${API_BASE}/api/v1/policy-categories`
        ).catch(() => null);
        if (pubCatRes && pubCatRes.ok) {
          const json = await pubCatRes.json();
          loadedCategories = json.data || [];
        }
      }
      setCategories(loadedCategories);

      const polRes = await fetch(`${API_BASE}/api/v1/admin/policies`, {
        headers: authHeaders(),
      }).catch(() => null);

      let loadedPolicies: PolicyItem[] = [];
      if (polRes && polRes.ok) {
        const json = await polRes.json();
        loadedPolicies = json.data || [];
      } else {
        const pubPolRes = await fetch(`${API_BASE}/api/v1/policies`).catch(
          () => null
        );
        if (pubPolRes && pubPolRes.ok) {
          const json = await pubPolRes.json();
          loadedPolicies = json.data || [];
        }
      }
      setPolicies(loadedPolicies);
    } catch (err) {
      console.error('Failed to load policies data:', err);
      toast.error('Failed to connect to backend service');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const catRes = await fetch(
          `${API_BASE}/api/v1/admin/policy-categories`,
          { headers: authHeaders() }
        ).catch(() => null);

        let loadedCategories: PolicyCategory[] = [];
        if (catRes && catRes.ok) {
          const json = await catRes.json();
          loadedCategories = json.data || [];
        } else {
          const pubCatRes = await fetch(
            `${API_BASE}/api/v1/policy-categories`
          ).catch(() => null);
          if (pubCatRes && pubCatRes.ok) {
            const json = await pubCatRes.json();
            loadedCategories = json.data || [];
          }
        }
        if (active) setCategories(loadedCategories);

        const polRes = await fetch(`${API_BASE}/api/v1/admin/policies`, {
          headers: authHeaders(),
        }).catch(() => null);

        let loadedPolicies: PolicyItem[] = [];
        if (polRes && polRes.ok) {
          const json = await polRes.json();
          loadedPolicies = json.data || [];
        } else {
          const pubPolRes = await fetch(`${API_BASE}/api/v1/policies`).catch(
            () => null
          );
          if (pubPolRes && pubPolRes.ok) {
            const json = await pubPolRes.json();
            loadedPolicies = json.data || [];
          }
        }
        if (active) setPolicies(loadedPolicies);
      } catch (err) {
        console.error('Failed to load policies data:', err);
        if (active) toast.error('Failed to connect to backend service');
      } finally {
        if (active) setLoading(false);
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, []);

  // Category Handlers
  const openCreateCategory = () => {
    setEditingCategory(null);
    setCategoryForm({
      name: '',
      slug: '',
      description: '',
      sortOrder: categories.length + 1,
      isActive: true,
    });
    setCategoryDrawerOpen(true);
  };

  const openEditCategory = (cat: PolicyCategory) => {
    setEditingCategory(cat);
    setCategoryForm({
      name: cat.name,
      slug: cat.slug,
      description: cat.description || '',
      sortOrder: cat.sortOrder,
      isActive: cat.isActive,
    });
    setCategoryDrawerOpen(true);
  };

  const handleSaveCategory = async () => {
    if (!categoryForm.name.trim()) {
      toast.error('Category name is required');
      return;
    }
    if (submitting) return;
    setSubmitting(true);

    try {
      const url = editingCategory
        ? `${API_BASE}/api/v1/admin/policy-categories/${editingCategory.id}`
        : `${API_BASE}/api/v1/admin/policy-categories`;
      const method = editingCategory ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: authHeaders(),
        body: JSON.stringify(categoryForm),
      });

      if (res.ok) {
        toast.success(
          `Category ${editingCategory ? 'updated' : 'created'} successfully!`
        );
        setCategoryDrawerOpen(false);
        fetchData();
      } else {
        const json = await res.json().catch(() => ({}));
        toast.error(json.message || 'Failed to save category');
      }
    } catch (err: unknown) {
      toast.error(
        `Network error: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleCategoryStatus = async (cat: PolicyCategory) => {
    try {
      const res = await fetch(
        `${API_BASE}/api/v1/admin/policy-categories/${cat.id}`,
        {
          method: 'PUT',
          headers: authHeaders(),
          body: JSON.stringify({ isActive: !cat.isActive }),
        }
      );
      if (res.ok) {
        toast.success(`Category "${cat.name}" status updated!`);
        setCategories((prev) =>
          prev.map((c) =>
            c.id === cat.id ? { ...c, isActive: !c.isActive } : c
          )
        );
      } else {
        toast.error('Failed to update status');
      }
    } catch {
      toast.error('Network error');
    }
  };

  const handleDeleteCategory = async (id: number, name: string) => {
    if (
      !confirm(
        `Are you sure you want to delete category "${name}"? This will also affect policies under it.`
      )
    ) {
      return;
    }
    try {
      const res = await fetch(
        `${API_BASE}/api/v1/admin/policy-categories/${id}`,
        {
          method: 'DELETE',
          headers: authHeaders(),
        }
      );
      if (res.ok) {
        toast.success(`Category "${name}" deleted!`);
        fetchData();
      } else {
        const json = await res.json().catch(() => ({}));
        toast.error(json.message || 'Failed to delete category');
      }
    } catch (err: unknown) {
      toast.error(
        `Error: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    }
  };

  // Policy Handlers
  const openCreatePolicy = () => {
    setEditingPolicy(null);
    const defaultCatId = categories.length > 0 ? categories[0].id : 1;
    setPolicyForm({
      categoryId: defaultCatId,
      title: '',
      slug: '',
      content: '',
      metaTitle: '',
      metaDescription: '',
      isActive: true,
    });
    setPolicyDrawerOpen(true);
  };

  const openEditPolicy = (policy: PolicyItem) => {
    setPreviewPolicy(null);
    setEditingPolicy(policy);
    setPolicyForm({
      categoryId: policy.categoryId,
      title: policy.title,
      slug: policy.slug,
      content: policy.content,
      metaTitle: policy.metaTitle || '',
      metaDescription: policy.metaDescription || '',
      isActive: policy.isActive,
    });
    setPolicyDrawerOpen(true);
  };

  const handleSavePolicy = async () => {
    if (!policyForm.categoryId) {
      toast.error('Please select a Policy Category');
      return;
    }
    if (!policyForm.title.trim()) {
      toast.error('Policy Title is required');
      return;
    }
    if (!policyForm.content.trim()) {
      toast.error('Policy Content cannot be empty');
      return;
    }
    if (submitting) return;
    setSubmitting(true);

    try {
      const url = editingPolicy
        ? `${API_BASE}/api/v1/admin/policies/${editingPolicy.id}`
        : `${API_BASE}/api/v1/admin/policies`;
      const method = editingPolicy ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: authHeaders(),
        body: JSON.stringify(policyForm),
      });

      if (res.ok) {
        toast.success(`Policy "${policyForm.title}" saved successfully!`);
        setPolicyDrawerOpen(false);
        fetchData();
      } else {
        const json = await res.json().catch(() => ({}));
        toast.error(json.message || 'Failed to save policy');
      }
    } catch (err: unknown) {
      toast.error(
        `Network error: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePolicyStatus = async (policy: PolicyItem) => {
    try {
      const res = await fetch(
        `${API_BASE}/api/v1/admin/policies/${policy.id}`,
        {
          method: 'PUT',
          headers: authHeaders(),
          body: JSON.stringify({ isActive: !policy.isActive }),
        }
      );
      if (res.ok) {
        toast.success(`Policy "${policy.title}" status updated!`);
        setPolicies((prev) =>
          prev.map((p) =>
            p.id === policy.id ? { ...p, isActive: !p.isActive } : p
          )
        );
      } else {
        toast.error('Failed to update status');
      }
    } catch {
      toast.error('Network error');
    }
  };

  const handleDeletePolicy = async (id: number, title: string) => {
    if (!confirm(`Are you sure you want to delete "${title}"?`)) return;
    try {
      const res = await fetch(`${API_BASE}/api/v1/admin/policies/${id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (res.ok) {
        toast.success(`Policy "${title}" deleted!`);
        fetchData();
      } else {
        const json = await res.json().catch(() => ({}));
        toast.error(json.message || 'Failed to delete policy');
      }
    } catch (err: unknown) {
      toast.error(
        `Error: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    }
  };

  const stats = useMemo(() => {
    const activePolicies = policies.filter((p) => p.isActive).length;
    return {
      totalPolicies: policies.length,
      activePolicies,
      totalCategories: categories.length,
    };
  }, [policies, categories]);

  const filteredPolicies = policies.filter((p) => {
    const matchesSearch =
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.slug.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.category?.name || '').toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory =
      selectedCategoryFilter === 'all' ||
      String(p.categoryId) === selectedCategoryFilter;

    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && p.isActive) ||
      (statusFilter === 'inactive' && !p.isActive);

    return matchesSearch && matchesCategory && matchesStatus;
  });

  const policyColumns: ColumnDef<PolicyItem>[] = [
    {
      accessorKey: 'title',
      header: 'Title & Slug',
      cell: ({ row }) => (
        <div>
          <div className="font-semibold text-sm text-slate-900">{row.original.title}</div>
          <div className="text-xs text-slate-500 font-mono">/{row.original.slug}</div>
        </div>
      ),
    },
    {
      id: 'category',
      header: 'Category',
      accessorFn: (p) => (categories.find((c) => c.id === p.categoryId) || p.category)?.name || 'General',
      cell: ({ getValue }) => (
        <Badge variant="outline" className="text-xs bg-slate-100 border-slate-200 text-slate-700 font-medium rounded-full">
          {String(getValue())}
        </Badge>
      ),
    },
    {
      accessorKey: 'isActive',
      header: 'Status',
      meta: { align: 'center' },
      cell: ({ row }) => (
        <div className="flex items-center justify-center gap-2" onClick={(e) => e.stopPropagation()}>
          <Switch
            checked={row.original.isActive}
            onCheckedChange={() => handleTogglePolicyStatus(row.original)}
            aria-label={`Toggle ${row.original.title}`}
          />
          <span className="text-xs text-slate-600">{row.original.isActive ? 'Active' : 'Inactive'}</span>
        </div>
      ),
    },
    {
      id: 'updatedAt',
      header: 'Last Updated',
      accessorFn: (p) => (p.updatedAt ? new Date(p.updatedAt).getTime() : 0),
      cell: ({ row }) => (
        <span className="text-xs text-slate-500">
          {row.original.updatedAt ? new Date(row.original.updatedAt).toLocaleDateString('en-IN') : 'Default'}
        </span>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      meta: { align: 'right' },
      cell: ({ row }) => {
        const p = row.original;
        return (
          <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setPreviewPolicy(p)}
              title="Preview Policy"
              className="h-8 w-8 p-0 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
            >
              <Eye className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => openEditPolicy(p)}
              title="Edit Policy"
              className="h-8 w-8 p-0 rounded-lg text-[#0F766E] hover:bg-teal-50"
            >
              <Edit2 className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => handleDeletePolicy(p.id, p.title)}
              title="Delete Policy"
              className="h-8 w-8 p-0 rounded-lg text-rose-500 hover:text-rose-600 hover:bg-rose-50"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        );
      },
    },
  ];

  const categoryColumns: ColumnDef<PolicyCategory>[] = [
    {
      accessorKey: 'sortOrder',
      header: 'Order',
      cell: ({ row }) => <span className="text-xs font-mono text-slate-500">#{row.original.sortOrder}</span>,
    },
    {
      accessorKey: 'name',
      header: 'Category Name & Slug',
      cell: ({ row }) => (
        <div>
          <div className="font-semibold text-sm text-slate-900">{row.original.name}</div>
          <div className="text-xs text-slate-500 font-mono">/{row.original.slug}</div>
        </div>
      ),
    },
    {
      accessorKey: 'description',
      header: 'Description',
      enableSorting: false,
      meta: { className: 'max-w-xs truncate' },
      cell: ({ row }) => <span className="text-xs text-slate-500">{row.original.description || '—'}</span>,
    },
    {
      id: 'count',
      header: 'Policies',
      meta: { align: 'center' },
      accessorFn: (cat) => policies.filter((p) => p.categoryId === cat.id).length,
      cell: ({ getValue }) => {
        const count = Number(getValue());
        return (
          <Badge
            variant="secondary"
            className="text-xs font-semibold bg-teal-50 text-[#0F766E] border border-teal-200/70 rounded-full"
          >
            {count} {count === 1 ? 'Policy' : 'Policies'}
          </Badge>
        );
      },
    },
    {
      accessorKey: 'isActive',
      header: 'Status',
      meta: { align: 'center' },
      cell: ({ row }) => (
        <div className="flex items-center justify-center gap-2" onClick={(e) => e.stopPropagation()}>
          <Switch
            checked={row.original.isActive}
            onCheckedChange={() => handleToggleCategoryStatus(row.original)}
            aria-label={`Toggle ${row.original.name}`}
          />
          <span className="text-xs text-slate-600">{row.original.isActive ? 'Active' : 'Inactive'}</span>
        </div>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      meta: { align: 'right' },
      cell: ({ row }) => (
        <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={`Edit ${row.original.name}`}
            onClick={() => openEditCategory(row.original)}
            className="h-8 w-8 p-0 rounded-lg text-[#0F766E] hover:bg-teal-50"
          >
            <Edit2 className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={`Delete ${row.original.name}`}
            onClick={() => handleDeleteCategory(row.original.id, row.original.name)}
            className="h-8 w-8 p-0 rounded-lg text-rose-500 hover:text-rose-600 hover:bg-rose-50"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6 pb-12">
        <PageHeader
          titlePart1="Legal"
          titlePart2="Policies"
          badgeText="Compliance & Disclosures"
          subtitle="Configure, publish, and maintain official store policies with real-time synchronization."
          actions={
            <div className="flex items-center gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={fetchData}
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
              {mainTab === 'policies' ? (
                <Button
                  type="button"
                  onClick={openCreatePolicy}
                  className="rounded-full h-10 px-4 bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold flex items-center gap-2 cursor-pointer shadow-sm shadow-[#0F766E]/20"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Policy
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={openCreateCategory}
                  className="rounded-full h-10 px-4 bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold flex items-center gap-2 cursor-pointer shadow-sm shadow-[#0F766E]/20"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Category
                </Button>
              )}
            </div>
          }
        />

        {/* 3-Card KPI Summary Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="relative overflow-hidden border-[#0F766E]/25 rounded-2xl bg-gradient-to-br from-teal-50/60 via-white to-white shadow-sm">
            <div className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-[#0F766E] via-[#14B8A6] to-[#2DD4BF]" />
            <CardContent className="p-5 flex items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  Total Policies
                </span>
                <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1.5 tabular-nums">
                  {stats.totalPolicies}
                </p>
              </div>
              <div className="h-11 w-11 rounded-xl bg-[#0F766E] text-white flex items-center justify-center shrink-0">
                <Shield className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200/80 rounded-2xl bg-white shadow-sm">
            <CardContent className="p-5 flex items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  Published &amp; Active
                </span>
                <p className="text-2xl sm:text-3xl font-bold text-[#0F766E] mt-1.5 tabular-nums">
                  {stats.activePolicies}
                </p>
              </div>
              <div className="h-11 w-11 rounded-xl bg-teal-50 border border-teal-200/70 text-[#0F766E] flex items-center justify-center shrink-0">
                <CheckCircle2 className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200/80 rounded-2xl bg-white shadow-sm">
            <CardContent className="p-5 flex items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  Policy Categories
                </span>
                <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1.5 tabular-nums">
                  {stats.totalCategories}
                </p>
              </div>
              <div className="h-11 w-11 rounded-xl bg-teal-50 border border-teal-200/70 text-[#0F766E] flex items-center justify-center shrink-0">
                <FolderTree className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Navigation Tabs */}
        <Tabs
          value={mainTab}
          onValueChange={(val) => setMainTab(val as 'policies' | 'categories')}
          className="space-y-5"
        >
          <TabsList className="bg-slate-100 p-1 border border-slate-200/80 rounded-xl h-auto w-fit">
            <TabsTrigger
              value="policies"
              className="text-xs font-semibold flex items-center gap-2 rounded-lg px-4 py-2 data-[state=active]:bg-white data-[state=active]:text-[#0F766E] data-[state=active]:shadow-xs cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5" />
              Policies ({policies.length})
            </TabsTrigger>
            <TabsTrigger
              value="categories"
              className="text-xs font-semibold flex items-center gap-2 rounded-lg px-4 py-2 data-[state=active]:bg-white data-[state=active]:text-[#0F766E] data-[state=active]:shadow-xs cursor-pointer"
            >
              <FolderTree className="h-3.5 w-3.5" />
              Categories ({categories.length})
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: POLICIES */}
          <TabsContent value="policies" className="space-y-4 mt-0">
            <Card className="border-slate-200/80 rounded-2xl bg-white shadow-sm overflow-hidden">
              <CardContent className="p-5 sm:p-6 space-y-5">
                {/* Filter Bar */}
                <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
                  <div className="relative w-full md:w-80 group">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-[#0F766E] transition-colors" />
                    <Input
                      placeholder="Search policies by title or slug..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10 h-10 text-sm rounded-xl bg-slate-50/70 border-slate-200 focus:border-[#0F766E]"
                    />
                  </div>
                  <div className="flex items-center gap-3 w-full md:w-auto">
                    <div className="flex-1 md:w-48">
                      <Select
                        value={selectedCategoryFilter}
                        onValueChange={(val) =>
                          setSelectedCategoryFilter(val || 'all')
                        }
                      >
                        <SelectTrigger className="h-10 text-xs rounded-xl border-slate-200 bg-white">
                          <SelectValue placeholder="All Categories" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Categories</SelectItem>
                          {categories.map((c) => (
                            <SelectItem key={c.id} value={String(c.id)}>
                              {c.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex-1 md:w-36">
                      <Select
                        value={statusFilter}
                        onValueChange={(val) => setStatusFilter(val || 'all')}
                      >
                        <SelectTrigger className="h-10 text-xs rounded-xl border-slate-200 bg-white">
                          <SelectValue placeholder="All Status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Status</SelectItem>
                          <SelectItem value="active">Active Only</SelectItem>
                          <SelectItem value="inactive">
                            Inactive Only
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                {/* Policies Table */}
                <div className="border border-slate-200/80 rounded-xl overflow-hidden bg-white">
                  <div className="admin-table-scroll overflow-x-auto">
                    <DataTable
                      columns={policyColumns}
                      data={filteredPolicies}
                      loading={loading}
                      pageSize={10}
                      noun="policies"
                      getRowId={(p) => String(p.id)}
                      onRowClick={setPreviewPolicy}
                      empty={
                        <div>
                          <FileText className="h-9 w-9 mx-auto mb-2 text-slate-300" />
                          <p className="font-semibold text-sm text-slate-700">No policies found matching your filter</p>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={openCreatePolicy}
                            className="mt-3 text-xs rounded-xl border-slate-200"
                          >
                            Create First Policy
                          </Button>
                        </div>
                      }
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 2: POLICY CATEGORIES */}
          <TabsContent value="categories" className="space-y-4 mt-0">
            <Card className="border-slate-200/80 rounded-2xl bg-white shadow-sm overflow-hidden">
              <CardContent className="p-0">
                <div className="admin-table-scroll overflow-x-auto">
                  <DataTable
                    columns={categoryColumns}
                    data={categories}
                    loading={loading}
                    pageSize={false}
                    getRowId={(c) => String(c.id)}
                    initialSorting={[{ id: 'sortOrder', desc: false }]}
                    onRowClick={openEditCategory}
                    empty="No policy categories created yet."
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* RIGHT-SIDE DRAWER: CREATE / EDIT CATEGORY */}
        <Sheet open={categoryDrawerOpen} onOpenChange={setCategoryDrawerOpen}>
          <SheetContent
            side="right"
            className="w-full sm:max-w-[460px] p-0 overflow-hidden flex flex-col h-full bg-white border-l border-slate-200"
          >
            <SheetHeader className="p-6 border-b border-slate-100">
              <SheetTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <FolderTree className="h-5 w-5 text-[#0F766E]" />
                {editingCategory
                  ? 'Edit Policy Category'
                  : 'Add Policy Category'}
              </SheetTitle>
              <SheetDescription className="text-xs text-slate-500">
                Categories group related compliance and legal policies together.
              </SheetDescription>
            </SheetHeader>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase text-slate-500">
                  Category Name *
                </Label>
                <Input
                  value={categoryForm.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    setCategoryForm((prev) => ({
                      ...prev,
                      name,
                      slug: !editingCategory
                        ? name
                            .toLowerCase()
                            .replace(/[^a-z0-9]+/g, '-')
                            .replace(/^-+|-+$/g, '')
                        : prev.slug,
                    }));
                  }}
                  placeholder="e.g. Terms & Conditions"
                  className="h-10 rounded-xl border-slate-200 focus:border-[#0F766E]"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase text-slate-500">
                  Category Slug *
                </Label>
                <Input
                  value={categoryForm.slug}
                  onChange={(e) =>
                    setCategoryForm((prev) => ({
                      ...prev,
                      slug: e.target.value,
                    }))
                  }
                  placeholder="e.g. terms-and-conditions"
                  className="h-10 rounded-xl border-slate-200 font-mono text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase text-slate-500">
                  Description
                </Label>
                <Input
                  value={categoryForm.description}
                  onChange={(e) =>
                    setCategoryForm((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Brief description of this legal category"
                  className="h-10 rounded-xl border-slate-200 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-4 pt-1">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold uppercase text-slate-500">
                    Sort Order
                  </Label>
                  <Input
                    type="number"
                    value={categoryForm.sortOrder}
                    onChange={(e) =>
                      setCategoryForm((prev) => ({
                        ...prev,
                        sortOrder: parseInt(e.target.value, 10) || 0,
                      }))
                    }
                    className="h-10 rounded-xl border-slate-200"
                  />
                </div>

                <div className="flex flex-col justify-end">
                  <div className="flex items-center gap-2 pb-2">
                    <Switch
                      checked={categoryForm.isActive}
                      onCheckedChange={(checked) =>
                        setCategoryForm((prev) => ({
                          ...prev,
                          isActive: checked,
                        }))
                      }
                    />
                    <Label className="text-xs font-semibold text-slate-700 cursor-pointer">
                      {categoryForm.isActive ? 'Active' : 'Inactive'}
                    </Label>
                  </div>
                </div>
              </div>
            </div>

            <SheetFooter className="p-5 bg-slate-50 border-t border-slate-100 flex gap-2 justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCategoryDrawerOpen(false)}
                disabled={submitting}
                className="rounded-xl border-slate-200 h-10 px-4"
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleSaveCategory}
                disabled={submitting}
                className="rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white h-10 px-5"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-3.5 w-3.5 mr-1.5" />
                    Save Category
                  </>
                )}
              </Button>
            </SheetFooter>
          </SheetContent>
        </Sheet>

        {/* RIGHT-SIDE DRAWER: CREATE / EDIT POLICY */}
        <Sheet open={policyDrawerOpen} onOpenChange={setPolicyDrawerOpen}>
          <SheetContent
            side="right"
            className="w-full sm:max-w-2xl p-0 overflow-hidden flex flex-col h-full bg-white border-l border-slate-200"
          >
            <SheetHeader className="p-6 border-b border-slate-100">
              <SheetTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <Shield className="h-5 w-5 text-[#0F766E]" />
                {editingPolicy ? 'Edit Policy' : 'Create New Policy'}
              </SheetTitle>
              <SheetDescription className="text-xs text-slate-500">
                Write legal policies and disclosures published to Web and
                Customer Mobile App.
              </SheetDescription>
            </SheetHeader>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold uppercase text-slate-500">
                    Policy Category *
                  </Label>
                  <Select
                    value={String(policyForm.categoryId)}
                    onValueChange={(val) =>
                      setPolicyForm((prev) => ({
                        ...prev,
                        categoryId: Number(val),
                      }))
                    }
                  >
                    <SelectTrigger className="h-10 rounded-xl border-slate-200 text-xs bg-white">
                      <SelectValue placeholder="Select Category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((c) => (
                        <SelectItem key={c.id} value={String(c.id)}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold uppercase text-slate-500">
                    Policy Status
                  </Label>
                  <div className="flex items-center gap-2.5 h-10">
                    <Switch
                      checked={policyForm.isActive}
                      onCheckedChange={(checked) =>
                        setPolicyForm((prev) => ({ ...prev, isActive: checked }))
                      }
                    />
                    <span className="text-xs font-medium text-slate-600">
                      {policyForm.isActive
                        ? 'Published & Active'
                        : 'Draft / Hidden'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold uppercase text-slate-500">
                    Policy Title *
                  </Label>
                  <Input
                    value={policyForm.title}
                    onChange={(e) => {
                      const title = e.target.value;
                      setPolicyForm((prev) => ({
                        ...prev,
                        title,
                        slug: !editingPolicy
                          ? title
                              .toLowerCase()
                              .replace(/[^a-z0-9]+/g, '-')
                              .replace(/^-+|-+$/g, '')
                          : prev.slug,
                      }));
                    }}
                    placeholder="e.g. Privacy Policy"
                    className="h-10 rounded-xl border-slate-200 focus:border-[#0F766E]"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold uppercase text-slate-500">
                    URL Slug *
                  </Label>
                  <Input
                    value={policyForm.slug}
                    onChange={(e) =>
                      setPolicyForm((prev) => ({
                        ...prev,
                        slug: e.target.value,
                      }))
                    }
                    placeholder="e.g. privacy-policy"
                    className="h-10 rounded-xl border-slate-200 font-mono text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase text-slate-500">
                  Policy Content (HTML / Clean text) *
                </Label>
                <Textarea
                  value={policyForm.content}
                  onChange={(e) =>
                    setPolicyForm((prev) => ({
                      ...prev,
                      content: e.target.value,
                    }))
                  }
                  placeholder="<p>Enter legal policy content here...</p>"
                  className="min-h-[260px] rounded-xl border-slate-200 font-mono text-xs leading-relaxed focus:border-[#0F766E]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold uppercase text-slate-500">
                    SEO Meta Title (Optional)
                  </Label>
                  <Input
                    value={policyForm.metaTitle}
                    onChange={(e) =>
                      setPolicyForm((prev) => ({
                        ...prev,
                        metaTitle: e.target.value,
                      }))
                    }
                    placeholder="Privacy Policy | Fashion City India Ltd"
                    className="h-10 rounded-xl border-slate-200 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold uppercase text-slate-500">
                    SEO Meta Description (Optional)
                  </Label>
                  <Input
                    value={policyForm.metaDescription}
                    onChange={(e) =>
                      setPolicyForm((prev) => ({
                        ...prev,
                        metaDescription: e.target.value,
                      }))
                    }
                    placeholder="Read about how Fashion City India Ltd protects your personal information..."
                    className="h-10 rounded-xl border-slate-200 text-xs"
                  />
                </div>
              </div>
            </div>

            <SheetFooter className="p-5 bg-slate-50 border-t border-slate-100 flex gap-2 justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPolicyDrawerOpen(false)}
                disabled={submitting}
                className="rounded-xl border-slate-200 h-10 px-4"
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleSavePolicy}
                disabled={submitting}
                className="rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white font-semibold h-10 px-5"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-3.5 w-3.5 mr-1.5" />
                    Save &amp; Publish Policy
                  </>
                )}
              </Button>
            </SheetFooter>
          </SheetContent>
        </Sheet>

        {/* RIGHT-SIDE DRAWER: PREVIEW POLICY */}
        <Sheet
          open={!!previewPolicy}
          onOpenChange={(open) => {
            if (!open) setPreviewPolicy(null);
          }}
        >
          <SheetContent
            side="right"
            className="w-full sm:max-w-2xl p-0 overflow-hidden flex flex-col h-full bg-white border-l border-slate-200"
          >
            <SheetHeader className="p-6 border-b border-slate-100">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="p-2 rounded-xl bg-teal-50 border border-teal-200/70 text-[#0F766E] shrink-0">
                    <Shield className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <SheetTitle className="text-lg font-bold text-slate-900 truncate">
                      {previewPolicy?.title}
                    </SheetTitle>
                    <SheetDescription className="text-xs font-mono text-slate-500">
                      /{previewPolicy?.slug} •{' '}
                      {previewPolicy?.category?.name || 'General'}
                    </SheetDescription>
                  </div>
                </div>
                {previewPolicy && (
                  <Badge
                    className={cn(
                      'rounded-full border px-2.5 py-0.5 text-[11px] font-semibold shrink-0',
                      previewPolicy.isActive
                        ? 'bg-teal-50 text-[#0F766E] border-teal-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    )}
                  >
                    {previewPolicy.isActive ? 'Published' : 'Draft'}
                  </Badge>
                )}
              </div>
            </SheetHeader>

            <div className="flex-1 overflow-y-auto p-6">
              <div className="border border-slate-200/80 rounded-2xl p-5 bg-slate-50/40 text-slate-700">
                <div
                  className="prose prose-sm max-w-none text-xs leading-relaxed"
                  dangerouslySetInnerHTML={{
                    __html: previewPolicy?.content || '',
                  }}
                />
              </div>
            </div>

            <SheetFooter className="p-5 bg-slate-50 border-t border-slate-100 flex gap-2 justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPreviewPolicy(null)}
                className="rounded-xl border-slate-200 h-10 px-4"
              >
                Close Preview
              </Button>
              {previewPolicy && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => openEditPolicy(previewPolicy)}
                  className="rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white h-10 px-5 flex items-center gap-1.5"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                  Edit Policy
                </Button>
              )}
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </div>
    </AdminLayout>
  );
}
