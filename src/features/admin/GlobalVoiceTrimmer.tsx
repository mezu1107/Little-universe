import { useEffect, useRef, useState } from 'react';
import {
  Mic,
  Pause,
  Play,
  RotateCcw,
  Save,
  Scissors,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import {
  BUNDLED_ROMANTIC_AUDIO_TITLE,
  BUNDLED_ROMANTIC_AUDIO_URL,
} from '../../lib/defaultData.ts';
import { isSafeMediaUrl, resolveMediaUrl } from '../../lib/localMediaStore.ts';
import { uploadAudioTrack } from '../../services/universeService.ts';
import type { AudioTrackDoc, ProjectDoc } from '../../types/universe.ts';

interface GlobalVoiceTrimmerProps {
  project: ProjectDoc;
  audioTracks: AudioTrackDoc[];
  onSaveProject: (patch: Partial<ProjectDoc>) => Promise<void>;
  onRefresh: () => Promise<void>;
  onStatus: (msg: string) => void;
}

const WAVE_BARS = 72;
const FALLBACK_WAVE = Array.from({ length: WAVE_BARS }, (_, i) => {
  const v =
    Math.sin(i * 0.38) * 0.28 +
    Math.cos(i * 0.92) * 0.22 +
    Math.sin(i * 1.7) * 0.12 +
    0.55;
  return Math.max(0.16, Math.min(0.95, v));
});

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00.0';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const tenths = Math.floor((sec - Math.floor(sec)) * 10);
  return `${m}:${String(s).padStart(2, '0')}.${tenths}`;
}

