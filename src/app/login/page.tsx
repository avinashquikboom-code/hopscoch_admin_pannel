'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  ShieldCheck,
  ArrowRight,
  AlertCircle,
} from '@/components/icons/fa-icons';
import { API_BASE } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { BrandShowcase, SHOWCASE_METRICS } from '@/components/auth/brand-showcase';

export default function LoginPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const apiUrl = `${API_BASE}/api/auth/login`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
          deviceType: 'admin',
        }),
      });

      const resData = await response.json();

      if (!response.ok) {
        throw new Error(
          resData.message || 'Failed to sign in. Please verify your credentials.'
        );
      }

      if (resData.success && resData.data) {
        const { accessToken, user } = resData.data;
        localStorage.setItem('auth_token', accessToken);
        localStorage.setItem('user', JSON.stringify(user));
        router.push('/dashboard');
      } else {
        throw new Error(resData.message || 'Login was not successful.');
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'An unexpected error occurred. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-dvh w-full max-w-full overflow-x-hidden xl:h-dvh xl:overflow-hidden grid grid-cols-1 lg:grid-cols-[55fr_45fr] xl:grid-cols-[58fr_42fr] font-sans bg-[#040405] text-zinc-100 selection:bg-[#14B8A6] selection:text-black">
      {/* ── Left Section (58% on xl, 55% on lg): Brand Showcase ──────────── */}
      <BrandShowcase />

      {/* ── Right Section (42% on xl, 45% on lg, 100% on mobile/tablet) ──── */}
      <section
        aria-label="Administrator sign in"
        className="flex flex-col items-center justify-center min-h-dvh lg:min-h-0 px-4 py-8 sm:px-8 sm:py-10 lg:p-8 xl:p-10 relative bg-[#040405] overflow-hidden"
      >
        {/* Subtle turquoise ambient glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[85%] h-[65%] rounded-full bg-[#14B8A6]/8 blur-[120px] pointer-events-none" />

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="w-full max-w-[420px] md:max-w-[460px] lg:max-w-[420px] relative z-10"
        >
          {/* Mobile & Tablet/iPad Portrait Brand Header */}
          <div className="lg:hidden flex flex-col items-center text-center gap-3 mb-6 sm:mb-7">
            <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-[#0F766E] to-[#14B8A6] p-0.5 shadow-lg shadow-[#14B8A6]/20">
              <div className="w-full h-full rounded-[14px] bg-[#09090B] flex items-center justify-center p-2">
                <Image
                  src="/logo.png"
                  alt="FCI Seller Logo"
                  width={32}
                  height={32}
                  className="w-7 h-7 object-contain"
                  priority
                />
              </div>
            </div>
            <div>
              <span className="block text-lg sm:text-xl font-bold tracking-[0.22em] text-white">
                FCI SELLER
              </span>
              <span className="block text-xs text-zinc-400 mt-0.5">
                Executive Admin Suite
              </span>
            </div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-medium bg-white/[0.04] border border-[#14B8A6]/25 text-teal-200">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#2DD4BF] opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#14B8A6]" />
              </span>
              All Systems Operational
            </div>
          </div>

          {/* Dark Glass Login Card */}
          <div className="relative overflow-hidden bg-[#090B0E]/85 backdrop-blur-xl border border-[#14B8A6]/20 rounded-2xl p-5 sm:p-8 shadow-[0_0_50px_-12px_rgba(20,184,166,0.18)]">
            {/* Top turquoise accent line */}
            <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-[#0F766E] via-[#14B8A6] to-[#2DD4BF]" />

            <div className="space-y-1.5 mb-6 pt-1">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                Welcome back
              </h2>
              <p className="text-sm text-zinc-400">
                Sign in to access your FCI Seller admin console.
              </p>
            </div>

            {/* Error Banner */}
            <AnimatePresence mode="wait">
              {error && (
                <motion.div
                  role="alert"
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="flex items-start gap-2.5 mb-5 p-3.5 rounded-xl bg-red-950/40 border border-red-500/30 text-red-300 text-sm"
                >
                  <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{error}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
              {/* Email */}
              <div className="space-y-2">
                <Label
                  htmlFor="email"
                  className="text-xs font-semibold text-zinc-300"
                >
                  Email address
                </Label>
                <div className="relative group">
                  <Mail
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 group-focus-within:text-[#14B8A6] transition-colors"
                    aria-hidden="true"
                  />
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    placeholder="Enter your email"
                    className="pl-10 h-11 text-base sm:text-sm rounded-xl bg-[#050608] border-zinc-800 text-zinc-100 placeholder:text-zinc-600 focus-visible:border-[#14B8A6] focus-visible:ring-2 focus-visible:ring-[#14B8A6]/25 transition-all"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    required
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-2">
                <Label
                  htmlFor="password"
                  className="text-xs font-semibold text-zinc-300"
                >
                  Password
                </Label>
                <div className="relative group">
                  <Lock
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 group-focus-within:text-[#14B8A6] transition-colors"
                    aria-hidden="true"
                  />
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    className="pl-10 pr-11 h-11 text-base sm:text-sm rounded-xl bg-[#050608] border-zinc-800 text-zinc-100 placeholder:text-zinc-600 focus-visible:border-[#14B8A6] focus-visible:ring-2 focus-visible:ring-[#14B8A6]/25 transition-all"
                    value={formData.password}
                    onChange={(e) =>
                      setFormData({ ...formData, password: e.target.value })
                    }
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-zinc-500 hover:text-zinc-200 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14B8A6] rounded"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {/* Full-width teal gradient Sign In button */}
              <Button
                type="submit"
                className="w-full h-11 mt-2 rounded-xl bg-gradient-to-r from-[#0F766E] via-[#0D9488] to-[#14B8A6] hover:brightness-110 text-white text-sm font-semibold tracking-wide transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-[#14B8A6]/20 group border-0 disabled:opacity-60 disabled:cursor-not-allowed"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <span
                      className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"
                      aria-hidden="true"
                    />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In</span>
                    <ArrowRight
                      className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </>
                )}
              </Button>
            </form>
          </div>

          {/* Tablet / iPad Portrait Compact Telemetry Strip */}
          <div className="hidden md:grid lg:hidden grid-cols-3 gap-3 mt-5">
            {SHOWCASE_METRICS.map((m) => {
              const Icon = m.icon;
              return (
                <div
                  key={m.label}
                  className="p-3 rounded-xl bg-white/[0.03] border border-[#14B8A6]/15 flex items-center gap-2.5"
                >
                  <div className="p-1.5 rounded-lg bg-[#14B8A6]/15 text-[#14B8A6] shrink-0">
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white leading-tight">
                      {m.value}
                    </div>
                    <div className="text-[11px] text-zinc-400 truncate">
                      {m.label}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Security Footer */}
          <div className="mt-5 space-y-2 text-center px-2">
            <p className="text-xs text-zinc-500 flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#14B8A6] shrink-0" aria-hidden="true" />
              <span>Protected by FCI Seller Enterprise Secure Shield • v2.4.0</span>
            </p>
            <p className="text-xs text-zinc-400">
              Need to delete your FCI Seller app account?{' '}
              <Link
                href="/delete-account"
                className="font-semibold text-[#14B8A6] hover:text-[#2DD4BF] underline underline-offset-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14B8A6] rounded"
              >
                Request account deletion
              </Link>
            </p>
          </div>
        </motion.div>
      </section>
    </main>
  );
}
