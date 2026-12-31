import { useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Compass,
  Copy,
  FileCode2,
  Github,
  Globe,
  Linkedin,
  Mail,
  Phone,
  Radar,
  Search,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import type { Locale } from '../i18n.ts';
import { SpotlightCard } from './SpotlightCard.tsx';

interface CreatorSectionProps {
  locale: Locale;
  onNotify: (message: string) => void;
}

const FOCUS_AREAS = [
  { label: 'Cybersecurity & Security Operations', icon: Shield },
  { label: 'Threat Intelligence', icon: Radar },
  { label: 'Cyber Threat Investigation', icon: Search },
  { label: 'Digital Forensics', icon: FileCode2 },
  { label: 'Open-Source Intelligence (OSINT)', icon: Compass },
];

export const CREATOR_LINKS = [
  {
    id: 'linkedin',
    label: 'LinkedIn',
    display: 'in/abdullah-ansar-91485037a',
    short: 'in/abdullah-ansar',
    href: 'https://www.linkedin.com/in/abdullah-ansar-91485037a',
    copyValue: 'https://www.linkedin.com/in/abdullah-ansar-91485037a',
    icon: Linkedin,
    external: true,
  },
  {
    id: 'portfolio',
    label: 'Portfolio',
    display: 'abdullahansar-portfolio.ai.studio',
    short: 'abdullahansar-portfoli...',
    href: 'https://abdullahansar-portfolio.ai.studio',
    copyValue: 'https://abdullahansar-portfolio.ai.studio',
    icon: Globe,
    external: true,
  },
  {
    id: 'github',
    label: 'GitHub',
    display: 'github.com/abdullah-cybersec-collab',
    short: 'github.com/abdullah-cy...',
    href: 'https://github.com/abdullah-cybersec-collab',
    copyValue: 'https://github.com/abdullah-cybersec-collab',
    icon: Github,
    external: true,
  },
  {
    id: 'email-personal',
    label: 'Personal Email',
    display: 'abdullahansar483@gmail.com',
    short: 'abdullahansar483@gmail...',
    href: 'mailto:abdullahansar483@gmail.com',
    copyValue: 'abdullahansar483@gmail.com',
    icon: Mail,
    external: false,
  },
  {
    id: 'email-university',
    label: 'University Email',
    display: '2603669@students.au.edu.pk',
    short: '2603669@students.au.ed...',
    href: 'mailto:2603669@students.au.edu.pk',
    copyValue: '2603669@students.au.edu.pk',
    icon: Mail,
    external: false,
  },
  {
    id: 'phone',
    label: 'Phone',
    display: '03475939769',
    short: '03475939769',
    href: 'tel:03475939769',
    copyValue: '03475939769',
    icon: Phone,
    external: false,
  },
];

function MakerAvatar() {
  return (
    <div className="relative w-32 h-32 mx-auto flex items-center justify-center animate-maker-float">
      {/* Orbiting dashed radar telemetry ring */}
      <div
        className="absolute -inset-3 rounded-full border border-dashed border-[var(--accent-bright)]/45 animate-cursor-spin"
        aria-hidden="true"
      />
      {/* Counter-rotating subtle arc */}
      <div
        className="absolute -inset-1.5 rounded-full border-t border-b border-[var(--accent-bright)]/55 animate-spin-reverse"
        aria-hidden="true"
      />
      {/* Breathing crimson outer glow */}
      <div
        className="absolute inset-0 rounded-2xl blur-xl bg-[var(--accent)]/40 animate-pulse-soft"
        aria-hidden="true"
      />

      {/* Neon-red hooded "THE MAKER" emblem card */}
      <div className="relative w-28 h-28 rounded-2xl overflow-hidden border border-[var(--accent-bright)]/70 bg-[#120406] shadow-[0_0_28px_rgba(var(--accent-rgb),0.55),inset_0_0_18px_rgba(var(--accent-bright-rgb),0.22)]">
        {/* Subtle vertical scan sweep inside avatar */}
        <div className="absolute inset-0 fx-avatar-scan pointer-events-none" aria-hidden="true" />
        {/* Coordinate grid */}
        <div
          className="absolute inset-0 opacity-25 pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(rgba(var(--accent-bright-rgb),0.35) 1px, transparent 1px), linear-gradient(90deg, rgba(var(--accent-bright-rgb),0.35) 1px, transparent 1px)',
            backgroundSize: '10px 10px',
          }}
          aria-hidden="true"
        />

        <svg
          viewBox="0 0 120 120"
          className="relative z-10 w-full h-full"
          role="img"
          aria-label="The Maker cyber emblem"
        >
          <defs>
            <filter id="tfMakerGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Outer hood silhouette */}
          <path
            d="M22 104 C22 72, 29 52, 37 37 C43 24, 51 17, 60 17 C69 17, 77 24, 83 37 C91 52, 98 72, 98 104"
            fill="none"
            stroke="#ff3b3b"
            strokeWidth="3.2"
            strokeLinecap="round"
            filter="url(#tfMakerGlow)"
          />
          {/* Shoulders / collar lines */}
          <path
            d="M34 86 C42 98, 78 98, 86 86"
            fill="none"
            stroke="#ff3b3b"
            strokeWidth="2.6"
            strokeLinecap="round"
            opacity="0.9"
          />
          {/* Hood opening */}
          <path
            d="M38 58 C38 35, 82 35, 82 58 C82 76, 72 86, 60 86 C48 86, 38 76, 38 58 Z"
            fill="#090203"
            stroke="#ff4d4d"
            strokeWidth="2.2"
            filter="url(#tfMakerGlow)"
          />
          {/* Left X eye */}
          <g stroke="#ff6b6b" strokeWidth="2.6" strokeLinecap="round" filter="url(#tfMakerGlow)">
            <line x1="47" y1="51" x2="54" y2="58" />
            <line x1="54" y1="51" x2="47" y2="58" />
            {/* Right X eye */}
            <line x1="66" y1="51" x2="73" y2="58" />
            <line x1="73" y1="51" x2="66" y2="58" />
          </g>
          {/* Confident minimal smile */}
          <path
            d="M50 69 Q60 77 70 69"
            fill="none"
            stroke="#ff6b6b"
            strokeWidth="2.5"
            strokeLinecap="round"
            filter="url(#tfMakerGlow)"
          />
          {/* Label strip */}
          <text
            x="60"
            y="109"
            textAnchor="middle"
            fill="#ff6b6b"
            fontSize="8"
            fontWeight="700"
            letterSpacing="2"
            fontFamily="JetBrains Mono, monospace"
          >
            THE MAKER
          </text>
        </svg>
      </div>
    </div>
  );
}

