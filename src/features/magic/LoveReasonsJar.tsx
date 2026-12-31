import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, Plus, Sparkles } from 'lucide-react';
import { soundEngine } from '../../lib/soundEngine.ts';
import { addLoveReason, loadLoveReasons } from '../../services/universeService.ts';
import type { LoveReasonDoc } from '../../types/universe.ts';

export function LoveReasonsJar() {
  const [reasons, setReasons] = useState<LoveReasonDoc[]>([]);
  const [picked, setPicked] = useState<LoveReasonDoc | null>(null);
  const [shaking, setShaking] = useState(false);
  const [newText, setNewText] = useState('');
  const [adding, setAdding] = useState(false);
  const [seenIds, setSeenIds] = useState<string[]>([]);

  useEffect(() => {
    void loadLoveReasons().then(setReasons);
  }, []);

  const drawNote = () => {
    if (reasons.length === 0) return;
    setShaking(true);
    soundEngine.unlock();
    soundEngine.playSparkle();
    window.setTimeout(() => setShaking(false), 450);

    const remaining = reasons.filter((r) => !seenIds.includes(r.id));
    const pool = remaining.length > 0 ? remaining : reasons;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    setPicked(chosen);
    setSeenIds((prev) => (remaining.length > 0 ? [...prev, chosen.id] : [chosen.id]));
  };

  const handleAdd = async () => {
    if (!newText.trim()) return;
    setAdding(true);
    try {
      const added = await addLoveReason(newText);
      setReasons((prev) => [...prev, added]);
      setNewText('');
      setPicked(added);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <motion.button
        type="button"
        onClick={drawNote}
        animate={shaking ? { rotate: [-6, 6, -5, 5, 0], scale: [1, 1.05, 1] } : { rotate: 0, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="relative w-36 h-44 rounded-b-[2.2rem] rounded-t-xl border-2 border-[#d8b46e]/55 bg-gradient-to-b from-[#d8b46e]/14 via-[#e598aa]/10 to-[#c7b4e8]/18 flex flex-col items-center justify-center gap-2 shadow-[0_0_40px_rgba(216,180,110,0.2)] hover:border-[#ecd6a8] transition-colors"
      >
        <div className="w-20 h-4 -mt-8 rounded-t-md bg-[#d8b46e]/40 border border-[#ecd6a8]/50" />
        <Sparkles className="w-7 h-7 text-[#ecd6a8]" />
        <span className="font-display-serif text-lg text-[#fff9ee]">Tap the Jar</span>
        <span className="text-[10px] text-[#c7b4e8]/75 tabular-nums-clean">
          {reasons.length} reasons inside
        </span>
        {/* Floating tiny hearts inside jar */}
        <Heart className="absolute bottom-5 left-5 w-3.5 h-3.5 text-[#e598aa]/70 fill-[#e598aa]/40" />
        <Heart className="absolute bottom-8 right-6 w-3 h-3 text-[#ecd6a8]/70 fill-[#ecd6a8]/40" />
        <Heart className="absolute top-12 right-5 w-2.5 h-2.5 text-[#c7b4e8]/70 fill-[#c7b4e8]/40" />
      </motion.button>

      <AnimatePresence mode="wait">
        {picked ? (
          <motion.div
            key={picked.id}
            initial={{ opacity: 0, y: 12, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            className="w-full rounded-2xl border border-[#e598aa]/35 bg-[#f7efe0] text-[#2b2029] p-4 text-center shadow-xl"
          >
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#8f5d6b] mb-1">
              One reason I love you
            </p>
            <p className="font-display-serif text-lg leading-snug">“{picked.text}”</p>
          </motion.div>
        ) : (
          <p className="text-xs text-[#c7b4e8]/70 text-center">
            Tap the glowing jar to pull out a note written for Ashu.
          </p>
        )}
      </AnimatePresence>

      <div className="w-full flex gap-2 pt-2 border-t border-[#c7b4e8]/12">
        <input
          type="text"
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          placeholder="Add a new reason to the jar…"
          maxLength={200}
          className="flex-1 px-3 py-2 rounded-xl bg-[#0a0612] border border-[#c7b4e8]/20 text-xs text-[#fff9ee] placeholder:text-[#c7b4e8]/45"
        />
        <button
          type="button"
          disabled={adding || !newText.trim()}
          onClick={() => void handleAdd()}
          className="px-3 py-2 rounded-xl bg-[#d8b46e] text-[#08050d] text-xs font-semibold hover:bg-[#ecd6a8] disabled:opacity-50 inline-flex items-center gap-1"
        >
          <Plus className="w-3.5 h-3.5" />
          Add
        </button>
      </div>
    </div>
  );
}
