'use client';
/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Shared "credit / debit a customer" form used by Points, Wallet and Cashback.
 * Each page passes its own `submit` which calls its own API endpoint.
 */

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { API_BASE } from '@/lib/api';
import { cn } from '@/lib/utils';
import {
  Panel,
  Notice,
  Field,
  LButton,
  CustomerSelect,
  SelectedCustomer,
  EmptyState,
  Initial,
  inputClass,
  customerName,
  inr,
  type Message,
} from './loyalty-ui';
import { Plus, Minus, Clock, User } from '@/components/icons/fa-icons';

export type Direction = 'credit' | 'debit';

type Activity = { id: number; name: string; value: number; dir: Direction; note: string; time: string };

/** Loads the customer list the same way every loyalty page did before. */
export function useCustomers() {
  const [customers, setCustomers] = useState<any[]>([]);
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/api/users`, {
          headers: {
            Authorization: `Bearer ${
              localStorage.getItem('auth_token') || localStorage.getItem('token') || localStorage.getItem('admin_token') || ''
            }`,
          },
        });
        const json = await res.json();
        const raw = json.data ?? json.users ?? (Array.isArray(json) ? json : []);
        if (Array.isArray(raw)) setCustomers(raw);
      } catch (err) {
        console.error('Failed to fetch customers:', err);
      }
    })();
  }, []);
  return customers;
}

/** Hide raw ORM/Prisma errors from admins. */
export function cleanError(raw: string, fallback: string) {
  return raw.includes('Invocation') || raw.includes('Prisma') || raw.includes('create()') ? fallback : raw;
}

export function AdjustForm({
  unit,
  allowDebit = true,
  title,
  description,
  icon,
  amountLabel,
  amountHint,
  notePlaceholder,
  noteHint,
  creditLabel,
  debitLabel,
  submit,
  aside,
}: {
  unit: 'points' | 'money';
  allowDebit?: boolean;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  amountLabel: string;
  amountHint?: string;
  notePlaceholder: string;
  noteHint?: string;
  creditLabel: string;
  debitLabel?: string;
  /** Returns a success text, or throws/returns { error } */
  submit: (args: { userId: string; value: number; note: string; dir: Direction; customer: any }) => Promise<
    { ok: true; text: string } | { ok: false; text: string }
  >;
  aside?: React.ReactNode;
}) {
  const customers = useCustomers();
  const [userId, setUserId] = useState('');
  const [value, setValue] = useState('');
  const [note, setNote] = useState('');
  const [dir, setDir] = useState<Direction>('credit');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const [activity, setActivity] = useState<Activity[]>([]);

  const customer = customers.find((c) => String(c.id) === String(userId));
  const amount = Number(value);
  const valid = Boolean(userId) && amount > 0;
  const fmt = (n: number) => (unit === 'money' ? inr(n) : `${n.toLocaleString()} pts`);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) {
      setMessage({ type: 'error', text: `Select a customer and enter a ${unit === 'money' ? 'valid amount' : 'number of points'}.` });
      return;
    }
    setLoading(true);
    setMessage(null);
    const res = await submit({ userId, value: amount, note, dir, customer });
    setLoading(false);
    setMessage({ type: res.ok ? 'success' : 'error', text: res.text });
    if (res.ok) {
      setActivity((prev) =>
        [
          {
            id: Date.now(),
            name: customer ? customerName(customer) : `User #${userId}`,
            value: amount,
            dir,
            note,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
          ...prev,
        ].slice(0, 8)
      );
      setUserId('');
      setValue('');
      setNote('');
    }
  };

  const debit = dir === 'debit';

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <Panel title={title} description={description} icon={icon} className="lg:col-span-7">
        <form onSubmit={onSubmit} className="space-y-5">
          <Notice message={message} />

          {allowDebit && (
            <div role="radiogroup" aria-label="Adjustment type" className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
              {(['credit', 'debit'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  role="radio"
                  aria-checked={dir === d}
                  onClick={() => setDir(d)}
                  className={cn(
                    'flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-all',
                    dir === d
                      ? d === 'credit'
                        ? 'bg-card text-teal-700 shadow-sm dark:text-teal-300'
                        : 'bg-card text-rose-600 shadow-sm dark:text-rose-300'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {d === 'credit' ? <Plus className="h-3.5 w-3.5" /> : <Minus className="h-3.5 w-3.5" />}
                  {d === 'credit' ? 'Add' : 'Deduct'}
                </button>
              ))}
            </div>
          )}

          <Field label="Customer" htmlFor="customer">
            <CustomerSelect customers={customers} value={userId} onChange={setUserId} />
          </Field>
          <AnimatePresence>
            {customer && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                <SelectedCustomer customer={customer} tone={debit ? 'rose' : 'teal'} />
              </motion.div>
            )}
          </AnimatePresence>

          <Field label={amountLabel} htmlFor="amount" hint={amountHint}>
            <div className="relative">
              {unit === 'money' && (
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">
                  ₹
                </span>
              )}
              <input
                id="amount"
                type="number"
                min="0"
                step={unit === 'money' ? '0.01' : '1'}
                inputMode="decimal"
                placeholder={unit === 'money' ? '0.00' : '0'}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className={cn(inputClass, 'h-12 text-lg font-semibold tabular-nums', unit === 'money' && 'pl-7')}
              />
              {unit === 'points' && (
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                  pts
                </span>
              )}
            </div>
          </Field>

          <Field label="Reason" htmlFor="note" hint={noteHint}>
            <input
              id="note"
              placeholder={notePlaceholder}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className={inputClass}
            />
          </Field>

          <AnimatePresence>
            {valid && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className={cn(
                  'flex items-center justify-between gap-3 rounded-xl border px-4 py-3',
                  debit ? 'border-rose-500/25 bg-rose-500/5' : 'border-teal-500/25 bg-teal-500/5'
                )}
              >
                <div className="min-w-0">
                  <p className="text-[11px] text-muted-foreground">{debit ? 'Deduct from' : 'Add to'}</p>
                  <p className="truncate text-sm font-semibold text-foreground">
                    {customer ? customerName(customer) : `User #${userId}`}
                  </p>
                </div>
                <p
                  className={cn(
                    'text-xl font-bold tabular-nums',
                    debit ? 'text-rose-600 dark:text-rose-300' : 'text-teal-700 dark:text-teal-300'
                  )}
                >
                  {debit ? '−' : '+'}
                  {fmt(amount)}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          <LButton type="submit" size="lg" variant={debit ? 'danger' : 'primary'} disabled={loading || !valid} className="w-full">
            {debit ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {loading ? 'Processing…' : debit ? debitLabel : creditLabel}
          </LButton>
        </form>
      </Panel>

      <div className="space-y-5 lg:col-span-5">
        <Panel title="This session" description="Adjustments you made since opening this page" icon={Clock} flush delay={0.05}>
          {activity.length === 0 ? (
            <EmptyState icon={User} title="Nothing yet" hint="Adjustments you make will appear here." />
          ) : (
            <ul className="divide-y divide-border/50">
              <AnimatePresence initial={false}>
                {activity.map((a) => (
                  <motion.li
                    key={a.id}
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center gap-3 px-5 py-3"
                  >
                    <Initial name={a.name} tone={a.dir === 'debit' ? 'rose' : 'teal'} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{a.name}</p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {a.time}
                        {a.note ? ` · ${a.note}` : ''}
                      </p>
                    </div>
                    <span
                      className={cn(
                        'text-sm font-semibold tabular-nums',
                        a.dir === 'debit' ? 'text-rose-600 dark:text-rose-300' : 'text-teal-700 dark:text-teal-300'
                      )}
                    >
                      {a.dir === 'debit' ? '−' : '+'}
                      {fmt(a.value)}
                    </span>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </Panel>
        {aside}
      </div>
    </div>
  );
}
