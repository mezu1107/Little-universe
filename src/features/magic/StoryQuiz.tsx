import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, RotateCcw, Sparkles } from 'lucide-react';
import { soundEngine } from '../../lib/soundEngine.ts';
import { loadQuizQuestions } from '../../services/universeService.ts';
import type { QuizQuestionDoc } from '../../types/universe.ts';

export function StoryQuiz() {
  const [questions, setQuestions] = useState<QuizQuestionDoc[]>([]);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    void loadQuizQuestions().then(setQuestions);
  }, []);

  if (questions.length === 0) {
    return <p className="text-xs text-[#c7b4e8]/70 text-center py-8">Loading our story quiz…</p>;
  }

  const current = questions[idx];

  const handleChoose = (optIdx: number) => {
    if (selected !== null) return;
    setSelected(optIdx);
    soundEngine.unlock();
    if (optIdx === current.correctIndex) {
      setScore((s) => s + 1);
      soundEngine.playSparkle();
    }
  };

  const handleNext = () => {
    if (idx < questions.length - 1) {
      setIdx((i) => i + 1);
      setSelected(null);
    } else {
      setFinished(true);
      soundEngine.playFireworkBurst();
    }
  };

  const handleRestart = () => {
    setIdx(0);
    setSelected(null);
    setScore(0);
    setFinished(false);
  };

  if (finished) {
    return (
      <div className="rounded-2xl border border-[#d8b46e]/35 bg-[#150c24] p-6 text-center flex flex-col items-center gap-3">
        <Sparkles className="w-8 h-8 text-[#ecd6a8]" />
        <h3 className="font-display-serif text-3xl text-[#fff9ee]">
          {score} / {questions.length}
        </h3>
        <p className="text-xs text-[#c7b4e8]/85 max-w-[250px] leading-relaxed">
          {score === questions.length
            ? 'Perfect score! Every single date lives in your heart just like mine.'
            : 'Every chapter counts — and the best ones are still ahead in 2027.'}
        </p>
        <button
          type="button"
          onClick={handleRestart}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#d8b46e] text-[#08050d] text-xs font-semibold hover:bg-[#ecd6a8]"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Play again
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between text-[11px] text-[#c7b4e8]/70">
        <span>
          Question {idx + 1} / {questions.length}
        </span>
        <span className="text-[#ecd6a8] tabular-nums-clean">Score: {score}</span>
      </div>

      <h3 className="font-display-serif text-xl text-[#fff9ee] leading-snug">
        {current.question}
      </h3>

      <div className="flex flex-col gap-2">
        {current.options.map((opt, optIdx) => {
          const isPicked = selected === optIdx;
          const isCorrect = optIdx === current.correctIndex;
          let cls = 'border-[#c7b4e8]/20 bg-[#120a1f] text-[#f7f3f9] hover:border-[#d8b46e]/50';
          if (selected !== null) {
            if (isCorrect) cls = 'border-emerald-400/60 bg-emerald-500/15 text-emerald-100';
            else if (isPicked) cls = 'border-[#e598aa]/60 bg-[#e598aa]/15 text-[#ffe3ea]';
            else cls = 'border-[#c7b4e8]/10 bg-[#0d0716] text-[#c7b4e8]/50';
          }
          return (
            <motion.button
              key={`${current.id}-${optIdx}`}
              type="button"
              whileTap={selected === null ? { scale: 0.98 } : undefined}
              onClick={() => handleChoose(optIdx)}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs transition-colors flex items-center justify-between gap-2 ${cls}`}
            >
              <span>{opt}</span>
              {selected !== null && isCorrect && (
                <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              )}
            </motion.button>
          );
        })}
      </div>

      {selected !== null && (
        <div className="rounded-xl border border-[#d8b46e]/25 bg-[#d8b46e]/10 p-3 flex items-center justify-between gap-3">
          <p className="text-[11px] text-[#ecd6a8]">{current.rewardNote}</p>
          <button
            type="button"
            onClick={handleNext}
            className="shrink-0 px-3 py-1.5 rounded-lg bg-[#d8b46e] text-[#08050d] text-xs font-semibold hover:bg-[#ecd6a8]"
          >
            {idx < questions.length - 1 ? 'Next' : 'Finish'}
          </button>
        </div>
      )}
    </div>
  );
}
