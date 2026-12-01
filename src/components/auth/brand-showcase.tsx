'use client';

import Image from 'next/image';
import { motion } from 'framer-motion';
import {
  ShieldCheck,
  TrendingUp,
  Users,
  ShoppingBag,
  Sparkles,
  Activity,
  ArrowUpRight,
} from '@/components/icons/fa-icons';

interface MetricItem {
  icon: typeof TrendingUp;
  label: string;
  value: string;
  delta: string;
}

export const SHOWCASE_METRICS: MetricItem[] = [
  { icon: TrendingUp, label: 'Sales Growth', value: '+28.4%', delta: '+4.1%' },
  { icon: Users, label: 'Active Admins', value: '1.2k', delta: 'Live' },
  { icon: ShoppingBag, label: 'Daily Orders', value: '8.4k', delta: '+12%' },
];

/**
 * Left-hand enterprise brand showcase and Storefront Pulse telemetry card
 * for the FCI Seller Admin Panel login screen (desktop & iPad landscape).
 */
export function BrandShowcase() {
  return (
    <aside
      aria-label="FCI Seller platform overview"
      className="hidden lg:flex relative flex-col justify-between min-h-dvh px-8 py-7 xl:px-14 xl:py-10 overflow-hidden bg-gradient-to-br from-[#041e1d] via-[#061214] to-[#040405] text-white border-r border-[#14B8A6]/15"
    >
      {/* Subtle architectural grid */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.14]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(20, 184, 166, 0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(20, 184, 166, 0.16) 1px, transparent 1px)',
          backgroundSize: '44px 44px',
        }}
      />
      {/* Radial vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,transparent_0%,rgba(4,4,5,0.8)_78%)] pointer-events-none" />

      {/* Teal ambient glows */}
      <div className="absolute -top-28 -left-24 w-[420px] h-[420px] rounded-full bg-[#14B8A6]/20 blur-[130px] pointer-events-none" />
      <div className="absolute -bottom-28 -right-20 w-[400px] h-[400px] rounded-full bg-[#0F766E]/20 blur-[130px] pointer-events-none" />

      {/* A. Top Brand Header */}
      <div className="relative z-10 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 p-1.5 shadow-lg shadow-black/30">
            <Image
              src="/logo.png"
              alt="FCI Seller Logo"
              width={28}
              height={28}
              className="w-7 h-7 object-contain"
              priority
            />
          </div>
          <div>
            <span className="block text-base font-bold tracking-[0.22em] text-white">
              FCI SELLER
            </span>
            <span className="block text-[11px] font-medium text-zinc-400">
              Executive Admin Suite
            </span>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-medium bg-white/[0.05] backdrop-blur-md border border-[#14B8A6]/25 text-teal-200 shrink-0">
          <span className="relative flex h-2 w-2" aria-hidden="true">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#2DD4BF] opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#14B8A6]" />
          </span>
          All Systems Operational
        </div>
      </div>

      {/* B. Hero + C. Storefront Pulse Card */}
      <div className="relative z-10 my-auto max-w-xl space-y-5 xl:space-y-6 py-4">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="space-y-3"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[11px] font-semibold tracking-[0.14em] uppercase bg-[#14B8A6]/15 text-[#2DD4BF] border border-[#14B8A6]/30">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            ENTERPRISE CONTROL PANEL
          </div>

          <h1 className="text-3xl lg:text-4xl xl:text-[46px] font-bold tracking-tight leading-[1.08] text-white">
            Fashion management,{' '}
            <span className="bg-gradient-to-r from-[#14B8A6] via-[#2DD4BF] to-[#99F6E4] bg-clip-text text-transparent">
              reimagined.
            </span>
          </h1>

          <p className="text-sm xl:text-[15px] text-zinc-400 leading-relaxed max-w-lg">
            Command your luxury catalog, track global fulfillment in real time,
            and unlock high-precision seller analytics from one unified console.
          </p>
        </motion.div>

        {/* C. Storefront Pulse Analytics Card */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.1, ease: 'easeOut' }}
          className="rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-[#14B8A6]/20 p-4 xl:p-5 shadow-2xl shadow-black/50"
        >
          <div className="flex items-center justify-between mb-3 pb-3 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-[#14B8A6]/15 text-[#2DD4BF] border border-[#14B8A6]/25">
                <Activity className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">
                  Storefront Pulse
                </p>
                <p className="text-xs text-zinc-400">
                  Real-time commerce telemetry
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2DD4BF] bg-[#14B8A6]/15 border border-[#14B8A6]/25 px-2.5 py-1 rounded-full">
              +28.4%
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </div>

          {/* SVG Line Chart with subtle teal glow */}
          <div className="mb-3.5 px-1">
            <svg
              viewBox="0 0 360 60"
              className="w-full h-12 xl:h-14 overflow-visible"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="pulseArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#14B8A6" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#14B8A6" stopOpacity="0" />
                </linearGradient>
                <filter id="tealGlow" x="-10%" y="-20%" width="120%" height="140%">
                  <feGaussianBlur stdDeviation="2.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              <path
                d="M0 48 C 36 44, 54 32, 90 36 C 126 40, 144 18, 180 22 C 216 26, 234 11, 270 15 C 306 19, 324 6, 360 8 L 360 60 L 0 60 Z"
                fill="url(#pulseArea)"
              />
              <motion.path
                initial={{ pathLength: 0.2, opacity: 0.6 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 1.1, ease: 'easeOut' }}
                d="M0 48 C 36 44, 54 32, 90 36 C 126 40, 144 18, 180 22 C 216 26, 234 11, 270 15 C 306 19, 324 6, 360 8"
                fill="none"
                stroke="#2DD4BF"
                strokeWidth="2.5"
                strokeLinecap="round"
                filter="url(#tealGlow)"
              />
              <circle cx="360" cy="8" r="4" fill="#5EEAD4" />
            </svg>
          </div>

          {/* D. Three Metric Cards */}
          <div className="grid grid-cols-3 gap-2.5 xl:gap-3">
            {SHOWCASE_METRICS.map((m) => {
              const Icon = m.icon;
              return (
                <div
                  key={m.label}
                  className="p-2.5 xl:p-3 rounded-xl bg-black/35 border border-white/10 hover:border-[#14B8A6]/35 transition-colors"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <Icon className="w-3.5 h-3.5 text-[#14B8A6]" aria-hidden="true" />
                    <span className="text-[10px] font-semibold text-[#2DD4BF]">
                      {m.delta}
                    </span>
                  </div>
                  <div className="text-base xl:text-lg font-bold tracking-tight text-white">
                    {m.value}
                  </div>
                  <div className="text-[11px] text-zinc-400 mt-0.5 truncate">
                    {m.label}
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>

      {/* E. Footer */}
      <div className="relative z-10 text-xs text-zinc-400 flex items-center justify-between pt-4 border-t border-white/10">
        <span>© 2026 FCI SELLER. All rights reserved.</span>
        <span className="flex items-center gap-1.5 font-medium text-zinc-300">
          <ShieldCheck className="w-4 h-4 text-[#14B8A6]" aria-hidden="true" />
          v2.4.0 Encrypted Session
        </span>
      </div>
    </aside>
  );
}
