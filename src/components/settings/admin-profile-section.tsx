'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { API_BASE, getImageUrl } from '@/lib/api';
import { toast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Shield,
  Save,
  Lock,
  Key,
  Monitor,
  CheckCircle2,
  User,
  Activity,
  Eye,
  EyeOff,
  MapPin,
  Mail,
  Phone,
  Calendar,
  AlertCircle,
  RefreshCw,
} from '@/components/icons/fa-icons';
import { cn } from '@/lib/utils';

interface SessionItem {
  id?: string | number;
  deviceName?: string;
  platform?: string;
  browser?: string;
  ipAddress?: string;
  lastActivityAt?: string;
  isCurrent?: boolean;
}

function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return (
    localStorage.getItem('auth_token') ||
    localStorage.getItem('admin_token') ||
    localStorage.getItem('token')
  );
}

export function AdminProfileSection() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [sessions, setSessions] = useState<SessionItem[]>([]);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [profileData, setProfileData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    location: 'Mumbai, India',
    bio: 'Fashion director and senior administrator at FCISeller.',
    avatarUrl: '',
    role: 'ADMIN',
    createdAt: '',
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const stored = localStorage.getItem('user');
    let active = true;

    if (stored) {
      try {
        const p = JSON.parse(stored);
        queueMicrotask(() => {
          if (!active) return;
          setProfileData((prev) => ({
            ...prev,
            firstName: p.firstName || '',
            lastName: p.lastName || '',
            email: p.email || '',
            phone: p.phone || '',
            location: p.location || 'Mumbai, India',
            bio: p.bio || '',
            avatarUrl: p.avatarUrl || '',
            role: p.role || 'ADMIN',
            createdAt: p.createdAt || '',
          }));
        });
      } catch {
        // Ignore invalid JSON
      }
    }

    const token = getAuthToken();
    if (!token) return;

    const init = async () => {
      try {
        const [profileRes, sessionsRes] = await Promise.allSettled([
          fetch(`${API_BASE}/api/admin/profile`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(`${API_BASE}/api/admin/sessions`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        if (!active) return;

        if (profileRes.status === 'fulfilled' && profileRes.value.ok) {
          const json = await profileRes.value.json();
          if (active && json.data) {
            setProfileData((prev) => ({
              ...prev,
              firstName: json.data.firstName || '',
              lastName: json.data.lastName || '',
              email: json.data.email || '',
              phone: json.data.phone || '',
              location: json.data.location || 'Mumbai, India',
              bio: json.data.bio || '',
              avatarUrl: json.data.avatarUrl || '',
              role: json.data.role || 'ADMIN',
              createdAt: json.data.createdAt || '',
            }));
            localStorage.setItem('user', JSON.stringify(json.data));
          }
        }

        if (sessionsRes.status === 'fulfilled' && sessionsRes.value.ok) {
          const json = await sessionsRes.value.json();
          if (active && Array.isArray(json.data)) {
            setSessions(json.data);
          }
        }
      } catch {
        // Ignore network errors on background refresh
      }
    };

    void init();
    return () => {
      active = false;
    };
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    const token = getAuthToken();
    if (!token) {
      toast.error('Session expired. Please log in.');
      setIsLoading(false);
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/api/admin/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          firstName: profileData.firstName,
          lastName: profileData.lastName,
          email: profileData.email,
          phone: profileData.phone,
          avatarUrl: profileData.avatarUrl,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Failed to update profile');
      if (json.success) {
        setIsSaved(true);
        setTimeout(() => setIsSaved(false), 2500);
        localStorage.setItem('user', JSON.stringify(json.data));
        toast.success('Profile updated successfully!');
      }
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Unable to save changes.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);

    if (!currentPassword) {
      const msg = 'Current password is required.';
      setPasswordError(msg);
      toast.error(msg);
      return;
    }
    if (newPassword.length < 8) {
      const msg = 'New password must be at least 8 characters long.';
      setPasswordError(msg);
      toast.error(msg);
      return;
    }
    if (newPassword !== confirmPassword) {
      const msg = 'New password and confirm password do not match.';
      setPasswordError(msg);
      toast.error(msg);
      return;
    }

    const token = getAuthToken();
    if (!token) {
      const msg = 'Session expired. Please log in again.';
      setPasswordError(msg);
      toast.error(msg);
      return;
    }

    setIsUpdatingPassword(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/change-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to update password');
      }

      toast.success(
        'Password updated successfully! Please sign in with your new password.'
      );
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');

      setTimeout(() => {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('admin_token');
        localStorage.removeItem('user');
        router.push('/login');
      }, 2000);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Failed to update password.';
      setPasswordError(msg);
      toast.error(msg);
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const getInitials = () => {
    const f = profileData.firstName?.charAt(0)?.toUpperCase() ?? '';
    const l = profileData.lastName?.charAt(0)?.toUpperCase() ?? '';
    return `${f}${l}` || 'AD';
  };

  const getJoinDate = () => {
    if (!profileData.createdAt) return 'January 2026';
    try {
      return new Date(profileData.createdAt).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return 'January 2026';
    }
  };

  const fullName =
    `${profileData.firstName} ${profileData.lastName}`.trim() || 'Admin User';
  const roleLabel =
    profileData.role === 'ADMIN' ? 'Super Admin' : profileData.role;

  return (
    <div className="space-y-6">
      {/* Top Profile Banner */}
      <Card className="relative overflow-hidden border-slate-200/80 rounded-2xl bg-white shadow-sm">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#0F766E] via-[#14B8A6] to-[#2DD4BF]" />
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="relative shrink-0 w-fit mx-auto sm:mx-0">
              <Avatar className="h-20 w-20 rounded-full border-2 border-teal-200 shadow-md">
                {profileData.avatarUrl && (
                  <AvatarImage
                    src={getImageUrl(profileData.avatarUrl)}
                    alt={fullName}
                  />
                )}
                <AvatarFallback className="rounded-full bg-gradient-to-br from-[#0F766E] to-[#14B8A6] text-white text-2xl font-bold">
                  {getInitials()}
                </AvatarFallback>
              </Avatar>
              <span className="absolute bottom-0.5 right-0.5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-emerald-500">
                <span className="h-1.5 w-1.5 rounded-full bg-white" />
              </span>
            </div>

            <div className="flex-1 text-center sm:text-left min-w-0 space-y-2">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 truncate">
                  {fullName}
                </h2>
                <Badge className="bg-teal-50 text-[#0F766E] border border-teal-200 rounded-full px-2.5 py-0.5 text-xs font-semibold flex items-center gap-1">
                  <Shield className="h-3 w-3" />
                  {roleLabel}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-5 gap-y-1.5 text-xs text-slate-500">
                {profileData.email && (
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-[#0F766E]" />
                    {profileData.email}
                  </span>
                )}
                {profileData.location && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[#0F766E]" />
                    {profileData.location}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#0F766E]" />
                  Joined {getJoinDate()}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Personal Info Form */}
        <Card className="lg:col-span-7 border-slate-200/80 rounded-2xl bg-white shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 pb-4 mb-5 border-b border-slate-100">
              <div className="p-2.5 rounded-xl bg-teal-50 border border-teal-200/70 text-[#0F766E]">
                <User className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Personal Information
                </h3>
                <p className="text-xs text-slate-500">
                  Update your administrator name, contact details, and bio.
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="profileFirstName"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5"
                  >
                    <User className="h-3 w-3 text-[#0F766E]" />
                    First Name
                  </Label>
                  <Input
                    id="profileFirstName"
                    value={profileData.firstName}
                    onChange={(e) =>
                      setProfileData((p) => ({
                        ...p,
                        firstName: e.target.value,
                      }))
                    }
                    className="h-10 rounded-xl border-slate-200 focus:border-[#0F766E]"
                    placeholder="Enter first name"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label
                    htmlFor="profileLastName"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5"
                  >
                    <User className="h-3 w-3 text-[#0F766E]" />
                    Last Name
                  </Label>
                  <Input
                    id="profileLastName"
                    value={profileData.lastName}
                    onChange={(e) =>
                      setProfileData((p) => ({
                        ...p,
                        lastName: e.target.value,
                      }))
                    }
                    className="h-10 rounded-xl border-slate-200 focus:border-[#0F766E]"
                    placeholder="Enter last name"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="profileEmail"
                  className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5"
                >
                  <Mail className="h-3 w-3 text-[#0F766E]" />
                  Email Address
                </Label>
                <Input
                  id="profileEmail"
                  type="email"
                  value={profileData.email}
                  onChange={(e) =>
                    setProfileData((p) => ({ ...p, email: e.target.value }))
                  }
                  className="h-10 rounded-xl border-slate-200 focus:border-[#0F766E]"
                  placeholder="Enter your email"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="profilePhone"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5"
                  >
                    <Phone className="h-3 w-3 text-[#0F766E]" />
                    Phone Number
                  </Label>
                  <Input
                    id="profilePhone"
                    type="tel"
                    value={profileData.phone}
                    onChange={(e) =>
                      setProfileData((p) => ({ ...p, phone: e.target.value }))
                    }
                    className="h-10 rounded-xl border-slate-200 focus:border-[#0F766E]"
                    placeholder="+91 00000 00000"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label
                    htmlFor="profileLocation"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5"
                  >
                    <MapPin className="h-3 w-3 text-[#0F766E]" />
                    Location
                  </Label>
                  <Input
                    id="profileLocation"
                    value={profileData.location}
                    onChange={(e) =>
                      setProfileData((p) => ({
                        ...p,
                        location: e.target.value,
                      }))
                    }
                    className="h-10 rounded-xl border-slate-200 focus:border-[#0F766E]"
                    placeholder="City, Country"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="profileBio"
                  className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5"
                >
                  <Activity className="h-3 w-3 text-[#0F766E]" />
                  Biography
                </Label>
                <Textarea
                  id="profileBio"
                  rows={3}
                  value={profileData.bio}
                  onChange={(e) =>
                    setProfileData((p) => ({ ...p, bio: e.target.value }))
                  }
                  className="rounded-xl border-slate-200 focus:border-[#0F766E] resize-none text-sm p-3"
                  placeholder="Write something about yourself..."
                />
              </div>

              <div className="flex justify-end pt-2">
                <Button
                  type="submit"
                  disabled={isLoading}
                  className="rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white shadow-sm h-10 px-6 text-xs font-semibold gap-2 cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      Saving...
                    </>
                  ) : isSaved ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      Saved
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      Save Changes
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Right Column: Change Password + Active Sessions */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="border-slate-200/80 rounded-2xl bg-white shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center gap-3 pb-4 mb-5 border-b border-slate-100">
                <div className="p-2.5 rounded-xl bg-teal-50 border border-teal-200/70 text-[#0F766E]">
                  <Lock className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Change Password
                  </h3>
                  <p className="text-xs text-slate-500">
                    Update your admin console password securely.
                  </p>
                </div>
              </div>

              {passwordError && (
                <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{passwordError}</span>
                </div>
              )}

              <form onSubmit={handleUpdatePassword} className="space-y-4">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="currentPassword"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Current Password
                  </Label>
                  <div className="relative">
                    <Input
                      id="currentPassword"
                      type={showCurrentPwd ? 'text' : 'password'}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="h-10 pr-10 rounded-xl border-slate-200 focus:border-[#0F766E]"
                      placeholder="Enter current password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPwd((p) => !p)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer p-1"
                      aria-label={
                        showCurrentPwd
                          ? 'Hide current password'
                          : 'Show current password'
                      }
                    >
                      {showCurrentPwd ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="newPassword"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    New Password
                  </Label>
                  <div className="relative">
                    <Input
                      id="newPassword"
                      type={showNewPwd ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="h-10 pr-10 rounded-xl border-slate-200 focus:border-[#0F766E]"
                      placeholder="Min 8 characters"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPwd((p) => !p)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer p-1"
                      aria-label={
                        showNewPwd ? 'Hide new password' : 'Show new password'
                      }
                    >
                      {showNewPwd ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="confirmPassword"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Confirm New Password
                  </Label>
                  <div className="relative">
                    <Input
                      id="confirmPassword"
                      type={showConfirmPwd ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="h-10 pr-10 rounded-xl border-slate-200 focus:border-[#0F766E]"
                      placeholder="Re-enter new password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPwd((p) => !p)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer p-1"
                      aria-label={
                        showConfirmPwd
                          ? 'Hide confirm password'
                          : 'Show confirm password'
                      }
                    >
                      {showConfirmPwd ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={isUpdatingPassword}
                  className="w-full rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white shadow-sm h-10 text-xs font-semibold gap-2 cursor-pointer"
                >
                  <Key className="h-3.5 w-3.5" />
                  {isUpdatingPassword ? 'Updating Password...' : 'Update Password'}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Active Sessions */}
          <Card className="border-slate-200/80 rounded-2xl bg-white shadow-sm">
            <CardContent className="p-6 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-teal-50 border border-teal-200/70 text-[#0F766E]">
                    <Monitor className="h-4 w-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Active Sessions
                  </h3>
                </div>
                <Badge
                  variant="outline"
                  className={cn(
                    'text-[10px] rounded-full border-teal-200 bg-teal-50 text-[#0F766E]'
                  )}
                >
                  {sessions.length || 1} Active
                </Badge>
              </div>

              {sessions.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Current browser session is active and authenticated.
                </p>
              ) : (
                <div className="space-y-2 pt-1">
                  {sessions.slice(0, 3).map((s, idx) => (
                    <div
                      key={s.id ?? idx}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-800 truncate">
                          {s.deviceName || s.browser || 'Admin Browser'}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {s.platform || 'Web'} • {s.ipAddress || 'Local'}
                        </p>
                      </div>
                      <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
