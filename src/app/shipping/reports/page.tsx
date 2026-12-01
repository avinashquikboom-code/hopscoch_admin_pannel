'use client';

import { DataTable, type ColumnDef } from '@/components/ui/data-table';
import { motion } from 'framer-motion';
import {
  ShippingPage,
  DataSourceNote,
  StatGrid,
  StatTile,
  Panel,
  Pill,
  LButton,
} from '@/components/shipping/shipping-ui';
import { Download, FileSpreadsheet, FileText, Truck, CheckCircle2, RotateCcw, Clock, BarChart2 } from '@/components/icons/fa-icons';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, AreaChart, Area } from 'recharts';

// Example data — this report is not connected to the server yet.
const avgDaysByMonth = [2.9, 2.7, 3.1, 2.8, 2.5, 2.4];
const monthlyData = [
  { month: 'Jan', shipped: 1820, delivered: 1690, returned: 78 },
  { month: 'Feb', shipped: 2100, delivered: 1980, returned: 62 },
  { month: 'Mar', shipped: 1950, delivered: 1840, returned: 85 },
  { month: 'Apr', shipped: 2340, delivered: 2200, returned: 91 },
  { month: 'May', shipped: 2780, delivered: 2620, returned: 105 },
  { month: 'Jun', shipped: 3120, delivered: 2950, returned: 118 },
].map((m, i) => ({ ...m, avgDays: avgDaysByMonth[i] }));

const courierPerf = [
  { name: 'Delhivery', delivered: 94, rto: 3.1, avgDays: 2.8 },
  { name: 'Blue Dart', delivered: 97, rto: 1.8, avgDays: 1.9 },
  { name: 'DTDC', delivered: 89, rto: 5.4, avgDays: 3.6 },
  { name: 'XpressBees', delivered: 91, rto: 4.2, avgDays: 2.9 },
  { name: 'Shadowfax', delivered: 88, rto: 6.1, avgDays: 3.1 },
];

type CourierRow = (typeof courierPerf)[number];

