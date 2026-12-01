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
  Notice,
  Pill,
  LButton,
  inputClass,
  inr,
  shortDate,
  type Message,
} from '@/components/loyalty/loyalty-ui';
import { Gift, Plus, CreditCard, Copy, Check, Wallet, CheckCircle2 } from '@/components/icons/fa-icons';

const authHeader = () => ({
  Authorization: `Bearer ${
    localStorage.getItem('auth_token') || localStorage.getItem('token') || localStorage.getItem('admin_token') || ''
  }`,
});

function CopyCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(code);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          /* clipboard blocked — ignore */
        }
      }}
      aria-label={`Copy ${code}`}
      className="group inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-muted px-2 py-1 font-mono text-xs font-semibold text-foreground transition-colors hover:bg-teal-500/10"
    >
      {code}
      {copied ? (
        <Check className="h-3 w-3 text-teal-600" />
      ) : (
        <Copy className="h-3 w-3 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
      )}
    </button>
  );
}

export default function GiftCardsAdminPage() {
  const [giftCards, setGiftCards] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');
  const [form, setForm] = useState({ code: '', amount: 1000, expiryDays: 365 });

  const fetchGiftCards = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/loyalty/admin/gift-cards`, { headers: authHeader() });
      const json = await res.json();
      if (json.success) setGiftCards(json.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGiftCards();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(`${API_BASE}/loyalty/admin/gift-cards`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeader() },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (json.success) {
        setMessage({ type: 'success', text: `Gift card ${json.data.code} created.` });
        fetchGiftCards();
        setSheetOpen(false);
        setForm({ code: '', amount: 1000, expiryDays: 365 });
      } else {
        setMessage({ type: 'error', text: json.message || 'Failed to generate gift card' });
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
        accessorKey: 'code',
        header: ({ column }) => <SortHeader column={column} label="Code" />,
        cell: ({ row }) => <CopyCode code={row.original.code} />,
      },
      {
        accessorKey: 'amount',
        header: ({ column }) => <SortHeader column={column} label="Value" />,
        cell: ({ row }) => <span className="font-medium tabular-nums text-foreground">{inr(row.original.amount, 0)}</span>,
      },
      {
        accessorKey: 'balance',
        header: ({ column }) => <SortHeader column={column} label="Remaining" />,
        cell: ({ row }) => {
          const amt = Number(row.original.amount || 0);
          const bal = Number(row.original.balance || 0);
          const pct = amt > 0 ? Math.round((bal / amt) * 100) : 0;
          return (
            <div className="w-28">
              <p className="text-xs tabular-nums text-foreground">{inr(bal, 0)}</p>
              <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-teal-600" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: 'expiresAt',
        header: ({ column }) => <SortHeader column={column} label="Expires" />,
        cell: ({ row }) => {
          const exp = row.original.expiresAt;
          const expired = exp && new Date(exp).getTime() < Date.now();
          return (
            <span className={expired ? 'text-xs text-rose-600' : 'text-xs text-muted-foreground'}>
              {exp ? shortDate(exp) : 'Never'}
            </span>
          );
        },
      },
      {
        id: 'redeemedBy',
        header: 'Redeemed by',
        cell: ({ row }) =>
          row.original.redeemedBy ? (
            <span className="text-xs text-foreground">
              {row.original.redeemedBy.firstName || row.original.redeemedBy.email}{' '}
              <span className="text-muted-foreground">#{row.original.redeemedById}</span>
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">—</span>
          ),
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const exp = row.original.expiresAt;
          if (row.original.isRedeemed) return <Pill>Redeemed</Pill>;
          if (exp && new Date(exp).getTime() < Date.now()) return <Pill tone="rose">Expired</Pill>;
          return <Pill tone="teal">Active</Pill>;
        },
      },
    ],
    []
  );

  const table = useReactTable({
    data: giftCards,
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

  const active = giftCards.filter((g) => !g.isRedeemed && !(g.expiresAt && new Date(g.expiresAt).getTime() < Date.now()));
  const issuedValue = giftCards.reduce((s, g) => s + Number(g.amount || 0), 0);
  const activeValue = active.reduce((s, g) => s + Number(g.balance || 0), 0);
  const redeemedCount = giftCards.filter((g) => g.isRedeemed).length;

  return (
    <LoyaltyPage
      title="Gift"
      accent="Cards"
      subtitle="Create voucher codes customers can redeem into their wallet."
      actions={
        <LButton
          onClick={() => {
            setMessage(null);
            setSheetOpen(true);
          }}
        >
          <Plus className="h-3.5 w-3.5" /> New gift card
        </LButton>
      }
    >
      {!sheetOpen && <Notice message={message} />}

      <StatGrid>
        <StatTile label="Cards issued" value={giftCards.length.toLocaleString()} sub={`${inr(issuedValue, 0)} total value`} icon={Gift} tone="slate" loading={loading} />
        <StatTile label="Active" value={active.length.toLocaleString()} sub="Not redeemed or expired" icon={CreditCard} tone="teal" loading={loading} delay={0.05} />
        <StatTile label="Unredeemed value" value={inr(activeValue, 0)} sub="Still owed on active cards" icon={Wallet} tone="amber" loading={loading} delay={0.1} />
        <StatTile label="Redeemed" value={redeemedCount.toLocaleString()} sub="Added to wallets" icon={CheckCircle2} tone="cyan" loading={loading} delay={0.15} />
      </StatGrid>

      <Panel
        title="All gift cards"
        description="Click a code to copy it"
        icon={CreditCard}
        flush
        delay={0.1}
        actions={<SearchInput value={globalFilter} onChange={setGlobalFilter} placeholder="Search codes…" />}
      >
        <DataTable
          table={table}
          loading={loading}
          noun="gift cards"
          empty={<EmptyState icon={Gift} title={globalFilter ? 'No matching gift cards' : 'No gift cards yet'} />}
        />
      </Panel>

      <FormSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        title="New gift card"
        description="Customers redeem it into their wallet"
        icon={Gift}
        formId="gift-card-form"
        submitLabel="Create gift card"
        saving={saving}
        message={message}
      >
        {/* Card preview */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-teal-700 via-teal-600 to-cyan-600 p-5 text-white shadow-lg">
          <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10" />
          <div className="absolute -bottom-10 -left-6 h-28 w-28 rounded-full bg-white/10" />
          <div className="relative flex items-start justify-between">
            <Gift className="h-5 w-5 opacity-90" />
            <span className="text-[10px] font-semibold uppercase tracking-widest opacity-80">Gift card</span>
          </div>
          <p className="relative mt-6 text-3xl font-bold tabular-nums">{inr(form.amount, 0)}</p>
          <div className="relative mt-3 flex items-end justify-between text-xs">
            <span className="font-mono tracking-wider opacity-90">{form.code || 'AUTO-GENERATED'}</span>
            <span className="opacity-80">Valid {form.expiryDays} days</span>
          </div>
        </div>

        <form id="gift-card-form" onSubmit={handleCreate} className="space-y-6">
          <FormSection title="Card" icon={Gift}>
            <Field label="Value (₹)" htmlFor="amount" hint="Added to the wallet when redeemed">
              <input
                id="amount"
                type="number"
                min="1"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                className={inputClass}
              />
            </Field>
            <div className="flex flex-wrap gap-1.5">
              {[500, 1000, 2000, 5000].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setForm({ ...form, amount: v })}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    form.amount === v
                      ? 'border-teal-700 bg-teal-700 text-white'
                      : 'border-border/70 text-muted-foreground hover:border-teal-600/40 hover:text-foreground'
                  }`}
                >
                  {inr(v, 0)}
                </button>
              ))}
            </div>
            <Field label="Custom code (optional)" htmlFor="code" hint="Leave empty to generate a secure code">
              <input
                id="code"
                placeholder="e.g. GIFT-2026-FCI"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                className={`${inputClass} font-mono uppercase`}
              />
            </Field>
            <Field label="Valid for (days)" htmlFor="expiryDays" hint="365 = one year">
              <input
                id="expiryDays"
                type="number"
                min="1"
                value={form.expiryDays}
                onChange={(e) => setForm({ ...form, expiryDays: Number(e.target.value) })}
                className={inputClass}
              />
            </Field>
          </FormSection>
        </form>
      </FormSheet>
    </LoyaltyPage>
  );
}
