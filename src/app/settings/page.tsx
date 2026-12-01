'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { API_BASE } from '@/lib/api';
import { SELLER_CONFIG } from '@/constants/seller';
import {
  useCurrency,
  getCurrencyForCountry,
  getLanguageForCountry,
} from '@/context/currency-context';
import { AdminLayout } from '@/components/layout/admin-layout';
import { PageHeader } from '@/components/layout/page-header';
import { AdminProfileSection } from '@/components/settings/admin-profile-section';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/components/ui/toast';
import { DataTable, type ColumnDef } from '@/components/ui/data-table';
import {
  Save,
  Upload,
  Store,
  Bell,
  Palette,
  Globe,
  Settings,
  CheckCircle2,
  Volume2,
  Sliders,
  Plus,
  Search,
  Send,
  Trash2,
  Tag,
  ShoppingBag,
  Users,
  Clock,
  X,
  AlertTriangle,
  RefreshCw,
  User,
  FileText,
} from '@/components/icons/fa-icons';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  sendToAll: boolean;
  targetUsers: string[];
  isSent: boolean;
  sentAt: string;
}

function authHeaders(): HeadersInit {
  const token =
    typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalizeNotification(raw: any): NotificationItem {
  return {
    id: String(raw.id || raw._id || Math.random()),
    title: raw.title || 'System Notification',
    message: raw.message || raw.body || '',
    type: raw.type || 'general',
    sendToAll: raw.sendToAll ?? true,
    targetUsers: Array.isArray(raw.targetUsers) ? raw.targetUsers : [],
    isSent:
      raw.isSent !== undefined ? raw.isSent : raw.status === 'sent',
    sentAt: raw.sentAt
      ? new Date(raw.sentAt).toLocaleString()
      : raw.createdAt
        ? new Date(raw.createdAt).toLocaleString()
        : '',
  };
}

const notificationTypes: Record<
  string,
  { label: string; icon: typeof Tag; color: string }
> = {
  offer: {
    label: 'Offer',
    icon: Tag,
    color: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  coupon: {
    label: 'Coupon',
    icon: Tag,
    color: 'bg-teal-50 text-[#0F766E] border-teal-200',
  },
  order: {
    label: 'Order Update',
    icon: ShoppingBag,
    color: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  },
  general: {
    label: 'General',
    icon: Bell,
    color: 'bg-slate-100 text-slate-700 border-slate-200',
  },
};

export default function SettingsPage() {
  const { setCurrencyCode } = useCurrency();
  const [activeTab, setActiveTab] = useState('general');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [config, setConfig] = useState({
    storeName: SELLER_CONFIG.name,
    sellerName: SELLER_CONFIG.name,
    sellerContactNumber: SELLER_CONFIG.contactNumber,
    sellerLegalName: SELLER_CONFIG.legalName,
    sellerGstNumber: SELLER_CONFIG.gstin,
    sellerAddress: SELLER_CONFIG.address,
    sellerCity: SELLER_CONFIG.city,
    sellerState: SELLER_CONFIG.state,
    sellerPincode: SELLER_CONFIG.pincode,
    sellerEmail: SELLER_CONFIG.supportEmail,
    storeEmail: SELLER_CONFIG.supportEmail,
    storePhone: SELLER_CONFIG.contactNumber,
    storeAddress: SELLER_CONFIG.fullAddress,
    country: 'IN',
    currency: 'INR',
    language: 'en',
    timezone: 'UTC',
    metaTitle: 'Fashion City India Ltd - Luxury Fashion Store',
    metaDescription:
      'Discover premium couture fashion and high-end accessories at Fashion City India Ltd. Exquisite quality for the modern wardrobe.',
    newOrderAlerts: true,
    lowStockWarnings: true,
    weeklyDigests: false,
  });

  // Notification management state
  const [notificationsList, setNotificationsList] = useState<
    NotificationItem[]
  >([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const [notifSearch, setNotifSearch] = useState('');
  const [notifFilterType, setNotifFilterType] = useState('all');
  const [isAddNotifOpen, setIsAddNotifOpen] = useState(false);
  const [sendToAll, setSendToAll] = useState(true);
  const [notifForm, setNotifForm] = useState({
    title: '',
    type: 'general',
    message: '',
    targetUsers: '',
  });

  // Reset Data Modal State
  const [isResetOpen, setIsResetOpen] = useState(false);
  const [resetPassword, setResetPassword] = useState('');
  const [resetConfirmText, setResetConfirmText] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [availableCurrencies, setAvailableCurrencies] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [availableLanguages, setAvailableLanguages] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [availableCountries, setAvailableCountries] = useState<any[]>([]);

  const handleResetData = async (e: React.FormEvent) => {
    e.preventDefault();
    if (resetConfirmText !== 'DELETE ALL DATA' || !resetPassword) return;

    setResetLoading(true);
    setResetError(null);
    try {
      let res = await fetch(`${API_BASE}/api/v1/admin/settings/reset-data`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ password: resetPassword, scope: 'all' }),
      });
      if (!res.ok) {
        res = await fetch(`${API_BASE}/api/admin/reset-data`, {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({ password: resetPassword, scope: 'all' }),
        });
      }
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Failed to reset store data');

      toast.success('All store data has been successfully reset.');
      setIsResetOpen(false);
      setResetPassword('');
      setResetConfirmText('');
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    } catch (err: unknown) {
      setResetError(err instanceof Error ? err.message : 'Reset failed');
    } finally {
      setResetLoading(false);
    }
  };

  const fetchNotifications = useCallback(async () => {
    setNotifLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/notifications`, {
        headers: authHeaders(),
      });
      const json = await res.json();
      const rawData = json.data ?? json.notifications ?? json;
      const rawList = Array.isArray(rawData)
        ? rawData
        : Array.isArray(rawData?.notifications)
          ? rawData.notifications
          : Array.isArray(json?.notifications)
            ? json.notifications
            : [];
      setNotificationsList(rawList.map(normalizeNotification));
    } catch {
      setNotificationsList([]);
    } finally {
      setNotifLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const [setRes, curRes, langRes, cRes, notifRes] =
          await Promise.allSettled([
            fetch(`${API_BASE}/api/settings`, { headers: authHeaders() }),
            fetch(`${API_BASE}/api/settings/currencies`, {
              headers: authHeaders(),
            }),
            fetch(`${API_BASE}/api/settings/languages`, {
              headers: authHeaders(),
            }),
            fetch(`${API_BASE}/api/settings/countries`, {
              headers: authHeaders(),
            }),
            fetch(`${API_BASE}/api/notifications`, { headers: authHeaders() }),
          ]);

        if (!active) return;

        if (setRes.status === 'fulfilled' && setRes.value.ok) {
          const json = await setRes.value.json();
          if (active && json.data) {
            setConfig((prev) => ({ ...prev, ...json.data }));
          }
        }
        if (curRes.status === 'fulfilled' && curRes.value.ok) {
          const curJson = await curRes.value.json();
          if (active && curJson.data) setAvailableCurrencies(curJson.data);
        }
        if (langRes.status === 'fulfilled' && langRes.value.ok) {
          const langJson = await langRes.value.json();
          if (active && langJson.data) setAvailableLanguages(langJson.data);
        }
        if (cRes.status === 'fulfilled' && cRes.value.ok) {
          const cJson = await cRes.value.json();
          if (active && cJson.data) setAvailableCountries(cJson.data);
        }
        if (notifRes.status === 'fulfilled') {
          const json = await notifRes.value.json();
          const rawData = json.data ?? json.notifications ?? json;
          const rawList = Array.isArray(rawData)
            ? rawData
            : Array.isArray(rawData?.notifications)
              ? rawData.notifications
              : Array.isArray(json?.notifications)
                ? json.notifications
                : [];
          if (active) setNotificationsList(rawList.map(normalizeNotification));
        }
      } catch {
        // Ignore partial load errors
      }
    };
    void init();
    const tabParam =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('tab')
        : null;
    if (
      tabParam &&
      ['general', 'profile', 'store', 'notification', 'reset'].includes(
        tabParam
      )
    ) {
      queueMicrotask(() => {
        if (active) setActiveTab(tabParam);
      });
    }
    return () => {
      active = false;
    };
  }, []);

  const handleCountryChange = async (countryCode: string) => {
    let autoCurrency = getCurrencyForCountry(countryCode);
    let autoLanguage = getLanguageForCountry(countryCode);

    try {
      const res = await fetch(
        `${API_BASE}/api/settings/country-info/${countryCode}`
      );
      const json = await res.json();
      if (res.ok && json.data) {
        if (json.data.currencyCode) autoCurrency = json.data.currencyCode;
        if (json.data.languageCode) autoLanguage = json.data.languageCode;
      }
    } catch {
      // Fallback to local mapping
    }

    setConfig((prev) => ({
      ...prev,
      country: countryCode,
      currency: autoCurrency,
      language: autoLanguage,
    }));
    setCurrencyCode(autoCurrency);
    toast.info(
      `Auto-selected currency (${autoCurrency}) and language (${autoLanguage}) for ${countryCode}`
    );
  };

  const handleSave = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/settings`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(config),
      });
      if (res.ok) {
        setIsSaved(true);
        setCurrencyCode(config.currency);
        toast.success('Store configuration saved successfully');
        setTimeout(() => setIsSaved(false), 2500);
      } else {
        toast.error('Failed to save store configuration');
      }
    } catch {
      toast.error('Network error saving store configuration');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifForm.title || !notifForm.message) return;
    const body = {
      title: notifForm.title,
      type: notifForm.type,
      message: notifForm.message,
      sendToAll,
      targetUsers: sendToAll
        ? []
        : notifForm.targetUsers
            .split(',')
            .map((u) => u.trim())
            .filter(Boolean),
      isSent: false,
    };
    try {
      const res = await fetch(`${API_BASE}/api/notifications`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(body),
      });
      if (res.ok) {
        await fetchNotifications();
      } else {
        setNotificationsList((prev) => [
          normalizeNotification({ ...body, id: String(Date.now()) }),
          ...prev,
        ]);
      }
    } catch {
      setNotificationsList((prev) => [
        normalizeNotification({ ...body, id: String(Date.now()) }),
        ...prev,
      ]);
    }
    setNotifForm({ title: '', type: 'general', message: '', targetUsers: '' });
    setSendToAll(true);
    setIsAddNotifOpen(false);
  };

  const handleSendNotification = async (id: string) => {
    const formattedDate = new Date().toLocaleString();
    setNotificationsList((prev) =>
      prev.map((n) =>
        n.id === id ? { ...n, isSent: true, sentAt: formattedDate } : n
      )
    );
    try {
      await fetch(`${API_BASE}/api/notifications/${id}/send`, {
        method: 'POST',
        headers: authHeaders(),
      });
    } catch {
      // Ignore network error
    }
  };

  const handleDeleteNotification = async (id: string) => {
    setNotificationsList((prev) => prev.filter((n) => n.id !== id));
    try {
      await fetch(`${API_BASE}/api/notifications/${id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
    } catch {
      // Ignore network error
    }
  };

  const filteredNotifications = useMemo(() => {
    return notificationsList.filter((n) => {
      const matchesSearch =
        n.title.toLowerCase().includes(notifSearch.toLowerCase()) ||
        n.message.toLowerCase().includes(notifSearch.toLowerCase());
      const matchesType =
        notifFilterType === 'all' || n.type === notifFilterType;
      return matchesSearch && matchesType;
    });
  }, [notificationsList, notifSearch, notifFilterType]);

  const notifStats = useMemo(() => {
    const total = notificationsList.length;
    const sent = notificationsList.filter((n) => n.isSent).length;
    const pending = total - sent;
    const broadcast = notificationsList.filter((n) => n.sendToAll).length;
    return { total, sent, pending, broadcast };
  }, [notificationsList]);

  const notificationColumns: ColumnDef<NotificationItem>[] = [
    {
      accessorKey: 'title',
      header: 'Notification',
      cell: ({ row }) => {
        const item = row.original;
        const typeMeta = notificationTypes[item.type] || notificationTypes.general;
        const IconComp = typeMeta.icon;
        return (
          <div className="flex items-start gap-3">
            <div className={cn('p-2 rounded-lg shrink-0 mt-0.5 border', typeMeta.color)}>
              <IconComp className="h-4 w-4" />
            </div>
            <div className="min-w-0 max-w-md">
              <p className="text-xs font-semibold text-slate-900 truncate">{item.title}</p>
              <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5 whitespace-normal">{item.message}</p>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: 'type',
      header: 'Type',
      cell: ({ row }) => {
        const typeMeta = notificationTypes[row.original.type] || notificationTypes.general;
        return (
          <Badge
            variant="outline"
            className={cn('text-[10px] font-semibold capitalize border rounded-full', typeMeta.color)}
          >
            {row.original.type}
          </Badge>
        );
      },
    },
    {
      id: 'audience',
      header: 'Audience',
      accessorFn: (item) => (item.sendToAll ? Infinity : item.targetUsers?.length || 0),
      cell: ({ row }) =>
        row.original.sendToAll ? (
          <Badge
            variant="secondary"
            className="bg-teal-50 text-[#0F766E] text-[10px] font-medium border border-teal-200 rounded-full"
          >
            <Globe className="h-3 w-3 mr-1" />
            Broadcast All
          </Badge>
        ) : (
          <Badge
            variant="secondary"
            className="bg-slate-100 text-slate-700 text-[10px] font-medium border border-slate-200 rounded-full"
          >
            <Users className="h-3 w-3 mr-1" />
            {row.original.targetUsers?.length || 0} Segment Users
          </Badge>
        ),
    },
    {
      accessorKey: 'isSent',
      header: 'Status',
      cell: ({ row }) =>
        row.original.isSent ? (
          <div className="space-y-0.5">
            <Badge className="bg-teal-50 text-[#0F766E] border border-teal-200 text-[10px] font-semibold rounded-full">
              <CheckCircle2 className="h-3 w-3 mr-1" />
              Sent
            </Badge>
            {row.original.sentAt && <p className="text-[10px] text-slate-400 font-mono">{row.original.sentAt}</p>}
          </div>
        ) : (
          <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 text-[10px] font-medium rounded-full">
            <Clock className="h-3 w-3 mr-1" />
            Draft / Pending
          </Badge>
        ),
    },
    {
      id: 'actions',
      header: 'Actions',
      meta: { align: 'right' },
      cell: ({ row }) => (
        <div className="flex items-center justify-end gap-1.5">
          {!row.original.isSent && (
            <Button
              type="button"
              size="sm"
              onClick={() => handleSendNotification(row.original.id)}
              className="h-7 px-2.5 bg-[#0F766E] hover:bg-[#115E59] text-white text-[11px] font-semibold rounded-lg gap-1 cursor-pointer"
            >
              <Send className="h-3 w-3" />
              Dispatch
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            aria-label="Delete notification"
            onClick={() => handleDeleteNotification(row.original.id)}
            className="h-7 w-7 p-0 text-rose-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6 pb-12">
        <PageHeader
          titlePart1="System"
          titlePart2="Settings"
          badgeText="System Configuration"
          subtitle="Configure store metadata, seller invoicing details, localization, and notification broadcasts."
          actions={
            <div className="flex items-center gap-2.5">
              <Link
                href="/profile"
                className="inline-flex items-center gap-2 rounded-full h-10 px-4 border border-slate-200 bg-white text-slate-700 hover:bg-teal-50 hover:text-[#0F766E] hover:border-[#0F766E]/40 text-xs font-semibold transition-all shadow-sm"
              >
                <User className="h-3.5 w-3.5 text-[#0F766E]" />
                Admin Profile
              </Link>
              <Button
                type="button"
                onClick={handleSave}
                disabled={isLoading}
                className="rounded-full h-10 px-5 bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold flex items-center gap-2 cursor-pointer shadow-sm shadow-[#0F766E]/20"
              >
                {isLoading ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    Saving...
                  </>
                ) : isSaved ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Saved
                  </>
                ) : (
                  <>
                    <Save className="h-3.5 w-3.5" />
                    Save Changes
                  </>
                )}
              </Button>
            </div>
          }
        />

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-slate-100 p-1 border border-slate-200/80 rounded-xl flex overflow-x-auto w-full md:w-fit justify-start h-auto gap-1">
            <TabsTrigger
              value="general"
              className="rounded-lg py-2 px-4 text-xs font-semibold gap-2 data-[state=active]:bg-white data-[state=active]:text-[#0F766E] data-[state=active]:shadow-xs cursor-pointer"
            >
              <Settings className="h-3.5 w-3.5" />
              General Settings
            </TabsTrigger>
            <TabsTrigger
              value="profile"
              className="rounded-lg py-2 px-4 text-xs font-semibold gap-2 data-[state=active]:bg-white data-[state=active]:text-[#0F766E] data-[state=active]:shadow-xs cursor-pointer"
            >
              <User className="h-3.5 w-3.5" />
              Admin Profile
            </TabsTrigger>
            <TabsTrigger
              value="store"
              className="rounded-lg py-2 px-4 text-xs font-semibold gap-2 data-[state=active]:bg-white data-[state=active]:text-[#0F766E] data-[state=active]:shadow-xs cursor-pointer"
            >
              <Palette className="h-3.5 w-3.5" />
              Store Branding
            </TabsTrigger>
            <TabsTrigger
              value="notification"
              className="rounded-lg py-2 px-4 text-xs font-semibold flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:text-[#0F766E] data-[state=active]:shadow-xs cursor-pointer"
            >
              <Bell className="h-3.5 w-3.5" />
              <span>Notifications</span>
              <Badge
                variant="secondary"
                className="bg-teal-50 text-[#0F766E] border border-teal-200/60 text-[10px] px-1.5 py-0 h-4 tabular-nums"
              >
                {notificationsList.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger
              value="reset"
              className="rounded-lg py-2 px-4 text-xs font-semibold text-rose-600 hover:text-rose-700 data-[state=active]:bg-rose-50 data-[state=active]:text-rose-700 flex items-center gap-1.5 cursor-pointer"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>Data Reset</span>
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: GENERAL SETTINGS */}
          <TabsContent value="general" className="mt-0 space-y-6">
            <Card className="border-slate-200/80 rounded-2xl bg-white shadow-sm">
              <CardContent className="p-6 space-y-6">
                <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
                  <div className="p-2.5 rounded-xl bg-teal-50 border border-teal-200/70 text-[#0F766E]">
                    <Store className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">
                      General Store Configuration
                    </h3>
                    <p className="text-xs text-slate-500">
                      Set key contact details and localized store coordinates.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="storeName"
                      className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Store Name
                    </Label>
                    <Input
                      id="storeName"
                      value={config.storeName}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          storeName: e.target.value,
                        }))
                      }
                      className="h-10 rounded-xl border-slate-200 focus:border-[#0F766E]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="storeEmail"
                      className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Store Email
                    </Label>
                    <Input
                      id="storeEmail"
                      type="email"
                      value={config.storeEmail}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          storeEmail: e.target.value,
                        }))
                      }
                      className="h-10 rounded-xl border-slate-200 focus:border-[#0F766E]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="sellerName"
                      className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]"
                    >
                      Seller Display Name
                    </Label>
                    <Input
                      id="sellerName"
                      value={config.sellerName}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          sellerName: e.target.value,
                        }))
                      }
                      placeholder="e.g. Fashion City India Ltd"
                      className="h-10 rounded-xl border-teal-200 focus:border-[#0F766E]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="sellerContactNumber"
                      className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]"
                    >
                      Seller Contact Phone
                    </Label>
                    <Input
                      id="sellerContactNumber"
                      type="tel"
                      value={config.sellerContactNumber}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          sellerContactNumber: e.target.value,
                        }))
                      }
                      placeholder="e.g. +91 96015 11596"
                      className="h-10 rounded-xl border-teal-200 focus:border-[#0F766E]"
                    />
                  </div>
                </div>

                {/* Seller Legal Details */}
                <div className="rounded-2xl border border-[#0F766E]/25 bg-teal-50/35 p-5 space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-[#0F766E] text-white shrink-0 mt-0.5">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
                        Seller Legal Details — Invoice &ldquo;Sold By&rdquo;
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        These details appear on every tax invoice under
                        &ldquo;Sold By&rdquo;. Enter your registered company
                        information.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="sellerLegalName"
                        className="text-xs font-semibold uppercase tracking-wider text-slate-600"
                      >
                        Registered Legal Entity Name
                      </Label>
                      <Input
                        id="sellerLegalName"
                        value={config.sellerLegalName}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            sellerLegalName: e.target.value,
                          }))
                        }
                        placeholder="e.g. Fashion City India Ltd"
                        className="h-10 rounded-xl border-slate-200 bg-white focus:border-[#0F766E]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="sellerGstNumber"
                        className="text-xs font-semibold uppercase tracking-wider text-slate-600"
                      >
                        GSTIN
                      </Label>
                      <Input
                        id="sellerGstNumber"
                        value={config.sellerGstNumber}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            sellerGstNumber: e.target.value.toUpperCase(),
                          }))
                        }
                        placeholder="e.g. 24GUKPS9446A1ZA"
                        maxLength={15}
                        className="h-10 rounded-xl border-slate-200 bg-white focus:border-[#0F766E] font-mono tracking-wider"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="sellerAddress"
                      className="text-xs font-semibold uppercase tracking-wider text-slate-600"
                    >
                      Registered Office / Street Address
                    </Label>
                    <Input
                      id="sellerAddress"
                      value={config.sellerAddress}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          sellerAddress: e.target.value,
                        }))
                      }
                      placeholder="e.g. F/7 Jethabhai Park, Narayan Nagar Road, Paldi"
                      className="h-10 rounded-xl border-slate-200 bg-white focus:border-[#0F766E]"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="sellerCity"
                        className="text-xs font-semibold uppercase tracking-wider text-slate-600"
                      >
                        City
                      </Label>
                      <Input
                        id="sellerCity"
                        value={config.sellerCity}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            sellerCity: e.target.value,
                          }))
                        }
                        className="h-10 rounded-xl border-slate-200 bg-white focus:border-[#0F766E]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="sellerState"
                        className="text-xs font-semibold uppercase tracking-wider text-slate-600"
                      >
                        State
                      </Label>
                      <Input
                        id="sellerState"
                        value={config.sellerState}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            sellerState: e.target.value,
                          }))
                        }
                        className="h-10 rounded-xl border-slate-200 bg-white focus:border-[#0F766E]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="sellerPincode"
                        className="text-xs font-semibold uppercase tracking-wider text-slate-600"
                      >
                        Pincode
                      </Label>
                      <Input
                        id="sellerPincode"
                        value={config.sellerPincode}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            sellerPincode: e.target.value,
                          }))
                        }
                        maxLength={6}
                        className="h-10 rounded-xl border-slate-200 bg-white focus:border-[#0F766E]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="sellerEmail"
                      className="text-xs font-semibold uppercase tracking-wider text-slate-600"
                    >
                      Seller Legal / Invoicing Email
                    </Label>
                    <Input
                      id="sellerEmail"
                      type="email"
                      value={config.sellerEmail}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          sellerEmail: e.target.value,
                        }))
                      }
                      className="h-10 rounded-xl border-slate-200 bg-white focus:border-[#0F766E]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="storePhone"
                      className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Store Hotline Phone
                    </Label>
                    <Input
                      id="storePhone"
                      type="tel"
                      value={config.storePhone}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          storePhone: e.target.value,
                        }))
                      }
                      className="h-10 rounded-xl border-slate-200 focus:border-[#0F766E]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="storeAddress"
                      className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      HQ Store Address
                    </Label>
                    <Input
                      id="storeAddress"
                      value={config.storeAddress}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          storeAddress: e.target.value,
                        }))
                      }
                      className="h-10 rounded-xl border-slate-200 focus:border-[#0F766E]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-slate-100">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="storeCountry"
                      className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Country Region
                    </Label>
                    <select
                      id="storeCountry"
                      value={config.country || 'IN'}
                      onChange={(e) => handleCountryChange(e.target.value)}
                      className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm focus:border-[#0F766E] outline-none cursor-pointer font-semibold text-[#0F766E]"
                    >
                      {availableCountries.length > 0 ? (
                        availableCountries.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.name} ({c.code})
                          </option>
                        ))
                      ) : (
                        <>
                          <option value="IN">India (IN)</option>
                          <option value="US">United States (US)</option>
                          <option value="GB">United Kingdom (GB)</option>
                          <option value="AE">UAE (AE)</option>
                          <option value="CA">Canada (CA)</option>
                          <option value="DE">Germany (DE)</option>
                          <option value="FR">France (FR)</option>
                          <option value="ES">Spain (ES)</option>
                          <option value="MY">Malaysia (MY)</option>
                          <option value="AU">Australia (AU)</option>
                        </>
                      )}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="currency"
                      className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Default Currency
                    </Label>
                    <select
                      id="currency"
                      value={config.currency}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          currency: e.target.value,
                        }))
                      }
                      className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm focus:border-[#0F766E] outline-none cursor-pointer"
                    >
                      {availableCurrencies.length > 0 ? (
                        availableCurrencies.map((c) => (
                          <option key={c.code || c.id} value={c.code}>
                            {c.code} ({c.symbol || ''}) - {c.name}
                          </option>
                        ))
                      ) : (
                        <>
                          <option value="INR">INR (₹) - Indian Rupee</option>
                          <option value="USD">USD ($) - US Dollar</option>
                          <option value="EUR">EUR (€) - Euro</option>
                          <option value="GBP">GBP (£) - British Pound</option>
                        </>
                      )}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="language"
                      className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      System Language
                    </Label>
                    <select
                      id="language"
                      value={config.language}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          language: e.target.value,
                        }))
                      }
                      className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm focus:border-[#0F766E] outline-none cursor-pointer"
                    >
                      {availableLanguages.length > 0 ? (
                        availableLanguages.map((l) => (
                          <option key={l.code || l.id} value={l.code}>
                            {l.flag || ''} {l.name} ({l.code})
                          </option>
                        ))
                      ) : (
                        <>
                          <option value="en">English (en)</option>
                          <option value="hi">Hindi (hi)</option>
                          <option value="es">Spanish (es)</option>
                          <option value="fr">French (fr)</option>
                        </>
                      )}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="timezone"
                      className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Timezone
                    </Label>
                    <select
                      id="timezone"
                      value={config.timezone}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          timezone: e.target.value,
                        }))
                      }
                      className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm focus:border-[#0F766E] outline-none cursor-pointer"
                    >
                      <option value="UTC">UTC</option>
                      <option value="EST">EST</option>
                      <option value="PST">PST</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <Button
                    type="button"
                    onClick={handleSave}
                    disabled={isLoading}
                    className="rounded-xl bg-[#0F766E] text-white hover:bg-[#115E59] shadow-sm h-10 px-6 cursor-pointer flex items-center gap-2 text-xs font-semibold"
                  >
                    {isLoading ? (
                      'Saving Changes...'
                    ) : isSaved ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" /> Config Saved
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4" /> Save Configuration
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB: ADMIN PROFILE */}
          <TabsContent value="profile" className="mt-0">
            <AdminProfileSection />
          </TabsContent>

          {/* TAB 2: STORE BRANDING */}
          <TabsContent value="store" className="mt-0">
            <Card className="border-slate-200/80 rounded-2xl bg-white shadow-sm">
              <CardContent className="p-6 space-y-6">
                <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
                  <div className="p-2.5 rounded-xl bg-teal-50 border border-teal-200/70 text-[#0F766E]">
                    <Palette className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">
                      Branding &amp; SEO Settings
                    </h3>
                    <p className="text-xs text-slate-500">
                      Customize client-facing storefront logo assets and SEO
                      metadata.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Store Logo Asset
                    </Label>
                    <div className="border-2 border-dashed border-slate-200 hover:border-[#0F766E]/50 hover:bg-teal-50/40 transition-all rounded-2xl p-6 text-center cursor-pointer">
                      <Upload className="h-7 w-7 mx-auto text-slate-400 mb-2" />
                      <p className="text-xs font-semibold text-slate-800">
                        Click to upload logo PNG
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Recommended 200x200px
                      </p>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Favicon Icon Asset
                    </Label>
                    <div className="border-2 border-dashed border-slate-200 hover:border-[#0F766E]/50 hover:bg-teal-50/40 transition-all rounded-2xl p-6 text-center cursor-pointer">
                      <Upload className="h-7 w-7 mx-auto text-slate-400 mb-2" />
                      <p className="text-xs font-semibold text-slate-800">
                        Click to upload favicon ICO
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Recommended 32x32px
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="metaTitle"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Default SEO Meta Title
                  </Label>
                  <Input
                    id="metaTitle"
                    value={config.metaTitle}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        metaTitle: e.target.value,
                      }))
                    }
                    className="h-10 rounded-xl border-slate-200 focus:border-[#0F766E]"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="metaDescription"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Default SEO Meta Description
                  </Label>
                  <Textarea
                    id="metaDescription"
                    rows={3}
                    value={config.metaDescription}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        metaDescription: e.target.value,
                      }))
                    }
                    className="rounded-xl border-slate-200 bg-white resize-none text-sm p-3 focus:border-[#0F766E]"
                  />
                </div>

                <div className="flex justify-end pt-2">
                  <Button
                    type="button"
                    onClick={handleSave}
                    disabled={isLoading}
                    className="rounded-xl bg-[#0F766E] text-white hover:bg-[#115E59] h-10 px-6 cursor-pointer flex items-center gap-2 text-xs font-semibold"
                  >
                    {isLoading ? (
                      'Saving Changes...'
                    ) : isSaved ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" /> Brand Asset Saved
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4" /> Save Brand Details
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 3: NOTIFICATIONS */}
          <TabsContent value="notification" className="mt-0 space-y-6">
            <Card className="border-slate-200/80 rounded-2xl bg-white shadow-sm">
              <CardContent className="p-6 space-y-5">
                <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
                  <div className="p-2.5 rounded-xl bg-teal-50 border border-teal-200/70 text-[#0F766E]">
                    <Bell className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">
                      Automated Alert Triggers
                    </h3>
                    <p className="text-xs text-slate-500">
                      Configure system-level automatic notification alerts and
                      email briefs.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="flex items-center justify-between p-4 border border-slate-200/80 rounded-xl bg-slate-50/60">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-teal-50 border border-teal-200/70 text-[#0F766E] rounded-lg shrink-0">
                        <Store className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-900">
                          New Order Alerts
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Triggers on new sales
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={config.newOrderAlerts}
                      onCheckedChange={(v) =>
                        setConfig((prev) => ({ ...prev, newOrderAlerts: v }))
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 border border-slate-200/80 rounded-xl bg-slate-50/60">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-amber-50 border border-amber-200/70 text-amber-600 rounded-lg shrink-0">
                        <Sliders className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-900">
                          Low Stock Warnings
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Low inventory alerts
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={config.lowStockWarnings}
                      onCheckedChange={(v) =>
                        setConfig((prev) => ({ ...prev, lowStockWarnings: v }))
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 border border-slate-200/80 rounded-xl bg-slate-50/60">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-cyan-50 border border-cyan-200/70 text-cyan-700 rounded-lg shrink-0">
                        <Volume2 className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-900">
                          Weekly Digests
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Summary email reports
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={config.weeklyDigests}
                      onCheckedChange={(v) =>
                        setConfig((prev) => ({ ...prev, weeklyDigests: v }))
                      }
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200/80 rounded-2xl bg-white shadow-sm overflow-hidden">
              <CardContent className="p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-semibold text-slate-900">
                        All Broadcast Notifications
                      </h3>
                      <Badge
                        variant="outline"
                        className="text-[10px] font-mono bg-teal-50 text-[#0F766E] border-teal-200 rounded-full"
                      >
                        {notifStats.total} Total
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Manage, dispatch, and review push broadcasts sent across
                      the application.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      onClick={fetchNotifications}
                      variant="outline"
                      size="sm"
                      className="rounded-xl h-9 px-3 border-slate-200 text-xs gap-1.5"
                    >
                      <RefreshCw
                        className={cn(
                          'h-3.5 w-3.5 text-[#0F766E]',
                          notifLoading && 'animate-spin'
                        )}
                      />
                      Refresh
                    </Button>
                    <Button
                      type="button"
                      onClick={() => setIsAddNotifOpen(true)}
                      className="rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white h-9 px-4 text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-sm"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Send Notification
                    </Button>
                  </div>
                </div>

                {/* KPI Summary Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 border border-slate-200/80 rounded-xl bg-slate-50/70">
                    <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                      Total
                    </span>
                    <p className="text-lg font-bold text-slate-900 mt-0.5 tabular-nums">
                      {notifStats.total}
                    </p>
                  </div>
                  <div className="p-3.5 border border-teal-200 rounded-xl bg-teal-50/60">
                    <span className="text-[10px] font-semibold text-[#0F766E] uppercase tracking-wider">
                      Dispatched
                    </span>
                    <p className="text-lg font-bold text-[#0F766E] mt-0.5 tabular-nums">
                      {notifStats.sent}
                    </p>
                  </div>
                  <div className="p-3.5 border border-amber-200 rounded-xl bg-amber-50/60">
                    <span className="text-[10px] font-semibold text-amber-700 uppercase tracking-wider">
                      Draft / Pending
                    </span>
                    <p className="text-lg font-bold text-amber-700 mt-0.5 tabular-nums">
                      {notifStats.pending}
                    </p>
                  </div>
                  <div className="p-3.5 border border-cyan-200 rounded-xl bg-cyan-50/60">
                    <span className="text-[10px] font-semibold text-cyan-700 uppercase tracking-wider">
                      Broadcast All
                    </span>
                    <p className="text-lg font-bold text-cyan-700 mt-0.5 tabular-nums">
                      {notifStats.broadcast}
                    </p>
                  </div>
                </div>

                {/* Search & Filter Bar */}
                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <div className="relative flex-1 w-full">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <Input
                      placeholder="Search notifications by title or message..."
                      value={notifSearch}
                      onChange={(e) => setNotifSearch(e.target.value)}
                      className="pl-9 h-9 rounded-xl border-slate-200 text-xs bg-slate-50/70"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
                    {['all', 'general', 'offer', 'coupon', 'order'].map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setNotifFilterType(t)}
                        className={cn(
                          'text-xs px-3 py-1.5 rounded-lg font-medium capitalize transition-all cursor-pointer whitespace-nowrap',
                          notifFilterType === t
                            ? 'bg-[#0F766E] text-white font-semibold'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                        )}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Notifications Table */}
                <div className="border border-slate-200/80 rounded-xl overflow-hidden bg-white">
                  <div className="admin-table-scroll overflow-x-auto">
                    <DataTable
                      columns={notificationColumns}
                      data={filteredNotifications}
                      loading={notifLoading}
                      pageSize={10}
                      noun="notifications"
                      getRowId={(n) => String(n.id)}
                      empty={
                        <div className="space-y-1 text-xs">
                          <Bell className="h-6 w-6 mx-auto text-slate-300 mb-1" />
                          <p className="font-semibold text-slate-700">No notifications found</p>
                          <p className="text-[11px] text-slate-400">Create a new broadcast using the button above.</p>
                        </div>
                      }
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 4: DATA RESET */}
          <TabsContent value="reset" className="mt-0 space-y-6">
            <Card className="border-rose-200 bg-white rounded-2xl overflow-hidden shadow-sm">
              <CardContent className="p-6 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-3.5">
                    <div className="p-3 bg-rose-50 text-rose-600 rounded-xl border border-rose-200">
                      <AlertTriangle className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">
                        Danger Zone — Reset All Store Data
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5 max-w-xl">
                        Permanently delete products, orders, inventory,
                        customers, reviews, and transactions. Admin user
                        accounts and Tax Rules will be preserved.
                      </p>
                    </div>
                  </div>
                  <Badge
                    variant="outline"
                    className="bg-rose-50 text-rose-600 border-rose-200 px-3 py-1 font-semibold text-xs rounded-full w-fit"
                  >
                    High Risk
                  </Badge>
                </div>

                <div className="bg-rose-50/60 border border-rose-200/80 rounded-xl p-4 space-y-2 text-xs text-rose-700 font-medium">
                  <p className="font-bold text-sm text-rose-800">
                    Summary of Data Purge Operations:
                  </p>
                  <ul className="list-disc pl-5 space-y-1 text-xs">
                    <li>
                      All Products, Variants, Images, and Inventory movements
                    </li>
                    <li>
                      All Orders, Invoices, Payment history, and Return requests
                    </li>
                    <li>
                      All Customer Accounts (Admin user accounts remain
                      preserved)
                    </li>
                    <li>
                      All Carts, Wishlists, Reviews, FAQs, Support Tickets, and
                      Coupons
                    </li>
                    <li>
                      All Analytics logs, Notifications, and System activity
                      history
                    </li>
                  </ul>
                </div>

                <div className="flex justify-end pt-2">
                  <Button
                    type="button"
                    variant="destructive"
                    className="bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs px-6 h-10 rounded-xl flex items-center gap-2 cursor-pointer shadow-sm"
                    onClick={() => setIsResetOpen(true)}
                  >
                    <Trash2 className="h-4 w-4" />
                    Reset Store Data
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Two-Step Verification Modal for Data Reset */}
        {isResetOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white border border-rose-200 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-rose-600">
                  <AlertTriangle className="h-5 w-5" />
                  <h3 className="text-lg font-bold">
                    Confirm System Data Reset
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsResetOpen(false);
                    setResetError(null);
                  }}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 space-y-1 font-medium">
                <p className="font-bold">High-Risk Action Warning</p>
                <p>
                  This will permanently wipe all transactions, orders,
                  inventory, products, and customer records from the database.
                  This action cannot be undone.
                </p>
              </div>

              {resetError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-xs text-rose-700 font-semibold">
                  {resetError}
                </div>
              )}

              <form onSubmit={handleResetData} className="space-y-4">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="adminPassword"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-600"
                  >
                    Step 1: Re-enter Admin Password *
                  </Label>
                  <Input
                    id="adminPassword"
                    type="password"
                    placeholder="Enter your current admin password"
                    value={resetPassword}
                    onChange={(e) => setResetPassword(e.target.value)}
                    required
                    className="h-10 text-xs rounded-xl border-slate-200 bg-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="confirmString"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-600"
                  >
                    Step 2: Type &ldquo;DELETE ALL DATA&rdquo; to confirm *
                  </Label>
                  <Input
                    id="confirmString"
                    type="text"
                    placeholder="DELETE ALL DATA"
                    value={resetConfirmText}
                    onChange={(e) => setResetConfirmText(e.target.value)}
                    required
                    className="h-10 text-xs font-mono font-bold rounded-xl border-slate-200 bg-white"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setIsResetOpen(false);
                      setResetError(null);
                    }}
                    className="rounded-xl h-10 px-4 text-xs font-semibold border-slate-200 cursor-pointer"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="destructive"
                    disabled={
                      resetLoading ||
                      resetConfirmText !== 'DELETE ALL DATA' ||
                      !resetPassword
                    }
                    className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white h-10 px-5 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                  >
                    {resetLoading
                      ? 'Wiping Data...'
                      : 'I understand, wipe all data'}
                  </Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {/* Modal for Creating New Broadcast Notification */}
        {isAddNotifOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-teal-50 text-[#0F766E] border border-teal-200/70 rounded-xl">
                    <Bell className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Create Notification Broadcast
                    </h3>
                    <p className="text-xs text-slate-500">
                      Send real-time alerts or promotional push updates.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddNotifOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleCreateNotification} className="space-y-4">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="title"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-600"
                  >
                    Notification Title
                  </Label>
                  <Input
                    id="title"
                    placeholder="e.g. Flash Sale Live — 40% Off Couture!"
                    value={notifForm.title}
                    onChange={(e) =>
                      setNotifForm((prev) => ({
                        ...prev,
                        title: e.target.value,
                      }))
                    }
                    required
                    className="h-10 rounded-xl border-slate-200 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="type"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-600"
                  >
                    Notification Type
                  </Label>
                  <select
                    id="type"
                    value={notifForm.type}
                    onChange={(e) =>
                      setNotifForm((prev) => ({
                        ...prev,
                        type: e.target.value,
                      }))
                    }
                    className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs focus:border-[#0F766E] outline-none cursor-pointer"
                  >
                    <option value="general">General Alert</option>
                    <option value="offer">Promotional Offer</option>
                    <option value="coupon">Coupon Voucher</option>
                    <option value="order">Order Update</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="message"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-600"
                  >
                    Notification Body Message
                  </Label>
                  <Textarea
                    id="message"
                    rows={3}
                    placeholder="Enter message description..."
                    value={notifForm.message}
                    onChange={(e) =>
                      setNotifForm((prev) => ({
                        ...prev,
                        message: e.target.value,
                      }))
                    }
                    required
                    className="rounded-xl border-slate-200 bg-white resize-none text-xs p-3 focus:border-[#0F766E]"
                  />
                </div>

                <div className="space-y-3 pt-1">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="sendToAll"
                      checked={sendToAll}
                      onCheckedChange={(checked) =>
                        setSendToAll(Boolean(checked))
                      }
                    />
                    <Label
                      htmlFor="sendToAll"
                      className="text-xs font-medium text-slate-700 cursor-pointer"
                    >
                      Broadcast to All Active Users
                    </Label>
                  </div>

                  {!sendToAll && (
                    <div className="space-y-1.5 pl-6">
                      <Label
                        htmlFor="targetUsers"
                        className="text-xs font-semibold text-slate-600"
                      >
                        Target User Emails (comma separated)
                      </Label>
                      <Input
                        id="targetUsers"
                        placeholder="user1@example.com, user2@example.com"
                        value={notifForm.targetUsers}
                        onChange={(e) =>
                          setNotifForm((prev) => ({
                            ...prev,
                            targetUsers: e.target.value,
                          }))
                        }
                        className="h-9 rounded-xl border-slate-200 text-xs"
                      />
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsAddNotifOpen(false)}
                    className="rounded-xl h-10 px-4 text-xs font-semibold border-slate-200"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white h-10 px-5 text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Save Broadcast Draft
                  </Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
