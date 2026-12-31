import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Gift,
  List,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CinemaOverlay } from '../../components/CinemaOverlay.tsx';
import { CountdownWidget } from '../../components/CountdownWidget.tsx';
import { LiveLoveClock } from '../../components/LiveLoveClock.tsx';
import { MediaFrame } from '../../components/MediaFrame.tsx';
import { PWAInstallButton } from '../../components/PWAInstallButton.tsx';
import { TouchLoveLayer } from '../../components/TouchLoveLayer.tsx';
import { ENV_CONFIG } from '../../lib/envConfig.ts';
import {
  getNotificationPermission,
  requestNotificationPermission,
  showLocalLoveNotification,
} from '../../lib/notifications.ts';
import { soundEngine } from '../../lib/soundEngine.ts';
import { loadNotifications } from '../../services/universeService.ts';
import { SceneVisual } from '../scenes/SceneVisuals.tsx';
import type {
  LoveNotificationDoc,
  MediaAssetDoc,
  PublicPublishedPayload,
  SceneDoc,
} from '../../types/universe.ts';

type PlayerState = 'intro' | 'playing' | 'paused' | 'transitioning' | 'ended';

interface CinematicPlayerProps {
  data: PublicPublishedPayload;
  isPreviewMode?: boolean;
  initialSceneId?: string;
  onExitPreview?: () => void;
  onOpenMagic: () => void;
}

function getTransitionVariants(type: SceneDoc['transitionType'], reduced: boolean) {
  if (reduced) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
    };
  }
  switch (type) {
    case 'soft-zoom':
      return {
        initial: { opacity: 0, scale: 1.06 },
        animate: { opacity: 1, scale: 1 },
        exit: { opacity: 0, scale: 0.98 },
      };
    case 'slide':
      return {
        initial: { opacity: 0, x: 36 },
        animate: { opacity: 1, x: 0 },
        exit: { opacity: 0, x: -36 },
      };
    case 'cinematic-reveal':
      return {
        initial: { opacity: 0, filter: 'blur(8px)', scale: 1.02 },
        animate: { opacity: 1, filter: 'blur(0px)', scale: 1 },
        exit: { opacity: 0, filter: 'blur(6px)' },
      };
    default:
      return {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
      };
  }
}

