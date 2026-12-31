import { useEffect, useRef } from 'react';

interface ParticleHeartCanvasProps {
  reducedMotion: boolean;
  mode: 'finale' | 'ambient';
  burstTrigger?: number;
}

interface Particle {
  x: number;
  y: number;
  tx: number;
  ty: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export function ParticleHeartCanvas({
  reducedMotion,
  mode,
  burstTrigger = 0,
}: ParticleHeartCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const manualBurstRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (burstTrigger > 0 && manualBurstRef.current) {
      manualBurstRef.current();
    }
  }, [burstTrigger]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const palette = ['#d8b46e', '#ecd6a8', '#e598aa', '#c7b4e8', '#fff8eb'];

    const createHeartTargets = (count: number): Particle[] => {
      const cx = width / 2;
      const cy = height * 0.34;
      const scale = Math.min(width, height) * 0.0185;
      const items: Particle[] = [];
      for (let i = 0; i < count; i++) {
        const t = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.06;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy =
          -(
            13 * Math.cos(t) -
            5 * Math.cos(2 * t) -
            2 * Math.cos(3 * t) -
            Math.cos(4 * t)
          );
        const jitter = 0.85 + Math.random() * 0.25;
        items.push({
          x: cx + (Math.random() - 0.5) * width * 0.9,
          y: cy + (Math.random() - 0.5) * height * 0.6,
          tx: cx + hx * scale * jitter,
          ty: cy + hy * scale * jitter,
          vx: 0,
          vy: 0,
          size: 1.1 + Math.random() * 2.1,
          alpha: 0.45 + Math.random() * 0.55,
          color: palette[i % palette.length],
        });
      }
      return items;
    };

    const stars = Array.from({ length: 76 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.5 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      speed: 0.004 + Math.random() * 0.01,
    }));

    const heartParticles = mode === 'finale' ? createHeartTargets(170) : [];
    const sparks: Spark[] = [];
    let tick = 0;

    const launchFirework = (customX?: number, customY?: number, count = 28) => {
      const fx = customX ?? width * (0.16 + Math.random() * 0.68);
      const fy = customY ?? height * (0.12 + Math.random() * 0.34);
      const color = palette[Math.floor(Math.random() * palette.length)];
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.1;
        const speed = 0.8 + Math.random() * 2.3;
        sparks.push({
          x: fx,
          y: fy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 58 + Math.random() * 38,
          color: i % 3 === 0 ? '#fff8eb' : color,
          size: 1.3 + Math.random() * 1.7,
        });
      }
    };

    manualBurstRef.current = () => {
      if (reducedMotion) return;
      launchFirework(width * 0.28, height * 0.2, 32);
      window.setTimeout(() => launchFirework(width * 0.72, height * 0.22, 32), 160);
      window.setTimeout(() => launchFirework(width * 0.5, height * 0.16, 38), 320);
    };

    const draw = () => {
      tick += 1;
      ctx.clearRect(0, 0, width, height);

      for (const s of stars) {
        const twinkle = reducedMotion ? 0.65 : 0.35 + 0.65 * Math.abs(Math.sin(tick * s.speed + s.phase));
        ctx.fillStyle = `rgba(236, 214, 168, ${twinkle * 0.55})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (mode === 'finale') {
        const pulse = reducedMotion ? 1 : 1 + Math.sin(tick * 0.048) * 0.04;
        const cx = width / 2;
        const cy = height * 0.34;

        const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, Math.min(width, height) * 0.34);
        glow.addColorStop(0, 'rgba(229, 152, 170, 0.25)');
        glow.addColorStop(0.45, 'rgba(139, 104, 199, 0.14)');
        glow.addColorStop(1, 'rgba(8, 5, 13, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.min(width, height) * 0.34, 0, Math.PI * 2);
        ctx.fill();

        for (const p of heartParticles) {
          const targetX = cx + (p.tx - cx) * pulse;
          const targetY = cy + (p.ty - cy) * pulse;
          if (reducedMotion) {
            p.x = targetX;
            p.y = targetY;
          } else {
            p.x += (targetX - p.x) * 0.045;
            p.y += (targetY - p.y) * 0.045;
          }
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        if (!reducedMotion && (tick === 20 || tick % 90 === 0)) {
          launchFirework();
        }

        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i];
          sp.x += sp.vx;
          sp.y += sp.vy;
          sp.vy += 0.02;
          sp.vx *= 0.985;
          sp.life += 1;
          const ratio = 1 - sp.life / sp.maxLife;
          if (ratio <= 0) {
            sparks.splice(i, 1);
            continue;
          }
          ctx.globalAlpha = ratio * 0.88;
          ctx.fillStyle = sp.color;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.size * ratio, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      manualBurstRef.current = null;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [reducedMotion, mode]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none"
    />
  );
}
