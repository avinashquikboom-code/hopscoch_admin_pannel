'use client';
/* eslint-disable @typescript-eslint/no-explicit-any, react-hooks/exhaustive-deps, @next/next/no-img-element */

import { useState, useEffect, useMemo } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  ColumnDef,
  SortingState,
} from '@tanstack/react-table';
import { API_BASE, getImageUrl } from '@/lib/api';
import {
  LoyaltyPage,
  Panel,
  StatTile,
  StatGrid,
  DataTable,
  SortHeader,
  SearchInput,
  EmptyState,
  FormSheet,
  FormSection,
  Field,
  ToggleRow,
  Pill,
  LButton,
  inputClass,
  inr,
  type Message,
} from '@/components/loyalty/loyalty-ui';
import { Package, Edit, Sparkles, ShieldCheck, Calendar, Coins, XCircle } from '@/components/icons/fa-icons';

const authHeader = () => ({
  Authorization: `Bearer ${
    localStorage.getItem('auth_token') || localStorage.getItem('token') || localStorage.getItem('admin_token') || ''
  }`,
});

export default function ProductRewardsPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });

  const [editForm, setEditForm] = useState({
    enableReward: true,
    overrideGlobalReward: false,
    overrideCategoryReward: false,
    rewardPoints: 0,
    maxRedeemablePoints: 0,
    rewardMultiplier: 1.0,
    allowRewardRedemption: true,
    allowRewardEarning: true,
    campaignReward: 0,
    rewardExpiryDate: '',
  });
  const setFormState = (key: string, val: any) => setEditForm((prev) => ({ ...prev, [key]: val }));

  // Debounce search so we don't hit the API on every keystroke
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput);
      setPagination((p) => ({ ...p, pageIndex: 0 }));
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/loyalty/admin/product-rewards?search=${encodeURIComponent(search)}`, {
        headers: authHeader(),
      });
      const json = await res.json();
      if (json.success) setProducts(json.data.products || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [search]);

  const openEdit = (product: any) => {
    setSelectedProduct(product);
    setEditForm({
      enableReward: product.enableReward !== false,
      overrideGlobalReward: Boolean(product.overrideGlobalReward),
      overrideCategoryReward: Boolean(product.overrideCategoryReward),
      rewardPoints: product.rewardPoints || 0,
      maxRedeemablePoints: product.maxRedeemablePoints || 0,
      rewardMultiplier: Number(product.rewardMultiplier || 1.0),
      allowRewardRedemption: product.allowRewardRedemption !== false,
      allowRewardEarning: product.allowRewardEarning !== false,
      campaignReward: product.campaignReward || 0,
      rewardExpiryDate: product.rewardExpiryDate ? new Date(product.rewardExpiryDate).toISOString().split('T')[0] : '',
    });
    setMessage(null);
    setSheetOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(`${API_BASE}/loyalty/admin/product-rewards/${selectedProduct.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...authHeader() },
        body: JSON.stringify(editForm),
      });
      const json = await res.json();
      if (json.success) {
        setMessage({ type: 'success', text: 'Product reward rule saved.' });
        fetchProducts();
      } else {
        setMessage({ type: 'error', text: json.message || 'Failed to update product rule' });
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Server error' });
    } finally {
      setSaving(false);
    }
  };

  const columns = useMemo<ColumnDef<any>[]>(
    () => [
      {
        accessorKey: 'name',
        header: ({ column }) => <SortHeader column={column} label="Product" />,
        cell: ({ row }) => {
          const p = row.original;
          return (
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/60 bg-muted text-muted-foreground">
                {p.thumbnailUrl ? (
                  <img src={getImageUrl(p.thumbnailUrl)} alt="" className="h-full w-full object-cover" />
                ) : (
                  <Package className="h-4 w-4" />
                )}
              </div>
              <div className="min-w-0">
                <p className="max-w-[220px] truncate text-sm font-medium text-foreground">{p.name}</p>
                <p className="text-[11px] text-muted-foreground">
                  #{p.id} · {p.category?.name || 'Uncategorized'}
                </p>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: 'basePrice',
        header: ({ column }) => <SortHeader column={column} label="Price" />,
        cell: ({ row }) => <span className="tabular-nums text-foreground">{inr(row.original.basePrice, 0)}</span>,
      },
      {
        accessorKey: 'rewardPoints',
        header: ({ column }) => <SortHeader column={column} label="Earns" />,
        cell: ({ row }) => <Pill tone="amber">{Number(row.original.rewardPoints || 0).toLocaleString()} pts</Pill>,
      },
      {
        accessorKey: 'maxRedeemablePoints',
        header: ({ column }) => <SortHeader column={column} label="Max redeem" />,
        cell: ({ row }) => (
          <span className="tabular-nums text-muted-foreground">
            {Number(row.original.maxRedeemablePoints || 0).toLocaleString()} pts
          </span>
        ),
      },
      {
        accessorKey: 'rewardMultiplier',
        header: 'Multiplier',
        cell: ({ row }) => (
          <span className="font-medium tabular-nums text-foreground">{Number(row.original.rewardMultiplier || 1).toFixed(1)}×</span>
        ),
      },
      {
        id: 'overrideStatus',
        header: 'Rule',
        cell: ({ row }) => {
          const p = row.original;
          return (
            <div className="flex flex-wrap gap-1">
              {p.overrideGlobalReward ? <Pill tone="teal">Custom</Pill> : <Pill>Default</Pill>}
              {p.allowRewardEarning === false && <Pill tone="rose">No earning</Pill>}
              {p.allowRewardRedemption === false && <Pill tone="rose">No redeeming</Pill>}
            </div>
          );
        },
      },
      {
        id: 'actions',
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => (
          <div className="text-right">
            <LButton size="sm" variant="secondary" onClick={() => openEdit(row.original)}>
              <Edit className="h-3 w-3" /> Edit
            </LButton>
          </div>
        ),
      },
    ],
    []
  );

  const table = useReactTable({
    data: products,
    columns,
    state: { sorting, pagination },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const customCount = products.filter((p) => p.overrideGlobalReward).length;
  const noEarnCount = products.filter((p) => p.allowRewardEarning === false).length;
  const noRedeemCount = products.filter((p) => p.allowRewardRedemption === false).length;

  return (
    <LoyaltyPage
      title="Product"
      accent="Rewards"
      badge="Priority 1 rules"
      subtitle="Set rewards for individual products. These win over category and global rules."
    >
      <StatGrid>
        <StatTile label="Products" value={products.length.toLocaleString()} sub={search ? `Matching “${search}”` : 'In catalog'} icon={Package} tone="slate" loading={loading && !products.length} />
        <StatTile label="With custom rule" value={customCount.toLocaleString()} sub="Override the defaults" icon={Sparkles} tone="teal" loading={loading && !products.length} delay={0.05} />
        <StatTile label="Earning off" value={noEarnCount.toLocaleString()} sub="Don’t earn points" icon={Coins} tone="amber" loading={loading && !products.length} delay={0.1} />
        <StatTile label="Redeeming off" value={noRedeemCount.toLocaleString()} sub="Points can’t be used" icon={XCircle} tone="rose" loading={loading && !products.length} delay={0.15} />
      </StatGrid>

      <Panel
        title="Product rules"
        description="Click Edit to set a product's own reward"
        icon={Package}
        flush
        delay={0.1}
        actions={<SearchInput value={searchInput} onChange={setSearchInput} placeholder="Search products…" />}
      >
        <DataTable
          table={table}
          loading={loading && !products.length}
          noun="products"
          pageSizes={[10, 20, 50, 100]}
          empty={<EmptyState icon={Package} title={search ? 'No matching products' : 'No products found'} />}
        />
      </Panel>

      <FormSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        title="Edit product reward"
        description={selectedProduct ? `${selectedProduct.name} · #${selectedProduct.id}` : undefined}
        icon={Package}
        formId="product-reward-form"
        submitLabel="Save rule"
        saving={saving}
        message={message}
      >
        <form id="product-reward-form" onSubmit={handleSave} className="space-y-6">
          <ToggleRow
            label="Use a custom rule for this product"
            description="When off, category and global rules apply"
            checked={editForm.overrideGlobalReward}
            onChange={(v) => setFormState('overrideGlobalReward', v)}
          />

          <FormSection title="Points" icon={Sparkles}>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Points earned" htmlFor="rewardPoints" hint="Per item bought">
                <input
                  id="rewardPoints"
                  type="number"
                  value={editForm.rewardPoints}
                  onChange={(e) => setFormState('rewardPoints', Number(e.target.value))}
                  className={inputClass}
                />
              </Field>
              <Field label="Multiplier" htmlFor="rewardMultiplier" hint="2.0 = double points">
                <input
                  id="rewardMultiplier"
                  type="number"
                  step="0.1"
                  value={editForm.rewardMultiplier}
                  onChange={(e) => setFormState('rewardMultiplier', Number(e.target.value))}
                  className={inputClass}
                />
              </Field>
            </div>
            <Field label="Max points redeemable" htmlFor="maxRedeemablePoints" hint="On one purchase of this product">
              <input
                id="maxRedeemablePoints"
                type="number"
                value={editForm.maxRedeemablePoints}
                onChange={(e) => setFormState('maxRedeemablePoints', Number(e.target.value))}
                className={inputClass}
              />
            </Field>
          </FormSection>

          <FormSection title="Permissions" icon={ShieldCheck}>
            <ToggleRow
              label="Customers earn points"
              checked={editForm.allowRewardEarning}
              onChange={(v) => setFormState('allowRewardEarning', v)}
            />
            <ToggleRow
              label="Customers can pay with points"
              checked={editForm.allowRewardRedemption}
              onChange={(v) => setFormState('allowRewardRedemption', v)}
            />
          </FormSection>

          <FormSection title="Expiry" icon={Calendar}>
            <Field label="Rule ends on (optional)" htmlFor="rewardExpiryDate" hint="Leave empty to keep it forever">
              <input
                id="rewardExpiryDate"
                type="date"
                value={editForm.rewardExpiryDate}
                onChange={(e) => setFormState('rewardExpiryDate', e.target.value)}
                className={inputClass}
              />
            </Field>
          </FormSection>
        </form>
      </FormSheet>
    </LoyaltyPage>
  );
}