export function CinematicPlayer({
  data,
  isPreviewMode = false,
  initialSceneId,
  onExitPreview,
  onOpenMagic,
}: CinematicPlayerProps) {
  const scenes = useMemo(
    () =>
      [...(data.scenes || [])]
        .filter((s) => s.enabled !== false)
        .sort((a, b) => a.orderIndex - b.orderIndex),
    [data.scenes]
  );

  const startIdx = useMemo(() => {
    if (!initialSceneId) return 0;
    const found = scenes.findIndex((s) => s.id === initialSceneId);
    return found >= 0 ? found : 0;
  }, [initialSceneId, scenes]);

  const [playerState, setPlayerState] = useState<PlayerState>(isPreviewMode ? 'playing' : 'intro');
  const [currentIndex, setCurrentIndex] = useState(startIdx);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (isPreviewMode && initialSceneId) {
      setCurrentIndex(startIdx);
      setProgress(0);
      setPlayerState('playing');
    }
  }, [isPreviewMode, initialSceneId, startIdx]);

  useEffect(() => {
    if (currentIndex >= scenes.length && scenes.length > 0) {
      setCurrentIndex(scenes.length - 1);
    }
  }, [scenes.length, currentIndex]);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(
    data.globalVoiceEnabled && data.globalVoiceUrl
      ? data.globalVoiceVolume ?? 0.75
      : data.globalAudioVolume ?? 0.45
  );

  useEffect(() => {
    if (data.globalVoiceEnabled && data.globalVoiceUrl) {
      setVolume(data.globalVoiceVolume ?? 0.75);
    }
  }, [data.globalVoiceEnabled, data.globalVoiceUrl, data.globalVoiceVolume]);
  const [reducedMotion, setReducedMotion] = useState(() => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return true;
    }
    return Boolean(data.reducedMotionDefault);
  });
  const [autoAdvance, setAutoAdvance] = useState<boolean>(Boolean(data.autoAdvanceDefault));
  const [chaptersOpen, setChaptersOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<LoveNotificationDoc[]>([]);
  const [cinemaMode, setCinemaMode] = useState<boolean>(Boolean(data.filmGrainDefault));
  const [lightboxAsset, setLightboxAsset] = useState<MediaAssetDoc | null>(null);
  const [recordingState, setRecordingState] = useState<'idle' | 'recording' | 'error'>('idle');
  const [recordError, setRecordError] = useState('');
  const transitionLockRef = useRef(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    void loadNotifications().then(setNotifications);
  }, []);

  const handleEnableNotifications = async () => {
    const status = getNotificationPermission();
    if (status === 'granted') {
      showLocalLoveNotification('Our Little Universe', 'Love note notifications are active for Ashu.');
      return;
    }
    const next = await requestNotificationPermission();
    if (next === 'granted') {
      showLocalLoveNotification('Notifications Enabled', 'You will now receive sweet updates here.');
    }
  };

  const activeScene = scenes[currentIndex] || scenes[0];

  // Preload next scene backdrop image quietly
  useEffect(() => {
    const next = scenes[currentIndex + 1];
    if (next?.backgroundType === 'image' && next.backgroundUrl) {
      const img = new Image();
      img.src = next.backgroundUrl;
    }
  }, [currentIndex, scenes]);

  // Sync audio track to active scene (when global continuous voice is active, let it run uninterrupted)
  useEffect(() => {
    const globalVoiceOn = Boolean(data.globalVoiceEnabled && data.globalVoiceUrl?.trim());
    soundEngine.setMuted(muted);
    soundEngine.setVolume(volume);

    if (globalVoiceOn) {
      // Do not interrupt the continuous global voice on Intro, Pause, or scene changes
      return;
    }

    if (playerState === 'intro') return;
    if (playerState === 'paused') {
      soundEngine.setMuted(true);
      return;
    }

    const trackId = activeScene?.audioTrackId || data.globalAudioTrackId;
    const track = (data.audioTracks || []).find((t) => t.id === trackId) || null;
    if (track) {
      void soundEngine.playTrack(track, activeScene?.audioVolume ?? volume);
    }
  }, [
    playerState,
    activeScene,
    data.globalVoiceEnabled,
    data.globalVoiceUrl,
    data.globalAudioTrackId,
    data.audioTracks,
    muted,
    volume,
  ]);

  // Only stop per-scene tracks on unmount — leave global continuous voice running for /magic
  useEffect(() => {
    return () => {
      if (!soundEngine.isGlobalVoiceActive()) {
        soundEngine.stop();
      }
    };
  }, []);

  const goToScene = useCallback(
    (targetIdx: number) => {
      if (transitionLockRef.current) return;
      if (targetIdx < 0) return;
      if (targetIdx >= scenes.length) {
        setPlayerState('ended');
        return;
      }
      transitionLockRef.current = true;
      setPlayerState('transitioning');
      setCurrentIndex(targetIdx);
      setProgress(0);
      setChaptersOpen(false);
      window.setTimeout(() => {
        transitionLockRef.current = false;
        setPlayerState('playing');
      }, 360);
    },
    [scenes.length]
  );

  // Scene progress timer (only auto-advances when autoAdvance is enabled & playing)
  useEffect(() => {
    if (playerState !== 'playing' || !activeScene) return;
    const durationMs = Math.max(4, activeScene.durationSec || 12) * 1000;
    const start = performance.now() - progress * durationMs;
    const timer = window.setInterval(() => {
      const elapsed = performance.now() - start;
      const pct = Math.min(1, elapsed / durationMs);
      setProgress(pct);
      if (pct >= 1) {
        window.clearInterval(timer);
        if (autoAdvance) {
          if (currentIndex < scenes.length - 1) {
            goToScene(currentIndex + 1);
          } else if (data.showEndScreen !== false) {
            setPlayerState('ended');
          }
        }
      }
    }, 100);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playerState, currentIndex, activeScene?.durationSec, autoAdvance, scenes.length]);

  const handleStartFilm = () => {
    soundEngine.unlock();
    soundEngine.playChime();
    setCurrentIndex(0);
    setProgress(0);
    setPlayerState('playing');
  };

  const handleReplay = () => {
    soundEngine.unlock();
    soundEngine.playChime();
    setCurrentIndex(0);
    setProgress(0);
    setPlayerState('playing');
  };

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (lightboxAsset) {
        if (e.key === 'Escape') setLightboxAsset(null);
        return;
      }
      if (playerState === 'intro') return;
      if (e.key === 'ArrowRight') goToScene(currentIndex + 1);
      if (e.key === 'ArrowLeft') goToScene(Math.max(0, currentIndex - 1));
      if (e.key === ' ') {
        e.preventDefault();
        setPlayerState((s) => (s === 'playing' ? 'paused' : 'playing'));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentIndex, goToScene, lightboxAsset, playerState]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (playerState === 'intro' || playerState === 'ended' || chaptersOpen || lightboxAsset) return;
    const target = e.target as HTMLElement;
    if (target.closest('button, input, textarea, select, a, [data-swipe-ignore="true"], .overflow-x-auto')) {
      touchStartRef.current = null;
      return;
    }
    const touch = e.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) >= 60 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) {
        goToScene(currentIndex + 1);
      } else {
        goToScene(Math.max(0, currentIndex - 1));
      }
    }
  };

  // Honest browser screen-recording workflow (clearly labeled, never pretending to be server MP4 render)
  const handleToggleScreenRecord = async () => {
    if (recordingState === 'recording' && recorderRef.current) {
      recorderRef.current.stop();
      setRecordingState('idle');
      return;
    }
    setRecordError('');
    try {
      if (!navigator.mediaDevices?.getDisplayMedia || typeof MediaRecorder === 'undefined') {
        throw new Error('Screen recording is not supported in this browser.');
      }
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 30 },
        audio: true,
      });
      const chunks: BlobPart[] = [];
      const recorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
          ? 'video/webm;codecs=vp9'
          : 'video/webm',
      });
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'our-little-universe-recording.webm';
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
        setRecordingState('idle');
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecordingState('recording');
    } catch (err) {
      setRecordingState('error');
      setRecordError(err instanceof Error ? err.message : 'Screen capture cancelled.');
      window.setTimeout(() => setRecordingState('idle'), 3500);
    }
  };

  if (data.status === 'unpublished' && !isPreviewMode) {
    return (
      <div className="min-h-screen bg-[#08050d] text-[#f7f3f9] flex flex-col items-center justify-center p-6 text-center">
        <p className="font-display-serif text-4xl text-[#ecd6a8] mb-3">Our Little Universe</p>
        <p className="text-sm text-[#c7b4e8]/75 max-w-sm leading-relaxed">
          This story is currently paused while new memories are being arranged. Please check back soon.
        </p>
      </div>
    );
  }

  if (!activeScene) {
    return (
      <div className="min-h-screen bg-[#08050d] flex flex-col items-center justify-center p-6 text-center">
        <p className="font-display-serif text-3xl text-[#ecd6a8] mb-3">Our Little Universe</p>
        <p className="text-sm text-[#c7b4e8]/75 max-w-sm leading-relaxed">
          New chapters are being prepared right now. Please check back shortly.
        </p>
      </div>
    );
  }

  const variants = getTransitionVariants(activeScene.transitionType, reducedMotion);

  return (
    <div className="relative h-[100dvh] w-full bg-[#06030a] overflow-hidden">
      {/* Preview banner if launched from Admin Studio */}
      {isPreviewMode && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4 py-1.5 rounded-full bg-[#d8b46e] text-[#08050d] text-xs font-semibold shadow-xl">
          <span>Draft preview</span>
          {onExitPreview && (
            <button
              type="button"
              onClick={onExitPreview}
              className="underline hover:opacity-75 whitespace-nowrap"
            >
              Return to Studio
            </button>
          )}
        </div>
      )}

      {/* Full-Screen Responsive Cinema Viewport (mobile & laptop/desktop) */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative w-full h-[100dvh] overflow-hidden bg-[#08050d] flex flex-col"
      >
        <TouchLoveLayer reducedMotion={reducedMotion}>
        <CinemaOverlay enabled={cinemaMode} />
        {/* Background layer */}
        <AnimatePresence mode="sync">
          <motion.div
            key={`bg-${activeScene.id}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0.15 : Math.min(1.4, activeScene.transitionDurationSec || 1.1) }}
            className="absolute inset-0"
            style={{ backgroundColor: activeScene.backgroundColor || '#08050d' }}
          >
            {activeScene.backgroundType === 'image' && activeScene.backgroundUrl && (
              <motion.img
                src={activeScene.backgroundUrl}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                initial={
                  reducedMotion || activeScene.animationPreset === 'still'
                    ? undefined
                    : activeScene.animationPreset === 'parallax'
                    ? { scale: 1.09, y: -10 }
                    : activeScene.animationPreset === 'reveal'
                    ? { scale: 1.06, filter: 'blur(6px)' }
                    : { scale: 1.05 }
                }
                animate={
                  reducedMotion || activeScene.animationPreset === 'still'
                    ? undefined
                    : activeScene.animationPreset === 'parallax'
                    ? { scale: 1.01, y: 10 }
                    : { scale: 1, filter: 'blur(0px)' }
                }
                transition={{ duration: Math.max(8, activeScene.durationSec || 12), ease: 'easeOut' }}
                className="w-full h-full object-cover opacity-82"
              />
            )}
            {activeScene.backgroundType === 'video' && activeScene.backgroundUrl && (
              <video
                src={activeScene.backgroundUrl}
                muted
                loop
                autoPlay
                playsInline
                className="w-full h-full object-cover opacity-75"
              />
            )}
            {/* Measured scrim for WCAG AA text contrast across all scene frames */}
            <div className="absolute inset-0 bg-gradient-to-b from-[#08050d]/72 via-[#08050d]/38 to-[#08050d]/84" />
          </motion.div>
        </AnimatePresence>

        {/* Top progress bar & discreet chapter/admin header */}
        {playerState !== 'intro' && (
          <div className="absolute top-0 inset-x-0 z-30 px-4 md:px-8 pt-3 md:pt-4 pb-2 bg-gradient-to-b from-[#08050d]/80 to-transparent">
            <div className="flex gap-1 md:gap-1.5 mb-2.5" role="progressbar" aria-valuenow={currentIndex + 1} aria-valuemax={scenes.length}>
              {scenes.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => goToScene(idx)}
                  aria-label={`Go to ${s.title}`}
                  className="h-[3px] flex-1 bg-white/20 rounded-full overflow-hidden"
                >
                  <div
                    className="h-full bg-[#ecd6a8] transition-all duration-150"
                    style={{
                      width:
                        idx < currentIndex
                          ? '100%'
                          : idx === currentIndex
                          ? `${Math.round(progress * 100)}%`
                          : '0%',
                    }}
                  />
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between text-[11px] md:text-xs text-[#f7f3f9]/75">
              <button
                type="button"
                onClick={() => setChaptersOpen(true)}
                className="inline-flex items-center gap-1.5 hover:text-[#ecd6a8] transition-colors py-1"
              >
                <List className="w-3.5 h-3.5" />
                <span className="truncate max-w-[160px] sm:max-w-xs md:max-w-md">
                  {currentIndex + 1} / {scenes.length} · {activeScene.title}
                </span>
              </button>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onOpenMagic}
                  title="Open Magic Box & Keepsakes Page"
                  className="p-1.5 rounded-md text-[#ecd6a8] hover:bg-[#d8b46e]/15 transition-colors"
                >
                  <Gift className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setNotifOpen(true)}
                  title="Love Notes & Notifications"
                  className="p-1.5 rounded-md hover:text-[#ecd6a8] transition-colors"
                >
                  <Bell className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setCinemaMode((c) => !c)}
                  title={cinemaMode ? 'Disable 35mm Cinema Mode' : 'Enable 35mm Cinema Mode'}
                  className={`p-1.5 rounded-md transition-colors ${
                    cinemaMode ? 'text-[#d8b46e]' : 'hover:text-[#ecd6a8]'
                  }`}
                >
                  <Clapperboard className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setReducedMotion((r) => !r)}
                  title={reducedMotion ? 'Enable full motion' : 'Reduce motion'}
                  className={`p-1.5 rounded-md transition-colors ${
                    reducedMotion ? 'text-[#d8b46e]' : 'hover:text-[#ecd6a8]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleToggleScreenRecord}
                  title="Record Screen (browser capture, saves WebM)"
                  className={`p-1.5 rounded-md transition-colors ${
                    recordingState === 'recording' ? 'text-[#e598aa]' : 'hover:text-[#ecd6a8]'
                  }`}
                >
                  <Video className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            {recordError && (
              <p className="text-[11px] text-[#e598aa] text-right mt-1">{recordError}</p>
            )}
          </div>
        )}

        {/* Intro Screen (clear audio unlock interaction) */}
        <AnimatePresence mode="wait">
          {playerState === 'intro' ? (
            <motion.div
              key="intro-screen"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7 }}
              className="relative z-20 w-full h-full flex flex-col justify-between items-center text-center px-6 md:px-12 py-8 md:py-10 overflow-y-auto"
            >
              <div className="w-full max-w-6xl mx-auto flex items-center justify-between gap-2 shrink-0">
                <PWAInstallButton compact />
                <div className="ml-auto flex items-center gap-2">
                  {data.globalVoiceEnabled && data.globalVoiceUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.unlock();
                        setMuted((m) => !m);
                      }}
                      title={muted ? 'Unmute story voice' : 'Mute story voice'}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#c7b4e8]/25 bg-[#0a0612]/60 text-[11px] md:text-xs text-[#fff9ee]/90 hover:border-[#d8b46e]/45 transition-colors"
                    >
                      {muted ? <VolumeX className="w-3.5 h-3.5 text-[#c7b4e8]/70" /> : <Volume2 className="w-3.5 h-3.5 text-[#d8b46e]" />}
                      <span className="hidden sm:inline">{muted ? 'Voice Off' : 'Voice On'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onOpenMagic}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#d8b46e]/35 bg-[#d8b46e]/10 text-[11px] md:text-xs text-[#ecd6a8] hover:bg-[#d8b46e]/20 transition-colors"
                  >
                    <Gift className="w-3.5 h-3.5" />
                    Magic Box
                  </button>
                </div>
              </div>

              <div className="my-auto flex flex-col items-center py-4 max-w-3xl mx-auto">
                <p className="text-[11px] md:text-xs tracking-[0.26em] uppercase text-[#d8b46e] mb-4">
                  New Year 2027
                </p>
                <h1 className="font-display-serif text-5xl sm:text-6xl lg:text-7xl font-medium text-[#fff9ee] leading-[1.06] tracking-wide mb-3 [text-wrap:balance]">
                  {data.title || 'Our Little Universe'}
                </h1>
                <p className="font-display-serif italic text-xl md:text-2xl text-[#c7b4e8] mb-5">
                  {data.dedication || 'For Ashu'}
                </p>

                <div className="mb-3">
                  <LiveLoveClock startDateLabel={data.relationshipStartDate || '31 July 2023'} />
                </div>

                <div className="mb-6">
                  <CountdownWidget
                    label={data.countdownLabel || ENV_CONFIG.countdownLabel}
                    targetIso={data.countdownTarget || ENV_CONFIG.countdownTarget}
                    compact
                  />
                </div>

                <button
                  type="button"
                  onClick={handleStartFilm}
                  className="inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full bg-[#d8b46e] text-[#08050d] text-sm font-semibold shadow-[0_12px_36px_rgba(216,180,110,0.3)] hover:bg-[#ecd6a8] transition-colors"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Begin our story
                </button>
                <p className="text-[11px] md:text-xs text-[#c7b4e8]/60 mt-4">
                  Tap anywhere for hearts · Swipe or use arrow keys to navigate
                </p>
              </div>

              <p className="text-[11px] md:text-xs text-[#c7b4e8]/55 tracking-wide shrink-0">
                Since {data.relationshipStartDate || '31 July 2023'}
              </p>
            </motion.div>
          ) : playerState === 'ended' ? (
            <motion.div
              key="end-screen"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="relative z-20 w-full h-full flex flex-col items-center justify-center text-center px-6 md:px-12"
            >
              <p className="text-[11px] md:text-xs tracking-[0.24em] uppercase text-[#d8b46e] mb-3">
                The end of chapter one
              </p>
              <h2 className="font-display-serif text-4xl md:text-6xl text-[#fff9ee] mb-3 max-w-3xl [text-wrap:balance]">
                Forever has a beautiful beginning.
              </h2>
              <p className="text-sm md:text-base text-[#c7b4e8]/75 mb-8 max-w-xl">
                From {data.relationshipStartDate || '31 July 2023'} to every tomorrow ahead.
              </p>
              <button
                type="button"
                onClick={handleReplay}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#d8b46e] text-[#08050d] text-sm font-semibold hover:bg-[#ecd6a8] transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Watch again
              </button>
            </motion.div>
          ) : (
            <motion.div
              key={`scene-${activeScene.id}`}
              initial={variants.initial}
              animate={variants.animate}
              exit={variants.exit}
              transition={{ duration: reducedMotion ? 0.15 : 0.75, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0"
            >
              <SceneVisual
                scene={activeScene}
                memories={data.memories || []}
                media={data.media || []}
                letterConfig={data.letterConfig}
                relationshipStartDate={data.relationshipStartDate || '31 July 2023'}
                voiceNoteUrl={data.voiceNoteUrl}
                voiceNoteTitle={data.voiceNoteTitle}
                reducedMotion={reducedMotion}
                onSelectMedia={(asset) => setLightboxAsset(asset)}
                onReplayFilm={handleReplay}
                onLetterInteract={() => {
                  soundEngine.unlock();
                  soundEngine.playChime();
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom cinematic playback control bar */}
        {playerState !== 'intro' && (
          <div className="absolute bottom-0 inset-x-0 z-30 px-4 md:px-8 pb-4 md:pb-5 pt-8 bg-gradient-to-t from-[#08050d]/95 via-[#08050d]/70 to-transparent flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                className="w-9 h-9 rounded-full flex items-center justify-center text-[#f7f3f9]/85 hover:bg-white/10 transition-colors"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                aria-label="Volume"
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setVolume(v);
                  if (v > 0 && muted) setMuted(false);
                }}
                className="w-16 accent-[#d8b46e] hidden sm:block"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => goToScene(currentIndex - 1)}
                aria-label="Previous scene"
                className="w-10 h-10 rounded-full flex items-center justify-center text-[#f7f3f9] hover:bg-white/10 disabled:opacity-30 transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => setPlayerState((s) => (s === 'playing' ? 'paused' : 'playing'))}
                aria-label={playerState === 'playing' ? 'Pause' : 'Play'}
                className="w-11 h-11 rounded-full bg-[#d8b46e] text-[#08050d] flex items-center justify-center hover:bg-[#ecd6a8] transition-colors shadow-lg"
              >
                {playerState === 'playing' ? (
                  <Pause className="w-4.5 h-4.5 fill-current" />
                ) : (
                  <Play className="w-4.5 h-4.5 fill-current ml-0.5" />
                )}
              </button>

              <button
                type="button"
                disabled={currentIndex >= scenes.length - 1 && data.showEndScreen === false}
                onClick={() => goToScene(currentIndex + 1)}
                aria-label="Next scene"
                className="w-10 h-10 rounded-full flex items-center justify-center text-[#f7f3f9] hover:bg-white/10 disabled:opacity-30 transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setAutoAdvance((a) => !a)}
              className={`text-[11px] px-2.5 py-1.5 rounded-md transition-colors whitespace-nowrap ${
                autoAdvance
                  ? 'text-[#d8b46e] bg-[#d8b46e]/12'
                  : 'text-[#c7b4e8]/65 hover:text-[#f7f3f9]'
              }`}
              title="Toggle automatic scene advance"
            >
              {autoAdvance ? 'Auto' : 'Manual'}
            </button>
          </div>
        )}

        {/* Chapter Drawer */}
        <AnimatePresence>
          {chaptersOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-40 bg-[#08050d]/92 backdrop-blur-md flex flex-col p-6 md:p-10"
            >
              <div className="flex flex-col flex-1 min-h-0 max-w-xl w-full mx-auto">
              <div className="flex items-center justify-between mb-6 shrink-0">
                <h3 className="font-display-serif text-2xl md:text-3xl text-[#ecd6a8]">Chapters</h3>
                <button
                  type="button"
                  onClick={() => setChaptersOpen(false)}
                  aria-label="Close chapters"
                  className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto flex flex-col gap-1.5 pr-1">
                {scenes.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => goToScene(idx)}
                    className={`w-full text-left px-3.5 py-3 rounded-lg transition-colors flex items-center justify-between gap-3 ${
                      idx === currentIndex
                        ? 'bg-[#d8b46e]/16 text-[#ecd6a8]'
                        : 'hover:bg-white/6 text-[#f7f3f9]/85'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] text-[#c7b4e8]/60">{s.chapterLabel || `Chapter ${idx + 1}`}</p>
                      <p className="font-display-serif text-lg truncate">{s.title}</p>
                    </div>
                    <span className="text-[11px] tabular-nums-clean text-[#c7b4e8]/55 shrink-0">
                      {s.durationSec}s
                    </span>
                  </button>
                ))}
              </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Media Lightbox */}
        <AnimatePresence>
          {lightboxAsset && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setLightboxAsset(null)}
              className="absolute inset-0 z-50 bg-black/92 backdrop-blur-md flex flex-col items-center justify-center p-5"
            >
              <button
                type="button"
                onClick={() => setLightboxAsset(null)}
                aria-label="Close viewer"
                className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="w-full max-w-[340px] md:max-w-[440px]" onClick={(e) => e.stopPropagation()}>
                <MediaFrame
                  asset={lightboxAsset}
                  aspectClass="aspect-[4/5] rounded-xl"
                  autoPlayVideo={false}
                />
                {(lightboxAsset.caption || lightboxAsset.dateLabel || lightboxAsset.location) && (
                  <div className="text-center mt-4">
                    {lightboxAsset.caption && (
                      <p className="font-display-serif text-xl text-[#fff9ee]">{lightboxAsset.caption}</p>
                    )}
                    <p className="text-xs text-[#c7b4e8]/75 mt-1">
                      {[lightboxAsset.dateLabel, lightboxAsset.location].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Notifications Drawer */}
        <AnimatePresence>
          {notifOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setNotifOpen(false)}
              className="absolute inset-0 z-50 bg-[#08050d]/88 backdrop-blur-md flex items-center justify-center p-5"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.94, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[330px] md:max-w-md rounded-2xl border border-[#d8b46e]/30 bg-[#140b22] p-5 md:p-6 flex flex-col gap-3 shadow-2xl"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display-serif text-2xl text-[#ecd6a8]">Love Notes</h3>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="p-1 text-[#c7b4e8]/75 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => void handleEnableNotifications()}
                  className="w-full py-2 rounded-xl bg-[#d8b46e]/16 border border-[#d8b46e]/35 text-xs text-[#ecd6a8] hover:bg-[#d8b46e]/25 inline-flex items-center justify-center gap-1.5"
                >
                  <Bell className="w-3.5 h-3.5" />
                  Enable Push Notifications
                </button>
                <div className="flex flex-col gap-2 max-h-[240px] overflow-y-auto">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className="rounded-xl border border-[#c7b4e8]/15 bg-[#0d0716] p-3 text-left"
                    >
                      <p className="text-xs font-medium text-[#fff9ee]">{n.title}</p>
                      <p className="text-[11px] text-[#c7b4e8]/80 mt-0.5 leading-relaxed">{n.body}</p>
                    </div>
                  ))}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
        </TouchLoveLayer>
      </div>
    </div>
  );
}
