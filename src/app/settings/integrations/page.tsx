'use client';

import { useState, useEffect, useMemo } from 'react';
import { API_BASE } from '@/lib/api';
import { AdminLayout } from '@/components/layout/admin-layout';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/components/ui/toast';
import {
  Zap,
  Check,
  Eye,
  EyeOff,
  Copy,
  Key,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
  BrainCircuit,
  MapPin,
  Cloud,
  MessageSquare,
  Bell,
  Layers,
  CheckCircle2,
  Clock,
  ChevronDown,
} from '@/components/icons/fa-icons';
import { cn } from '@/lib/utils';

type ProviderKey = 'razorpay' | 'google' | 'aws' | 'msg91' | 'firebase';
type FilterMode = 'all' | 'connected' | 'unconfigured';

function authHeaders(): HeadersInit {
  const token =
    typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export default function IntegrationsSettingsPage() {
  const [filterMode, setFilterMode] = useState<FilterMode>('all');

  const [razorpay, setRazorpay] = useState({
    key_id: '',
    key_secret: '',
    webhook_secret: '',
    webhook_url: '',
  });
  const [google, setGoogle] = useState({
    gemini_api_key: '',
    maps_api_key: '',
  });
  const [aws, setAws] = useState({
    access_key_id: '',
    secret_access_key: '',
    region: 'ap-south-1',
    bucket_name: '',
  });
  const [msg91, setMsg91] = useState({
    auth_key: '',
    sender_id: 'FCISEL',
    dlt_te_id: '',
    flow_id: '',
  });
  const [firebase, setFirebase] = useState({
    api_key: '',
    project_id: '',
    messaging_sender_id: '',
    app_id: '',
    fcm_server_key: '',
  });

  // Show/Hide password states
  const [showRzpSecret, setShowRzpSecret] = useState(false);
  const [showRzpWebhookSecret, setShowRzpWebhookSecret] = useState(false);
  const [showGemini, setShowGemini] = useState(false);
  const [showMaps, setShowMaps] = useState(false);
  const [showAwsSecret, setShowAwsSecret] = useState(false);
  const [showMsg91Auth, setShowMsg91Auth] = useState(false);
  const [showFirebaseKey, setShowFirebaseKey] = useState(false);
  const [showFcmServerKey, setShowFcmServerKey] = useState(false);

  // Test Connection States
  const [testingRazorpay, setTestingRazorpay] = useState(false);
  const [razorpayTestResult, setRazorpayTestResult] = useState<
    'success' | 'fail' | null
  >(null);

  const [testingGoogle, setTestingGoogle] = useState(false);
  const [googleTestResult, setGoogleTestResult] = useState<
    'success' | 'fail' | null
  >(null);

  const [testingAws, setTestingAws] = useState(false);
  const [awsTestResult, setAwsTestResult] = useState<'success' | 'fail' | null>(
    null
  );

  const [testingMsg91, setTestingMsg91] = useState(false);
  const [msg91TestResult, setMsg91TestResult] = useState<
    'success' | 'fail' | null
  >(null);

  const [testingFirebase, setTestingFirebase] = useState(false);
  const [firebaseTestResult, setFirebaseTestResult] = useState<
    'success' | 'fail' | null
  >(null);

  const loadSettings = async () => {
    try {
      const res = await fetch(
        `${API_BASE}/api/v1/admin/settings/integrations`,
        { headers: authHeaders() }
      );
      const json = await res.json();
      if (res.ok && json.data) {
        if (json.data.razorpay)
          setRazorpay((prev) => ({ ...prev, ...json.data.razorpay }));
        if (json.data.google) setGoogle(json.data.google);
        if (json.data.aws) setAws(json.data.aws);
        if (json.data.msg91) setMsg91(json.data.msg91);
        if (json.data.firebase) setFirebase(json.data.firebase);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const res = await fetch(
          `${API_BASE}/api/v1/admin/settings/integrations`,
          { headers: authHeaders() }
        );
        const json = await res.json();
        if (!active) return;
        if (res.ok && json.data) {
          if (json.data.razorpay)
            setRazorpay((prev) => ({ ...prev, ...json.data.razorpay }));
          if (json.data.google) setGoogle(json.data.google);
          if (json.data.aws) setAws(json.data.aws);
          if (json.data.msg91) setMsg91(json.data.msg91);
          if (json.data.firebase) setFirebase(json.data.firebase);
        }
      } catch (err) {
        console.error(err);
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (provider: ProviderKey) => {
    try {
      const payload = {
        provider,
        settings:
          provider === 'razorpay'
            ? razorpay
            : provider === 'google'
              ? google
              : provider === 'aws'
                ? aws
                : provider === 'msg91'
                  ? msg91
                  : firebase,
      };

      const res = await fetch(
        `${API_BASE}/api/v1/admin/settings/integrations`,
        {
          method: 'PUT',
          headers: authHeaders(),
          body: JSON.stringify(payload),
        }
      );

      if (res.ok) {
        const label =
          provider === 'razorpay'
            ? 'Razorpay'
            : provider === 'google'
              ? 'Google'
              : provider === 'aws'
                ? 'AWS S3'
                : provider === 'msg91'
                  ? 'MSG91'
                  : 'Firebase';
        toast.success(`${label} credentials saved successfully.`);
        loadSettings();
      } else {
        const data = await res.json();
        toast.error(data.message || 'Failed to save settings.');
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to save settings. Please try again.');
    }
  };

  const handleDisconnect = async (
    provider: ProviderKey,
    keyName?: string
  ) => {
    const label =
      keyName === 'gemini_api_key'
        ? 'Google Gemini Vision'
        : keyName === 'maps_api_key'
          ? 'Google Places API'
          : provider === 'razorpay'
            ? 'Razorpay'
            : provider === 'aws'
              ? 'AWS S3 Bucket'
              : provider === 'msg91'
                ? 'MSG91 Gateway'
                : 'Firebase App';
    if (
      !confirm(
        `Are you sure you want to disconnect ${label}? This will clear its saved credentials.`
      )
    ) {
      return;
    }
    try {
      const emptySettings =
        provider === 'razorpay'
          ? { key_id: '', key_secret: '', webhook_secret: '' }
          : provider === 'google'
            ? {
                gemini_api_key:
                  keyName === 'gemini_api_key' ? '' : google.gemini_api_key,
                maps_api_key:
                  keyName === 'maps_api_key' ? '' : google.maps_api_key,
              }
            : provider === 'aws'
              ? {
                  access_key_id: '',
                  secret_access_key: '',
                  region: '',
                  bucket_name: '',
                }
              : provider === 'msg91'
                ? { auth_key: '', sender_id: '', dlt_te_id: '', flow_id: '' }
                : {
                    api_key: '',
                    project_id: '',
                    messaging_sender_id: '',
                    app_id: '',
                    fcm_server_key: '',
                  };

      const res = await fetch(
        `${API_BASE}/api/v1/admin/settings/integrations`,
        {
          method: 'PUT',
          headers: authHeaders(),
          body: JSON.stringify({ provider, settings: emptySettings }),
        }
      );

      if (res.ok) {
        toast.success(`${label} disconnected successfully.`);
        if (provider === 'razorpay') {
          setRazorpay({
            key_id: '',
            key_secret: '',
            webhook_secret: '',
            webhook_url: '',
          });
          setRazorpayTestResult(null);
        } else if (provider === 'google') {
          if (keyName === 'gemini_api_key') {
            setGoogle((prev) => ({ ...prev, gemini_api_key: '' }));
          } else if (keyName === 'maps_api_key') {
            setGoogle((prev) => ({ ...prev, maps_api_key: '' }));
          } else {
            setGoogle({ gemini_api_key: '', maps_api_key: '' });
          }
          setGoogleTestResult(null);
        } else if (provider === 'aws') {
          setAws({
            access_key_id: '',
            secret_access_key: '',
            region: 'ap-south-1',
            bucket_name: '',
          });
          setAwsTestResult(null);
        } else if (provider === 'msg91') {
          setMsg91({
            auth_key: '',
            sender_id: 'HOPSCH',
            dlt_te_id: '',
            flow_id: '',
          });
          setMsg91TestResult(null);
        } else {
          setFirebase({
            api_key: '',
            project_id: '',
            messaging_sender_id: '',
            app_id: '',
            fcm_server_key: '',
          });
          setFirebaseTestResult(null);
        }
      } else {
        toast.error(`Failed to disconnect ${label}.`);
      }
    } catch (err) {
      console.error(err);
      toast.error(`Failed to disconnect ${label}.`);
    }
  };

  const testConnection = async (provider: ProviderKey) => {
    if (provider === 'razorpay') {
      setTestingRazorpay(true);
      setRazorpayTestResult(null);
    } else if (provider === 'google') {
      setTestingGoogle(true);
      setGoogleTestResult(null);
    } else if (provider === 'aws') {
      setTestingAws(true);
      setAwsTestResult(null);
    } else if (provider === 'msg91') {
      setTestingMsg91(true);
      setMsg91TestResult(null);
    } else {
      setTestingFirebase(true);
      setFirebaseTestResult(null);
    }

    try {
      const res = await fetch(
        `${API_BASE}/api/v1/admin/settings/integrations/test`,
        {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({
            provider,
            settings:
              provider === 'razorpay'
                ? razorpay
                : provider === 'google'
                  ? google
                  : provider === 'aws'
                    ? aws
                    : provider === 'msg91'
                      ? msg91
                      : firebase,
          }),
        }
      );

      const outcome = res.ok ? 'success' : 'fail';
      if (provider === 'razorpay') setRazorpayTestResult(outcome);
      else if (provider === 'google') setGoogleTestResult(outcome);
      else if (provider === 'aws') setAwsTestResult(outcome);
      else if (provider === 'msg91') setMsg91TestResult(outcome);
      else setFirebaseTestResult(outcome);
    } catch {
      if (provider === 'razorpay') setRazorpayTestResult('fail');
      else if (provider === 'google') setGoogleTestResult('fail');
      else if (provider === 'aws') setAwsTestResult('fail');
      else if (provider === 'msg91') setMsg91TestResult('fail');
      else setFirebaseTestResult('fail');
    } finally {
      if (provider === 'razorpay') setTestingRazorpay(false);
      else if (provider === 'google') setTestingGoogle(false);
      else if (provider === 'aws') setTestingAws(false);
      else if (provider === 'msg91') setTestingMsg91(false);
      else setTestingFirebase(false);
    }
  };

  const copyToClipboard = (value: string, label: string) => {
    navigator.clipboard.writeText(value);
    toast.success(`Copied ${label} to clipboard.`);
  };

  const isRzpConfigured = Boolean(razorpay.key_id && razorpay.key_secret);
  const isGeminiConfigured = Boolean(google.gemini_api_key);
  const isMapsConfigured = Boolean(google.maps_api_key);
  const isAwsConfigured = Boolean(
    aws.access_key_id && aws.secret_access_key && aws.bucket_name
  );
  const isMsg91Configured = Boolean(msg91.auth_key);
  const isFirebaseConfigured = Boolean(
    firebase.fcm_server_key || (firebase.api_key && firebase.project_id)
  );

  const summary = useMemo(() => {
    const states = [
      isRzpConfigured,
      isGeminiConfigured,
      isMapsConfigured,
      isAwsConfigured,
      isMsg91Configured,
      isFirebaseConfigured,
    ];
    const connected = states.filter(Boolean).length;
    return {
      total: states.length,
      connected,
      unconfigured: states.length - connected,
    };
  }, [
    isRzpConfigured,
    isGeminiConfigured,
    isMapsConfigured,
    isAwsConfigured,
    isMsg91Configured,
    isFirebaseConfigured,
  ]);

  const shouldShow = (configured: boolean) => {
    if (filterMode === 'connected') return configured;
    if (filterMode === 'unconfigured') return !configured;
    return true;
  };

  return (
    <AdminLayout>
      <div className="space-y-6 pb-12 w-full max-w-7xl mx-auto overflow-x-hidden">
        <PageHeader
          titlePart1="Third-party"
          titlePart2="Integrations"
          badgeText="API Connections"
          subtitle="Manage credentials, API configurations and webhooks for Razorpay payments, MSG91 SMS, Firebase Push Notifications, Gemini Vision, and AWS S3."
          actions={
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F766E] bg-teal-50 border border-teal-200/80 px-4 py-2 rounded-full">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Secure Encrypted Storage</span>
            </div>
          }
        />

        {/* 3-Card Summary Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <Card className="relative overflow-hidden border-[#0F766E]/25 rounded-2xl bg-gradient-to-br from-teal-50/60 via-white to-white shadow-sm">
            <div className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-[#0F766E] via-[#14B8A6] to-[#2DD4BF]" />
            <CardContent className="p-4 sm:p-5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  Total Services
                </span>
                <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1 tabular-nums">
                  {summary.total}
                </p>
              </div>
              <div className="h-11 w-11 rounded-xl bg-[#0F766E] text-white flex items-center justify-center shrink-0">
                <Layers className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200/80 rounded-2xl bg-white shadow-sm">
            <CardContent className="p-4 sm:p-5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  Connected
                </span>
                <p className="text-2xl sm:text-3xl font-bold text-[#0F766E] mt-1 tabular-nums">
                  {summary.connected}
                </p>
              </div>
              <div className="h-11 w-11 rounded-xl bg-teal-50 border border-teal-200/70 text-[#0F766E] flex items-center justify-center shrink-0">
                <CheckCircle2 className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200/80 rounded-2xl bg-white shadow-sm">
            <CardContent className="p-4 sm:p-5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  Pending Setup
                </span>
                <p className="text-2xl sm:text-3xl font-bold text-amber-600 mt-1 tabular-nums">
                  {summary.unconfigured}
                </p>
              </div>
              <div className="h-11 w-11 rounded-xl bg-amber-50 border border-amber-200/70 text-amber-600 flex items-center justify-center shrink-0">
                <Clock className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Responsive Filter Bar */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200/80 w-full sm:w-fit">
          {(
            [
              { key: 'all', label: 'All Integrations', count: summary.total },
              {
                key: 'connected',
                label: 'Connected',
                count: summary.connected,
              },
              {
                key: 'unconfigured',
                label: 'Not Configured',
                count: summary.unconfigured,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilterMode(tab.key)}
              className={cn(
                'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer flex-1 sm:flex-initial',
                filterMode === tab.key
                  ? 'bg-white text-[#0F766E] shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  'px-1.5 py-0.5 rounded-full text-[10px] font-semibold tabular-nums',
                  filterMode === tab.key
                    ? 'bg-teal-50 text-[#0F766E]'
                    : 'bg-slate-200/70 text-slate-600'
                )}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Responsive Integration Cards Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6">
          {/* Razorpay Integration Card */}
          {shouldShow(isRzpConfigured) && (
            <IntegrationCardShell
              configured={isRzpConfigured}
              icon={Zap}
              title="Razorpay Payments"
              subtitle="Checkout gateway & webhooks"
              footer={
                <>
                  <Button
                    type="button"
                    onClick={() => handleSave('razorpay')}
                    className="w-full sm:w-auto rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white font-semibold h-10 px-5 flex items-center justify-center gap-2 text-xs cursor-pointer"
                  >
                    <Key className="h-3.5 w-3.5" />
                    {isRzpConfigured ? 'Update Key' : 'Save Key'}
                  </Button>
                  <Button
                    type="button"
                    onClick={() => testConnection('razorpay')}
                    disabled={testingRazorpay}
                    variant="outline"
                    className="w-full sm:w-auto rounded-xl border-slate-200 bg-white h-10 px-4 flex items-center justify-center gap-2 text-xs cursor-pointer"
                  >
                    <RefreshCw
                      className={cn(
                        'h-3.5 w-3.5 text-[#0F766E]',
                        testingRazorpay && 'animate-spin'
                      )}
                    />
                    Test Connection
                  </Button>
                  {isRzpConfigured && (
                    <Button
                      type="button"
                      onClick={() => handleDisconnect('razorpay')}
                      variant="ghost"
                      className="w-full sm:w-auto rounded-xl text-rose-600 hover:bg-rose-50 h-10 px-3 text-xs sm:ml-auto cursor-pointer"
                    >
                      Disconnect
                    </Button>
                  )}
                </>
              }
            >
              <SetupSteps>
                <li>
                  Log in at <strong>dashboard.razorpay.com</strong>
                </li>
                <li>
                  Go to <strong>Settings → API Keys</strong> and copy Key ID
                  &amp; Key Secret
                </li>
                <li>
                  Add Webhook URL:{' '}
                  <code className="bg-white border border-slate-200 px-1.5 py-0.5 rounded font-mono text-[11px] text-[#0F766E]">
                    /api/webhooks/razorpay
                  </code>
                </li>
                <li>
                  Subscribe to{' '}
                  <code className="text-[11px]">payment.captured</code>,{' '}
                  <code className="text-[11px]">payment.failed</code>,{' '}
                  <code className="text-[11px]">refund.processed</code>
                </li>
              </SetupSteps>

              {isRzpConfigured && (
                <ActiveKeyRow
                  value={razorpay.key_id}
                  onCopy={() => copyToClipboard(razorpay.key_id, 'Key ID')}
                />
              )}

              <div className="space-y-3.5">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="rzpKeyId"
                    className="text-xs font-semibold text-slate-600 uppercase tracking-wider"
                  >
                    Razorpay Key ID
                  </Label>
                  <Input
                    id="rzpKeyId"
                    value={razorpay.key_id}
                    onChange={(e) =>
                      setRazorpay({ ...razorpay, key_id: e.target.value })
                    }
                    placeholder="rzp_live_xxxxxxxxxxxxxx"
                    className="rounded-xl border-slate-200 focus:border-[#0F766E] h-10 text-base sm:text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="rzpKeySecret"
                      className="text-xs font-semibold text-slate-600 uppercase tracking-wider"
                    >
                      Key Secret
                    </Label>
                    <PasswordInput
                      id="rzpKeySecret"
                      value={razorpay.key_secret}
                      onChange={(v) =>
                        setRazorpay({ ...razorpay, key_secret: v })
                      }
                      placeholder="Enter Key Secret"
                      visible={showRzpSecret}
                      onToggleVisible={() => setShowRzpSecret(!showRzpSecret)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="rzpWebhookSecret"
                      className="text-xs font-semibold text-slate-600 uppercase tracking-wider"
                    >
                      Webhook Secret
                    </Label>
                    <PasswordInput
                      id="rzpWebhookSecret"
                      value={razorpay.webhook_secret}
                      onChange={(v) =>
                        setRazorpay({ ...razorpay, webhook_secret: v })
                      }
                      placeholder="Enter Webhook Secret"
                      visible={showRzpWebhookSecret}
                      onToggleVisible={() =>
                        setShowRzpWebhookSecret(!showRzpWebhookSecret)
                      }
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="rzpWebhookUrl"
                    className="text-xs font-semibold text-slate-600 uppercase tracking-wider"
                  >
                    Razorpay Webhook URL
                  </Label>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 min-w-0">
                    <Input
                      id="rzpWebhookUrl"
                      value={
                        razorpay.webhook_url ||
                        (typeof window !== 'undefined'
                          ? `${window.location.origin}/api/webhooks/razorpay`
                          : '')
                      }
                      onChange={(e) =>
                        setRazorpay({
                          ...razorpay,
                          webhook_url: e.target.value,
                        })
                      }
                      placeholder="https://yourdomain.com/api/webhooks/razorpay"
                      className="rounded-xl border-slate-200 focus:border-[#0F766E] h-10 font-mono text-xs min-w-0"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        copyToClipboard(
                          razorpay.webhook_url ||
                            `${window.location.origin}/api/webhooks/razorpay`,
                          'Webhook URL'
                        )
                      }
                      className="rounded-xl border-slate-200 h-10 px-3 text-xs font-semibold shrink-0"
                    >
                      <Copy className="w-3.5 h-3.5 mr-1.5" />
                      Copy URL
                    </Button>
                  </div>
                </div>
              </div>

              <TestResultBanner
                result={razorpayTestResult}
                failMessage="Connection check failed. Verify Key ID and Secret."
              />
            </IntegrationCardShell>
          )}

          {/* Google Gemini Vision Card */}
          {shouldShow(isGeminiConfigured) && (
            <IntegrationCardShell
              configured={isGeminiConfigured}
              icon={BrainCircuit}
              title="Google Gemini Vision"
              subtitle="Visual search & AI catalog tagging"
              footer={
                <>
                  <Button
                    type="button"
                    onClick={() => handleSave('google')}
                    className="w-full sm:w-auto rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white font-semibold h-10 px-5 flex items-center justify-center gap-2 text-xs cursor-pointer"
                  >
                    <Key className="h-3.5 w-3.5" />
                    {google.gemini_api_key ? 'Update Key' : 'Save Key'}
                  </Button>
                  <Button
                    type="button"
                    onClick={() => testConnection('google')}
                    disabled={testingGoogle}
                    variant="outline"
                    className="w-full sm:w-auto rounded-xl border-slate-200 bg-white h-10 px-4 flex items-center justify-center gap-2 text-xs cursor-pointer"
                  >
                    <RefreshCw
                      className={cn(
                        'h-3.5 w-3.5 text-[#0F766E]',
                        testingGoogle && 'animate-spin'
                      )}
                    />
                    Test Connection
                  </Button>
                  {google.gemini_api_key && (
                    <Button
                      type="button"
                      onClick={() =>
                        handleDisconnect('google', 'gemini_api_key')
                      }
                      variant="ghost"
                      className="w-full sm:w-auto rounded-xl text-rose-600 hover:bg-rose-50 h-10 px-3 text-xs sm:ml-auto cursor-pointer"
                    >
                      Disconnect
                    </Button>
                  )}
                </>
              }
            >
              <SetupSteps>
                <li>Log in at aistudio.google.com</li>
                <li>Select Get API Key → Create API Key</li>
                <li>Paste the key below and save</li>
              </SetupSteps>

              {google.gemini_api_key && (
                <ActiveKeyRow
                  value={google.gemini_api_key}
                  onCopy={() =>
                    copyToClipboard(google.gemini_api_key, 'Gemini API Key')
                  }
                />
              )}

              <div className="space-y-1.5">
                <Label
                  htmlFor="geminiApiKey"
                  className="text-xs font-semibold text-slate-600 uppercase tracking-wider"
                >
                  Gemini API Key
                </Label>
                <PasswordInput
                  id="geminiApiKey"
                  value={google.gemini_api_key}
                  onChange={(v) => setGoogle({ ...google, gemini_api_key: v })}
                  placeholder="AQ.Ab8RN6K37x..."
                  visible={showGemini}
                  onToggleVisible={() => setShowGemini(!showGemini)}
                />
              </div>

              <TestResultBanner
                result={googleTestResult}
                failMessage="Connection check failed. Verify API credentials."
              />
            </IntegrationCardShell>
          )}

          {/* Google Places API Card */}
          {shouldShow(isMapsConfigured) && (
            <IntegrationCardShell
              configured={isMapsConfigured}
              icon={MapPin}
              title="Google Places API"
              subtitle="Address autocomplete & geolocation"
              footer={
                <>
                  <Button
                    type="button"
                    onClick={() => handleSave('google')}
                    className="w-full sm:w-auto rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white font-semibold h-10 px-5 flex items-center justify-center gap-2 text-xs cursor-pointer"
                  >
                    <Key className="h-3.5 w-3.5" />
                    {google.maps_api_key ? 'Update Key' : 'Save Key'}
                  </Button>
                  {google.maps_api_key && (
                    <Button
                      type="button"
                      onClick={() => handleDisconnect('google', 'maps_api_key')}
                      variant="ghost"
                      className="w-full sm:w-auto rounded-xl text-rose-600 hover:bg-rose-50 h-10 px-3 text-xs sm:ml-auto cursor-pointer"
                    >
                      Disconnect
                    </Button>
                  )}
                </>
              }
            >
              <SetupSteps>
                <li>Open console.cloud.google.com</li>
                <li>Go to APIs → Credentials → Create API Key</li>
                <li>Enable Places API (New) and copy the key</li>
              </SetupSteps>

              {google.maps_api_key && (
                <ActiveKeyRow
                  value={google.maps_api_key}
                  onCopy={() =>
                    copyToClipboard(
                      google.maps_api_key,
                      'Google Places API Key'
                    )
                  }
                />
              )}

              <div className="space-y-1.5">
                <Label
                  htmlFor="googleMapsApiKey"
                  className="text-xs font-semibold text-slate-600 uppercase tracking-wider"
                >
                  Google Places API Key
                </Label>
                <PasswordInput
                  id="googleMapsApiKey"
                  value={google.maps_api_key}
                  onChange={(v) => setGoogle({ ...google, maps_api_key: v })}
                  placeholder="AIzaSyBzIu9g5..."
                  visible={showMaps}
                  onToggleVisible={() => setShowMaps(!showMaps)}
                />
                <p className="text-[11px] text-slate-400">
                  Generated from Google Cloud Console. Billing must be enabled.
                </p>
              </div>
            </IntegrationCardShell>
          )}

          {/* AWS S3 Storage Card */}
          {shouldShow(isAwsConfigured) && (
            <IntegrationCardShell
              configured={isAwsConfigured}
              icon={Cloud}
              title="AWS S3 Storage"
              subtitle="Product media & invoice bucket"
              footer={
                <>
                  <Button
                    type="button"
                    onClick={() => handleSave('aws')}
                    className="w-full sm:w-auto rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white font-semibold h-10 px-5 flex items-center justify-center gap-2 text-xs cursor-pointer"
                  >
                    <Key className="h-3.5 w-3.5" />
                    {Boolean(aws.access_key_id && aws.bucket_name)
                      ? 'Update Credentials'
                      : 'Save Credentials'}
                  </Button>
                  <Button
                    type="button"
                    onClick={() => testConnection('aws')}
                    disabled={testingAws}
                    variant="outline"
                    className="w-full sm:w-auto rounded-xl border-slate-200 bg-white h-10 px-4 flex items-center justify-center gap-2 text-xs cursor-pointer"
                  >
                    <RefreshCw
                      className={cn(
                        'h-3.5 w-3.5 text-[#0F766E]',
                        testingAws && 'animate-spin'
                      )}
                    />
                    Test Connection
                  </Button>
                  {Boolean(aws.access_key_id || aws.bucket_name) && (
                    <Button
                      type="button"
                      onClick={() => handleDisconnect('aws')}
                      variant="ghost"
                      className="w-full sm:w-auto rounded-xl text-rose-600 hover:bg-rose-50 h-10 px-3 text-xs sm:ml-auto cursor-pointer"
                    >
                      Disconnect
                    </Button>
                  )}
                </>
              }
            >
              <SetupSteps>
                <li>Log in to AWS Console → IAM → Create Access Key</li>
                <li>Copy Access Key ID and Secret Access Key</li>
                <li>Enter S3 Bucket Name and AWS Region (e.g. ap-south-1)</li>
              </SetupSteps>

              {Boolean(aws.access_key_id && aws.bucket_name) && (
                <ActiveKeyRow
                  value={`${aws.bucket_name} (${aws.region || 'ap-south-1'})`}
                  onCopy={() =>
                    copyToClipboard(aws.bucket_name, 'S3 Bucket Name')
                  }
                />
              )}

              <div className="space-y-3.5">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="awsAccessKeyId"
                    className="text-xs font-semibold text-slate-600 uppercase tracking-wider"
                  >
                    AWS Access Key ID
                  </Label>
                  <Input
                    id="awsAccessKeyId"
                    value={aws.access_key_id}
                    onChange={(e) =>
                      setAws({ ...aws, access_key_id: e.target.value })
                    }
                    placeholder="AKIAIOSFODNN7EXAMPLE"
                    className="rounded-xl border-slate-200 focus:border-[#0F766E] h-10 text-base sm:text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="awsSecretAccessKey"
                    className="text-xs font-semibold text-slate-600 uppercase tracking-wider"
                  >
                    AWS Secret Access Key
                  </Label>
                  <PasswordInput
                    id="awsSecretAccessKey"
                    value={aws.secret_access_key}
                    onChange={(v) => setAws({ ...aws, secret_access_key: v })}
                    placeholder="wJalrXUtnFEMI/K7MDENG/..."
                    visible={showAwsSecret}
                    onToggleVisible={() => setShowAwsSecret(!showAwsSecret)}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="awsRegion"
                      className="text-xs font-semibold text-slate-600 uppercase tracking-wider"
                    >
                      AWS Region
                    </Label>
                    <Input
                      id="awsRegion"
                      value={aws.region}
                      onChange={(e) => setAws({ ...aws, region: e.target.value })}
                      placeholder="ap-south-1"
                      className="rounded-xl border-slate-200 focus:border-[#0F766E] h-10 text-base sm:text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="awsBucketName"
                      className="text-xs font-semibold text-slate-600 uppercase tracking-wider"
                    >
                      Bucket Name
                    </Label>
                    <Input
                      id="awsBucketName"
                      value={aws.bucket_name}
                      onChange={(e) =>
                        setAws({ ...aws, bucket_name: e.target.value })
                      }
                      placeholder="my-app-uploads"
                      className="rounded-xl border-slate-200 focus:border-[#0F766E] h-10 text-base sm:text-sm"
                    />
                  </div>
                </div>
              </div>

              <TestResultBanner
                result={awsTestResult}
                failMessage="Connection check failed. Verify AWS credentials & bucket permissions."
              />
            </IntegrationCardShell>
          )}

          {/* MSG91 Gateway Card */}
          {shouldShow(isMsg91Configured) && (
            <IntegrationCardShell
              configured={isMsg91Configured}
              icon={MessageSquare}
              title="MSG91 SMS & OTP"
              subtitle="Transactional SMS & OTP dispatch"
              badge="TRAI DLT Ready"
              footer={
                <>
                  <Button
                    type="button"
                    onClick={() => handleSave('msg91')}
                    className="w-full sm:w-auto rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white font-semibold h-10 px-5 flex items-center justify-center gap-2 text-xs cursor-pointer"
                  >
                    <Key className="h-3.5 w-3.5" />
                    {isMsg91Configured
                      ? 'Update Credentials'
                      : 'Save Credentials'}
                  </Button>
                  <Button
                    type="button"
                    onClick={() => testConnection('msg91')}
                    disabled={testingMsg91}
                    variant="outline"
                    className="w-full sm:w-auto rounded-xl border-slate-200 bg-white h-10 px-4 flex items-center justify-center gap-2 text-xs cursor-pointer"
                  >
                    <RefreshCw
                      className={cn(
                        'h-3.5 w-3.5 text-[#0F766E]',
                        testingMsg91 && 'animate-spin'
                      )}
                    />
                    Test Connection
                  </Button>
                  {isMsg91Configured && (
                    <Button
                      type="button"
                      onClick={() => handleDisconnect('msg91')}
                      variant="ghost"
                      className="w-full sm:w-auto rounded-xl text-rose-600 hover:bg-rose-50 h-10 px-3 text-xs sm:ml-auto cursor-pointer"
                    >
                      Disconnect
                    </Button>
                  )}
                </>
              }
            >
              {msg91.auth_key && (
                <ActiveKeyRow
                  value={msg91.auth_key}
                  onCopy={() =>
                    copyToClipboard(msg91.auth_key, 'MSG91 Auth Key')
                  }
                />
              )}

              <div className="space-y-3.5">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="msg91AuthKey"
                    className="text-xs font-semibold text-slate-600 uppercase tracking-wider"
                  >
                    MSG91 Authentication Key *
                  </Label>
                  <PasswordInput
                    id="msg91AuthKey"
                    value={msg91.auth_key}
                    onChange={(v) => setMsg91({ ...msg91, auth_key: v })}
                    placeholder="e.g. 381920As78129a02910a1"
                    visible={showMsg91Auth}
                    onToggleVisible={() => setShowMsg91Auth(!showMsg91Auth)}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="msg91SenderId"
                      className="text-xs font-semibold text-slate-600 uppercase tracking-wider"
                    >
                      Sender ID
                    </Label>
                    <Input
                      id="msg91SenderId"
                      value={msg91.sender_id}
                      onChange={(e) =>
                        setMsg91({
                          ...msg91,
                          sender_id: e.target.value.toUpperCase(),
                        })
                      }
                      placeholder="FCISEL"
                      maxLength={6}
                      className="rounded-xl border-slate-200 focus:border-[#0F766E] h-10 text-xs font-mono uppercase"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="msg91DltTeId"
                      className="text-xs font-semibold text-slate-600 uppercase tracking-wider"
                    >
                      DLT Entity ID
                    </Label>
                    <Input
                      id="msg91DltTeId"
                      value={msg91.dlt_te_id}
                      onChange={(e) =>
                        setMsg91({ ...msg91, dlt_te_id: e.target.value })
                      }
                      placeholder="1707161234567890"
                      className="rounded-xl border-slate-200 focus:border-[#0F766E] h-10 text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="msg91FlowId"
                      className="text-xs font-semibold text-slate-600 uppercase tracking-wider"
                    >
                      Flow ID
                    </Label>
                    <Input
                      id="msg91FlowId"
                      value={msg91.flow_id}
                      onChange={(e) =>
                        setMsg91({ ...msg91, flow_id: e.target.value })
                      }
                      placeholder="61d8a1b2c3d4e5"
                      className="rounded-xl border-slate-200 focus:border-[#0F766E] h-10 text-xs font-mono"
                    />
                  </div>
                </div>
              </div>

              <TestResultBanner
                result={msg91TestResult}
                failMessage="Connection check failed. Please verify your MSG91 Auth Key."
              />
            </IntegrationCardShell>
          )}

          {/* Firebase Push Notification Card (FCM) */}
          {shouldShow(isFirebaseConfigured) && (
            <IntegrationCardShell
              configured={isFirebaseConfigured}
              icon={Bell}
              title="Firebase Push (FCM)"
              subtitle="Android, iOS & Web Push notifications"
              badge="Push Service"
              footer={
                <>
                  <Button
                    type="button"
                    onClick={() => handleSave('firebase')}
                    className="w-full sm:w-auto rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white font-semibold h-10 px-5 flex items-center justify-center gap-2 text-xs cursor-pointer"
                  >
                    <Key className="h-3.5 w-3.5" />
                    {Boolean(firebase.fcm_server_key || firebase.api_key)
                      ? 'Update FCM'
                      : 'Save FCM'}
                  </Button>
                  <Button
                    type="button"
                    onClick={() => testConnection('firebase')}
                    disabled={testingFirebase}
                    variant="outline"
                    className="w-full sm:w-auto rounded-xl border-slate-200 bg-white h-10 px-4 flex items-center justify-center gap-2 text-xs cursor-pointer"
                  >
                    <RefreshCw
                      className={cn(
                        'h-3.5 w-3.5 text-[#0F766E]',
                        testingFirebase && 'animate-spin'
                      )}
                    />
                    Test FCM
                  </Button>
                  {Boolean(
                    firebase.fcm_server_key ||
                      firebase.api_key ||
                      firebase.project_id
                  ) && (
                    <Button
                      type="button"
                      onClick={() => handleDisconnect('firebase')}
                      variant="ghost"
                      className="w-full sm:w-auto rounded-xl text-rose-600 hover:bg-rose-50 h-10 px-3 text-xs sm:ml-auto cursor-pointer"
                    >
                      Disconnect
                    </Button>
                  )}
                </>
              }
            >
              {(firebase.fcm_server_key || firebase.api_key) && (
                <ActiveKeyRow
                  value={firebase.fcm_server_key || firebase.api_key}
                  onCopy={() =>
                    copyToClipboard(
                      firebase.fcm_server_key || firebase.api_key,
                      'Firebase FCM Key'
                    )
                  }
                />
              )}

              <div className="space-y-3.5">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="fcmServerKey"
                    className="text-xs font-semibold text-slate-600 uppercase tracking-wider"
                  >
                    FCM Server Key / Private Key *
                  </Label>
                  <PasswordInput
                    id="fcmServerKey"
                    value={firebase.fcm_server_key}
                    onChange={(v) =>
                      setFirebase({ ...firebase, fcm_server_key: v })
                    }
                    placeholder="e.g. AAAA1234567:APA91bG..."
                    visible={showFcmServerKey}
                    onToggleVisible={() =>
                      setShowFcmServerKey(!showFcmServerKey)
                    }
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="firebaseProjectId"
                      className="text-xs font-semibold text-slate-600 uppercase tracking-wider"
                    >
                      Project ID *
                    </Label>
                    <Input
                      id="firebaseProjectId"
                      value={firebase.project_id}
                      onChange={(e) =>
                        setFirebase({ ...firebase, project_id: e.target.value })
                      }
                      placeholder="fciseller-prod"
                      className="rounded-xl border-slate-200 focus:border-[#0F766E] h-10 text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="firebaseSenderId"
                      className="text-xs font-semibold text-slate-600 uppercase tracking-wider"
                    >
                      Sender ID
                    </Label>
                    <Input
                      id="firebaseSenderId"
                      value={firebase.messaging_sender_id}
                      onChange={(e) =>
                        setFirebase({
                          ...firebase,
                          messaging_sender_id: e.target.value,
                        })
                      }
                      placeholder="109283746501"
                      className="rounded-xl border-slate-200 focus:border-[#0F766E] h-10 text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="firebaseAppId"
                      className="text-xs font-semibold text-slate-600 uppercase tracking-wider"
                    >
                      App ID
                    </Label>
                    <Input
                      id="firebaseAppId"
                      value={firebase.app_id}
                      onChange={(e) =>
                        setFirebase({ ...firebase, app_id: e.target.value })
                      }
                      placeholder="1:10928374:web:abc"
                      className="rounded-xl border-slate-200 focus:border-[#0F766E] h-10 text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="firebaseApiKey"
                    className="text-xs font-semibold text-slate-600 uppercase tracking-wider"
                  >
                    Firebase Web API Key
                  </Label>
                  <PasswordInput
                    id="firebaseApiKey"
                    value={firebase.api_key}
                    onChange={(v) => setFirebase({ ...firebase, api_key: v })}
                    placeholder="e.g. AIzaSyA1234567890..."
                    visible={showFirebaseKey}
                    onToggleVisible={() =>
                      setShowFirebaseKey(!showFirebaseKey)
                    }
                  />
                </div>
              </div>

              <TestResultBanner
                result={firebaseTestResult}
                failMessage="Connection check failed. Please verify your FCM Server Key & Project ID."
              />
            </IntegrationCardShell>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}

function IntegrationCardShell({
  configured,
  icon: Icon,
  title,
  subtitle,
  badge,
  children,
  footer,
}: {
  configured: boolean;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  subtitle: string;
  badge?: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <Card className="relative border-slate-200/90 rounded-2xl bg-white shadow-sm hover:shadow-md hover:border-[#0F766E]/40 transition-all overflow-hidden flex flex-col justify-between min-w-0">
      <div
        className={cn(
          'h-[3px] w-full',
          configured
            ? 'bg-gradient-to-r from-[#0F766E] via-[#14B8A6] to-[#2DD4BF]'
            : 'bg-slate-200/80'
        )}
      />
      <CardContent className="p-5 sm:p-6 space-y-4 flex-1 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-200/70 flex items-center justify-center text-[#0F766E] shrink-0">
              <Icon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-slate-900 text-base truncate">
                  {title}
                </h3>
                {badge && (
                  <Badge
                    variant="outline"
                    className="text-[10px] font-semibold px-2 py-0 rounded-full border-teal-200 text-[#0F766E] bg-teal-50"
                  >
                    {badge}
                  </Badge>
                )}
              </div>
              <p className="text-xs text-slate-500 truncate">{subtitle}</p>
            </div>
          </div>
          <StatusBadge configured={configured} />
        </div>

        {children}
      </CardContent>

      <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center gap-2.5">
        {footer}
      </div>
    </Card>
  );
}

function SetupSteps({ children }: { children: React.ReactNode }) {
  return (
    <details className="group rounded-xl bg-slate-50/90 border border-slate-200/70 text-xs text-slate-600">
      <summary className="flex items-center justify-between px-4 py-2.5 font-semibold text-slate-700 cursor-pointer list-none select-none">
        <span>Setup guide</span>
        <ChevronDown className="h-3.5 w-3.5 text-slate-400 transition-transform group-open:rotate-180" />
      </summary>
      <ol className="list-decimal pl-8 pr-4 pb-3.5 space-y-1">{children}</ol>
    </details>
  );
}

function StatusBadge({ configured }: { configured: boolean }) {
  if (configured) {
    return (
      <span className="text-xs font-semibold bg-teal-50 text-[#0F766E] border border-teal-200 px-2.5 py-1 rounded-full flex items-center gap-1.5 shrink-0">
        <span className="w-1.5 h-1.5 rounded-full bg-[#0F766E] animate-pulse" />
        Connected
      </span>
    );
  }
  return (
    <span className="text-xs font-semibold bg-slate-100 text-slate-500 border border-slate-200 px-2.5 py-1 rounded-full shrink-0">
      Not configured
    </span>
  );
}

function ActiveKeyRow({
  value,
  onCopy,
}: {
  value: string;
  onCopy: () => void;
}) {
  return (
    <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 flex justify-between items-center gap-2 text-xs font-mono text-slate-600 min-w-0">
      <span className="truncate">Active: {value}</span>
      <button
        onClick={onCopy}
        type="button"
        className="hover:text-[#0F766E] p-1 shrink-0 cursor-pointer"
        aria-label="Copy active key"
      >
        <Copy className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function TestResultBanner({
  result,
  failMessage,
}: {
  result: 'success' | 'fail' | null;
  failMessage: string;
}) {
  if (!result) return null;
  return (
    <div
      className={cn(
        'p-3 rounded-xl border flex items-center gap-2 text-xs font-medium',
        result === 'success'
          ? 'bg-teal-50 border-teal-200 text-[#0F766E]'
          : 'bg-rose-50 border-rose-200 text-rose-700'
      )}
    >
      {result === 'success' ? (
        <>
          <Check className="h-4 w-4 text-[#0F766E] shrink-0" />
          <span>Connection check successful</span>
        </>
      ) : (
        <>
          <AlertCircle className="h-4 w-4 text-rose-500 shrink-0" />
          <span>{failMessage}</span>
        </>
      )}
    </div>
  );
}

function PasswordInput({
  id,
  value,
  onChange,
  placeholder,
  visible,
  onToggleVisible,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  visible: boolean;
  onToggleVisible: () => void;
}) {
  return (
    <div className="relative">
      <Input
        id={id}
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="rounded-xl border-slate-200 focus:border-[#0F766E] h-10 text-base sm:text-sm pr-10"
      />
      <button
        type="button"
        onClick={onToggleVisible}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 z-10 cursor-pointer"
        aria-label={visible ? 'Hide value' : 'Show value'}
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}
