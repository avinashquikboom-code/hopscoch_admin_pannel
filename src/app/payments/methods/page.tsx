'use client';

import React, { useMemo, useState } from 'react';
import { AdminLayout } from '@/components/layout/admin-layout';
import {
  ActionButton,
  PageHeader,
  StandardCard,
  StatCard,
  StatusBadge,
} from '@/components/ui/design-system';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { AppDrawer } from '@/components/ui/app-drawer';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import {
  CheckCircle2,
  CreditCard,
  Plus,
  Settings,
  Sparkles,
  Trash2,
} from '@/components/icons/fa-icons';

interface PaymentMethod {
  id: string;
  name: string;
  icon: string;
  desc: string;
  color: string;
  popular: boolean;
  active: boolean;
}

const initialMethods: PaymentMethod[] = [
  { id: 'upi', name: 'UPI', icon: '🔁', desc: 'PhonePe, Google Pay, Paytm UPI, BHIM', color: 'text-[#0F766E] bg-[#0F766E]/10', popular: true, active: true },
  { id: 'card', name: 'Credit / Debit Cards', icon: '💳', desc: 'Visa, Mastercard, RuPay, Amex', color: 'text-sky-600 bg-sky-50', popular: true, active: true },
  { id: 'netbanking', name: 'Net Banking', icon: '🏦', desc: 'All major Indian banks supported', color: 'text-teal-600 bg-teal-50', popular: false, active: true },
  { id: 'wallet', name: 'Wallets', icon: '👛', desc: 'Paytm, Mobikwik, Amazon Pay, Freecharge', color: 'text-amber-600 bg-amber-50', popular: false, active: true },
  { id: 'cod', name: 'Cash on Delivery', icon: '💵', desc: 'Pay when your order arrives', color: 'text-emerald-600 bg-emerald-50', popular: false, active: true },
  { id: 'razorpay', name: 'Razorpay', icon: '⚡', desc: 'All-in-one payment gateway', color: 'text-sky-700 bg-sky-50', popular: false, active: true },
  { id: 'stripe', name: 'Stripe', icon: '🔷', desc: 'Global card payments', color: 'text-slate-700 bg-slate-100', popular: false, active: false },
  { id: 'paypal', name: 'PayPal', icon: '🅿️', desc: 'International payments', color: 'text-sky-600 bg-sky-50', popular: false, active: false },
  { id: 'phonepe', name: 'PhonePe', icon: '📱', desc: 'PhonePe payment gateway', color: 'text-teal-700 bg-teal-50', popular: false, active: true },
  { id: 'gpay', name: 'Google Pay', icon: '🇬', desc: 'Google Pay for Business', color: 'text-rose-600 bg-rose-50', popular: false, active: false },
  { id: 'applepay', name: 'Apple Pay', icon: '🍎', desc: 'Apple Pay (iOS & Safari)', color: 'text-slate-700 bg-slate-100', popular: false, active: false },
];

