'use client';

import { useState, useEffect } from 'react';
import { Switch } from '@/components/ui/switch';
import { DataTable, type ColumnDef } from '@/components/ui/data-table';
import {
  ShippingPage,
  DataSourceNote,
  StatGrid,
  StatTile,
  Panel,
  Pill,
  LButton,
  SearchInput,
  EmptyState,
  FormSheet,
  Field,
  inputClass,
} from '@/components/shipping/shipping-ui';
import { Plus, Edit, Trash2, Globe, CheckCircle2, MapPin, XCircle } from '@/components/icons/fa-icons';

type Zone = { id: string; name: string; country: string; states: string; cities: string; pincodes: string; status: boolean };

const initialZones: Zone[] = [
  { id: '1', name: 'Zone A — Metro', country: 'India', states: 'MH, DL, KA, TN', cities: 'Mumbai, Delhi, Bangalore, Chennai', pincodes: '400001-400099, 110001-110099', status: true },
  { id: '2', name: 'Zone B — Tier 1', country: 'India', states: 'GJ, RJ, UP', cities: 'Ahmedabad, Jaipur, Lucknow', pincodes: '380001-380099, 302001-302099', status: true },
  { id: '3', name: 'Zone C — Tier 2', country: 'India', states: 'BR, JH, OR', cities: 'Patna, Ranchi, Bhubaneswar', pincodes: '800001-800099', status: true },
  { id: '4', name: 'Zone D — Remote', country: 'India', states: 'NE States, J&K', cities: 'Remote Areas', pincodes: 'Various', status: false },
  { id: '5', name: 'International — SAARC', country: 'Global', states: 'BD, LK, NP, PK', cities: 'Dhaka, Colombo, Kathmandu', pincodes: 'N/A', status: false },
];

const STORAGE_KEY = 'fciseller_shipping_zones';
const emptyForm = { name: '', country: 'India', states: '', cities: '', pincodes: '' };
const split = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);

function Chips({ value, max = 3, mono }: { value: string; max?: number; mono?: boolean }) {
  const items = split(value);
  if (!items.length) return <span className="text-xs text-muted-foreground">—</span>;
  return (
    <div className="flex max-w-[260px] flex-wrap gap-1" title={value}>
      {items.slice(0, max).map((x) => (
        <span key={x} className={`rounded-md bg-muted px-1.5 py-0.5 text-[11px] text-foreground ${mono ? 'font-mono' : ''}`}>
          {x}
        </span>
      ))}
      {items.length > max && <span className="px-1 text-[11px] text-muted-foreground">+{items.length - max}</span>}
    </div>
  );
}

