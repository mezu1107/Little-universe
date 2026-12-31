import { useEffect, useState } from 'react';
import { CheckSquare, Plus, Square } from 'lucide-react';
import { soundEngine } from '../../lib/soundEngine.ts';
import { loadBucketList, makeId, saveBucketItem } from '../../services/universeService.ts';
import type { BucketItemDoc } from '../../types/universe.ts';

export function BucketList2027() {
  const [items, setItems] = useState<BucketItemDoc[]>([]);
  const [newTitle, setNewTitle] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void loadBucketList().then(setItems);
  }, []);

  const toggleItem = async (item: BucketItemDoc) => {
    const next = { ...item, completed: !item.completed };
    setItems((prev) => prev.map((i) => (i.id === item.id ? next : i)));
    soundEngine.unlock();
    soundEngine.playSparkle();
    await saveBucketItem(next);
  };

  const handleAdd = async () => {
    const title = newTitle.trim();
    if (!title) return;
    setSaving(true);
    try {
      const created: BucketItemDoc = {
        id: makeId('bl'),
        title: title.slice(0, 120),
        category: '2027 Dream',
        completed: false,
        orderIndex: items.length,
      };
      setItems((prev) => [...prev, created]);
      setNewTitle('');
      await saveBucketItem(created);
    } finally {
      setSaving(false);
    }
  };

  const doneCount = items.filter((i) => i.completed).length;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between text-xs text-[#c7b4e8]/75">
        <span>Shared 2027 Dreams</span>
        <span className="text-[#ecd6a8] tabular-nums-clean">
          {doneCount} / {items.length} done
        </span>
      </div>

      <div className="flex flex-col gap-2 max-h-[260px] overflow-y-auto pr-1">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => void toggleItem(item)}
            className={`w-full text-left px-3 py-2.5 rounded-xl border transition-colors flex items-start gap-2.5 ${
              item.completed
                ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-100'
                : 'border-[#c7b4e8]/18 bg-[#120a1f] text-[#f7f3f9] hover:border-[#d8b46e]/45'
            }`}
          >
            {item.completed ? (
              <CheckSquare className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
            ) : (
              <Square className="w-4 h-4 text-[#d8b46e] shrink-0 mt-0.5" />
            )}
            <div className="min-w-0 flex-1">
              <p className={`text-xs leading-snug ${item.completed ? 'line-through opacity-80' : ''}`}>
                {item.title}
              </p>
              <p className="text-[10px] text-[#c7b4e8]/60 mt-0.5">{item.category}</p>
            </div>
          </button>
        ))}
      </div>

      <div className="flex gap-2 pt-2 border-t border-[#c7b4e8]/12">
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Add a 2027 dream together…"
          maxLength={120}
          className="flex-1 px-3 py-2 rounded-xl bg-[#0a0612] border border-[#c7b4e8]/20 text-xs text-[#fff9ee] placeholder:text-[#c7b4e8]/45"
        />
        <button
          type="button"
          disabled={saving || !newTitle.trim()}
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
