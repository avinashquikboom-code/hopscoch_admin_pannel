'use client';

import Image from 'next/image';
import { motion } from 'framer-motion';
import { displaySerif } from './fonts';

/** Full-screen editorial photograph with legibility scrims. */
export function LoginBackdrop() {
  return (
    <div aria-hidden="true" className="fixed inset-0 -z-0 bg-neutral-950">
      <motion.div
        initial={{ scale: 1.08, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0"
      >
        <Image
          src="/login-bg.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-[30%_25%] lg:object-[center_30%]"
        />
      </motion.div>
      <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/25 to-black/85" />
      <div className="absolute inset-0 bg-gradient-to-r from-black/50 via-transparent to-black/40" />
    </div>
  );
}

export function Wordmark() {
  return (
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 rounded-full bg-white/95 flex items-center justify-center p-1.5 ring-1 ring-white/40 shadow-lg shadow-black/20">
        <Image
          src="/logo.png"
          alt="FCI Seller logo"
          width={28}
          height={28}
          className="w-full h-full object-contain"
          priority
        />
      </div>
      <div className="leading-tight">
        <span className="block text-[13px] font-semibold tracking-[0.32em] text-white">
          FCI SELLER
        </span>
        <span className="block text-[11px] tracking-wide text-white/65">
          Admin Console
        </span>
      </div>
    </div>
  );
}

/** Editorial headline shown over the photograph on desktop. */
export function BrandStory() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, delay: 0.3, ease: 'easeOut' }}
      className="hidden lg:block max-w-xl text-white"
    >
      <div className="flex items-center gap-3 mb-5">
        <span className="h-px w-10 bg-white/60" />
        <span className="text-[11px] font-medium uppercase tracking-[0.3em] text-white/75">
          Seller Administration
        </span>
      </div>
      <h1
        className={`${displaySerif.className} text-6xl xl:text-7xl font-medium leading-[0.98] tracking-tight text-white`}
      >
        The atelier behind
        <br />
        <em className="font-medium">every order.</em>
      </h1>
      <p className="mt-5 text-[15px] leading-relaxed text-white/75 max-w-md">
        Catalog, fulfilment and sellers, managed from one considered console.
      </p>
    </motion.div>
  );
}
