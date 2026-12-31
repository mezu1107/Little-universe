import { useCallback, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart } from 'lucide-react';
import { soundEngine } from '../lib/soundEngine.ts';

interface BurstHeart {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  rotate: number;
  size: number;
  color: string;
}

interface TouchLoveLayerProps {
  reducedMotion: boolean;
  children: React.ReactNode;
}

const COLORS = ['#ecd6a8', '#e598aa', '#f7f0e3', '#c7b4e8'];

export function TouchLoveLayer({ reducedMotion, children }: TouchLoveLayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hearts, setHearts] = useState<BurstHeart[]>([]);
  const idRef = useRef(0);

  const spawnAt = useCallback(
    (clientX: number, clientY: number) => {
      if (reducedMotion || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;

      const batch: BurstHeart[] = Array.from({ length: 4 }, (_, i) => {
        idRef.current += 1;
        return {
          id: idRef.current,
          x,
          y,
          dx: (Math.random() - 0.5) * 68,
          dy: 96 + Math.random() * 44,
          rotate: (Math.random() - 0.5) * 32,
          size: 11 + Math.random() * 9 + (i === 0 ? 4 : 0),
          color: COLORS[(idRef.current + i) % COLORS.length],
        };
      });

      setHearts((prev) => [...prev.slice(-20), ...batch]);
      soundEngine.unlock();
      if (navigator.vibrate) {
        try {
          navigator.vibrate(10);
        } catch {
          // Ignore unsupported vibrate
        }
      }
      window.setTimeout(() => {
        const ids = new Set(batch.map((b) => b.id));
        setHearts((prev) => prev.filter((h) => !ids.has(h.id)));
      }, 1500);
    },
    [reducedMotion]
  );

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    // Skip interactive controls so buttons/inputs stay crisp
    if (target.closest('button, input, textarea, select, a, [role="button"]')) {
      return;
    }
    spawnAt(e.clientX, e.clientY);
  };

  return (
    <div ref={containerRef} onClick={handleClick} className="relative w-full h-full">
      {children}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-40 overflow-hidden">
        <AnimatePresence>
          {hearts.map((h) => (
            <motion.div
              key={h.id}
              initial={{ opacity: 0.95, scale: 0.4, x: h.x - h.size / 2, y: h.y - h.size / 2, rotate: 0 }}
              animate={{
                opacity: 0,
                scale: 1.15,
                x: h.x - h.size / 2 + h.dx,
                y: h.y - h.size / 2 - h.dy,
                rotate: h.rotate,
              }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.35, ease: [0.16, 1, 0.3, 1] }}
              className="absolute left-0 top-0"
              style={{ color: h.color, filter: `drop-shadow(0 0 8px ${h.color})` }}
            >
              <Heart style={{ width: h.size, height: h.size }} className="fill-current" />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
