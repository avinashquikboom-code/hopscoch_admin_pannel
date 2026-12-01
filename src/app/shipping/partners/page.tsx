'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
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
} from '@/components/shipping/shipping-ui';
import { Plus, Truck, CheckCircle2, XCircle, MapPin, Clock } from '@/components/icons/fa-icons';

// Example data — not connected to the server yet.
const initialPartners = [
  { id: '1', name: 'Delhivery', logo: '📦', priority: 1, days: '2-4', zones: 27400, active: true },
  { id: '2', name: 'Blue Dart', logo: '🔵', priority: 2, days: '1-3', zones: 18500, active: true },
  { id: '3', name: 'DTDC', logo: '🟠', priority: 3, days: '3-5', zones: 21000, active: true },
  { id: '4', name: 'XpressBees', logo: '🐝', priority: 4, days: '2-4', zones: 15000, active: false },
  { id: '5', name: 'Shadowfax', logo: '⚡', priority: 5, days: '1-2', zones: 12000, active: true },
  { id: '6', name: 'India Post', logo: '🏛️', priority: 6, days: '5-10', zones: 155000, active: false },
  { id: '7', name: 'DHL', logo: '🔴', priority: 7, days: '2-5', zones: 8000, active: true },
  { id: '8', name: 'FedEx', logo: '🟣', priority: 8, days: '1-3', zones: 6500, active: false },
];

export default function ShippingPartnersPage() {
  const [partners, setPartners] = useState(initialPartners);
  const [search, setSearch] = useState('');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [form, setForm] = useState({ name: '', days: '', priority: '' });

  const filtered = partners
    .filter((p) => p.name.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => a.priority - b.priority);

  const toggleStatus = (id: string) => setPartners((ps) => ps.map((p) => (p.id === id ? { ...p, active: !p.active } : p)));

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setPartners((ps) => [
      ...ps,
      {
        id: String(Date.now()),
        name: form.name,
        logo: '🚚',
        priority: Number(form.priority) || ps.length + 1,
        days: form.days || '3-5',
        zones: 0,
        active: true,
      },
    ]);
    setForm({ name: '', days: '', priority: '' });
    setSheetOpen(false);
  };

  const active = partners.filter((p) => p.active);
  const coverage = Math.max(0, ...active.map((p) => p.zones));

  return (
    <ShippingPage
      title="Courier"
      accent="Partners"
      subtitle="Couriers you ship with, in the order they're tried."
      actions={
        <LButton onClick={() => setSheetOpen(true)}>
          <Plus className="h-3.5 w-3.5" /> Add partner
        </LButton>
      }
    >
      <DataSourceNote kind="sample" />

      <StatGrid>
        <StatTile label="Partners" value={partners.length} sub="Configured couriers" icon={Truck} tone="slate" />
        <StatTile label="Active" value={active.length} sub="Available for new shipments" icon={CheckCircle2} tone="teal" delay={0.05} />
        <StatTile label="Inactive" value={partners.length - active.length} sub="Turned off" icon={XCircle} tone="rose" delay={0.1} />
        <StatTile label="Widest coverage" value={coverage.toLocaleString()} sub="Pincodes by best active partner" icon={MapPin} tone="cyan" delay={0.15} />
      </StatGrid>

      <Panel
        title="All partners"
        description="Priority 1 is tried first when a courier is auto-assigned"
        icon={Truck}
        flush
        delay={0.1}
        actions={<SearchInput value={search} onChange={setSearch} placeholder="Search partners…" />}
      >
        {filtered.length === 0 ? (
          <EmptyState icon={Truck} title="No matching partners" />
        ) : (
          <ul className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 xl:grid-cols-4">
            {filtered.map((p, i) => (
              <motion.li
                key={p.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className={cn(
                  'rounded-2xl border border-border/70 p-4 transition-colors',
                  p.active ? 'bg-card hover:border-teal-600/40' : 'bg-muted/30'
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted text-xl" aria-hidden>
                      {p.logo}
                    </span>
                    <div>
                      <p className={cn('text-sm font-semibold', p.active ? 'text-foreground' : 'text-muted-foreground')}>{p.name}</p>
                      <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                        <Clock className="h-3 w-3" /> {p.days} days
                      </p>
                    </div>
                  </div>
                  <Switch checked={p.active} onCheckedChange={() => toggleStatus(p.id)} aria-label={`Enable ${p.name}`} />
                </div>
                <div className="mt-4 flex items-center justify-between text-xs">
                  <Pill tone={p.priority <= 3 ? 'teal' : 'slate'}>Priority {p.priority}</Pill>
                  <span className="tabular-nums text-muted-foreground">{p.zones.toLocaleString()} pincodes</span>
                </div>
              </motion.li>
            ))}
          </ul>
        )}
      </Panel>

      <FormSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        title="Add partner"
        description="Add a courier to the list"
        icon={Truck}
        formId="partner-form"
        submitLabel="Add partner"
      >
        <form id="partner-form" onSubmit={handleAdd} className="space-y-5">
          <Field label="Partner name" htmlFor="name">
            <input id="name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Delhivery" className={inputClass} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Delivery days" htmlFor="days" hint="e.g. 2-4">
              <input id="days" value={form.days} onChange={(e) => setForm({ ...form, days: e.target.value })} placeholder="3-5" className={inputClass} />
            </Field>
            <Field label="Priority" htmlFor="priority" hint="1 = tried first">
              <input id="priority" type="number" min="1" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} placeholder={String(partners.length + 1)} className={inputClass} />
            </Field>
          </div>
        </form>
      </FormSheet>
    </ShippingPage>
  );
}
