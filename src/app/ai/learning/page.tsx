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
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { toast } from '@/components/ui/toast';
import { getImageUrl } from '@/lib/api';
import { aiFetch } from '@/lib/ai-api';

const STATUSES = ['', 'PENDING', 'COMPLETED', 'FAILED', 'SKIPPED'];
const tone = (s: string) => (s === 'COMPLETED' ? 'default' : s === 'FAILED' ? 'destructive' : 'secondary') as any;
const sel = 'h-9 rounded-md border bg-background px-2 text-sm';
const dt = (v?: string | null) => (v ? new Date(v).toLocaleString() : '—');

export default function ProductLearningPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [meta, setMeta] = useState<any>({ page: 1, totalPages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [kind, setKind] = useState('text');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [detail, setDetail] = useState<any | null>(null);
  const [sched, setSched] = useState<any>(null);
  const [counts, setCounts] = useState<any>(null);

  const loadList = useCallback(async () => {
    try {
      const q = new URLSearchParams({ page: String(page), limit: '20', search, status, kind });
      const r = await aiFetch<any[]>(`/learning?${q}`); setRows(r.data); setMeta(r.meta ?? {});
    } catch (e: any) { toast.error(e.message); }
  }, [page, search, status, kind]);
  const loadSched = useCallback(async () => { try { const r = (await aiFetch('/scheduler')).data; setSched(r.scheduler); setCounts(r.counts); } catch { /* shown via list errors */ } }, []);
  useEffect(() => { loadList(); }, [loadList]);
  useEffect(() => { loadSched(); }, [loadSched]);

  const trigger = async (body: any, msg?: string) => {
    try { const r = await aiFetch<any>('/learning/learn', { method: 'POST', body: JSON.stringify(body) }); toast.success(msg ?? `${r.data.queued} queued`); setSelected(new Set()); setTimeout(() => { loadList(); loadSched(); }, 1500); }
    catch (e: any) { toast.error(e.message); }
  };
  const saveSched = async (next: any) => {
    setSched(next);
    try { await aiFetch('/config', { method: 'PUT', body: JSON.stringify({ scheduler: next }) }); toast.success('Scheduler saved'); loadSched(); } catch (e: any) { toast.error(e.message); }
  };
  const runNow = async () => { try { const r = await aiFetch<any>('/scheduler/run', { method: 'POST' }); toast.success(`${r.data.queued} products queued`); loadSched(); } catch (e: any) { toast.error(e.message); } };
  const view = async (id: number) => { try { setDetail((await aiFetch(`/learning/${id}`)).data); } catch (e: any) { toast.error(e.message); } };
  const toggle = (id: number) => { const n = new Set(selected); n.has(id) ? n.delete(id) : n.add(id); setSelected(n); };

  return (
    <AdminLayout>
      <PageHeader title="Product Learning" description="AI learns each product once from its text and images, and only re-learns when something changes." />
      <div className="space-y-6 p-4">
        {counts && (
          <div className="grid gap-3 md:grid-cols-4">
            {[['Pending', counts.pending], ['Completed', counts.completed], ['Failed', counts.failed], ['Processing', counts.processing]].map(([l, v]) => (
              <Card key={l as string}><CardContent className="p-4"><div className="text-xs text-muted-foreground">{l}</div><div className="text-2xl font-semibold">{v}</div></CardContent></Card>
            ))}
          </div>
        )}
        {sched && (
          <Card><CardContent className="space-y-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3"><Switch checked={sched.enabled} onCheckedChange={(v) => saveSched({ ...sched, enabled: v })} /><span className="font-medium">Scheduled learning {sched.enabled ? 'enabled' : 'disabled'}</span></div>
              <div className="text-xs text-muted-foreground">Last run: {dt(sched.lastRunAt)} · Next run: {sched.enabled ? dt(sched.nextRunAt) : '—'}</div>
              <Button size="sm" onClick={runNow}>Run learning batch now</Button>
            </div>
            <div className="grid gap-3 md:grid-cols-4">
              {([['batchSize', 'Batch size'], ['frequencyMinutes', 'Frequency (minutes)'], ['concurrency', 'Concurrency'], ['maxRetries', 'Max retries']] as [string, string][]).map(([k, l]) => (
                <label key={k} className="space-y-1 text-xs">{l}<Input type="number" value={sched[k]} onChange={(e) => setSched({ ...sched, [k]: Number(e.target.value) })} onBlur={() => saveSched(sched)} /></label>
              ))}
            </div>
          </CardContent></Card>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <Input className="max-w-xs" placeholder="Search name or product ID" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          <select className={sel} value={kind} onChange={(e) => setKind(e.target.value)}><option value="text">Text status</option><option value="image">Image status</option></select>
          <select className={sel} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>{STATUSES.map((s) => <option key={s} value={s}>{s || 'All statuses'}</option>)}</select>
          <div className="ml-auto flex gap-2">
            <Button size="sm" variant="outline" disabled={!selected.size} onClick={() => trigger({ productIds: [...selected] })}>Learn selected ({selected.size})</Button>
            <Button size="sm" variant="outline" onClick={() => trigger({ retryFailed: true })}>Retry all failed</Button>
            <Button size="sm" onClick={() => trigger({ all: true }, 'Pending products queued')}>Learn pending</Button>
          </div>
        </div>
        <Card><CardContent className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead className="border-b text-left text-xs text-muted-foreground"><tr><th className="p-3"><input type="checkbox" checked={rows.length > 0 && rows.every((r) => selected.has(r.productId))} onChange={(e) => setSelected(e.target.checked ? new Set(rows.map((r) => r.productId)) : new Set())} /></th><th>Product</th><th>ID</th><th>Text</th><th>Image</th><th>Provider / model</th><th>Last learned</th><th className="pr-3 text-right">Actions</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.productId} className="border-b last:border-0">
                  <td className="p-3"><input type="checkbox" checked={selected.has(r.productId)} onChange={() => toggle(r.productId)} /></td>
                  <td><div className="flex items-center gap-2">{r.thumbnailUrl ? <img src={getImageUrl(r.thumbnailUrl)} alt="" className="h-10 w-10 rounded object-cover" /> : <div className="h-10 w-10 rounded bg-muted" />}<span className="max-w-[220px] truncate">{r.name}</span></div></td>
                  <td>#{r.productId}</td>
                  <td><Badge variant={tone(r.textStatus)}>{r.processing ? 'PROCESSING' : r.textStatus}</Badge></td>
                  <td><Badge variant={tone(r.imageStatus)}>{r.imageStatus}</Badge></td>
                  <td className="text-xs">{r.provider ? `${r.provider} / ${r.model}` : '—'}{r.imageProvider && <div className="text-muted-foreground">{r.imageProvider} / {r.imageModel}</div>}</td>
                  <td className="text-xs">{dt(r.learnedAt)}</td>
                  <td className="space-x-1 whitespace-nowrap pr-3 text-right">
                    <Button size="sm" variant="ghost" onClick={() => view(r.productId)}>View</Button>
                    <Button size="sm" variant="ghost" onClick={() => trigger({ productIds: [r.productId] })}>Learn</Button>
                    <Button size="sm" variant="ghost" onClick={() => trigger({ productIds: [r.productId], force: true })}>Re-learn</Button>
                    {(r.textStatus === 'FAILED' || r.imageStatus === 'FAILED') && <Button size="sm" variant="ghost" title={r.lastError ?? ''} onClick={() => trigger({ productIds: [r.productId], force: true })}>Retry</Button>}
                  </td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={8} className="p-6 text-center text-muted-foreground">No products found</td></tr>}
            </tbody>
          </table>
        </CardContent></Card>
        <div className="flex items-center justify-between text-sm"><span>{meta.total ?? 0} products</span>
          <div className="flex items-center gap-2"><Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button><span>Page {page} / {meta.totalPages || 1}</span><Button size="sm" variant="outline" disabled={page >= (meta.totalPages || 1)} onClick={() => setPage(page + 1)}>Next</Button></div></div>
      </div>
      <Sheet open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          {detail && (<><SheetHeader><SheetTitle>{detail.product?.name}</SheetTitle></SheetHeader>
            <div className="space-y-3 p-4 text-sm">
              <p>{detail.summary || 'No summary yet.'}</p>
              {(['characteristics', 'colors', 'materials', 'features', 'keywords', 'synonyms'] as const).map((k) => Array.isArray(detail[k]) && detail[k].length > 0 && (
                <div key={k}><div className="mb-1 text-xs font-medium capitalize text-muted-foreground">{k}</div><div className="flex flex-wrap gap-1">{detail[k].map((x: string) => <Badge key={x} variant="secondary">{x}</Badge>)}</div></div>
              ))}
              {detail.visualAttributes?.description && <div><div className="text-xs font-medium text-muted-foreground">Visual</div>{detail.visualAttributes.description}</div>}
              <div className="text-xs text-muted-foreground">Embeddings: text {detail.textEmbeddingDims}d · image {detail.imageEmbeddingDims}d · attempts {detail.attempts} · learned {dt(detail.learnedAt)}</div>
              {detail.lastError && <div className="rounded border border-red-200 bg-red-50 p-2 text-xs text-red-700">{detail.lastError}</div>}
            </div></>)}
        </SheetContent>
      </Sheet>
    </AdminLayout>
  );
}
