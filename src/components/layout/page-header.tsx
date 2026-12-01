'use client';

import React, { useEffect, useState } from 'react';
import { Clock, RotateCw } from '@/components/icons/fa-icons';
import { cn } from '@/lib/utils';

export interface PageTitleProps {
  title?: string;
  titlePart1?: string;
  titlePart2?: string;
  subtitle?: string;
  description?: string;
  badgeText?: string;
  icon?: React.ReactNode;
  className?: string;
}

export function PageTitle({
  title,
  titlePart1,
  titlePart2,
  subtitle,
  description,
  badgeText,
  icon,
  className,
}: PageTitleProps) {
  const displaySubtitle = subtitle || description || '';

  let part1 = '';
  let part2 = '';

  if (titlePart1 || titlePart2) {
    part1 = titlePart1 || '';
    part2 = titlePart2 || '';
  } else if (title) {
    const trimmed = title.trim();
    const spaceIndex = trimmed.lastIndexOf(' ');
    if (spaceIndex > 0) {
      part1 = trimmed.slice(0, spaceIndex);
      part2 = trimmed.slice(spaceIndex + 1);
    } else {
      part1 = trimmed;
      part2 = '';
    }
  }

  return (
    <div className={cn('min-w-0 flex-1 space-y-1.5 font-sans', className)}>
      {badgeText && (
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#0F766E]/20 bg-[#0F766E]/8 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#0F766E]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#14B8A6]" />
          <span>{badgeText}</span>
        </div>
      )}

      <div className="flex items-start gap-3">
        {icon && (
          <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F766E]/10 text-[#0F766E] ring-1 ring-[#0F766E]/20">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl leading-tight">
            {part1}
            {part2 ? (
              <>
                {' '}
                <span className="text-[#0F766E]">{part2}</span>
              </>
            ) : null}
          </h1>
          {displaySubtitle && (
            <p className="mt-1 max-w-3xl text-xs font-normal leading-relaxed text-slate-500 sm:text-sm">
              {displaySubtitle}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export interface PageHeaderProps extends PageTitleProps {
  actions?: React.ReactNode;
  children?: React.ReactNode;
  onRefresh?: () => void;
  showClock?: boolean;
}

export function PageHeader({
  badgeText,
  titlePart1,
  titlePart2,
  title,
  description,
  subtitle,
  icon,
  actions,
  children,
  onRefresh,
  showClock = false,
  className,
}: PageHeaderProps) {
  const displayActions = actions || children;
  const [time, setTime] = useState('--:--:--');
  const [greeting] = useState(() => {
    if (typeof window === 'undefined') return 'Welcome';
    const hours = new Date().getHours();
    if (hours < 12) return 'Good Morning';
    if (hours < 17) return 'Good Afternoon';
    return 'Good Evening';
  });
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    if (!showClock) return;
    const updateTime = () => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const ss = String(now.getSeconds()).padStart(2, '0');
      setTime(`${hh}:${mm}:${ss}`);
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, [showClock]);

  const handleRefreshClick = () => {
    setIsRefreshing(true);
    if (onRefresh) {
      onRefresh();
    } else {
      window.location.reload();
    }
    setTimeout(() => setIsRefreshing(false), 700);
  };

  const resolvedPart1 =
    titlePart1 !== undefined || titlePart2 !== undefined || title !== undefined
      ? titlePart1
      : greeting || 'Welcome';
  const resolvedPart2 =
    titlePart1 !== undefined || titlePart2 !== undefined || title !== undefined
      ? titlePart2
      : 'Administrator';

  return (
    <header
      className={cn(
        'mb-6 flex w-full flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-xs sm:px-6 sm:py-5 lg:flex-row lg:items-center',
        className
      )}
    >
      <PageTitle
        title={title}
        titlePart1={resolvedPart1}
        titlePart2={resolvedPart2}
        subtitle={subtitle}
        description={description}
        badgeText={badgeText}
        icon={icon}
      />

      {(displayActions || showClock) && (
        <div className="flex shrink-0 flex-wrap items-center gap-2.5 lg:justify-end">
          {displayActions && (
            <div className="flex flex-wrap items-center gap-2.5">{displayActions}</div>
          )}

          {showClock && (
            <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2">
              <div className="flex flex-col">
                <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  <Clock className="h-3 w-3 text-[#0F766E]" />
                  System Clock
                </span>
                <span className="select-none font-mono text-lg font-bold tracking-wider text-slate-900">
                  {time}
                </span>
              </div>
              <button
                type="button"
                onClick={handleRefreshClick}
                disabled={isRefreshing}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#0F766E] disabled:opacity-50"
                title="Refresh dashboard data"
              >
                <RotateCw className={cn('h-4 w-4', isRefreshing && 'animate-spin text-[#0F766E]')} />
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
