'use client';
/* eslint-disable @typescript-eslint/no-explicit-any, react-hooks/exhaustive-deps */

import { useState, useEffect, useMemo } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  ColumnDef,
  SortingState,
} from '@tanstack/react-table';
import { Switch } from '@/components/ui/switch';
import { API_BASE, authHeaders } from '@/lib/api';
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
  Notice,
  Pill,
  LButton,
  inputClass,
  type Message,
} from '@/components/loyalty/loyalty-ui';
import { FolderTree, Edit, Plus, RotateCcw, ShieldAlert, ShieldCheck, Sparkles, Coins } from '@/components/icons/fa-icons';

export default function CategoryRewardsPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<any | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [createMode, setCreateMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const [pageMessage, setPageMessage] = useState<Message>(null);
  const [forbiddenError, setForbiddenError] = useState(false);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');

  const [editForm, setEditForm] = useState({
    categoryId: 0,
    overrideGlobalReward: true,
    rewardPointsEarned: 10,
    maxRedeemablePoints: 500,
    rewardMultiplier: 1.0,
    allowRewardRedemption: true,
    allowRewardEarning: true,
  });
  const setFormState = (key: string, val: any) => setEditForm((prev) => ({ ...prev, [key]: val }));

  const fetchCategories = async () => {
    setLoading(true);
    setForbiddenError(false);
    try {
      const res = await fetch(`${API_BASE}/loyalty/admin/category-rewards`, { headers: authHeaders() });
      if (res.status === 403) {
        setForbiddenError(true);
        setCategories([]);
        return;
      }
      const json = await res.json();
      if (json.success) setCategories(json.data || []);
    } catch (err) {
      console.error('Error fetching category rewards:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const openCreate = () => {
    setCreateMode(true);
    const firstCat = categories[0];
    setSelectedCategory(firstCat || null);
    setEditForm({
      categoryId: firstCat?.id || 0,
      overrideGlobalReward: true,
      rewardPointsEarned: 25,
      maxRedeemablePoints: 500,
      rewardMultiplier: 1.2,
      allowRewardRedemption: true,
      allowRewardEarning: true,
    });
    setMessage(null);
    setSheetOpen(true);
  };

  const openEdit = (cat: any) => {
    setCreateMode(false);
    setSelectedCategory(cat);
    setEditForm({
      categoryId: cat.id,
      overrideGlobalReward: Boolean(cat.overrideGlobalReward),
      rewardPointsEarned: cat.rewardPointsEarned || 0,
      maxRedeemablePoints: cat.maxRedeemablePoints || 0,
      rewardMultiplier: Number(cat.rewardMultiplier || 1.0),
      allowRewardRedemption: cat.allowRewardRedemption !== false,
      allowRewardEarning: cat.allowRewardEarning !== false,
    });
    setMessage(null);
    setSheetOpen(true);
  };

  const handleToggleStatus = async (cat: any) => {
    const nextState = !cat.overrideGlobalReward;
    setCategories((prev) => prev.map((c) => (c.id === cat.id ? { ...c, overrideGlobalReward: nextState } : c)));
    try {
      const res = await fetch(`${API_BASE}/loyalty/admin/category-rewards/${cat.id}/status`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({ overrideGlobalReward: nextState }),
      });
      const json = await res.json();
      if (!json.success) {
        setPageMessage({ type: 'error', text: json.message || `Couldn't update "${cat.name}".` });
        fetchCategories();
      }
    } catch {
      setPageMessage({ type: 'error', text: `Couldn't update "${cat.name}".` });
      fetchCategories();
    }
  };

  const handleDelete = async (cat: any) => {
    if (!confirm(`Reset the reward rule for "${cat.name}" to the global default?`)) return;
    try {
      const res = await fetch(`${API_BASE}/loyalty/admin/category-rewards/${cat.id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      const json = await res.json();
      if (json.success) {
        setPageMessage({ type: 'success', text: `"${cat.name}" now uses the global rule.` });
        fetchCategories();
      } else {
        setPageMessage({ type: 'error', text: json.message || 'Failed to reset category reward rule' });
      }
    } catch (err: any) {
      setPageMessage({ type: 'error', text: err.message || 'Server error while resetting category reward rule' });
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const url = createMode
        ? `${API_BASE}/loyalty/admin/category-rewards`
        : `${API_BASE}/loyalty/admin/category-rewards/${selectedCategory.id}`;
      const res = await fetch(url, {
        method: createMode ? 'POST' : 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(editForm),
      });
      const json = await res.json();
      if (json.success) {
        setMessage({ type: 'success', text: createMode ? 'Category rule created.' : 'Category rule saved.' });
        fetchCategories();
        setTimeout(() => setSheetOpen(false), 1200);
      } else {
        setMessage({ type: 'error', text: json.message || 'Failed to save category rule' });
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
        header: ({ column }) => <SortHeader column={column} label="Category" />,
        cell: ({ row }) => (
          <div className="flex items-center gap-2.5">
            <span className="rounded-lg bg-muted p-1.5 text-muted-foreground">
              <FolderTree className="h-3.5 w-3.5" />
            </span>
            <span className="font-medium text-foreground">{row.original.name}</span>
          </div>
        ),
      },
      {
        accessorKey: 'overrideGlobalReward',
        header: 'Custom rule',
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <Switch
              checked={Boolean(row.original.overrideGlobalReward)}
              onCheckedChange={() => handleToggleStatus(row.original)}
              aria-label={`Custom rule for ${row.original.name}`}
            />
            {row.original.overrideGlobalReward ? <Pill tone="teal">On</Pill> : <Pill>Default</Pill>}
          </div>
        ),
      },
      {
        accessorKey: 'rewardPointsEarned',
        header: ({ column }) => <SortHeader column={column} label="Earns" />,
        cell: ({ row }) => <Pill tone="amber">{Number(row.original.rewardPointsEarned || 0).toLocaleString()} pts</Pill>,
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
        header: ({ column }) => <SortHeader column={column} label="Multiplier" />,
        cell: ({ row }) => (
          <span className="font-medium tabular-nums text-foreground">{Number(row.original.rewardMultiplier || 1).toFixed(1)}×</span>
        ),
      },
      {
        id: 'actions',
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-1.5">
            <LButton size="sm" variant="secondary" onClick={() => openEdit(row.original)}>
              <Edit className="h-3 w-3" /> Edit
            </LButton>
            {row.original.overrideGlobalReward && (
              <button
                type="button"
                onClick={() => handleDelete(row.original)}
                title="Reset to global default"
                aria-label={`Reset ${row.original.name} to global default`}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-rose-500 transition-colors hover:bg-rose-500/10"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ),
      },
    ],
    [categories]
  );

  const table = useReactTable({
    data: categories,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 10 } },
  });

  const customCount = categories.filter((c) => c.overrideGlobalReward).length;
  const custom = categories.filter((c) => c.overrideGlobalReward);
  const avgEarn = custom.length
    ? Math.round(custom.reduce((s, c) => s + Number(c.rewardPointsEarned || 0), 0) / custom.length)
    : 0;
  const maxMult = custom.length ? Math.max(...custom.map((c) => Number(c.rewardMultiplier || 1))) : 1;

  return (
    <LoyaltyPage
      title="Category"
      accent="Rewards"
      badge="Priority 2 rules"
      subtitle="Set rewards for a whole category. Used for any product without its own rule."
      actions={
        <LButton onClick={openCreate} disabled={!categories.length}>
          <Plus className="h-3.5 w-3.5" /> Add rule
        </LButton>
      }
    >
      {forbiddenError && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="text-sm font-semibold text-foreground">Admin access required</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Your account doesn’t have the ADMIN role needed to manage category rules. Sign in with an admin account.
            </p>
            <LButton size="sm" variant="secondary" onClick={fetchCategories} className="mt-3">
              Try again
            </LButton>
          </div>
        </div>
      )}

      <Notice message={pageMessage} />

      <StatGrid>
        <StatTile label="Categories" value={categories.length.toLocaleString()} sub="Total" icon={FolderTree} tone="slate" loading={loading} />
        <StatTile label="With custom rule" value={customCount.toLocaleString()} sub={`${categories.length - customCount} use the default`} icon={Sparkles} tone="teal" loading={loading} delay={0.05} />
        <StatTile label="Avg. points (custom)" value={`${avgEarn.toLocaleString()} pts`} sub="Across custom rules" icon={Coins} tone="amber" loading={loading} delay={0.1} />
        <StatTile label="Highest multiplier" value={`${maxMult.toFixed(1)}×`} sub="Among custom rules" icon={ShieldCheck} tone="cyan" loading={loading} delay={0.15} />
      </StatGrid>

      <Panel
        title="Category rules"
        description="Toggle a rule on or off, or edit its values"
        icon={FolderTree}
        flush
        delay={0.1}
        actions={<SearchInput value={globalFilter} onChange={setGlobalFilter} placeholder="Search categories…" />}
      >
        <DataTable
          table={table}
          loading={loading}
          noun="categories"
          pageSizes={[10, 20, 50, 100]}
          empty={
            <EmptyState
              icon={FolderTree}
              title={forbiddenError ? 'No access' : globalFilter ? 'No matching categories' : 'No categories yet'}
            />
          }
        />
      </Panel>

      <FormSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        title={createMode ? 'Add category rule' : 'Edit category rule'}
        description={createMode ? 'Give a category its own reward' : selectedCategory?.name}
        icon={FolderTree}
        formId="category-reward-form"
        submitLabel={createMode ? 'Create rule' : 'Save rule'}
        saving={saving}
        message={message}
      >
        <form id="category-reward-form" onSubmit={handleSave} className="space-y-6">
          {createMode && (
            <Field label="Category" htmlFor="categoryId">
              <select
                id="categoryId"
                value={editForm.categoryId}
                onChange={(e) => {
                  const id = Number(e.target.value);
                  setEditForm((prev) => ({ ...prev, categoryId: id }));
                  const found = categories.find((c) => c.id === id);
                  if (found) setSelectedCategory(found);
                }}
                className={`${inputClass} cursor-pointer`}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.overrideGlobalReward ? ' (has custom rule)' : ''}
                  </option>
                ))}
              </select>
            </Field>
          )}

          <ToggleRow
            label="Use a custom rule for this category"
            description="When off, the global rule applies"
            checked={editForm.overrideGlobalReward}
            onChange={(v) => setFormState('overrideGlobalReward', v)}
          />

          <FormSection title="Points" icon={Sparkles}>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Points earned" htmlFor="rewardPointsEarned" hint="Per item">
                <input
                  id="rewardPointsEarned"
                  type="number"
                  value={editForm.rewardPointsEarned}
                  onChange={(e) => setFormState('rewardPointsEarned', Number(e.target.value))}
                  className={inputClass}
                />
              </Field>
              <Field label="Multiplier" htmlFor="rewardMultiplier" hint="1.5 = 50% more">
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
            <Field label="Max points redeemable" htmlFor="maxRedeemablePoints" hint="Per item in this category">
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
        </form>
      </FormSheet>
    </LoyaltyPage>
  );
}
