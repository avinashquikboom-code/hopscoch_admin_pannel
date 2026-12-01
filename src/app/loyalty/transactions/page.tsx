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
import { cn } from '@/lib/utils';
import {
  LoyaltyPage,
  Panel,
  StatTile,
  StatGrid,
  DataTable,
  SortHeader,
  SearchInput,
  EmptyState,
  Pill,
  LButton,
  inr,
  dateTime,
} from '@/components/loyalty/loyalty-ui';
import { RefreshCcw, Wallet, Award, Receipt, ArrowUpRight, ArrowDownRight, Coins } from '@/components/icons/fa-icons';

const prettyType = (t?: string) => (t ? t.replace(/_/g, ' ').toLowerCase() : '—');

function Amount({ value, unit }: { value: number; unit: 'money' | 'points' }) {
  const pos = value >= 0;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 font-semibold tabular-nums',
        pos ? 'text-teal-700 dark:text-teal-300' : 'text-rose-600 dark:text-rose-300'
      )}
    >
      {pos ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
      {pos ? '+' : '−'}
      {unit === 'money' ? inr(Math.abs(value)) : `${Math.abs(value).toLocaleString()} pts`}
    </span>
  );
}

export default function MasterTransactionsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'wallet' | 'points'>('wallet');
  const [walletSorting, setWalletSorting] = useState<SortingState>([]);
  const [walletFilter, setWalletFilter] = useState('');
  const [pointsSorting, setPointsSorting] = useState<SortingState>([]);
  const [pointsFilter, setPointsFilter] = useState('');

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/loyalty/transactions`, {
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
    fetchTransactions();
  }, []);

  const walletTxns: any[] = data?.wallet?.transactions || [];
  const pointsTxns: any[] = data?.points?.transactions || [];

  const walletIn = walletTxns.filter((t) => Number(t.amount) > 0);
  const walletOut = walletTxns.filter((t) => Number(t.amount) < 0);
  const pointsIn = pointsTxns.filter((t) => Number(t.points) > 0);
  const pointsOut = pointsTxns.filter((t) => Number(t.points) < 0);
  const sum = (arr: any[], key: string) => arr.reduce((s, t) => s + Math.abs(Number(t[key])), 0);

  const walletColumns = useMemo<ColumnDef<any>[]>(
    () => [
      {
        accessorKey: 'createdAt',
        header: ({ column }) => <SortHeader column={column} label="When" />,
        cell: ({ row }) => <span className="text-xs text-muted-foreground">{dateTime(row.original.createdAt)}</span>,
      },
      {
        accessorKey: 'type',
        header: ({ column }) => <SortHeader column={column} label="Type" />,
        cell: ({ row }) => (
          <Pill tone={Number(row.original.amount) >= 0 ? 'teal' : 'rose'} className="capitalize">
            {prettyType(row.original.type)}
          </Pill>
        ),
      },
      {
        id: 'description',
        accessorFn: (row) => row.description || row.referenceId || '',
        header: 'Note',
        cell: ({ row }) => (
          <span className="block max-w-[320px] truncate text-xs text-muted-foreground">
            {row.original.description || row.original.referenceId || '—'}
          </span>
        ),
      },
      {
        accessorKey: 'amount',
        header: ({ column }) => <SortHeader column={column} label="Amount" />,
        cell: ({ row }) => <Amount value={Number(row.original.amount)} unit="money" />,
      },
    ],
    []
  );

  const pointsColumns = useMemo<ColumnDef<any>[]>(
    () => [
      {
        accessorKey: 'createdAt',
        header: ({ column }) => <SortHeader column={column} label="When" />,
        cell: ({ row }) => <span className="text-xs text-muted-foreground">{dateTime(row.original.createdAt)}</span>,
      },
      {
        accessorKey: 'type',
        header: ({ column }) => <SortHeader column={column} label="Event" />,
        cell: ({ row }) => (
          <Pill tone={Number(row.original.points) >= 0 ? 'amber' : 'rose'} className="capitalize">
            {prettyType(row.original.type)}
          </Pill>
        ),
      },
      {
        id: 'reason',
        accessorFn: (row) => row.reason || (row.orderId ? `Order #${row.orderId}` : ''),
        header: 'Reason',
        cell: ({ row }) => (
          <span className="block max-w-[320px] truncate text-xs text-muted-foreground">
            {row.original.reason || (row.original.orderId ? `Order #${row.original.orderId}` : '—')}
          </span>
        ),
      },
      {
        accessorKey: 'points',
        header: ({ column }) => <SortHeader column={column} label="Points" />,
        cell: ({ row }) => <Amount value={Number(row.original.points)} unit="points" />,
      },
    ],
    []
  );

  const walletTable = useReactTable({
    data: walletTxns,
    columns: walletColumns,
    state: { sorting: walletSorting, globalFilter: walletFilter },
    onSortingChange: setWalletSorting,
    onGlobalFilterChange: setWalletFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 20 } },
  });

  const pointsTable = useReactTable({
    data: pointsTxns,
    columns: pointsColumns,
    state: { sorting: pointsSorting, globalFilter: pointsFilter },
    onSortingChange: setPointsSorting,
    onGlobalFilterChange: setPointsFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 20 } },
  });

  const isWallet = tab === 'wallet';

  return (
    <LoyaltyPage
      title="Loyalty"
      accent="Ledger"
      subtitle="Every wallet and points movement. Click a column to sort."
      actions={
        <LButton variant="secondary" onClick={fetchTransactions} disabled={loading}>
          <RefreshCcw className={loading ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} /> Refresh
        </LButton>
      }
    >
      <StatGrid>
        <StatTile label="Wallet credits" value={inr(sum(walletIn, 'amount'))} sub={`${walletIn.length} transactions`} icon={Wallet} tone="teal" loading={loading} />
        <StatTile label="Wallet debits" value={inr(sum(walletOut, 'amount'))} sub={`${walletOut.length} transactions`} icon={ArrowDownRight} tone="rose" loading={loading} delay={0.05} />
        <StatTile label="Points added" value={`${sum(pointsIn, 'points').toLocaleString()} pts`} sub={`${pointsIn.length} transactions`} icon={Coins} tone="amber" loading={loading} delay={0.1} />
        <StatTile label="Points used" value={`${sum(pointsOut, 'points').toLocaleString()} pts`} sub={`${pointsOut.length} transactions`} icon={Award} tone="slate" loading={loading} delay={0.15} />
      </StatGrid>

      <Panel
        flush
        delay={0.1}
        title={isWallet ? 'Wallet transactions' : 'Points transactions'}
        icon={Receipt}
        actions={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <div role="tablist" aria-label="Ledger type" className="inline-flex rounded-full bg-muted p-1 text-xs">
              {(
                [
                  ['wallet', 'Wallet', walletTxns.length],
                  ['points', 'Points', pointsTxns.length],
                ] as const
              ).map(([key, label, count]) => (
                <button
                  key={key}
                  role="tab"
                  aria-selected={tab === key}
                  onClick={() => setTab(key)}
                  className={cn(
                    'flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 font-semibold transition-all',
                    tab === key ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {label}
                  <span className="rounded-full bg-muted px-1.5 text-[10px] tabular-nums">{count}</span>
                </button>
              ))}
            </div>
            {isWallet ? (
              <SearchInput value={walletFilter} onChange={setWalletFilter} placeholder="Search wallet…" />
            ) : (
              <SearchInput value={pointsFilter} onChange={setPointsFilter} placeholder="Search points…" />
            )}
          </div>
        }
      >
        {isWallet ? (
          <DataTable
            key="wallet"
            table={walletTable}
            loading={loading}
            noun="transactions"
            pageSizes={[20, 50, 100]}
            empty={<EmptyState icon={Wallet} title="No wallet transactions" />}
          />
        ) : (
          <DataTable
            key="points"
            table={pointsTable}
            loading={loading}
            noun="transactions"
            pageSizes={[20, 50, 100]}
            empty={<EmptyState icon={Coins} title="No points transactions" />}
          />
        )}
      </Panel>
    </LoyaltyPage>
  );
}
