import { useRef, useState } from 'react';
import { Music, Pause, Play, Save, Trash2, Upload } from 'lucide-react';
import { soundEngine } from '../../lib/soundEngine.ts';
import {
  deleteAudioTrack,
  updateAudioTrack,
  uploadAudioTrack,
} from '../../services/universeService.ts';
import type { AudioTrackDoc, LetterConfig, ProjectDoc } from '../../types/universe.ts';
import { GlobalVoiceTrimmer } from './GlobalVoiceTrimmer.tsx';

interface AudioLibraryProps {
  project: ProjectDoc;
  audioTracks: AudioTrackDoc[];
  onUpdateProject: (patch: Partial<ProjectDoc>) => Promise<void>;
  onRefresh: () => Promise<void>;
  onStatus: (msg: string) => void;
}

export function AudioLibrary({
  project,
  audioTracks,
  onUpdateProject,
  onRefresh,
  onStatus,
}: AudioLibraryProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<AudioTrackDoc['category']>('romantic-piano');
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [playingId, setPlayingId] = useState('');

  const handleUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadPct(0);
    try {
      const res = await uploadAudioTrack(project.id, file, title || file.name, category, setUploadPct);
      setTitle('');
      await onRefresh();
      onStatus(res.warning || `Added audio track "${res.asset.title}".`);
    } catch (err) {
      onStatus(err instanceof Error ? err.message : 'Audio upload failed.');
    } finally {
      setUploadPct(null);
    }
  };

  const togglePreview = (track: AudioTrackDoc) => {
    soundEngine.unlock();
    if (playingId === track.id) {
      soundEngine.stop();
      setPlayingId('');
      return;
    }
    setPlayingId(track.id);
    void soundEngine.playTrack(track, track.volume, { force: true });
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Entire Project Continuous Voice & Visual Trimmer */}
      <GlobalVoiceTrimmer
        project={project}
        audioTracks={audioTracks}
        onSaveProject={onUpdateProject}
        onRefresh={onRefresh}
        onStatus={onStatus}
      />

      {/* Global soundtrack settings */}
      <div className="rounded-xl border border-[#c7b4e8]/15 bg-[#110a1c] p-5 grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
        <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80">
          <span>Global soundtrack</span>
          <select
            value={project.globalAudioTrackId}
            onChange={(e) => void onUpdateProject({ globalAudioTrackId: e.target.value })}
            className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
          >
            {audioTracks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80">
          <span>Default volume ({Math.round((project.globalAudioVolume ?? 0.45) * 100)}%)</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={project.globalAudioVolume ?? 0.45}
            onChange={(e) => void onUpdateProject({ globalAudioVolume: Number(e.target.value) })}
            className="accent-[#d8b46e] mb-2"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80">
          <span>Crossfade (ms)</span>
          <input
            type="number"
            min={0}
            max={5000}
            step={100}
            value={project.globalAudioCrossfadeMs ?? 1200}
            onChange={(e) =>
              void onUpdateProject({ globalAudioCrossfadeMs: Math.max(0, Number(e.target.value) || 0) })
            }
            className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee] tabular-nums-clean"
          />
        </label>
      </div>

      {/* Upload Track */}
      <div className="rounded-xl border border-dashed border-[#c7b4e8]/25 bg-[#110a1c] p-5 flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80 flex-1 min-w-[180px]">
          <span>Track title</span>
          <input
            type="text"
            placeholder="e.g. Our Piano Theme"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80">
          <span>Category</span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as AudioTrackDoc['category'])}
            className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
          >
            <option value="romantic-piano">Romantic Piano</option>
            <option value="cinematic-instrumental">Cinematic Instrumental</option>
            <option value="soft-ambient">Soft Ambient</option>
            <option value="sound-effect">Sound Effect</option>
            <option value="voice-note">Voice Note (Midnight Note)</option>
          </select>
        </label>
        <input
          ref={inputRef}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={(e) => void handleUpload(e.target.files?.[0])}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#d8b46e] text-[#08050d] text-xs font-semibold hover:bg-[#ecd6a8]"
        >
          <Upload className="w-3.5 h-3.5" />
          {uploadPct !== null ? `Uploading ${uploadPct}%` : 'Upload MP3 / Audio'}
        </button>
      </div>

      {/* Track List */}
      <div className="rounded-xl border border-[#c7b4e8]/15 bg-[#110a1c] divide-y divide-[#c7b4e8]/10">
        {audioTracks.map((track) => (
          <div key={track.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => togglePreview(track)}
                className="w-10 h-10 rounded-full bg-[#d8b46e]/16 text-[#ecd6a8] flex items-center justify-center shrink-0 hover:bg-[#d8b46e]/25"
              >
                {playingId === track.id ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                )}
              </button>
              <div className="min-w-0">
                <p className="text-sm font-medium text-[#fff9ee] truncate flex items-center gap-2">
                  <Music className="w-3.5 h-3.5 text-[#d8b46e] shrink-0" />
                  {track.title}
                </p>
                <p className="text-xs text-[#c7b4e8]/60">
                  {track.category.replace('-', ' ')} · {track.storageProvider === 'synthesized' ? 'Built-in copyright-safe synth' : track.storageProvider === 'local' ? 'This browser only' : 'Cloud'}
                  {track.loop ? ' · Loop' : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs text-[#c7b4e8]/80">
              <label className="flex items-center gap-2">
                <span>Loop</span>
                <input
                  type="checkbox"
                  checked={track.loop}
                  onChange={async (e) => {
                    await updateAudioTrack({ ...track, loop: e.target.checked });
                    await onRefresh();
                  }}
                  className="accent-[#d8b46e]"
                />
              </label>
              {track.storageProvider !== 'synthesized' && (
                <button
                  type="button"
                  onClick={async () => {
                    if (!window.confirm(`Delete "${track.title}"?`)) return;
                    if (playingId === track.id) {
                      soundEngine.stop();
                      setPlayingId('');
                    }
                    await deleteAudioTrack(track);
                    await onRefresh();
                    onStatus('Audio track removed.');
                  }}
                  className="p-2 text-[#e598aa] hover:bg-[#e598aa]/10 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

interface LetterEditorProps {
  letterConfig: LetterConfig;
  onSave: (cfg: LetterConfig) => Promise<void>;
}

export function LetterEditor({ letterConfig, onSave }: LetterEditorProps) {
  const [draft, setDraft] = useState<LetterConfig>({ ...letterConfig });
  const [saving, setSaving] = useState(false);

  const fontClass =
    draft.fontFamily === 'serif'
      ? 'font-display-serif text-lg leading-relaxed'
      : draft.fontFamily === 'sans'
      ? 'font-sans text-sm leading-relaxed'
      : 'font-letter-hand text-2xl leading-[1.45]';

  const alignClass =
    draft.alignment === 'center'
      ? 'text-center'
      : draft.alignment === 'right'
      ? 'text-right'
      : 'text-left';

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_390px] gap-6">
      <div className="rounded-xl border border-[#c7b4e8]/15 bg-[#110a1c] p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-[#c7b4e8]/12 pb-4">
          <h2 className="font-display-serif text-3xl text-[#fff9ee]">Letter Stationery Editor</h2>
          <button
            type="button"
            disabled={saving}
            onClick={async () => {
              setSaving(true);
              try {
                await onSave(draft);
              } finally {
                setSaving(false);
              }
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#d8b46e] text-[#08050d] text-xs font-semibold hover:bg-[#ecd6a8]"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving…' : 'Save Letter'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="flex flex-col gap-1 text-xs text-[#c7b4e8]/80">
            <span>Heading</span>
            <input
              type="text"
              value={draft.heading}
              onChange={(e) => setDraft({ ...draft, heading: e.target.value })}
              className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-[#c7b4e8]/80">
            <span>Salutation</span>
            <input
              type="text"
              value={draft.salutation}
              onChange={(e) => setDraft({ ...draft, salutation: e.target.value })}
              className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-[#c7b4e8]/80">
            <span>Wax seal initial</span>
            <input
              type="text"
              maxLength={3}
              value={draft.sealInitials}
              onChange={(e) => setDraft({ ...draft, sealInitials: e.target.value })}
              className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
            />
          </label>
        </div>

        <label className="flex flex-col gap-1 text-xs text-[#c7b4e8]/80">
          <span>Letter body</span>
          <textarea
            rows={12}
            value={draft.body}
            onChange={(e) => setDraft({ ...draft, body: e.target.value })}
            className="px-3.5 py-3 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee] leading-relaxed"
          />
        </label>

        <label className="flex flex-col gap-1 text-xs text-[#c7b4e8]/80">
          <span>Signature</span>
          <textarea
            rows={2}
            value={draft.signature}
            onChange={(e) => setDraft({ ...draft, signature: e.target.value })}
            className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
          />
        </label>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2 border-t border-[#c7b4e8]/12">
          <label className="flex flex-col gap-1 text-xs text-[#c7b4e8]/80">
            <span>Font</span>
            <select
              value={draft.fontFamily}
              onChange={(e) => setDraft({ ...draft, fontFamily: e.target.value as LetterConfig['fontFamily'] })}
              className="px-2.5 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-xs text-[#fff9ee]"
            >
              <option value="hand">Handwritten</option>
              <option value="serif">Serif</option>
              <option value="sans">Sans-serif</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-[#c7b4e8]/80">
            <span>Alignment</span>
            <select
              value={draft.alignment}
              onChange={(e) => setDraft({ ...draft, alignment: e.target.value as LetterConfig['alignment'] })}
              className="px-2.5 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-xs text-[#fff9ee]"
            >
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-[#c7b4e8]/80">
            <span>Ink color</span>
            <input
              type="color"
              value={draft.textColor}
              onChange={(e) => setDraft({ ...draft, textColor: e.target.value })}
              className="h-9 w-full rounded bg-[#0a0612] border border-[#c7b4e8]/20"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-[#c7b4e8]/80">
            <span>Paper color</span>
            <input
              type="color"
              value={draft.paperColor}
              onChange={(e) => setDraft({ ...draft, paperColor: e.target.value })}
              className="h-9 w-full rounded bg-[#0a0612] border border-[#c7b4e8]/20"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-[#c7b4e8]/80">
            <span>Reveal ({draft.revealSpeedMs}ms)</span>
            <input
              type="range"
              min={10}
              max={120}
              value={draft.revealSpeedMs}
              onChange={(e) => setDraft({ ...draft, revealSpeedMs: Number(e.target.value) })}
              className="accent-[#d8b46e] mt-2"
            />
          </label>
        </div>
      </div>

      {/* Live stationery preview */}
      <div
        className={`rounded-2xl shadow-2xl border border-[#d8b46e]/30 p-7 h-fit max-h-[76vh] overflow-y-auto ${alignClass}`}
        style={{ backgroundColor: draft.paperColor, color: draft.textColor }}
      >
        <p className="font-display-serif text-xl pb-3 mb-4 border-b border-black/10">
          {draft.heading}
        </p>
        <p className={`${fontClass} font-semibold mb-3`}>{draft.salutation}</p>
        <div className={`${fontClass} whitespace-pre-wrap`}>{draft.body}</div>
        <p className={`${fontClass} whitespace-pre-wrap font-semibold mt-6 pt-4 border-t border-black/10`}>
          {draft.signature}
        </p>
      </div>
    </div>
  );
}
