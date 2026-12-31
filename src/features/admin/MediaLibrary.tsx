import { useMemo, useRef, useState } from 'react';
import { Check, FolderPlus, Link2, Loader2, MapPin, Plus, Search, Sparkles, Trash2, Upload, X } from 'lucide-react';
import { MediaFrame } from '../../components/MediaFrame.tsx';
import { resolveMediaUrl } from '../../lib/localMediaStore.ts';
import {
  addExternalMediaAsset,
  applyAiMediaAssignments,
  deleteCollection,
  deleteMediaAsset,
  makeId,
  saveCollection,
  updateMediaAsset,
  uploadMediaAsset,
  type AiMediaPlacement,
} from '../../services/universeService.ts';
import type { CollectionDoc, MediaAssetDoc, MemoryDoc, SceneDoc } from '../../types/universe.ts';

interface MediaLibraryProps {
  projectId: string;
  media: MediaAssetDoc[];
  collections: CollectionDoc[];
  scenes: SceneDoc[];
  memories: MemoryDoc[];
  onRefresh: () => Promise<void>;
  onStatus: (msg: string) => void;
}

async function createThumbnailDataUrl(url: string, maxEdge = 320): Promise<string | undefined> {
  try {
    const resolved = await resolveMediaUrl(url);
    if (!resolved) return undefined;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('load failed'));
      img.src = resolved;
    });
    const w = img.naturalWidth || maxEdge;
    const h = img.naturalHeight || maxEdge;
    const scale = Math.min(1, maxEdge / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.72);
  } catch {
    return undefined;
  }
}

