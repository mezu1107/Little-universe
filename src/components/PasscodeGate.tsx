import { useState } from 'react';
import { motion } from 'framer-motion';
import { Delete, Heart, Lock } from 'lucide-react';
import { ENV_CONFIG } from '../lib/envConfig.ts';
import { soundEngine } from '../lib/soundEngine.ts';

interface PasscodeGateProps {
  hint?: string;
  expectedCode?: string;
  onUnlock: () => void;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];

/**
 * Romantic keepsake date-gate ("310723" — 31 July 2023).
 * Note: This is a playful client-side gift reveal screen, NOT security authentication.
 */
export function PasscodeGate({
  hint = ENV_CONFIG.passcodeHint,
  expectedCode = ENV_CONFIG.passcodeValue,
  onUnlock,
}: PasscodeGateProps) {
  const [digits, setDigits] = useState('');
  const [shake, setShake] = useState(false);
  const [hintShown, setHintShown] = useState(false);

  const target = (expectedCode || '310723').replace(/\D/g, '').slice(0, 6) || '310723';

  const handleDigit = (d: string) => {
    if (d === 'del') {
      setDigits((prev) => prev.slice(0, -1));
      return;
    }
    if (digits.length >= target.length) return;
    const next = digits + d;
    setDigits(next);
    soundEngine.unlock();
    if (next.length === target.length) {
      if (next === target) {
        soundEngine.playChime();
        window.setTimeout(onUnlock, 240);
      } else {
        setShake(true);
        setHintShown(true);
        window.setTimeout(() => {
          setShake(false);
          setDigits('');
        }, 480);
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#08050d] text-[#f7f3f9] flex items-center justify-center p-6">
      <motion.div
        animate={shake ? { x: [-10, 10, -8, 8, 0] } : { x: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-[330px] rounded-3xl border border-[#d8b46e]/25 bg-[#120a1d]/95 p-7 text-center shadow-2xl"
      >
        <div className="w-12 h-12 rounded-full bg-[#d8b46e]/14 border border-[#d8b46e]/35 flex items-center justify-center mx-auto mb-4 text-[#ecd6a8]">
          <Lock className="w-5 h-5" />
        </div>
        <h1 className="font-display-serif text-3xl text-[#fff9ee] mb-1">Our Special Date</h1>
        <p className="text-xs text-[#c7b4e8]/75 mb-5">Enter our 6-digit date to unlock the film</p>

        <div className="flex items-center justify-center gap-2.5 mb-5">
          {Array.from({ length: target.length }).map((_, i) => (
            <span
              key={i}
              className={`w-3.5 h-3.5 rounded-full border transition-all ${
                i < digits.length
                  ? 'bg-[#d8b46e] border-[#ecd6a8] scale-110'
                  : 'border-[#c7b4e8]/35 bg-transparent'
              }`}
            />
          ))}
        </div>

        <div className="grid grid-cols-3 gap-2.5 mb-4">
          {KEYS.map((k, idx) =>
            k === '' ? (
              <div key={`empty-${idx}`} />
            ) : (
              <button
                key={k}
                type="button"
                onClick={() => handleDigit(k)}
                className="h-12 rounded-2xl border border-[#c7b4e8]/18 bg-[#1b1129] text-lg font-medium text-[#fff9ee] hover:border-[#d8b46e]/50 hover:bg-[#d8b46e]/12 active:scale-95 transition-all flex items-center justify-center"
              >
                {k === 'del' ? <Delete className="w-4 h-4 text-[#c7b4e8]" /> : k}
              </button>
            )
          )}
        </div>

        <button
          type="button"
          onClick={() => setHintShown((h) => !h)}
          className="text-[11px] text-[#d8b46e]/80 hover:text-[#ecd6a8] inline-flex items-center gap-1"
        >
          <Heart className="w-3 h-3" />
          {hintShown ? hint : 'Need a hint?'}
        </button>
      </motion.div>
    </div>
  );
}
