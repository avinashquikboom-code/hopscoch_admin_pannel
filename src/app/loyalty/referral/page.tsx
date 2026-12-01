'use client';
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useState, useEffect, useMemo } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  ColumnDef,
  SortingState,
} from '@tanstack/react-table';
import { API_BASE } from '@/lib/api';
import {
  LoyaltyPage,
  Panel,
  StatTile,
  StatGrid,
  DataTable,
  SortHeader,
  SearchInput,
  EmptyState,
  Initial,
  Pill,
  LButton,
  customerName,
  shortDate,
  pts,
} from '@/components/loyalty/loyalty-ui';
import { Users, Share2, Award, UserCheck, TrendingUp, Gift, RefreshCcw } from '@/components/icons/fa-icons';

export default function ReferralAdminPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');

  const fetchReferralStats = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/loyalty/referrals`, {
        headers: {
          Authorization: `Bearer ${
            localStorage.getItem('auth_token') || localStorage.getItem('token') || localStorage.getItem('admin_token') || ''
          }`,
        },
      });
      const json = await res.json();
      if (json.success) setData(json.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReferralStats();
  }, []);

  const referrals: any[] = data?.referrals || [];

  const columns = useMemo<ColumnDef<any>[]>(
    () => [
      {
        id: 'referee',
        accessorFn: (row) => customerName(row.referee) || '',
        header: ({ column }) => <SortHeader column={column} label="Customer" />,
        cell: ({ row }) => {
          const r = row.original;
          const name = customerName(r.referee) || 'Unknown';
          return (
            <div className="flex items-center gap-3">
              <Initial name={name} tone="cyan" />
              <div className="min-w-0">
                <p className="truncate font-medium text-foreground">{name}</p>
                {r.referee?.email && <p className="truncate text-[11px] text-muted-foreground">{r.referee.email}</p>}
              </div>
            </div>
          );
        },
      },
      {
        id: 'referralCode',
        accessorFn: (row) => row.referralCode || '',
        header: 'Code used',
        cell: ({ row }) =>
          row.original.referralCode ? (
            <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-xs font-semibold text-foreground">
              {row.original.referralCode}
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">—</span>
          ),
      },
      {
        accessorKey: 'pointsEarned',
        header: ({ column }) => <SortHeader column={column} label="Points awarded" />,
        cell: ({ row }) => <Pill tone="amber">+{pts(row.original.pointsEarned)}</Pill>,
      },
      {
        accessorKey: 'createdAt',
        header: ({ column }) => <SortHeader column={column} label="Joined" />,
        cell: ({ row }) => <span className="text-xs text-muted-foreground">{shortDate(row.original.createdAt)}</span>,
      },
    ],
    []
  );

  const table = useReactTable({
    data: referrals,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 10 } },
  });

  const totalReferrals = Number(data?.totalReferrals ?? referrals.length);
  const totalPoints = Number(data?.totalEarnedPoints || 0);
  const avg = referrals.length ? Math.round(totalPoints / referrals.length) : 0;

  return (
    <LoyaltyPage
      title="Referral"
      accent="Program"
      subtitle="Customers who joined through an invite, and the points awarded for them."
      actions={
        <LButton variant="secondary" onClick={fetchReferralStats} disabled={loading}>
          <RefreshCcw className={loading ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} /> Refresh
        </LButton>
      }
    >
      <StatGrid>
        <StatTile
          label="Referral code"
          value={data?.referralCode || '—'}
          sub="Code tied to this account"
          icon={Share2}
          tone="cyan"
          loading={loading}
          mono
        />
        <StatTile label="Referrals" value={totalReferrals.toLocaleString()} sub="Accounts created via a referral" icon={Users} tone="teal" loading={loading} delay={0.05} />
        <StatTile label="Points awarded" value={pts(totalPoints)} sub="Total referral rewards" icon={Award} tone="amber" loading={loading} delay={0.1} />
        <StatTile label="Avg. per referral" value={pts(avg)} sub="Points per successful referral" icon={TrendingUp} tone="slate" loading={loading} delay={0.15} />
      </StatGrid>

      <Panel
        title="Referral activity"
        description="Every account created with a referral code"
        icon={UserCheck}
        flush
        delay={0.1}
        actions={<SearchInput value={globalFilter} onChange={setGlobalFilter} placeholder="Search customers…" />}
      >
        <DataTable
          table={table}
          loading={loading}
          noun="referrals"
          empty={<EmptyState icon={Gift} title={globalFilter ? 'No matching referrals' : 'No referrals yet'} />}
        />
      </Panel>
    </LoyaltyPage>
  );
}
