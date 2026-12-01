'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { ShippingPage, DataSourceNote, Pill, type Tone } from '@/components/shipping/shipping-ui';
import { Truck, Zap, Clock, Sun, Store } from '@/components/icons/fa-icons';

// Example data — not connected to the server yet.
const methods: {
  id: string;
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  desc: string;
  price: string;
  eta: string;
  tag: string;
  tone: Tone;
  active: boolean;
}[] = [
  { id: '1', name: 'Standard delivery', icon: Truck, desc: 'Regular delivery within 3–5 business days.', price: '₹49', eta: '3–5 days', tag: 'Most popular', tone: 'teal', active: true },
  { id: '2', name: 'Express delivery', icon: Zap, desc: 'Priority processing and dispatch within 1–2 days.', price: '₹149', eta: '1–2 days', tag: 'Fast', tone: 'amber', active: true },
  { id: '3', name: 'Same-day delivery', icon: Clock, desc: 'Order before 11 AM for same-day delivery in metro cities.', price: '₹199', eta: 'Same day', tag: 'Metro only', tone: 'rose', active: true },
  { id: '4', name: 'Next-day delivery', icon: Sun, desc: 'Guaranteed delivery by the next business day.', price: '₹99', eta: 'Next day', tag: 'Guaranteed', tone: 'cyan', active: false },
  { id: '5', name: 'Store pickup', icon: Store, desc: 'Customer collects from the nearest store, free of charge.', price: 'Free', eta: 'Customer’s choice', tag: 'Coming soon', tone: 'slate', active: false },
];

export default function DeliveryMethodsPage() {
  const [items, setItems] = useState(methods);
  const toggle = (id: string) => setItems((ms) => ms.map((m) => (m.id === id ? { ...m, active: !m.active } : m)));
  const activeCount = items.filter((m) => m.active).length;

  return (
    <ShippingPage
      title="Delivery"
      accent="Methods"
      subtitle={`Options customers can pick at checkout · ${activeCount} of ${items.length} on`}
    >
      <DataSourceNote kind="sample" />

      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {items.map((m, i) => (
          <motion.li
            key={m.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className={cn(
              'flex flex-col rounded-2xl border border-border/70 p-5 shadow-sm transition-all',
              m.active ? 'bg-card hover:border-teal-600/40' : 'bg-muted/30'
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <span
                className={cn(
                  'flex h-11 w-11 items-center justify-center rounded-xl',
                  m.active ? 'bg-teal-700 text-white' : 'bg-muted text-muted-foreground'
                )}
              >
                <m.icon className="h-5 w-5" />
              </span>
              <Switch checked={m.active} onCheckedChange={() => toggle(m.id)} aria-label={`Offer ${m.name}`} />
            </div>
            <div className="mt-4 flex items-center gap-2">
              <h3 className={cn('text-base font-semibold', m.active ? 'text-foreground' : 'text-muted-foreground')}>{m.name}</h3>
              <Pill tone={m.tone}>{m.tag}</Pill>
            </div>
            <p className="mt-1 flex-1 text-sm text-muted-foreground">{m.desc}</p>
            <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-border/60 pt-4">
              <div>
                <dt className="text-[11px] text-muted-foreground">Charge</dt>
                <dd className="text-lg font-bold tabular-nums text-foreground">{m.price}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-muted-foreground">Delivery time</dt>
                <dd className="text-lg font-bold text-foreground">{m.eta}</dd>
              </div>
            </dl>
          </motion.li>
        ))}
      </ul>
    </ShippingPage>
  );
}
