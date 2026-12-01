'use client';
/* eslint-disable @typescript-eslint/no-explicit-any, react-hooks/set-state-in-effect */

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { API_BASE } from '@/lib/api';
import { LoyaltyPage, Panel, StatTile, StatGrid, LButton, inr, pts } from '@/components/loyalty/loyalty-ui';
import { RefreshCcw, Wallet, Award, Percent, Users, Coins, ShieldCheck, TrendingUp } from '@/components/icons/fa-icons';

const authHeader = () => ({
  Authorization: `Bearer ${
    localStorage.getItem('auth_token') || localStorage.getItem('token') || localStorage.getItem('admin_token') || ''
  }`,
});

export default function LoyaltyReportsPage() {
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
    } catch (err) {
      console.error(err);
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
  const wallet = Number(data?.totalWalletBalance || 0);
  const cashback = Number(data?.totalCashbackIssued || 0);
  const referrals = Number(data?.totalReferralsCount || 0);
  const redemptionRate = issued > 0 ? (redeemed / issued) * 100 : 0;
  const outstandingValue = outstanding * rate;
  const totalLiability = wallet + outstandingValue;

  const gauge = [
    { value: Math.min(redemptionRate, 100), color: '#0F766E' },
    { value: Math.max(100 - redemptionRate, 0), color: '#E2E8F0' },
  ];

  const liability = [
    { label: 'Wallet balances', value: wallet, color: 'bg-teal-600' },
    { label: 'Unredeemed points', value: outstandingValue, color: 'bg-amber-500' },
  ];

  const statement = [
    { label: 'Points issued (lifetime)', value: pts(issued), icon: Coins },
    { label: 'Points redeemed', value: pts(redeemed), icon: Award },
    { label: 'Points outstanding', value: pts(outstanding), icon: Coins },
    { label: `Value of outstanding points (1 pt = ${inr(rate, 3)})`, value: inr(outstandingValue), icon: TrendingUp },
    { label: 'Wallet balances owed to customers', value: inr(wallet), icon: Wallet },
    { label: 'Cashback paid out', value: inr(cashback), icon: Percent },
    { label: 'Referral sign-ups', value: referrals.toLocaleString(), icon: Users },
    { label: 'Redemption rate', value: `${redemptionRate.toFixed(1)}%`, icon: ShieldCheck },
  ];

  return (
    <LoyaltyPage
      title="Loyalty"
      accent="Reports"
      subtitle="What the loyalty program has paid out and still owes customers."
      actions={
        <LButton variant="secondary" onClick={fetchAnalytics} disabled={loading}>
          <RefreshCcw className={loading ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} /> Refresh
        </LButton>
      }
    >
      <StatGrid>
        <StatTile label="Points issued" value={pts(issued)} sub="Lifetime" icon={Coins} tone="amber" loading={loading} />
        <StatTile label="Points redeemed" value={pts(redeemed)} sub={`${redemptionRate.toFixed(1)}% of issued`} icon={Award} tone="teal" loading={loading} delay={0.05} />
        <StatTile label="Wallet balances" value={inr(wallet)} sub="Owed to customers" icon={Wallet} tone="emerald" loading={loading} delay={0.1} />
        <StatTile label="Cashback paid" value={inr(cashback)} sub="Promotional credit" icon={Percent} tone="cyan" loading={loading} delay={0.15} />
      </StatGrid>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Redemption gauge */}
        <Panel title="Redemption rate" description="Share of issued points that customers have used" icon={TrendingUp} className="lg:col-span-5" delay={0.1}>
          <div className="relative mx-auto h-[170px] w-full max-w-[300px]">
            {loading ? (
              <div className="h-full w-full animate-pulse rounded-t-full bg-muted" />
            ) : (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={gauge}
                      dataKey="value"
                      cx="50%"
                      cy="100%"
                      startAngle={180}
                      endAngle={0}
                      innerRadius="70%"
                      outerRadius="100%"
                      cornerRadius={8}
                      stroke="none"
                      animationDuration={1200}
                      animationEasing="ease-out"
                    >
                      {gauge.map((g, i) => (
                        <Cell key={i} fill={g.color} className={i === 1 ? 'fill-muted' : undefined} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-x-0 bottom-0 text-center">
                  <p className="text-4xl font-bold text-foreground tabular-nums">{redemptionRate.toFixed(1)}%</p>
                  <p className="text-xs text-muted-foreground">
                    {redeemed.toLocaleString()} of {issued.toLocaleString()} pts
                  </p>
                </div>
              </>
            )}
          </div>
        </Panel>

        {/* Liability */}
        <Panel title="What customers are owed" description="Wallet money plus the cash value of unused points" icon={ShieldCheck} className="lg:col-span-7" delay={0.15}>
          <p className="text-3xl font-bold tracking-tight text-foreground tabular-nums">{loading ? '—' : inr(totalLiability)}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Total outstanding liability</p>

          <div className="mt-5 flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-muted">
            {!loading &&
              totalLiability > 0 &&
              liability.map((l, i) => (
                <motion.div
                  key={l.label}
                  initial={{ width: 0 }}
                  animate={{ width: `${(l.value / totalLiability) * 100}%` }}
                  transition={{ duration: 0.8, delay: 0.2 + i * 0.1, ease: 'easeOut' }}
                  className={`h-full ${l.color}`}
                />
              ))}
          </div>

          <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {liability.map((l) => (
              <div key={l.label} className="rounded-xl border border-border/60 px-3 py-2.5">
                <dt className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className={`h-2.5 w-2.5 rounded-full ${l.color}`} />
                  {l.label}
                </dt>
                <dd className="mt-1 flex items-baseline justify-between gap-2">
                  <span className="text-lg font-semibold text-foreground tabular-nums">{loading ? '—' : inr(l.value)}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {totalLiability > 0 ? Math.round((l.value / totalLiability) * 100) : 0}%
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>

      <Panel title="Summary for accounting" description="All figures computed live from the loyalty database" icon={ShieldCheck} flush delay={0.2}>
        <dl className="divide-y divide-border/50">
          {statement.map((row, i) => (
            <motion.div
              key={row.label}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.25 + i * 0.03 }}
              className="flex items-center justify-between gap-4 px-5 py-3"
            >
              <dt className="flex items-center gap-2.5 text-sm text-muted-foreground">
                <row.icon className="h-3.5 w-3.5" />
                {row.label}
              </dt>
              <dd className="shrink-0 text-sm font-semibold text-foreground tabular-nums">{loading ? '—' : row.value}</dd>
            </motion.div>
          ))}
        </dl>
      </Panel>
    </LoyaltyPage>
  );
}
