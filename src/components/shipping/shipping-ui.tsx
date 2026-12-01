'use client';

/**
 * Shipping-specific pieces. Generic building blocks come from the admin kit.
 */

import { SectionNav, SectionPage, type NavItem } from '@/components/ui/admin-kit';
import {
  LayoutDashboard,
  Truck,
  DollarSign,
  Globe,
  Ship,
  MapPin,
  Zap,
  Banknote,
  Box,
  Radio,
  BarChart2,
  SlidersHorizontal,
  Info,
} from '@/components/icons/fa-icons';

export * from '@/components/ui/admin-kit';

const NAV: NavItem[] = [
  { href: '/shipping', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/shipping/tracking', label: 'Tracking', icon: Radio },
  { href: '/shipping/partners', label: 'Partners', icon: Truck },
  { href: '/shipping/delivery-methods', label: 'Delivery methods', icon: Ship },
  { href: '/shipping/charges', label: 'Charges', icon: DollarSign },
  { href: '/shipping/free-shipping', label: 'Free shipping', icon: Zap },
  { href: '/shipping/zones', label: 'Zones', icon: Globe },
  { href: '/shipping/pincode', label: 'Pincodes', icon: MapPin },
  { href: '/shipping/cod', label: 'COD', icon: Banknote },
  { href: '/shipping/packaging', label: 'Packaging', icon: Box },
  { href: '/shipping/reports', label: 'Reports', icon: BarChart2 },
  { href: '/shipping/settings', label: 'Settings', icon: SlidersHorizontal },
];

export function ShippingNav() {
  return <SectionNav items={NAV} label="Shipping sections" />;
}

export function ShippingPage(props: {
  title: string;
  accent?: string;
  badge?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return <SectionPage nav={<ShippingNav />} {...props} badge={props.badge || 'Shipping'} />;
}

/**
 * Honest label for screens that are not connected to the backend yet.
 * - sample:  hard-coded example data; changes are lost on reload
 * - browser: saved in this browser's localStorage only (not shared, not used at checkout)
 */
export function DataSourceNote({ kind }: { kind: 'sample' | 'browser' }) {
  const text =
    kind === 'sample'
      ? 'Showing example data. This screen isn’t connected to the server yet, so changes here are not saved and don’t affect checkout.'
      : 'Changes are saved in this browser only. They aren’t sent to the server, so other admins and checkout won’t see them.';
  return (
    <div
      role="note"
      className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-200"
    >
      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      <span>{text}</span>
    </div>
  );
}
