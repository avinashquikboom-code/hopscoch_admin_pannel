'use client';

import { useState, useEffect } from 'react';
import { Switch } from '@/components/ui/switch';
import { DataTable, type ColumnDef } from '@/components/ui/data-table';
import {
  ShippingPage,
  DataSourceNote,
  StatGrid,
  StatTile,
  Panel,
  Pill,
  LButton,
  SearchInput,
  EmptyState,
  FormSheet,
  Field,
  inputClass,
  type Tone,
} from '@/components/shipping/shipping-ui';
import { Plus, Edit, Trash2, DollarSign, Weight, ShoppingCart, Zap, CheckCircle2 } from '@/components/icons/fa-icons';

type ChargeType = 'flat' | 'weight' | 'value' | 'free' | 'express';

interface Charge {
  id: string;
  name: string;
  type: ChargeType;
  amount: number;
  min: number;
  max: number | null;
  active: boolean;
}

const typeConfig: Record<ChargeType, { label: string; tone: Tone; icon: React.ComponentType<{ className?: string }>; unit: 'kg' | '₹' }> = {
  flat: { label: 'Flat rate', tone: 'cyan', icon: DollarSign, unit: '₹' },
  weight: { label: 'By weight', tone: 'teal', icon: Weight, unit: 'kg' },
  value: { label: 'By order value', tone: 'amber', icon: ShoppingCart, unit: '₹' },
  free: { label: 'Free shipping', tone: 'emerald', icon: Zap, unit: '₹' },
  express: { label: 'Express', tone: 'rose', icon: Zap, unit: '₹' },
};

const initialCharges: Charge[] = [
  { id: '1', name: 'Standard Delivery', type: 'flat', amount: 49, min: 0, max: null, active: true },
  { id: '2', name: 'Free Shipping (₹999+)', type: 'free', amount: 0, min: 999, max: null, active: true },
  { id: '3', name: 'Weight Based (up to 2kg)', type: 'weight', amount: 30, min: 0, max: 2, active: true },
  { id: '4', name: 'Express Delivery', type: 'express', amount: 149, min: 0, max: null, active: true },
  { id: '5', name: 'Free on Orders ₹499+', type: 'free', amount: 0, min: 499, max: null, active: false },
];

const STORAGE_KEY = 'fciseller_shipping_charges';
const emptyForm = { name: '', type: 'flat' as ChargeType, amount: '', min: '', max: '' };

const fmtRange = (c: Charge) => {
  const u = typeConfig[c.type].unit;
  const f = (n: number) => (u === '₹' ? `₹${n.toLocaleString('en-IN')}` : `${n} kg`);
  if (c.min > 0 && c.max) return `${f(c.min)} – ${f(c.max)}`;
  if (c.min > 0) return `${f(c.min)} and above`;
  if (c.max) return `Up to ${f(c.max)}`;
  return 'Any';
};

