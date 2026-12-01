'use client';

import { API_BASE } from '@/lib/api';
import { useState } from 'react';
import { AdminLayout } from '@/components/layout/admin-layout';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/components/ui/toast';
import {
  AlertTriangle,
  Trash2,
  ShieldAlert,
  CheckCircle2,
  Lock,
  Eye,
  EyeOff,
  Package,
  ShoppingBag,
  Users,
  Ticket,
  Bell,
  ShieldCheck,
} from '@/components/icons/fa-icons';
import { cn } from '@/lib/utils';

function authHeaders(): HeadersInit {
  const token =
    typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

const PURGE_ITEMS = [
  {
    icon: Package,
    title: 'Catalog & Inventory',
    desc: 'All products, variants, images, and inventory movements',
  },
  {
    icon: ShoppingBag,
    title: 'Orders & Payments',
    desc: 'All orders, invoices, payment history, and return requests',
  },
  {
    icon: Users,
    title: 'Customer Accounts',
    desc: 'All storefront buyer profiles and saved addresses',
  },
  {
    icon: Ticket,
    title: 'Engagement & Coupons',
    desc: 'All carts, wishlists, reviews, support tickets, and coupons',
  },
  {
    icon: Bell,
    title: 'Logs & Notifications',
    desc: 'All analytics logs, notifications, and activity history',
  },
];

const PRESERVED_ITEMS = [
  'Admin user accounts & login credentials',
  'Tax rules & regional currency settings',
  'Third-party integration keys & legal policies',
];

export default function ResetDataPage() {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isConfirmed = confirmText === 'DELETE ALL DATA' && password.length > 0;

  const handleResetData = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConfirmed) {
      toast.error('Please complete all confirmation steps correctly.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      let res = await fetch(`${API_BASE}/api/v1/admin/settings/reset-data`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ password, scope: 'all' }),
      });
      if (!res.ok) {
        res = await fetch(`${API_BASE}/api/admin/reset-data`, {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({ password, scope: 'all' }),
        });
      }
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Failed to reset store data');

      toast.success('All store data has been successfully reset.');
      setPassword('');
      setConfirmText('');
      setTimeout(() => {
        window.location.reload();
      }, 1200);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Reset operation failed';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6 pb-12 max-w-5xl">
        <PageHeader
          titlePart1="Reset Store"
          titlePart2="Data"
          badgeText="Danger Zone"
          subtitle="Purge operational database records including products, orders, inventory, customers, and transactions."
          actions={
            <Badge
              variant="outline"
              className="bg-rose-50 text-rose-600 border-rose-200 px-3.5 py-1.5 font-semibold text-xs rounded-full flex items-center gap-1.5"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              Irreversible Action
            </Badge>
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Impact & Preserved Scope */}
          <div className="lg:col-span-5 space-y-4">
            <Card className="border-rose-200/80 bg-white rounded-2xl shadow-sm overflow-hidden">
              <CardContent className="p-5 space-y-4">
                <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                  <div className="p-2 rounded-xl bg-rose-50 border border-rose-200/70 text-rose-600">
                    <AlertTriangle className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Data That Will Be Deleted
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Permanent database purge scope
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {PURGE_ITEMS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.title} className="flex items-start gap-3">
                        <div className="p-1.5 rounded-lg bg-rose-50 text-rose-600 shrink-0 mt-0.5">
                          <Icon className="h-3.5 w-3.5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-800">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-slate-500 leading-relaxed">
                            {item.desc}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <Card className="border-[#0F766E]/25 bg-teal-50/40 rounded-2xl shadow-none">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center gap-2 text-[#0F766E]">
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <h3 className="text-xs font-bold uppercase tracking-wider">
                    Preserved Automatically
                  </h3>
                </div>
                <ul className="space-y-2">
                  {PRESERVED_ITEMS.map((text) => (
                    <li
                      key={text}
                      className="flex items-center gap-2 text-xs text-slate-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#0F766E] shrink-0" />
                      <span>{text}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Two-Step Verification Form */}
          <div className="lg:col-span-7">
            <Card className="relative overflow-hidden border-rose-200 bg-white rounded-2xl shadow-sm">
              <div className="h-[3px] w-full bg-gradient-to-r from-rose-500 to-rose-600" />
              <CardContent className="p-6 space-y-6">
                <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-rose-50 text-rose-600 rounded-xl border border-rose-200/70">
                      <ShieldAlert className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        Two-Step Security Verification
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Authenticate and confirm before wiping store records.
                      </p>
                    </div>
                  </div>
                  <Badge
                    variant="outline"
                    className="bg-rose-50 text-rose-600 border-rose-200 px-2.5 py-0.5 font-semibold text-[11px] rounded-full shrink-0"
                  >
                    High Risk
                  </Badge>
                </div>

                {error && (
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleResetData} className="space-y-5">
                  <div className="space-y-2">
                    <Label
                      htmlFor="adminPassword"
                      className="text-xs font-semibold uppercase tracking-wider text-slate-600"
                    >
                      Step 1: Enter Current Admin Password *
                    </Label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <Input
                        id="adminPassword"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Enter your current admin password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        className="pl-10 pr-10 h-11 text-sm rounded-xl border-slate-200 bg-white focus:border-rose-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                        aria-label={
                          showPassword ? 'Hide password' : 'Show password'
                        }
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label
                        htmlFor="confirmString"
                        className="text-xs font-semibold uppercase tracking-wider text-slate-600"
                      >
                        Step 2: Type &ldquo;DELETE ALL DATA&rdquo; to confirm *
                      </Label>
                      {confirmText === 'DELETE ALL DATA' && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Verified
                        </span>
                      )}
                    </div>
                    <Input
                      id="confirmString"
                      type="text"
                      placeholder="DELETE ALL DATA"
                      value={confirmText}
                      onChange={(e) => setConfirmText(e.target.value)}
                      required
                      className={cn(
                        'h-11 text-sm font-mono font-bold rounded-xl border-slate-200 bg-white focus:border-rose-500',
                        confirmText === 'DELETE ALL DATA' &&
                          'border-rose-400 bg-rose-50/30'
                      )}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-4 pt-4 border-t border-slate-100">
                    <p className="text-[11px] text-slate-400">
                      This action will immediately log and reload the admin
                      console.
                    </p>
                    <Button
                      type="submit"
                      variant="destructive"
                      disabled={loading || !isConfirmed}
                      className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white h-11 px-6 text-xs font-semibold flex items-center gap-2 cursor-pointer shadow-sm disabled:opacity-40 shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                      {loading ? 'Wiping Data...' : 'Wipe All Store Data'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
