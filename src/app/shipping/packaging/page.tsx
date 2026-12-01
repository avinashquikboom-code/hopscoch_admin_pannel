'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { DataTable, type ColumnDef } from '@/components/ui/data-table';
import { cn } from '@/lib/utils';
import {
  ShippingPage,
  DataSourceNote,
  Panel,
  Pill,
  LButton,
  FormSheet,
  Field,
  ToggleRow,
  inputClass,
} from '@/components/shipping/shipping-ui';
import { Box, Package, Weight, Ruler, Edit, Trash2, Plus, Star, CheckCircle2 } from '@/components/icons/fa-icons';

interface PackageType {
  id: string;
  name: string;
  size: string;
  weight: string;
  maxWeight: number;
  isDefault: boolean;
}

// Example data — not connected to the server yet.
const initialPackagingTypes: PackageType[] = [
  { id: '1', name: 'Standard poly bag', size: '30×40 cm', weight: '≤0.5 kg', maxWeight: 0.5, isDefault: true },
  { id: '2', name: 'Small box', size: '15×15×10 cm', weight: '≤1 kg', maxWeight: 1, isDefault: false },
  { id: '3', name: 'Medium box', size: '25×25×20 cm', weight: '≤3 kg', maxWeight: 3, isDefault: false },
  { id: '4', name: 'Large box', size: '40×40×30 cm', weight: '≤5 kg', maxWeight: 5, isDefault: false },
  { id: '5', name: 'Fragile pack', size: 'Custom', weight: 'Any', maxWeight: 3, isDefault: false },
];

const packagingRules = [
  { rule: 'Items ≤ 500 g', pack: 'Standard poly bag', courier: 'Auto' },
  { rule: '500 g – 1 kg', pack: 'Small box', courier: 'Auto' },
  { rule: '1 kg – 3 kg', pack: 'Medium box', courier: 'Auto' },
  { rule: '3 kg – 5 kg', pack: 'Large box', courier: 'Auto' },
  { rule: 'Tagged fragile', pack: 'Fragile pack', courier: 'Blue Dart' },
];

const ruleColumns: ColumnDef<(typeof packagingRules)[number]>[] = [
  { accessorKey: 'rule', header: 'When', cell: ({ row }) => <span className="font-medium text-foreground">{row.original.rule}</span> },
  { accessorKey: 'pack', header: 'Use package', cell: ({ row }) => <span className="text-muted-foreground">{row.original.pack}</span> },
  {
    accessorKey: 'courier',
    header: 'Courier',
    cell: ({ row }) => <Pill tone={row.original.courier === 'Auto' ? 'slate' : 'teal'}>{row.original.courier}</Pill>,
  },
];

const emptyForm = { name: '', size: '', weight: '', maxWeight: '', isDefault: false };
const isBag = (name: string) => name.toLowerCase().includes('bag');

