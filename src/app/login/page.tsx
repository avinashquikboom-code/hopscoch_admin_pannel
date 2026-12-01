'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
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
import { LoginBackdrop, Wordmark, BrandStory } from '@/components/auth/brand-showcase';
import { displaySerif } from '@/components/auth/fonts';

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
    <main className="relative min-h-dvh w-full overflow-x-hidden font-sans text-white selection:bg-[#14B8A6] selection:text-white">
      <LoginBackdrop />

      <div className="relative z-10 min-h-dvh flex flex-col px-5 py-6 sm:px-10 sm:py-8 xl:px-16 xl:py-12">
        <header>
          <Wordmark />
        </header>

        <div className="flex-1 grid lg:grid-cols-[1fr_440px] xl:grid-cols-[1fr_460px] items-end lg:items-center gap-10 py-8">
          <BrandStory />

          <motion.section
            aria-label="Administrator sign in"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-[440px] mx-auto lg:mx-0 lg:justify-self-end"
          >
            <div className="relative rounded-3xl border border-white/20 bg-white/[0.08] backdrop-blur-2xl backdrop-saturate-150 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)] p-7 sm:p-9">
              {/* top sheen */}
              <div className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/60 to-transparent" />

              <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#5EEAD4]">
                Admin sign in
              </p>
              <h2
                className={`${displaySerif.className} mt-3 text-[40px] leading-none font-medium tracking-tight text-white`}
              >
                Welcome back
              </h2>
              <p className="mt-3 text-sm text-white/65">
                Enter your credentials to open the FCI Seller console.
              </p>

              <AnimatePresence mode="wait">
                {error && (
                  <motion.div
                    role="alert"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-6 flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-500/15 border border-rose-300/30 text-rose-100 text-sm">
                      <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5 text-rose-300" aria-hidden="true" />
                      <span>{error}</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <form onSubmit={handleSubmit} className="mt-8 space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-[13px] font-medium text-white/80">
                    Email
                  </Label>
                  <div className="relative group">
                    <Mail
                      className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-white/45 group-focus-within:text-white transition-colors z-10"
                      aria-hidden="true"
                    />
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      placeholder="you@fciseller.com"
                      className="pl-11 h-12 text-base sm:text-sm rounded-xl bg-white/10 border-white/20 text-white placeholder:text-white/45 shadow-none hover:bg-white/[0.13] focus-visible:bg-white/15 focus-visible:border-white/60 focus-visible:ring-4 focus-visible:ring-white/10 transition-all autofill:shadow-[inset_0_0_0_1000px_rgba(30,30,30,0.9)] autofill:[-webkit-text-fill-color:white]"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password" className="text-[13px] font-medium text-white/80">
                    Password
                  </Label>
                  <div className="relative group">
                    <Lock
                      className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-white/45 group-focus-within:text-white transition-colors z-10"
                      aria-hidden="true"
                    />
                    <Input
                      id="password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      className="pl-11 h-12 text-base sm:text-sm rounded-xl bg-white/10 border-white/20 text-white placeholder:text-white/45 shadow-none hover:bg-white/[0.13] focus-visible:bg-white/15 focus-visible:border-white/60 focus-visible:ring-4 focus-visible:ring-white/10 transition-all autofill:shadow-[inset_0_0_0_1000px_rgba(30,30,30,0.9)] autofill:[-webkit-text-fill-color:white] pr-12"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-white/50 hover:text-white transition-colors cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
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

                <Button
                  type="submit"
                  className="w-full h-12 !mt-7 rounded-xl bg-[#0F766E] hover:bg-[#0D8A80] active:bg-[#0B5F58] text-white text-sm font-semibold tracking-wide transition-colors flex items-center justify-center gap-2 cursor-pointer group border border-[#5EEAD4]/25 shadow-[0_10px_30px_-10px_rgba(20,184,166,0.7)] disabled:opacity-60 disabled:cursor-not-allowed"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <span
                        className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"
                        aria-hidden="true"
                      />
                      <span>Signing in…</span>
                    </>
                  ) : (
                    <>
                      <span>Sign in</span>
                      <ArrowRight
                        className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </>
                  )}
                </Button>
              </form>

              <p className="mt-6 flex items-center gap-2 text-xs text-white/55">
                <ShieldCheck className="w-3.5 h-3.5 text-[#5EEAD4] shrink-0" aria-hidden="true" />
                Encrypted session · access is logged and monitored
              </p>
            </div>
          </motion.section>
        </div>

        <footer className="flex flex-col-reverse sm:flex-row gap-2 items-center justify-between text-xs text-white/55">
          <span>© {new Date().getFullYear()} FCI Seller · Authorised personnel only</span>
          <span>
            Need to delete your app account?{' '}
            <Link
              href="/delete-account"
              className="font-medium text-white underline underline-offset-4 decoration-white/40 hover:decoration-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded"
            >
              Request deletion
            </Link>
          </span>
        </footer>
      </div>
    </main>
  );
}
