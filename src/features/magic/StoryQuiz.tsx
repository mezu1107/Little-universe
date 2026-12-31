import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, RotateCcw, Sparkles, XCircle } from 'lucide-react';
import { soundEngine } from '../../lib/soundEngine.ts';
import { loadQuizQuestions } from '../../services/universeService.ts';
import type { QuizQuestionDoc } from '../../types/universe.ts';

const RIGHT_CHEERS = [
  'Sahi jawab! Dil khush kar diya 😘',
  'Shabash Ashu! Bilkul perfect yaad hai 💖',
  'Waah! Tumhein sab kuch yaad rehta hai ✨',
];

const WRONG_TEASES = [
  'Areyyy! Thora miss ho gaya — koi baat nahi 😊',
  'Oops! Chalo agli dafa pakka sahi hoga 💌',
  'Hmm… phir se sochna parega Ashu! 🤭',
];

export function StoryQuiz() {
  const [questions, setQuestions] = useState<QuizQuestionDoc[]>([]);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    void loadQuizQuestions().then(setQuestions);
  }, []);

  if (questions.length === 0) {
    return <p className="text-xs text-[#c7b4e8]/70 text-center py-8">Loading our story quiz…</p>;
  }

  const current = questions[idx];
  const isFullScore = score === questions.length;
  const progressPct = Math.round(((idx + (selected !== null ? 1 : 0)) / questions.length) * 100);

  const handleChoose = (optIdx: number) => {
    if (selected !== null) return;
    setSelected(optIdx);
    soundEngine.unlock();
    if (optIdx === current.correctIndex) {
      setScore((s) => s + 1);
      setStreak((st) => st + 1);
      soundEngine.playSparkle();
    } else {
      setStreak(0);
      soundEngine.playSoftTap();
    }
  };

  const handleNext = () => {
    if (idx < questions.length - 1) {
      setIdx((i) => i + 1);
      setSelected(null);
    } else {
      setFinished(true);
      soundEngine.unlock();
      if (score === questions.length) {
        soundEngine.playFireworkBurst();
        soundEngine.playChime();
      } else {
        soundEngine.playSparkle();
      }
    }
  };

  const handleRestart = () => {
    setIdx(0);
    setSelected(null);
    setScore(0);
    setStreak(0);
    setFinished(false);
  };

  if (finished) {
    return (
      <div className="relative rounded-2xl border border-[#d8b46e]/40 bg-[radial-gradient(circle_at_top,#2f163b_0%,#150c24_62%,#0b0612_100%)] p-7 sm:p-9 text-center flex flex-col items-center gap-4 overflow-hidden shadow-2xl">
        {/* Flying Kisses & Confetti Shower on Full Score */}
        {isFullScore && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {Array.from({ length: 20 }).map((_, i) => {
              const glyphs = ['😘', '💋', '❤️', '✨', '💖'];
              const leftPct = 4 + ((i * 23) % 92);
              return (
                <motion.span
                  key={i}
                  initial={{ y: 260, opacity: 0, scale: 0.6 }}
                  animate={{
                    y: -60,
                    opacity: [0, 1, 1, 0],
                    scale: [0.6, 1.25, 1],
                    rotate: (i % 2 === 0 ? 1 : -1) * 28,
                  }}
                  transition={{
                    duration: 2.6 + (i % 4) * 0.4,
                    delay: i * 0.09,
                    repeat: Infinity,
                    repeatDelay: 0.8,
                  }}
                  className="absolute text-xl"
                  style={{ left: `${leftPct}%`, bottom: 0 }}
                >
                  {glyphs[i % glyphs.length]}
                </motion.span>
              );
            })}
          </div>
        )}

        <div className="relative z-10 flex flex-col items-center gap-3">
          {isFullScore ? (
            <>
              <motion.div
                initial={{ scale: 0.3, rotate: -18 }}
                animate={{ scale: [0.3, 1.22, 1], rotate: [0, -8, 8, 0] }}
                transition={{ duration: 0.7 }}
                className="text-7xl sm:text-8xl leading-none drop-shadow-[0_12px_28px_rgba(229,152,170,0.55)]"
                role="img"
                aria-label="Blowing a kiss"
              >
                😘
              </motion.div>

              <motion.h3
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
                className="font-display-serif italic text-3xl sm:text-4xl text-[#f5b4c4] tracking-wide"
              >
                Muaaaaaaaahhhhhhhhh!
              </motion.h3>

              <p className="text-xs text-[#ecd6a8] tabular-nums-clean">
                Perfect Score: {score} / {questions.length}
              </p>

              <p className="text-sm text-[#fff5dc]/90 max-w-sm leading-relaxed mt-1">
                Full score, Ashu! Tumhein humari har date, har trip, aur har pyara pal bilkul yaad hai — ye sab se bara kiss sirf tumhare liye!
              </p>
            </>
          ) : (
            <>
              <Sparkles className="w-9 h-9 text-[#ecd6a8]" />
              <h3 className="font-display-serif text-4xl text-[#fff9ee] tabular-nums-clean">
                {score} / {questions.length}
              </h3>
              <p className="text-sm text-[#c7b4e8]/90 max-w-xs leading-relaxed">
                {score >= Math.ceil(questions.length * 0.7)
                  ? 'Sooo close! Ek aur try karo aur full score la kar surprise kiss unlock karo 😘'
                  : 'Koi baat nahi — har chapter yaadgaar hai! Phir se try karo full score ke liye.'}
              </p>
            </>
          )}

          <button
            type="button"
            onClick={handleRestart}
            className="mt-2 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#d8b46e] text-[#08050d] text-xs font-semibold hover:bg-[#ecd6a8] transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {isFullScore ? 'Play Again' : 'Try Again for Full Score'}
          </button>
        </div>
      </div>
    );
  }

  const pickedCorrect = selected !== null && selected === current.correctIndex;

  return (
    <div className="flex flex-col gap-4">
      {/* Top Meta & Animated Progress */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-[11px] text-[#c7b4e8]/75 tabular-nums-clean">
          <span>
            Question {idx + 1} / {questions.length}
          </span>
          <div className="flex items-center gap-3">
            {streak >= 2 && <span className="text-[#f2a4b8]">Streak ×{streak}</span>}
            <span className="text-[#ecd6a8]">Score: {score}</span>
          </div>
        </div>
        <div className="h-1.5 w-full rounded-full bg-[#c7b4e8]/15 overflow-hidden">
          <motion.div
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.32 }}
            className="h-full rounded-full bg-gradient-to-r from-[#d8b46e] to-[#e598aa]"
          />
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -12 }}
          transition={{ duration: 0.22 }}
          className="flex flex-col gap-3"
        >
          <h3 className="font-display-serif text-2xl text-[#fff9ee] leading-snug">
            {current.question}
          </h3>

          <div className="flex flex-col gap-2">
            {current.options.map((opt, optIdx) => {
              const isPicked = selected === optIdx;
              const isCorrect = optIdx === current.correctIndex;
              let cls = 'border-[#c7b4e8]/20 bg-[#120a1f] text-[#f7f3f9] hover:border-[#d8b46e]/55 hover:bg-[#1a0f2b]';
              if (selected !== null) {
                if (isCorrect) cls = 'border-emerald-400/65 bg-emerald-500/16 text-emerald-100';
                else if (isPicked) cls = 'border-[#e598aa]/65 bg-[#e598aa]/16 text-[#ffe3ea]';
                else cls = 'border-[#c7b4e8]/10 bg-[#0d0716] text-[#c7b4e8]/45';
              }
              return (
                <motion.button
                  key={`${current.id}-${optIdx}`}
                  type="button"
                  whileTap={selected === null ? { scale: 0.985 } : undefined}
                  onClick={() => handleChoose(optIdx)}
                  className={`w-full text-left px-4 py-3 rounded-xl border text-xs sm:text-[13px] transition-colors flex items-center justify-between gap-2 min-h-[44px] ${cls}`}
                >
                  <span>{opt}</span>
                  {selected !== null && isCorrect && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                  )}
                  {selected !== null && isPicked && !isCorrect && (
                    <XCircle className="w-4 h-4 text-[#f2a4b8] shrink-0" />
                  )}
                </motion.button>
              );
            })}
          </div>
        </motion.div>
      </AnimatePresence>

      {selected !== null && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 ${
            pickedCorrect
              ? 'border-[#d8b46e]/35 bg-[#d8b46e]/12'
              : 'border-[#e598aa]/30 bg-[#e598aa]/10'
          }`}
        >
          <div className="min-w-0">
            <p className={`text-xs font-medium ${pickedCorrect ? 'text-[#ecd6a8]' : 'text-[#f2b5c4]'}`}>
              {pickedCorrect
                ? RIGHT_CHEERS[idx % RIGHT_CHEERS.length]
                : WRONG_TEASES[idx % WRONG_TEASES.length]}
            </p>
            {current.rewardNote && (
              <p className="text-[11px] text-[#f7f3f9]/80 mt-0.5 leading-snug">
                {current.rewardNote}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={handleNext}
            className="shrink-0 px-4 py-2 rounded-lg bg-[#d8b46e] text-[#08050d] text-xs font-semibold hover:bg-[#ecd6a8] whitespace-nowrap"
          >
            {idx < questions.length - 1 ? 'Next' : 'See Result'}
          </button>
        </motion.div>
      )}
    </div>
  );
}
