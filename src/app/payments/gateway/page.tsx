'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { API_BASE } from '@/lib/api';
import { AdminLayout } from '@/components/layout/admin-layout';
import {
  ActionButton,
  PageHeader,
  StandardCard,
  StatCard,
  StatusBadge,
} from '@/components/ui/design-system';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { AppDrawer } from '@/components/ui/app-drawer';
import {
  CheckCircle2,
  Copy,
  CreditCard,
  Eye,
  EyeOff,
  Globe,
  Plus,
  RefreshCw,
  Settings,
  ShieldCheck,
} from '@/components/icons/fa-icons';
import { toast } from '@/components/ui/toast';

interface GatewayItem {
  id: string;
  name: string;
  icon: string;
  color: string;
  apiKey: string;
  secret: string;
  webhook: string;
  sandbox?: boolean;
  active: boolean;
  features: string[];
}

const DEFAULT_GATEWAYS: GatewayItem[] = [
  {
    id: 'razorpay',
    name: 'Razorpay',
    icon: '⚡',
    color: 'text-[#0F766E] bg-[#0F766E]/10',
    apiKey: 'rzp_live_xxxxxxxxxx',
    secret: '••••••••••••••••',
    webhook: 'https://yourdomain.com/api/razorpay',
    sandbox: false,
    active: true,
    features: ['UPI', 'Cards', 'Net Banking', 'Wallets', 'EMI'],
  },
  {
    id: 'stripe',
    name: 'Stripe',
    icon: '🔷',
    color: 'text-sky-600 bg-sky-50',
    apiKey: 'pk_live_xxxxxxxxxx',
    secret: '••••••••••••••••',
    webhook: 'https://yourdomain.com/api/stripe',
    sandbox: true,
    active: false,
    features: ['Cards', 'Apple Pay', 'Google Pay', 'SEPA'],
  },
];

