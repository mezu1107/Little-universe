import { useEffect, useRef, useState } from 'react';
import { Mic, Pause, Play, Volume2 } from 'lucide-react';
import { isSafeMediaUrl } from '../lib/localMediaStore.ts';
import { soundEngine } from '../lib/soundEngine.ts';

interface VoiceNotePlayerProps {
  audioUrl?: string;
  title?: string;
  reducedMotion?: boolean;
  compact?: boolean;
}

const BAR_COUNT = 32;
const STATIC_WAVE = Array.from({ length: BAR_COUNT }, (_, i) => {
  const wave = Math.sin(i * 0.55) * 0.35 + Math.cos(i * 1.15) * 0.25 + 0.55;
  return Math.max(0.18, Math.min(0.95, wave));
});

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function VoiceNotePlayer({
  audioUrl,
  title = 'A Midnight Note for Ashu',
  reducedMotion = false,
  compact = false,
}: VoiceNotePlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [tick, setTick] = useState(0);
  const [error, setError] = useState('');

  const hasValidUrl = Boolean(audioUrl && isSafeMediaUrl(audioUrl));

  useEffect(() => {
    if (!playing || reducedMotion) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 120);
    return () => window.clearInterval(id);
  }, [playing, reducedMotion]);

  useEffect(() => {
    setPlaying(false);
    setCurrentTime(0);
    setError('');
    return () => {
      soundEngine.setGlobalVoiceDucked(false);
    };
  }, [audioUrl]);

  const togglePlay = () => {
    if (!audioRef.current || !hasValidUrl) return;
    setError('');
    if (playing) {
      audioRef.current.pause();
      setPlaying(false);
      soundEngine.setGlobalVoiceDucked(false);
    } else {
      soundEngine.setGlobalVoiceDucked(true);
      void audioRef.current.play().then(
        () => setPlaying(true),
        () => {
          soundEngine.setGlobalVoiceDucked(false);
          setError('Could not play this voice note. Check the audio link or upload an MP3 in Studio.');
        }
      );
    }
  };

  const progress = duration > 0 ? Math.min(1, currentTime / duration) : 0;

  return (
    <div
      className={`rounded-2xl border border-[#d8b46e]/30 bg-[#130b1f]/90 backdrop-blur-md ${
        compact ? 'p-3' : 'p-4'
      }`}
    >
      {hasValidUrl && (
        <audio
          ref={audioRef}
          src={audioUrl}
          preload="metadata"
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
          onEnded={() => {
            setPlaying(false);
            setCurrentTime(0);
            soundEngine.setGlobalVoiceDucked(false);
          }}
        />
      )}

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={togglePlay}
          disabled={!hasValidUrl}
          aria-label={playing ? 'Pause voice note' : 'Play voice note'}
          className={`shrink-0 rounded-full flex items-center justify-center transition-colors ${
            compact ? 'w-9 h-9' : 'w-11 h-11'
          } ${
            hasValidUrl
              ? 'bg-[#d8b46e] text-[#08050d] hover:bg-[#ecd6a8]'
              : 'bg-[#c7b4e8]/15 text-[#c7b4e8]/45 cursor-not-allowed'
          }`}
        >
          {playing ? (
            <Pause className="w-4 h-4 fill-current" />
          ) : hasValidUrl ? (
            <Play className="w-4 h-4 fill-current ml-0.5" />
          ) : (
            <Mic className="w-4 h-4" />
          )}
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <p className="text-xs font-medium text-[#fff9ee] truncate flex items-center gap-1.5">
              <Volume2 className="w-3 h-3 text-[#d8b46e] shrink-0" />
              {title}
            </p>
            <span className="text-[10px] tabular-nums-clean text-[#c7b4e8]/70 shrink-0">
              {hasValidUrl ? `${formatTime(currentTime)} / ${formatTime(duration)}` : 'Voice note'}
            </span>
          </div>

          <div
            role={hasValidUrl ? 'slider' : undefined}
            aria-label="Voice note progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
            onClick={(e) => {
              if (!audioRef.current || !duration) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
              audioRef.current.currentTime = ratio * duration;
              setCurrentTime(ratio * duration);
            }}
            className={`flex items-center gap-[2px] h-7 ${hasValidUrl ? 'cursor-pointer' : 'opacity-50'}`}
          >
            {STATIC_WAVE.map((base, idx) => {
              const barRatio = idx / BAR_COUNT;
              const active = barRatio <= progress;
              const dynamic =
                playing && !reducedMotion
                  ? Math.max(0.18, Math.min(1, base + Math.sin(tick * 0.7 + idx * 0.9) * 0.28))
                  : base;
              return (
                <span
                  key={idx}
                  className={`flex-1 rounded-full transition-all duration-150 ${
                    active ? 'bg-[#d8b46e]' : 'bg-[#c7b4e8]/28'
                  }`}
                  style={{ height: `${Math.round(dynamic * 100)}%` }}
                />
              );
            })}
          </div>
        </div>
      </div>

      {!hasValidUrl && (
        <p className="text-[10.5px] text-[#c7b4e8]/65 mt-2">
          Upload your voice recording in Admin Studio → Extras to play it here with live waveform.
        </p>
      )}
      {error && <p className="text-[10.5px] text-[#e598aa] mt-2">{error}</p>}
    </div>
  );
}
