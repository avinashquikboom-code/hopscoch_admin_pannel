'use client';
/* eslint-disable @typescript-eslint/no-explicit-any, react-hooks/set-state-in-effect */

import { useState, useEffect } from 'react';
import { API_BASE } from '@/lib/api';
import {
  LoyaltyPage,
  LButton,
  Panel,
  Notice,
  Field,
  ToggleRow,
  inputClass,
  inr,
  type Message,
} from '@/components/loyalty/loyalty-ui';
import { Sparkles, Save, Gift, Coins, Calendar } from '@/components/icons/fa-icons';

type Form = {
  enableRewardSystem: boolean;
  enableWallet: boolean;
  enableCashback: boolean;
  enableReferral: boolean;
  defaultRewardPoints: number;
  pointsPer100: number;
  rewardConversionRate: number;
  maxRedeemablePointsPerOrder: number;
  maxRedeemablePercentPerOrder: number;
  minOrderAmount: number;
  rewardExpiryDays: number;
  dailyLoginReward: number;
  birthdayReward: number;
  welcomeReward: number;
  referralReward: number;
  reviewReward: number;
  firstOrderReward: number;
};

const authHeader = () => ({
  Authorization: `Bearer ${
    localStorage.getItem('auth_token') || localStorage.getItem('token') || localStorage.getItem('admin_token') || ''
  }`,
});

