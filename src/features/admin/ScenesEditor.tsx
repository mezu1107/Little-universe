import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import {
  BACKDROP_CITIES,
  BACKDROP_ISLAMABAD,
  BACKDROP_MOUNTAINS,
  BACKDROP_SUNRISE,
  BACKDROP_UNIVERSE,
} from '../../lib/defaultData.ts';
import { MediaFrame } from '../../components/MediaFrame.tsx';
import { deleteScene, makeId, reorderScenes, saveScene } from '../../services/universeService.ts';
import type { AudioTrackDoc, MediaAssetDoc, SceneDoc } from '../../types/universe.ts';

interface ScenesEditorProps {
  projectId: string;
  scenes: SceneDoc[];
  media: MediaAssetDoc[];
  audioTracks: AudioTrackDoc[];
  onRefresh: () => Promise<void>;
  onPreviewScene: (sceneId: string) => void;
  onStatus: (msg: string) => void;
}

const BACKDROP_PRESETS = [
  { label: 'Deep Stars', url: BACKDROP_UNIVERSE },
  { label: 'Two Cities Dusk', url: BACKDROP_CITIES },
  { label: 'Misty Mountains', url: BACKDROP_MOUNTAINS },
  { label: 'Islamabad Evening', url: BACKDROP_ISLAMABAD },
  { label: '2027 Sunrise', url: BACKDROP_SUNRISE },
];

