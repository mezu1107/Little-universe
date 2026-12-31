import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, EyeOff, HelpCircle, Lock, RotateCcw, Unlock } from 'lucide-react';
import { soundEngine } from '../../lib/soundEngine.ts';
import { loadTimeCapsules } from '../../services/universeService.ts';
import type { TimeCapsuleDoc } from '../../types/universe.ts';

interface TimeCapsuleCardProps {
  overrideUnlockDate?: string;
}

const CAPSULE_PASSWORD = '31072023';

const TEASE_MESSAGES = [
  'Areyyy galat! Socho Ashu, July 2023 ki wo pehli baat…',
  'Oops! Phir se try karo — DDMMYYYY format mein!',
  'Itna mushkil nahi hai, hint button daba lo 😉',
];

export function TimeCapsuleCard({ overrideUnlockDate }: TimeCapsuleCardProps) {
  const [capsules, setCapsules] = useState<TimeCapsuleDoc[]>([]);
  const [stage, setStage] = useState<'sealed' | 'prompt' | 'unlocked'>('sealed');
  const [input, setInput] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [hintLevel, setHintLevel] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [shakeKey, setShakeKey] = useState(0);
  const [burstKey, setBurstKey] = useState(0);

  useEffect(() => {
    void loadTimeCapsules().then(setCapsules);
  }, []);

  const primary = capsules[0] || {
    id: 'capsule_2027',
    title: 'A Secret Letter for 2027',
    message:
      'My dear Ashu, thank you for walking through every mile, every prayer, and every season with me — from 31 July 2023 through every trip between Islamabad, Bahawalnagar, Bahawalpur, and Murree. May 2027 bring our Nikah, endless calm, and a home built on love, patience, and late-night laughter.',
    unlockAt: overrideUnlockDate || '2027-01-01',
  };

  const handleTapCapsule = () => {
    soundEngine.unlock();
    soundEngine.playSoftTap();
    setStage('prompt');
    setErrorMsg('');
  };

  const handleUnlockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = input.replace(/\D/g, '');
    if (cleaned === CAPSULE_PASSWORD) {
      soundEngine.unlock();
      soundEngine.playChime();
      setErrorMsg('');
      setBurstKey((k) => k + 1);
      setStage('unlocked');
    } else {
      soundEngine.unlock();
      soundEngine.playSoftTap();
      setErrorMsg(TEASE_MESSAGES[attempts % TEASE_MESSAGES.length]);
      setAttempts((a) => a + 1);
      setShakeKey((k) => k + 1);
    }
  };

  const handleReset = () => {
    setStage('sealed');
    setInput('');
    setErrorMsg('');
    setHintLevel(0);
  };

  return (
    <div className="relative flex flex-col gap-3">
      <div className="relative rounded-2xl border border-[#d8b46e]/35 bg-[radial-gradient(circle_at_top,#2a163d_0%,#13091f_62%,#0a0511_100%)] p-6 sm:p-8 text-center flex flex-col items-center gap-4 overflow-hidden min-h-[340px] justify-center shadow-2xl">
        {/* Celebration floating sparkles on unlock */}
        <AnimatePresence>
          {stage === 'unlocked' && burstKey > 0 && (
            <div key={burstKey} className="pointer-events-none absolute inset-0 overflow-hidden z-10">
              {Array.from({ length: 16 }).map((_, i) => (
                <motion.span
                  key={i}
                  initial={{ x: 0, y: 0, opacity: 1, scale: 0.4 }}
                  animate={{
                    x: Math.cos((i / 16) * Math.PI * 2) * (110 + (i % 3) * 40),
                    y: Math.sin((i / 16) * Math.PI * 2) * (95 + (i % 2) * 35),
                    opacity: 0,
                    scale: 1.25,
                  }}
                  transition={{ duration: 1.2, ease: 'easeOut' }}
                  className="absolute left-1/2 top-1/2 text-base"
                >
                  {i % 2 === 0 ? '✨' : '💛'}
                </motion.span>
              ))}
            </div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          {stage === 'sealed' && (
            <motion.button
              key="sealed"
              type="button"
              onClick={handleTapCapsule}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              transition={{ duration: 0.28 }}
              className="group flex flex-col items-center gap-4 cursor-pointer focus-visible:outline-none"
            >
              <div className="relative w-24 h-24 rounded-full bg-gradient-to-br from-[#d8b46e]/28 to-[#8b68c7]/20 border border-[#ecd6a8]/55 flex items-center justify-center shadow-[0_0_45px_rgba(216,180,110,0.3)]">
                <Lock className="w-9 h-9 text-[#ecd6a8] transition-transform group-hover:-rotate-12" />
              </div>

              <div>
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#d8b46e]">
                  Sealed Time Capsule
                </p>
                <h3 className="font-display-serif text-3xl text-[#fff9ee] mt-1">
                  {primary.title}
                </h3>
                <p className="text-xs text-[#c7b4e8]/80 mt-2 max-w-[290px] leading-relaxed">
                  A hidden letter kept safe just for you, Ashu.
                </p>
              </div>

              <span className="mt-1 inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#d8b46e] text-[#08050d] text-xs font-semibold group-hover:bg-[#ecd6a8] transition-colors">
                Tap to Open
              </span>
            </motion.button>
          )}

          {stage === 'prompt' && (
            <motion.div
              key="prompt"
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.28 }}
              className="w-full max-w-sm flex flex-col items-center gap-4"
            >
              <motion.div
                key={shakeKey}
                animate={shakeKey > 0 ? { x: [0, -10, 10, -7, 7, 0] } : undefined}
                transition={{ duration: 0.36 }}
                className="w-16 h-16 rounded-full bg-[#e598aa]/18 border border-[#e598aa]/50 flex items-center justify-center text-[#f2b5c4]"
              >
                <Lock className="w-7 h-7" />
              </motion.div>

              <div>
                <p className="font-display-serif text-3xl text-[#fff9ee] leading-tight">
                  Ohh ho! Oops, it’s locked
                </p>
                <p className="text-xs text-[#c7b4e8]/85 mt-1.5 leading-relaxed">
                  Enter our special password to unlock this capsule.
                </p>
              </div>

              <form onSubmit={handleUnlockSubmit} className="w-full flex flex-col gap-3">
                <div className="relative">
                  <input
                    type={showPwd ? 'text' : 'password'}
                    inputMode="numeric"
                    value={input}
                    onChange={(e) => {
                      setInput(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
                    placeholder="DDMMYYYY"
                    maxLength={12}
                    autoFocus
                    className="w-full px-4 py-3 pr-11 rounded-xl bg-[#0a0612] border border-[#d8b46e]/35 text-center tracking-[0.22em] text-sm text-[#fff9ee] placeholder:text-[#c7b4e8]/40 placeholder:tracking-widest focus:border-[#ecd6a8]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    aria-label={showPwd ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#c7b4e8]/70 hover:text-[#ecd6a8]"
                  >
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {errorMsg && (
                  <p className="text-xs text-[#f2a4b8] leading-snug">{errorMsg}</p>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 px-5 rounded-xl bg-[#d8b46e] text-[#08050d] text-xs font-semibold hover:bg-[#ecd6a8] transition-colors inline-flex items-center justify-center gap-1.5"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  Unlock Capsule
                </button>
              </form>

              <div className="flex flex-col items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.unlock();
                    soundEngine.playSoftTap();
                    setHintLevel((h) => (h < 2 ? h + 1 : 2));
                  }}
                  className="inline-flex items-center gap-1.5 text-[11.5px] text-[#ecd6a8]/90 hover:text-[#ecd6a8]"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  {hintLevel === 0
                    ? 'Need a hint?'
                    : hintLevel === 1
                      ? 'One more hint?'
                      : 'Hints revealed'}
                </button>

                {hintLevel >= 1 && (
                  <div className="rounded-xl border border-[#d8b46e]/22 bg-[#d8b46e]/10 px-3.5 py-2.5 text-[11.5px] text-[#f7eed8] leading-relaxed max-w-xs">
                    Hint: Remember <strong>Ashu</strong> &amp; me’s very first date — the day we first talked in July 2023 (DDMMYYYY).
                    {hintLevel >= 2 && (
                      <p className="mt-1 text-[#ecd6a8] tabular-nums-clean">
                        Clue: 31 · 07 · 2023 (all 8 digits together)
                      </p>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {stage === 'unlocked' && (
            <motion.div
              key="unlocked"
              initial={{ opacity: 0, scale: 0.92, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
              className="w-full flex flex-col items-center gap-4 z-20"
            >
              <div className="w-12 h-12 rounded-full bg-[#d8b46e]/22 border border-[#ecd6a8]/60 flex items-center justify-center text-[#ecd6a8]">
                <Unlock className="w-5 h-5" />
              </div>

              <div>
                <p className="text-[10.5px] uppercase tracking-[0.22em] text-[#d8b46e]">
                  Unlocked with 31 July 2023
                </p>
                <h3 className="font-display-serif text-3xl text-[#fff9ee] mt-0.5">
                  {primary.title}
                </h3>
              </div>

              <div className="w-full rounded-2xl bg-[#f7f0e3] text-[#2b212e] p-5 sm:p-6 text-left shadow-inner border border-[#d8b46e]/35">
                <p className="font-display-serif italic text-sm text-[#8d5f24] mb-2">
                  Dearest Ashu,
                </p>
                <p className="font-display-serif text-[16px] leading-relaxed whitespace-pre-line">
                  {primary.message}
                </p>
                <p className="font-letter-hand text-xl text-[#7d1c35] mt-3 text-right">
                  Always yours
                </p>
              </div>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 text-[11.5px] text-[#c7b4e8]/75 hover:text-[#ecd6a8]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Seal capsule again
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
