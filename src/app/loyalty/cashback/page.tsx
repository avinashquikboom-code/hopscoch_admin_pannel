'use client';
/* eslint-disable @typescript-eslint/no-explicit-any */

import { API_BASE } from '@/lib/api';
import { LoyaltyPage, Panel, customerName, inr } from '@/components/loyalty/loyalty-ui';
import { AdjustForm, cleanError } from '@/components/loyalty/adjust-form';
import { Percent, Sparkles } from '@/components/icons/fa-icons';

export default function CashbackAdminPage() {
  const submit = async ({ userId, value, note, customer }: any) => {
    try {
      const res = await fetch(`${API_BASE}/loyalty/admin/wallet/adjust`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${
            localStorage.getItem('auth_token') || localStorage.getItem('token') || localStorage.getItem('admin_token') || ''
          }`,
        },
        body: JSON.stringify({
          userId: Number(userId),
          amount: value,
          type: 'ADMIN_CREDIT',
          description: note || 'Promotional Cashback Credit',
        }),
      });
      const json = await res.json();
      if (json.success) {
        const name = customer ? customerName(customer) : `User #${userId}`;
        return { ok: true as const, text: `${inr(value)} cashback credited to ${name}'s wallet.` };
      }
      return {
        ok: false as const,
        text: cleanError(json.message || 'Cashback credit failed', 'Invalid customer or amount. Please check and try again.'),
      };
    } catch (err: any) {
      return { ok: false as const, text: cleanError(err.message || 'Server error', 'Database error. Please try again.') };
    }
  };

  const steps = [
    'Pick the customer',
    'Enter the cashback amount',
    'Add a reason (shown on their statement)',
    'The money lands in their wallet instantly',
  ];

  return (
    <LoyaltyPage title="Promotional" accent="Cashback" subtitle="Send cashback straight into a customer's wallet.">
      <AdjustForm
        unit="money"
        allowDebit={false}
        title="Issue cashback"
        description="Credited to the customer's wallet immediately"
        icon={Percent}
        amountLabel="Cashback amount"
        notePlaceholder="e.g. Festive cashback reward"
        noteHint="Shown in the customer's wallet statement"
        creditLabel="Issue cashback"
        submit={submit}
        aside={
          <Panel title="How it works" icon={Sparkles} delay={0.1}>
            <ol className="space-y-2.5">
              {steps.map((s, i) => (
                <li key={s} className="flex items-start gap-2.5 text-xs text-muted-foreground">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-500/10 text-[10px] font-bold text-teal-700 dark:text-teal-300">
                    {i + 1}
                  </span>
                  <span className="pt-0.5">{s}</span>
                </li>
              ))}
            </ol>
          </Panel>
        }
      />
    </LoyaltyPage>
  );
}
