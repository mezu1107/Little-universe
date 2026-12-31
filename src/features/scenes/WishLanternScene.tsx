import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Flame, Heart, Send, Sparkles, X } from 'lucide-react';
import { soundEngine } from '../../lib/soundEngine.ts';
import { AmbientMotes } from './AmbientMotes.tsx';
import type { SceneDoc } from '../../types/universe.ts';

interface WishLantern {
  id: number;
  text: string;
  xPercent: number;
}

const STORAGE_KEY = 'our_little_universe_2027_wishes';
const PROMISES_STORAGE_KEY = 'our_little_universe_2027_promises_sealed';

const SUGGESTIONS = [
  'Our Nikah in 2027, InshaAllah',
  'More late-night moments together',
  'Another Murree trip with you',
  'Always choosing each other',
];

const PROMISES_2027 = [
  {
    id: 'p_nikah',
    title: 'Walking toward our Nikah in 2027',
    detail: 'With patience, respect, honesty, and prayers — turning our dream of starting life together into reality.',
  },
  {
    id: 'p_listen',
    title: 'Always listening after hard days',
    detail: 'We saw difficult phases early on and grew stronger. I promise never to walk away when things feel heavy.',
  },
  {
    id: 'p_distance',
    title: 'Turning distance into closeness',
    detail: 'Whether Islamabad or Bahawalnagar, I will keep showing up in every call, journey, and quiet evening.',
  },
  {
    id: 'p_memories',
    title: 'More Murree mornings & late-night drives',
    detail: 'Saving room for laughter, unplanned outings, and the simple peace of just being beside you.',
  },
  {
    id: 'p_protect',
    title: 'Keeping your peace and trust safe',
    detail: 'Being the person you feel calm, valued, and completely yourself with — every single year ahead.',
  },
];

interface WishLanternSceneProps {
  scene: SceneDoc;
  reducedMotion: boolean;
}