const courierColumns: ColumnDef<CourierRow>[] = [
  { accessorKey: 'name', header: 'Courier', cell: ({ row }) => <span className="font-medium text-foreground">{row.original.name}</span> },
  {
    accessorKey: 'delivered',
    header: 'Delivery rate',
    cell: ({ row }) => (
      <div className="flex items-center gap-2">
        <div className="h-1.5 w-24 overflow-hidden rounded-full bg-muted">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${row.original.delivered}%` }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="h-full rounded-full bg-teal-600"
          />
        </div>
        <span className="text-xs font-semibold tabular-nums text-foreground">{row.original.delivered}%</span>
      </div>
    ),
  },
  {
    accessorKey: 'rto',
    header: 'RTO',
    cell: ({ row }) => <Pill tone={row.original.rto < 4 ? 'teal' : 'rose'}>{row.original.rto}%</Pill>,
  },
  {
    accessorKey: 'avgDays',
    header: 'Avg. days',
    meta: { align: 'right' },
    cell: ({ row }) => <span className="tabular-nums text-muted-foreground">{row.original.avgDays}</span>,
  },
];

const tooltipStyle = { backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '0.75rem', fontSize: '12px' };

function download(content: string, mime: string, filename: string) {
  const link = document.createElement('a');
  link.setAttribute('href', encodeURI(`data:${mime};charset=utf-8,${content}`));
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export default function ShippingReportsPage() {
  const headers = ['Month', 'Shipped', 'Delivered', 'Returned'];
  const rows = monthlyData.map((d) => [d.month, d.shipped, d.delivered, d.returned]);
  const downloadCSV = () =>
    download([headers.join(','), ...rows.map((e) => e.join(','))].join('\n'), 'text/csv', 'shipping_monthly_report.csv');
  const downloadExcel = () =>
    download([headers.join('\t'), ...rows.map((e) => e.join('\t'))].join('\n'), 'text/xls', 'shipping_monthly_report.xls');

  const shipped = monthlyData.reduce((s, m) => s + m.shipped, 0);
  const delivered = monthlyData.reduce((s, m) => s + m.delivered, 0);
  const returned = monthlyData.reduce((s, m) => s + m.returned, 0);
  const latest = monthlyData[monthlyData.length - 1];
  const prev = monthlyData[monthlyData.length - 2];
  const growth = prev ? Math.round(((latest.shipped - prev.shipped) / prev.shipped) * 100) : 0;

  return (
    <ShippingPage
      title="Shipping"
      accent="Reports"
      subtitle="Delivery volume, speed and returns over the last six months."
      actions={
        <>
          <LButton variant="secondary" onClick={downloadCSV}>
            <FileText className="h-3.5 w-3.5" /> CSV
          </LButton>
          <LButton variant="secondary" onClick={downloadExcel}>
            <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
          </LButton>
          <LButton onClick={() => window.print()}>
            <Download className="h-3.5 w-3.5" /> Print / PDF
          </LButton>
        </>
      }
    >
      <DataSourceNote kind="sample" />

      <StatGrid>
        <StatTile label="Shipped" value={shipped.toLocaleString()} sub={`${growth >= 0 ? '+' : ''}${growth}% last month`} icon={Truck} tone="slate" />
        <StatTile label="Delivered" value={`${((delivered / shipped) * 100).toFixed(1)}%`} sub={`${delivered.toLocaleString()} parcels`} icon={CheckCircle2} tone="teal" delay={0.05} />
        <StatTile label="Returned" value={`${((returned / shipped) * 100).toFixed(1)}%`} sub={`${returned.toLocaleString()} parcels`} icon={RotateCcw} tone="rose" delay={0.1} />
        <StatTile label="Avg. delivery" value={`${latest.avgDays} days`} sub={`${latest.month}, ${latest.avgDays <= monthlyData[0].avgDays ? 'down' : 'up'} from ${monthlyData[0].avgDays} in ${monthlyData[0].month}`} icon={Clock} tone="cyan" delay={0.15} />
      </StatGrid>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Panel title="Monthly volume" description="Shipped, delivered and returned parcels" icon={BarChart2} className="lg:col-span-8" delay={0.1}>
          <div className="mb-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
            {[
              ['Shipped', '#0F766E'],
              ['Delivered', '#5EEAD4'],
              ['Returned', '#F43F5E'],
            ].map(([l, c]) => (
              <span key={l} className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: c }} />
                {l}
              </span>
            ))}
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ left: -10, right: 4, top: 4, bottom: 0 }} barGap={2}>
                <CartesianGrid stroke="#EEF2F6" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#64748B', fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fill: '#94A3B8', fontSize: 10 }} tickLine={false} axisLine={false} />
                <Tooltip cursor={{ fill: 'rgba(15,118,110,0.06)' }} contentStyle={tooltipStyle} />
                <Bar dataKey="shipped" name="Shipped" fill="#0F766E" radius={[4, 4, 0, 0]} animationDuration={900} />
                <Bar dataKey="delivered" name="Delivered" fill="#5EEAD4" radius={[4, 4, 0, 0]} animationDuration={900} />
                <Bar dataKey="returned" name="Returned" fill="#F43F5E" radius={[4, 4, 0, 0]} animationDuration={900} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Delivery speed" description="Average days to deliver" icon={Clock} className="lg:col-span-4" delay={0.15}>
          <p className="text-3xl font-bold tabular-nums text-foreground">
            {latest.avgDays}
            <span className="ml-1 text-sm font-medium text-muted-foreground">days</span>
          </p>
          <p className="text-xs text-muted-foreground">in {latest.month}</p>
          <div className="mt-4 h-[180px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData} margin={{ left: -20, right: 4, top: 4, bottom: 0 }}>
                <defs>
                  <linearGradient id="daysFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0F766E" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#0F766E" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#EEF2F6" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#64748B', fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis domain={[2, 4]} tick={{ fill: '#94A3B8', fontSize: 10 }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v} days`, 'Avg. delivery']} />
                <Area type="monotone" dataKey="avgDays" stroke="#0F766E" strokeWidth={2.5} fill="url(#daysFill)" animationDuration={1000} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <Panel title="Courier performance" description="Click a column to sort" icon={Truck} flush delay={0.2}>
        <DataTable columns={courierColumns} data={courierPerf} pageSize={false} initialSorting={[{ id: 'delivered', desc: true }]} />
      </Panel>
    </ShippingPage>
  );
}
