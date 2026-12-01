'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import {
  ShippingPage,
  DataSourceNote,
  Panel,
  Field,
  ToggleRow,
  LButton,
  inputClass,
} from '@/components/shipping/shipping-ui';
import { Truck, Clock, Zap, Bell, DollarSign } from '@/components/icons/fa-icons';

type Settings = {
  defaultCourier: string;
  defaultDays: string;
  autoAssign: boolean;
  priorityMode: 'speed' | 'cost' | 'balanced';
  cutoffTime: string;
  enableTracking: boolean;
  smsTracking: boolean;
  emailTracking: boolean;
  whatsappTracking: boolean;
};

const modes: { key: Settings['priorityMode']; label: string; desc: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'speed', label: 'Fastest', desc: 'Pick the quickest courier', icon: Zap },
  { key: 'cost', label: 'Cheapest', desc: 'Pick the lowest rate', icon: DollarSign },
  { key: 'balanced', label: 'Balanced', desc: 'Weigh speed and cost', icon: Truck },
];

export default function ShippingSettingsPage() {
  const [settings, setSettings] = useState<Settings>({
    defaultCourier: 'Delhivery',
    defaultDays: '3',
    autoAssign: true,
    priorityMode: 'speed',
    cutoffTime: '14:00',
    enableTracking: true,
    smsTracking: true,
    emailTracking: true,
    whatsappTracking: false,
  });

  const update = <K extends keyof Settings>(key: K, val: Settings[K]) => setSettings((s) => ({ ...s, [key]: val }));

  const notifications: { key: keyof Settings; label: string; desc: string }[] = [
    { key: 'smsTracking', label: 'SMS', desc: 'Text message on each status change' },
    { key: 'emailTracking', label: 'Email', desc: 'Email with the tracking link' },
    { key: 'whatsappTracking', label: 'WhatsApp', desc: 'WhatsApp message with the tracking link' },
  ];

  return (
    <ShippingPage
      title="Shipping"
      accent="Settings"
      subtitle="Defaults for couriers, dispatch times and customer tracking updates."
      actions={
        <span title="This screen isn't connected to the server yet">
          <LButton disabled>Save settings</LButton>
        </span>
      }
    >
      <DataSourceNote kind="sample" />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Dispatch defaults" description="Used when an order has no specific rule" icon={Truck}>
          <div className="space-y-5">
            <Field label="Default courier" htmlFor="courier">
              <select
                id="courier"
                value={settings.defaultCourier}
                onChange={(e) => update('defaultCourier', e.target.value)}
                className={cn(inputClass, 'cursor-pointer')}
              >
                {['Delhivery', 'Blue Dart', 'DTDC', 'XpressBees', 'Shadowfax'].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Delivery days" htmlFor="days" hint="Shown to customers">
                <input id="days" type="number" min="1" value={settings.defaultDays} onChange={(e) => update('defaultDays', e.target.value)} className={inputClass} />
              </Field>
              <Field label="Same-day cutoff" htmlFor="cutoff" hint="Orders before this ship today">
                <input id="cutoff" type="time" value={settings.cutoffTime} onChange={(e) => update('cutoffTime', e.target.value)} className={inputClass} />
              </Field>
            </div>
          </div>
        </Panel>

        <Panel title="Courier auto-assign" description="Let the system choose a courier per order" icon={Zap} delay={0.05}>
          <div className="space-y-4">
            <ToggleRow
              label="Auto-assign courier"
              description="Pick a courier automatically for each shipment"
              checked={settings.autoAssign}
              onChange={(v) => update('autoAssign', v)}
            />
            <fieldset disabled={!settings.autoAssign} className="disabled:opacity-50">
              <legend className="mb-2 text-xs font-semibold text-foreground">Prefer</legend>
              <div role="radiogroup" className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {modes.map((m) => {
                  const on = settings.priorityMode === m.key;
                  return (
                    <button
                      key={m.key}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => update('priorityMode', m.key)}
                      className={cn(
                        'cursor-pointer rounded-xl border p-3 text-left transition-all disabled:cursor-not-allowed',
                        on ? 'border-teal-700 bg-teal-500/5 ring-1 ring-teal-700' : 'border-border/70 hover:border-teal-600/40'
                      )}
                    >
                      <m.icon className={cn('h-4 w-4', on ? 'text-teal-700 dark:text-teal-300' : 'text-muted-foreground')} />
                      <p className="mt-2 text-sm font-semibold text-foreground">{m.label}</p>
                      <p className="text-[11px] text-muted-foreground">{m.desc}</p>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </div>
        </Panel>

        <Panel title="Customer tracking updates" description="How customers hear about their delivery" icon={Bell} className="lg:col-span-2" delay={0.1}>
          <div className="space-y-4">
            <ToggleRow
              label="Order tracking"
              description="Customers can follow their parcel in the app and on the website"
              checked={settings.enableTracking}
              onChange={(v) => update('enableTracking', v)}
            />
            <div className={cn('grid grid-cols-1 gap-3 md:grid-cols-3', !settings.enableTracking && 'pointer-events-none opacity-50')}>
              {notifications.map((n) => (
                <ToggleRow
                  key={n.key}
                  label={n.label}
                  description={n.desc}
                  checked={settings[n.key] as boolean}
                  onChange={(v) => update(n.key, v as never)}
                />
              ))}
            </div>
            {!settings.enableTracking && (
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock className="h-3 w-3" /> Turn on order tracking to send updates.
              </p>
            )}
          </div>
        </Panel>
      </div>
    </ShippingPage>
  );
}
