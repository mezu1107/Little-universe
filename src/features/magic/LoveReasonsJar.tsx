import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, Plus, Sparkles } from 'lucide-react';
import { soundEngine } from '../../lib/soundEngine.ts';
import { addLoveReason, loadLoveReasons } from '../../services/universeService.ts';
import type { LoveReasonDoc } from '../../types/universe.ts';

const BATCH_SIZE = 10;

export function LoveReasonsJar() {
  const [reasons, setReasons] = useState<LoveReasonDoc[]>([]);
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);
  const [newText, setNewText] = useState('');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    void loadLoveReasons().then((loaded) => {
      setReasons(loaded);
      setVisibleCount(Math.min(BATCH_SIZE, loaded.length || BATCH_SIZE));
    });
  }, []);

  const total = reasons.length;
  const shown = reasons.slice(0, visibleCount);
  const remaining = Math.max(0, total - visibleCount);
  const progressPct = total > 0 ? Math.min(100, Math.round((shown.length / total) * 100)) : 0;

  const revealNextBatch = () => {
    soundEngine.unlock();
    soundEngine.playSparkle();
    setVisibleCount((prev) => Math.min(total, prev + BATCH_SIZE));
  };

  const handleAdd = async () => {
    const trimmed = newText.trim();
    if (!trimmed) return;
    setAdding(true);
    try {
      const added = await addLoveReason(trimmed);
      setReasons((prev) => {
        const next = [...prev, added];
        setVisibleCount((c) => Math.max(c, next.length));
        return next;
      });
      setNewText('');
      soundEngine.unlock();
      soundEngine.playChime();
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Header summary & progress bar */}
      <div className="rounded-2xl border border-[#d8b46e]/30 bg-gradient-to-br from-[#1b102d] to-[#11081d] p-5 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10.5px] uppercase tracking-[0.22em] text-[#d8b46e] inline-flex items-center gap-1.5">
              <Heart className="w-3.5 h-3.5 fill-[#e598aa]/60 text-[#e598aa]" />
              100 Reasons I Love You
            </p>
            <h3 className="font-display-serif text-2xl text-[#fff9ee] mt-0.5">
              Revealed 10 at a time
            </h3>
          </div>
          <span className="px-3 py-1 rounded-full border border-[#d8b46e]/35 bg-[#d8b46e]/12 text-xs text-[#ecd6a8] tabular-nums-clean">
            {shown.length} / {total}
          </span>
        </div>

        <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#d8b46e] via-[#e598aa] to-[#c7b4e8] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {remaining > 0 ? (
            <button
              type="button"
              onClick={revealNextBatch}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#d8b46e] text-[#08050d] text-xs font-semibold hover:bg-[#ecd6a8] transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Reveal Next {Math.min(BATCH_SIZE, remaining)}
            </button>
          ) : (
            <span className="text-xs text-[#ecd6a8]/90 inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              All {total} reasons revealed!
            </span>
          )}
          {remaining > BATCH_SIZE && (
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playChime();
                setVisibleCount(total);
              }}
              className="px-3.5 py-2 rounded-full border border-[#c7b4e8]/25 text-xs text-[#c7b4e8] hover:text-white hover:bg-white/5 transition-colors"
            >
              Show All ({total})
            </button>
          )}
          {visibleCount > BATCH_SIZE && (
            <button
              type="button"
              onClick={() => setVisibleCount(BATCH_SIZE)}
              className="px-3 py-2 rounded-full text-xs text-[#c7b4e8]/70 hover:text-[#ecd6a8]"
            >
              Collapse to 10
            </button>
          )}
        </div>
      </div>

      {/* Numbered cards revealed in batches of 10 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <AnimatePresence initial={false}>
          {shown.map((item, idx) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25, delay: (idx % BATCH_SIZE) * 0.03 }}
              className="rounded-2xl border border-[#c7b4e8]/18 bg-[#130b20]/90 p-4 flex items-start gap-3 hover:border-[#d8b46e]/40 transition-colors"
            >
              <span className="w-7 h-7 rounded-full bg-[#d8b46e]/16 border border-[#d8b46e]/35 text-[#ecd6a8] text-[11px] font-semibold flex items-center justify-center shrink-0 tabular-nums-clean">
                {idx + 1}
              </span>
              <p className="text-sm text-[#f7f3f9]/92 leading-relaxed">{item.text}</p>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Bottom Reveal Next 10 button for effortless scrolling */}
      {remaining > 0 && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={revealNextBatch}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#d8b46e] text-[#08050d] text-xs font-semibold hover:bg-[#ecd6a8] shadow-lg transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Reveal Next {Math.min(BATCH_SIZE, remaining)} Reasons ({remaining} left)
          </button>
        </div>
      )}

      {/* Add new custom reason */}
      <div className="flex flex-col sm:flex-row gap-2 pt-4 border-t border-[#c7b4e8]/14">
        <input
          type="text"
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          placeholder="Add another reason for Ashu…"
          maxLength={200}
          className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee] placeholder:text-[#c7b4e8]/45"
        />
        <button
          type="button"
          disabled={adding || !newText.trim()}
          onClick={() => void handleAdd()}
          className="px-4 py-2.5 rounded-xl bg-[#d8b46e] text-[#08050d] text-xs font-semibold hover:bg-[#ecd6a8] disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Reason
        </button>
      </div>
    </div>
  );
}
