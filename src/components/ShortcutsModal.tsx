import { Keyboard, X } from 'lucide-react';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUTS = [
  { keys: ['Ctrl', 'K'], description: 'Open quick command palette' },
  { keys: ['1'], description: 'Go to Overview' },
  { keys: ['2'], description: 'Go to Triaged Findings' },
  { keys: ['3'], description: 'Go to Distributed Cluster' },
  { keys: ['4'], description: 'Go to Security Operations' },
  { keys: ['5'], description: 'Go to Targets & API' },
  { keys: ['6'], description: 'Go to Creator section' },
  { keys: ['A'], description: 'Open AI Assistant' },
  { keys: ['T'], description: 'Toggle Dark / Light theme' },
  { keys: ['?'], description: 'Toggle keyboard shortcuts' },
  { keys: ['Esc'], description: 'Close open dialog or drawer' },
];

export function ShortcutsModal({ open, onClose }: ShortcutsModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[105] flex items-center justify-center px-4">
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-xs animate-backdrop-in"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Keyboard shortcuts"
        className="relative z-10 w-full max-w-md rounded-xl border border-slate-200 dark:border-red-900/60 bg-white dark:bg-[#120608] p-6 shadow-[0_24px_60px_-16px_rgba(0,0,0,0.7)] animate-fade-up"
      >
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-red-950/60">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <Keyboard className="w-4 h-4 text-accent" aria-hidden="true" />
            <span>Keyboard Shortcuts</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts dialog"
            className="p-1 rounded text-slate-400 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <ul className="mt-4 space-y-2.5">
          {SHORTCUTS.map((sc) => (
            <li
              key={sc.description}
              className="flex items-center justify-between gap-3 text-xs text-slate-700 dark:text-slate-300"
            >
              <span>{sc.description}</span>
              <span className="flex items-center gap-1 shrink-0">
                {sc.keys.map((k) => (
                  <kbd
                    key={k}
                    className="px-2 py-0.5 text-[11px] font-mono rounded border border-slate-200 dark:border-red-900/60 bg-slate-100 dark:bg-black/50 text-slate-800 dark:text-slate-200"
                  >
                    {k}
                  </kbd>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
