'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import {
  ShippingPage,
  DataSourceNote,
  Panel,
  Pill,
  SearchInput,
  EmptyState,
  type Tone,
} from '@/components/shipping/shipping-ui';
import { Package, Truck, CheckCircle2, MapPin, Radio } from '@/components/icons/fa-icons';

// Example data — this screen is not connected to the tracking API yet.
const timelines: Record<string, { status: string; time: string; desc: string; done: boolean }[]> = {
  'SHP-8821': [
    { status: 'Order placed', time: '02 Jul 2024, 10:30 AM', desc: 'Order confirmed and payment received.', done: true },
    { status: 'Packed', time: '02 Jul 2024, 2:15 PM', desc: 'Order packed and ready for pickup.', done: true },
    { status: 'Picked up', time: '02 Jul 2024, 6:45 PM', desc: 'Package picked up by Delhivery.', done: true },
    { status: 'In transit', time: '03 Jul 2024, 8:00 AM', desc: 'Package in transit — Mumbai hub.', done: true },
    { status: 'Out for delivery', time: '03 Jul 2024, 9:30 AM', desc: 'Out for delivery in Andheri West.', done: true },
    { status: 'Delivered', time: '03 Jul 2024, 12:15 PM', desc: 'Package delivered. Signed by Priya Sharma.', done: true },
  ],
  'SHP-8820': [
    { status: 'Order placed', time: '02 Jul 2024, 11:00 AM', desc: 'Order confirmed.', done: true },
    { status: 'Packed', time: '02 Jul 2024, 3:00 PM', desc: 'Order packed.', done: true },
    { status: 'Picked up', time: '03 Jul 2024, 9:00 AM', desc: 'Package picked up by Blue Dart.', done: true },
    { status: 'In transit', time: '03 Jul 2024, 11:00 AM', desc: 'In transit to Delhi.', done: true },
    { status: 'Out for delivery', time: '—', desc: 'Pending', done: false },
    { status: 'Delivered', time: '—', desc: 'Pending', done: false },
  ],
};

const shipments = [
  { id: 'SHP-8821', awb: '1234567890', courier: 'Delhivery', order: '#ORD-4421', status: 'Delivered', customer: 'Priya Sharma', city: 'Mumbai' },
  { id: 'SHP-8820', awb: '0987654321', courier: 'Blue Dart', order: '#ORD-4420', status: 'Shipped', customer: 'Aditya Mehta', city: 'Delhi' },
];

const statusTone: Record<string, Tone> = { Delivered: 'teal', Shipped: 'cyan', 'In Transit': 'cyan' };

export default function TrackingPage() {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string | null>('SHP-8821');

  const q = search.trim().toLowerCase();
  const list = shipments.filter(
    (s) =>
      !q ||
      s.id.toLowerCase().includes(q) ||
      s.awb.includes(q) ||
      s.order.toLowerCase().includes(q) ||
      s.customer.toLowerCase().includes(q)
  );
  const current = shipments.find((s) => s.id === selected);
  const timeline = selected ? timelines[selected] ?? [] : [];
  const doneCount = timeline.filter((t) => t.done).length;
  const progress = timeline.length ? (doneCount / timeline.length) * 100 : 0;

  return (
    <ShippingPage title="Shipment" accent="Tracking" subtitle="Find a shipment and follow its delivery timeline.">
      <DataSourceNote kind="sample" />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Panel
          title="Shipments"
          icon={Radio}
          flush
          className="lg:col-span-4"
          actions={<SearchInput value={search} onChange={setSearch} placeholder="ID, AWB, order, customer…" className="sm:w-full" />}
        >
          {list.length === 0 ? (
            <EmptyState icon={Package} title="No matching shipments" />
          ) : (
            <ul className="divide-y divide-border/50">
              {list.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(s.id)}
                    aria-current={selected === s.id}
                    className={cn(
                      'w-full cursor-pointer px-5 py-3.5 text-left transition-colors hover:bg-muted/40',
                      selected === s.id && 'bg-teal-500/5 shadow-[inset_3px_0_0_0_#0F766E]'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-semibold text-foreground">{s.id}</span>
                      <Pill tone={statusTone[s.status] ?? 'slate'}>{s.status}</Pill>
                    </div>
                    <p className="mt-1 text-sm text-foreground">{s.customer}</p>
                    <div className="mt-1 flex items-center gap-3 text-[11px] text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {s.city}
                      </span>
                      <span className="flex items-center gap-1">
                        <Truck className="h-3 w-3" />
                        {s.courier}
                      </span>
                      <span className="ml-auto font-mono">{s.awb}</span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title={current ? `${current.id} · ${current.order}` : 'Select a shipment'}
          description={current ? `${current.courier} · AWB ${current.awb}` : undefined}
          icon={Package}
          className="lg:col-span-8"
          delay={0.05}
        >
          {timeline.length === 0 ? (
            <EmptyState icon={Package} title="No tracking data available" />
          ) : (
            <>
              <div className="mb-6">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground">{timeline[doneCount - 1]?.status ?? 'Not started'}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {doneCount} of {timeline.length} steps
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <motion.div
                    key={selected}
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                    className="h-full rounded-full bg-teal-600"
                  />
                </div>
              </div>

              <ol className="relative ml-2 space-y-5 border-l border-border pl-6">
                {timeline.map((t, i) => (
                  <motion.li
                    key={`${selected}-${i}`}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.06 }}
                    className="relative"
                  >
                    <span
                      className={cn(
                        'absolute -left-[33px] top-0.5 flex h-4 w-4 items-center justify-center rounded-full border-2',
                        t.done ? 'border-teal-600 bg-teal-600' : 'border-border bg-card'
                      )}
                    >
                      {t.done && <CheckCircle2 className="h-2.5 w-2.5 text-white" />}
                    </span>
                    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between">
                      <p className={cn('text-sm font-semibold', t.done ? 'text-foreground' : 'text-muted-foreground')}>{t.status}</p>
                      <p className="text-[11px] tabular-nums text-muted-foreground">{t.time}</p>
                    </div>
                    <p className={cn('mt-0.5 text-xs', t.done ? 'text-muted-foreground' : 'text-muted-foreground/60')}>{t.desc}</p>
                  </motion.li>
                ))}
              </ol>
            </>
          )}
        </Panel>
      </div>
    </ShippingPage>
  );
}
