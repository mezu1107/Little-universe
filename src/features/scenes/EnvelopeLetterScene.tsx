import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, RotateCcw } from 'lucide-react';
import { soundEngine } from '../../lib/soundEngine.ts';
import type { LetterConfig } from '../../types/universe.ts';

interface EnvelopeLetterSceneProps {
  letterConfig: LetterConfig;
  reducedMotion: boolean;
  onUserInteract?: () => void;
}

type EnvelopePhase = 'sealed' | 'opening' | 'open';

export function EnvelopeLetterScene({
  letterConfig,
  reducedMotion,
  onUserInteract,
}: EnvelopeLetterSceneProps) {
  const [phase, setPhase] = useState<EnvelopePhase>('sealed');
  const [revealedChars, setRevealedChars] = useState(0);
  const bodyRef = useRef<HTMLDivElement | null>(null);

  const fullBody = letterConfig.body || '';

  useEffect(() => {
    if (phase !== 'open') {
      setRevealedChars(0);
      return;
    }
    if (reducedMotion || letterConfig.revealSpeedMs <= 0) {
      setRevealedChars(fullBody.length);
      return;
    }
    const timer = window.setInterval(() => {
      setRevealedChars((prev) => {
        if (prev >= fullBody.length) {
          window.clearInterval(timer);
          return prev;
        }
        return prev + Math.max(1, Math.round(52 / Math.max(14, letterConfig.revealSpeedMs)));
      });
    }, Math.max(18, letterConfig.revealSpeedMs));
    return () => window.clearInterval(timer);
  }, [phase, fullBody, letterConfig.revealSpeedMs, reducedMotion]);

  // Gently auto-follow the handwritten reveal line
  useEffect(() => {
    if (phase === 'open' && bodyRef.current && !reducedMotion) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [revealedChars, phase, reducedMotion]);

  const handleOpenEnvelope = () => {
    if (phase !== 'sealed') return;
    onUserInteract?.();
    soundEngine.playPaperOpen();
    if (navigator.vibrate) {
      try {
        navigator.vibrate([12, 30, 16]);
      } catch {
        // Ignore
      }
    }
    if (reducedMotion) {
      setPhase('open');
      return;
    }
    setPhase('opening');
    window.setTimeout(() => {
      setPhase('open');
    }, 1050);
  };

  const fontClass =
    letterConfig.fontFamily === 'serif'
      ? 'font-display-serif text-[17px] leading-[1.72]'
      : letterConfig.fontFamily === 'sans'
      ? 'font-sans text-[13.5px] leading-[1.76]'
      : 'font-letter-hand text-[22px] leading-[1.48]';

  const alignClass =
    letterConfig.alignment === 'center'
      ? 'text-center'
      : letterConfig.alignment === 'right'
      ? 'text-right'
      : 'text-left';

  const visibleBody = fullBody.slice(0, revealedChars);
  const doneRevealing = revealedChars >= fullBody.length;

  return (
    <div className="relative z-10 w-full h-full flex flex-col items-center justify-center px-5 py-16">
      <AnimatePresence mode="wait">
        {phase !== 'open' ? (
          <motion.div
            key="envelope-stage"
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 20 }}
            transition={{ duration: 0.55 }}
            className="flex flex-col items-center w-full max-w-[325px] md:max-w-[440px]"
          >
            <p className="font-display-serif text-3xl md:text-4xl text-[#ecd6a8] tracking-wide mb-2 text-center">
              {letterConfig.heading || 'A Letter for Ashu'}
            </p>
            <p className="text-xs md:text-sm text-[#c7b4e8]/80 mb-10 text-center">
              {phase === 'opening' ? 'Opening your letter…' : 'Tap the wax seal to break it open'}
            </p>

            {/* 3D Interactive Envelope */}
            <button
              type="button"
              onClick={handleOpenEnvelope}
              aria-label="Open the letter for Ashu"
              className="group relative w-full aspect-[3/2] envelope-stage focus-visible:outline-2 focus-visible:outline-[#d8b46e] rounded-md"
            >
              {/* Ambient warm glow when hovering or opening */}
              <motion.div
                aria-hidden="true"
                animate={
                  phase === 'opening'
                    ? { opacity: 0.95, scale: 1.15 }
                    : { opacity: [0.22, 0.4, 0.22], scale: 1 }
                }
                transition={{ duration: phase === 'opening' ? 0.8 : 3.6, repeat: phase === 'opening' ? 0 : Infinity }}
                className="absolute -inset-6 rounded-full bg-[radial-gradient(circle,rgba(236,214,168,0.3)_0%,transparent_70%)] blur-xl pointer-events-none"
              />

              {/* Floor shadow */}
              <div className="absolute -bottom-4 inset-x-6 h-5 bg-black/65 blur-xl rounded-full" />

              {/* Back panel + peeking stationery card */}
              <div className="relative w-full h-full rounded-md bg-gradient-to-br from-[#f0e6d2] via-[#e9dcc4] to-[#dfd0b4] shadow-2xl border border-[#b99b6a]/30 overflow-visible">
                {/* Sliding cream letter sheet emerging upward during 'opening' */}
                <motion.div
                  aria-hidden="true"
                  initial={{ y: 0, opacity: 0.9 }}
                  animate={phase === 'opening' ? { y: -74, opacity: 1 } : { y: 0, opacity: 0.9 }}
                  transition={{ duration: 0.72, delay: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-x-4 top-2 bottom-4 rounded-sm shadow-md border border-[#d8b46e]/30 px-4 pt-3 flex flex-col gap-1.5"
                  style={{ backgroundColor: letterConfig.paperColor || '#f7f0e3' }}
                >
                  <p className="font-letter-hand text-sm text-[#2b212e]/75 text-left truncate">
                    {letterConfig.salutation || 'Dear Ashu,'}
                  </p>
                  <div className="h-[1px] w-3/4 bg-[#2b212e]/12" />
                  <div className="h-[1px] w-5/6 bg-[#2b212e]/10" />
                  <div className="h-[1px] w-2/3 bg-[#2b212e]/10" />
                </motion.div>

                {/* Envelope Front Folds */}
                <div className="absolute inset-0 rounded-md overflow-hidden pointer-events-none">
                  <div
                    className="absolute inset-x-0 bottom-0 h-[62%]"
                    style={{
                      clipPath: 'polygon(0 100%, 50% 18%, 100% 100%)',
                      background: 'linear-gradient(180deg, #ede0c7 0%, #dccaa9 100%)',
                    }}
                  />
                  <div
                    className="absolute inset-y-0 left-0 w-[56%]"
                    style={{
                      clipPath: 'polygon(0 0, 92% 52%, 0 100%)',
                      background: 'linear-gradient(135deg, #efe4ce 0%, #dfd0b3 100%)',
                    }}
                  />
                  <div
                    className="absolute inset-y-0 right-0 w-[56%]"
                    style={{
                      clipPath: 'polygon(100% 0, 8% 52%, 100% 100%)',
                      background: 'linear-gradient(225deg, #efe4ce 0%, #d8c6a6 100%)',
                    }}
                  />
                </div>

                {/* Top 3D Flap */}
                <motion.div
                  className="envelope-flap absolute inset-x-0 top-0 h-[60%] origin-top z-10 pointer-events-none"
                  animate={phase === 'opening' ? { rotateX: -175 } : { rotateX: 0 }}
                  whileHover={reducedMotion || phase === 'opening' ? undefined : { rotateX: -18 }}
                  transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                  style={{
                    clipPath: 'polygon(0 0, 100% 0, 50% 94%)',
                    background: 'linear-gradient(180deg, #f5ecdc 0%, #e1d0b2 100%)',
                    filter: 'drop-shadow(0 4px 10px rgba(43, 33, 46, 0.24))',
                  }}
                />

                {/* Wax Seal lifting & dissolving as it breaks */}
                <motion.div
                  animate={
                    phase === 'opening'
                      ? { scale: 1.45, opacity: 0, rotate: -18 }
                      : { scale: 1, opacity: 1, rotate: 0 }
                  }
                  transition={{ duration: 0.42, ease: 'easeOut' }}
                  className="absolute left-1/2 top-[53%] -translate-x-1/2 -translate-y-1/2 z-20 w-15 h-15 rounded-full bg-gradient-to-br from-[#d9a954] via-[#a76f34] to-[#6e3f24] shadow-[0_8px_22px_rgba(32,16,8,0.52)] border-2 border-[#f2d99b]/55 flex items-center justify-center group-hover:scale-105 transition-transform"
                >
                  <span className="font-display-serif text-2xl font-semibold text-[#fff3d6] tracking-wider">
                    {letterConfig.sealInitials || 'A'}
                  </span>
                </motion.div>
              </div>
            </button>
          </motion.div>
        ) : (
          <motion.div
            key="letter-open"
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 46, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 20 }}
            transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-[360px] md:max-w-[640px] max-h-[72vh] md:max-h-[74vh] flex flex-col rounded-xl shadow-[0_28px_72px_rgba(0,0,0,0.7)] border border-[#d8b46e]/40 overflow-hidden"
            style={{
              backgroundColor: letterConfig.paperColor || '#f7f0e3',
              color: letterConfig.textColor || '#2b212e',
            }}
          >
            <div className="px-6 md:px-10 pt-5 pb-3 border-b border-[#2b212e]/10 flex items-center justify-between">
              <span className="font-display-serif text-lg md:text-xl font-medium tracking-wide">
                {letterConfig.heading || 'A Letter for Ashu'}
              </span>
              <button
                type="button"
                onClick={() => setPhase('sealed')}
                className="text-xs flex items-center gap-1 opacity-65 hover:opacity-100 transition-opacity px-2 py-1"
                title="Close letter back into envelope"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Seal
              </button>
            </div>

            <div ref={bodyRef} className={`px-6 md:px-10 py-5 md:py-7 overflow-y-auto flex-1 ${alignClass}`}>
              <p className={`${fontClass} font-semibold mb-3`}>
                {letterConfig.salutation || 'Dear Ashu,'}
              </p>
              <div className={`${fontClass} whitespace-pre-wrap`}>{visibleBody}</div>
              {doneRevealing && letterConfig.signature && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.65 }}
                  className="mt-6 pt-4 border-t border-[#2b212e]/12 flex items-end justify-between gap-3"
                >
                  <p className={`${fontClass} whitespace-pre-wrap font-semibold`}>
                    {letterConfig.signature}
                  </p>
                  <motion.div
                    animate={reducedMotion ? undefined : { scale: [1, 1.2, 1] }}
                    transition={{ duration: 1.9, repeat: Infinity, ease: 'easeInOut' }}
                  >
                    <Heart className="w-4 h-4 text-[#b85a70] shrink-0 fill-[#b85a70]/35" />
                  </motion.div>
                </motion.div>
              )}
            </div>

            {!doneRevealing && (
              <div className="px-6 py-2.5 border-t border-[#2b212e]/10 flex justify-end">
                <button
                  type="button"
                  onClick={() => setRevealedChars(fullBody.length)}
                  className="text-xs font-medium opacity-70 hover:opacity-100 transition-opacity"
                >
                  Reveal full letter
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
