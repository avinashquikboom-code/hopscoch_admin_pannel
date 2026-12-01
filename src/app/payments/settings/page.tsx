'use client';

import React, { useState } from 'react';
import { AdminLayout } from '@/components/layout/admin-layout';
import {
  ActionButton,
  PageHeader,
  SectionHeader,
  StandardCard,
} from '@/components/ui/design-system';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Check,
  Clock,
  DollarSign,
  Shield,
  SlidersHorizontal,
} from '@/components/icons/fa-icons';
import { toast } from '@/components/ui/toast';

export default function PaymentSettingsPage() {
  const [saved, setSaved] = useState(false);
  const [settings, setSettings] = useState({
    currency: 'INR',
    autoInvoice: true,
    autoCapture: true,
    retryFailed: true,
    retryCount: '3',
    paymentTimeout: '15',
    orderExpiry: '30',
    partialPayment: false,
    emiEnabled: true,
    saveCard: true,
  });

  const update = (key: string, val: string | boolean) =>
    setSettings((s) => ({ ...s, [key]: val }));

  const handleSave = () => {
    setSaved(true);
    toast.success('Payment settings saved');
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <AdminLayout>
      <div className="space-y-6 pb-12">
        <PageHeader
          titlePart1="Payment"
          titlePart2="Global Settings"
          badgeText="Finance Command Center"
          subtitle="Configure default currency, invoice automation, retry policies, and checkout timeouts."
          icon={<SlidersHorizontal className="h-5 w-5" />}
          actions={
            <ActionButton
              variant="primary"
              onClick={handleSave}
              icon={saved ? <Check className="h-4 w-4" /> : undefined}
            >
              {saved ? 'Saved!' : 'Save Settings'}
            </ActionButton>
          }
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* General */}
          <StandardCard padding="lg" className="space-y-5">
            <SectionHeader
              title="General Preferences"
              description="Currency and checkout capture defaults"
              icon={<DollarSign className="h-5 w-5" />}
            />

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Default Currency</Label>
              <select
                value={settings.currency}
                onChange={(e) => update('currency', e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#14B8A6] focus:ring-2 focus:ring-[#14B8A6]/20"
              >
                {[
                  ['INR', '₹ Indian Rupee'],
                  ['USD', '$ US Dollar'],
                  ['EUR', '€ Euro'],
                  ['GBP', '£ British Pound'],
                ].map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-3">
              {[
                {
                  key: 'autoInvoice',
                  label: 'Auto Generate Invoice',
                  desc: 'Automatically generate GST invoice after payment success',
                },
                {
                  key: 'autoCapture',
                  label: 'Auto Capture Payment',
                  desc: 'Capture authorized payments automatically',
                },
                {
                  key: 'partialPayment',
                  label: 'Allow Partial Payment',
                  desc: 'Let customers pay partially for orders',
                },
                {
                  key: 'emiEnabled',
                  label: 'EMI Options',
                  desc: 'Enable EMI payment options at checkout',
                },
                {
                  key: 'saveCard',
                  label: 'Save Card',
                  desc: 'Allow customers to save tokenized cards for future',
                },
              ].map((t) => (
                <div
                  key={t.key}
                  className="flex items-start justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5"
                >
                  <div>
                    <p className="text-xs font-semibold text-slate-900">{t.label}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">{t.desc}</p>
                  </div>
                  <Switch
                    checked={Boolean(settings[t.key as keyof typeof settings])}
                    onCheckedChange={(v) => update(t.key, v)}
                  />
                </div>
              ))}
            </div>
          </StandardCard>

          {/* Timeouts & Retry */}
          <StandardCard padding="lg" className="space-y-5">
            <SectionHeader
              title="Timeouts & Retry Policy"
              description="Automatic retry rules and session expiry windows"
              icon={<Clock className="h-5 w-5" />}
            />

            <div className="flex items-start justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
              <div>
                <p className="text-xs font-semibold text-slate-900">Retry Failed Payments</p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Automatically prompt retry for failed transactions
                </p>
              </div>
              <Switch
                checked={settings.retryFailed}
                onCheckedChange={(v) => update('retryFailed', v)}
              />
            </div>

            {settings.retryFailed && (
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700">Max Retry Attempts</Label>
                <Input
                  type="number"
                  value={settings.retryCount}
                  onChange={(e) => update('retryCount', e.target.value)}
                  className="h-10 rounded-xl border-slate-200"
                  min={1}
                  max={5}
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">
                Payment Timeout (minutes)
              </Label>
              <Input
                type="number"
                value={settings.paymentTimeout}
                onChange={(e) => update('paymentTimeout', e.target.value)}
                className="h-10 rounded-xl border-slate-200"
              />
              <p className="text-[11px] text-slate-500">
                Payment session will expire after this duration.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">
                Order Expiry (minutes)
              </Label>
              <Input
                type="number"
                value={settings.orderExpiry}
                onChange={(e) => update('orderExpiry', e.target.value)}
                className="h-10 rounded-xl border-slate-200"
              />
              <p className="text-[11px] text-slate-500">
                Unpaid orders will be cancelled after this duration.
              </p>
            </div>
          </StandardCard>
        </div>

        {/* Security Badge */}
        <StandardCard padding="md">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">PCI DSS Level 1 Compliant</p>
              <p className="mt-0.5 text-xs text-slate-500">
                All payment data is encrypted and handled through PCI DSS certified gateways. No raw
                card data is stored on our servers.
              </p>
            </div>
          </div>
        </StandardCard>
      </div>
    </AdminLayout>
  );
}
