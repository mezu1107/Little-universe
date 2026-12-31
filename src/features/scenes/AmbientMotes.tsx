import { motion } from 'framer-motion';

interface AmbientMotesProps {
  reducedMotion: boolean;
  tone?: 'gold' | 'lavender' | 'rose' | 'dawn';
  count?: number;
}

const TONE_COLORS: Record<NonNullable<AmbientMotesProps['tone']>, string[]> = {
  gold: ['rgba(236, 214, 168, 0.55)', 'rgba(216, 180, 110, 0.38)', 'rgba(255, 247, 226, 0.48)'],
  lavender: ['rgba(199, 180, 232, 0.48)', 'rgba(236, 214, 168, 0.32)', 'rgba(229, 152, 170, 0.3)'],
  rose: ['rgba(229, 152, 170, 0.45)', 'rgba(236, 214, 168, 0.38)', 'rgba(255, 240, 244, 0.4)'],
  dawn: ['rgba(255, 240, 200, 0.55)', 'rgba(236, 214, 168, 0.42)', 'rgba(255, 214, 185, 0.35)'],
};

// Deterministic pseudo-random layout so motes never flicker on re-render
function seeded(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function AmbientMotes({
  reducedMotion,
  tone = 'gold',
  count = 14,
}: AmbientMotesProps) {
  const colors = TONE_COLORS[tone];
  const motes = Array.from({ length: count }, (_, i) => ({
    id: i,
    left: 6 + seeded(i + 1) * 88,
    top: 8 + seeded(i + 21) * 82,
    size: 2 + seeded(i + 41) * 3.5,
    duration: 6 + seeded(i + 61) * 7,
    delay: seeded(i + 81) * 3.5,
    driftX: (seeded(i + 101) - 0.5) * 24,
    driftY: -18 - seeded(i + 121) * 28,
    color: colors[i % colors.length],
  }));

  if (reducedMotion) {
    return (
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
        {motes.slice(0, 8).map((m) => (
          <div
            key={m.id}
            className="absolute rounded-full opacity-40"
            style={{
              left: `${m.left}%`,
              top: `${m.top}%`,
              width: m.size,
              height: m.size,
              backgroundColor: m.color,
              boxShadow: `0 0 ${m.size * 3}px ${m.color}`,
            }}
          />
        ))}
      </div>
    );
  }

  return (
    <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
      {motes.map((m) => (
        <motion.div
          key={m.id}
          initial={{ opacity: 0, x: 0, y: 0, scale: 0.7 }}
          animate={{
            opacity: [0, 0.75, 0.35, 0.8, 0],
            x: [0, m.driftX * 0.5, m.driftX],
            y: [0, m.driftY * 0.5, m.driftY],
            scale: [0.7, 1.15, 0.85],
          }}
          transition={{
            duration: m.duration,
            delay: m.delay,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="absolute rounded-full"
          style={{
            left: `${m.left}%`,
            top: `${m.top}%`,
            width: m.size,
            height: m.size,
            backgroundColor: m.color,
            boxShadow: `0 0 ${m.size * 3.5}px ${m.color}`,
          }}
        />
      ))}

      {/* Occasional delicate shooting star */}
      <motion.div
        initial={{ x: '-20%', y: '10%', opacity: 0 }}
        animate={{ x: '130%', y: '48%', opacity: [0, 0.9, 0] }}
        transition={{ duration: 1.5, repeat: Infinity, repeatDelay: 7.5, delay: 1.8, ease: 'easeOut' }}
        className="absolute left-0 top-0 w-24 h-[1.5px] -rotate-[22deg] rounded-full bg-gradient-to-r from-transparent via-[#fff7e2] to-[#ecd6a8]/0 shadow-[0_0_8px_rgba(255,247,226,0.75)]"
      />
    </div>
  );
}
