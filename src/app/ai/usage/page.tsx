'use client';
/* eslint-disable @typescript-eslint/no-explicit-any, @next/next/no-img-element, react-hooks/set-state-in-effect */

import { useCallback, useEffect, useState } from 'react';
import { AdminLayout } from '@/components/layout/admin-layout';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/toast';
import { aiFetch, OPERATION_LABELS } from '@/lib/ai-api';

const usd = (n: number) => `$${(n ?? 0).toFixed(4)}`;
const compact = (n: number) => new Intl.NumberFormat('en', { notation: 'compact' }).format(n ?? 0);

export default function AiUsagePage() {
  const [days, setDays] = useState(30);
  const [u, setU] = useState<any>(null);
  const [budget, setBudget] = useState<any>(null);

  const load = useCallback(async () => {
    try {
      const [usage, cfg] = await Promise.all([aiFetch(`/usage?days=${days}`), aiFetch('/config')]);
      setU(usage.data); setBudget(cfg.data.config.budget);
    } catch (e: any) { toast.error(e.message); }
  }, [days]);
  useEffect(() => { load(); }, [load]);

  const saveBudget = async () => {
    try { await aiFetch('/config', { method: 'PUT', body: JSON.stringify({ budget }) }); toast.success('Limits saved'); load(); } catch (e: any) { toast.error(e.message); }
  };
  if (!u || !budget) return <AdminLayout><PageHeader title="AI Usage & Cost" description="Loading…" /></AdminLayout>;
  const b = u.budget;
  const maxCost = Math.max(...u.byDay.map((d: any) => d.cost), 0.0001);

  return (
    <AdminLayout>
      <PageHeader title="AI Usage & Cost" description="Requests, tokens and estimated spend. Costs are estimates from public list prices." />
      <div className="space-y-6 p-4">
        {(b.warning || b.exceeded) && (
          <div className={`rounded-md border p-3 text-sm ${b.exceeded ? 'border-red-300 bg-red-50 text-red-800' : 'border-amber-300 bg-amber-50 text-amber-800'}`}>
            {b.exceeded ? 'AI spending limit reached.' : 'AI spend is approaching the limit.'} Today {usd(b.dailySpentUsd)} · this month {usd(b.monthlySpentUsd)}.{b.exceeded && b.hardStop && ' New AI calls are blocked; searches use the database fallback.'}
          </div>
        )}
        <div className="flex items-center gap-2 text-sm">Range:
          {[7, 30, 90].map((d) => <Button key={d} size="sm" variant={days === d ? 'default' : 'outline'} onClick={() => setDays(d)}>{d} days</Button>)}
        </div>
        <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-6">
          {[['Requests', compact(u.requests)], ['Failed', compact(u.failedRequests)], ['Image analyses', compact(u.imageRequests)], ['Embeddings', compact(u.embeddingRequests)], ['Tokens in / out', `${compact(u.inputTokens)} / ${compact(u.outputTokens)}`], ['Est. cost', usd(u.costUsd)]].map(([l, v]) => (
            <Card key={l}><CardContent className="p-4"><div className="text-xs text-muted-foreground">{l}</div><div className="text-xl font-semibold">{v}</div></CardContent></Card>
          ))}
        </div>
        <Card><CardContent className="p-4">
          <div className="mb-2 text-sm font-medium">Daily cost</div>
          <div className="flex h-28 items-end gap-1">{u.byDay.map((d: any) => <div key={d.day} title={`${d.day}: ${usd(d.cost)} · ${d.requests} req`} className="flex-1 rounded-t bg-primary/70" style={{ height: `${Math.max(4, (d.cost / maxCost) * 100)}%` }} />)}{!u.byDay.length && <span className="text-sm text-muted-foreground">No usage yet</span>}</div>
        </CardContent></Card>
        <div className="grid gap-4 lg:grid-cols-2">
          <Card><CardContent className="overflow-x-auto p-4"><div className="mb-2 text-sm font-medium">By provider &amp; model</div>
            <table className="w-full text-sm"><thead className="text-left text-xs text-muted-foreground"><tr><th>Provider / model</th><th>Req</th><th>Tokens</th><th>Cost</th></tr></thead><tbody>
              {u.byModel.map((m: any) => <tr key={m.provider + m.model} className="border-t"><td className="py-1">{m.provider} / {m.model}</td><td>{m.requests}</td><td>{compact(m.inputTokens + m.outputTokens)}</td><td>{usd(m.costUsd)}</td></tr>)}</tbody></table></CardContent></Card>
          <Card><CardContent className="overflow-x-auto p-4"><div className="mb-2 text-sm font-medium">By operation</div>
            <table className="w-full text-sm"><thead className="text-left text-xs text-muted-foreground"><tr><th>Operation</th><th>Req</th><th>Tokens</th><th>Cost</th></tr></thead><tbody>
              {u.byOperation.map((o: any) => <tr key={o.operation} className="border-t"><td className="py-1">{OPERATION_LABELS[o.operation] ?? o.operation}</td><td>{o.requests}</td><td>{compact(o.inputTokens + o.outputTokens)}</td><td>{usd(o.costUsd)}</td></tr>)}</tbody></table></CardContent></Card>
        </div>
        <Card><CardContent className="space-y-3 p-4">
          <div className="text-sm font-medium">Spending limits (USD, 0 = unlimited)</div>
          <div className="grid gap-3 md:grid-cols-4">
            {([['dailyLimitUsd', 'Daily limit'], ['monthlyLimitUsd', 'Monthly limit'], ['warnAtPercent', 'Warn at %']] as [string, string][]).map(([k, l]) => (
              <label key={k} className="space-y-1 text-xs">{l}<Input type="number" min="0" value={budget[k]} onChange={(e) => setBudget({ ...budget, [k]: Number(e.target.value) })} /></label>
            ))}
            <label className="flex items-center gap-2 pt-5 text-sm"><Switch checked={budget.hardStop} onCheckedChange={(v) => setBudget({ ...budget, hardStop: v })} />Block AI when limit reached</label>
          </div>
          <Button onClick={saveBudget}>Save limits</Button>
        </CardContent></Card>
      </div>
    </AdminLayout>
  );
}
