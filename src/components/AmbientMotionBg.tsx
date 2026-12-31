import { useEffect, useRef } from 'react';
import type { ThemePresetId } from '../i18n.ts';

interface AmbientMotionBgProps {
  isDark: boolean;
  themeId: ThemePresetId;
}

const THEME_RGB_MAP: Record<ThemePresetId, { primary: string; bright: string }> = {
  crimson: { primary: '185, 28, 28', bright: '248, 113, 113' },
  cobalt: { primary: '37, 99, 235', bright: '96, 165, 250' },
  emerald: { primary: '5, 150, 105', bright: '52, 211, 153' },
  amber: { primary: '217, 119, 6', bright: '251, 191, 36' },
  violet: { primary: '124, 58, 237', bright: '167, 139, 250' },
  cyan: { primary: '8, 145, 178', bright: '34, 211, 238' },
};

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
}

export function AmbientMotionBg({ isDark, themeId }: AmbientMotionBgProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mqReduce.matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const count = Math.min(54, Math.max(24, Math.floor((width * height) / 28000)));
    const particles: Particle[] = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.42,
      vy: (Math.random() - 0.5) * 0.38 - 0.08,
      r: 1.1 + Math.random() * 1.9,
      alpha: 0.25 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2,
    }));

    const pointer = {
      tx: width * 0.65,
      ty: height * 0.35,
      x: width * 0.65,
      y: height * 0.35,
      active: false,
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      if (!pointer.active) {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
      }
      pointer.tx = e.clientX;
      pointer.ty = e.clientY;
      pointer.active = true;
    };
    const onLeave = () => {
      pointer.active = false;
    };

    const palette = THEME_RGB_MAP[themeId] ?? THEME_RGB_MAP.crimson;
    const maxDist = 148;
    let rafId = 0;
    let paused = document.hidden;
    let t = 0;

    const onVisibility = () => {
      paused = document.hidden;
      if (!paused && rafId === 0) {
        rafId = window.requestAnimationFrame(frame);
      }
    };

    const frame = () => {
      if (paused) {
        rafId = 0;
        return;
      }
      t += 0.012;
      pointer.x += (pointer.tx - pointer.x) * 0.16;
      pointer.y += (pointer.ty - pointer.y) * 0.16;
      ctx.clearRect(0, 0, width, height);

      // Subtle expanding radar pulse rings in top-right quadrant
      const rx = width * 0.82;
      const ry = height * 0.16;
      const ringOpacityBase = isDark ? 0.16 : 0.08;
      for (let k = 0; k < 3; k++) {
        const progress = (t * 0.22 + k * 0.333) % 1;
        const radius = 36 + progress * 310;
        const a = (1 - progress) * ringOpacityBase;
        ctx.beginPath();
        ctx.arc(rx, ry, radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${palette.bright}, ${a.toFixed(4)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Move and render particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;

        // Gentle pointer attraction halo with inner deadzone so particles never clump
        if (pointer.active) {
          const dx = pointer.x - p.x;
          const dy = pointer.y - p.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 36000 && d2 > 4900) {
            const pull = 0.00014;
            p.vx += dx * pull;
            p.vy += dy * pull;
          } else if (d2 > 1 && d2 < 2500) {
            p.vx -= dx * 0.0004;
            p.vy -= dy * 0.0004;
          }
        }

        // Damp velocity to avoid runaway speeds
        const speed = Math.hypot(p.vx, p.vy);
        if (speed > 0.72) {
          p.vx *= 0.96;
          p.vy *= 0.96;
        }

        if (p.x < -20) p.x = width + 20;
        if (p.x > width + 20) p.x = -20;
        if (p.y < -20) p.y = height + 20;
        if (p.y > height + 20) p.y = -20;

        const twinkle = 0.7 + Math.sin(t * 2.2 + p.phase) * 0.3;
        const dotAlpha = p.alpha * twinkle * (isDark ? 0.62 : 0.28);

        // Soft outer ember glow
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 3.1, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${palette.primary}, ${(dotAlpha * 0.26).toFixed(4)})`;
        ctx.fill();

        // Crisp core particle
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${palette.bright}, ${dotAlpha.toFixed(4)})`;
        ctx.fill();
      }

      // Connect nearby nodes with delicate telemetry filaments
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < maxDist) {
            const lineAlpha = (1 - dist / maxDist) * (isDark ? 0.16 : 0.065);
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(${palette.bright}, ${lineAlpha.toFixed(4)})`;
            ctx.lineWidth = 0.7;
            ctx.stroke();
          }
        }

        // Link cursor to nearby particles
        if (pointer.active) {
          const dx = pointer.x - a.x;
          const dy = pointer.y - a.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 175) {
            const lineAlpha = (1 - dist / 175) * (isDark ? 0.28 : 0.11);
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.strokeStyle = `rgba(${palette.bright}, ${lineAlpha.toFixed(4)})`;
            ctx.lineWidth = 0.85;
            ctx.stroke();
          }
        }
      }

      rafId = window.requestAnimationFrame(frame);
    };

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    window.addEventListener('blur', onLeave);
    document.addEventListener('visibilitychange', onVisibility);
    rafId = window.requestAnimationFrame(frame);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('blur', onLeave);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [isDark, themeId]);

  return (
    <div
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Drifting radial crimson nebula orbs */}
      <div
        className="absolute -top-28 -right-24 w-[520px] h-[520px] rounded-full blur-[110px] animate-orb-a opacity-35 dark:opacity-55"
        style={{ background: 'radial-gradient(circle, rgba(var(--accent-rgb), 0.55), transparent 70%)' }}
      />
      <div
        className="absolute -bottom-32 -left-24 w-[460px] h-[460px] rounded-full blur-[120px] animate-orb-b opacity-20 dark:opacity-40"
        style={{ background: 'radial-gradient(circle, rgba(var(--accent-rgb), 0.5), transparent 70%)' }}
      />

      {/* Slowly drifting coordinate grid */}
      <div className="absolute -inset-[56px] fx-grid-overlay opacity-45 dark:opacity-80" />

      {/* Sweeping vertical crimson scan beam */}
      <div className="absolute inset-0 fx-scan-beam opacity-40 dark:opacity-75" />

      {/* Live interactive constellation canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
}