export function WishLanternScene({ scene, reducedMotion }: WishLanternSceneProps) {
  const isStill = reducedMotion || scene.animationPreset === 'still';
  const stagger = Math.max(0.28, Math.min(1.4, scene.textEntranceSec || 0.6));

  const [tab, setTab] = useState<'promises' | 'wishes'>('promises');
  const [wishText, setWishText] = useState('');
  const [composerOpen, setComposerOpen] = useState(false);
  const [floatingLanterns, setFloatingLanterns] = useState<WishLantern[]>([]);
  const [savedWishes, setSavedWishes] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.slice(0, 8) : [];
    } catch {
      return [];
    }
  });
  const [sealedPromises, setSealedPromises] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(PROMISES_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedWishes.slice(0, 8)));
    } catch {
      // Ignore storage quota issues
    }
  }, [savedWishes]);

  useEffect(() => {
    try {
      localStorage.setItem(PROMISES_STORAGE_KEY, JSON.stringify(sealedPromises));
    } catch {
      // Ignore storage quota issues
    }
  }, [sealedPromises]);

  const togglePromise = (id: string) => {
    soundEngine.unlock();
    soundEngine.playSparkle();
    if (navigator.vibrate) {
      try {
        navigator.vibrate(14);
      } catch {
        // Ignore
      }
    }
    setSealedPromises((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const releaseLantern = (rawText?: string) => {
    const clean = (rawText ?? wishText).trim().slice(0, 80);
    if (!clean) return;
    const id = Date.now() + Math.floor(Math.random() * 1000);
    const xPercent = 18 + Math.random() * 64;
    setFloatingLanterns((prev) => [...prev.slice(-6), { id, text: clean, xPercent }]);
    setSavedWishes((prev) => [clean, ...prev.filter((w) => w !== clean)].slice(0, 8));
    setWishText('');
    setComposerOpen(false);
    soundEngine.unlock();
    soundEngine.playSparkle();
    if (navigator.vibrate) {
      try {
        navigator.vibrate([12, 24, 12]);
      } catch {
        // Ignore
      }
    }
    window.setTimeout(() => {
      setFloatingLanterns((prev) => prev.filter((l) => l.id !== id));
    }, 9500);
  };

  const lineAnim = (delay: number, yOffset = 14) =>
    isStill
      ? {}
      : {
          initial: { opacity: 0, y: yOffset, filter: 'blur(3px)' },
          animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
          transition: { duration: 0.75, delay, ease: [0.16, 1, 0.3, 1] as const },
        };

  return (
    <div className="relative z-10 w-full h-full flex flex-col px-6 pt-16 pb-24 overflow-y-auto scroll-smooth">
      <AmbientMotes reducedMotion={isStill} tone="dawn" count={14} />

      {/* Breathing golden sunrise aura */}
      {!isStill && (
        <motion.div
          aria-hidden="true"
          animate={{ opacity: [0.22, 0.44, 0.22], scale: [1, 1.09, 1] }}
          transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 w-[330px] h-[330px] md:w-[560px] md:h-[560px] rounded-full bg-[radial-gradient(circle,rgba(255,222,166,0.38)_0%,rgba(229,152,170,0.14)_48%,transparent_72%)]"
        />
      )}

      {/* Released Floating Sky Lanterns */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-20">
        <AnimatePresence>
          {floatingLanterns.map((l) => (
            <motion.div
              key={l.id}
              initial={{ opacity: 0, y: '86%', scale: 0.72, x: '-50%' }}
              animate={{ opacity: [0, 1, 1, 0], y: '-18%', scale: [0.78, 1, 0.65], x: '-50%' }}
              exit={{ opacity: 0 }}
              transition={{ duration: 9, ease: 'easeOut' }}
              style={{ left: `${l.xPercent}%` }}
              className="absolute top-0 flex flex-col items-center gap-1.5"
            >
              <div className="relative w-11 h-14 rounded-t-[18px] rounded-b-md bg-gradient-to-b from-[#fff0c2] via-[#f0b762] to-[#c96e35] shadow-[0_0_28px_8px_rgba(255,196,112,0.55)] border border-[#fff7e2]/50 flex items-end justify-center pb-1.5">
                <div className="w-2.5 h-3.5 rounded-full bg-[#fffdf0] shadow-[0_0_12px_4px_#ffe6a0]" />
              </div>
              <p className="text-[10px] text-[#fff6e0] bg-[#08050d]/55 backdrop-blur-sm px-2.5 py-0.5 rounded-full max-w-[140px] truncate">
                {l.text}
              </p>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Heading */}
      <div className="relative text-center shrink-0 mb-3">
        <motion.p
          {...lineAnim(0.1, -8)}
          className="text-[11px] tracking-[0.24em] uppercase text-[#fff3d6]/90 mb-1"
        >
          {scene.chapterLabel || 'Chapter 09'}
        </motion.p>
        <motion.h2
          {...lineAnim(0.28)}
          className="font-display-serif text-4xl md:text-5xl text-[#fff9ee] tracking-wide drop-shadow-[0_2px_20px_rgba(0,0,0,0.5)]"
        >
          {scene.title}
        </motion.h2>
        {scene.subtitle && (
          <motion.p {...lineAnim(0.38)} className="text-xs md:text-sm text-[#ecd6a8]/90 mt-0.5">
            {scene.subtitle}
          </motion.p>
        )}
      </div>

      {/* View Toggle: 2027 Promises | Wish Sky */}
      <motion.div
        {...lineAnim(0.45)}
        className="flex items-center justify-center gap-2 mb-3.5 shrink-0"
      >
        <button
          type="button"
          onClick={() => setTab('promises')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
            tab === 'promises'
              ? 'bg-[#d8b46e] text-[#08050d]'
              : 'bg-[#08050d]/55 text-[#fff3d6]/85 border border-[#ecd6a8]/25 hover:border-[#ecd6a8]/55'
          }`}
        >
          <Heart className="w-3 h-3" />
          2027 Promises ({sealedPromises.length}/{PROMISES_2027.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('wishes')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
            tab === 'wishes'
              ? 'bg-[#d8b46e] text-[#08050d]'
              : 'bg-[#08050d]/55 text-[#fff3d6]/85 border border-[#ecd6a8]/25 hover:border-[#ecd6a8]/55'
          }`}
        >
          <Flame className="w-3 h-3" />
          Wish Sky
        </button>
      </motion.div>

      <AnimatePresence mode="wait">
        {tab === 'promises' ? (
          <motion.div
            key="promises-tab"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35 }}
            className="relative z-10 w-full max-w-[336px] md:max-w-3xl mx-auto flex flex-col gap-2.5 md:gap-3"
          >
            {/* Opening dream banner */}
            <div className="rounded-xl bg-[#08050d]/52 backdrop-blur-sm border border-[#d8b46e]/30 px-4 md:px-6 py-3 md:py-4 text-center">
              <p className="inline-flex items-center gap-1 text-[10px] tracking-[0.2em] uppercase text-[#ecd6a8] mb-1">
                <Sparkles className="w-3 h-3" />
                My 2027 Dream
              </p>
              <p className="font-display-serif text-lg md:text-2xl text-[#fff9ee] leading-snug">
                To begin our life together — hoping for our Nikah in 2027, InshaAllah.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 md:gap-3">
            {PROMISES_2027.map((p, idx) => {
              const sealed = sealedPromises.includes(p.id);
              const isLastOdd = PROMISES_2027.length % 2 === 1 && idx === PROMISES_2027.length - 1;
              return (
                <motion.button
                  key={p.id}
                  type="button"
                  onClick={() => togglePromise(p.id)}
                  initial={isStill ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: idx * 0.08 }}
                  className={`w-full text-left rounded-xl px-3.5 py-2.5 md:px-4 md:py-3.5 backdrop-blur-sm border transition-all flex items-start gap-2.5 ${
                    isLastOdd ? 'md:col-span-2' : ''
                  } ${
                    sealed
                      ? 'bg-[#d8b46e]/18 border-[#ecd6a8]/65 shadow-[0_6px_22px_rgba(216,180,110,0.18)]'
                      : 'bg-[#08050d]/52 border-[#c7b4e8]/20 hover:border-[#d8b46e]/45'
                  }`}
                >
                  <span
                    className={`mt-0.5 w-5 h-5 rounded-full shrink-0 flex items-center justify-center border transition-colors ${
                      sealed
                        ? 'bg-[#d8b46e] border-[#fff7e2] text-[#08050d]'
                        : 'border-[#c7b4e8]/45 text-transparent'
                    }`}
                  >
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[12.5px] md:text-sm font-medium text-[#fff9ee] leading-snug">
                      {p.title}
                    </p>
                    <p className="text-[11px] md:text-xs text-[#f7f3f9]/72 leading-relaxed mt-0.5">
                      {p.detail}
                    </p>
                  </div>
                </motion.button>
              );
            })}
            </div>

            <p className="text-[11px] md:text-xs text-[#fff3d6]/65 text-center mt-1">
              {sealedPromises.length === PROMISES_2027.length
                ? 'Every promise sealed in gold. Here is to 2027.'
                : 'Tap each promise to seal it with your heart'}
            </p>
          </motion.div>
        ) : (
          <motion.div
            key="wishes-tab"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35 }}
            className="relative z-10 flex flex-col items-center gap-3.5 max-w-[308px] md:max-w-xl mx-auto w-full my-auto"
          >
            <div className="w-full flex flex-col gap-2.5 bg-[#08050d]/48 backdrop-blur-sm rounded-2xl px-5 md:px-8 py-4 md:py-6 border border-[#ecd6a8]/22 text-center">
              {scene.lines.map((line, i) => (
                <motion.p
                  key={`${scene.id}-l-${i}`}
                  {...lineAnim(0.1 + i * (stagger * 0.55))}
                  className="text-[14px] leading-relaxed text-[#fff9ee]"
                >
                  {line}
                </motion.p>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#d8b46e] text-[#08050d] text-xs font-semibold shadow-[0_10px_28px_rgba(216,180,110,0.34)] hover:bg-[#ecd6a8] transition-colors"
            >
              <Flame className="w-3.5 h-3.5" />
              Make a 2027 wish
            </button>

            {savedWishes.length > 0 && (
              <div className="w-full flex flex-col gap-1.5 mt-1">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#fff3d6]/75 text-center">
                  Lanterns Released ({savedWishes.length})
                </p>
                <div className="flex flex-wrap justify-center gap-1.5">
                  {savedWishes.slice(0, 4).map((w) => (
                    <span
                      key={w}
                      className="text-[10.5px] px-2.5 py-1 rounded-full bg-[#08050d]/55 border border-[#ecd6a8]/25 text-[#fff6e0]/90 max-w-[200px] truncate"
                    >
                      {w}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Wish Composer Sheet */}
      <AnimatePresence>
        {composerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setComposerOpen(false)}
            className="absolute inset-0 z-30 bg-[#08050d]/72 backdrop-blur-sm flex items-center justify-center p-5"
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[310px] md:max-w-md rounded-2xl bg-[#130b1f] border border-[#d8b46e]/35 p-5 md:p-6 shadow-2xl flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display-serif text-2xl text-[#ecd6a8]">Release a Wish</h3>
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  aria-label="Close wish drawer"
                  className="p-1 text-[#c7b4e8]/70 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-[#c7b4e8]/75">
                Write a quiet hope or duaa for 2027 and watch your golden lantern rise.
              </p>
              <input
                type="text"
                maxLength={80}
                placeholder="Write your wish…"
                value={wishText}
                onChange={(e) => setWishText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && releaseLantern()}
                className="px-3.5 py-2.5 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/25 text-sm text-[#fff9ee]"
              />
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => releaseLantern(s)}
                    className="text-[11px] px-2.5 py-1 rounded-md border border-[#d8b46e]/25 text-[#ecd6a8]/90 hover:bg-[#d8b46e]/12 transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={!wishText.trim()}
                onClick={() => releaseLantern()}
                className="inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#d8b46e] text-[#08050d] text-xs font-semibold hover:bg-[#ecd6a8] disabled:opacity-40 transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                Release lantern
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
