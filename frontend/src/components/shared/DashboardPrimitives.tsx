'use client';

import React, { type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

export type DashboardTone = 'blue' | 'violet' | 'amber' | 'emerald';
type DashboardHeroTone = 'teal' | 'cobalt' | 'rose' | 'copper';

interface DashboardHeroProps {
  eyebrow: string;
  title: string;
  description: string;
  icon: LucideIcon;
  tone: DashboardHeroTone;
  aside?: ReactNode;
  children?: ReactNode;
}

interface DashboardMetricCardProps {
  label: string;
  value: ReactNode;
  hint?: string;
  icon: LucideIcon;
  tone: DashboardTone;
  onClick?: () => void;
  compact?: boolean;
}

const heroTones: Record<DashboardHeroTone, { gradient: string; glow: string; orb: string }> = {
  teal: {
    gradient: 'from-slate-950 via-teal-950 to-cyan-900',
    glow: 'bg-cyan-300/20',
    orb: 'bg-teal-200/15'
  },
  cobalt: {
    gradient: 'from-slate-950 via-blue-950 to-sky-900',
    glow: 'bg-sky-300/20',
    orb: 'bg-blue-200/15'
  },
  rose: {
    gradient: 'from-slate-950 via-rose-950 to-fuchsia-900',
    glow: 'bg-rose-300/20',
    orb: 'bg-fuchsia-200/15'
  },
  copper: {
    gradient: 'from-slate-950 via-orange-950 to-amber-900',
    glow: 'bg-amber-300/20',
    orb: 'bg-orange-200/15'
  }
};

const metricTones: Record<DashboardTone, { icon: string; accent: string; hoverBorder: string }> = {
  blue: { icon: 'bg-blue-50 text-blue-700 ring-blue-100', accent: 'bg-blue-500', hoverBorder: 'hover:border-blue-200' },
  violet: { icon: 'bg-violet-50 text-violet-700 ring-violet-100', accent: 'bg-violet-500', hoverBorder: 'hover:border-violet-200' },
  amber: { icon: 'bg-amber-50 text-amber-700 ring-amber-100', accent: 'bg-amber-500', hoverBorder: 'hover:border-amber-200' },
  emerald: { icon: 'bg-emerald-50 text-emerald-700 ring-emerald-100', accent: 'bg-emerald-500', hoverBorder: 'hover:border-emerald-200' }
};

export function DashboardHero({
  eyebrow,
  title,
  description,
  icon: Icon,
  tone,
  aside,
  children
}: DashboardHeroProps) {
  const colors = heroTones[tone];

  return (
    <section className={`relative isolate overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br ${colors.gradient} p-6 text-white shadow-xl shadow-slate-900/10 md:p-8`}>
      <div aria-hidden="true" className={`pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full ${colors.glow} blur-3xl`} />
      <div aria-hidden="true" className={`pointer-events-none absolute -bottom-36 left-1/3 h-72 w-72 rounded-full ${colors.orb} blur-3xl`} />
      <div className={`relative grid gap-6 ${aside ? 'lg:grid-cols-[minmax(0,1fr)_260px] lg:items-center' : ''}`}>
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-white/85 backdrop-blur">
            <Icon className="h-3.5 w-3.5" />
            <span>{eyebrow}</span>
          </div>
          <h1 className="mt-4 text-2xl font-black tracking-tight text-white md:text-3xl">{title}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/75">{description}</p>
          {children && <div className="mt-5">{children}</div>}
        </div>
        {aside && (
          <aside className="rounded-2xl border border-white/15 bg-white/[0.08] p-4 shadow-inner shadow-white/5 backdrop-blur-md">
            {aside}
          </aside>
        )}
      </div>
    </section>
  );
}

export function DashboardMetricCard({ label, value, hint, icon: Icon, tone, onClick, compact = false }: DashboardMetricCardProps) {
  const colors = metricTones[tone];
  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <span className={`inline-flex items-center justify-center rounded-2xl ring-1 ${compact ? 'h-8 w-8' : 'h-10 w-10'} ${colors.icon}`}>
          <Icon className={compact ? 'h-4 w-4' : 'h-5 w-5'} />
        </span>
        <span className={`mt-1 rounded-full ${compact ? 'h-1 w-6' : 'h-1.5 w-8'} ${colors.accent}`} />
      </div>
      <div className={`${compact ? 'mt-3 text-xl' : 'mt-5 text-3xl'} font-black tracking-tight text-slate-950`}>{value}</div>
      <div className={`${compact ? 'mt-0.5 text-[11px]' : 'mt-1 text-xs'} font-extrabold text-slate-800`}>{label}</div>
      {hint && <div className={`${compact ? 'mt-0.5' : 'mt-1'} text-[11px] leading-relaxed text-slate-500`}>{hint}</div>}
    </>
  );
  const className = `group relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white text-left shadow-sm transition-all hover:-translate-y-0.5 ${colors.hoverBorder} hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 ${compact ? 'min-h-28 p-3.5' : 'min-h-36 p-5'}`;

  return onClick ? (
    <button type="button" onClick={onClick} className={`${className} w-full cursor-pointer`}>
      {content}
    </button>
  ) : (
    <div className={className}>{content}</div>
  );
}
