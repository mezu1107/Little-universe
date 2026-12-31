import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Flower2, RotateCcw, Send } from 'lucide-react';
import { soundEngine } from '../../lib/soundEngine.ts';
import { saveBouquetNote } from '../../services/universeService.ts';

const BLOOM_OPTIONS = [
  { id: 'rose', label: 'Crimson Rose', color: '#e04f73' },
  { id: 'blush', label: 'Blush Peony', color: '#f2a4b8' },
  { id: 'gold', label: 'Champagne Rose', color: '#e6c57a' },
  { id: 'lavender', label: 'Lavender Sprig', color: '#b79ee6' },
  { id: 'ivory', label: 'Ivory Jasmine', color: '#f6f0e4' },
];

export function BouquetBuilder() {
  const [stems, setStems] = useState<string[]>(['rose', 'blush', 'gold']);
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState(false);

  const addBloom = (id: string) => {
    if (stems.length >= 11) return;
    soundEngine.unlock();
    soundEngine.playSparkle();
    setStems((prev) => [...prev, id]);
    setSaved(false);
  };

  const handleSave = async () => {
    if (stems.length === 0) return;
    await saveBouquetNote(stems, note || 'A bouquet made with love for Ashu.');
    soundEngine.unlock();
    soundEngine.playChime();
    setSaved(true);
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Glowing bouquet canvas */}
      <div className="relative h-44 rounded-2xl border border-[#d8b46e]/28 bg-[radial-gradient(circle_at_bottom,#2a1637_0%,#11081c_70%)] flex items-end justify-center overflow-hidden p-4">
        <div className="relative w-48 h-36 flex items-end justify-center">
          {/* Stems wrap */}
          <div className="absolute bottom-0 w-16 h-16 bg-gradient-to-b from-[#d8b46e]/35 to-[#d8b46e]/12 border border-[#ecd6a8]/35 rounded-b-3xl clip-wrap" />
          {stems.map((id, idx) => {
            const bloom = BLOOM_OPTIONS.find((b) => b.id === id) || BLOOM_OPTIONS[0];
            const spread = stems.length === 1 ? 0 : (idx / (stems.length - 1) - 0.5) * 116;
            const lift = 36 + (idx % 3) * 18;
            return (
              <motion.div
                key={`${id}-${idx}`}
                initial={{ scale: 0, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="absolute flex flex-col items-center"
                style={{ transform: `translateX(${spread}px) translateY(-${lift}px)` }}
              >
                <div
                  className="w-8 h-8 rounded-full shadow-lg border border-white/25 flex items-center justify-center"
                  style={{ backgroundColor: bloom.color }}
                >
                  <Flower2 className="w-4 h-4 text-[#1b0e18]/75" />
                </div>
                <div className="w-[2px] h-10 bg-emerald-400/50" />
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Bloom selector buttons */}
      <div className="flex flex-wrap gap-1.5 justify-center">
        {BLOOM_OPTIONS.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => addBloom(b.id)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-[#c7b4e8]/22 bg-[#140b22] text-[11px] text-[#f7f3f9] hover:border-[#d8b46e]/60"
          >
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: b.color }} />
            {b.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setStems([]);
            setSaved(false);
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-[#c7b4e8]/18 text-[11px] text-[#c7b4e8]/75 hover:text-white"
        >
          <RotateCcw className="w-3 h-3" />
          Clear
        </button>
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={note}
          onChange={(e) => {
            setNote(e.target.value);
            setSaved(false);
          }}
          placeholder="Attach a short bouquet card note…"
          maxLength={180}
          className="flex-1 px-3 py-2 rounded-xl bg-[#0a0612] border border-[#c7b4e8]/20 text-xs text-[#fff9ee] placeholder:text-[#c7b4e8]/45"
        />
        <button
          type="button"
          disabled={stems.length === 0}
          onClick={() => void handleSave()}
          className="px-3.5 py-2 rounded-xl bg-[#d8b46e] text-[#08050d] text-xs font-semibold hover:bg-[#ecd6a8] disabled:opacity-50 inline-flex items-center gap-1"
        >
          {saved ? <Check className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
          {saved ? 'Saved' : 'Gift'}
        </button>
      </div>
    </div>
  );
}
