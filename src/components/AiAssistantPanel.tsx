import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Bot, Send, X } from 'lucide-react';
import type { Locale } from '../i18n.ts';

interface AiAssistantPanelProps {
  open: boolean;
  onClose: () => void;
  locale: Locale;
  labels: {
    aiTitle: string;
    aiSubtitle: string;
    aiPlaceholder: string;
    aiSend: string;
    aiThinking: string;
    aiWelcome: string;
    aiQuick1: string;
    aiQuick2: string;
    aiQuick3: string;
  };
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'error';
  text: string;
}

export function AiAssistantPanel({
  open,
  onClose,
  locale,
  labels,
}: AiAssistantPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  if (!open) return null;

  const ask = async (rawPrompt: string) => {
    const prompt = rawPrompt.trim();
    if (!prompt || loading) return;

    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: prompt },
    ]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, lang: locale }),
      });
      const data = (await res.json().catch(() => ({}))) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'error',
            text: data.error ?? 'Unable to reach AI Assistant right now.',
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          { id: `a-${Date.now()}`, role: 'assistant', text: data.reply ?? '' },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'error',
          text: 'Network error contacting the AI Assistant endpoint.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void ask(input);
  };

  const quickPrompts = [labels.aiQuick1, labels.aiQuick2, labels.aiQuick3];

  return (
    <aside
      role="dialog"
      aria-label={labels.aiTitle}
      className={`fixed top-16 z-50 w-[340px] max-w-[calc(100vw-2rem)] h-[420px] max-h-[calc(100vh-5rem)] rounded-2xl border border-slate-200 dark:border-red-900/60 bg-white/95 dark:bg-[#120608]/95 backdrop-blur-xl flex flex-col shadow-[0_22px_54px_-14px_rgba(0,0,0,0.68),0_0_0_1px_rgba(var(--accent-bright-rgb),0.12)] overflow-hidden animate-fade-up ${
        locale === 'ur' ? 'left-4 sm:left-6' : 'right-4 sm:right-6'
      }`}
    >
      {/* Compact Header */}
      <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-red-950/60 flex items-center justify-between gap-2 shrink-0 bg-slate-50/70 dark:bg-black/30">
        <div className="flex items-center gap-2 min-w-0">
          <div className="p-1.5 rounded-lg bg-accent-soft text-accent shrink-0">
            <Bot className="w-3.5 h-3.5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2
              id="ai-assistant-title"
              className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate"
            >
              {labels.aiTitle}
            </h2>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
              {labels.aiSubtitle}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close AI Assistant"
          className="p-1 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 rounded-md hover:bg-slate-200/60 dark:hover:bg-red-950/40 transition-colors shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Scrollable Compact Chat Body */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-2.5 text-xs leading-relaxed">
        {messages.length === 0 && (
          <div className="space-y-2.5">
            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
              {labels.aiWelcome}
            </p>
            <div className="space-y-1.5">
              {quickPrompts.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  onClick={() => void ask(qp)}
                  className="w-full text-start px-2.5 py-2 text-[11px] rounded-lg border border-slate-200 dark:border-red-950/60 hover:border-accent hover:bg-accent-soft text-slate-700 dark:text-slate-200 transition-colors"
                >
                  {qp}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) => (
          <div
            key={m.id}
            className={`rounded-lg px-3 py-2 text-[11px] whitespace-pre-wrap animate-fade-up ${
              m.role === 'user'
                ? 'bg-accent text-white ms-6'
                : m.role === 'error'
                  ? 'bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-800 dark:text-red-300 me-4'
                  : 'bg-slate-100 dark:bg-red-950/25 border border-transparent dark:border-red-950/50 text-slate-800 dark:text-slate-100 me-4'
            }`}
          >
            {m.text}
          </div>
        ))}

        {loading && (
          <div className="me-4 rounded-lg px-3 py-2 text-[11px] bg-slate-100 dark:bg-red-950/35 border border-transparent dark:border-red-900/40 text-slate-600 dark:text-slate-300 flex items-center gap-2">
            <span className="inline-flex items-end gap-0.5 h-3" aria-hidden="true">
              <span className="w-0.5 h-3 bg-accent animate-wave-bar" style={{ animationDelay: '0ms' }} />
              <span className="w-0.5 h-3 bg-accent animate-wave-bar" style={{ animationDelay: '150ms' }} />
              <span className="w-0.5 h-3 bg-accent animate-wave-bar" style={{ animationDelay: '300ms' }} />
              <span className="w-0.5 h-3 bg-accent animate-wave-bar" style={{ animationDelay: '450ms' }} />
            </span>
            <span>{labels.aiThinking}</span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Compact Composer */}
      <form
        onSubmit={handleSubmit}
        className="p-2.5 border-t border-slate-200 dark:border-red-950/60 flex items-center gap-1.5 bg-slate-50/60 dark:bg-black/25 shrink-0"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={labels.aiPlaceholder}
          disabled={loading}
          className="flex-1 min-w-0 px-2.5 py-1.5 text-[11px] bg-white dark:bg-black/45 border border-slate-200 dark:border-red-950/60 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label={labels.aiSend}
          className="inline-flex items-center justify-center p-2 text-white bg-accent disabled:opacity-50 rounded-lg transition-colors shrink-0"
        >
          <Send className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </form>
    </aside>
  );
}
