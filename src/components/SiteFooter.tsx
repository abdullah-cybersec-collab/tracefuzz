import { Shield } from 'lucide-react';
import { CREATOR_LINKS } from './CreatorSection.tsx';
import type { PaletteViewId } from './CommandPalette.tsx';

interface SiteFooterProps {
  onNavigate: (view: PaletteViewId) => void;
  onOpenShortcuts: () => void;
}

const FOOTER_NAV: Array<{ id: PaletteViewId; title: string; subtitle: string }> = [
  { id: 'overview', title: 'Overview', subtitle: 'Live telemetry & scan intelligence' },
  { id: 'findings', title: 'Findings', subtitle: 'Deduplicated SAST & OSV triage' },
  { id: 'cluster', title: 'Cluster', subtitle: 'Corpus sync & HMAC workers' },
  { id: 'operations', title: 'Operations', subtitle: 'CISA KEV, EPSS & SBOM exports' },
  { id: 'targets', title: 'Targets & API', subtitle: 'Custom code & manifest scanner' },
  { id: 'creator', title: 'Creator', subtitle: 'The maker behind TraceFuzz' },
];

export function SiteFooter({ onNavigate, onOpenShortcuts }: SiteFooterProps) {
  return (
    <footer className="mt-10 border-t border-slate-200 dark:border-red-950/55 bg-white/60 dark:bg-[#090304]/80 backdrop-blur-sm">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-10 pb-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-slate-200 dark:border-red-950/45">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] flex items-center justify-center shadow-[0_0_16px_rgba(var(--accent-rgb),0.3)]">
                <Shield className="w-4 h-4 text-accent" aria-hidden="true" />
              </div>
              <div>
                <div className="font-display text-sm font-bold tracking-[0.12em] uppercase text-slate-900 dark:text-white">
                  TraceFuzz
                </div>
                <div className="font-mono text-[10px] tracking-[0.16em] uppercase text-slate-500 dark:text-slate-400">
                  Security &amp; Threat Intel Engine
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed max-w-sm">
              Real-time defensive fuzzing telemetry, static analysis, live OSV.dev checks, and the
              official CISA Known Exploited Vulnerabilities &amp; FIRST.org EPSS feeds.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Built by{' '}
              <button
                type="button"
                onClick={() => onNavigate('creator')}
                className="font-semibold text-accent hover:underline"
              >
                Abdullah Ansar
              </button>
              , Air University.
            </p>
          </div>

          {/* Navigate Column */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="font-mono text-[11px] font-semibold tracking-[0.16em] uppercase text-slate-500 dark:text-slate-400">
              Navigate
            </h4>
            <ul className="space-y-2.5">
              {FOOTER_NAV.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    className="group text-start block"
                  >
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 group-hover:text-accent transition-colors">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {item.subtitle}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Connect Column */}
          <div className="md:col-span-4 space-y-3">
            <h4 className="font-mono text-[11px] font-semibold tracking-[0.16em] uppercase text-slate-500 dark:text-slate-400">
              Connect
            </h4>
            <ul className="space-y-2.5">
              {CREATOR_LINKS.map(({ id, label, display, href, icon: Icon, external }) => (
                <li key={id}>
                  <a
                    href={href}
                    target={external ? '_blank' : undefined}
                    rel={external ? 'noopener noreferrer' : undefined}
                    className="group flex items-center gap-3"
                  >
                    <span className="w-7 h-7 rounded-md border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-black/40 flex items-center justify-center group-hover:border-accent group-hover:bg-accent-soft transition-colors shrink-0">
                      <Icon
                        className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 group-hover:text-accent transition-colors"
                        aria-hidden="true"
                      />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold text-slate-900 dark:text-slate-100 group-hover:text-accent transition-colors">
                        {label}
                      </span>
                      <span className="block font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {display}
                      </span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Legal & Shortcut Bar */}
        <div className="pt-5 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
          <span>&copy; 2026 Abdullah Ansar &middot; TraceFuzz. Every threat leaves a signal.</span>
          <button
            type="button"
            onClick={onOpenShortcuts}
            className="hover:text-accent transition-colors"
          >
            Press <kbd className="px-1.5 py-0.5 rounded border border-slate-300 dark:border-red-900/60 bg-slate-100 dark:bg-black/40 text-slate-700 dark:text-slate-200">?</kbd> for shortcuts
          </button>
        </div>
      </div>
    </footer>
  );
}