function authHeaders(): HeadersInit {
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export default function PaymentGatewayPage() {
  const [gatewaysList, setGatewaysList] = useState<GatewayItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});
  const [active, setActive] = useState<Record<string, boolean>>({});
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingGateway, setEditingGateway] = useState<GatewayItem | null>(null);
  const [form, setForm] = useState({
    name: '',
    apiKey: '',
    secret: '',
    webhook: '',
    sandbox: false,
  });

  const applyGateways = useCallback((list: GatewayItem[]) => {
    setGatewaysList(list);
    const activeMap: Record<string, boolean> = {};
    list.forEach((g) => {
      activeMap[g.id] = g.active;
    });
    setActive(activeMap);
  }, []);

  const fetchGateways = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/settings/payments/gateways`, {
        headers: authHeaders(),
      });
      const json: unknown = await res.json();
      if (
        res.ok &&
        json &&
        typeof json === 'object' &&
        'data' in json &&
        Array.isArray((json as { data?: unknown }).data)
      ) {
        applyGateways((json as { data: GatewayItem[] }).data);
      } else {
        applyGateways(DEFAULT_GATEWAYS);
      }
    } catch {
      applyGateways(DEFAULT_GATEWAYS);
    } finally {
      setLoading(false);
    }
  }, [applyGateways]);

  useEffect(() => {
    let cancelled = false;
    async function loadInitial() {
      try {
        const res = await fetch(`${API_BASE}/api/settings/payments/gateways`, {
          headers: authHeaders(),
        });
        const json: unknown = await res.json();
        if (!cancelled) {
          if (
            res.ok &&
            json &&
            typeof json === 'object' &&
            'data' in json &&
            Array.isArray((json as { data?: unknown }).data)
          ) {
            applyGateways((json as { data: GatewayItem[] }).data);
          } else {
            applyGateways(DEFAULT_GATEWAYS);
          }
        }
      } catch {
        if (!cancelled) {
          applyGateways(DEFAULT_GATEWAYS);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    void loadInitial();
    return () => {
      cancelled = true;
    };
  }, [applyGateways]);

  const stats = useMemo(() => {
    const activeCount = gatewaysList.filter((g) => active[g.id]).length;
    const prodCount = gatewaysList.filter((g) => !g.sandbox).length;
    const totalRails = new Set(gatewaysList.flatMap((g) => g.features || [])).size;
    return {
      total: gatewaysList.length,
      activeCount,
      prodCount,
      totalRails,
    };
  }, [gatewaysList, active]);

  const toggle = async (id: string) => {
    const nextVal = !active[id];
    setActive((a) => ({ ...a, [id]: nextVal }));
    try {
      await fetch(`${API_BASE}/api/settings/payments/gateways/${id}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ active: nextVal }),
      });
      toast.success(`Gateway ${nextVal ? 'enabled' : 'disabled'}`);
    } catch {
      toast.error('Failed to update gateway status');
    }
  };

  const toggleSecret = (id: string) =>
    setShowSecrets((s) => ({ ...s, [id]: !s[id] }));

  const copyValue = (label: string, val: string) => {
    void navigator.clipboard.writeText(val);
    toast.success(`${label} copied`);
  };

  const openAddDrawer = () => {
    setEditingGateway(null);
    setForm({ name: '', apiKey: '', secret: '', webhook: '', sandbox: false });
    setSheetOpen(true);
  };

  const openEditDrawer = (g: GatewayItem) => {
    setEditingGateway(g);
    setForm({
      name: g.name,
      apiKey: g.apiKey,
      secret: g.secret,
      webhook: g.webhook,
      sandbox: Boolean(g.sandbox),
    });
    setSheetOpen(true);
  };

  const handleSaveGateway = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingGateway) {
      const updated: GatewayItem = {
        ...editingGateway,
        name: form.name,
        apiKey: form.apiKey,
        secret: form.secret,
        webhook: form.webhook,
        sandbox: form.sandbox,
      };
      try {
        await fetch(`${API_BASE}/api/settings/payments/gateways/${editingGateway.id}`, {
          method: 'PUT',
          headers: authHeaders(),
          body: JSON.stringify(updated),
        });
      } catch {
        // fallback to local state update
      }
      setGatewaysList((prev) =>
        prev.map((item) => (item.id === editingGateway.id ? updated : item))
      );
      toast.success(`${updated.name} configuration updated`);
    } else {
      const body: GatewayItem = {
        id: form.name.toLowerCase().replace(/\s+/g, '-'),
        name: form.name,
        apiKey: form.apiKey,
        secret: form.secret,
        webhook: form.webhook,
        sandbox: form.sandbox,
        active: true,
        icon: '⚡',
        color: 'text-[#0F766E] bg-[#0F766E]/10',
        features: ['UPI', 'Cards'],
      };
      try {
        await fetch(`${API_BASE}/api/settings/payments/gateways`, {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify(body),
        });
        await fetchGateways();
      } catch {
        setGatewaysList((prev) => [...prev, body]);
        setActive((a) => ({ ...a, [body.id]: true }));
      }
      toast.success(`${body.name} gateway added`);
    }
    setSheetOpen(false);
    setForm({ name: '', apiKey: '', secret: '', webhook: '', sandbox: false });
  };

  return (
    <AdminLayout>
      <div className="space-y-6 pb-12">
        <PageHeader
          titlePart1="Payment"
          titlePart2="Gateway"
          badgeText="Finance Command Center"
          subtitle="Configure API credentials, webhooks, and live/sandbox modes for payment gateways."
          icon={<ShieldCheck className="h-5 w-5" />}
          actions={
            <>
              <ActionButton
                variant="outline"
                onClick={() => void fetchGateways()}
                disabled={loading}
                icon={<RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />}
              >
                Refresh
              </ActionButton>
              <ActionButton
                variant="primary"
                onClick={openAddDrawer}
                icon={<Plus className="h-4 w-4" />}
              >
                Add Gateway
              </ActionButton>
            </>
          }
        />

        {/* KPI Summary Strip */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            featured
            tone="teal"
            label="Active Gateways"
            value={`${stats.activeCount} / ${stats.total}`}
            subtitle="Live payment processors"
            icon={<ShieldCheck className="h-5 w-5" />}
            loading={loading}
          />
          <StatCard
            tone="emerald"
            label="Production Ready"
            value={stats.prodCount}
            subtitle="Gateways in live environment"
            icon={<Globe className="h-5 w-5" />}
            loading={loading}
          />
          <StatCard
            tone="sky"
            label="Supported Rails"
            value={stats.totalRails}
            subtitle="UPI, Cards, NetBanking & more"
            icon={<CreditCard className="h-5 w-5" />}
            loading={loading}
          />
        </div>

        <AppDrawer
          title={editingGateway ? `Configure ${editingGateway.name}` : 'Add Payment Gateway'}
          subtitle={
            editingGateway
              ? 'Update API keys, webhook endpoint, and environment mode.'
              : 'Configure a new payment gateway integration.'
          }
          open={sheetOpen}
          onClose={setSheetOpen}
          onSubmit={handleSaveGateway}
        >
          <div className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-xs font-semibold text-slate-700">
                Gateway Name
              </Label>
              <Input
                id="name"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Razorpay"
                className="h-10 rounded-xl border-slate-200"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="apiKey" className="text-xs font-semibold text-slate-700">
                API Key
              </Label>
              <Input
                id="apiKey"
                required
                value={form.apiKey}
                onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
                placeholder="e.g. rzp_live_xxxxxxxxxx"
                className="h-10 rounded-xl border-slate-200 font-mono text-xs"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="secret" className="text-xs font-semibold text-slate-700">
                Secret Key
              </Label>
              <Input
                id="secret"
                required
                type="password"
                value={form.secret}
                onChange={(e) => setForm({ ...form, secret: e.target.value })}
                placeholder="e.g. sk_live_xxxxxxxxxx"
                className="h-10 rounded-xl border-slate-200 font-mono text-xs"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="webhook" className="text-xs font-semibold text-slate-700">
                Webhook URL
              </Label>
              <Input
                id="webhook"
                value={form.webhook}
                onChange={(e) => setForm({ ...form, webhook: e.target.value })}
                placeholder="https://yourdomain.com/api/webhook"
                className="h-10 rounded-xl border-slate-200 font-mono text-xs"
              />
            </div>
            <div className="flex items-center justify-between border-t border-slate-200/80 pt-4">
              <div>
                <Label className="text-sm font-semibold text-slate-900">Sandbox Mode</Label>
                <p className="text-xs text-slate-500">Use test credentials before going live</p>
              </div>
              <Switch
                checked={form.sandbox}
                onCheckedChange={(checked) => setForm({ ...form, sandbox: checked })}
              />
            </div>
          </div>
        </AppDrawer>

        {/* Gateway Cards Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {gatewaysList.map((g) => (
            <StandardCard
              key={g.id}
              padding="lg"
              hoverable
              className={`space-y-5 ${!active[g.id] ? 'opacity-75' : ''}`}
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg ${g.color}`}
                  >
                    {g.icon}
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">{g.name}</h3>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <StatusBadge
                        label={active[g.id] ? 'Active' : 'Inactive'}
                        variant={active[g.id] ? 'success' : 'neutral'}
                        dot
                      />
                      <StatusBadge
                        label={g.sandbox ? 'Sandbox' : 'Production'}
                        variant={g.sandbox ? 'warning' : 'teal'}
                      />
                    </div>
                  </div>
                </div>
                <Switch checked={Boolean(active[g.id])} onCheckedChange={() => void toggle(g.id)} />
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700">API Key</Label>
                  <div className="relative">
                    <Input
                      value={g.apiKey}
                      readOnly
                      className="h-9 rounded-xl border-slate-200 bg-slate-50 pr-10 font-mono text-xs text-slate-700"
                    />
                    <button
                      type="button"
                      onClick={() => copyValue('API Key', g.apiKey)}
                      aria-label="Copy API key"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0F766E]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700">Secret Key</Label>
                  <div className="relative">
                    <Input
                      value={showSecrets[g.id] ? 'sk_live_••••real_secret••••' : g.secret}
                      readOnly
                      className="h-9 rounded-xl border-slate-200 bg-slate-50 pr-10 font-mono text-xs text-slate-700"
                    />
                    <button
                      type="button"
                      onClick={() => toggleSecret(g.id)}
                      aria-label="Toggle secret visibility"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    >
                      {showSecrets[g.id] ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700">Webhook URL</Label>
                  <div className="relative">
                    <Input
                      value={g.webhook}
                      readOnly
                      className="h-9 rounded-xl border-slate-200 bg-slate-50 pr-10 font-mono text-xs text-slate-700"
                    />
                    <button
                      type="button"
                      onClick={() => copyValue('Webhook URL', g.webhook)}
                      aria-label="Copy webhook URL"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0F766E]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold text-slate-500">Supported Methods</p>
                  <div className="flex flex-wrap gap-1.5">
                    {g.features.map((f) => (
                      <span
                        key={f}
                        className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                        {f}
                      </span>
                    ))}
                  </div>
                </div>

                <ActionButton
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => openEditDrawer(g)}
                  icon={<Settings className="h-3.5 w-3.5" />}
                >
                  Configure Gateway
                </ActionButton>
              </div>
            </StandardCard>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
}
