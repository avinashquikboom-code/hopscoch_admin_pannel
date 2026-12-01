'use client';
/* eslint-disable @typescript-eslint/no-explicit-any, react-hooks/set-state-in-effect */

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { API_BASE } from '@/lib/api';
import {
  LoyaltyPage,
  LButton,
  StatTile,
  StatGrid,
  Panel,
  Pill,
  Initial,
  EmptyState,
  inr,
  pts,
} from '@/components/loyalty/loyalty-ui';
import {
  Wallet,
  Award,
  RefreshCcw,
  Users,
  Package,
  FolderTree,
  Coins,
  Sliders,
  ChevronRight,
  Gift,
  Flame,
  Percent,
  Globe,
} from '@/components/icons/fa-icons';

const authHeader = () => ({
  Authorization: `Bearer ${
    localStorage.getItem('auth_token') || localStorage.getItem('token') || localStorage.getItem('admin_token') || ''
  }`,
});

export default function LoyaltyDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [rate, setRate] = useState(0.01);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const [analytics, rules] = await Promise.allSettled([
        fetch(`${API_BASE}/loyalty/admin/analytics`, { headers: authHeader() }).then((r) => r.json()),
        fetch(`${API_BASE}/loyalty/rules`, { headers: authHeader() }).then((r) => r.json()),
      ]);
      if (analytics.status === 'fulfilled' && analytics.value?.success) setData(analytics.value.data);
      if (rules.status === 'fulfilled' && rules.value?.success && rules.value.data?.rewardConversionRate) {
        setRate(Number(rules.value.data.rewardConversionRate));
      }
    } catch (error) {
      console.error('Failed to fetch loyalty analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const issued = Number(data?.totalPointsIssued || 0);
  const redeemed = Number(data?.totalPointsRedeemed || 0);
  const outstanding = Math.max(issued - redeemed, 0);
  const redemptionRate = issued > 0 ? (redeemed / issued) * 100 : 0;

  const donut =
    issued > 0
      ? [
          { name: 'Redeemed', value: redeemed, color: '#0F766E' },
          { name: 'Unredeemed', value: outstanding, color: '#F59E0B' },
        ]
      : [{ name: 'None', value: 1, color: '#E2E8F0' }];

  const quickActions = [
    { href: '/loyalty/points', label: 'Adjust customer points', icon: Coins },
    { href: '/loyalty/wallet', label: 'Credit or debit a wallet', icon: Wallet },
    { href: '/loyalty/cashback', label: 'Issue cashback', icon: Percent },
    { href: '/loyalty/gift-cards', label: 'Generate a gift card', icon: Gift },
    { href: '/loyalty/campaigns', label: 'Create a campaign', icon: Flame },
  ];

  const priority = [
    { tier: '1', label: 'Product rule', hint: 'Set per product', href: '/loyalty/product-rewards', icon: Package },
    { tier: '2', label: 'Category rule', hint: 'Applies to a whole category', href: '/loyalty/category-rewards', icon: FolderTree },
    { tier: '3', label: 'Global rule', hint: 'Default for everything else', href: '/loyalty/rules', icon: Globe },
  ];

  return (
    <LoyaltyPage
      title="Loyalty &"
      accent="Rewards"
      badge="Loyalty & Rewards"
      subtitle="Points, wallets, referrals and campaigns at a glance."
      actions={
        <>
          <LButton variant="secondary" onClick={fetchAnalytics} disabled={loading}>
            <RefreshCcw className={loading ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} />
            Refresh
          </LButton>
          <Link href="/loyalty/rules">
            <LButton>
              <Sliders className="h-3.5 w-3.5" /> Reward rules
            </LButton>
          </Link>
        </>
      }
    >
      <StatGrid>
        <StatTile label="Points issued" value={pts(issued)} sub="Lifetime, all customers" icon={Coins} tone="amber" loading={loading} />
        <StatTile
          label="Points redeemed"
          value={pts(redeemed)}
          sub={`≈ ${inr(redeemed * rate)} in discounts`}
          icon={Award}
          tone="teal"
          loading={loading}
          delay={0.05}
        />
        <StatTile
          label="Wallet balances"
          value={inr(data?.totalWalletBalance)}
          sub={`${Number(data?.activeWalletsCount || 0).toLocaleString()} active wallets`}
          icon={Wallet}
          tone="emerald"
          loading={loading}
          delay={0.1}
        />
        <StatTile
          label="Referrals"
          value={Number(data?.totalReferralsCount || 0).toLocaleString()}
          sub="Customers who joined via a referral"
          icon={Users}
          tone="cyan"
          loading={loading}
          delay={0.15}
        />
      </StatGrid>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Points economy */}
        <Panel title="Points economy" description="How much of what was issued has been used" className="lg:col-span-7" delay={0.1}>
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <div className="relative h-[190px] w-[190px] shrink-0">
              {loading ? (
                <div className="h-full w-full animate-pulse rounded-full bg-muted" />
              ) : (
                <>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={donut}
                        dataKey="value"
                        innerRadius={62}
                        outerRadius={88}
                        startAngle={90}
                        endAngle={-270}
                        paddingAngle={issued > 0 && redeemed > 0 && outstanding > 0 ? 3 : 0}
                        cornerRadius={6}
                        stroke="none"
                        animationBegin={150}
                        animationDuration={1100}
                        animationEasing="ease-out"
                      >
                        {donut.map((d) => (
                          <Cell key={d.name} fill={d.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-bold text-foreground tabular-nums">{redemptionRate.toFixed(1)}%</span>
                    <span className="text-[11px] text-muted-foreground">redeemed</span>
                  </div>
                </>
              )}
            </div>

            <dl className="w-full flex-1 space-y-3">
              {[
                { label: 'Issued', value: issued, color: 'bg-slate-300 dark:bg-slate-600' },
                { label: 'Redeemed', value: redeemed, color: 'bg-teal-700' },
                { label: 'Unredeemed (outstanding)', value: outstanding, color: 'bg-amber-500' },
              ].map((r) => (
                <div key={r.label} className="flex items-center justify-between gap-3 rounded-xl border border-border/60 px-3 py-2.5">
                  <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span className={`h-2.5 w-2.5 rounded-full ${r.color}`} />
                    {r.label}
                  </dt>
                  <dd className="text-sm font-semibold text-foreground tabular-nums">{loading ? '—' : pts(r.value)}</dd>
                </div>
              ))}
              <p className="text-[11px] text-muted-foreground">
                Outstanding points are worth about{' '}
                <span className="font-semibold text-foreground">{inr(outstanding * rate)}</span> at the current rate.
              </p>
            </dl>
          </div>
        </Panel>

        {/* Quick actions */}
        <Panel title="Quick actions" className="lg:col-span-5" delay={0.15} flush>
          <ul className="divide-y divide-border/50">
            {quickActions.map((a) => (
              <li key={a.href}>
                <Link href={a.href} className="group flex items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/40">
                  <span className="rounded-lg border border-teal-500/20 bg-teal-500/10 p-2 text-teal-700 dark:text-teal-300">
                    <a.icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="flex-1 text-sm font-medium text-foreground">{a.label}</span>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-teal-700" />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      {/* Rule priority explainer */}
      <Panel title="Which reward rule applies?" description="When a customer buys something, the first matching rule wins" delay={0.2}>
        <ol className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {priority.map((p, i) => (
            <motion.li
              key={p.tier}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.25 + i * 0.08 }}
            >
              <Link
                href={p.href}
                className="group flex h-full items-center gap-3 rounded-xl border border-border/60 p-3.5 transition-colors hover:border-teal-600/40 hover:bg-muted/30"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white">
                  {p.tier}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                    <p.icon className="h-3.5 w-3.5 text-muted-foreground" />
                    {p.label}
                  </p>
                  <p className="text-xs text-muted-foreground">{p.hint}</p>
                </div>
                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-teal-700" />
              </Link>
            </motion.li>
          ))}
        </ol>
      </Panel>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel
          title="Products with custom rules"
          description="Products that override the default reward"
          icon={Package}
          flush
          delay={0.25}
          actions={
            <Link href="/loyalty/product-rewards" className="inline-flex items-center gap-0.5 text-xs font-semibold text-teal-700 hover:text-teal-800 dark:text-teal-300">
              View all <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          {loading ? (
            <div className="space-y-2 p-5">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-10 animate-pulse rounded-lg bg-muted" />
              ))}
            </div>
          ) : data?.topRewardProducts?.length ? (
            <ul className="divide-y divide-border/50">
              {data.topRewardProducts.map((p: any) => (
                <li key={p.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{inr(p.basePrice, 0)}</p>
                  </div>
                  <div className="text-right">
                    <Pill tone="amber">Earn {pts(p.rewardPoints)}</Pill>
                    <p className="mt-1 text-[11px] text-muted-foreground">Max redeem {pts(p.maxRedeemablePoints)}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={Package} title="No product rules yet" hint="All products are using category or global rules." />
          )}
        </Panel>

        <Panel
          title="Top customers"
          description="Highest points and wallet balances"
          icon={Users}
          flush
          delay={0.3}
          actions={
            <Link href="/loyalty/transactions" className="inline-flex items-center gap-0.5 text-xs font-semibold text-teal-700 hover:text-teal-800 dark:text-teal-300">
              Ledger <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          {loading ? (
            <div className="space-y-2 p-5">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-10 animate-pulse rounded-lg bg-muted" />
              ))}
            </div>
          ) : data?.topCustomers?.length ? (
            <ul className="divide-y divide-border/50">
              {data.topCustomers.map((c: any) => (
                <li key={c.id} className="flex items-center gap-3 px-5 py-3">
                  <Initial name={c.name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{c.name || 'Customer'}</p>
                    <p className="truncate text-xs text-muted-foreground">{c.email}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-foreground tabular-nums">{pts(c.rewardPointsBalance)}</p>
                    <p className="text-[11px] text-muted-foreground tabular-nums">Wallet {inr(c.walletBalance)}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={Users} title="No customer balances yet" />
          )}
        </Panel>
      </div>
    </LoyaltyPage>
  );
}
