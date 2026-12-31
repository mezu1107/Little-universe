import { useState } from 'react';
import { motion, useMotionValue, useTransform } from 'framer-motion';
import { RotateCcw } from 'lucide-react';
import { MediaFrame } from '../../components/MediaFrame.tsx';
import { soundEngine } from '../../lib/soundEngine.ts';
import type { MediaAssetDoc } from '../../types/universe.ts';

interface PolaroidSwipeStackProps {
  media: MediaAssetDoc[];
  onSelectMedia?: (asset: MediaAssetDoc) => void;
}

const PLACEHOLDER_CARDS: Array<{ id: string; title: string; date: string }> = [
  { id: 'ph_1', title: '31 July 2023 — Where it began', date: 'First conversation' },
  { id: 'ph_2', title: '4 Nov 2025 — First Meetup', date: 'Bahawalnagar' },
  { id: 'ph_3', title: '16–18 Nov 2025 — Days in BWP', date: 'Bahawalpur' },
  { id: 'ph_4', title: '12 Aug 2026 — Ashu in ISB', date: 'Islamabad' },
];

export function PolaroidSwipeStack({ media, onSelectMedia }: PolaroidSwipeStackProps) {
  const [index, setIndex] = useState(0);
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-160, 160], [-14, 14]);
  const opacity = useTransform(x, [-220, 0, 220], [0.5, 1, 0.5]);

  const items = media.length > 0 ? media : [];
  const total = items.length > 0 ? items.length : PLACEHOLDER_CARDS.length;
  const activeIdx = index % total;

  const advance = () => {
    soundEngine.unlock();
    soundEngine.playSparkle();
    setIndex((i) => (i + 1) % total);
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative w-full max-w-[270px] h-[310px] flex items-center justify-center">
        {/* Background stacked card hint */}
        <div
          aria-hidden="true"
          className="absolute w-[240px] h-[290px] rounded-sm bg-[#ede4d4]/85 rotate-3 shadow-xl translate-y-2"
        />
        <motion.div
          key={activeIdx}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          style={{ x, rotate, opacity }}
          onDragEnd={(_e, info) => {
            if (Math.abs(info.offset.x) > 75) {
              advance();
            }
          }}
          whileTap={{ cursor: 'grabbing' }}
          className="relative z-10 w-[250px] bg-[#f7f0e3] p-2.5 pb-5 rounded-sm shadow-2xl cursor-grab select-none touch-none"
        >
          {items.length > 0 ? (
            <>
              <MediaFrame
                asset={items[activeIdx]}
                aspectClass="aspect-[4/5]"
                onClick={() => onSelectMedia?.(items[activeIdx])}
              />
              <p className="font-letter-hand text-xl text-[#2b212e] text-center mt-2 truncate px-1">
                {items[activeIdx].caption || items[activeIdx].dateLabel || 'Our memory'}
              </p>
            </>
          ) : (
            <div className="aspect-[4/5] rounded-xs bg-gradient-to-br from-[#231438] to-[#0f081a] flex flex-col items-center justify-center p-5 text-center border border-[#d8b46e]/25">
              <p className="font-display-serif text-xl text-[#ecd6a8]">
                {PLACEHOLDER_CARDS[activeIdx].title}
              </p>
              <p className="text-xs text-[#c7b4e8]/75 mt-2">
                {PLACEHOLDER_CARDS[activeIdx].date}
              </p>
              <p className="text-[10px] text-[#c7b4e8]/55 mt-4">
                Upload photos in Admin Studio → Media to fill this swipe stack.
              </p>
            </div>
          )}
        </motion.div>
      </div>

      <div className="flex items-center gap-3 text-xs text-[#c7b4e8]/75">
        <span className="tabular-nums-clean">
          {activeIdx + 1} / {total}
        </span>
        <button
          type="button"
          onClick={advance}
          className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-[#d8b46e]/35 text-[#ecd6a8] hover:bg-[#d8b46e]/12"
        >
          <RotateCcw className="w-3 h-3" />
          Next card
        </button>
      </div>
      <p className="text-[10.5px] text-[#c7b4e8]/55">Swipe left or right through our Polaroids</p>
    </div>
  );
}
