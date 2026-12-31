import { type MouseEvent, type ReactNode, useEffect, useRef } from 'react';

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
  edgeTrace?: boolean;
  tilt?: boolean;
}

export function SpotlightCard({
  children,
  className = '',
  edgeTrace = false,
  tilt = true,
}: SpotlightCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const handleMove = (e: MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const clientX = e.clientX;
    const clientY = e.clientY;

    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      const node = cardRef.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      node.style.setProperty('--mx', `${x.toFixed(1)}px`);
      node.style.setProperty('--my', `${y.toFixed(1)}px`);
      node.dataset.tilting = 'true';
      if (tilt && rect.width > 0 && rect.height > 0) {
        const nx = x / rect.width - 0.5;
        const ny = y / rect.height - 0.5;
        node.style.transform = `perspective(900px) rotateX(${(-ny * 4).toFixed(2)}deg) rotateY(${(nx * 4).toFixed(2)}deg) translate3d(0, -2px, 0)`;
      }
    });
  };

  const handleLeave = () => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const el = cardRef.current;
    if (!el) return;
    delete el.dataset.tilting;
    el.style.transform = '';
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`fx-spotlight ${className}`}
    >
      {edgeTrace && <span className="fx-edge-bar" aria-hidden="true" />}
      {children}
    </div>
  );
}
