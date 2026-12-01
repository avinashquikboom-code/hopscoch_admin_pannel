'use client';
/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Admin UI kit — shared building blocks for section screens (Loyalty, Shipping, …).
 * Teal brand; static Tailwind class maps so every class is visible to the compiler.
 */

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { flexRender, type Table as TanTable, type Column } from '@tanstack/react-table';
import { AdminLayout } from '@/components/layout/admin-layout';
import { PageHeader } from '@/components/layout/page-header';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import {
  CheckCircle2,
  AlertCircle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Search,
} from '@/components/icons/fa-icons';

// ── Tones (static class maps so Tailwind can see every class) ────────────────

export type Tone = 'teal' | 'amber' | 'rose' | 'cyan' | 'slate' | 'emerald';

const TONE: Record<Tone, { icon: string; text: string; soft: string; bar: string }> = {
  teal: {
    icon: 'bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/20',
    text: 'text-teal-700 dark:text-teal-300',
    soft: 'bg-teal-500/10 text-teal-700 dark:text-teal-300',
    bar: 'bg-teal-600',
  },
  amber: {
    icon: 'bg-amber-500/10 text-amber-600 dark:text-amber-300 border-amber-500/20',
    text: 'text-amber-600 dark:text-amber-300',
    soft: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
    bar: 'bg-amber-500',
  },
  rose: {
    icon: 'bg-rose-500/10 text-rose-600 dark:text-rose-300 border-rose-500/20',
    text: 'text-rose-600 dark:text-rose-300',
    soft: 'bg-rose-500/10 text-rose-700 dark:text-rose-300',
    bar: 'bg-rose-500',
  },
  cyan: {
    icon: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/20',
    text: 'text-cyan-700 dark:text-cyan-300',
    soft: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300',
    bar: 'bg-cyan-500',
  },
  emerald: {
    icon: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
    text: 'text-emerald-700 dark:text-emerald-300',
    soft: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    bar: 'bg-emerald-500',
  },
  slate: {
    icon: 'bg-muted text-muted-foreground border-border/60',
    text: 'text-foreground',
    soft: 'bg-muted text-muted-foreground',
    bar: 'bg-slate-400',
  },
};

export const toneClasses = (t: Tone) => TONE[t];

// ── Formatting helpers ───────────────────────────────────────────────────────

export const inr = (n: number | string | null | undefined, digits = 2) =>
  `₹${Number(n || 0).toLocaleString('en-IN', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`;

export const pts = (n: number | string | null | undefined) => `${Number(n || 0).toLocaleString()} pts`;

export const shortDate = (d?: string | Date | null) =>
  d
    ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    : '—';

export const dateTime = (d?: string | Date | null) =>
  d
    ? new Date(d).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

export const customerName = (c: any) =>
  c ? `${c.firstName || ''} ${c.lastName || ''}`.trim() || c.name || c.email || `User #${c.id}` : '';

// ── Buttons ──────────────────────────────────────────────────────────────────

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
};

export function LButton({ variant = 'primary', size = 'md', className, ...props }: BtnProps) {
  return (
    <button
      {...props}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center gap-2 rounded-full font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-50',
        size === 'sm' && 'h-8 px-3 text-xs',
        size === 'md' && 'h-10 px-4 text-xs',
        size === 'lg' && 'h-11 px-6 text-sm',
        variant === 'primary' && 'bg-teal-700 text-white shadow-sm hover:bg-teal-800',
        variant === 'secondary' &&
          'border border-border bg-card text-foreground shadow-sm hover:border-teal-600/40 hover:text-teal-700 dark:hover:text-teal-300',
        variant === 'danger' && 'bg-rose-600 text-white shadow-sm hover:bg-rose-700',
        variant === 'ghost' && 'text-muted-foreground hover:bg-muted hover:text-foreground',
        className
      )}
    />
  );
}

// ── Stat tile ────────────────────────────────────────────────────────────────

export function StatTile({
  label,
  value,
  sub,
  icon: Icon,
  tone = 'teal',
  loading,
  delay = 0,
  mono,
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  icon: React.ComponentType<{ className?: string }>;
  tone?: Tone;
  loading?: boolean;
  delay?: number;
  mono?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.3, ease: 'easeOut' }}
      className="rounded-2xl border border-border/70 bg-card p-4 shadow-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <span className={cn('rounded-lg border p-2', TONE[tone].icon)}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      {loading ? (
        <div className="mt-1 h-7 w-24 animate-pulse rounded-md bg-muted" />
      ) : (
        <p
          className={cn(
            'mt-0.5 truncate text-2xl font-bold tracking-tight text-foreground tabular-nums',
            mono && 'font-mono text-xl'
          )}
        >
          {value}
        </p>
      )}
      {sub && <p className="mt-1 truncate text-[11px] text-muted-foreground">{sub}</p>}
    </motion.div>
  );
}

