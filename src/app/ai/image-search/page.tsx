'use client';
/* eslint-disable @typescript-eslint/no-explicit-any, @next/next/no-img-element */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Sparkles, Loader2, X, AlertCircle } from 'lucide-react';
import { AdminLayout } from '@/components/layout/admin-layout';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { API_BASE, getImageUrl } from '@/lib/api';

interface VisualSearchResult {
  extractedAttributes: Record<string, any>;
  exactMatches: any[];
  similarMatches: any[];
  wasFallback: boolean;
  latencyMs: number;
  mode?: string;
}

const MAX_BYTES = 5 * 1024 * 1024;

function Grid({ title, items }: { title: string; items: any[] }) {
return items?.length ? (
  <div className="space-y-3">
    <h3 className="text-sm font-semibold">{title} ({items.length})</h3>
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      {items.map((p: any, i: number) => (
        <Card key={p.id ?? i}>
          <CardContent className="p-2 space-y-1.5">
            <div className="aspect-square rounded-md bg-muted overflow-hidden">
              {(p.images?.[0] || p.thumbnailUrl || p.imageUrl || p.image) && (
                <img src={getImageUrl(p.images?.[0] ?? p.thumbnailUrl ?? p.imageUrl ?? p.image)} alt={p.name} className="w-full h-full object-cover" />
              )}
            </div>
            <p className="text-xs font-medium line-clamp-2">{p.name}</p>
            {p.price != null && <p className="text-xs text-muted-foreground">{p.price}</p>}
          </CardContent>
        </Card>
      ))}
    </div>
  </div>
) : null;
}

/** Admin test bench for AI image search: same endpoint and flow as the storefront (POST /api/v1/web/search/visual). */
export default function AiImageSearchPage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<VisualSearchResult | null>(null);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const pick = useCallback((f: File) => {
    if (!f.type.startsWith('image/')) { setError('Please choose a valid image file (JPG, PNG, WEBP).'); return; }
    if (f.size > MAX_BYTES) { setError('Image too large — maximum 5 MB allowed.'); return; }
    setError(''); setResult(null); setFile(f); setPreview(URL.createObjectURL(f));
  }, []);

  const reset = () => { setFile(null); setPreview(null); setResult(null); setError(''); };

  const search = async () => {
    if (!file) return;
    setLoading(true); setError(''); setResult(null);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const token = localStorage.getItem('auth_token');
      const res = await fetch(`${API_BASE}/api/v1/web/search/visual`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: fd,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.success === false) throw new Error(json.message || `Visual search failed (${res.status})`);
      setResult(json.data ?? json);
    } catch (e: any) {
      setError(e.message || 'An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const total = result ? (result.exactMatches?.length ?? 0) + (result.similarMatches?.length ?? 0) : 0;

  return (
    <AdminLayout>
      <PageHeader title="AI Image Search" description="Test the storefront's image search: upload a photo and see the matches the website and mobile app would show." />
      <div className="space-y-6 max-w-5xl">
        <Card>
          <CardContent className="p-5 space-y-4">
            {!preview ? (
              <div
                onClick={() => inputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) pick(f); }}
                className={`border-2 border-dashed rounded-xl p-10 flex flex-col items-center gap-3 cursor-pointer ${dragging ? 'border-primary bg-primary/5' : 'hover:border-primary/60'}`}
              >
                <Camera className="w-8 h-8" />
                <p className="text-sm font-semibold">Drag & drop or click to upload</p>
                <p className="text-xs text-muted-foreground">JPG, PNG, WEBP · Max 5 MB</p>
              </div>
            ) : (
              <div className="flex items-start gap-4">
                <div className="relative w-40 h-40 rounded-lg bg-muted overflow-hidden shrink-0">
                  <img src={preview} alt="Selected" className="w-full h-full object-contain" />
                  <button onClick={reset} aria-label="Remove image" className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/60 flex items-center justify-center">
                    <X className="w-3.5 h-3.5 text-white" />
                  </button>
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-medium">{file?.name}</p>
                  <Button onClick={search} disabled={loading}>
                    {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
                    {loading ? 'Analysing…' : 'Search with AI'}
                  </Button>
                </div>
              </div>
            )}
            <input ref={inputRef} type="file" accept="image/*" className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) pick(f); e.target.value = ''; }} />
            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                <AlertCircle className="w-4 h-4 shrink-0" /> {error}
              </div>
            )}
          </CardContent>
        </Card>

        {result && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold">{total} matches{result.wasFallback ? ' (similar)' : ''}</span>
              <span className="text-muted-foreground">· {result.latencyMs} ms{result.mode ? ` · ${result.mode}` : ''}</span>
              {Object.entries(result.extractedAttributes || {}).filter(([, v]) => v).map(([k, v]) => (
                <span key={k} className="px-2.5 py-1 rounded-full bg-muted capitalize">
                  <span className="text-muted-foreground mr-1">{k}:</span>{k === 'confidence' ? `${Math.round(Number(v) * 100)}%` : String(v)}
                </span>
              ))}
            </div>
            <Grid title="Exact matches" items={result.exactMatches} />
            <Grid title="Similar styles" items={result.similarMatches} />
            {total === 0 && <p className="text-sm text-muted-foreground">No products matched this image.</p>}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
