import { useEffect, useRef, useState } from 'react';

interface AnimatedCursorProps {
  enabled: boolean;
}

interface Ripple {
  id: number;
  x: number;
  y: number;
}

const TRAIL_COUNT = 8;
const RING_SIZE = 32;
const AURA_SIZE = 144;
const DOT_SIZE = 8;

export function AnimatedCursor({ enabled }: AnimatedCursorProps) {
  const [supported, setSupported] = useState(false);
  const [visible, setVisible] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [ripples, setRipples] = useState<Ripple[]>([]);

  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const ringInnerRef = useRef<HTMLDivElement | null>(null);
  const auraRef = useRef<HTMLDivElement | null>(null);
  const trailRefs = useRef<Array<HTMLDivElement | null>>([]);

  const visibleRef = useRef(false);
  const hoveringRef = useRef(false);
  const pressedRef = useRef(false);
  const ringScaleRef = useRef(1);
  const initializedRef = useRef(false);
  const rippleTimersRef = useRef<number[]>([]);

  useEffect(() => {
    const mqPointer = window.matchMedia('(pointer: fine)');
    const mqMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const evaluate = () => {
      setSupported(mqPointer.matches && !mqMotion.matches);
    };
    evaluate();
    mqPointer.addEventListener('change', evaluate);
    mqMotion.addEventListener('change', evaluate);
    return () => {
      mqPointer.removeEventListener('change', evaluate);
      mqMotion.removeEventListener('change', evaluate);
    };
  }, []);

  const active = enabled && supported;

  useEffect(() => {
    const root = document.documentElement;
    if (active) {
      root.classList.add('custom-cursor-active');
    } else {
      root.classList.remove('custom-cursor-active');
      visibleRef.current = false;
      hoveringRef.current = false;
      pressedRef.current = false;
      initializedRef.current = false;
      setVisible(false);
      setHovering(false);
      setPressed(false);
      setRipples([]);
    }
    return () => {
      root.classList.remove('custom-cursor-active');
    };
  }, [active]);

  useEffect(() => {
    if (!active) return;

    const target = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const ring = { x: target.x, y: target.y };
    const aura = { x: target.x, y: target.y };
    const trails = Array.from({ length: TRAIL_COUNT }, () => ({ x: target.x, y: target.y }));
    const smoothedVel = { x: 0, y: 0 };

    let rafId = 0;
    let lastTime = performance.now();
    let rippleCounter = 0;

    const snapTo = (x: number, y: number) => {
      target.x = x;
      target.y = y;
      ring.x = x;
      ring.y = y;
      aura.x = x;
      aura.y = y;
      smoothedVel.x = 0;
      smoothedVel.y = 0;
      for (let i = 0; i < trails.length; i++) {
        trails[i].x = x;
        trails[i].y = y;
      }
      initializedRef.current = true;
    };

    const setHoverState = (next: boolean) => {
      if (hoveringRef.current !== next) {
        hoveringRef.current = next;
        setHovering(next);
      }
    };

    const setVisibleState = (next: boolean) => {
      if (visibleRef.current !== next) {
        visibleRef.current = next;
        setVisible(next);
      }
    };

    const setPressedState = (next: boolean) => {
      if (pressedRef.current !== next) {
        pressedRef.current = next;
        setPressed(next);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;

      if (!initializedRef.current || !visibleRef.current) {
        snapTo(e.clientX, e.clientY);
      } else {
        target.x = e.clientX;
        target.y = e.clientY;
      }
      setVisibleState(true);

      const el = e.target as HTMLElement | null;
      const interactive = Boolean(
        el?.closest('a, button, input, select, textarea, label, [role="button"], tr')
      );
      setHoverState(interactive);
    };

    const onLeave = () => {
      setVisibleState(false);
      setPressedState(false);
      initializedRef.current = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      if (!initializedRef.current) snapTo(e.clientX, e.clientY);
      setPressedState(true);
      rippleCounter += 1;
      const id = Date.now() * 1000 + (rippleCounter % 1000);
      setRipples((prev) => [...prev.slice(-3), { id, x: e.clientX, y: e.clientY }]);
      const timerId = window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
        rippleTimersRef.current = rippleTimersRef.current.filter((t) => t !== timerId);
      }, 620);
      rippleTimersRef.current.push(timerId);
    };

    const onPointerUp = () => setPressedState(false);

    const tick = (now: number) => {
      // Frame-rate independent damping normalized to 60Hz (16.67ms)
      const dtFactor = Math.min(3, Math.max(0.4, (now - lastTime) / 16.6667));
      lastTime = now;

      const lerpRing = 1 - Math.pow(1 - 0.24, dtFactor);
      const lerpAura = 1 - Math.pow(1 - 0.1, dtFactor);
      const lerpTrail = 1 - Math.pow(1 - 0.38, dtFactor);
      const lerpScale = 1 - Math.pow(1 - 0.22, dtFactor);
      const lerpVel = 1 - Math.pow(1 - 0.25, dtFactor);

      const dx = target.x - ring.x;
      const dy = target.y - ring.y;

      ring.x += dx * lerpRing;
      ring.y += dy * lerpRing;

      aura.x += (target.x - aura.x) * lerpAura;
      aura.y += (target.y - aura.y) * lerpAura;

      // Smooth velocity vector so atan2 never jitters near zero
      smoothedVel.x += (dx - smoothedVel.x) * lerpVel;
      smoothedVel.y += (dy - smoothedVel.y) * lerpVel;
      const speed = Math.min(26, Math.hypot(smoothedVel.x, smoothedVel.y));

      const desiredScale = pressedRef.current ? 0.72 : hoveringRef.current ? 1.44 : 1;
      ringScaleRef.current += (desiredScale - ringScaleRef.current) * lerpScale;

      if (dotRef.current) {
        const dotScale = pressedRef.current ? 0.65 : hoveringRef.current ? 1.15 : 1;
        dotRef.current.style.transform = `translate3d(${(target.x - DOT_SIZE / 2).toFixed(2)}px, ${(target.y - DOT_SIZE / 2).toFixed(2)}px, 0) rotate(45deg) scale(${dotScale.toFixed(3)})`;
      }

      if (auraRef.current) {
        auraRef.current.style.transform = `translate3d(${(aura.x - AURA_SIZE / 2).toFixed(2)}px, ${(aura.y - AURA_SIZE / 2).toFixed(2)}px, 0)`;
      }

      if (ringRef.current) {
        const baseX = ring.x - RING_SIZE / 2;
        const baseY = ring.y - RING_SIZE / 2;
        const baseScale = ringScaleRef.current;

        if (speed > 1.2) {
          const angle = Math.atan2(smoothedVel.y, smoothedVel.x);
          const stretch = Math.min(1.24, 1 + (speed - 1.2) * 0.01);
          const squash = Math.max(0.82, 1 - (speed - 1.2) * 0.007);
          ringRef.current.style.transform = `translate3d(${baseX.toFixed(2)}px, ${baseY.toFixed(2)}px, 0) rotate(${angle.toFixed(3)}rad) scale(${(baseScale * stretch).toFixed(3)}, ${(baseScale * squash).toFixed(3)}) rotate(${(-angle).toFixed(3)}rad)`;
        } else {
          ringRef.current.style.transform = `translate3d(${baseX.toFixed(2)}px, ${baseY.toFixed(2)}px, 0) scale(${baseScale.toFixed(3)})`;
        }
      }

      for (let i = 0; i < trails.length; i++) {
        const leader = i === 0 ? target : trails[i - 1];
        const t = trails[i];
        t.x += (leader.x - t.x) * lerpTrail;
        t.y += (leader.y - t.y) * lerpTrail;
        const node = trailRefs.current[i];
        if (node) {
          const size = Math.max(2.5, 9 - i * 0.9);
          node.style.transform = `translate3d(${(t.x - size / 2).toFixed(2)}px, ${(t.y - size / 2).toFixed(2)}px, 0)`;
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    window.addEventListener('blur', onLeave);
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerUp, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('blur', onLeave);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      for (const timerId of rippleTimersRef.current) {
        window.clearTimeout(timerId);
      }
      rippleTimersRef.current = [];
    };
  }, [active]);

  if (!active) return null;

  return (
    <div
      className="fixed inset-0 pointer-events-none z-[120] overflow-hidden"
      aria-hidden="true"
      style={{ opacity: visible ? 1 : 0, transition: 'opacity 160ms ease' }}
    >
      {/* Trailing soft ambient halo */}
      <div
        ref={auraRef}
        className="fixed top-0 left-0 rounded-full will-change-transform blur-2xl"
        style={{
          width: `${AURA_SIZE}px`,
          height: `${AURA_SIZE}px`,
          background: 'radial-gradient(circle, rgba(var(--accent-rgb), 0.24), transparent 68%)',
        }}
      />

      {/* Luminous velocity-damped ribbon trail */}
      {Array.from({ length: TRAIL_COUNT }).map((_, i) => {
        const size = Math.max(2.5, 9 - i * 0.9);
        return (
          <div
            key={i}
            ref={(el) => {
              trailRefs.current[i] = el;
            }}
            className="fixed top-0 left-0 rounded-full will-change-transform"
            style={{
              width: `${size}px`,
              height: `${size}px`,
              backgroundColor: 'var(--accent-bright)',
              boxShadow: i < 3 ? '0 0 10px rgba(var(--accent-bright-rgb), 0.65)' : 'none',
              opacity: Math.max(0.06, 0.42 - i * 0.048),
            }}
          />
        );
      })}

      {/* Spring-following precision reticle ring (scaled smoothly on GPU — no width/height jitter) */}
      <div
        ref={ringRef}
        className="fixed top-0 left-0 will-change-transform origin-center"
        style={{ width: `${RING_SIZE}px`, height: `${RING_SIZE}px` }}
      >
        <div
          ref={ringInnerRef}
          className="w-full h-full rounded-full animate-cursor-spin transition-[background-color,box-shadow,border-color] duration-150 ease-out"
          style={{
            border: `1.5px ${hovering ? 'solid' : 'dashed'} var(--accent-bright)`,
            backgroundColor: hovering ? 'var(--accent-soft)' : 'transparent',
            boxShadow: hovering
              ? '0 0 22px rgba(var(--accent-rgb), 0.65), inset 0 0 10px rgba(var(--accent-bright-rgb), 0.25)'
              : '0 0 10px rgba(var(--accent-rgb), 0.3)',
          }}
        />
      </div>

      {/* Crisp inner diamond/core pointer */}
      <div
        ref={dotRef}
        className="fixed top-0 left-0 rounded-[2px] will-change-transform origin-center"
        style={{
          width: `${DOT_SIZE}px`,
          height: `${DOT_SIZE}px`,
          backgroundColor: 'var(--accent-bright)',
          boxShadow: '0 0 12px var(--accent-bright), 0 0 20px rgba(var(--accent-rgb), 0.8)',
        }}
      />

      {/* Dual-ring shockwave click ripples */}
      {ripples.map((r) => (
        <div key={r.id}>
          <div
            className="fixed w-12 h-12 rounded-full animate-cursor-ripple"
            style={{
              left: `${r.x}px`,
              top: `${r.y}px`,
              border: '1.5px solid var(--accent-bright)',
            }}
          />
          <div
            className="fixed w-7 h-7 rounded-full animate-cursor-ripple"
            style={{
              left: `${r.x}px`,
              top: `${r.y}px`,
              border: '1px solid rgba(var(--accent-rgb), 0.9)',
              animationDelay: '70ms',
            }}
          />
        </div>
      ))}
    </div>
  );
}
