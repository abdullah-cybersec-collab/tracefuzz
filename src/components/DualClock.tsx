import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

interface DualClockProps {
  localLabel: string;
  utcLabel: string;
}

export function DualClock({ localLabel, utcLabel }: DualClockProps) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const localTime = now.toLocaleTimeString([], {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const utcTime = now.toISOString().slice(11, 19);

  return (
    <div
      className="hidden xl:flex items-center gap-3 px-3 py-1.5 rounded-md border border-slate-200 dark:border-red-950/50 bg-slate-50/70 dark:bg-black/35 text-[11px] font-mono tabular-nums whitespace-nowrap shrink-0"
      dir="ltr"
    >
      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
      <span className="text-slate-500 dark:text-slate-400">
        {localLabel}{' '}
        <span className="text-slate-900 dark:text-slate-100 font-medium">{localTime}</span>
      </span>
      <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
        ·
      </span>
      <span className="text-slate-500 dark:text-slate-400">
        {utcLabel}{' '}
        <span className="text-slate-900 dark:text-slate-100 font-medium">{utcTime}</span>
      </span>
    </div>
  );
}