export function CreatorSection({ locale, onNotify }: CreatorSectionProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (e: React.MouseEvent, id: string, label: string, value: string) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      onNotify(locale === 'ur' ? `${label} کاپی ہو گیا` : `Copied ${label}`);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      onNotify(`Copy failed — ${value}`);
    }
  };

  return (
    <section
      id="creator"
      aria-label="Creator profile"
      className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start py-4"
    >
      {/* Left Narrative Column */}
      <div className="xl:col-span-7 space-y-7">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[11px] font-mono font-semibold tracking-wider text-accent uppercase animate-fade-up">
          <Shield className="w-3.5 h-3.5 shrink-0 animate-pulse-soft" aria-hidden="true" />
          <span>The Human Behind the Shield</span>
        </div>

        {/* Hero Heading */}
        <div className="space-y-3 animate-fade-up animate-delay-1">
          <h2 className="font-display text-4xl sm:text-5xl font-bold tracking-tight leading-[1.08] text-slate-900 dark:text-white">
            Every shield has a maker.
            <br />
            <span className="fx-text-shimmer">Meet Abdullah Ansar.</span>
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300/90 leading-relaxed max-w-2xl">
            TraceFuzz (companion to ThreatNova) was created by a{' '}
            <strong className="font-semibold text-slate-900 dark:text-white">
              cybersecurity student &amp; aspiring SOC analyst
            </strong>{' '}
            from Pakistan, focused on turning fragmented threat intelligence into a clear, fast, and
            accessible defense console for students, analysts, and curious defenders.
          </p>
        </div>

        {/* 5 Focus Areas */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 animate-fade-up animate-delay-2">
          {FOCUS_AREAS.map(({ label, icon: Icon }, i) => (
            <div
              key={label}
              className={`group relative overflow-hidden flex items-center gap-3 px-4 py-3 rounded-lg border border-slate-200 dark:border-red-950/60 bg-white/80 dark:bg-[#130709]/85 hover:border-accent hover:-translate-y-0.5 transition-all duration-200 shadow-xs hover:shadow-[0_10px_28px_-14px_rgba(var(--accent-rgb),0.55)] ${
                i === FOCUS_AREAS.length - 1 ? 'sm:col-span-1' : ''
              }`}
              style={{ animationDelay: `${140 + i * 55}ms` }}
            >
              <span
                className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-[rgba(var(--accent-bright-rgb),0.1)] to-transparent"
                aria-hidden="true"
              />
              <Icon className="w-4 h-4 text-accent shrink-0 transition-transform duration-200 group-hover:scale-110" aria-hidden="true" />
              <span className="text-xs sm:text-[13px] font-medium text-slate-800 dark:text-slate-100">
                {label}
              </span>
            </div>
          ))}
        </div>

        {/* 6 Connect Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 animate-fade-up animate-delay-3">
          {CREATOR_LINKS.map(({ id, label, short, href, copyValue, icon: Icon, external }) => {
            const isCopied = copiedId === id;
            return (
              <div
                key={id}
                className="group relative flex items-center justify-between gap-2 px-3.5 py-3 rounded-lg border border-slate-200 dark:border-red-950/60 bg-white/80 dark:bg-[#130709]/85 hover:border-accent hover:-translate-y-0.5 transition-all duration-200 hover:shadow-[0_10px_26px_-14px_rgba(var(--accent-rgb),0.6)]"
              >
                <a
                  href={href}
                  target={external ? '_blank' : undefined}
                  rel={external ? 'noopener noreferrer' : undefined}
                  className="flex items-center gap-2.5 min-w-0 flex-1"
                >
                  <Icon className="w-4 h-4 text-slate-500 dark:text-slate-400 group-hover:text-accent transition-colors shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {label}
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                      {short}
                    </div>
                  </div>
                </a>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => void handleCopy(e, id, label, copyValue)}
                    aria-label={`Copy ${label}`}
                    title={`Copy ${label}`}
                    className="p-1 rounded text-slate-400 hover:text-accent hover:bg-accent-soft transition-colors"
                  >
                    {isCopied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                  <a
                    href={href}
                    target={external ? '_blank' : undefined}
                    rel={external ? 'noopener noreferrer' : undefined}
                    aria-label={`Open ${label}`}
                    className="p-1 text-slate-400 group-hover:text-accent transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right Profile Spotlight Card */}
      <div className="xl:col-span-5 animate-fade-up animate-delay-2">
        <SpotlightCard
          edgeTrace
          className="rounded-2xl border border-slate-200 dark:border-red-950/70 bg-white/90 dark:bg-[#120608]/92 theme-surface p-7 sm:p-8 shadow-[0_24px_60px_-28px_rgba(var(--accent-rgb),0.45)] space-y-6"
        >
          <MakerAvatar />

          <div className="text-center space-y-1">
            <h3 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Abdullah Ansar
            </h3>
            <p className="text-xs font-medium text-accent">
              Cybersecurity Student · Aspiring SOC Analyst
            </p>
          </div>

          <dl className="space-y-2.5 text-xs border-t border-slate-200 dark:border-red-950/50 pt-5">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Location</dt>
              <dd className="font-semibold text-slate-900 dark:text-slate-100 text-end">Pakistan</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Institution</dt>
              <dd className="font-semibold text-slate-900 dark:text-slate-100 text-end">
                Air University (AU)
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Career Goal</dt>
              <dd className="font-semibold text-slate-900 dark:text-slate-100 text-end">
                SOC Analyst &amp; Threat Defense
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Project</dt>
              <dd className="font-semibold text-slate-900 dark:text-slate-100 text-end">
                Creator of ThreatNova &amp; TraceFuzz
              </dd>
            </div>
          </dl>

          <div className="rounded-xl border border-[var(--accent-border)]/70 bg-[var(--accent-soft)] p-4 flex items-start gap-3">
            <ShieldCheck className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
              Continuously learning, building practical security tools, and working toward a career
              defending people and systems from real-world cyber threats.
            </p>
          </div>

          <p className="text-center font-mono text-[11px] tracking-[0.18em] uppercase text-slate-500 dark:text-slate-400">
            Creator note — &ldquo;Every threat leaves a signal. We map it.&rdquo;
          </p>
        </SpotlightCard>
      </div>
    </section>
  );
}