export function StatGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{children}</div>;
}

// ── Panel ────────────────────────────────────────────────────────────────────

export function Panel({
  title,
  description,
  icon: Icon,
  actions,
  children,
  flush,
  className,
  delay = 0,
}: {
  title?: string;
  description?: string;
  icon?: React.ComponentType<{ className?: string }>;
  actions?: React.ReactNode;
  children: React.ReactNode;
  flush?: boolean;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.3, ease: 'easeOut' }}
      className={cn('min-w-0 overflow-hidden rounded-2xl border border-border/70 bg-card shadow-sm', className)}
    >
      {(title || actions) && (
        <header className="flex flex-col gap-3 border-b border-border/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            {Icon && (
              <span className="rounded-lg border border-teal-500/20 bg-teal-500/10 p-2 text-teal-700 dark:text-teal-300">
                <Icon className="h-4 w-4" />
              </span>
            )}
            <div className="min-w-0">
              {title && <h2 className="text-[15px] font-semibold text-foreground">{title}</h2>}
              {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
            </div>
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cn(!flush && 'p-5')}>{children}</div>
    </motion.section>
  );
}

// ── Notice banner ────────────────────────────────────────────────────────────

export type Message = { type: 'success' | 'error'; text: string } | null;

export function Notice({ message, className }: { message: Message; className?: string }) {
  if (!message) return null;
  const ok = message.type === 'success';
  return (
    <motion.div
      role={ok ? 'status' : 'alert'}
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        'flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm',
        ok
          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
          : 'border-rose-500/30 bg-rose-500/10 text-rose-800 dark:text-rose-300',
        className
      )}
    >
      {ok ? (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
      ) : (
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      )}
      <span>{message.text}</span>
    </motion.div>
  );
}

// ── Pills, avatar, empty state ───────────────────────────────────────────────

export function Pill({ tone = 'slate', children, className }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold',
        TONE[tone].soft,
        className
      )}
    >
      {children}
    </span>
  );
}

