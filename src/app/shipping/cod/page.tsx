'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import {
  ShippingPage,
  DataSourceNote,
  Panel,
  Field,
  LButton,
  Pill,
  inputClass,
} from '@/components/shipping/shipping-ui';
import { Banknote, MapPin, ShoppingCart, Plus, X, CheckCircle2, XCircle } from '@/components/icons/fa-icons';

export default function CODSettingsPage() {
  const [codEnabled, setCodEnabled] = useState(true);
  const [charge, setCharge] = useState('30');
  const [minOrder, setMinOrder] = useState('100');
  const [maxOrder, setMaxOrder] = useState('5000');
  const [blocked, setBlocked] = useState<string[]>(['800001', '735101', '737101']);
  const [newPin, setNewPin] = useState('');
  const [testAmount, setTestAmount] = useState('1200');

  const addPins = () => {
    const pins = newPin
      .split(/[\s,]+/)
      .map((p) => p.trim())
      .filter((p) => /^\d{6}$/.test(p) && !blocked.includes(p));
    if (pins.length) setBlocked((b) => [...b, ...pins]);
    setNewPin('');
  };

  const amt = Number(testAmount) || 0;
  const min = Number(minOrder) || 0;
  const max = Number(maxOrder) || Infinity;
  const allowed = codEnabled && amt >= min && amt <= max;
  const reason = !codEnabled
    ? 'COD is turned off'
    : amt < min
    ? `Below the ₹${min.toLocaleString('en-IN')} minimum`
    : amt > max
    ? `Above the ₹${Number(maxOrder).toLocaleString('en-IN')} maximum`
    : `Customer pays ₹${(Number(charge) || 0).toLocaleString('en-IN')} extra`;

  return (
    <ShippingPage
      title="Cash on"
      accent="Delivery"
      subtitle="Whether customers can pay on delivery, what it costs and where it's blocked."
      actions={
        <span title="This screen isn't connected to the server yet">
          <LButton disabled>Save settings</LButton>
        </span>
      }
    >
      <DataSourceNote kind="sample" />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <Panel>
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className={cn('rounded-xl p-2.5', codEnabled ? 'bg-teal-700 text-white' : 'bg-muted text-muted-foreground')}>
                  <Banknote className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-semibold text-foreground">Cash on delivery</p>
                  <p className="text-xs text-muted-foreground">{codEnabled ? 'Customers can choose COD at checkout' : 'COD is hidden at checkout'}</p>
                </div>
              </div>
              <Switch checked={codEnabled} onCheckedChange={setCodEnabled} aria-label="Enable cash on delivery" />
            </div>

            <AnimatePresence initial={false}>
              {codEnabled && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-5 grid grid-cols-1 gap-4 border-t border-border/60 pt-5 sm:grid-cols-3">
                    <Field label="COD fee (₹)" htmlFor="charge" hint="Added to COD orders">
                      <input id="charge" type="number" min="0" value={charge} onChange={(e) => setCharge(e.target.value)} className={inputClass} />
                    </Field>
                    <Field label="Minimum order (₹)" htmlFor="min">
                      <input id="min" type="number" min="0" value={minOrder} onChange={(e) => setMinOrder(e.target.value)} className={inputClass} />
                    </Field>
                    <Field label="Maximum order (₹)" htmlFor="max">
                      <input id="max" type="number" min="0" value={maxOrder} onChange={(e) => setMaxOrder(e.target.value)} className={inputClass} />
                    </Field>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </Panel>

          <Panel title="Check an order" description="See whether COD would be offered" icon={ShoppingCart} delay={0.05}>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              <Field label="Order total (₹)" htmlFor="test" className="sm:w-48">
                <input id="test" type="number" min="0" value={testAmount} onChange={(e) => setTestAmount(e.target.value)} className={inputClass} />
              </Field>
              <div
                className={cn(
                  'flex flex-1 items-center gap-3 rounded-xl border px-4 py-3',
                  allowed ? 'border-teal-500/30 bg-teal-500/5' : 'border-rose-500/30 bg-rose-500/5'
                )}
              >
                {allowed ? <CheckCircle2 className="h-5 w-5 text-teal-600" /> : <XCircle className="h-5 w-5 text-rose-500" />}
                <div>
                  <p className="text-sm font-semibold text-foreground">{allowed ? 'COD offered' : 'COD not offered'}</p>
                  <p className="text-xs text-muted-foreground">{reason}</p>
                </div>
              </div>
            </div>
          </Panel>
        </div>

        <Panel
          title="Blocked pincodes"
          description="COD is never offered for these"
          icon={MapPin}
          className="lg:col-span-5"
          delay={0.1}
          actions={<Pill tone={blocked.length ? 'rose' : 'slate'}>{blocked.length} blocked</Pill>}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addPins();
            }}
            className="flex gap-2"
          >
            <input
              aria-label="Pincodes to block"
              value={newPin}
              onChange={(e) => setNewPin(e.target.value)}
              placeholder="Add pincodes, e.g. 800001, 735101"
              className={cn(inputClass, 'font-mono')}
            />
            <LButton type="submit" variant="secondary" disabled={!newPin.trim()}>
              <Plus className="h-3.5 w-3.5" /> Add
            </LButton>
          </form>
          <p className="mt-1.5 text-[11px] text-muted-foreground">6-digit pincodes; separate several with commas or spaces.</p>

          {blocked.length === 0 ? (
            <p className="mt-5 rounded-xl bg-muted/50 px-4 py-6 text-center text-sm text-muted-foreground">No pincodes blocked</p>
          ) : (
            <ul className="mt-4 flex flex-wrap gap-2">
              <AnimatePresence initial={false}>
                {blocked.map((p) => (
                  <motion.li
                    key={p}
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="flex items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/5 py-1 pl-3 pr-1 font-mono text-xs text-foreground"
                  >
                    {p}
                    <button
                      type="button"
                      onClick={() => setBlocked((b) => b.filter((x) => x !== p))}
                      aria-label={`Unblock ${p}`}
                      className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-rose-500/15 hover:text-rose-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </Panel>
      </div>
    </ShippingPage>
  );
}