export default function ShippingZonesPage() {
  const [zones, setZones] = useState<Zone[]>([]);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [editingZone, setEditingZone] = useState<Zone | null>(null);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('hopscotch_shipping_zones');
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setZones(saved ? JSON.parse(saved) : initialZones);
      if (!saved) localStorage.setItem(STORAGE_KEY, JSON.stringify(initialZones));
    } catch {
      setZones(initialZones);
    }
  }, []);

  const saveZones = (next: Zone[]) => {
    setZones(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* storage unavailable */
    }
  };

  const q = search.toLowerCase();
  const filtered = zones.filter(
    (z) => z.name.toLowerCase().includes(q) || z.country.toLowerCase().includes(q) || z.cities.toLowerCase().includes(q)
  );

  const openCreate = () => {
    setEditingZone(null);
    setForm(emptyForm);
    setOpen(true);
  };
  const startEdit = (z: Zone) => {
    setEditingZone(z);
    setForm({ name: z.name, country: z.country, states: z.states, cities: z.cities, pincodes: z.pincodes });
    setOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingZone) saveZones(zones.map((z) => (z.id === editingZone.id ? { ...z, ...form } : z)));
    else saveZones([...zones, { id: String(Date.now()), ...form, status: true }]);
    setEditingZone(null);
    setForm(emptyForm);
    setOpen(false);
  };

  const handleToggle = (id: string) => saveZones(zones.map((z) => (z.id === id ? { ...z, status: !z.status } : z)));
  const handleDelete = (z: Zone) => {
    if (confirm(`Delete "${z.name}"?`)) saveZones(zones.filter((x) => x.id !== z.id));
  };

  const columns: ColumnDef<Zone>[] = [
    {
      accessorKey: 'name',
      header: 'Zone',
      cell: ({ row }) => (
        <div className="flex items-center gap-2.5">
          <span className="rounded-lg bg-teal-500/10 p-2 text-teal-700 dark:text-teal-300">
            <Globe className="h-3.5 w-3.5" />
          </span>
          <div>
            <p className="font-medium text-foreground">{row.original.name}</p>
            <p className="text-[11px] text-muted-foreground">{row.original.country}</p>
          </div>
        </div>
      ),
    },
    { accessorKey: 'states', header: 'States', enableSorting: false, cell: ({ row }) => <Chips value={row.original.states} max={4} /> },
    { accessorKey: 'cities', header: 'Cities', enableSorting: false, cell: ({ row }) => <Chips value={row.original.cities} /> },
    { accessorKey: 'pincodes', header: 'Pincodes', enableSorting: false, cell: ({ row }) => <Chips value={row.original.pincodes} max={2} mono /> },
    {
      accessorKey: 'status',
      header: 'Active',
      meta: { align: 'center' },
      cell: ({ row }) => (
        <Switch checked={row.original.status} onCheckedChange={() => handleToggle(row.original.id)} aria-label={`Enable ${row.original.name}`} />
      ),
    },
    {
      id: 'actions',
      header: '',
      meta: { align: 'right' },
      cell: ({ row }) => (
        <div className="flex justify-end gap-1">
          <LButton size="sm" variant="ghost" onClick={() => startEdit(row.original)} aria-label={`Edit ${row.original.name}`}>
            <Edit className="h-3.5 w-3.5" />
          </LButton>
          <LButton
            size="sm"
            variant="ghost"
            onClick={() => handleDelete(row.original)}
            aria-label={`Delete ${row.original.name}`}
            className="text-rose-500 hover:bg-rose-500/10 hover:text-rose-600"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </LButton>
        </div>
      ),
    },
  ];

  const active = zones.filter((z) => z.status).length;
  const domestic = zones.filter((z) => z.country === 'India').length;

  const fields: { key: keyof typeof emptyForm; label: string; placeholder: string; hint?: string; required?: boolean }[] = [
    { key: 'name', label: 'Zone name', placeholder: 'e.g. Zone A — Metro', required: true },
    { key: 'country', label: 'Country', placeholder: 'e.g. India' },
    { key: 'states', label: 'States / regions', placeholder: 'e.g. MH, DL, KA', hint: 'Separate with commas' },
    { key: 'cities', label: 'Cities', placeholder: 'e.g. Mumbai, Delhi', hint: 'Separate with commas' },
    { key: 'pincodes', label: 'Pincodes', placeholder: 'e.g. 400001-400099', hint: 'Single codes or ranges, separated by commas' },
  ];

  return (
    <ShippingPage
      title="Shipping"
      accent="Zones"
      subtitle="Group regions together so they can share delivery rates."
      actions={
        <LButton onClick={openCreate}>
          <Plus className="h-3.5 w-3.5" /> Add zone
        </LButton>
      }
    >
      <DataSourceNote kind="browser" />

      <StatGrid>
        <StatTile label="Zones" value={zones.length} sub="Configured" icon={Globe} tone="slate" />
        <StatTile label="Active" value={active} sub="Currently in use" icon={CheckCircle2} tone="teal" delay={0.05} />
        <StatTile label="Inactive" value={zones.length - active} sub="Turned off" icon={XCircle} tone="rose" delay={0.1} />
        <StatTile label="Domestic" value={domestic} sub={`${zones.length - domestic} international`} icon={MapPin} tone="cyan" delay={0.15} />
      </StatGrid>

      <Panel
        title="All zones"
        icon={Globe}
        flush
        delay={0.1}
        actions={<SearchInput value={search} onChange={setSearch} placeholder="Search zones or cities…" />}
      >
        <DataTable
          columns={columns}
          data={filtered}
          pageSize={10}
          noun="zones"
          getRowId={(z) => z.id}
          rowClassName={(z) => (z.status ? undefined : 'opacity-60')}
          empty={<EmptyState icon={Globe} title={search ? 'No matching zones' : 'No zones yet'} />}
        />
      </Panel>

      <FormSheet
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) setEditingZone(null);
        }}
        title={editingZone ? 'Edit zone' : 'New zone'}
        description="Regions that share delivery rates"
        icon={Globe}
        formId="zone-form"
        submitLabel={editingZone ? 'Save changes' : 'Add zone'}
      >
        <form id="zone-form" onSubmit={handleSubmit} className="space-y-5">
          {fields.map((f) => (
            <Field key={f.key} label={f.label} htmlFor={f.key} hint={f.hint}>
              <input
                id={f.key}
                required={f.required}
                value={form[f.key]}
                onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                placeholder={f.placeholder}
                className={inputClass}
              />
            </Field>
          ))}
          {split(form.states).length > 0 && (
            <div className="flex flex-wrap gap-1">
              {split(form.states).map((s) => (
                <Pill key={s} tone="teal">
                  {s}
                </Pill>
              ))}
            </div>
          )}
        </form>
      </FormSheet>
    </ShippingPage>
  );
}