export function Initial({ name, tone = 'teal' }: { name?: string; tone?: Tone }) {
  return (
    <span
      className={cn(
        'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold',
        TONE[tone].soft
      )}
    >
      {(name?.trim()?.[0] || 'U').toUpperCase()}
    </span>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  hint,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  hint?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      <span className="rounded-2xl bg-muted p-3 text-muted-foreground">
        <Icon className="h-5 w-5" />
      </span>
      <p className="text-sm font-medium text-foreground">{title}</p>
      {hint && <p className="max-w-xs text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

// ── Search input ─────────────────────────────────────────────────────────────

export function SearchInput({
  value,
  onChange,
  placeholder,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={cn('relative w-full sm:w-64', className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-9 w-full rounded-full border border-border/70 bg-background pl-8 pr-3 text-xs text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
      />
    </div>
  );
}

// ── Form fields ──────────────────────────────────────────────────────────────

export const inputClass =
  'h-10 w-full rounded-xl border border-border/80 bg-background px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15';

export function Field({
  label,
  hint,
  htmlFor,
  children,
  className,
}: {
  label: string;
  hint?: string;
  htmlFor?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <Label htmlFor={htmlFor} className="text-xs font-semibold text-foreground">
        {label}
      </Label>
      {children}
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-border/60 bg-background px-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">{label}</p>
        {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

export function FormSection({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon?: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="space-y-4">
      <legend className="mb-3 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {Icon && <Icon className="h-3.5 w-3.5" />}
        {title}
      </legend>
      {children}
    </fieldset>
  );
}

// ── Side sheet (create / edit forms) ─────────────────────────────────────────

export function FormSheet({
  open,
  onOpenChange,
  title,
  description,
  icon: Icon,
  formId,
  submitLabel,
  saving,
  message,
  children,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  description?: React.ReactNode;
  icon: React.ComponentType<{ className?: string }>;
  formId: string;
  submitLabel: string;
  saving?: boolean;
  message?: Message;
  children: React.ReactNode;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col gap-0 overflow-y-auto border-l border-border/60 bg-card p-0 sm:max-w-md">
        <SheetHeader className="space-y-0 border-b border-border/60 p-5 pr-12 text-left">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-teal-700 p-2.5 text-white">
              <Icon className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <SheetTitle className="text-base font-semibold text-foreground">{title}</SheetTitle>
              {description && (
                <SheetDescription className="mt-0.5 truncate text-xs text-muted-foreground">
                  {description}
                </SheetDescription>
              )}
            </div>
          </div>
        </SheetHeader>
        <div className="flex-1 space-y-6 p-5">
          <Notice message={message ?? null} />
          {children}
        </div>
        <div className="sticky bottom-0 flex justify-end gap-2 border-t border-border/60 bg-card/95 p-4 backdrop-blur">
          <LButton type="button" variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </LButton>
          <LButton form={formId} type="submit" disabled={saving}>
            {saving ? 'Saving…' : submitLabel}
          </LButton>
        </div>
      </SheetContent>
    </Sheet>
  );
}

// ── TanStack table renderer ──────────────────────────────────────────────────

export function SortHeader({ column, label, align }: { column: Column<any, unknown>; label: string; align?: 'right' }) {
  const dir = column.getIsSorted();
  return (
    <button
      type="button"
      onClick={() => column.toggleSorting(dir === 'asc')}
      className={cn(
        'inline-flex cursor-pointer items-center gap-1 font-semibold hover:text-foreground',
        align === 'right' && 'ml-auto',
        dir && 'text-foreground'
      )}
    >
      {label}
      <ArrowUpDown className="h-3 w-3 opacity-60" />
    </button>
  );
}

/** Renders a TanStack table instance you created with useReactTable. */
export function TableView({
  table,
  loading,
  empty,
  noun = 'records',
  pageSizes = [10, 20, 50],
}: {
  table: TanTable<any>;
  loading?: boolean;
  empty: React.ReactNode;
  noun?: string;
  pageSizes?: number[];
}) {
  const rows = table.getRowModel().rows;
  const colCount = table.getAllLeafColumns().length;
  const total = table.getFilteredRowModel().rows.length;
  const { pageIndex, pageSize } = table.getState().pagination;
  const from = total === 0 ? 0 : pageIndex * pageSize + 1;
  const to = Math.min((pageIndex + 1) * pageSize, total);

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="border-b border-border/60 bg-muted/40">
                {hg.headers.map((h) => (
                  <th
                    key={h.id}
                    className="whitespace-nowrap px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground first:pl-5 last:pr-5"
                  >
                    {h.isPlaceholder ? null : flexRender(h.column.columnDef.header, h.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-border/50">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  <td colSpan={colCount} className="px-5 py-3">
                    <div className="h-6 animate-pulse rounded-md bg-muted" />
                  </td>
                </tr>
              ))
            ) : rows.length ? (
              rows.map((row) => (
                <tr key={row.id} className="transition-colors hover:bg-muted/40">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="whitespace-nowrap px-4 py-3 align-middle first:pl-5 last:pr-5">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={colCount}>{empty}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {!loading && total > 0 && (
        <div className="flex flex-col items-center justify-between gap-3 border-t border-border/60 px-5 py-3 text-xs sm:flex-row">
          <span className="text-muted-foreground tabular-nums">
            {from}–{to} of {total} {noun}
          </span>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1.5 text-muted-foreground">
              Rows
              <select
                value={pageSize}
                onChange={(e) => table.setPageSize(Number(e.target.value))}
                className="h-8 cursor-pointer rounded-lg border border-border/70 bg-background px-2 text-xs text-foreground outline-none focus:border-teal-600"
              >
                {pageSizes.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Previous page"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border/70 hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[3.5rem] text-center font-medium tabular-nums text-foreground">
                {pageIndex + 1} / {table.getPageCount() || 1}
              </span>
              <button
                type="button"
                aria-label="Next page"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border/70 hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ── Section navigation + page shell ──────────────────────────────────────────

export type NavItem = { href: string; label: string; icon: React.ComponentType<{ className?: string }> };

/** Pill-style sub navigation shown under a section's page header. */
export function SectionNav({
  items,
  label,
  extraActive,
}: {
  items: NavItem[];
  label: string;
  /** Map of other paths that should highlight an item, e.g. { '/loyalty/rules': ['/loyalty/settings'] } */
  extraActive?: Record<string, string[]>;
}) {
  const pathname = usePathname() || '';
  const root = items[0]?.href;
  const isActive = (href: string) =>
    href === root
      ? pathname === root
      : pathname === href ||
        pathname.startsWith(href + '/') ||
        (extraActive?.[href] || []).some((p) => pathname.startsWith(p));

  return (
    <nav aria-label={label} className="-mx-1 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <ul className="flex w-max gap-1 px-1">
        {items.map((item) => {
          const active = isActive(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-xs font-semibold transition-colors',
                  active
                    ? 'border-teal-700 bg-teal-700 text-white shadow-sm'
                    : 'border-border/70 bg-card text-muted-foreground hover:border-teal-600/40 hover:text-teal-700 dark:hover:text-teal-300'
                )}
              >
                <item.icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function SectionPage({
  nav,
  title,
  accent,
  badge,
  subtitle,
  actions,
  children,
}: {
  nav: React.ReactNode;
  title: string;
  accent?: string;
  badge?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <AdminLayout>
      <div className="mx-auto max-w-[1440px] space-y-5 pb-12">
        <PageHeader titlePart1={title} titlePart2={accent} badgeText={badge} subtitle={subtitle} actions={actions} />
        {nav}
        {children}
      </div>
    </AdminLayout>
  );
}
