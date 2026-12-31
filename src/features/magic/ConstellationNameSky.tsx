import { useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { soundEngine } from '../../lib/soundEngine.ts';

// Hand-plotted star paths for "ASHU" across a 360x160 night sky SVG
const LETTERS: Array<{ label: string; path: string; dots: Array<[number, number]> }> = [
  {
    label: 'A',
    path: 'M 32 108 L 54 44 L 76 108 M 40 86 L 68 86',
    dots: [
      [32, 108],
      [54, 44],
      [76, 108],
      [40, 86],
      [68, 86],
    ],
  },
  {
    label: 'S',
    path: 'M 140 50 Q 108 38 106 60 Q 106 76 126 78 Q 146 82 142 100 Q 134 114 104 104',
    dots: [
      [140, 50],
      [106, 60],
      [126, 78],
      [142, 100],
      [104, 104],
    ],
  },
  {
    label: 'H',
    path: 'M 178 44 L 178 108 M 216 44 L 216 108 M 178 76 L 216 76',
    dots: [
      [178, 44],
      [178, 108],
      [216, 44],
      [216, 108],
      [178, 76],
      [216, 76],
    ],
  },
  {
    label: 'U',
    path: 'M 252 44 L 252 88 Q 252 110 276 110 Q 300 110 300 88 L 300 44',
    dots: [
      [252, 44],
      [252, 88],
      [276, 110],
      [300, 88],
      [300, 44],
    ],
  },
];

const HEART_PATH =
  'M 180 148 C 166 138 160 128 168 122 C 173 118 178 122 180 126 C 182 122 187 118 192 122 C 200 128 194 138 180 148 Z';

const BG_STARS: Array<[number, number, number]> = [
  [18, 22, 1.2], [90, 18, 0.9], [160, 24, 1.4], [234, 16, 1.0], [326, 26, 1.3],
  [24, 134, 1.1], [82, 140, 0.8], [130, 132, 1.2], [232, 136, 1.0], [312, 142, 1.4],
  [342, 82, 1.1], [14, 72, 0.9], [198, 20, 1.1], [278, 30, 0.8], [64, 128, 1.0],
];

export function ConstellationNameSky() {
  const [drawKey, setDrawKey] = useState(0);

  return (
    <div className="flex flex-col gap-3">
      <div className="relative rounded-2xl border border-[#c7b4e8]/22 bg-[radial-gradient(ellipse_at_top,#21133b_0%,#0c0615_68%,#06030b_100%)] overflow-hidden p-3">
        <svg viewBox="0 0 360 162" className="w-full h-44">
          {BG_STARS.map(([cx, cy, r], i) => (
            <circle key={i} cx={cx} cy={cy} r={r} fill="#fff9ee" opacity={0.48} />
          ))}

          {LETTERS.map((letter, idx) => (
            <g key={`${letter.label}-${drawKey}`}>
              <motion.path
                d={letter.path}
                fill="none"
                stroke="#ecd6a8"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0, opacity: 0.2 }}
                animate={{ pathLength: 1, opacity: 0.9 }}
                transition={{ duration: 1.2, delay: idx * 0.45, ease: 'easeInOut' }}
              />
              {letter.dots.map(([x, y], dIdx) => (
                <motion.circle
                  key={dIdx}
                  cx={x}
                  cy={y}
                  r={2.8}
                  fill="#fff7dc"
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.4, delay: idx * 0.45 + dIdx * 0.08 }}
                />
              ))}
            </g>
          ))}

          <motion.path
            key={`heart-${drawKey}`}
            d={HEART_PATH}
            fill="rgba(229,152,170,0.32)"
            stroke="#e598aa"
            strokeWidth="1.5"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 1.1, delay: 1.9 }}
          />
        </svg>
      </div>

      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] text-[#c7b4e8]/75">
          Every star in this sky lines up to spell your name.
        </p>
        <button
          type="button"
          onClick={() => {
            soundEngine.unlock();
            soundEngine.playSparkle();
            setDrawKey((k) => k + 1);
          }}
          className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#d8b46e]/35 text-[#ecd6a8] text-[11px] hover:bg-[#d8b46e]/12"
        >
          <Sparkles className="w-3 h-3" />
          Redraw
        </button>
      </div>
    </div>
  );
}
