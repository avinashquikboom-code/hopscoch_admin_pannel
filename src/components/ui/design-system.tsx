'use client';

import React from 'react';
import { Loader2 } from '@/components/icons/fa-icons';
import { cn } from '@/lib/utils';

export { PageHeader, PageTitle } from '@/components/layout/page-header';
export type { PageHeaderProps, PageTitleProps } from '@/components/layout/page-header';
export { Breadcrumbs, Breadcrumb } from '@/components/layout/breadcrumb';
export type { BreadcrumbItem } from '@/components/layout/breadcrumb';

// ── StandardCard ─────────────────────────────────────────────────────────────

export interface StandardCardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: 'none' | 'sm' | 'md' | 'lg';
  hoverable?: boolean;
}

const CARD_PADDING: Record<NonNullable<StandardCardProps['padding']>, string> = {
  none: 'p-0',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
};

export function StandardCard({
  padding = 'md',
  hoverable = false,
  className,
  children,
  ...props
}: StandardCardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-slate-200/80 bg-white shadow-xs font-sans',
        hoverable && 'transition-all hover:border-slate-300/80 hover:shadow-sm',
        CARD_PADDING[padding],
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

// ── StatCard ─────────────────────────────────────────────────────────────────

export type StatTone = 'teal' | 'emerald' | 'amber' | 'sky' | 'rose' | 'slate';

const STAT_ICON_TONES: Record<StatTone, string> = {
  teal: 'bg-[#0F766E]/10 text-[#0F766E]',
  emerald: 'bg-emerald-50 text-emerald-600',
  amber: 'bg-amber-50 text-amber-600',
  sky: 'bg-sky-50 text-sky-600',
  rose: 'bg-rose-50 text-rose-600',
  slate: 'bg-slate-100 text-slate-600',
};

export interface StatCardProps {
  label: string;
  value: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  tone?: StatTone;
  featured?: boolean;
  loading?: boolean;
  className?: string;
}

export function StatCard({
  label,
  value,
  subtitle,
  icon,
  tone = 'teal',
  featured = false,
  loading = false,
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all hover:shadow-sm font-sans',
        className
      )}
    >
      {featured && <div className="absolute inset-x-0 top-0 h-1 bg-[#0F766E]" />}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              'text-xs font-semibold uppercase tracking-wider',
              featured ? 'text-[#0F766E]' : 'text-slate-500'
            )}
          >
            {label}
          </p>
          <div className="mt-2 truncate text-2xl font-bold text-slate-900">
            {loading ? '—' : value}
          </div>
          {subtitle && <p className="mt-1 truncate text-xs text-slate-500">{subtitle}</p>}
        </div>
        {icon && (
          <div
            className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
              STAT_ICON_TONES[tone]
            )}
          >
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}

// ── SectionHeader ────────────────────────────────────────────────────────────

export interface SectionHeaderProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export function SectionHeader({
  title,
  description,
  icon,
  actions,
  className,
}: SectionHeaderProps) {
  return (
    <div
      className={cn(
        'flex flex-col justify-between gap-3 sm:flex-row sm:items-center font-sans',
        className
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        {icon && (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F766E]/10 text-[#0F766E]">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold text-slate-900 sm:text-lg">{title}</h2>
          {description && <p className="text-xs text-slate-500">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

// ── StatusBadge ──────────────────────────────────────────────────────────────

export type StatusBadgeVariant =
  | 'teal'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'neutral';

const STATUS_BADGE_STYLES: Record<StatusBadgeVariant, string> = {
  teal: 'border-[#0F766E]/20 bg-[#0F766E]/10 text-[#0F766E]',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  warning: 'border-amber-200 bg-amber-50 text-amber-700',
  danger: 'border-rose-200 bg-rose-50 text-rose-700',
  info: 'border-sky-200 bg-sky-50 text-sky-700',
  neutral: 'border-slate-200 bg-slate-100 text-slate-700',
};

const STATUS_DOT_COLORS: Record<StatusBadgeVariant, string> = {
  teal: 'bg-[#14B8A6]',
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  danger: 'bg-rose-500',
  info: 'bg-sky-500',
  neutral: 'bg-slate-400',
};

export interface StatusBadgeProps {
  label: React.ReactNode;
  variant?: StatusBadgeVariant;
  icon?: React.ReactNode;
  dot?: boolean;
  className?: string;
}

export function StatusBadge({
  label,
  variant = 'neutral',
  icon,
  dot = false,
  className,
}: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap font-sans',
        STATUS_BADGE_STYLES[variant],
        className
      )}
    >
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full', STATUS_DOT_COLORS[variant])} />}
      {icon}
      <span>{label}</span>
    </span>
  );
}

// ── ActionButton ─────────────────────────────────────────────────────────────

export type ActionButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ActionButtonSize = 'sm' | 'md' | 'lg';

const ACTION_BUTTON_VARIANTS: Record<ActionButtonVariant, string> = {
  primary:
    'bg-[#0F766E] text-white border border-transparent hover:bg-[#0D655E] focus-visible:ring-[#14B8A6]/40 shadow-xs',
  secondary:
    'bg-[#0F766E]/10 text-[#0F766E] border border-[#0F766E]/20 hover:bg-[#0F766E]/15 focus-visible:ring-[#14B8A6]/30',
  outline:
    'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 hover:text-slate-900 shadow-xs focus-visible:ring-slate-200',
  ghost:
    'bg-transparent text-slate-600 border border-transparent hover:bg-slate-100 hover:text-slate-900',
  danger:
    'bg-rose-600 text-white border border-transparent hover:bg-rose-700 shadow-xs focus-visible:ring-rose-300',
};

const ACTION_BUTTON_SIZES: Record<ActionButtonSize, string> = {
  sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
  md: 'h-10 px-4 text-sm rounded-xl gap-2',
  lg: 'h-11 px-5 text-sm rounded-xl gap-2',
};

export interface ActionButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ActionButtonVariant;
  size?: ActionButtonSize;
  loading?: boolean;
  icon?: React.ReactNode;
}

export function ActionButton({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  children,
  className,
  disabled,
  type = 'button',
  ...props
}: ActionButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50 font-sans',
        ACTION_BUTTON_VARIANTS[variant],
        ACTION_BUTTON_SIZES[size],
        className
      )}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      {children}
    </button>
  );
}
