'use client';
/* eslint-disable @typescript-eslint/no-explicit-any */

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
import { API_BASE } from '@/lib/api';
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
  shortDate,
  type Message,
  type Tone,
} from '@/components/loyalty/loyalty-ui';
import { Flame, Plus, Sparkles, Calendar, Clock, CheckCircle2, XCircle } from '@/components/icons/fa-icons';

const authHeader = () => ({
  Authorization: `Bearer ${
    localStorage.getItem('auth_token') || localStorage.getItem('token') || localStorage.getItem('admin_token') || ''
  }`,
});

type Status = 'live' | 'scheduled' | 'ended' | 'paused';

function campaignStatus(c: any): Status {
  const now = Date.now();
  const start = c.startsAt ? new Date(c.startsAt).getTime() : 0;
  const end = c.endsAt ? new Date(c.endsAt).getTime() : Infinity;
  if (end < now) return 'ended';
  if (!c.isActive) return 'paused';
  if (start > now) return 'scheduled';
  return 'live';
}

const STATUS: Record<Status, { label: string; tone: Tone }> = {
  live: { label: 'Live', tone: 'teal' },
  scheduled: { label: 'Scheduled', tone: 'cyan' },
  paused: { label: 'Paused', tone: 'amber' },
  ended: { label: 'Ended', tone: 'slate' },
};

const emptyForm = () => ({
  title: '',
  description: '',
  code: '',
  bonusPoints: 100,
  multiplier: 1.5,
  minOrderAmount: 500,
  startsAt: new Date().toISOString().split('T')[0],
  endsAt: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
  isActive: true,
});

