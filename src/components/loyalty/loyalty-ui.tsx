'use client';
/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Loyalty-specific pieces. Generic building blocks live in `@/components/ui/admin-kit`
 * and are re-exported here so loyalty screens keep a single import.
 */

import {
  SectionPage,
  Initial,
  inputClass,
  customerName,
  type Tone,
} from '@/components/ui/admin-kit';
import { cn } from '@/lib/utils';

export * from '@/components/ui/admin-kit';
export { TableView as DataTable } from '@/components/ui/admin-kit';

export function LoyaltyNav() {
  return null;
}

export function LoyaltyPage(props: {
  title: string;
  accent?: string;
  badge?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return <SectionPage nav={null} {...props} badge={props.badge || 'Loyalty & Rewards'} />;
}

// ── Customer picker (shared by points / wallet / cashback) ───────────────────

export function CustomerSelect({
  customers,
  value,
  onChange,
  id = 'customer',
}: {
  customers: any[];
  value: string;
  onChange: (v: string) => void;
  id?: string;
}) {
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={cn(inputClass, 'cursor-pointer')}>
      <option value="">{customers.length ? 'Select a customer…' : 'Loading customers…'}</option>
      {customers.map((c: any) => (
        <option key={c.id} value={c.id}>
          {customerName(c)} · #{c.id}
          {c.email ? ` · ${c.email}` : ''}
        </option>
      ))}
    </select>
  );
}

export function SelectedCustomer({ customer, tone = 'teal' }: { customer?: any; tone?: Tone }) {
  if (!customer) return null;
  const name = customerName(customer);
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-muted/40 px-3 py-2.5">
      <Initial name={name} tone={tone} />
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-foreground">{name}</p>
        <p className="truncate text-[11px] text-muted-foreground">
          {customer.email || 'No email'} · ID #{customer.id}
        </p>
      </div>
    </div>
  );
}
