import { useEffect, useRef, useState } from 'react';
import { Moon, Palette, Sun } from 'lucide-react';
import { THEME_PRESETS, type Locale, type ThemePresetId } from '../i18n.ts';

interface ThemePopoverProps {
  isDark: boolean;
  onToggleDark: (dark: boolean) => void;
  themeId: ThemePresetId;
  onChangeTheme: (id: ThemePresetId) => void;
  cursorEnabled: boolean;
  onToggleCursor: (enabled: boolean) => void;
  locale: Locale;
  labels: {
    themes: string;
    modeDark: string;
    modeLight: string;
    animatedCursor: string;
  };
}

export function ThemePopover({
  isDark,
  onToggleDark,
  themeId,
  onChangeTheme,
  cursorEnabled,
  onToggleCursor,
  locale,
  labels,
}: ThemePopoverProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={labels.themes}
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
      >
        <Palette className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
        <span className="hidden md:inline">{labels.themes}</span>
      </button>

      {open && (
        <div
          className={`absolute top-full mt-2 w-64 rounded-lg border border-slate-200 dark:border-red-950/60 bg-white dark:bg-[#140709]/95 backdrop-blur-xl shadow-2xl p-4 z-50 animate-fade-up ${
            locale === 'ur' ? 'left-0' : 'right-0'
          }`}
        >
          {/* Dark / Light Mode Segmented Switch */}
          <div className="flex items-center gap-1 p-1 rounded-md bg-slate-100 dark:bg-slate-950 mb-4">
            <button
              type="button"
              onClick={() => onToggleDark(true)}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded transition-colors ${
                isDark
                  ? 'bg-slate-800 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Moon className="w-3.5 h-3.5" aria-hidden="true" />
              {labels.modeDark}
            </button>
            <button
              type="button"
              onClick={() => onToggleDark(false)}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded transition-colors ${
                !isDark
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Sun className="w-3.5 h-3.5" aria-hidden="true" />
              {labels.modeLight}
            </button>
          </div>

          {/* 6 Curated Color Themes */}
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-2">
            {labels.themes}
          </div>
          <div className="grid grid-cols-3 gap-2 mb-4">
            {THEME_PRESETS.map((preset) => {
              const selected = themeId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onChangeTheme(preset.id)}
                  className={`flex flex-col items-center gap-1.5 py-2 px-1 rounded-md border text-[11px] font-medium transition-colors ${
                    selected
                      ? 'border-accent bg-accent-soft text-slate-900 dark:text-slate-100'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full"
                    style={{ backgroundColor: preset.swatch }}
                    aria-hidden="true"
                  />
                  <span>{locale === 'ur' ? preset.labelUr : preset.label}</span>
                </button>
              );
            })}
          </div>

          {/* Animated Cursor Toggle */}
          <label className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <span>{labels.animatedCursor}</span>
            <input
              type="checkbox"
              checked={cursorEnabled}
              onChange={(e) => onToggleCursor(e.target.checked)}
              className="rounded border-slate-300 dark:border-slate-600 accent-[var(--accent)]"
            />
          </label>
        </div>
      )}
    </div>
  );
}