export default function CampaignsAdminPage() {
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [filter, setFilter] = useState('');
  const [form, setForm] = useState(emptyForm);

  const set = (key: string, val: any) => setForm((f) => ({ ...f, [key]: val }));

  const fetchCampaigns = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/loyalty/campaigns`, { headers: authHeader() });
      const json = await res.json();
      if (json.success) setCampaigns(json.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCampaigns();
  }, []);

  const openCreate = () => {
    setForm(emptyForm());
    setMessage(null);
    setSheetOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.endsAt < form.startsAt) {
      setMessage({ type: 'error', text: 'End date must be on or after the start date.' });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(`${API_BASE}/loyalty/admin/campaigns`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeader() },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (json.success) {
        setMessage({ type: 'success', text: 'Campaign created.' });
        fetchCampaigns();
        setTimeout(() => setSheetOpen(false), 800);
      } else {
        setMessage({ type: 'error', text: json.message || 'Failed to save campaign' });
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
        accessorKey: 'title',
        header: ({ column }) => <SortHeader column={column} label="Campaign" />,
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="max-w-[240px] truncate font-medium text-foreground">{row.original.title}</p>
            <p className="max-w-[240px] truncate text-[11px] text-muted-foreground">
              {row.original.description || 'No description'}
            </p>
          </div>
        ),
      },
      {
        accessorKey: 'code',
        header: 'Code',
        cell: ({ row }) =>
          row.original.code ? (
            <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-xs font-semibold text-foreground">
              {row.original.code}
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">Automatic</span>
          ),
      },
      {
        accessorKey: 'bonusPoints',
        header: ({ column }) => <SortHeader column={column} label="Bonus" />,
        cell: ({ row }) => <Pill tone="amber">+{Number(row.original.bonusPoints || 0).toLocaleString()} pts</Pill>,
      },
      {
        accessorKey: 'multiplier',
        header: ({ column }) => <SortHeader column={column} label="Multiplier" />,
        cell: ({ row }) => (
          <span className="font-medium tabular-nums text-foreground">{Number(row.original.multiplier || 1).toFixed(1)}×</span>
        ),
      },
      {
        accessorKey: 'minOrderAmount',
        header: 'Min. order',
        cell: ({ row }) => <span className="tabular-nums text-muted-foreground">{inr(row.original.minOrderAmount, 0)}</span>,
      },
      {
        id: 'window',
        accessorFn: (c) => (c.startsAt ? new Date(c.startsAt).getTime() : 0),
        header: ({ column }) => <SortHeader column={column} label="Runs" />,
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {shortDate(row.original.startsAt)} → {shortDate(row.original.endsAt)}
          </span>
        ),
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const s = STATUS[campaignStatus(row.original)];
          return <Pill tone={s.tone}>{s.label}</Pill>;
        },
      },
    ],
    []
  );

  const table = useReactTable({
    data: campaigns,
    columns,
    state: { sorting, globalFilter: filter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 10 } },
  });

  const counts = campaigns.reduce(
    (acc, c) => {
      acc[campaignStatus(c)]++;
      return acc;
    },
    { live: 0, scheduled: 0, paused: 0, ended: 0 } as Record<Status, number>
  );

  return (
    <LoyaltyPage
      title="Reward"
      accent="Campaigns"
      subtitle="Time-limited bonus points and multipliers for sales events."
      actions={
        <LButton onClick={openCreate}>
          <Plus className="h-3.5 w-3.5" /> New campaign
        </LButton>
      }
    >
      <StatGrid>
        <StatTile label="Live now" value={counts.live} sub="Currently boosting points" icon={Flame} tone="teal" loading={loading} />
        <StatTile label="Scheduled" value={counts.scheduled} sub="Start in the future" icon={Clock} tone="cyan" loading={loading} delay={0.05} />
        <StatTile label="Paused" value={counts.paused} sub="Turned off before ending" icon={XCircle} tone="amber" loading={loading} delay={0.1} />
        <StatTile label="Ended" value={counts.ended} sub="Past end date" icon={CheckCircle2} tone="slate" loading={loading} delay={0.15} />
      </StatGrid>

      <Panel
        title="All campaigns"
        icon={Sparkles}
        flush
        delay={0.1}
        actions={<SearchInput value={filter} onChange={setFilter} placeholder="Search campaigns…" />}
      >
        <DataTable
          table={table}
          loading={loading}
          noun="campaigns"
          empty={
            <div className="flex flex-col items-center">
              <EmptyState icon={Flame} title="No campaigns yet" hint="Create one to boost points during a sale or festival." />
              {!filter && (
                <LButton size="sm" onClick={openCreate} className="-mt-6 mb-8">
                  <Plus className="h-3 w-3" /> New campaign
                </LButton>
              )}
            </div>
          }
        />
      </Panel>

      <FormSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        title="New campaign"
        description="Boost points for a limited time"
        icon={Flame}
        formId="campaign-form"
        submitLabel="Create campaign"
        saving={saving}
        message={message}
      >
        <form id="campaign-form" onSubmit={handleSave} className="space-y-6">
          <FormSection title="Details" icon={Flame}>
            <Field label="Name" htmlFor="title">
              <input
                id="title"
                required
                placeholder="e.g. Festival double points"
                value={form.title}
                onChange={(e) => set('title', e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Description (optional)" htmlFor="description">
              <textarea
                id="description"
                rows={2}
                placeholder="What customers should know"
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                className={`${inputClass} h-auto py-2`}
              />
            </Field>
            <Field label="Promo code (optional)" htmlFor="code" hint="Leave empty to apply automatically">
              <input
                id="code"
                placeholder="e.g. FESTIVAL2026"
                value={form.code}
                onChange={(e) => set('code', e.target.value.toUpperCase())}
                className={`${inputClass} font-mono uppercase`}
              />
            </Field>
          </FormSection>

          <FormSection title="Reward" icon={Sparkles}>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Bonus points" htmlFor="bonusPoints" hint="Fixed extra points">
                <input
                  id="bonusPoints"
                  type="number"
                  value={form.bonusPoints}
                  onChange={(e) => set('bonusPoints', Number(e.target.value))}
                  className={inputClass}
                />
              </Field>
              <Field label="Multiplier" htmlFor="multiplier" hint="2.0 = double points">
                <input
                  id="multiplier"
                  type="number"
                  step="0.1"
                  value={form.multiplier}
                  onChange={(e) => set('multiplier', Number(e.target.value))}
                  className={inputClass}
                />
              </Field>
            </div>
            <Field label="Minimum order (₹)" htmlFor="minOrderAmount" hint="Cart total needed to qualify">
              <input
                id="minOrderAmount"
                type="number"
                value={form.minOrderAmount}
                onChange={(e) => set('minOrderAmount', Number(e.target.value))}
                className={inputClass}
              />
            </Field>
          </FormSection>

          <FormSection title="Schedule" icon={Calendar}>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Starts" htmlFor="startsAt">
                <input id="startsAt" type="date" value={form.startsAt} onChange={(e) => set('startsAt', e.target.value)} className={inputClass} />
              </Field>
              <Field label="Ends" htmlFor="endsAt">
                <input
                  id="endsAt"
                  type="date"
                  min={form.startsAt}
                  value={form.endsAt}
                  onChange={(e) => set('endsAt', e.target.value)}
                  className={inputClass}
                />
              </Field>
            </div>
            <ToggleRow
              label="Active"
              description="Turn off to save it without running it"
              checked={form.isActive}
              onChange={(v) => set('isActive', v)}
            />
          </FormSection>
        </form>
      </FormSheet>
    </LoyaltyPage>
  );
}
