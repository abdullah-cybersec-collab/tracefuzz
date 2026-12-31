import { CheckCircle2 } from 'lucide-react';

interface ToastProps {
  message: string | null;
}

export function Toast({ message }: ToastProps) {
  if (!message) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 z-[130] inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[var(--accent-border)] bg-white/95 dark:bg-[#160709]/95 text-xs font-medium text-slate-900 dark:text-slate-100 shadow-[0_12px_36px_-10px_rgba(var(--accent-rgb),0.55)] backdrop-blur-md animate-fade-up pointer-events-none"
    >
      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
