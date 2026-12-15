'use client';

import { Fragment } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight, Home } from '@/components/icons/fa-icons';
import { cn } from '@/lib/utils';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbsProps {
  items?: BreadcrumbItem[];
  className?: string;
}

const SEGMENT_LABELS: Record<string, string> = {
  'sub-categories': 'Sub-Categories',
  'colors-sizes': 'Colors & Sizes',
  'visual-search': 'Visual Search',
  ai: 'AI',
  'delivery-methods': 'Delivery Methods',
  'free-shipping': 'Free Shipping',
  'product-rewards': 'Product Rewards',
  'category-rewards': 'Category Rewards',
  'gift-cards': 'Gift Cards',
  cod: 'Cash on Delivery',
};

function formatSegment(segment: string): string {
  const lower = segment.toLowerCase();
  if (SEGMENT_LABELS[lower]) return SEGMENT_LABELS[lower];
  return segment
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function Breadcrumbs({ items, className }: BreadcrumbsProps) {
  const pathname = usePathname();
  const segments = pathname.split('/').filter(Boolean);

  const computedItems: BreadcrumbItem[] =
    items && items.length > 0
      ? items
      : segments.map((segment, index) => ({
          label: formatSegment(segment),
          href: index < segments.length - 1 ? '/' + segments.slice(0, index + 1).join('/') : undefined,
        }));

  if (computedItems.length === 0) return null;

  return (
    <nav
      aria-label="Breadcrumb"
      className={cn(
        'flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500 font-sans',
        className
      )}
    >
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#0F766E]"
        aria-label="Dashboard Home"
      >
        <Home className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Dashboard</span>
      </Link>

      {computedItems.map((crumb, index) => {
        const isLast = index === computedItems.length - 1 || !crumb.href;
        return (
          <Fragment key={`${crumb.label}-${index}`}>
            <ChevronRight className="h-3 w-3 shrink-0 text-slate-300" />
            {isLast ? (
              <span className="truncate font-semibold text-slate-800">{crumb.label}</span>
            ) : (
              <Link
                href={crumb.href!}
                className="truncate rounded-md px-1.5 py-0.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#0F766E]"
              >
                {crumb.label}
              </Link>
            )}
          </Fragment>
        );
      })}
    </nav>
  );
}

export const Breadcrumb = Breadcrumbs;
