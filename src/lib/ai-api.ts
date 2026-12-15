/* eslint-disable @typescript-eslint/no-explicit-any, @next/next/no-img-element, react-hooks/set-state-in-effect */
import { API_BASE } from '@/lib/api';

export function aiHeaders(): HeadersInit {
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
  return { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) };
}

/** Calls the backend AI admin API. API keys are only ever sent TO the backend, never read back. */
export async function aiFetch<T = any>(path: string, init?: RequestInit): Promise<{ data: T; meta?: any }> {
  const res = await fetch(`${API_BASE}/api/v1/admin/ai${path}`, { ...init, headers: { ...aiHeaders(), ...(init?.headers || {}) } });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) throw new Error(json.message || `Request failed (${res.status})`);
  return { data: json.data as T, meta: json.meta };
}

export type ProviderName = 'openai' | 'gemini' | 'anthropic' | 'elevenlabs';
export const PROVIDER_LABELS: Record<ProviderName, string> = { openai: 'OpenAI', gemini: 'Google Gemini', anthropic: 'Anthropic Claude', elevenlabs: 'ElevenLabs (audio only)' };
export const OPERATION_LABELS: Record<string, string> = {
  textLearning: 'Product text learning', imageAnalysis: 'Image analysis', textEmbedding: 'Text embeddings',
  imageEmbedding: 'Image-description embeddings', searchIntent: 'Search intent understanding',
};

export interface AiModel { id: string; provider: ProviderName; tier: 'budget' | 'advanced'; kind: 'chat' | 'embedding' | 'audio'; vision?: boolean }
export interface AiConfigPayload {
  config: any; keys: Record<ProviderName, { configured: boolean; masked: string | null }>; budget: any; counts: any; models: AiModel[];
}
