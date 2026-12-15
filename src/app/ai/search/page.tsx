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
import { aiFetch } from '@/lib/ai-api';

const TOGGLES: [string, string, string][] = [
  ['textSearchEnabled', 'AI text search', 'Understands price limits, colours and attributes in natural language.'],
  ['imageSearchEnabled', 'AI image search', 'Customers can search with a photo from the mobile app.'],
  ['learnedFastSearchEnabled', 'Learned fast search', 'Uses learned product summaries/keywords. Off by default; turning it off keeps all learned data.'],
  ['semanticSearchEnabled', 'Semantic search', 'Embeds the query (1 AI call) and matches learned text embeddings.'],
  ['visualSimilarityEnabled', 'Visual similarity search', 'Compares uploaded photo description to learned image embeddings.'],
];
const WEIGHTS: [string, string][] = [['text', 'Text match'], ['semantic', 'Semantic'], ['visual', 'Visual'], ['category', 'Category'], ['brand', 'Brand'], ['attributes', 'Attributes'], ['keywords', 'Learned keywords']];

export default function AiSearchConfigPage() {
  const [search, setSearch] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const load = useCallback(async () => { try { setSearch((await aiFetch('/config')).data.config.search); } catch (e: any) { toast.error(e.message); } }, []);
  useEffect(() => { load(); }, [load]);
  if (!search) return <AdminLayout><PageHeader title="AI Search" description="Loading…" /></AdminLayout>;
  const num = (k: string, v: string) => setSearch({ ...search, [k]: Number(v) });
  const save = async () => {
    setSaving(true);
    try { await aiFetch('/config', { method: 'PUT', body: JSON.stringify({ search }) }); toast.success('Search settings saved'); }
    catch (e: any) { toast.error(e.message); } finally { setSaving(false); }
  };
  return (
    <AdminLayout>
      <PageHeader title="AI Search Configuration" description="Enable search features, set similarity thresholds, ranking weights and limits. If AI fails, search falls back to the database automatically." />
      <div className="space-y-6 p-4">
        <Card><CardContent className="divide-y p-0">
          {TOGGLES.map(([k, label, hint]) => (
            <div key={k} className="flex items-center justify-between gap-4 p-4">
              <div><div className="font-medium">{label}</div><div className="text-xs text-muted-foreground">{hint}</div></div>
              <Switch checked={!!search[k]} onCheckedChange={(v) => setSearch({ ...search, [k]: v })} />
            </div>
          ))}
        </CardContent></Card>
        <Card><CardContent className="grid gap-4 p-4 md:grid-cols-3">
          {([['semanticThreshold', 'Semantic similarity threshold (0-1)', 0.01], ['visualThreshold', 'Visual similarity threshold (0-1)', 0.01], ['maxResults', 'Max results', 1], ['candidateLimit', 'Candidate limit', 10], ['cacheTtlSeconds', 'Cache TTL (seconds)', 30]] as [string, string, number][]).map(([k, label, step]) => (
            <label key={k} className="space-y-1 text-sm">{label}<Input type="number" step={step} value={search[k]} onChange={(e) => num(k, e.target.value)} /></label>
          ))}
        </CardContent></Card>
        <Card><CardContent className="space-y-3 p-4">
          <div className="font-medium">Ranking weights (relative)</div>
          <div className="grid gap-4 md:grid-cols-4">
            {WEIGHTS.map(([k, label]) => (
              <label key={k} className="space-y-1 text-sm">{label}<Input type="number" step="0.01" min="0" value={search.weights[k]} onChange={(e) => setSearch({ ...search, weights: { ...search.weights, [k]: Number(e.target.value) } })} /></label>
            ))}
          </div>
        </CardContent></Card>
        <Button onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save search settings'}</Button>
      </div>
    </AdminLayout>
  );
}
