'use client';

import { useState } from 'react';
import { Switch } from '@/components/ui/switch';
import { DataTable, type ColumnDef } from '@/components/ui/data-table';
import { cn } from '@/lib/utils';
import {
  ShippingPage,
  DataSourceNote,
  StatGrid,
  StatTile,
  Panel,
  LButton,
  SearchInput,
  EmptyState,
  FormSheet,
  FormSection,
  Field,
  ToggleRow,
  inputClass,
  type Message,
} from '@/components/shipping/shipping-ui';
import { MapPin, CheckCircle2, XCircle, Trash2, Edit, Banknote, Zap, Plus } from '@/components/icons/fa-icons';

interface PincodeItem {
  pin: string;
  city: string;
  state: string;
  cod: boolean;
  express: boolean;
  active: boolean;
}

// Example data — not connected to the server yet.
const initialPincodes: PincodeItem[] = [
  { pin: '400001', city: 'Mumbai', state: 'MH', cod: true, express: true, active: true },
  { pin: '400002', city: 'Mumbai', state: 'MH', cod: true, express: true, active: true },
  { pin: '110001', city: 'New Delhi', state: 'DL', cod: true, express: true, active: true },
  { pin: '560001', city: 'Bangalore', state: 'KA', cod: true, express: false, active: true },
  { pin: '600001', city: 'Chennai', state: 'TN', cod: true, express: false, active: true },
  { pin: '500001', city: 'Hyderabad', state: 'TS', cod: false, express: false, active: true },
  { pin: '700001', city: 'Kolkata', state: 'WB', cod: true, express: false, active: true },
  { pin: '302001', city: 'Jaipur', state: 'RJ', cod: true, express: false, active: false },
  { pin: '380001', city: 'Ahmedabad', state: 'GJ', cod: true, express: true, active: true },
  { pin: '800001', city: 'Patna', state: 'BR', cod: false, express: false, active: false },
];

const Yes = ({ val, label }: { val: boolean; label: string }) =>
  val ? (
    <CheckCircle2 className="mx-auto h-4 w-4 text-emerald-500" aria-label={`${label}: yes`} />
  ) : (
    <XCircle className="mx-auto h-4 w-4 text-muted-foreground/40" aria-label={`${label}: no`} />
  );

const emptyForm = { pin: '', city: '', state: '', cod: true, express: false, active: true };