export default function ShippingChargesPage() {
  const [charges, setCharges] = useState<Charge[]>([]);
  const [search, setSearch] = useState('');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingCharge, setEditingCharge] = useState<Charge | null>(null);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('hopscotch_shipping_charges');
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCharges(saved ? JSON.parse(saved) : initialCharges);
      if (!saved) localStorage.setItem(STORAGE_KEY, JSON.stringify(initialCharges));
    } catch {
      setCharges(initialCharges);
    }
  }, []);

  const saveCharges = (next: Charge[]) => {
    setCharges(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* storage unavailable */
    }
  };

  const filtered = charges.filter((c) => c.name.toLowerCase().includes(search.toLowerCase()));

  const openCreate = () => {
    setEditingCharge(null);
    setForm(emptyForm);
    setSheetOpen(true);
  };

  const startEdit = (c: Charge) => {
    setEditingCharge(c);
    setForm({ name: c.name, type: c.type, amount: String(c.amount), min: String(c.min || ''), max: String(c.max || '') });
    setSheetOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const values = {
      name: form.name,
      type: form.type,
      amount: form.type === 'free' ? 0 : Number(form.amount) || 0,
      min: Number(form.min) || 0,
      max: form.max ? Number(form.max) : null,
    };
    if (editingCharge) {
      saveCharges(charges.map((c) => (c.id === editingCharge.id ? { ...c, ...values } : c)));
    } else {
      saveCharges([...charges, { id: String(Date.now()), ...values, active: true }]);
    }
    setEditingCharge(null);
    setForm(emptyForm);
    setSheetOpen(false);
  };

  const handleToggle = (id: string) => saveCharges(charges.map((c) => (c.id === id ? { ...c, active: !c.active } : c)));
  const handleDelete = (c: Charge) => {
    if (confirm(`Delete "${c.name}"?`)) saveCharges(charges.filter((x) => x.id !== c.id));
  };

  const columns: ColumnDef<Charge>[] = [
    {
      accessorKey: 'name',
      header: 'Rule',
      cell: ({ row }) => {
        const cfg = typeConfig[row.original.type];
        return (
          <div className="flex items-center gap-3">
            <span className="rounded-lg bg-muted p-2 text-muted-foreground">
              <cfg.icon className="h-3.5 w-3.5" />
            </span>
            <span className="font-medium text-foreground">{row.original.name}</span>
          </div>
        );
      },
    },
    {
      accessorKey: 'type',
      header: 'Type',
      cell: ({ row }) => <Pill tone={typeConfig[row.original.type].tone}>{typeConfig[row.original.type].label}</Pill>,
    },
    {
      id: 'range',
      header: 'Applies to',
      enableSorting: false,
      cell: ({ row }) => <span className="text-xs text-muted-foreground">{fmtRange(row.original)}</span>,
    },
    {
      accessorKey: 'amount',
      header: 'Charge',
      meta: { align: 'right' },
      cell: ({ row }) =>
        row.original.amount === 0 ? (
          <span className="font-semibold text-emerald-600">Free</span>
        ) : (
          <span className="font-semibold tabular-nums text-foreground">₹{row.original.amount.toLocaleString('en-IN')}</span>
        ),
    },
    {
      accessorKey: 'active',
      header: 'On',
      meta: { align: 'center' },
      cell: ({ row }) => (
        <Switch checked={row.original.active} onCheckedChange={() => handleToggle(row.original.id)} aria-label={`Enable ${row.original.name}`} />
      ),
    },
    {
      id: 'actions',
      header: '',
      meta: { align: 'right' },
      cell: ({ row }) => (
        <div className="flex justify-end gap-1">
          <LButton size="sm" variant="ghost" onClick={() => startEdit(row.original)} aria-label={`Edit ${row.original.name}`}>
            <Edit className="h-3.5 w-3.5" />
          </LButton>
          <LButton
            size="sm"
            variant="ghost"
            onClick={() => handleDelete(row.original)}
            aria-label={`Delete ${row.original.name}`}
            className="text-rose-500 hover:bg-rose-500/10 hover:text-rose-600"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </LButton>
        </div>
      ),
    },
  ];

  const activeRules = charges.filter((c) => c.active);
  const paid = activeRules.filter((c) => c.amount > 0).map((c) => c.amount);
  const freeFrom = activeRules.filter((c) => c.type === 'free' && c.min > 0).map((c) => c.min);

  return (
    <ShippingPage
      title="Shipping"
      accent="Charges"
      subtitle="What customers pay for delivery: flat, by weight or by order value."
      actions={
        <LButton onClick={openCreate}>
          <Plus className="h-3.5 w-3.5" /> Add rule
        </LButton>
      }
    >
      <DataSourceNote kind="browser" />

      <StatGrid>
        <StatTile label="Rules" value={charges.length} sub={`${activeRules.length} active`} icon={DollarSign} tone="slate" />
        <StatTile label="Lowest charge" value={paid.length ? `₹${Math.min(...paid)}` : '—'} sub="Among active paid rules" icon={CheckCircle2} tone="teal" delay={0.05} />
        <StatTile label="Highest charge" value={paid.length ? `₹${Math.max(...paid)}` : '—'} sub="Among active paid rules" icon={Zap} tone="amber" delay={0.1} />
        <StatTile
          label="Free shipping from"
          value={freeFrom.length ? `₹${Math.min(...freeFrom).toLocaleString('en-IN')}` : '—'}
          sub="Lowest active free threshold"
          icon={ShoppingCart}
          tone="emerald"
          delay={0.15}
        />
      </StatGrid>

      <Panel
        title="Charge rules"
        icon={DollarSign}
        flush
        delay={0.1}
        actions={<SearchInput value={search} onChange={setSearch} placeholder="Search rules…" />}
      >
        <DataTable
          columns={columns}
          data={filtered}
          pageSize={false}
          getRowId={(c) => c.id}
          rowClassName={(c) => (c.active ? undefined : 'opacity-60')}
          empty={<EmptyState icon={DollarSign} title={search ? 'No matching rules' : 'No charge rules yet'} />}
        />
      </Panel>

      <FormSheet
        open={sheetOpen}
        onOpenChange={(o) => {
          setSheetOpen(o);
          if (!o) setEditingCharge(null);
        }}
        title={editingCharge ? 'Edit charge rule' : 'New charge rule'}
        description="How much delivery costs, and when"
        icon={DollarSign}
        formId="charge-form"
        submitLabel={editingCharge ? 'Save changes' : 'Add rule'}
      >
        <form id="charge-form" onSubmit={handleSubmit} className="space-y-5">
          <Field label="Rule name" htmlFor="name">
            <input id="name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Standard delivery" className={inputClass} />
          </Field>
          <Field label="Type" htmlFor="type">
            <select id="type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as ChargeType })} className={`${inputClass} cursor-pointer`}>
              {Object.entries(typeConfig).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </Field>
          {form.type !== 'free' && (
            <Field label="Charge (₹)" htmlFor="amount">
              <input id="amount" type="number" min="0" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="e.g. 49" className={inputClass} />
            </Field>
          )}
          <div className="grid grid-cols-2 gap-4">
            <Field label={`Minimum (${typeConfig[form.type].unit})`} htmlFor="min">
              <input id="min" type="number" min="0" value={form.min} onChange={(e) => setForm({ ...form, min: e.target.value })} placeholder="0" className={inputClass} />
            </Field>
            <Field label={`Maximum (${typeConfig[form.type].unit})`} htmlFor="max">
              <input id="max" type="number" min="0" value={form.max} onChange={(e) => setForm({ ...form, max: e.target.value })} placeholder="No limit" className={inputClass} />
            </Field>
          </div>
        </form>
      </FormSheet>
    </ShippingPage>
  );
}