export default function PaymentMethodsPage() {
  const [items, setItems] = useState<PaymentMethod[]>(initialMethods);
  const [open, setOpen] = useState(false);
  const [editingMethod, setEditingMethod] = useState<PaymentMethod | null>(null);
  const [form, setForm] = useState({ name: '', desc: '', icon: '💳', popular: false, active: true });

  const toggle = (id: string) =>
    setItems((ms) => ms.map((m) => (m.id === id ? { ...m, active: !m.active } : m)));

  const handleOpenAdd = () => {
    setEditingMethod(null);
    setForm({ name: '', desc: '', icon: '💳', popular: false, active: true });
    setOpen(true);
  };

  const handleOpenEdit = (m: PaymentMethod) => {
    setEditingMethod(m);
    setForm({
      name: m.name,
      desc: m.desc,
      icon: m.icon,
      popular: m.popular,
      active: m.active,
    });
    setOpen(true);
  };

  const handleAddOrUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingMethod) {
      setItems((prev) =>
        prev.map((m) =>
          m.id === editingMethod.id
            ? { ...m, name: form.name, desc: form.desc, icon: form.icon, popular: form.popular, active: form.active }
            : m
        )
      );
    } else {
      const colors = [
        'text-[#0F766E] bg-[#0F766E]/10',
        'text-sky-600 bg-sky-50',
        'text-emerald-600 bg-emerald-50',
        'text-amber-600 bg-amber-50',
      ];
      const randomColor = colors[items.length % colors.length];
      setItems((prev) => [
        ...prev,
        {
          id: String(Date.now()),
          name: form.name,
          desc: form.desc,
          icon: form.icon,
          color: randomColor,
          popular: form.popular,
          active: form.active,
        },
      ]);
    }
    setOpen(false);
  };

  const handleDelete = (id: string) => {
    setItems((prev) => prev.filter((m) => m.id !== id));
  };

  const stats = useMemo(() => {
    const enabled = items.filter((m) => m.active).length;
    const popular = items.filter((m) => m.popular).length;
    return { total: items.length, enabled, popular };
  }, [items]);

  return (
    <AdminLayout>
      <div className="space-y-6 pb-12">
        <PageHeader
          titlePart1="Payment"
          titlePart2="Methods"
          badgeText="Finance Command Center"
          subtitle="Enable, configure, or disable checkout payment options for your customers."
          icon={<CreditCard className="h-5 w-5" />}
          actions={
            <ActionButton variant="primary" onClick={handleOpenAdd} icon={<Plus className="h-4 w-4" />}>
              Add Payment Method
            </ActionButton>
          }
        />

        {/* KPI Summary Strip */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            featured
            tone="teal"
            label="Total Methods"
            value={stats.total}
            subtitle="Configured checkout rails"
            icon={<CreditCard className="h-5 w-5" />}
          />
          <StatCard
            tone="emerald"
            label="Enabled Methods"
            value={stats.enabled}
            subtitle="Live on storefront checkout"
            icon={<CheckCircle2 className="h-5 w-5" />}
          />
          <StatCard
            tone="amber"
            label="Popular Highlighted"
            value={stats.popular}
            subtitle="Recommended to shoppers"
            icon={<Sparkles className="h-5 w-5" />}
          />
        </div>

        <AppDrawer
          title={editingMethod ? 'Configure Payment Method' : 'Add Payment Method'}
          subtitle={
            editingMethod
              ? `Configure parameters for ${editingMethod.name}`
              : 'Create a new customized payment method.'
          }
          open={open}
          onClose={setOpen}
          onSubmit={handleAddOrUpdate}
        >
          <div className="space-y-5">
            <div className="space-y-2">
              <Label className="text-xs font-semibold text-slate-700">Method Name *</Label>
              <Input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. UPI Express"
                className="h-10 rounded-xl border-slate-200"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-semibold text-slate-700">Icon / Emoji *</Label>
              <Input
                required
                value={form.icon}
                onChange={(e) => setForm({ ...form, icon: e.target.value })}
                placeholder="e.g. 🔁"
                className="h-10 rounded-xl border-slate-200"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-semibold text-slate-700">Description *</Label>
              <Input
                required
                value={form.desc}
                onChange={(e) => setForm({ ...form, desc: e.target.value })}
                placeholder="e.g. Swift UPI bank transfers"
                className="h-10 rounded-xl border-slate-200"
              />
            </div>
            <div className="flex items-center justify-between border-t border-slate-200/80 pt-4">
              <div className="space-y-0.5">
                <Label className="text-sm font-semibold text-slate-900">Popular Badge</Label>
                <p className="text-xs text-slate-500">Highlight this option on checkout</p>
              </div>
              <Switch
                checked={form.popular}
                onCheckedChange={(checked) => setForm({ ...form, popular: checked })}
              />
            </div>
            <div className="flex items-center justify-between border-t border-slate-200/80 pt-4">
              <div className="space-y-0.5">
                <Label className="text-sm font-semibold text-slate-900">Active Status</Label>
                <p className="text-xs text-slate-500">Enable this payment method</p>
              </div>
              <Switch
                checked={form.active}
                onCheckedChange={(checked) => setForm({ ...form, active: checked })}
              />
            </div>
          </div>
        </AppDrawer>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((m) => (
            <StandardCard
              key={m.id}
              hoverable
              padding="md"
              className={`flex flex-col justify-between gap-4 ${!m.active ? 'opacity-65' : ''}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg ${m.color}`}
                  >
                    {m.icon}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-sm font-semibold text-slate-900">{m.name}</p>
                      {m.popular && <StatusBadge label="Popular" variant="teal" />}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{m.desc}</p>
                  </div>
                </div>
                <Switch checked={m.active} onCheckedChange={() => toggle(m.id)} />
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <StatusBadge
                  label={m.active ? 'Enabled' : 'Disabled'}
                  variant={m.active ? 'success' : 'neutral'}
                  dot
                />
                <div className="flex items-center gap-1">
                  <Button
                    onClick={() => handleOpenEdit(m)}
                    variant="ghost"
                    size="sm"
                    className="h-8 gap-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  >
                    <Settings className="h-3.5 w-3.5" /> Configure
                  </Button>
                  <Button
                    onClick={() => handleDelete(m.id)}
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 rounded-lg text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </StandardCard>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
}
