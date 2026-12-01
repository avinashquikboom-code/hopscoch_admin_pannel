'use client';
/* eslint-disable @typescript-eslint/no-explicit-any */

import { API_BASE } from '@/lib/api';
import { LoyaltyPage, Panel, customerName, inr } from '@/components/loyalty/loyalty-ui';
import { AdjustForm, cleanError } from '@/components/loyalty/adjust-form';
import { Wallet, Info } from '@/components/icons/fa-icons';

export default function WalletAdminPage() {
  const submit = async ({ userId, value, note, dir, customer }: any) => {
    const type = dir === 'credit' ? 'ADMIN_CREDIT' : 'ADMIN_DEBIT';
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
          type,
          description: note || (type === 'ADMIN_CREDIT' ? 'Admin Wallet Credit' : 'Admin Wallet Debit'),
        }),
      });
      const json = await res.json();
      if (json.success) {
        const name = customer ? customerName(customer) : `User #${userId}`;
        return {
          ok: true as const,
          text: `${inr(value)} ${dir === 'credit' ? 'added to' : 'deducted from'} ${name}'s wallet.`,
        };
      }
      return {
        ok: false as const,
        text: cleanError(json.message || 'Wallet adjustment failed', 'Invalid customer or amount. Please check and try again.'),
      };
    } catch (err: any) {
      return { ok: false as const, text: cleanError(err.message || 'Server error', 'Database error. Please try again.') };
    }
  };

  return (
    <LoyaltyPage title="Customer" accent="Wallets" subtitle="Add or remove wallet money for refunds, goodwill credits and corrections.">
      <AdjustForm
        unit="money"
        title="Adjust wallet balance"
        description="Takes effect immediately, including at checkout"
        icon={Wallet}
        amountLabel="Amount"
        notePlaceholder="e.g. Goodwill refund for delayed order #ORD-9812"
        noteHint="Shown in the customer's wallet statement"
        creditLabel="Add to wallet"
        debitLabel="Deduct from wallet"
        submit={submit}
        aside={
          <Panel title="Good to know" icon={Info} delay={0.1}>
            <ul className="list-disc space-y-1.5 pl-4 text-xs text-muted-foreground">
              <li>Wallet money is real value — double-check the amount before submitting.</li>
              <li>You can’t deduct more than the current wallet balance; the request will be rejected.</li>
              <li>For promotional credits, use Cashback so reports count them separately.</li>
              <li>Every change is recorded in the Ledger.</li>
            </ul>
          </Panel>
        }
      />
    </LoyaltyPage>
  );
}