export function GlobalVoiceTrimmer({
  project,
  audioTracks,
  onSaveProject,
  onRefresh,
  onStatus,
}: GlobalVoiceTrimmerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const dragModeRef = useRef<'start' | 'end' | 'seek' | null>(null);

  const [enabled, setEnabled] = useState(Boolean(project.globalVoiceEnabled));
  const [url, setUrl] = useState(project.globalVoiceUrl || '');
  const [title, setTitle] = useState(project.globalVoiceTitle || 'Our Story Voice');
  const [startSec, setStartSec] = useState(Number(project.globalVoiceStartSec || 0));
  const [endSec, setEndSec] = useState(Number(project.globalVoiceEndSec || 0));
  const [volume, setVolume] = useState(Number(project.globalVoiceVolume ?? 0.75));
  const [loop, setLoop] = useState(project.globalVoiceLoop !== false);

  const [resolvedUrl, setResolvedUrl] = useState('');
  const [duration, setDuration] = useState(0);
  const [waveform, setWaveform] = useState<number[]>(FALLBACK_WAVE);
  const [decoding, setDecoding] = useState(false);

  const [playing, setPlaying] = useState(false);
  const [playhead, setPlayhead] = useState(0);
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  // Sync if project props reload
  useEffect(() => {
    setEnabled(Boolean(project.globalVoiceEnabled));
    setUrl(project.globalVoiceUrl || '');
    setTitle(project.globalVoiceTitle || 'Our Story Voice');
    setStartSec(Number(project.globalVoiceStartSec || 0));
    setEndSec(Number(project.globalVoiceEndSec || 0));
    setVolume(Number(project.globalVoiceVolume ?? 0.75));
    setLoop(project.globalVoiceLoop !== false);
  }, [
    project.globalVoiceEnabled,
    project.globalVoiceUrl,
    project.globalVoiceTitle,
    project.globalVoiceStartSec,
    project.globalVoiceEndSec,
    project.globalVoiceVolume,
    project.globalVoiceLoop,
  ]);

  // Resolve local:// or https:// URL & decode real waveform bars
  useEffect(() => {
    let active = true;
    setPlaying(false);
    setDuration(0);
    setPlayhead(startSec);
    setWaveform(FALLBACK_WAVE);

    const trimmed = url.trim();
    if (!trimmed || (!trimmed.startsWith('local://') && !isSafeMediaUrl(trimmed))) {
      setResolvedUrl('');
      return;
    }

    void resolveMediaUrl(trimmed).then(async (resolved) => {
      if (!active || !resolved) return;
      setResolvedUrl(resolved);

      // Decode waveform via Web Audio API (best-effort; falls back gracefully on CORS links)
      setDecoding(true);
      try {
        const res = await fetch(resolved);
        const arrBuf = await res.arrayBuffer();
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const decoded = await ctx.decodeAudioData(arrBuf);
        const raw = decoded.getChannelData(0);
        const block = Math.max(1, Math.floor(raw.length / WAVE_BARS));
        const bars: number[] = [];
        let maxPeak = 0.01;
        for (let i = 0; i < WAVE_BARS; i++) {
          let sum = 0;
          const offset = i * block;
          for (let j = 0; j < block; j += Math.max(1, Math.floor(block / 64))) {
            sum += Math.abs(raw[offset + j] || 0);
          }
          const avg = sum / Math.min(block, 64);
          if (avg > maxPeak) maxPeak = avg;
          bars.push(avg);
        }
        if (active) {
          setWaveform(bars.map((v) => Math.max(0.14, Math.min(1, (v / maxPeak) * 0.96))));
          if (Number.isFinite(decoded.duration) && decoded.duration > 0) {
            setDuration(decoded.duration);
          }
        }
        void ctx.close();
      } catch {
        // CORS or decoding unsupported: keep clean stylized waveform
      } finally {
        if (active) setDecoding(false);
      }
    });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  // Keep preview audio volume in sync
  useEffect(() => {
    if (previewAudioRef.current) {
      previewAudioRef.current.volume = Math.max(0, Math.min(1, volume));
    }
  }, [volume]);

  // High-precision preview trim monitor
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      const audio = previewAudioRef.current;
      if (!audio) return;
      const effectiveEnd = endSec > startSec ? endSec : duration;
      if (effectiveEnd > startSec && audio.currentTime >= effectiveEnd - 0.04) {
        if (loop) {
          audio.currentTime = startSec;
        } else {
          audio.pause();
          audio.currentTime = startSec;
          setPlaying(false);
        }
      }
      setPlayhead(audio.currentTime);
    }, 50);
    return () => window.clearInterval(id);
  }, [playing, startSec, endSec, duration, loop]);

  const effectiveEnd = duration > 0 ? (endSec > startSec && endSec <= duration ? endSec : duration) : endSec;
  const selectedLen = Math.max(0, effectiveEnd - startSec);
  const startPct = duration > 0 ? Math.max(0, Math.min(100, (startSec / duration) * 100)) : 0;
  const endPct =
    duration > 0
      ? Math.max(startPct + 0.5, Math.min(100, ((endSec > startSec ? endSec : duration) / duration) * 100))
      : 100;
  const playheadPct = duration > 0 ? Math.max(0, Math.min(100, (playhead / duration) * 100)) : 0;

  const clientXToTime = (clientX: number): number => {
    const el = trackRef.current;
    if (!el || duration <= 0) return 0;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    return Number((ratio * duration).toFixed(1));
  };

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragModeRef.current || duration <= 0) return;
      const t = clientXToTime(e.clientX);
      const minGap = Math.min(0.5, duration * 0.05);
      if (dragModeRef.current === 'start') {
        const cap = (endSec > startSec ? endSec : duration) - minGap;
        const next = Math.max(0, Math.min(cap, t));
        setStartSec(next);
        if (previewAudioRef.current) previewAudioRef.current.currentTime = next;
        setPlayhead(next);
      } else if (dragModeRef.current === 'end') {
        const next = Math.min(duration, Math.max(startSec + minGap, t));
        setEndSec(next);
      } else if (dragModeRef.current === 'seek') {
        if (previewAudioRef.current) previewAudioRef.current.currentTime = t;
        setPlayhead(t);
      }
    };
    const onUp = () => {
      dragModeRef.current = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [duration, startSec, endSec]);

  const handleUploadVoice = async (file: File | undefined) => {
    if (!file) return;
    setUploadPct(0);
    try {
      const cleanTitle = file.name.replace(/\.[^.]+$/, '');
      const res = await uploadAudioTrack(project.id, file, cleanTitle, 'voice-note', setUploadPct);
      setUrl(res.asset.url);
      setTitle(res.asset.title);
      setStartSec(0);
      setEndSec(res.asset.durationSec > 0 ? Number(res.asset.durationSec.toFixed(1)) : 0);
      setEnabled(true);
      await onRefresh();
      onStatus(res.warning || `Voice "${res.asset.title}" uploaded! Trim it & click Save & Go Live.`);
    } catch (err) {
      onStatus(err instanceof Error ? err.message : 'Voice upload failed.');
    } finally {
      setUploadPct(null);
    }
  };

  const handleTogglePreview = () => {
    const audio = previewAudioRef.current;
    if (!audio || !resolvedUrl) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      const targetEnd = endSec > startSec ? endSec : duration;
      if (audio.currentTime < startSec || (targetEnd > startSec && audio.currentTime >= targetEnd - 0.1)) {
        audio.currentTime = startSec;
      }
      audio.volume = volume;
      void audio.play().then(
        () => setPlaying(true),
        () => onStatus('Could not play preview. Check that the audio file/URL is valid.')
      );
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const cleanStart = Math.max(0, Number(startSec) || 0);
      const cleanEnd = endSec > cleanStart ? Number(endSec) : 0;
      await onSaveProject({
        globalVoiceEnabled: Boolean(enabled && url.trim()),
        globalVoiceUrl: url.trim(),
        globalVoiceTitle: title.trim() || 'Our Story Voice',
        globalVoiceStartSec: cleanStart,
        globalVoiceEndSec: cleanEnd,
        globalVoiceVolume: Math.max(0, Math.min(1, volume)),
        globalVoiceLoop: loop,
      });
      onStatus(
        enabled && url.trim()
          ? `Global voice saved (${formatTime(cleanStart)} → ${cleanEnd > 0 ? formatTime(cleanEnd) : 'End'}) & live across the entire website!`
          : 'Global voice settings saved.'
      );
    } catch (err) {
      onStatus(
        err instanceof Error
          ? `${err.message} (If using Supabase, re-run the updated supabase/schema.sql in SQL Editor.)`
          : 'Failed to save global voice settings.'
      );
    } finally {
      setSaving(false);
    }
  };

  const uploadedTracks = audioTracks.filter((t) => t.storageProvider !== 'synthesized');

  return (
    <div className="rounded-2xl border border-[#d8b46e]/35 bg-gradient-to-br from-[#170e26] via-[#110a1c] to-[#0d0716] p-5 sm:p-6 flex flex-col gap-5 shadow-[0_16px_44px_rgba(0,0,0,0.45)]">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#d8b46e]/15 pb-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#d8b46e]/18 border border-[#d8b46e]/35 flex items-center justify-center text-[#ecd6a8] shrink-0">
            <Scissors className="w-4.5 h-4.5" />
          </div>
          <div>
            <h2 className="font-display-serif text-2xl sm:text-3xl text-[#fff9ee] leading-tight">
              Entire Project Voice & Trimmer
            </h2>
            <p className="text-xs text-[#c7b4e8]/75 mt-0.5">
              Upload any voice/song, pick exact Start & End time, and play it continuously from Intro to End across the whole site (including Magic Box).
            </p>
          </div>
        </div>

        <label className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-full border border-[#d8b46e]/35 bg-[#0a0612] text-xs text-[#fff9ee] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            className="accent-[#d8b46e] w-4 h-4"
          />
          <span>Play across entire website</span>
        </label>
      </div>

      {/* Upload / Pick / URL Row */}
      <div className="grid grid-cols-1 lg:grid-cols-[auto_auto_1fr_1fr] gap-3 items-end">
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,.mp3,.mpeg,.mpga,.m4a,.wav,.ogg"
            className="hidden"
            onChange={(e) => void handleUploadVoice(e.target.files?.[0])}
          />
          <button
            type="button"
            disabled={uploadPct !== null}
            onClick={() => fileInputRef.current?.click()}
            className="w-full lg:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#d8b46e] text-[#08050d] text-xs font-semibold hover:bg-[#ecd6a8] disabled:opacity-60 whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            {uploadPct !== null ? `Uploading ${uploadPct}%` : 'Upload Voice / Audio'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setUrl(BUNDLED_ROMANTIC_AUDIO_URL);
            setTitle(BUNDLED_ROMANTIC_AUDIO_TITLE);
            setStartSec(0);
            setEndSec(0);
            setEnabled(true);
            setLoop(true);
            onStatus('Loaded built-in "Gehra Hua" track. Click Save & Go Live to keep custom trim.');
          }}
          className="w-full lg:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#d8b46e]/35 bg-[#d8b46e]/10 text-[#ecd6a8] text-xs hover:bg-[#d8b46e]/20 whitespace-nowrap"
        >
          <Mic className="w-3.5 h-3.5" />
          Use Gehra Hua
        </button>

        <label className="flex flex-col gap-1 text-xs text-[#c7b4e8]/80">
          <span>Or choose from Audio Library</span>
          <select
            value={uploadedTracks.some((t) => t.url === url) ? url : ''}
            onChange={(e) => {
              const found = uploadedTracks.find((t) => t.url === e.target.value);
              if (!found) return;
              setUrl(found.url);
              setTitle(found.title);
              setStartSec(found.startOffsetSec || 0);
              setEndSec(found.endOffsetSec || 0);
              setEnabled(true);
            }}
            className="px-3 py-2.5 rounded-xl bg-[#0a0612] border border-[#c7b4e8]/20 text-xs text-[#fff9ee]"
          >
            <option value="">— Select uploaded audio —</option>
            {uploadedTracks.map((t) => (
              <option key={t.id} value={t.url}>
                {t.title}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs text-[#c7b4e8]/80">
          <span>Or paste direct audio URL (MP3/M4A/WAV)</span>
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://…/our-voice.mp3"
            className="px-3 py-2.5 rounded-xl bg-[#0a0612] border border-[#c7b4e8]/20 text-xs text-[#fff9ee]"
          />
        </label>
      </div>

      {/* Title Input */}
      <label className="flex flex-col gap-1 text-xs text-[#c7b4e8]/80 max-w-md">
        <span>Voice / Track label</span>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. My Voice for Ashu"
          className="px-3 py-2 rounded-xl bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
        />
      </label>

      {/* Hidden Preview Audio */}
      {resolvedUrl && (
        <audio
          ref={previewAudioRef}
          src={resolvedUrl}
          preload="metadata"
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) {
              setDuration(d);
              setEndSec((prev) => (prev <= 0 || prev > d ? Number(d.toFixed(1)) : prev));
            }
          }}
          onEnded={() => {
            if (loop && previewAudioRef.current) {
              previewAudioRef.current.currentTime = startSec;
              void previewAudioRef.current.play().catch(() => {});
            } else {
              setPlaying(false);
            }
          }}
        />
      )}

      {/* Interactive Waveform Trimmer */}
      {resolvedUrl ? (
        <div className="rounded-xl border border-[#c7b4e8]/20 bg-[#0a0612]/90 p-4 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#ecd6a8] font-medium tabular-nums-clean inline-flex items-center gap-1.5">
              <Mic className="w-3.5 h-3.5" />
              Selected: {formatTime(startSec)} → {effectiveEnd > 0 ? formatTime(effectiveEnd) : 'End'}
              {selectedLen > 0 ? ` (${formatTime(selectedLen)})` : ''}
            </span>
            <span className="text-[11px] text-[#c7b4e8]/65 tabular-nums-clean">
              {decoding ? 'Reading waveform…' : duration > 0 ? `Full length: ${formatTime(duration)}` : 'Loading audio…'}
            </span>
          </div>

          {/* Visual Waveform + Draggable Start / End Handles */}
          <div
            ref={trackRef}
            onPointerDown={(e) => {
              if ((e.target as HTMLElement).dataset.handle) return;
              dragModeRef.current = 'seek';
              const t = clientXToTime(e.clientX);
              if (previewAudioRef.current) previewAudioRef.current.currentTime = t;
              setPlayhead(t);
            }}
            className="relative h-24 rounded-xl bg-[#130b1f] border border-[#c7b4e8]/15 px-2 flex items-center select-none touch-none overflow-hidden cursor-pointer"
          >
            {/* Waveform bars */}
            <div className="flex items-center gap-[2px] w-full h-16">
              {waveform.map((h, i) => {
                const ratio = (i / WAVE_BARS) * 100;
                const inside = ratio >= startPct && ratio <= endPct;
                return (
                  <span
                    key={i}
                    className={`flex-1 rounded-full transition-colors ${
                      inside ? 'bg-[#d8b46e]' : 'bg-[#c7b4e8]/18'
                    }`}
                    style={{ height: `${Math.round(h * 100)}%` }}
                  />
                );
              })}
            </div>

            {/* Dimmed outside regions */}
            <div
              className="pointer-events-none absolute inset-y-0 left-0 bg-[#08050d]/65"
              style={{ width: `${startPct}%` }}
            />
            <div
              className="pointer-events-none absolute inset-y-0 right-0 bg-[#08050d]/65"
              style={{ width: `${Math.max(0, 100 - endPct)}%` }}
            />

            {/* Selected region highlight frame */}
            <div
              className="pointer-events-none absolute inset-y-0 border-t-2 border-b-2 border-[#d8b46e]/85 bg-[#d8b46e]/8"
              style={{ left: `${startPct}%`, width: `${Math.max(0.5, endPct - startPct)}%` }}
            />

            {/* Playhead indicator */}
            <div
              className="pointer-events-none absolute inset-y-0 w-[2px] bg-[#fff9ee] shadow-[0_0_8px_#fff9ee]"
              style={{ left: `${playheadPct}%` }}
            />

            {/* Start Handle (gold) */}
            <div
              data-handle="start"
              title="Drag to set Start time"
              onPointerDown={(e) => {
                e.stopPropagation();
                dragModeRef.current = 'start';
              }}
              style={{ left: `${startPct}%` }}
              className="absolute inset-y-0 w-4 -ml-2 cursor-ew-resize flex items-center justify-center z-10"
            >
              <div className="w-2.5 h-12 rounded-full bg-[#d8b46e] border border-[#fff9ee] shadow-lg" />
            </div>

            {/* End Handle (rose) */}
            <div
              data-handle="end"
              title="Drag to set End time"
              onPointerDown={(e) => {
                e.stopPropagation();
                dragModeRef.current = 'end';
              }}
              style={{ left: `${endPct}%` }}
              className="absolute inset-y-0 w-4 -ml-2 cursor-ew-resize flex items-center justify-center z-10"
            >
              <div className="w-2.5 h-12 rounded-full bg-[#e598aa] border border-[#fff9ee] shadow-lg" />
            </div>
          </div>

          <p className="text-[11px] text-[#c7b4e8]/60">
            Drag the <span className="text-[#d8b46e]">gold left handle</span> to choose where the voice starts, and the{' '}
            <span className="text-[#e598aa]">rose right handle</span> to choose where it ends.
          </p>

          {/* Exact numeric inputs & quick buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
            <label className="flex flex-col gap-1 text-[11px] text-[#c7b4e8]/80">
              <span>Start time (seconds)</span>
              <input
                type="number"
                min={0}
                max={Math.max(0, (endSec > startSec ? endSec : duration) - 0.5)}
                step={0.5}
                value={startSec}
                onChange={(e) => {
                  const val = Math.max(0, Number(e.target.value) || 0);
                  setStartSec(duration > 0 ? Math.min(val, Math.max(0, duration - 0.5)) : val);
                }}
                className="px-3 py-2 rounded-lg bg-[#130b1f] border border-[#d8b46e]/35 text-xs text-[#fff9ee] tabular-nums-clean"
              />
            </label>

            <label className="flex flex-col gap-1 text-[11px] text-[#c7b4e8]/80">
              <span>End time (seconds, 0 = full end)</span>
              <input
                type="number"
                min={0}
                max={duration > 0 ? duration : 3600}
                step={0.5}
                value={endSec}
                onChange={(e) => {
                  const val = Math.max(0, Number(e.target.value) || 0);
                  setEndSec(duration > 0 ? Math.min(val, Number(duration.toFixed(1))) : val);
                }}
                className="px-3 py-2 rounded-lg bg-[#130b1f] border border-[#e598aa]/35 text-xs text-[#fff9ee] tabular-nums-clean"
              />
            </label>

            <label className="flex flex-col gap-1 text-[11px] text-[#c7b4e8]/80">
              <span className="inline-flex items-center gap-1">
                <Volume2 className="w-3 h-3 text-[#d8b46e]" />
                Volume ({Math.round(volume * 100)}%)
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                className="accent-[#d8b46e] my-2"
              />
            </label>

            <label className="flex items-center gap-2 text-xs text-[#f7f3f9] py-2 cursor-pointer">
              <input
                type="checkbox"
                checked={loop}
                onChange={(e) => setLoop(e.target.checked)}
                className="accent-[#d8b46e] w-4 h-4"
              />
              <span>Loop trimmed part</span>
            </label>
          </div>

          {/* Preview controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#c7b4e8]/12">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePreview}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#d8b46e]/18 border border-[#d8b46e]/40 text-xs text-[#ecd6a8] hover:bg-[#d8b46e]/28"
              >
                {playing ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                {playing ? 'Pause Preview' : 'Preview Trimmed Voice'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setStartSec(0);
                  setEndSec(duration > 0 ? Number(duration.toFixed(1)) : 0);
                  setPlayhead(0);
                  if (previewAudioRef.current) previewAudioRef.current.currentTime = 0;
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#c7b4e8]/20 text-xs text-[#c7b4e8]/85 hover:bg-white/5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Full
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                if (previewAudioRef.current) previewAudioRef.current.pause();
                setPlaying(false);
                setUrl('');
                setEnabled(false);
                setStartSec(0);
                setEndSec(0);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs text-[#e598aa] hover:bg-[#e598aa]/10"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Remove Voice
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-[#c7b4e8]/22 bg-[#0a0612]/50 p-6 text-center">
          <Mic className="w-6 h-6 text-[#d8b46e]/70 mx-auto mb-2" />
          <p className="text-xs text-[#fff9ee]/90">
            Upload your voice recording or choose a song above to unlock the visual waveform trimmer.
          </p>
        </div>
      )}

      {/* Save Action */}
      <div className="flex flex-wrap items-center justify-end gap-3">
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSave()}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#d8b46e] text-[#08050d] text-xs font-semibold hover:bg-[#ecd6a8] disabled:opacity-50"
        >
          <Save className="w-3.5 h-3.5" />
          {saving ? 'Saving…' : 'Save & Go Live Across Site'}
        </button>
      </div>
    </div>
  );
}