export function ScenesEditor({
  projectId,
  scenes,
  media,
  audioTracks,
  onRefresh,
  onPreviewScene,
  onStatus,
}: ScenesEditorProps) {
  const [selectedId, setSelectedId] = useState<string>(scenes[0]?.id || '');
  const [draft, setDraft] = useState<SceneDoc | null>(scenes[0] || null);
  const [saving, setSaving] = useState(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const selectScene = (s: SceneDoc) => {
    setSelectedId(s.id);
    setDraft({ ...s, lines: [...(s.lines || [])], mediaIds: [...(s.mediaIds || [])] });
  };

  const currentScene = draft && draft.id === selectedId ? draft : scenes.find((s) => s.id === selectedId) || scenes[0] || null;

  const sceneHint =
    currentScene?.sceneType === 'two_cities'
      ? 'Separate the two city names with & (e.g. Islamabad & Bahawalnagar).'
      : currentScene?.sceneType === 'journeys'
      ? 'Separate journey stops with · (e.g. Bahawalnagar · Bahawalpur · Islamabad · Murree).'
      : currentScene?.sceneType === 'first_meetings'
      ? 'Cards are pulled live from Timeline milestones marked "Feature in Scene 03".'
      : '';

  const handleCreateCustom = async () => {
    const newScene: SceneDoc = {
      id: makeId('scene'),
      projectId,
      sceneType: 'custom',
      chapterLabel: `Chapter ${scenes.length + 1}`,
      title: 'New Memory Scene',
      subtitle: '',
      lines: ['A quiet moment worth keeping.'],
      bodyText: '',
      alignment: 'center',
      backgroundColor: '#0b0612',
      backgroundUrl: BACKDROP_UNIVERSE,
      backgroundType: 'image',
      orderIndex: scenes.length,
      durationSec: 12,
      transitionType: 'fade',
      transitionDurationSec: 1.1,
      animationPreset: 'gentle',
      textEntranceSec: 0.7,
      textExitSec: 0.7,
      audioTrackId: '',
      audioVolume: 0.45,
      enabled: true,
      mediaIds: [],
    };
    setSaving(true);
    try {
      await saveScene(newScene, true);
      await onRefresh();
      selectScene(newScene);
      onStatus('New scene created.');
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (scene: SceneDoc) => {
    const copy: SceneDoc = {
      ...scene,
      id: makeId('scene'),
      title: `${scene.title} (Copy)`.slice(0, 140),
      orderIndex: scenes.length,
    };
    setSaving(true);
    try {
      await saveScene(copy, true);
      await onRefresh();
      selectScene(copy);
      onStatus('Scene duplicated.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (scene: SceneDoc) => {
    if (scenes.length <= 1) {
      onStatus('Keep at least one scene in the story.');
      return;
    }
    if (!window.confirm(`Delete "${scene.title}"? This removes it from your draft.`)) return;
    setSaving(true);
    try {
      await deleteScene(projectId, scene.id);
      await onRefresh();
      const remaining = scenes.filter((s) => s.id !== scene.id);
      if (remaining[0]) selectScene(remaining[0]);
      onStatus('Scene deleted.');
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= scenes.length || fromIdx === toIdx) return;
    const next = [...scenes];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    setSaving(true);
    try {
      await reorderScenes(projectId, next);
      await onRefresh();
      onStatus('Scene order updated.');
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    if (!currentScene) return;
    setSaving(true);
    try {
      await saveScene(currentScene, false);
      await onRefresh();
      onStatus(`Saved "${currentScene.title}".`);
    } finally {
      setSaving(false);
    }
  };

  const updateDraft = (patch: Partial<SceneDoc>) => {
    if (!currentScene) return;
    setDraft({ ...currentScene, ...patch });
  };

  const toggleMediaOnScene = (mediaId: string) => {
    if (!currentScene) return;
    const exists = currentScene.mediaIds.includes(mediaId);
    updateDraft({
      mediaIds: exists
        ? currentScene.mediaIds.filter((id) => id !== mediaId)
        : [...currentScene.mediaIds, mediaId],
    });
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[340px_1fr] gap-6">
      {/* Left column: Sequence & Drag-and-Drop Timeline */}
      <div className="rounded-xl border border-[#c7b4e8]/15 bg-[#110a1c] overflow-hidden flex flex-col">
        <div className="px-4 py-3.5 border-b border-[#c7b4e8]/12 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#fff9ee]">Film Sequence</h2>
            <p className="text-xs text-[#c7b4e8]/60 tabular-nums-clean">
              {scenes.length} scenes · drag or reorder
            </p>
          </div>
          <button
            type="button"
            onClick={handleCreateCustom}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#d8b46e] text-[#08050d] text-xs font-semibold hover:bg-[#ecd6a8] transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Scene
          </button>
        </div>

        <div className="divide-y divide-[#c7b4e8]/10 max-h-[68vh] overflow-y-auto">
          {scenes.map((scene, idx) => {
            const active = currentScene?.id === scene.id;
            return (
              <div
                key={scene.id}
                draggable
                onDragStart={() => setDragIdx(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIdx !== null && dragIdx !== idx) {
                    void handleMove(dragIdx, idx);
                  }
                  setDragIdx(null);
                }}
                onClick={() => selectScene(scene)}
                className={`px-3 py-3 flex items-center gap-2.5 cursor-pointer transition-colors ${
                  active ? 'bg-[#d8b46e]/12' : 'hover:bg-white/[0.03]'
                }`}
              >
                <GripVertical className="w-4 h-4 text-[#c7b4e8]/35 shrink-0 cursor-grab" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] tabular-nums-clean text-[#d8b46e]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <p
                      className={`text-sm font-medium truncate ${
                        scene.enabled ? 'text-[#fff9ee]' : 'text-[#c7b4e8]/45 line-through'
                      }`}
                    >
                      {scene.title}
                    </p>
                  </div>
                  <p className="text-[11px] text-[#c7b4e8]/55 truncate mt-0.5">
                    {scene.durationSec}s · {scene.transitionType} · {scene.mediaIds.length} media
                  </p>
                </div>
                <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => void handleMove(idx, idx - 1)}
                    aria-label="Move up"
                    className="p-1 text-[#c7b4e8]/55 hover:text-[#fff9ee] disabled:opacity-25"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === scenes.length - 1}
                    onClick={() => void handleMove(idx, idx + 1)}
                    aria-label="Move down"
                    className="p-1 text-[#c7b4e8]/55 hover:text-[#fff9ee] disabled:opacity-25"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right column: Detailed Scene & Animation Editor */}
      {currentScene && (
        <div className="rounded-xl border border-[#c7b4e8]/15 bg-[#110a1c] p-5 sm:p-6 flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#c7b4e8]/12">
            <div>
              <p className="text-xs text-[#d8b46e]">{currentScene.chapterLabel || 'Scene'}</p>
              <h2 className="font-display-serif text-3xl text-[#fff9ee]">
                {currentScene.title}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => updateDraft({ enabled: !currentScene.enabled })}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#c7b4e8]/20 text-xs text-[#f7f3f9] hover:bg-white/5"
              >
                {currentScene.enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                {currentScene.enabled ? 'Visible' : 'Hidden'}
              </button>
              <button
                type="button"
                onClick={() => onPreviewScene(currentScene.id)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#c7b4e8]/20 text-xs text-[#f7f3f9] hover:bg-white/5"
              >
                Preview
              </button>
              <button
                type="button"
                onClick={() => void handleDuplicate(currentScene)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#c7b4e8]/20 text-xs text-[#f7f3f9] hover:bg-white/5"
                title="Duplicate scene"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => void handleDelete(currentScene)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#e598aa]/25 text-xs text-[#e598aa] hover:bg-[#e598aa]/10"
                title="Delete scene"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#d8b46e] text-[#08050d] text-xs font-semibold hover:bg-[#ecd6a8] disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? 'Saving…' : 'Save Scene'}
              </button>
            </div>
          </div>

          {/* Core text fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80">
              <span>Chapter label</span>
              <input
                type="text"
                value={currentScene.chapterLabel}
                onChange={(e) => updateDraft({ chapterLabel: e.target.value })}
                className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80">
              <span>Title</span>
              <input
                type="text"
                value={currentScene.title}
                onChange={(e) => updateDraft({ title: e.target.value })}
                className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80">
              <span>Subtitle / Date line</span>
              <input
                type="text"
                value={currentScene.subtitle}
                onChange={(e) => updateDraft({ subtitle: e.target.value })}
                className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
              />
              {sceneHint && <span className="text-[11px] text-[#d8b46e]/80">{sceneHint}</span>}
            </label>
            <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80">
              <span>Text alignment</span>
              <select
                value={currentScene.alignment}
                onChange={(e) => updateDraft({ alignment: e.target.value as SceneDoc['alignment'] })}
                className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
              >
                <option value="center">Center</option>
                <option value="left">Left</option>
                <option value="right">Right</option>
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80">
            <span>On-screen poetic lines (one line per sentence)</span>
            <textarea
              rows={4}
              value={(currentScene.lines || []).join('\n')}
              onChange={(e) => updateDraft({ lines: e.target.value.split('\n').slice(0, 16) })}
              className="px-3 py-2.5 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee] leading-relaxed"
            />
          </label>

          {/* Timing, Transitions & Animation Preset */}
          <div className="pt-4 border-t border-[#c7b4e8]/12">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-[#fff9ee]">Timing & Transitions</h3>
              <button
                type="button"
                onClick={() =>
                  updateDraft({
                    durationSec: 12,
                    transitionType: 'fade',
                    transitionDurationSec: 1.2,
                    animationPreset: 'gentle',
                    textEntranceSec: 0.7,
                    textExitSec: 0.7,
                  })
                }
                className="inline-flex items-center gap-1 text-xs text-[#c7b4e8]/70 hover:text-[#d8b46e]"
              >
                <RotateCcw className="w-3 h-3" />
                Reset defaults
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80">
                <span>Duration (sec)</span>
                <input
                  type="number"
                  min={2}
                  max={600}
                  value={currentScene.durationSec}
                  onChange={(e) => updateDraft({ durationSec: Number(e.target.value) || 12 })}
                  className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee] tabular-nums-clean"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80">
                <span>Transition</span>
                <select
                  value={currentScene.transitionType}
                  onChange={(e) => updateDraft({ transitionType: e.target.value as SceneDoc['transitionType'] })}
                  className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
                >
                  <option value="fade">Fade</option>
                  <option value="dissolve">Dissolve</option>
                  <option value="soft-zoom">Soft Zoom</option>
                  <option value="slide">Slide</option>
                  <option value="cinematic-reveal">Cinematic Reveal</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80">
                <span>Trans. length (s)</span>
                <input
                  type="number"
                  min={0.2}
                  max={5}
                  step={0.1}
                  value={currentScene.transitionDurationSec}
                  onChange={(e) => updateDraft({ transitionDurationSec: Number(e.target.value) || 1.1 })}
                  className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee] tabular-nums-clean"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80">
                <span>Motion preset</span>
                <select
                  value={currentScene.animationPreset}
                  onChange={(e) => updateDraft({ animationPreset: e.target.value as SceneDoc['animationPreset'] })}
                  className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
                >
                  <option value="gentle">Gentle</option>
                  <option value="parallax">Parallax</option>
                  <option value="reveal">Reveal</option>
                  <option value="still">Still</option>
                </select>
              </label>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80">
                <span>
                  One-by-one reveal pace ({(currentScene.textEntranceSec ?? 0.8).toFixed(1)}s per item)
                </span>
                <input
                  type="range"
                  min={0.3}
                  max={2.2}
                  step={0.1}
                  value={currentScene.textEntranceSec ?? 0.8}
                  onChange={(e) => updateDraft({ textEntranceSec: Number(e.target.value) })}
                  className="accent-[#d8b46e]"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80">
                <span>
                  Exit fade pacing ({(currentScene.textExitSec ?? 0.7).toFixed(1)}s)
                </span>
                <input
                  type="range"
                  min={0.2}
                  max={2.0}
                  step={0.1}
                  value={currentScene.textExitSec ?? 0.7}
                  onChange={(e) => updateDraft({ textExitSec: Number(e.target.value) })}
                  className="accent-[#d8b46e]"
                />
              </label>
            </div>
          </div>

          {/* Background & Soundtrack */}
          <div className="pt-4 border-t border-[#c7b4e8]/12 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <label className="text-xs text-[#c7b4e8]/80">Atmospheric Backdrop</label>
              <div className="flex flex-wrap gap-1.5">
                {BACKDROP_PRESETS.map((bp) => (
                  <button
                    key={bp.label}
                    type="button"
                    onClick={() => updateDraft({ backgroundType: 'image', backgroundUrl: bp.url })}
                    className={`px-2.5 py-1.5 rounded-md text-xs border transition-colors ${
                      currentScene.backgroundUrl === bp.url
                        ? 'border-[#d8b46e] text-[#ecd6a8] bg-[#d8b46e]/12'
                        : 'border-[#c7b4e8]/20 text-[#c7b4e8]/75 hover:text-[#fff9ee]'
                    }`}
                  >
                    {bp.label}
                  </button>
                ))}
              </div>
              <input
                type="text"
                placeholder="Or custom backdrop image/video URL"
                value={currentScene.backgroundUrl}
                onChange={(e) => updateDraft({ backgroundUrl: e.target.value })}
                className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-xs text-[#fff9ee] mt-1"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80">
                <span>Scene Soundtrack (optional override)</span>
                <select
                  value={currentScene.audioTrackId}
                  onChange={(e) => updateDraft({ audioTrackId: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
                >
                  <option value="">Use global soundtrack</option>
                  {audioTracks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center justify-between gap-3 text-xs text-[#c7b4e8]/80 mt-1">
                <span>Scene volume ({Math.round((currentScene.audioVolume ?? 0.45) * 100)}%)</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={currentScene.audioVolume ?? 0.45}
                  onChange={(e) => updateDraft({ audioVolume: Number(e.target.value) })}
                  className="w-36 accent-[#d8b46e]"
                />
              </label>
            </div>
          </div>

          {/* Assign Media from Library */}
          <div className="pt-4 border-t border-[#c7b4e8]/12">
            <h3 className="text-sm font-semibold text-[#fff9ee] mb-1">Assigned Photos & Videos</h3>
            <p className="text-xs text-[#c7b4e8]/60 mb-3">
              Select assets from your Media Library to feature inside this scene.
            </p>
            {media.length === 0 ? (
              <p className="text-xs text-[#c7b4e8]/55 py-4 border border-dashed border-[#c7b4e8]/20 rounded-lg text-center">
                No media uploaded yet. Add photos or videos in the Media Library tab first.
              </p>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2.5">
                {media.map((asset) => {
                  const selected = currentScene.mediaIds.includes(asset.id);
                  return (
                    <button
                      key={asset.id}
                      type="button"
                      onClick={() => toggleMediaOnScene(asset.id)}
                      className={`relative rounded-lg overflow-hidden border-2 transition-colors ${
                        selected ? 'border-[#d8b46e]' : 'border-transparent hover:border-[#c7b4e8]/40'
                      }`}
                    >
                      <MediaFrame asset={asset} aspectClass="aspect-square" />
                      {selected && (
                        <div className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#d8b46e] text-[#08050d] text-[10px] font-bold flex items-center justify-center">
                          {currentScene.mediaIds.indexOf(asset.id) + 1}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
