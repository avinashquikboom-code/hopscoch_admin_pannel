'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import {
  ShippingPage,
  DataSourceNote,
  Pill,
  LButton,
  EmptyState,
  FormSheet,
  Field,
  inputClass,
  type Tone,
} from '@/components/shipping/shipping-ui';
import { Plus, Edit, Trash2, Zap, Gift, Tag, Star } from '@/components/icons/fa-icons';

type RuleType = 'min_order' | 'max_order' | 'coupon' | 'festival' | 'member';

const ruleConfig: Record<RuleType, { label: string; icon: React.ComponentType<{ className?: string }>; tone: Tone }> = {
  min_order: { label: 'Minimum order value', icon: Zap, tone: 'teal' },
  max_order: { label: 'Maximum order value', icon: Zap, tone: 'cyan' },
  coupon: { label: 'Coupon code', icon: Tag, tone: 'amber' },
  festival: { label: 'Festival offer', icon: Gift, tone: 'rose' },
  member: { label: 'Members', icon: Star, tone: 'emerald' },
};

type Rule = { id: string; name: string; type: RuleType; value: number; coupon: string; active: boolean };

// Example data — not connected to the server yet.
const initialRules: Rule[] = [
  { id: '1', name: 'Free shipping on ₹999+', type: 'min_order', value: 999, coupon: '', active: true },
  { id: '2', name: 'Free for premium members', type: 'member', value: 0, coupon: '', active: true },
  { id: '3', name: 'Festival special — Diwali', type: 'festival', value: 499, coupon: '', active: false },
  { id: '4', name: 'Coupon: FREESHIP', type: 'coupon', value: 0, coupon: 'FREESHIP', active: true },
];

const emptyForm = { name: '', type: 'min_order' as RuleType, value: '', coupon: '' };
const usesValue = (t: RuleType) => t === 'min_order' || t === 'max_order' || t === 'festival';

const describe = (r: Rule) => {
  switch (r.type) {
    case 'min_order':
    case 'festival':
      return `Orders of ₹${r.value.toLocaleString('en-IN')} or more ship free`;
    case 'max_order':
      return `Orders up to ₹${r.value.toLocaleString('en-IN')} ship free`;
    case 'coupon':
      return `Customers who use code ${r.coupon || '—'} ship free`;
    case 'member':
      return 'Members always ship free';
  }
};

export default function FreeShippingPage() {
  const [rules, setRules] = useState<Rule[]>(initialRules);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Rule | null>(null);
  const [form, setForm] = useState(emptyForm);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setOpen(true);
  };
  const openEdit = (r: Rule) => {
    setEditing(r);
    setForm({ name: r.name, type: r.type, value: r.value ? String(r.value) : '', coupon: r.coupon });
    setOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const values = { name: form.name, type: form.type, value: Number(form.value) || 0, coupon: form.coupon.toUpperCase() };
    if (editing) setRules((rs) => rs.map((r) => (r.id === editing.id ? { ...r, ...values } : r)));
    else setRules((rs) => [...rs, { id: String(Date.now()), ...values, active: true }]);
    setOpen(false);
  };

  const toggle = (id: string) => setRules((rs) => rs.map((r) => (r.id === id ? { ...r, active: !r.active } : r)));
  const remove = (r: Rule) => confirm(`Delete "${r.name}"?`) && setRules((rs) => rs.filter((x) => x.id !== r.id));

  const activeCount = rules.filter((r) => r.active).length;

  return (
    <ShippingPage
      title="Free"
      accent="Shipping"
      subtitle={`When delivery is free · ${activeCount} of ${rules.length} rules on`}
      actions={
        <LButton onClick={openCreate}>
          <Plus className="h-3.5 w-3.5" /> Add rule
        </LButton>
      }
    >
      <DataSourceNote kind="sample" />

      {rules.length === 0 ? (
        <EmptyState icon={Zap} title="No free shipping rules" hint="Add one to offer free delivery on qualifying orders." />
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {rules.map((r, i) => {
            const cfg = ruleConfig[r.type];
            return (
              <motion.li
                key={r.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className={cn(
                  'rounded-2xl border border-border/70 p-5 shadow-sm transition-colors',
                  r.active ? 'bg-card hover:border-teal-600/40' : 'bg-muted/30'
                )}
              >
                <div className="flex items-start gap-3">
                  <span className={cn('rounded-xl p-2.5', r.active ? 'bg-teal-700 text-white' : 'bg-muted text-muted-foreground')}>
                    <cfg.icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={cn('font-semibold', r.active ? 'text-foreground' : 'text-muted-foreground')}>{r.name}</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">{describe(r)}</p>
                  </div>
                  <Switch checked={r.active} onCheckedChange={() => toggle(r.id)} aria-label={`Enable ${r.name}`} />
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3">
                  <Pill tone={cfg.tone}>{cfg.label}</Pill>
                  <div className="flex gap-1">
                    <LButton size="sm" variant="ghost" onClick={() => openEdit(r)} aria-label={`Edit ${r.name}`}>
                      <Edit className="h-3.5 w-3.5" />
                    </LButton>
                    <LButton
                      size="sm"
                      variant="ghost"
                      onClick={() => remove(r)}
                      aria-label={`Delete ${r.name}`}
                      className="text-rose-500 hover:bg-rose-500/10 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </LButton>
                  </div>
                </div>
              </motion.li>
            );
          })}
        </ul>
      )}

      <FormSheet
        open={open}
        onOpenChange={setOpen}
        title={editing ? 'Edit free shipping rule' : 'New free shipping rule'}
        description="Decide when delivery is free"
        icon={Zap}
        formId="free-ship-form"
        submitLabel={editing ? 'Save changes' : 'Add rule'}
      >
        <form id="free-ship-form" onSubmit={handleSubmit} className="space-y-5">
          <Field label="Rule name" htmlFor="name">
            <input id="name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Free on ₹999+" className={inputClass} />
          </Field>
          <Field label="Applies when" htmlFor="type">
            <select id="type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as RuleType })} className={`${inputClass} cursor-pointer`}>
              {Object.entries(ruleConfig).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </Field>
          {usesValue(form.type) && (
            <Field label={form.type === 'max_order' ? 'Maximum order value (₹)' : 'Minimum order value (₹)'} htmlFor="value">
              <input id="value" type="number" min="0" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} placeholder="e.g. 999" className={inputClass} />
            </Field>
          )}
          {form.type === 'coupon' && (
            <Field label="Coupon code" htmlFor="coupon">
              <input id="coupon" required value={form.coupon} onChange={(e) => setForm({ ...form, coupon: e.target.value.toUpperCase() })} placeholder="e.g. FREESHIP" className={`${inputClass} font-mono uppercase`} />
            </Field>
          )}
        </form>
      </FormSheet>
    </ShippingPage>
  );
}
