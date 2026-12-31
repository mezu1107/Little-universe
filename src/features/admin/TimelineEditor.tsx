import { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, RefreshCw, Save, Trash2 } from 'lucide-react';
import { MediaFrame } from '../../components/MediaFrame.tsx';
import {
  deleteMemory,
  makeId,
  reorderMemories,
  saveMemory,
  syncUpdatedStoryDates,
} from '../../services/universeService.ts';
import type { MediaAssetDoc, MemoryDoc, SceneDoc } from '../../types/universe.ts';

interface TimelineEditorProps {
  projectId: string;
  memories: MemoryDoc[];
  scenes: SceneDoc[];
  media: MediaAssetDoc[];
  relationshipStartDate: string;
  onUpdateStartDate: (val: string) => Promise<void>;
  onRefresh: () => Promise<void>;
  onStatus: (msg: string) => void;
}

export function TimelineEditor({
  projectId,
  memories,
  scenes,
  media,
  relationshipStartDate,
  onUpdateStartDate,
  onRefresh,
  onStatus,
}: TimelineEditorProps) {
  const [startDateInput, setStartDateInput] = useState(relationshipStartDate);
  const [selectedId, setSelectedId] = useState(memories[0]?.id || '');
  const [draft, setDraft] = useState<MemoryDoc | null>(memories[0] || null);
  const [saving, setSaving] = useState(false);

  const current = draft && draft.id === selectedId ? draft : memories.find((m) => m.id === selectedId) || memories[0] || null;

  const selectMemory = (m: MemoryDoc) => {
    setSelectedId(m.id);
    setDraft({ ...m, mediaIds: [...(m.mediaIds || [])] });
  };

  const handleCreate = async () => {
    const newMem: MemoryDoc = {
      id: makeId('mem'),
      projectId,
      title: 'New Milestone',
      dateLabel: 'Date to be added',
      sortDate: '',
      yearKnown: false,
      customLabel: 'Memory',
      location: '',
      description: '',
      orderIndex: memories.length,
      highlightInMeetings: false,
      mediaIds: [],
    };
    setSaving(true);
    try {
      await saveMemory(newMem, true);
      await onRefresh();
      selectMemory(newMem);
      onStatus('New timeline event added.');
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    if (!current) return;
    setSaving(true);
    try {
      await saveMemory(current, false);
      await onRefresh();
      onStatus(`Saved "${current.title}".`);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (m: MemoryDoc) => {
    if (!window.confirm(`Delete timeline event "${m.title}"?`)) return;
    setSaving(true);
    try {
      await deleteMemory(projectId, m.id);
      await onRefresh();
      const rest = memories.filter((x) => x.id !== m.id);
      if (rest[0]) selectMemory(rest[0]);
      onStatus('Timeline event removed.');
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (from: number, to: number) => {
    if (to < 0 || to >= memories.length) return;
    const next = [...memories];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    await reorderMemories(projectId, next);
    await onRefresh();
    onStatus('Timeline reordered.');
  };

  const toggleMedia = (mediaId: string) => {
    if (!current) return;
    const has = current.mediaIds.includes(mediaId);
    setDraft({
      ...current,
      mediaIds: has ? current.mediaIds.filter((id) => id !== mediaId) : [...current.mediaIds, mediaId],
    });
  };

  const handleSyncDates = async () => {
    setSaving(true);
    try {
      await syncUpdatedStoryDates(projectId, memories, scenes);
      await onRefresh();
      onStatus('Synced 1st–7th meetup dates, 12 Aug 2026 & 2027 promises.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Start Date setting */}
      <div className="rounded-xl border border-[#c7b4e8]/15 bg-[#110a1c] p-5 flex flex-wrap items-end justify-between gap-4">
        <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80 flex-1 min-w-[220px]">
          <span>Relationship start date (shown in intro & finale)</span>
          <input
            type="text"
            value={startDateInput}
            onChange={(e) => setStartDateInput(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
          />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSyncDates()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#d8b46e]/15 border border-[#d8b46e]/40 text-[#ecd6a8] text-xs font-semibold hover:bg-[#d8b46e]/25 disabled:opacity-45 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sync updated dates
          </button>
          <button
            type="button"
            onClick={() => void onUpdateStartDate(startDateInput)}
            className="px-4 py-2 rounded-lg border border-[#d8b46e]/50 text-[#ecd6a8] text-xs font-semibold hover:bg-[#d8b46e]/12 transition-colors"
          >
            Update start date
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[360px_1fr] gap-6">
        {/* Events list */}
        <div className="rounded-xl border border-[#c7b4e8]/15 bg-[#110a1c] overflow-hidden">
          <div className="px-4 py-3.5 border-b border-[#c7b4e8]/12 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#fff9ee]">Story & Milestones</h2>
              <p className="text-xs text-[#c7b4e8]/60 tabular-nums-clean">{memories.length} events</p>
            </div>
            <button
              type="button"
              onClick={() => void handleCreate()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#d8b46e] text-[#08050d] text-xs font-semibold hover:bg-[#ecd6a8]"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Event
            </button>
          </div>
          <div className="divide-y divide-[#c7b4e8]/10 max-h-[62vh] overflow-y-auto">
            {memories.map((mem, idx) => (
              <div
                key={mem.id}
                onClick={() => selectMemory(mem)}
                className={`px-4 py-3 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                  current?.id === mem.id ? 'bg-[#d8b46e]/12' : 'hover:bg-white/[0.03]'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-xs text-[#d8b46e]">{mem.dateLabel}</p>
                  <p className="text-sm font-medium text-[#fff9ee] truncate">{mem.title}</p>
                  {mem.location && (
                    <p className="text-[11px] text-[#c7b4e8]/60 truncate">{mem.location}</p>
                  )}
                </div>
                <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => void handleMove(idx, idx - 1)}
                    className="p-1 text-[#c7b4e8]/55 hover:text-[#fff9ee] disabled:opacity-25"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === memories.length - 1}
                    onClick={() => void handleMove(idx, idx + 1)}
                    className="p-1 text-[#c7b4e8]/55 hover:text-[#fff9ee] disabled:opacity-25"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Selected Event Editor */}
        {current && (
          <div className="rounded-xl border border-[#c7b4e8]/15 bg-[#110a1c] p-5 sm:p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#c7b4e8]/12">
              <h3 className="font-display-serif text-3xl text-[#fff9ee]">{current.title}</h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleDelete(current)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#e598aa]/25 text-xs text-[#e598aa] hover:bg-[#e598aa]/10"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSave()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#d8b46e] text-[#08050d] text-xs font-semibold hover:bg-[#ecd6a8]"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save Event
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80">
                <span>Event title</span>
                <input
                  type="text"
                  value={current.title}
                  onChange={(e) => setDraft({ ...current, title: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80">
                <span>Display date (exact text, year optional)</span>
                <input
                  type="text"
                  value={current.dateLabel}
                  onChange={(e) => setDraft({ ...current, dateLabel: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80">
                <span>Custom label</span>
                <input
                  type="text"
                  placeholder="e.g. Meetup 1, Milestone, Journey"
                  value={current.customLabel}
                  onChange={(e) => setDraft({ ...current, customLabel: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80">
                <span>Location (optional)</span>
                <input
                  type="text"
                  value={current.location}
                  onChange={(e) => setDraft({ ...current, location: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-5 pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-[#f7f3f9]/85 cursor-pointer">
                <input
                  type="checkbox"
                  checked={current.yearKnown}
                  onChange={(e) => setDraft({ ...current, yearKnown: e.target.checked })}
                  className="accent-[#d8b46e]"
                />
                <span>Year is confirmed</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-[#f7f3f9]/85 cursor-pointer">
                <input
                  type="checkbox"
                  checked={current.highlightInMeetings}
                  onChange={(e) => setDraft({ ...current, highlightInMeetings: e.target.checked })}
                  className="accent-[#d8b46e]"
                />
                <span>Feature in Scene 03 (Our First Meetings)</span>
              </label>
            </div>

            <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80">
              <span>Description</span>
              <textarea
                rows={3}
                value={current.description}
                onChange={(e) => setDraft({ ...current, description: e.target.value })}
                className="px-3 py-2.5 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
              />
            </label>

            <div className="pt-3 border-t border-[#c7b4e8]/12">
              <p className="text-xs font-semibold text-[#fff9ee] mb-2">Attached Memory Media</p>
              {media.length === 0 ? (
                <p className="text-xs text-[#c7b4e8]/55">Upload photos or videos in Media Library to attach them here.</p>
              ) : (
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                  {media.map((asset) => {
                    const selected = current.mediaIds.includes(asset.id);
                    return (
                      <button
                        key={asset.id}
                        type="button"
                        onClick={() => toggleMedia(asset.id)}
                        className={`rounded-lg overflow-hidden border-2 ${
                          selected ? 'border-[#d8b46e]' : 'border-transparent'
                        }`}
                      >
                        <MediaFrame asset={asset} aspectClass="aspect-square" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
