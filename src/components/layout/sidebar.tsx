'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import {
  Activity,
  ArrowUpDown,
  Award,
  Banknote,
  BarChart2,
  BarChart3,
  Bell,
  Box,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Coins,
  CreditCard,
  DollarSign,
  FileText,
  Film,
  Flame,
  FolderTree,
  Gift,
  Globe,
  Grid3X3,
  Image as ImageIcon,
  Languages,
  Layers,
  LayoutDashboard,
  LogOut,
  MapPin,
  Package,
  Palette,
  Percent,
  Radio,
  Receipt,
  RefreshCcw,
  RotateCcw,
  Settings,
  Share2,
  ShieldCheck,
  Ship,
  ShoppingBag,
  ShoppingCart,
  Sliders,
  SlidersHorizontal,
  Sparkles,
  Star,
  Tag,
  Ticket,
  Trash2,
  Truck,
  Users,
  Wallet,
  Zap,
  Camera,
} from '@/components/icons/fa-icons';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { useBreakpoint } from '@/hooks/use-breakpoint';

interface SubItem {
  name: string;
  href: string;
  icon?: React.ComponentType<{ className?: string }>;
}

interface MenuGroup {
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  items: SubItem[];
}

/** Active when the path equals the href (ignoring trailing slash) or is nested under it. */
function isItemActive(pathname: string | null | undefined, href: string): boolean {
  if (!pathname) return false;
  const p = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return p === href || p.startsWith(href + '/');
}

