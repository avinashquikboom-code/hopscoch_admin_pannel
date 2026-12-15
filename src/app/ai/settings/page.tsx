'use client';
/* eslint-disable @typescript-eslint/no-explicit-any, @next/next/no-img-element, react-hooks/set-state-in-effect */

import { useCallback, useEffect, useState } from 'react';
import { AdminLayout } from '@/components/layout/admin-layout';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/toast';
import { aiFetch, AiConfigPayload, OPERATION_LABELS, PROVIDER_LABELS, ProviderName } from '@/lib/ai-api';

const PROVIDERS = Object.keys(PROVIDER_LABELS) as ProviderName[];
const sel = 'h-9 w-full rounded-md border bg-background px-2 text-sm';

export default function AiSettingsPage() {
  const [data, setData] = useState<AiConfigPayload | null>(null);
  const [cfg, setCfg] = useState<any>(null);
  const [keys, setKeys] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [tests, setTests] = useState<Record<string, { ok: boolean; message: string }>>({});

  const load = useCallback(async () => {
    try { const { data } = await aiFetch<AiConfigPayload>('/config'); setData(data); setCfg(data.config); }
    catch (e: any) { toast.error(e.message); }
  }, []);
  useEffect(() => { load(); }, [load]);

  if (!cfg || !data) return <AdminLayout><PageHeader title="AI Settings" description="Loading…" /></AdminLayout>;

  const setRoute = (op: string, field: string, value: any) => setCfg({ ...cfg, operations: { ...cfg.operations, [op]: { ...cfg.operations[op], [field]: value } } });
  const modelsFor = (op: string, provider: ProviderName) => {
    const embedding = op.includes('Embedding');
    return data.models.filter((m) => m.provider === provider && (embedding ? m.kind === 'embedding' : m.kind === 'chat'));
  };
  const providersFor = (op: string) => PROVIDERS.filter((p) => p !== 'elevenlabs' && !(op.includes('Embedding') && p === 'anthropic'));

  const save = async () => {
    setBusy('save');
    try {
      const apiKeys = Object.fromEntries(Object.entries(keys).filter(([, v]) => v.trim()));
      await aiFetch('/config', { method: 'PUT', body: JSON.stringify({ providers: cfg.providers, operations: cfg.operations, apiKeys }) });
      setKeys({}); toast.success('AI settings saved'); await load();
    } catch (e: any) { toast.error(e.message); } finally { setBusy(null); }
  };
  const test = async (p: ProviderName) => {
    setBusy(p);
    try {
      if (keys[p]?.trim()) { await aiFetch('/config', { method: 'PUT', body: JSON.stringify({ apiKeys: { [p]: keys[p] } }) }); setKeys({ ...keys, [p]: '' }); await load(); }
      const { data: r } = await aiFetch<{ ok: boolean; message: string }>('/test', { method: 'POST', body: JSON.stringify({ provider: p }) });
      setTests((t) => ({ ...t, [p]: r }));
    } catch (e: any) { setTests((t) => ({ ...t, [p]: { ok: false, message: e.message } })); } finally { setBusy(null); }
  };

  return (
    <AdminLayout>
      <PageHeader title="AI Settings" description="Providers, API keys and per-operation models. Keys are stored encrypted on the server and never shown again." />
      <div className="space-y-6 p-4">
        <h2 className="text-lg font-semibold">Providers</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {PROVIDERS.map((p) => (
            <Card key={p}><CardContent className="space-y-3 p-4">
              <div className="flex items-center justify-between">
                <div className="font-medium">{PROVIDER_LABELS[p]}</div>
                <div className="flex items-center gap-2">
                  <Badge variant={data.keys[p].configured ? 'default' : 'secondary'}>{data.keys[p].configured ? `Key ${data.keys[p].masked}` : 'No key'}</Badge>
                  <Switch checked={!!cfg.providers[p]?.enabled} onCheckedChange={(v) => setCfg({ ...cfg, providers: { ...cfg.providers, [p]: { enabled: v } } })} />
                </div>
              </div>
              <Input type="password" autoComplete="off" placeholder={data.keys[p].configured ? 'Enter new key to replace' : 'API key'} value={keys[p] ?? ''} onChange={(e) => setKeys({ ...keys, [p]: e.target.value })} />
              {p === 'elevenlabs' && <p className="text-xs text-muted-foreground">Used for audio features only. It is never used for image or text analysis.</p>}
              <div className="flex items-center gap-3">
                <Button size="sm" variant="outline" disabled={busy === p} onClick={() => test(p)}>{busy === p ? 'Testing…' : 'Test connection'}</Button>
                {tests[p] && <span className={`text-xs ${tests[p].ok ? 'text-green-600' : 'text-red-600'}`}>{tests[p].message}</span>}
              </div>
            </CardContent></Card>
          ))}
        </div>

        <h2 className="text-lg font-semibold">Operation routing</h2>
        <p className="text-sm text-muted-foreground">Pick a provider and model per operation, plus an optional fallback used when the primary fails. Budget models are marked “budget”.</p>
        <div className="space-y-3">
          {Object.keys(OPERATION_LABELS).map((op) => {
            const r = cfg.operations[op];
            const tier = (provider: ProviderName, model: string) => data.models.find((m) => m.provider === provider && m.id === model)?.tier;
            return (
              <Card key={op}><CardContent className="grid gap-3 p-4 md:grid-cols-5">
                <div className="font-medium md:pt-2">{OPERATION_LABELS[op]}{tier(r.provider, r.model) && <Badge className="ml-2" variant="secondary">{tier(r.provider, r.model)}</Badge>}</div>
                <select className={sel} value={r.provider} onChange={(e) => { const p = e.target.value as ProviderName; setRoute(op, 'provider', p); setRoute(op, 'model', modelsFor(op, p)[0]?.id ?? ''); }}>
                  {providersFor(op).map((p) => <option key={p} value={p}>{PROVIDER_LABELS[p]}</option>)}
                </select>
                <select className={sel} value={r.model} onChange={(e) => setRoute(op, 'model', e.target.value)}>
                  {modelsFor(op, r.provider).map((m) => <option key={m.id} value={m.id}>{m.id} ({m.tier})</option>)}
                </select>
                <select className={sel} value={r.fallbackProvider ?? ''} onChange={(e) => { const p = (e.target.value || null) as ProviderName | null; setCfg({ ...cfg, operations: { ...cfg.operations, [op]: { ...r, fallbackProvider: p, fallbackModel: p ? modelsFor(op, p)[0]?.id ?? null : null } } }); }}>
                  <option value="">No fallback</option>
                  {providersFor(op).filter((p) => p !== r.provider).map((p) => <option key={p} value={p}>Fallback: {PROVIDER_LABELS[p]}</option>)}
                </select>
                <select className={sel} disabled={!r.fallbackProvider} value={r.fallbackModel ?? ''} onChange={(e) => setRoute(op, 'fallbackModel', e.target.value)}>
                  {r.fallbackProvider && modelsFor(op, r.fallbackProvider).map((m) => <option key={m.id} value={m.id}>{m.id} ({m.tier})</option>)}
                </select>
              </CardContent></Card>
            );
          })}
        </div>
        <Button onClick={save} disabled={busy === 'save'}>{busy === 'save' ? 'Saving…' : 'Save AI settings'}</Button>
      </div>
    </AdminLayout>
  );
}
