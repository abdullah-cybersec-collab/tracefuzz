import { useEffect, useRef, useState } from 'react';

interface AnimatedNumberProps {
  value: number;
  formatter: (val: number) => string;
  duration?: number;
  className?: string;
}

export function AnimatedNumber({
  value,
  formatter,
  duration = 520,
  className = '',
}: AnimatedNumberProps) {
  const [display, setDisplay] = useState(value);
  const [flash, setFlash] = useState(false);
  const prevRef = useRef(value);

  useEffect(() => {
    const startVal = prevRef.current;
    const diff = value - startVal;
    if (Math.abs(diff) < 0.0001) return;

    const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mqReduce.matches) {
      setDisplay(value);
      prevRef.current = value;
      return;
    }

    setFlash(true);
    const flashTimer = window.setTimeout(() => setFlash(false), 430);

    const startTime = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Expo ease-out curve for crisp telemetry settling
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      const next = startVal + diff * eased;
      setDisplay(next);
      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        prevRef.current = value;
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(flashTimer);
    };
  }, [value, duration]);

  return (
    <span className={`${className} ${flash ? 'animate-digit-flash' : ''}`}>
      {formatter(display)}
    </span>
  );
}
