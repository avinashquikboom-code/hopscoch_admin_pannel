'use client';
/* eslint-disable @typescript-eslint/no-explicit-any */

import { API_BASE } from '@/lib/api';
import { LoyaltyPage, Panel, customerName } from '@/components/loyalty/loyalty-ui';
import { AdjustForm, cleanError } from '@/components/loyalty/adjust-form';
import { Coins, Info } from '@/components/icons/fa-icons';

export default function RewardPointsAdminPage() {
  const submit = async ({ userId, value, note, dir, customer }: any) => {
    const type = dir === 'credit' ? 'ADD' : 'DEDUCT';
    try {
      const res = await fetch(`${API_BASE}/loyalty/admin/points/adjust`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${
            localStorage.getItem('auth_token') || localStorage.getItem('token') || localStorage.getItem('admin_token') || ''
          }`,
        },
        body: JSON.stringify({
          userId: Number(userId),
          points: value,
          type,
          reason: note || `Admin Point ${type === 'ADD' ? 'Credit' : 'Deduction'}`,
        }),
      });
      const json = await res.json();
      if (json.success) {
        const name = customer ? customerName(customer) : `User #${userId}`;
        const balance = json.data?.totalPoints;
        return {
          ok: true as const,
          text: `${value.toLocaleString()} points ${dir === 'credit' ? 'added to' : 'deducted from'} ${name}.${
            balance != null ? ` New balance: ${Number(balance).toLocaleString()} pts.` : ''
          }`,
        };
      }
      return {
        ok: false as const,
        text: cleanError(json.message || 'Points adjustment failed', 'Invalid customer or points value. Please check and try again.'),
      };
    } catch (err: any) {
      return { ok: false as const, text: cleanError(err.message || 'Server error', 'Database error. Please try again.') };
    }
  };

  return (
    <LoyaltyPage title="Reward" accent="Points" subtitle="Give bonus points or correct a customer's points balance.">
      <AdjustForm
        unit="points"
        title="Adjust points"
        description="Changes the customer's points balance immediately"
        icon={Coins}
        amountLabel="Points"
        amountHint="At the default rate, 100 points = ₹1"
        notePlaceholder="e.g. Anniversary bonus"
        noteHint="Shown in the customer's points history"
        creditLabel="Add points"
        debitLabel="Deduct points"
        submit={submit}
        aside={
          <Panel title="Good to know" icon={Info} delay={0.1}>
            <ul className="list-disc space-y-1.5 pl-4 text-xs text-muted-foreground">
              <li>You can’t deduct more points than the customer has; the request will be rejected.</li>
              <li>Every adjustment is recorded in the Ledger with your reason.</li>
              <li>To change how points are earned for everyone, edit Reward rules instead.</li>
            </ul>
          </Panel>
        }
      />
    </LoyaltyPage>
  );
}