export default function PackagingPage() {
  const [types, setTypes] = useState<PackageType[]>(initialPackagingTypes);
  const [open, setOpen] = useState(false);
  const [editingType, setEditingType] = useState<PackageType | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [testWeight, setTestWeight] = useState('1.2');

  const openCreate = () => {
    setEditingType(null);
    setForm(emptyForm);
    setOpen(true);
  };
  const openEdit = (t: PackageType) => {
    setEditingType(t);
    setForm({ name: t.name, size: t.size, weight: t.weight, maxWeight: String(t.maxWeight), isDefault: t.isDefault });
    setOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const maxWeight = Number(form.maxWeight) || 0;
    const item: PackageType = {
      id: editingType ? editingType.id : String(Date.now()),
      name: form.name,
      size: form.size,
      weight: form.weight || `≤${maxWeight} kg`,
      maxWeight,
      isDefault: form.isDefault,
    };
    setTypes((prev) => {
      let next = form.isDefault ? prev.map((t) => ({ ...t, isDefault: false })) : [...prev];
      next = editingType ? next.map((t) => (t.id === editingType.id ? item : t)) : [...next, item];
      return next;
    });
    setOpen(false);
  };

  const handleDelete = (t: PackageType) => {
    if (confirm(`Delete "${t.name}"?`)) setTypes((prev) => prev.filter((x) => x.id !== t.id));
  };

  const heaviest = Math.max(1, ...types.map((t) => t.maxWeight));
  const w = Number(testWeight) || 0;
  const fit = [...types].filter((t) => t.maxWeight >= w).sort((a, b) => a.maxWeight - b.maxWeight)[0];

  return (
    <ShippingPage
      title="Packaging"
      accent="Sizes"
      subtitle="The boxes and bags you ship in, and which one is used for each order."
      actions={
        <LButton onClick={openCreate}>
          <Plus className="h-3.5 w-3.5" /> Add package
        </LButton>
      }
    >
      <DataSourceNote kind="sample" />

      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {types.map((p, i) => {
          const Icon = isBag(p.name) ? Package : Box;
          return (
            <motion.li
              key={p.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className={cn(
                'rounded-2xl border bg-card p-5 shadow-sm transition-colors hover:border-teal-600/40',
                p.isDefault ? 'border-teal-600/40' : 'border-border/70'
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className={cn('rounded-xl p-2.5', p.isDefault ? 'bg-teal-700 text-white' : 'bg-muted text-muted-foreground')}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-semibold text-foreground">{p.name}</p>
                    {p.isDefault && (
                      <Pill tone="teal" className="mt-0.5">
                        <Star className="h-2.5 w-2.5" /> Default
                      </Pill>
                    )}
                  </div>
                </div>
                <div className="flex gap-1">
                  <LButton size="sm" variant="ghost" onClick={() => openEdit(p)} aria-label={`Edit ${p.name}`}>
                    <Edit className="h-3.5 w-3.5" />
                  </LButton>
                  {!p.isDefault && (
                    <LButton
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDelete(p)}
                      aria-label={`Delete ${p.name}`}
                      className="text-rose-500 hover:bg-rose-500/10 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </LButton>
                  )}
                </div>
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="flex items-center gap-1 text-muted-foreground">
                    <Ruler className="h-3 w-3" /> Size
                  </dt>
                  <dd className="mt-0.5 font-medium text-foreground">{p.size}</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1 text-muted-foreground">
                    <Weight className="h-3 w-3" /> Holds
                  </dt>
                  <dd className="mt-0.5 font-medium text-foreground">{p.weight}</dd>
                </div>
              </dl>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted" title={`${p.maxWeight} kg capacity`}>
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${(p.maxWeight / heaviest) * 100}%` }}
                  transition={{ duration: 0.7, delay: 0.2 + i * 0.05 }}
                  className="h-full rounded-full bg-teal-600"
                />
              </div>
            </motion.li>
          );
        })}
      </ul>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Panel title="Which package?" description="Find the smallest package for a parcel weight" icon={Weight} className="lg:col-span-5" delay={0.1}>
          <Field label="Parcel weight (kg)" htmlFor="tw">
            <input id="tw" type="number" min="0" step="0.1" value={testWeight} onChange={(e) => setTestWeight(e.target.value)} className={inputClass} />
          </Field>
          <div
            className={cn(
              'mt-4 flex items-center gap-3 rounded-xl border px-4 py-3',
              fit ? 'border-teal-500/30 bg-teal-500/5' : 'border-rose-500/30 bg-rose-500/5'
            )}
          >
            {fit ? <CheckCircle2 className="h-5 w-5 text-teal-600" /> : <Box className="h-5 w-5 text-rose-500" />}
            <div>
              <p className="text-sm font-semibold text-foreground">{fit ? fit.name : 'Nothing fits'}</p>
              <p className="text-xs text-muted-foreground">
                {fit ? `${fit.size} · holds up to ${fit.maxWeight} kg` : `No package holds ${w} kg — add a larger one.`}
              </p>
            </div>
          </div>
        </Panel>

        <Panel title="Auto-assignment rules" description="Package chosen for each kind of order" icon={Box} flush className="lg:col-span-7" delay={0.15}>
          <DataTable columns={ruleColumns} data={packagingRules} pageSize={false} />
        </Panel>
      </div>

      <FormSheet
        open={open}
        onOpenChange={setOpen}
        title={editingType ? 'Edit package' : 'New package'}
        description="A box or bag you ship in"
        icon={Box}
        formId="package-form"
        submitLabel={editingType ? 'Save changes' : 'Add package'}
      >
        <form id="package-form" onSubmit={handleSubmit} className="space-y-5">
          <Field label="Name" htmlFor="name">
            <input id="name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Medium box" className={inputClass} />
          </Field>
          <Field label="Dimensions" htmlFor="size">
            <input id="size" required value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })} placeholder="e.g. 20×20×15 cm" className={inputClass} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Max weight (kg)" htmlFor="maxWeight">
              <input id="maxWeight" type="number" required min="0" step="0.1" value={form.maxWeight} onChange={(e) => setForm({ ...form, maxWeight: e.target.value })} placeholder="2" className={inputClass} />
            </Field>
            <Field label="Label (optional)" htmlFor="weight" hint="Defaults to ≤N kg">
              <input id="weight" value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })} placeholder="≤2 kg" className={inputClass} />
            </Field>
          </div>
          <ToggleRow
            label="Default package"
            description="Used when no rule matches"
            checked={form.isDefault}
            onChange={(v) => setForm({ ...form, isDefault: v })}
          />
        </form>
      </FormSheet>
    </ShippingPage>
  );
}