export function MediaLibrary({
  projectId,
  media,
  collections,
  scenes,
  memories,
  onRefresh,
  onStatus,
}: MediaLibraryProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'image' | 'video'>('all');
  const [activeCollection, setActiveCollection] = useState<string>('all');
  const [uploading, setUploading] = useState<Array<{ name: string; progress: number; error?: string }>>([]);
  const [selectedAsset, setSelectedAsset] = useState<MediaAssetDoc | null>(null);
  const [showUrlModal, setShowUrlModal] = useState(false);
  const [urlForm, setUrlForm] = useState({
    url: '',
    fileName: '',
    mediaType: 'image' as 'image' | 'video',
    caption: '',
    dateLabel: '',
    location: '',
  });
  const [newColTitle, setNewColTitle] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [aiRunning, setAiRunning] = useState(false);
  const [aiApplying, setAiApplying] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiPlan, setAiPlan] = useState<{ summary: string; assignments: AiMediaPlacement[] } | null>(null);

  const handleAiOrganize = async () => {
    if (media.length === 0) {
      onStatus('Upload some photos or videos first, then click AI Auto-Place!');
      return;
    }
    setAiRunning(true);
    setAiError('');
    try {
      const targetBatch = media.slice(0, 40);
      const enrichedMedia = await Promise.all(
        targetBatch.map(async (m, idx) => ({
          id: m.id,
          fileName: m.fileName,
          mediaType: m.mediaType,
          caption: m.caption,
          dateLabel: m.dateLabel,
          location: m.location,
          tags: m.tags,
          durationSec: m.durationSec,
          width: m.width,
          height: m.height,
          thumbnailDataUrl:
            m.mediaType === 'image' && idx < 18
              ? await createThumbnailDataUrl(m.url)
              : undefined,
        }))
      );

      const res = await fetch('/api/ai/organize-media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          media: enrichedMedia,
          scenes: scenes.map((s) => ({
            id: s.id,
            sceneType: s.sceneType,
            chapterLabel: s.chapterLabel,
            title: s.title,
            subtitle: s.subtitle,
          })),
          memories: memories.map((m) => ({
            id: m.id,
            title: m.title,
            dateLabel: m.dateLabel,
            location: m.location,
            customLabel: m.customLabel,
          })),
        }),
      });

      const json = (await res.json()) as {
        summary?: string;
        assignments?: AiMediaPlacement[];
        error?: string;
      };
      if (!res.ok) {
        throw new Error(json.error || `AI request failed (${res.status}).`);
      }
      if (!json.assignments || json.assignments.length === 0) {
        throw new Error('AI did not return any placements. Please try again.');
      }
      setAiPlan({
        summary: json.summary || 'Ready to place all media across your story.',
        assignments: json.assignments,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI auto-place failed.';
      setAiError(msg);
      onStatus(msg);
    } finally {
      setAiRunning(false);
    }
  };

  const handleApplyAiPlan = async () => {
    if (!aiPlan) return;
    setAiApplying(true);
    try {
      const stats = await applyAiMediaAssignments(aiPlan.assignments, media, scenes, memories);
      setAiPlan(null);
      await onRefresh();
      onStatus(
        `AI placed ${stats.updatedMedia} file(s) across ${stats.updatedScenes} scene(s) & ${stats.updatedMemories} meetup(s) — live now!`
      );
    } catch (err) {
      onStatus(err instanceof Error ? err.message : 'Failed to apply AI placements.');
    } finally {
      setAiApplying(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return media.filter((m) => {
      if (filterType !== 'all' && m.mediaType !== filterType) return false;
      if (activeCollection !== 'all' && !m.collectionIds.includes(activeCollection)) return false;
      if (!q) return true;
      return (
        m.fileName.toLowerCase().includes(q) ||
        m.caption.toLowerCase().includes(q) ||
        m.location.toLowerCase().includes(q) ||
        m.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [media, filterType, activeCollection, search]);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    setUploading(files.map((f) => ({ name: f.name, progress: 0 })));
    const targetCols = activeCollection !== 'all' ? [activeCollection] : [];
    let lastWarning = '';

    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      try {
        const res = await uploadMediaAsset(
          projectId,
          f,
          (pct) => {
            setUploading((prev) =>
              prev.map((row, idx) => (idx === i ? { ...row, progress: pct } : row))
            );
          },
          targetCols
        );
        if (res.warning) lastWarning = res.warning;
      } catch (err) {
        setUploading((prev) =>
          prev.map((row, idx) =>
            idx === i
              ? { ...row, error: err instanceof Error ? err.message : 'Upload failed.' }
              : row
          )
        );
      }
    }

    await onRefresh();
    if (lastWarning) {
      onStatus(lastWarning);
    } else {
      onStatus(`Uploaded ${files.length} file${files.length === 1 ? '' : 's'}.`);
    }
    window.setTimeout(() => setUploading([]), 2500);
  };

  const handleAddUrl = async () => {
    try {
      await addExternalMediaAsset(projectId, {
        ...urlForm,
        collectionIds: activeCollection !== 'all' ? [activeCollection] : [],
      });
      await onRefresh();
      setShowUrlModal(false);
      setUrlForm({ url: '', fileName: '', mediaType: 'image', caption: '', dateLabel: '', location: '' });
      onStatus('External media link added.');
    } catch (err) {
      onStatus(err instanceof Error ? err.message : 'Could not add media URL.');
    }
  };

  const handleDeleteAsset = async (asset: MediaAssetDoc) => {
    const usedBy = scenes.filter((s) => s.mediaIds.includes(asset.id)).map((s) => s.title);
    const msg =
      usedBy.length > 0
        ? `"${asset.fileName}" is currently used in: ${usedBy.join(', ')}. Delete it anyway?`
        : `Delete "${asset.fileName}"?`;
    if (!window.confirm(msg)) return;
    await deleteMediaAsset(asset);
    setSelectedAsset(null);
    await onRefresh();
    onStatus('Media asset deleted.');
  };

  const handleCreateCollection = async () => {
    const title = newColTitle.trim();
    if (!title) return;
    await saveCollection(
      {
        id: makeId('col'),
        projectId,
        title: title.slice(0, 100),
        description: '',
        orderIndex: collections.length,
        isDefault: false,
      },
      true
    );
    setNewColTitle('');
    await onRefresh();
    onStatus(`Collection "${title}" created.`);
  };

  const handleDeleteCollection = async (col: CollectionDoc) => {
    if (!window.confirm(`Delete collection "${col.title}"? Media items remain in your library.`)) return;
    await deleteCollection(projectId, col.id);
    if (activeCollection === col.id) setActiveCollection('all');
    await onRefresh();
    onStatus('Collection deleted.');
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[240px_1fr] gap-6">
      {/* Collections sidebar */}
      <div className="rounded-xl border border-[#c7b4e8]/15 bg-[#110a1c] p-4 flex flex-col gap-3 h-fit">
        <h2 className="text-sm font-semibold text-[#fff9ee]">Collections</h2>
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => setActiveCollection('all')}
            className={`text-left px-3 py-2 rounded-lg text-xs flex items-center justify-between transition-colors ${
              activeCollection === 'all'
                ? 'bg-[#d8b46e]/16 text-[#ecd6a8]'
                : 'text-[#c7b4e8]/80 hover:bg-white/5'
            }`}
          >
            <span>All media</span>
            <span className="tabular-nums-clean opacity-70">{media.length}</span>
          </button>
          {collections.map((c) => {
            const count = media.filter((m) => m.collectionIds.includes(c.id)).length;
            return (
              <div
                key={c.id}
                className={`group flex items-center justify-between rounded-lg transition-colors ${
                  activeCollection === c.id ? 'bg-[#d8b46e]/16 text-[#ecd6a8]' : 'text-[#c7b4e8]/80 hover:bg-white/5'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveCollection(c.id)}
                  className="flex-1 text-left px-3 py-2 text-xs truncate"
                >
                  {c.title}
                </button>
                <span className="text-[11px] tabular-nums-clean opacity-60 pr-1.5">{count}</span>
                {!c.isDefault && (
                  <button
                    type="button"
                    onClick={() => void handleDeleteCollection(c)}
                    className="opacity-0 group-hover:opacity-100 p-1 text-[#e598aa] mr-1"
                    title="Delete collection"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
        <div className="pt-2 border-t border-[#c7b4e8]/12 flex gap-1.5">
          <input
            type="text"
            placeholder="New collection…"
            value={newColTitle}
            onChange={(e) => setNewColTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void handleCreateCollection()}
            className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-xs text-[#fff9ee]"
          />
          <button
            type="button"
            onClick={() => void handleCreateCollection()}
            aria-label="Create collection"
            className="p-2 rounded-lg bg-[#d8b46e]/20 text-[#ecd6a8] hover:bg-[#d8b46e]/30"
          >
            <FolderPlus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Media Grid */}
      <div className="flex flex-col gap-5">
        {/* Upload Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            void handleFiles(e.dataTransfer.files);
          }}
          className={`rounded-xl border-2 border-dashed p-6 flex flex-col sm:flex-row items-center justify-between gap-4 transition-colors ${
            isDragging
              ? 'border-[#d8b46e] bg-[#d8b46e]/10'
              : 'border-[#c7b4e8]/22 bg-[#110a1c]'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-full bg-[#d8b46e]/15 text-[#ecd6a8] flex items-center justify-center shrink-0">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-medium text-[#fff9ee]">
                Drag & drop personal photos or videos
              </p>
              <p className="text-xs text-[#c7b4e8]/65">
                Supports JPG, PNG, WebP, GIF, MP4, WebM, MOV
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,video/*"
              className="hidden"
              onChange={(e) => void handleFiles(e.target.files)}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 rounded-lg bg-[#d8b46e] text-[#08050d] text-xs font-semibold hover:bg-[#ecd6a8]"
            >
              Choose files
            </button>
            <button
              type="button"
              onClick={() => setShowUrlModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#c7b4e8]/25 text-xs text-[#f7f3f9] hover:bg-white/5"
            >
              <Link2 className="w-3.5 h-3.5" />
              Add URL
            </button>
          </div>
        </div>

        {/* One-Click AI Auto-Place Banner */}
        <div className="rounded-xl border border-[#d8b46e]/35 bg-gradient-to-r from-[#1d1230] via-[#150c24] to-[#1d1230] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#d8b46e]/18 border border-[#d8b46e]/35 flex items-center justify-center text-[#ecd6a8] shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#fff9ee]">
                AI Auto-Place All Photos & Videos
              </p>
              <p className="text-xs text-[#c7b4e8]/75 mt-0.5">
                Just upload everything here — AI scans your library and places every photo & video into the right chapters, map cities (ISB, BWN, BWP, Murree), meetups, and captions automatically.
              </p>
              {aiError && <p className="text-xs text-[#e598aa] mt-1.5">{aiError}</p>}
            </div>
          </div>
          <button
            type="button"
            disabled={aiRunning || media.length === 0}
            onClick={() => void handleAiOrganize()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#d8b46e] text-[#08050d] text-xs font-semibold hover:bg-[#ecd6a8] disabled:opacity-50 shrink-0 shadow-[0_8px_24px_rgba(216,180,110,0.25)]"
          >
            {aiRunning ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Analyzing library…
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                AI Auto-Place ({media.length})
              </>
            )}
          </button>
        </div>

        {/* Upload progress rows */}
        {uploading.length > 0 && (
          <div className="flex flex-col gap-2">
            {uploading.map((u, idx) => (
              <div key={`${u.name}-${idx}`} className="rounded-lg bg-[#110a1c] border border-[#c7b4e8]/15 px-4 py-2.5">
                <div className="flex justify-between text-xs mb-1">
                  <span className="truncate text-[#fff9ee]">{u.name}</span>
                  <span className={u.error ? 'text-[#e598aa]' : 'text-[#d8b46e]'}>
                    {u.error ? u.error : `${u.progress}%`}
                  </span>
                </div>
                {!u.error && (
                  <div className="h-1 bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full bg-[#d8b46e] transition-all" style={{ width: `${u.progress}%` }} />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-[#c7b4e8]/50 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search captions, filenames, locations, tags…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#110a1c] border border-[#c7b4e8]/20 text-xs text-[#fff9ee]"
            />
          </div>
          <div className="flex items-center gap-1 p-1 bg-[#110a1c] border border-[#c7b4e8]/15 rounded-lg">
            {(['all', 'image', 'video'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilterType(t)}
                className={`px-3 py-1.5 rounded-md text-xs capitalize transition-colors ${
                  filterType === t
                    ? 'bg-[#d8b46e] text-[#08050d] font-semibold'
                    : 'text-[#c7b4e8]/75 hover:text-[#fff9ee]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Asset Grid */}
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-[#c7b4e8]/15 bg-[#110a1c] p-12 text-center">
            <p className="font-display-serif text-2xl text-[#ecd6a8] mb-2">No media here yet</p>
            <p className="text-xs text-[#c7b4e8]/65">
              Upload your real photos and videos above — empty slots stay clean placeholders until you add them.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {filtered.map((asset) => (
              <button
                key={asset.id}
                type="button"
                onClick={() => setSelectedAsset({ ...asset })}
                className="group text-left rounded-xl border border-[#c7b4e8]/15 bg-[#110a1c] overflow-hidden hover:border-[#d8b46e]/60 transition-colors"
              >
                <MediaFrame asset={asset} aspectClass="aspect-[4/5]" />
                <div className="p-2.5">
                  <p className="text-xs font-medium text-[#fff9ee] truncate">
                    {asset.caption || asset.fileName}
                  </p>
                  <p className="text-[11px] text-[#c7b4e8]/60 truncate mt-0.5">
                    {asset.storageProvider === 'local'
                      ? 'This browser only'
                      : asset.storageProvider === 'external'
                      ? 'External URL'
                      : 'Cloud'}
                    {asset.dateLabel ? ` · ${asset.dateLabel}` : ''}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Asset Inspector Modal */}
      {selectedAsset && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedAsset(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#c7b4e8]/20 bg-[#130b1f] p-6 grid grid-cols-1 md:grid-cols-[240px_1fr] gap-6"
          >
            <div className="flex flex-col gap-3">
              <MediaFrame asset={selectedAsset} aspectClass="aspect-[4/5] rounded-xl" autoPlayVideo={false} />
              <div className="text-[11px] text-[#c7b4e8]/65 flex flex-col gap-1">
                <span>Source: {selectedAsset.storageProvider === 'local' ? 'This browser only' : selectedAsset.storageProvider === 'external' ? 'External URL' : 'Cloud Storage'}</span>
                {selectedAsset.sizeBytes > 0 && (
                  <span>Size: {(selectedAsset.sizeBytes / 1024 / 1024).toFixed(2)} MB</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => void handleDeleteAsset(selectedAsset)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#e598aa]/30 text-xs text-[#e598aa] hover:bg-[#e598aa]/10"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete asset
              </button>
            </div>

            <div className="flex flex-col gap-3.5">
              <div className="flex items-center justify-between">
                <h3 className="font-display-serif text-2xl text-[#ecd6a8]">Edit Media</h3>
                <button type="button" onClick={() => setSelectedAsset(null)} className="p-1.5 hover:bg-white/10 rounded-md">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <label className="flex flex-col gap-1 text-xs text-[#c7b4e8]/80">
                <span>Caption</span>
                <input
                  type="text"
                  value={selectedAsset.caption}
                  onChange={(e) => setSelectedAsset({ ...selectedAsset, caption: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-xs text-[#c7b4e8]/80">
                  <span>Date label</span>
                  <input
                    type="text"
                    value={selectedAsset.dateLabel}
                    onChange={(e) => setSelectedAsset({ ...selectedAsset, dateLabel: e.target.value })}
                    className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs text-[#c7b4e8]/80">
                  <span>Location</span>
                  <input
                    type="text"
                    value={selectedAsset.location}
                    onChange={(e) => setSelectedAsset({ ...selectedAsset, location: e.target.value })}
                    className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
                  />
                </label>
              </div>
              <label className="flex flex-col gap-1 text-xs text-[#c7b4e8]/80">
                <span>Alt text (accessibility)</span>
                <input
                  type="text"
                  value={selectedAsset.altText}
                  onChange={(e) => setSelectedAsset({ ...selectedAsset, altText: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
                />
              </label>
              <div className="grid grid-cols-3 gap-3">
                <label className="flex flex-col gap-1 text-xs text-[#c7b4e8]/80">
                  <span>Display</span>
                  <select
                    value={selectedAsset.displayMode}
                    onChange={(e) =>
                      setSelectedAsset({ ...selectedAsset, displayMode: e.target.value as 'cover' | 'contain' })
                    }
                    className="px-2.5 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-xs text-[#fff9ee]"
                  >
                    <option value="cover">Cover</option>
                    <option value="contain">Contain</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-xs text-[#c7b4e8]/80">
                  <span>Focal X ({selectedAsset.focalX}%)</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={selectedAsset.focalX}
                    onChange={(e) => setSelectedAsset({ ...selectedAsset, focalX: Number(e.target.value) })}
                    className="accent-[#d8b46e] mt-2"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs text-[#c7b4e8]/80">
                  <span>Focal Y ({selectedAsset.focalY}%)</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={selectedAsset.focalY}
                    onChange={(e) => setSelectedAsset({ ...selectedAsset, focalY: Number(e.target.value) })}
                    className="accent-[#d8b46e] mt-2"
                  />
                </label>
              </div>
              <div>
                <p className="text-xs text-[#c7b4e8]/80 mb-1.5">Collections</p>
                <div className="flex flex-wrap gap-1.5">
                  {collections.map((c) => {
                    const active = selectedAsset.collectionIds.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() =>
                          setSelectedAsset({
                            ...selectedAsset,
                            collectionIds: active
                              ? selectedAsset.collectionIds.filter((x) => x !== c.id)
                              : [...selectedAsset.collectionIds, c.id],
                          })
                        }
                        className={`px-2.5 py-1 rounded-md text-xs border transition-colors ${
                          active
                            ? 'border-[#d8b46e] bg-[#d8b46e]/15 text-[#ecd6a8]'
                            : 'border-[#c7b4e8]/20 text-[#c7b4e8]/70'
                        }`}
                      >
                        {c.title}
                      </button>
                    );
                  })}
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await updateMediaAsset(selectedAsset);
                  setSelectedAsset(null);
                  await onRefresh();
                  onStatus('Media metadata saved.');
                }}
                className="mt-2 py-2.5 rounded-lg bg-[#d8b46e] text-[#08050d] text-xs font-semibold hover:bg-[#ecd6a8]"
              >
                Save changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* External URL Modal */}
      {showUrlModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowUrlModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#c7b4e8]/20 bg-[#130b1f] p-6 flex flex-col gap-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display-serif text-2xl text-[#ecd6a8]">Add Media URL</h3>
              <button type="button" onClick={() => setShowUrlModal(false)} className="p-1">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="url"
              placeholder="https://example.com/photo.jpg"
              value={urlForm.url}
              onChange={(e) => setUrlForm({ ...urlForm, url: e.target.value })}
              className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Label / title"
                value={urlForm.fileName}
                onChange={(e) => setUrlForm({ ...urlForm, fileName: e.target.value })}
                className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
              />
              <select
                value={urlForm.mediaType}
                onChange={(e) => setUrlForm({ ...urlForm, mediaType: e.target.value as 'image' | 'video' })}
                className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
              >
                <option value="image">Image</option>
                <option value="video">Video</option>
              </select>
            </div>
            <input
              type="text"
              placeholder="Caption (optional)"
              value={urlForm.caption}
              onChange={(e) => setUrlForm({ ...urlForm, caption: e.target.value })}
              className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
            />
            <button
              type="button"
              onClick={() => void handleAddUrl()}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-[#d8b46e] text-[#08050d] text-xs font-semibold hover:bg-[#ecd6a8]"
            >
              <Plus className="w-3.5 h-3.5" />
              Save media link
            </button>
          </div>
        </div>
      )}
      {/* AI Auto-Placement Review Modal */}
      {aiPlan && (
        <div
          className="fixed inset-0 z-50 bg-black/82 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !aiApplying && setAiPlan(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[88vh] rounded-2xl border border-[#d8b46e]/35 bg-[#130b1f] p-5 sm:p-6 flex flex-col gap-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#c7b4e8]/12 pb-3">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#d8b46e]">AI Film Curator</p>
                <h3 className="font-display-serif text-2xl text-[#fff9ee]">
                  Preview Auto-Placements
                </h3>
                <p className="text-xs text-[#c7b4e8]/80 mt-0.5">{aiPlan.summary}</p>
              </div>
              <button
                type="button"
                disabled={aiApplying}
                onClick={() => setAiPlan(null)}
                className="p-1.5 hover:bg-white/10 rounded-md"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto flex flex-col gap-2.5 pr-1">
              {aiPlan.assignments.map((a) => {
                const asset = media.find((m) => m.id === a.mediaId);
                if (!asset) return null;
                const sceneNames = a.sceneIds
                  .map((id) => scenes.find((s) => s.id === id)?.title)
                  .filter(Boolean);
                const memoryNames = a.memoryIds
                  .map((id) => memories.find((m) => m.id === id)?.dateLabel)
                  .filter(Boolean);
                return (
                  <div
                    key={a.mediaId}
                    className="rounded-xl border border-[#c7b4e8]/16 bg-[#0b0613] p-3 flex items-start gap-3"
                  >
                    <div className="w-16 shrink-0">
                      <MediaFrame asset={asset} aspectClass="aspect-square rounded-lg" autoPlayVideo={false} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[#fff9ee] truncate">
                          {a.caption || asset.caption || asset.fileName}
                        </p>
                        {a.location && (
                          <span className="inline-flex items-center gap-1 text-[10.5px] text-[#ecd6a8] bg-[#d8b46e]/12 px-2 py-0.5 rounded-full">
                            <MapPin className="w-3 h-3" />
                            {a.location}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#c7b4e8]/75 mt-1">
                        Scenes: {sceneNames.length > 0 ? sceneNames.join(', ') : 'Gallery only'}
                        {memoryNames.length > 0 ? ` · Meetup: ${memoryNames.join(', ')}` : ''}
                      </p>
                      <p className="text-[10.5px] text-[#c7b4e8]/55 mt-0.5">{a.reason}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#c7b4e8]/12">
              <button
                type="button"
                disabled={aiApplying}
                onClick={() => setAiPlan(null)}
                className="px-4 py-2 rounded-xl border border-[#c7b4e8]/25 text-xs text-[#c7b4e8] hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={aiApplying}
                onClick={() => void handleApplyAiPlan()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#d8b46e] text-[#08050d] text-xs font-semibold hover:bg-[#ecd6a8] disabled:opacity-60"
              >
                {aiApplying ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Applying…
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    Apply All Changes Live
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