export default function LoyaltyRulesPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<Message>(null);

  const [form, setForm] = useState<Form>({
    enableRewardSystem: true,
    enableWallet: true,
    enableCashback: true,
    enableReferral: true,
    defaultRewardPoints: 10,
    pointsPer100: 10,
    rewardConversionRate: 0.01, // 100 pts = ₹1
    maxRedeemablePointsPerOrder: 1000,
    maxRedeemablePercentPerOrder: 50,
    minOrderAmount: 100,
    rewardExpiryDays: 365,
    dailyLoginReward: 5,
    birthdayReward: 100,
    welcomeReward: 50,
    referralReward: 100,
    reviewReward: 20,
    firstOrderReward: 100,
  });

  const set = <K extends keyof Form>(key: K, val: Form[K]) => setForm((f) => ({ ...f, [key]: val }));

  const fetchRules = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/loyalty/rules`, { headers: authHeader() });
      const json = await res.json();
      if (json.success && json.data) {
        const d = json.data;
        setForm({
          enableRewardSystem: d.enableRewardSystem !== false,
          enableWallet: d.enableWallet !== false,
          enableCashback: d.enableCashback !== false,
          enableReferral: d.enableReferral !== false,
          defaultRewardPoints: d.defaultRewardPoints || 10,
          pointsPer100: Number(d.pointsPer100 || 10),
          rewardConversionRate: Number(d.rewardConversionRate || 0.01),
          maxRedeemablePointsPerOrder: d.maxRedeemablePointsPerOrder || 1000,
          maxRedeemablePercentPerOrder: Number(d.maxRedeemablePercentPerOrder || 50),
          minOrderAmount: Number(d.minOrderAmount || 100),
          rewardExpiryDays: d.rewardExpiryDays || 365,
          dailyLoginReward: d.dailyLoginReward || 5,
          birthdayReward: d.birthdayReward || 100,
          welcomeReward: d.welcomeReward || 50,
          referralReward: d.referralReward || 100,
          reviewReward: d.reviewReward || 20,
          firstOrderReward: d.firstOrderReward || 100,
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRules();
  }, []);

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(`${API_BASE}/loyalty/admin/rules`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...authHeader() },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (json.success) {
        setMessage({ type: 'success', text: 'Reward rules saved.' });
      } else {
        setMessage({ type: 'error', text: json.message || 'Failed to save rules' });
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Server error' });
    } finally {
      setSaving(false);
    }
  };

  // Worked example for a ₹1,000 order with current settings
  const exampleOrder = 1000;
  const exampleEarn = Math.floor((exampleOrder / 100) * form.pointsPer100);
  const maxByPercent = form.rewardConversionRate > 0
    ? Math.floor((exampleOrder * form.maxRedeemablePercentPerOrder) / 100 / form.rewardConversionRate)
    : 0;
  const exampleMaxRedeem = Math.min(form.maxRedeemablePointsPerOrder, maxByPercent);

  const num = (key: keyof Form, step?: string) => (
    <input
      id={key}
      type="number"
      step={step}
      value={form[key] as number}
      onChange={(e) => set(key, Number(e.target.value) as any)}
      className={inputClass}
      disabled={loading}
    />
  );

  const events: { key: keyof Form; label: string; hint: string }[] = [
    { key: 'welcomeReward', label: 'Sign-up', hint: 'When an account is created' },
    { key: 'firstOrderReward', label: 'First order', hint: 'When the first order completes' },
    { key: 'referralReward', label: 'Referral', hint: 'Per friend who signs up' },
    { key: 'reviewReward', label: 'Product review', hint: 'Per verified review' },
    { key: 'dailyLoginReward', label: 'Daily app open', hint: 'Once per day' },
    { key: 'birthdayReward', label: 'Birthday', hint: 'On the customer’s birthday' },
  ];

  return (
    <LoyaltyPage
      title="Reward"
      accent="Rules"
      subtitle="Default earning and redemption rules. Product and category rules override these."
      actions={
        <LButton onClick={() => handleSave()} disabled={saving || loading}>
          <Save className="h-3.5 w-3.5" /> {saving ? 'Saving…' : 'Save changes'}
        </LButton>
      }
    >
      <Notice message={message} />

      <form onSubmit={handleSave} className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-8">
          <Panel title="Programs" description="Turn each loyalty feature on or off across web, app and API" icon={Sparkles}>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <ToggleRow
                label="Reward points"
                description="Earn points on orders, redeem at checkout"
                checked={form.enableRewardSystem}
                onChange={(v) => set('enableRewardSystem', v)}
              />
              <ToggleRow
                label="Wallet"
                description="Store balance for payments and refunds"
                checked={form.enableWallet}
                onChange={(v) => set('enableWallet', v)}
              />
              <ToggleRow
                label="Cashback"
                description="Promotional credit paid into wallets"
                checked={form.enableCashback}
                onChange={(v) => set('enableCashback', v)}
              />
              <ToggleRow
                label="Referrals"
                description="Invite codes with sign-up bonuses"
                checked={form.enableReferral}
                onChange={(v) => set('enableReferral', v)}
              />
            </div>
          </Panel>

          <Panel title="Earning & redemption" description="How points are earned and how much they're worth" icon={Coins}>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Points per ₹100 spent" htmlFor="pointsPer100" hint="10 = a 10-point return per ₹100">
                {num('pointsPer100')}
              </Field>
              <Field label="Value of 1 point (₹)" htmlFor="rewardConversionRate" hint={`0.01 means 100 points = ₹1`}>
                {num('rewardConversionRate', '0.001')}
              </Field>
              <Field label="Minimum order (₹)" htmlFor="minOrderAmount" hint="Needed to earn or redeem">
                {num('minOrderAmount')}
              </Field>
              <Field label="Max points per order" htmlFor="maxRedeemablePointsPerOrder" hint="Redemption cap per checkout">
                {num('maxRedeemablePointsPerOrder')}
              </Field>
              <Field label="Max discount per order (%)" htmlFor="maxRedeemablePercentPerOrder" hint="Share of the order points can cover">
                {num('maxRedeemablePercentPerOrder')}
              </Field>
              <Field label="Points expire after (days)" htmlFor="rewardExpiryDays" hint="Counted from inactivity">
                {num('rewardExpiryDays')}
              </Field>
            </div>
          </Panel>

          <Panel title="Bonus points" description="Credited automatically when these events happen" icon={Gift}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((ev) => (
                <div key={ev.key} className="rounded-xl border border-border/60 p-3.5">
                  <Field label={ev.label} htmlFor={ev.key} hint={ev.hint}>
                    <div className="relative">
                      {num(ev.key)}
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                        pts
                      </span>
                    </div>
                  </Field>
                </div>
              ))}
            </div>
          </Panel>
        </div>

        {/* Live preview */}
        <aside className="xl:col-span-4">
          <div className="space-y-5 xl:sticky xl:top-4">
            <Panel title="Example: ₹1,000 order" description="Updates as you edit" icon={Calendar}>
              <dl className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">Customer earns</dt>
                  <dd className="font-semibold text-foreground tabular-nums">{exampleEarn.toLocaleString()} pts</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">Worth</dt>
                  <dd className="font-semibold text-foreground tabular-nums">{inr(exampleEarn * form.rewardConversionRate)}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">Effective return</dt>
                  <dd className="font-semibold text-foreground tabular-nums">
                    {((exampleEarn * form.rewardConversionRate * 100) / exampleOrder).toFixed(2)}%
                  </dd>
                </div>
                <div className="my-1 border-t border-border/60" />
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">Max points usable</dt>
                  <dd className="font-semibold text-foreground tabular-nums">{exampleMaxRedeem.toLocaleString()} pts</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">Max discount</dt>
                  <dd className="font-semibold text-teal-700 tabular-nums dark:text-teal-300">
                    {inr(exampleMaxRedeem * form.rewardConversionRate)}
                  </dd>
                </div>
              </dl>
              {exampleOrder < form.minOrderAmount && (
                <p className="mt-3 rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
                  This order is below the ₹{form.minOrderAmount} minimum, so it would not earn or redeem points.
                </p>
              )}
            </Panel>

            <LButton type="submit" size="lg" className="w-full" disabled={saving || loading}>
              <Save className="h-4 w-4" /> {saving ? 'Saving…' : 'Save changes'}
            </LButton>
          </div>
        </aside>
      </form>
    </LoyaltyPage>
  );
}