export default function PincodePage() {
  const [pincodesList, setPincodesList] = useState<PincodeItem[]>(initialPincodes);
  const [search, setSearch] = useState('');
  const [filterActive, setFilterActive] = useState<'all' | 'active' | 'inactive'>('all');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<PincodeItem | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState<Message>(null);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setMessage(null);
    setOpen(true);
  };
  const openEdit = (p: PincodeItem) => {
    setEditing(p);
    setForm({ ...p });
    setMessage(null);
    setOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(form.pin)) {
      setMessage({ type: 'error', text: 'Enter a 6-digit pincode.' });
      return;
    }
    if (editing) {
      setPincodesList((prev) => prev.map((p) => (p.pin === editing.pin ? { ...form, pin: p.pin } : p)));
    } else {
      if (pincodesList.some((p) => p.pin === form.pin)) {
        setMessage({ type: 'error', text: `Pincode ${form.pin} is already in the list.` });
        return;
      }
      setPincodesList((prev) => [...prev, { ...form }]);
    }
    setOpen(false);
  };

  const remove = (p: PincodeItem) => {
    if (confirm(`Remove pincode ${p.pin}?`)) setPincodesList((prev) => prev.filter((x) => x.pin !== p.pin));
  };
  const toggleActive = (pin: string) => setPincodesList((prev) => prev.map((p) => (p.pin === pin ? { ...p, active: !p.active } : p)));

  const q = search.trim().toLowerCase();
  const filtered = pincodesList.filter((p) => {
    const matchSearch = !q || p.pin.includes(q) || p.city.toLowerCase().includes(q) || p.state.toLowerCase().includes(q);
    const matchFilter = filterActive === 'all' || (filterActive === 'active' ? p.active : !p.active);
    return matchSearch && matchFilter;
  });

  const columns: ColumnDef<PincodeItem>[] = [
    {
      accessorKey: 'pin',
      header: 'Pincode',
      cell: ({ row }) => <span className="font-mono text-sm font-semibold text-foreground">{row.original.pin}</span>,
    },
    {
      accessorKey: 'city',
      header: 'City',
      cell: ({ row }) => (
        <div>
          <p className="text-sm font-medium text-foreground">{row.original.city}</p>
          <p className="text-[11px] text-muted-foreground">{row.original.state}</p>
        </div>
      ),
    },
    { accessorKey: 'cod', header: 'COD', meta: { align: 'center' }, cell: ({ row }) => <Yes val={row.original.cod} label="COD" /> },
    { accessorKey: 'express', header: 'Express', meta: { align: 'center' }, cell: ({ row }) => <Yes val={row.original.express} label="Express" /> },
    {
      accessorKey: 'active',
      header: 'Serviceable',
      meta: { align: 'center' },
      cell: ({ row }) => (
        <Switch checked={row.original.active} onCheckedChange={() => toggleActive(row.original.pin)} aria-label={`Serviceable ${row.original.pin}`} />
      ),
    },
    {
      id: 'actions',
      header: '',
      meta: { align: 'right' },
      cell: ({ row }) => (
        <div className="flex justify-end gap-1">
          <LButton size="sm" variant="ghost" onClick={() => openEdit(row.original)} aria-label={`Edit ${row.original.pin}`}>
            <Edit className="h-3.5 w-3.5" />
          </LButton>
          <LButton
            size="sm"
            variant="ghost"
            onClick={() => remove(row.original)}
            aria-label={`Remove ${row.original.pin}`}
            className="text-rose-500 hover:bg-rose-500/10 hover:text-rose-600"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </LButton>
        </div>
      ),
    },
  ];

  const total = pincodesList.length;
  const activeN = pincodesList.filter((p) => p.active).length;
  const codN = pincodesList.filter((p) => p.cod).length;
  const expressN = pincodesList.filter((p) => p.express).length;
  const pct = (n: number) => (total ? `${Math.round((n / total) * 100)}% of pincodes` : '—');

  return (
    <ShippingPage
      title="Pincode"
      accent="Serviceability"
      subtitle="Which pincodes you deliver to, and whether COD and express are available there."
      actions={
        <LButton onClick={openCreate}>
          <Plus className="h-3.5 w-3.5" /> Add pincode
        </LButton>
      }
    >
      <DataSourceNote kind="sample" />

      <StatGrid>
        <StatTile label="Pincodes" value={total} sub="In the list" icon={MapPin} tone="slate" />
        <StatTile label="Serviceable" value={activeN} sub={pct(activeN)} icon={CheckCircle2} tone="teal" delay={0.05} />
        <StatTile label="COD available" value={codN} sub={pct(codN)} icon={Banknote} tone="amber" delay={0.1} />
        <StatTile label="Express available" value={expressN} sub={pct(expressN)} icon={Zap} tone="cyan" delay={0.15} />
      </StatGrid>

      <Panel
        title="Pincodes"
        icon={MapPin}
        flush
        delay={0.1}
        actions={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <div role="tablist" aria-label="Filter" className="inline-flex rounded-full bg-muted p-1 text-xs">
              {(['all', 'active', 'inactive'] as const).map((f) => (
                <button
                  key={f}
                  role="tab"
                  aria-selected={filterActive === f}
                  onClick={() => setFilterActive(f)}
                  className={cn(
                    'cursor-pointer rounded-full px-3 py-1 font-semibold capitalize transition-all',
                    filterActive === f ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {f === 'active' ? 'Serviceable' : f === 'inactive' ? 'Not serviceable' : 'All'}
                </button>
              ))}
            </div>
            <SearchInput value={search} onChange={setSearch} placeholder="Pincode, city or state…" />
          </div>
        }
      >
        <DataTable
          columns={columns}
          data={filtered}
          pageSize={10}
          noun="pincodes"
          getRowId={(p) => p.pin}
          rowClassName={(p) => (p.active ? undefined : 'opacity-60')}
          empty={<EmptyState icon={MapPin} title="No matching pincodes" />}
        />
      </Panel>

      <FormSheet
        open={open}
        onOpenChange={setOpen}
        title={editing ? `Edit ${editing.pin}` : 'Add pincode'}
        description={editing ? `${editing.city}, ${editing.state}` : 'Add a pincode you deliver to'}
        icon={MapPin}
        formId="pincode-form"
        submitLabel={editing ? 'Save changes' : 'Add pincode'}
        message={message}
      >
        <form id="pincode-form" onSubmit={handleSubmit} className="space-y-6">
          <FormSection title="Location" icon={MapPin}>
            <Field label="Pincode" htmlFor="pin" hint={editing ? 'Pincode can’t be changed' : '6 digits'}>
              <input
                id="pin"
                required
                inputMode="numeric"
                maxLength={6}
                disabled={!!editing}
                value={form.pin}
                onChange={(e) => setForm({ ...form, pin: e.target.value.replace(/\D/g, '') })}
                placeholder="400001"
                className={cn(inputClass, 'font-mono disabled:opacity-60')}
              />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="City" htmlFor="city">
                <input id="city" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Mumbai" className={inputClass} />
              </Field>
              <Field label="State" htmlFor="state">
                <input id="state" required value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value.toUpperCase() })} placeholder="MH" className={inputClass} />
              </Field>
            </div>
          </FormSection>
          <FormSection title="Availability" icon={CheckCircle2}>
            <ToggleRow label="Serviceable" description="We deliver to this pincode" checked={form.active} onChange={(v) => setForm({ ...form, active: v })} />
            <ToggleRow label="Cash on delivery" description="Customers here can pay on delivery" checked={form.cod} onChange={(v) => setForm({ ...form, cod: v })} />
            <ToggleRow label="Express delivery" description="1–2 day delivery available" checked={form.express} onChange={(v) => setForm({ ...form, express: v })} />
          </FormSection>
        </form>
      </FormSheet>
    </ShippingPage>
  );
}