const MENU_GROUPS: MenuGroup[] = [
  {
    name: 'Catalog',
    icon: Package,
    items: [
      { name: 'Products', href: '/products', icon: Package },
      { name: 'Varient', href: '/colors-sizes', icon: Palette },
      { name: 'Categories', href: '/categories', icon: FolderTree },
      { name: 'Sub Categories', href: '/sub-categories', icon: Layers },
      { name: 'Brands', href: '/brands', icon: Award },
      { name: 'Collections', href: '/collections', icon: Grid3X3 },
      { name: 'Inventory', href: '/inventory', icon: Box },
      { name: 'Warehouses', href: '/inventory/warehouses', icon: Building2 },
    ],
  },
  {
    name: 'Sales',
    icon: ShoppingBag,
    items: [
      { name: 'Orders', href: '/orders', icon: ShoppingCart },
      { name: 'Returns', href: '/returns', icon: RotateCcw },
      { name: 'Customers', href: '/customers', icon: Users },
      { name: 'Reviews', href: '/reviews', icon: Star },
      { name: 'Coupons', href: '/coupons', icon: Ticket },
    ],
  },
  {
    name: 'Marketing',
    icon: ImageIcon,
    items: [
      { name: 'Play, Posts & Stories', href: '/content', icon: Film },
      { name: 'Banners', href: '/banners', icon: ImageIcon },
      { name: 'Notifications', href: '/notifications', icon: Bell },
    ],
  },
  {
    name: 'Analytics',
    icon: BarChart3,
    items: [
      { name: 'Dashboard Analytics', href: '/dashboard', icon: Activity },
      { name: 'Reports', href: '/reports', icon: BarChart2 },
    ],
  },
  {
    name: 'Shipping',
    icon: Truck,
    items: [
      { name: 'Dashboard', href: '/shipping', icon: LayoutDashboard },
      { name: 'Partners', href: '/shipping/partners', icon: Truck },
      { name: 'Charges', href: '/shipping/charges', icon: DollarSign },
      { name: 'Zones', href: '/shipping/zones', icon: Globe },
      { name: 'Delivery Methods', href: '/shipping/delivery-methods', icon: Ship },
      { name: 'Pincode', href: '/shipping/pincode', icon: MapPin },
      { name: 'Free Shipping', href: '/shipping/free-shipping', icon: Zap },
      { name: 'COD Settings', href: '/shipping/cod', icon: Banknote },
      { name: 'Packaging', href: '/shipping/packaging', icon: Box },
      { name: 'Tracking', href: '/shipping/tracking', icon: Radio },
      { name: 'Reports', href: '/shipping/reports', icon: BarChart2 },
      { name: 'Settings', href: '/shipping/settings', icon: SlidersHorizontal },
    ],
  },
  {
    name: 'Payments',
    icon: CreditCard,
    items: [
      { name: 'Dashboard', href: '/payments', icon: LayoutDashboard },
      { name: 'Transactions', href: '/payments/transactions', icon: ArrowUpDown },
      { name: 'Payment Methods', href: '/payments/methods', icon: CreditCard },
      { name: 'Gateway', href: '/payments/gateway', icon: ShieldCheck },
      { name: 'Refunds', href: '/payments/refunds', icon: RefreshCcw },
      { name: 'Invoices', href: '/payments/invoices', icon: FileText },
      { name: 'Taxes', href: '/payments/taxes', icon: Receipt },
      { name: 'Reports', href: '/payments/reports', icon: BarChart2 },
      { name: 'Analytics', href: '/payments/analytics', icon: BarChart3 },
      { name: 'Settings', href: '/payments/settings', icon: SlidersHorizontal },
    ],
  },
  {
    name: 'Loyalty & Rewards',
    icon: Sparkles,
    items: [
      { name: 'Dashboard', href: '/loyalty', icon: LayoutDashboard },
      { name: 'Wallet', href: '/loyalty/wallet', icon: Wallet },
      { name: 'Reward Points', href: '/loyalty/points', icon: Coins },
      { name: 'Reward Rules', href: '/loyalty/rules', icon: Sliders },
      { name: 'Product Rewards', href: '/loyalty/product-rewards', icon: Gift },
      { name: 'Category Rewards', href: '/loyalty/category-rewards', icon: Tag },
      { name: 'Cashback', href: '/loyalty/cashback', icon: Percent },
      { name: 'Referral', href: '/loyalty/referral', icon: Share2 },
      { name: 'Campaigns', href: '/loyalty/campaigns', icon: Flame },
      { name: 'Gift Cards', href: '/loyalty/gift-cards', icon: CreditCard },
      { name: 'Transactions', href: '/loyalty/transactions', icon: ArrowUpDown },
      { name: 'Reports', href: '/loyalty/reports', icon: BarChart2 },
      { name: 'Settings', href: '/loyalty/settings', icon: Settings },
    ],
  },
  {
    name: 'AI',
    icon: Sparkles,
    items: [
      { name: 'AI Settings', href: '/ai/settings', icon: SlidersHorizontal },
      { name: 'Product Learning', href: '/ai/learning', icon: Sparkles },
      { name: 'AI Search', href: '/ai/search', icon: Zap },
      { name: 'Image Search Test', href: '/ai/image-search', icon: Camera },
      { name: 'Usage & Cost', href: '/ai/usage', icon: BarChart2 },
    ],
  },
  {
    name: 'Settings',
    icon: Settings,
    items: [
      { name: 'General Settings', href: '/settings', icon: Settings },
      { name: 'Languages, Currencies & Countries', href: '/settings/languages', icon: Languages },
      { name: 'Integrations', href: '/settings/integrations', icon: SlidersHorizontal },
      { name: 'Legal Policies', href: '/settings/policies', icon: FileText },
      { name: 'Reset Store Data', href: '/settings/reset', icon: Trash2 },
    ],
  },
];

