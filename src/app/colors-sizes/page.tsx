'use client';

import { useState, useEffect, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { API_BASE } from '@/lib/api';
import { AdminLayout } from '@/components/layout/admin-layout';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Palette,
  Ruler,
  RefreshCw,
  Layers,
  Copy,
} from '@/components/icons/fa-icons';
import { motion } from 'framer-motion';
import { toast } from '@/components/ui/toast';
import { cn } from '@/lib/utils';

interface ColorItem {
  id: number;
  name: string;
  hexCode: string | null;
  isActive: boolean;
  createdAt?: string;
}

interface SizeItem {
  id: number;
  name: string;
  code: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt?: string;
}

const PRESET_SWATCHES = [
  '#0F766E',
  '#0F172A',
  '#FFFFFF',
  '#DC2626',
  '#F59E0B',
  '#0284C7',
  '#16A34A',
  '#64748B',
];

export default function ColorsSizesPage() {
  const pathname = usePathname();
  const [tabOverride, setTabOverride] = useState<'colors' | 'sizes' | null>(null);
  const activeTab: 'colors' | 'sizes' =
    tabOverride ?? (pathname?.startsWith('/sizes') ? 'sizes' : 'colors');

  // Data State
  const [colors, setColors] = useState<ColorItem[]>([]);
  const [sizes, setSizes] = useState<SizeItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [colorSearch, setColorSearch] = useState<string>('');
  const [sizeSearch, setSizeSearch] = useState<string>('');

  // Color Modal State
  const [isColorModalOpen, setIsColorModalOpen] = useState<boolean>(false);
  const [editingColor, setEditingColor] = useState<ColorItem | null>(null);
  const [colorName, setColorName] = useState<string>('');
  const [colorHex, setColorHex] = useState<string>('#0F766E');
  const [isSubmittingColor, setIsSubmittingColor] = useState<boolean>(false);

  // Size Modal State
  const [isSizeModalOpen, setIsSizeModalOpen] = useState<boolean>(false);
  const [editingSize, setEditingSize] = useState<SizeItem | null>(null);
  const [sizeName, setSizeName] = useState<string>('');
  const [sizeCode, setSizeCode] = useState<string>('');
  const [sizeSortOrder, setSizeSortOrder] = useState<number>(0);
  const [isSubmittingSize, setIsSubmittingSize] = useState<boolean>(false);

  // Fetch Colors & Sizes
  const loadData = useCallback(async () => {
    try {
      const [colorsRes, sizesRes] = await Promise.all([
        fetch(`${API_BASE}/api/colors`),
        fetch(`${API_BASE}/api/sizes`),
      ]);

      if (colorsRes.ok) {
        const colorsJson = await colorsRes.json();
        setColors(colorsJson.data || colorsJson);
      }
      if (sizesRes.ok) {
        const sizesJson = await sizesRes.json();
        setSizes(sizesJson.data || sizesJson);
      }
    } catch (err) {
      toast.error('Failed to load colors and sizes');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchData = () => {
    setIsLoading(true);
    void loadData();
  };

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const [colorsRes, sizesRes] = await Promise.all([
          fetch(`${API_BASE}/api/colors`),
          fetch(`${API_BASE}/api/sizes`),
        ]);
        if (!active) return;
        if (colorsRes.ok) {
          const colorsJson = await colorsRes.json();
          setColors(colorsJson.data || colorsJson);
        }
        if (sizesRes.ok) {
          const sizesJson = await sizesRes.json();
          setSizes(sizesJson.data || sizesJson);
        }
      } catch (err) {
        if (active) toast.error('Failed to load colors and sizes');
        console.error(err);
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, []);

  const authHeaders = () => {
    const token =
      typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  // --- COLOR HANDLERS ---
  const handleOpenAddColor = () => {
    setEditingColor(null);
    setColorName('');
    setColorHex('#0F766E');
    setIsColorModalOpen(true);
  };

  const handleOpenEditColor = (color: ColorItem) => {
    setEditingColor(color);
    setColorName(color.name);
    setColorHex(color.hexCode || '#0F766E');
    setIsColorModalOpen(true);
  };

  const handleSaveColor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!colorName.trim()) {
      toast.error('Color name is required');
      return;
    }

    setIsSubmittingColor(true);
    try {
      const primaryUrl = editingColor
        ? `${API_BASE}/api/colors/${editingColor.id}`
        : `${API_BASE}/api/colors`;
      const fallbackUrl = editingColor
        ? `${API_BASE}/api/admin/colors/${editingColor.id}`
        : `${API_BASE}/api/admin/colors`;
      const method = editingColor ? 'PUT' : 'POST';

      let res = await fetch(primaryUrl, {
        method,
        headers: authHeaders(),
        body: JSON.stringify({
          name: colorName.trim(),
          hexCode: colorHex,
        }),
      });

      if (res.status === 404) {
        res = await fetch(fallbackUrl, {
          method,
          headers: authHeaders(),
          body: JSON.stringify({
            name: colorName.trim(),
            hexCode: colorHex,
          }),
        });
      }

      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Failed to save color');

      toast.success(editingColor ? 'Color updated!' : 'Color added successfully!');
      setIsColorModalOpen(false);
      fetchData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Error saving color');
    } finally {
      setIsSubmittingColor(false);
    }
  };

  const handleDeleteColor = async (id: number, name: string) => {
    if (!confirm(`Are you sure you want to delete color "${name}"?`)) return;

    try {
      let res = await fetch(`${API_BASE}/api/colors/${id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (res.status === 404) {
        res = await fetch(`${API_BASE}/api/admin/colors/${id}`, {
          method: 'DELETE',
          headers: authHeaders(),
        });
      }
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Failed to delete color');

      toast.success(`Color "${name}" deleted`);
      fetchData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Error deleting color');
    }
  };

  // --- SIZE HANDLERS ---
  const handleOpenAddSize = () => {
    setEditingSize(null);
    setSizeName('');
    setSizeCode('');
    setSizeSortOrder(sizes.length + 1);
    setIsSizeModalOpen(true);
  };

  const handleOpenEditSize = (size: SizeItem) => {
    setEditingSize(size);
    setSizeName(size.name);
    setSizeCode(size.code || '');
    setSizeSortOrder(size.sortOrder || 0);
    setIsSizeModalOpen(true);
  };

  const handleSaveSize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sizeName.trim()) {
      toast.error('Size name is required');
      return;
    }

    setIsSubmittingSize(true);
    try {
      const primaryUrl = editingSize
        ? `${API_BASE}/api/sizes/${editingSize.id}`
        : `${API_BASE}/api/sizes`;
      const fallbackUrl = editingSize
        ? `${API_BASE}/api/admin/sizes/${editingSize.id}`
        : `${API_BASE}/api/admin/sizes`;
      const method = editingSize ? 'PUT' : 'POST';

      let res = await fetch(primaryUrl, {
        method,
        headers: authHeaders(),
        body: JSON.stringify({
          name: sizeName.trim(),
          code: sizeCode.trim() || sizeName.trim(),
          sortOrder: Number(sizeSortOrder) || 0,
        }),
      });

      if (res.status === 404) {
        res = await fetch(fallbackUrl, {
          method,
          headers: authHeaders(),
          body: JSON.stringify({
            name: sizeName.trim(),
            code: sizeCode.trim() || sizeName.trim(),
            sortOrder: Number(sizeSortOrder) || 0,
          }),
        });
      }

      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Failed to save size');

      toast.success(editingSize ? 'Size updated!' : 'Size added successfully!');
      setIsSizeModalOpen(false);
      fetchData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Error saving size');
    } finally {
      setIsSubmittingSize(false);
    }
  };

  const handleDeleteSize = async (id: number, name: string) => {
    if (!confirm(`Are you sure you want to delete size "${name}"?`)) return;

    try {
      let res = await fetch(`${API_BASE}/api/sizes/${id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (res.status === 404) {
        res = await fetch(`${API_BASE}/api/admin/sizes/${id}`, {
          method: 'DELETE',
          headers: authHeaders(),
        });
      }
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Failed to delete size');

      toast.success(`Size "${name}" deleted`);
      fetchData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Error deleting size');
    }
  };

  const copyHex = (hex: string | null) => {
    if (!hex) return;
    navigator.clipboard?.writeText(hex.toUpperCase());
    toast.success(`Copied ${hex.toUpperCase()}`);
  };

  const filteredColors = colors.filter((c) =>
    c.name.toLowerCase().includes(colorSearch.toLowerCase())
  );

  const filteredSizes = sizes.filter(
    (s) =>
      s.name.toLowerCase().includes(sizeSearch.toLowerCase()) ||
      (s.code && s.code.toLowerCase().includes(sizeSearch.toLowerCase()))
  );

  return (
    <AdminLayout>
      <div className="space-y-6 pb-12">
        {/* Header */}
        <PageHeader
          titlePart1="Product"
          titlePart2="Variants"
          badgeText="Master Attributes"
          subtitle="Manage custom color swatches and apparel size options available in product dropdowns."
          actions={
            <div className="flex items-center gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={fetchData}
                disabled={isLoading}
                className="rounded-full h-10 px-4 border-slate-200 bg-white text-slate-700 hover:bg-teal-50 hover:text-[#0F766E] hover:border-[#0F766E]/40 text-xs font-semibold cursor-pointer gap-2"
              >
                <RefreshCw
                  className={cn(
                    'h-3.5 w-3.5 text-[#0F766E]',
                    isLoading && 'animate-spin'
                  )}
                />
                Refresh
              </Button>

              {activeTab === 'colors' ? (
                <Button
                  type="button"
                  onClick={handleOpenAddColor}
                  className="rounded-full h-10 px-4 bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold gap-2 cursor-pointer shadow-sm shadow-[#0F766E]/20"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add New Color
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={handleOpenAddSize}
                  className="rounded-full h-10 px-4 bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold gap-2 cursor-pointer shadow-sm shadow-[#0F766E]/20"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add New Size
                </Button>
              )}
            </div>
          }
        />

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
                    Total Attributes
                  </span>
                  <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1.5 tabular-nums">
                    {colors.length + sizes.length}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Active variant options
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
                <div>
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Color Swatches
                  </span>
                  <p className="text-2xl sm:text-3xl font-bold text-[#0F766E] mt-1.5 tabular-nums">
                    {colors.length}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Mapped hex shades
                  </p>
                </div>
                <div className="h-11 w-11 rounded-xl bg-teal-50 border border-teal-200/70 text-[#0F766E] flex items-center justify-center shrink-0">
                  <Palette className="h-5 w-5" />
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
                    Size Options
                  </span>
                  <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1.5 tabular-nums">
                    {sizes.length}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Apparel & footwear
                  </p>
                </div>
                <div className="h-11 w-11 rounded-xl bg-teal-50 border border-teal-200/70 text-[#0F766E] flex items-center justify-center shrink-0">
                  <Ruler className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Tabs */}
        <Tabs
          defaultValue="colors"
          value={activeTab}
          onValueChange={(val) => setTabOverride(val as 'colors' | 'sizes')}
          className="space-y-5"
        >
          <TabsList className="bg-slate-100 p-1 border border-slate-200/80 rounded-xl h-auto">
            <TabsTrigger
              value="colors"
              className="gap-2 rounded-lg px-4 py-2 text-xs font-semibold data-[state=active]:bg-white data-[state=active]:text-[#0F766E] data-[state=active]:shadow-xs cursor-pointer"
            >
              <Palette className="h-3.5 w-3.5" />
              Colors
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-teal-50 text-[#0F766E] tabular-nums">
                {colors.length}
              </span>
            </TabsTrigger>
            <TabsTrigger
              value="sizes"
              className="gap-2 rounded-lg px-4 py-2 text-xs font-semibold data-[state=active]:bg-white data-[state=active]:text-[#0F766E] data-[state=active]:shadow-xs cursor-pointer"
            >
              <Ruler className="h-3.5 w-3.5" />
              Sizes
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-teal-50 text-[#0F766E] tabular-nums">
                {sizes.length}
              </span>
            </TabsTrigger>
          </TabsList>

          {/* TAB: COLORS */}
          <TabsContent value="colors" className="space-y-5">
            <Card className="border-slate-200/80 rounded-2xl bg-white shadow-sm">
              <CardHeader className="border-b border-slate-100 pb-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-teal-50 border border-teal-200/70 text-[#0F766E]">
                      <Palette className="h-4 w-4" />
                    </div>
                    <div>
                      <CardTitle className="text-base sm:text-lg font-semibold text-slate-900">
                        Color Swatches
                      </CardTitle>
                      <CardDescription className="text-xs text-slate-500">
                        Automatically synced with Product Color selection
                        dropdowns.
                      </CardDescription>
                    </div>
                  </div>
                  <div className="relative w-full sm:w-72 group">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-[#0F766E] transition-colors" />
                    <Input
                      placeholder="Search colors..."
                      value={colorSearch}
                      onChange={(e) => setColorSearch(e.target.value)}
                      className="pl-10 h-10 rounded-xl bg-slate-50/70 border-slate-200 focus:border-[#0F766E]"
                    />
                  </div>
                </div>
              </CardHeader>

              <CardContent className="pt-5">
                {isLoading ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div
                        key={i}
                        className="h-32 rounded-xl bg-slate-100 animate-pulse"
                      />
                    ))}
                  </div>
                ) : filteredColors.length === 0 ? (
                  <div className="py-14 text-center text-slate-500 border border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
                    <Palette className="h-10 w-10 mx-auto text-slate-300 mb-2" />
                    <p className="font-semibold text-slate-700">
                      No colors found
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      Click &ldquo;Add New Color&rdquo; to add your first color
                      swatch.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                    {filteredColors.map((color, idx) => (
                      <motion.div
                        key={color.id}
                        layout
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: Math.min(idx * 0.03, 0.25) }}
                        className="group relative rounded-2xl border border-slate-200/80 bg-white hover:border-[#0F766E]/40 hover:shadow-md transition-all overflow-hidden flex flex-col justify-between"
                      >
                        {/* Top color swatch strip */}
                        <div
                          className="h-12 w-full border-b border-black/5"
                          style={{
                            backgroundColor: color.hexCode || '#CBD5E1',
                          }}
                        />

                        <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                          <div>
                            <h3 className="font-semibold text-sm truncate text-slate-900">
                              {color.name}
                            </h3>
                            <button
                              type="button"
                              onClick={() => copyHex(color.hexCode)}
                              className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-500 hover:text-[#0F766E] uppercase mt-0.5 cursor-pointer"
                              title="Copy hex code"
                            >
                              <span>{color.hexCode || 'N/A'}</span>
                              {color.hexCode && <Copy className="h-2.5 w-2.5" />}
                            </button>
                          </div>

                          <div className="flex items-center justify-between pt-2.5 border-t border-slate-100">
                            <Badge
                              variant="outline"
                              className="text-[10px] px-2 py-0 border-teal-200 text-[#0F766E] bg-teal-50 rounded-full"
                            >
                              Active
                            </Badge>

                            <div className="flex items-center gap-0.5">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => handleOpenEditColor(color)}
                                className="h-7 w-7 rounded-lg text-slate-400 hover:text-[#0F766E] hover:bg-teal-50"
                                aria-label={`Edit ${color.name}`}
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() =>
                                  handleDeleteColor(color.id, color.name)
                                }
                                className="h-7 w-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                aria-label={`Delete ${color.name}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB: SIZES */}
          <TabsContent value="sizes" className="space-y-5">
            <Card className="border-slate-200/80 rounded-2xl bg-white shadow-sm">
              <CardHeader className="border-b border-slate-100 pb-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-teal-50 border border-teal-200/70 text-[#0F766E]">
                      <Ruler className="h-4 w-4" />
                    </div>
                    <div>
                      <CardTitle className="text-base sm:text-lg font-semibold text-slate-900">
                        Apparel Sizes
                      </CardTitle>
                      <CardDescription className="text-xs text-slate-500">
                        Standard and custom size options for garments, pants,
                        and footwear.
                      </CardDescription>
                    </div>
                  </div>
                  <div className="relative w-full sm:w-72 group">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-[#0F766E] transition-colors" />
                    <Input
                      placeholder="Search sizes..."
                      value={sizeSearch}
                      onChange={(e) => setSizeSearch(e.target.value)}
                      className="pl-10 h-10 rounded-xl bg-slate-50/70 border-slate-200 focus:border-[#0F766E]"
                    />
                  </div>
                </div>
              </CardHeader>

              <CardContent className="pt-5">
                {isLoading ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div
                        key={i}
                        className="h-32 rounded-xl bg-slate-100 animate-pulse"
                      />
                    ))}
                  </div>
                ) : filteredSizes.length === 0 ? (
                  <div className="py-14 text-center text-slate-500 border border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
                    <Ruler className="h-10 w-10 mx-auto text-slate-300 mb-2" />
                    <p className="font-semibold text-slate-700">
                      No sizes found
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      Click &ldquo;Add New Size&rdquo; to create size options.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                    {filteredSizes.map((size, idx) => (
                      <motion.div
                        key={size.id}
                        layout
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: Math.min(idx * 0.03, 0.25) }}
                        className="group relative p-4 rounded-2xl border border-slate-200/80 bg-white hover:border-[#0F766E]/40 hover:shadow-md transition-all flex flex-col justify-between gap-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="h-10 min-w-10 px-2 rounded-xl bg-teal-50 text-[#0F766E] font-bold text-sm flex items-center justify-center border border-teal-200/70">
                            {size.code || size.name}
                          </div>
                          <Badge
                            variant="secondary"
                            className="text-[10px] px-2 py-0.5 font-mono bg-slate-100 text-slate-600 rounded-full"
                          >
                            #{size.sortOrder}
                          </Badge>
                        </div>

                        <div>
                          <h3 className="font-semibold text-sm text-slate-900 truncate">
                            {size.name}
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Code: {size.code || 'N/A'}
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-2.5 border-t border-slate-100">
                          <Badge
                            variant="outline"
                            className="text-[10px] px-2 py-0 border-teal-200 text-[#0F766E] bg-teal-50 rounded-full"
                          >
                            Active
                          </Badge>

                          <div className="flex items-center gap-0.5">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => handleOpenEditSize(size)}
                              className="h-7 w-7 rounded-lg text-slate-400 hover:text-[#0F766E] hover:bg-teal-50"
                              aria-label={`Edit ${size.name}`}
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                handleDeleteSize(size.id, size.name)
                              }
                              className="h-7 w-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                              aria-label={`Delete ${size.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* MODAL: ADD / EDIT COLOR */}
        <Dialog open={isColorModalOpen} onOpenChange={setIsColorModalOpen}>
          <DialogContent className="sm:max-w-md bg-white border-slate-200 rounded-2xl">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <Palette className="h-5 w-5 text-[#0F766E]" />
                {editingColor ? 'Edit Color Swatch' : 'Add New Color Swatch'}
              </DialogTitle>
              <DialogDescription className="text-slate-500">
                Create or update a color attribute for product variants.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSaveColor} className="space-y-5 pt-2">
              <div className="space-y-2">
                <Label htmlFor="color-name" className="text-xs font-semibold text-slate-700">
                  Color Name *
                </Label>
                <Input
                  id="color-name"
                  placeholder="e.g. Emerald Teal, Midnight Black"
                  value={colorName}
                  onChange={(e) => setColorName(e.target.value)}
                  className="h-11 rounded-xl border-slate-200 focus:border-[#0F766E]"
                  required
                />
              </div>

              <div className="space-y-2.5">
                <Label htmlFor="color-hex" className="text-xs font-semibold text-slate-700">
                  Color Preview & Hex Code
                </Label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    id="color-picker"
                    value={colorHex}
                    onChange={(e) => setColorHex(e.target.value)}
                    className="h-11 w-14 rounded-xl border border-slate-200 bg-white cursor-pointer p-1"
                  />
                  <Input
                    id="color-hex"
                    placeholder="#0F766E"
                    value={colorHex}
                    onChange={(e) => setColorHex(e.target.value)}
                    className="h-11 rounded-xl border-slate-200 font-mono uppercase tracking-wider"
                  />
                </div>
                <div className="flex items-center gap-2 pt-1">
                  {PRESET_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setColorHex(hex)}
                      aria-label={`Select color ${hex}`}
                      className={cn(
                        'h-6 w-6 rounded-full border border-slate-300 transition-transform hover:scale-110 cursor-pointer',
                        colorHex.toUpperCase() === hex &&
                          'ring-2 ring-[#0F766E] ring-offset-2'
                      )}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              <DialogFooter className="gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsColorModalOpen(false)}
                  className="rounded-xl border-slate-200"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmittingColor}
                  className="rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white"
                >
                  {isSubmittingColor
                    ? 'Saving...'
                    : editingColor
                      ? 'Update Color'
                      : 'Add Color'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* MODAL: ADD / EDIT SIZE */}
        <Dialog open={isSizeModalOpen} onOpenChange={setIsSizeModalOpen}>
          <DialogContent className="sm:max-w-md bg-white border-slate-200 rounded-2xl">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <Ruler className="h-5 w-5 text-[#0F766E]" />
                {editingSize ? 'Edit Size Option' : 'Add New Size Option'}
              </DialogTitle>
              <DialogDescription className="text-slate-500">
                Define apparel, footwear, or waist size options for products.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSaveSize} className="space-y-5 pt-2">
              <div className="space-y-2">
                <Label htmlFor="size-name" className="text-xs font-semibold text-slate-700">
                  Size Name *
                </Label>
                <Input
                  id="size-name"
                  placeholder="e.g. Extra Large, 32 Waist, 42 EU"
                  value={sizeName}
                  onChange={(e) => setSizeName(e.target.value)}
                  className="h-11 rounded-xl border-slate-200 focus:border-[#0F766E]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="size-code" className="text-xs font-semibold text-slate-700">
                    Short Code
                  </Label>
                  <Input
                    id="size-code"
                    placeholder="e.g. XL, 32, 42"
                    value={sizeCode}
                    onChange={(e) => setSizeCode(e.target.value)}
                    className="h-11 rounded-xl border-slate-200"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="size-sort" className="text-xs font-semibold text-slate-700">
                    Display Order
                  </Label>
                  <Input
                    id="size-sort"
                    type="number"
                    value={sizeSortOrder}
                    onChange={(e) => setSizeSortOrder(Number(e.target.value))}
                    className="h-11 rounded-xl border-slate-200"
                  />
                </div>
              </div>

              <DialogFooter className="gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsSizeModalOpen(false)}
                  className="rounded-xl border-slate-200"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmittingSize}
                  className="rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white"
                >
                  {isSubmittingSize
                    ? 'Saving...'
                    : editingSize
                      ? 'Update Size'
                      : 'Add Size'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}