export function Sidebar({
  collapsed,
  onToggle,
  mobileOpen = false,
  onMobileClose,
  forceIconOnly = false,
}: {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
  forceIconOnly?: boolean;
}) {
  const pathname = usePathname();
  const breakpoint = useBreakpoint();
  const effectiveCollapsed = collapsed || forceIconOnly;
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    Catalog: true,
    Sales: false,
    Marketing: false,
    Analytics: false,
    Shipping: false,
    Payments: false,
    'Loyalty & Rewards': true,
    Settings: true,
  });
  const [user, setUser] = useState<{
    firstName: string;
    lastName: string;
    email: string;
  } | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const stored = localStorage.getItem('user');
    if (!stored) return;
    const id = requestAnimationFrame(() => {
      try {
        setUser(JSON.parse(stored));
      } catch (e) {
        console.error(e);
      }
    });
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    if (!pathname) return;
    MENU_GROUPS.forEach((group) => {
      const isMatch = group.items.some(
        (item) => isItemActive(pathname, item.href)
      );
      if (isMatch) {
        setOpenGroups((prev) => ({ ...prev, [group.name]: true }));
      }
    });
  }, [pathname]);

  const getInitials = () => {
    if (!user) return 'AD';
    const f = user.firstName ? user.firstName.charAt(0).toUpperCase() : '';
    const l = user.lastName ? user.lastName.charAt(0).toUpperCase() : '';
    return `${f}${l}` || 'AD';
  };

  const toggleGroup = (name: string) => {
    setOpenGroups((prev) => ({
      ...prev,
      [name]: !prev[name],
    }));
  };

  const handleNavClick = () => {
    if (breakpoint === 'mobile') {
      onMobileClose?.();
    }
  };

  const sidebarAnimate = () => {
    if (breakpoint === 'mobile') {
      return { width: 256, x: mobileOpen ? 0 : -256 };
    }
    if (breakpoint === 'tablet') {
      return { width: 70, x: 0 };
    }
    return { width: effectiveCollapsed ? 70 : 256, x: 0 };
  };

  return (
    <>
      {breakpoint === 'mobile' && mobileOpen && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-[2px] md:hidden cursor-default"
          onClick={onMobileClose}
          aria-label="Close navigation menu"
        />
      )}
      <motion.aside
        initial={false}
        animate={sidebarAnimate()}
        transition={{ duration: 0.24, ease: [0.25, 0.1, 0.25, 1] }}
        className="fixed left-0 top-0 z-40 h-screen max-h-[100dvh] bg-white border-r border-slate-200/90 flex flex-col select-none shadow-[4px_0_24px_-12px_rgba(15,23,42,0.08)]"
      >
        {/* Top-edge Collapse / Expand Toggle (desktop) */}
        {!forceIconOnly && breakpoint !== 'mobile' && (
          <button
            type="button"
            onClick={onToggle}
            aria-label={effectiveCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="absolute -right-3.5 top-4 z-50 flex h-7 w-7 items-center justify-center rounded-full bg-white border border-slate-200 text-slate-500 shadow-sm hover:border-[#0F766E]/40 hover:text-[#0F766E] hover:shadow transition-all cursor-pointer"
          >
            {effectiveCollapsed ? (
              <ChevronRight className="h-3.5 w-3.5" />
            ) : (
              <ChevronLeft className="h-3.5 w-3.5" />
            )}
          </button>
        )}

        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between px-3.5 border-b border-slate-100 shrink-0">
          <AnimatePresence mode="wait">
            {!effectiveCollapsed ? (
              <motion.div
                key="brand-expanded"
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                className="flex items-center gap-2.5 min-w-0"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50/80 border border-teal-200/70 p-1.5 shrink-0">
                  <Image src="/logo.png" alt="FCI Seller Logo" width={24} height={24} className="h-6 w-6 object-contain" />
                </div>
                <div className="min-w-0">
                  <span className="block text-xs font-bold text-slate-900 tracking-[0.14em] uppercase truncate">
                    FCI Seller
                  </span>
                  <span className="block text-[10px] font-medium text-slate-400 truncate">
                    Admin Console
                  </span>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="brand-collapsed"
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.85 }}
                className="mx-auto"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50/80 border border-teal-200/70 p-1.5">
                  <Image src="/logo.png" alt="FCI Seller Logo" width={24} height={24} className="h-6 w-6 object-contain" />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Navigation List */}
        <ScrollArea className="flex-1 px-3 py-3.5 space-y-1">
          {/* Primary Dashboard Link */}
          <div className="mb-3">
            <Link
              href="/dashboard"
              onClick={handleNavClick}
              title={effectiveCollapsed ? 'Dashboard' : undefined}
              className={cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 min-h-11 text-sm font-medium transition-all',
                effectiveCollapsed && 'justify-center px-0',
                pathname === '/dashboard'
                  ? 'bg-[#0F766E] text-white shadow-sm shadow-[#0F766E]/25'
                  : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
              )}
            >
              <LayoutDashboard className="h-4 w-4 flex-shrink-0" />
              {!effectiveCollapsed && <span>Dashboard</span>}
            </Link>
          </div>

          {!effectiveCollapsed && (
            <p className="px-3 pt-1 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              Management
            </p>
          )}

          {/* Collapsible Groups */}
          <div className="space-y-1">
            {MENU_GROUPS.map((group) => {
              const isOpen = openGroups[group.name];
              const isGroupActive = group.items.some(
                (item) => isItemActive(pathname, item.href)
              );
              const GroupIcon = group.icon;

              return (
                <div key={group.name} className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => !effectiveCollapsed && toggleGroup(group.name)}
                    title={effectiveCollapsed ? group.name : undefined}
                    className={cn(
                      'w-full flex items-center justify-between rounded-xl px-2.5 py-2 min-h-10 text-sm font-medium transition-all text-left cursor-pointer',
                      isGroupActive
                        ? 'text-[#0F766E] bg-teal-50/80'
                        : 'text-slate-600 hover:bg-slate-100/70 hover:text-slate-900',
                      effectiveCollapsed && 'cursor-default justify-center px-0'
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={cn(
                          'flex h-7 w-7 items-center justify-center rounded-lg shrink-0 transition-colors',
                          isGroupActive
                            ? 'bg-[#0F766E]/12 text-[#0F766E]'
                            : 'bg-slate-100/80 text-slate-500'
                        )}
                      >
                        <GroupIcon className="h-3.5 w-3.5" />
                      </span>
                      {!effectiveCollapsed && (
                        <span className="truncate">{group.name}</span>
                      )}
                    </div>
                    {!effectiveCollapsed && (
                      <ChevronDown
                        className={cn(
                          'h-3.5 w-3.5 transition-transform duration-200 text-slate-400 shrink-0',
                          isOpen && 'rotate-180 text-[#0F766E]'
                        )}
                      />
                    )}
                  </button>

                  {/* Sub Items Accordion */}
                  <AnimatePresence initial={false}>
                    {((isOpen && !effectiveCollapsed) ||
                      (effectiveCollapsed && isGroupActive)) && (
                      <motion.div
                        initial={effectiveCollapsed ? false : { height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.16, ease: 'easeOut' }}
                        className="overflow-hidden"
                      >
                        <div
                          className={cn(
                            'space-y-0.5 mt-0.5',
                            !effectiveCollapsed
                              ? 'ml-5 pl-2.5 border-l border-slate-200/90'
                              : 'pl-1'
                          )}
                        >
                          {group.items.map((item) => {
                            const isActive = isItemActive(pathname, item.href);
                            const ItemIcon = item.icon;
                            return (
                              <Link
                                key={item.href}
                                href={item.href}
                                onClick={handleNavClick}
                                title={effectiveCollapsed ? item.name : undefined}
                                className={cn(
                                  'flex items-center gap-2.5 rounded-lg px-2.5 py-2 min-h-9 text-xs font-medium transition-all',
                                  effectiveCollapsed && 'justify-center px-0',
                                  isActive
                                    ? 'text-[#0F766E] bg-teal-50 font-semibold'
                                    : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100/60'
                                )}
                              >
                                {ItemIcon ? (
                                  <ItemIcon className="h-3.5 w-3.5 flex-shrink-0" />
                                ) : (
                                  !effectiveCollapsed && (
                                    <span
                                      className={cn(
                                        'h-1.5 w-1.5 rounded-full shrink-0 transition-colors',
                                        isActive ? 'bg-[#0F766E]' : 'bg-slate-300'
                                      )}
                                    />
                                  )
                                )}
                                {!effectiveCollapsed && (
                                  <span className="truncate">{item.name}</span>
                                )}
                              </Link>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>

          {/* Logout */}
          <div className="space-y-1 pt-4 mt-4 border-t border-slate-100">
            <Link
              href="/login"
              onClick={handleNavClick}
              title={effectiveCollapsed ? 'Logout' : undefined}
              className={cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 min-h-10 text-sm font-medium transition-all text-rose-600 hover:bg-rose-50 cursor-pointer',
                effectiveCollapsed && 'justify-center px-0'
              )}
            >
              <LogOut className="h-4 w-4 flex-shrink-0" />
              {!effectiveCollapsed && <span>Logout</span>}
            </Link>
          </div>
        </ScrollArea>

        {/* User Info Footer */}
        {!effectiveCollapsed && (
          <div className="border-t border-slate-100 p-3 shrink-0">
            <div className="flex items-center gap-3 rounded-xl bg-slate-50/90 border border-slate-200/70 p-2.5">
              <div className="relative flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#0F766E] to-[#14B8A6] text-white font-bold text-xs flex-shrink-0 shadow-xs">
                {getInitials()}
                <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-900 truncate">
                  {user
                    ? `${user.firstName} ${user.lastName}`.trim() || 'Admin User'
                    : 'Admin User'}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {user?.email || 'admin@fciseller.com'}
                </p>
              </div>
            </div>
          </div>
        )}
      </motion.aside>
    </>
  );
}

function ScrollArea({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent hover:scrollbar-thumb-slate-300',
        className
      )}
    >
      {children}
    </div>
  );
}
