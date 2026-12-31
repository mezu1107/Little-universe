import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Heart, MapPin, Play, RotateCcw, Sparkles, X } from 'lucide-react';
import { LiveLoveClock } from '../../components/LiveLoveClock.tsx';
import { MediaFrame } from '../../components/MediaFrame.tsx';
import { VoiceNotePlayer } from '../../components/VoiceNotePlayer.tsx';
import { soundEngine } from '../../lib/soundEngine.ts';
import { PolaroidSwipeStack } from '../magic/PolaroidSwipeStack.tsx';
import { AmbientMotes } from './AmbientMotes.tsx';
import { DistanceMapScene } from './DistanceMapScene.tsx';
import { EnvelopeLetterScene } from './EnvelopeLetterScene.tsx';
import { ParticleHeartCanvas } from './ParticleHeartCanvas.tsx';
import { WishLanternScene } from './WishLanternScene.tsx';
import type {
  LetterConfig,
  MediaAssetDoc,
  MemoryDoc,
  SceneDoc,
} from '../../types/universe.ts';

interface SceneVisualProps {
  scene: SceneDoc;
  memories: MemoryDoc[];
  media: MediaAssetDoc[];
  letterConfig: LetterConfig;
  relationshipStartDate: string;
  voiceNoteUrl?: string;
  voiceNoteTitle?: string;
  reducedMotion: boolean;
  onSelectMedia: (asset: MediaAssetDoc) => void;
  onReplayFilm: () => void;
  onLetterInteract?: () => void;
}

function getSceneMedia(scene: SceneDoc, media: MediaAssetDoc[]): MediaAssetDoc[] {
  const byId = new Map(media.map((m) => [m.id, m]));
  return (scene.mediaIds || []).map((id) => byId.get(id)).filter((x): x is MediaAssetDoc => Boolean(x));
}

function alignClass(alignment: SceneDoc['alignment']) {
  if (alignment === 'left') return 'text-left items-start';
  if (alignment === 'right') return 'text-right items-end';
  return 'text-center items-center';
}

function parseSubtitleList(subtitle: string, fallback: string[]): string[] {
  const parts = (subtitle || '')
    .split(/[·,&|/]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length >= 2 ? parts : fallback;
}

function FirstMeetingsChapter({
  scene,
  memories,
  media,
  reducedMotion,
  onSelectMedia,
}: {
  scene: SceneDoc;
  memories: MemoryDoc[];
  media: MediaAssetDoc[];
  reducedMotion: boolean;
  onSelectMedia: (asset: MediaAssetDoc) => void;
}) {
  const attachedMedia = getSceneMedia(scene, media);
  const mediaById = new Map(media.map((m) => [m.id, m]));
  const meetingMemories = memories.filter((m) => m.highlightInMeetings);
  const [sequenceKey, setSequenceKey] = useState(0);
  const [keepsakeIdx, setKeepsakeIdx] = useState<number | null>(null);
  const [revealedCount, setRevealedCount] = useState(() =>
    reducedMotion ? meetingMemories.length : 0
  );
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);

  // Pace controlled by Admin Panel (textEntranceSec clamped to comfortable cinema rhythm)
  const stepMs = Math.max(420, Math.min(2400, Math.round((scene.textEntranceSec || 0.9) * 1000)));
  const totalCount = meetingMemories.length;

  useEffect(() => {
    if (reducedMotion || scene.animationPreset === 'still') {
      setRevealedCount(totalCount);
      return;
    }
    setRevealedCount(0);
    let current = 0;
    // Slight opening pause so heading & divider land before card 1 arrives
    let stepTimer: number | null = null;
    const startTimer = window.setTimeout(() => {
      current = 1;
      setRevealedCount(1);
      if (totalCount > 1) {
        stepTimer = window.setInterval(() => {
          current += 1;
          setRevealedCount(current);
          if (current >= totalCount && stepTimer !== null) {
            window.clearInterval(stepTimer);
          }
        }, stepMs);
      }
    }, 520);

    return () => {
      window.clearTimeout(startTimer);
      if (stepTimer !== null) window.clearInterval(stepTimer);
    };
  }, [sequenceKey, totalCount, stepMs, reducedMotion, scene.animationPreset]);

  // Gently auto-scroll to keep the newest revealed card in comfortable view
  useEffect(() => {
    if (reducedMotion || revealedCount <= 0) return;
    const el = cardRefs.current[revealedCount - 1];
    if (el && scrollRef.current) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [revealedCount, reducedMotion]);

  const progressRatio = totalCount > 0 ? Math.min(1, revealedCount / totalCount) : 0;

  return (
    <div
      ref={scrollRef}
      className="relative z-10 w-full h-full flex flex-col px-5 pt-16 pb-24 overflow-y-auto scroll-smooth"
    >
      <AmbientMotes reducedMotion={reducedMotion} tone="gold" count={12} />

      {/* Chapter Heading with sequential entrance */}
      <div className="relative text-center mb-5 shrink-0">
        <motion.p
          key={`ch3-lbl-${sequenceKey}`}
          initial={reducedMotion ? false : { opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="text-[11px] tracking-[0.24em] uppercase text-[#d8b46e]/90 mb-1"
        >
          {scene.chapterLabel || 'Chapter 03'}
        </motion.p>
        <motion.h2
          key={`ch3-title-${sequenceKey}`}
          initial={reducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
          className="font-display-serif text-3xl sm:text-4xl md:text-5xl text-[#fff9ee] tracking-wide"
        >
          {scene.title}
        </motion.h2>
        {scene.subtitle && (
          <motion.p
            key={`ch3-sub-${sequenceKey}`}
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.65, delay: 0.26 }}
            className="text-xs md:text-sm text-[#c7b4e8]/80 mt-1"
          >
            {scene.subtitle}
          </motion.p>
        )}

        {/* Animated champagne divider */}
        <motion.div
          key={`ch3-line-${sequenceKey}`}
          initial={reducedMotion ? false : { scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ duration: 0.9, delay: 0.32, ease: [0.16, 1, 0.3, 1] }}
          className="h-[1px] w-24 md:w-32 mx-auto mt-3 bg-gradient-to-r from-transparent via-[#d8b46e]/80 to-transparent"
        />

        {scene.lines[0] && (
          <motion.p
            key={`ch3-poet-${sequenceKey}`}
            initial={reducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.42 }}
            className="font-display-serif italic text-[15px] md:text-lg text-[#ecd6a8]/85 mt-2.5 max-w-[290px] md:max-w-xl mx-auto"
          >
            {scene.lines[0]}
          </motion.p>
        )}
      </div>

      {/* Empty state if admin unchecked all featured meetings */}
      {meetingMemories.length === 0 ? (
        <div className="my-auto text-center rounded-xl border border-[#c7b4e8]/20 bg-[#130b1f]/75 p-6 max-w-[300px] md:max-w-md mx-auto">
          <p className="font-display-serif text-xl text-[#ecd6a8] mb-1">No meetings selected</p>
          <p className="text-xs text-[#c7b4e8]/70">
            In Admin Studio → Timeline, enable “Feature in Scene 03” on your meetup milestones.
          </p>
        </div>
      ) : (
        /* Animated Vertical Constellation Timeline — Cards appear ONE BY ONE */
        <div className="relative max-w-[348px] md:max-w-2xl lg:max-w-3xl w-full mx-auto pl-6 md:pl-8 pb-4">
          {/* Background guide spine */}
          <div
            aria-hidden="true"
            className="absolute left-[9px] top-3 bottom-6 w-[1.5px] bg-[#c7b4e8]/18 rounded-full"
          />
          {/* Animated glowing gold progress spine growing down with each card */}
          <motion.div
            aria-hidden="true"
            className="absolute left-[9px] top-3 w-[1.5px] origin-top rounded-full bg-gradient-to-b from-[#ecd6a8] via-[#e598aa] to-[#d8b46e] shadow-[0_0_12px_rgba(236,214,168,0.65)]"
            initial={false}
            animate={{ height: `${Math.max(0, progressRatio * 94)}%` }}
            transition={{ duration: reducedMotion ? 0 : 0.65, ease: [0.16, 1, 0.3, 1] }}
          />

          <div className="flex flex-col gap-3.5">
            {meetingMemories.map((mem, idx) => {
              const isVisible = idx < revealedCount;
              const isNewest = idx === revealedCount - 1 && revealedCount < totalCount;
              const firstAsset =
                (mem.mediaIds || []).map((id) => mediaById.get(id)).find(Boolean) ||
                attachedMedia[idx] ||
                (media.length > 0 ? media[idx % media.length] : null);

              return (
                <div
                  key={`${mem.id}-${sequenceKey}`}
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  className="relative"
                >
                  {/* Glowing timeline star dot */}
                  <motion.span
                    aria-hidden="true"
                    initial={reducedMotion ? false : { scale: 0, opacity: 0 }}
                    animate={
                      isVisible
                        ? {
                            scale: isNewest ? [0.8, 1.35, 1.05] : 1,
                            opacity: 1,
                          }
                        : { scale: 0, opacity: 0 }
                    }
                    transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                    className={`absolute -left-[20px] top-1/2 -translate-y-1/2 w-[11px] h-[11px] rounded-full border ${
                      isNewest
                        ? 'bg-[#fff7e2] border-[#d8b46e] shadow-[0_0_14px_4px_rgba(236,214,168,0.75)]'
                        : 'bg-[#d8b46e] border-[#fff7e2]/70 shadow-[0_0_8px_1px_rgba(216,180,110,0.45)]'
                    }`}
                  />

                  {/* Animated Memory Card */}
                  <motion.div
                    initial={
                      reducedMotion
                        ? { opacity: 1 }
                        : { opacity: 0, y: 22, x: 10, scale: 0.95, filter: 'blur(4px)' }
                    }
                    animate={
                      isVisible
                        ? { opacity: 1, y: 0, x: 0, scale: 1, filter: 'blur(0px)' }
                        : { opacity: 0, y: 22, x: 10, scale: 0.95, filter: 'blur(4px)' }
                    }
                    whileHover={reducedMotion || !isVisible ? undefined : { y: -2, scale: 1.01 }}
                    transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                    onClick={
                      isVisible
                        ? () => {
                            soundEngine.playSparkle();
                            setKeepsakeIdx(idx);
                          }
                        : undefined
                    }
                    className={`relative overflow-hidden flex items-stretch gap-3 rounded-xl bg-gradient-to-br from-[#1b112b]/90 via-[#130b1f]/88 to-[#0e0817]/90 border p-2.5 backdrop-blur-md transition-colors ${
                      isNewest
                        ? 'border-[#ecd6a8]/55 shadow-[0_12px_30px_rgba(216,180,110,0.16)]'
                        : 'border-[#c7b4e8]/20 shadow-[0_8px_24px_rgba(0,0,0,0.35)]'
                    } ${isVisible ? 'cursor-pointer hover:border-[#d8b46e]/65' : ''}`}
                  >
                    {/* Subtle golden sheen sweep when the card lands */}
                    {isVisible && !reducedMotion && (
                      <motion.div
                        aria-hidden="true"
                        initial={{ x: '-110%', opacity: 0.65 }}
                        animate={{ x: '130%', opacity: 0 }}
                        transition={{ duration: 1.05, delay: 0.15, ease: 'easeOut' }}
                        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-[#ecd6a8]/18 to-transparent"
                      />
                    )}

                    <motion.div
                      initial={reducedMotion ? false : { scale: 1.08 }}
                      animate={isVisible ? { scale: 1 } : { scale: 1.08 }}
                      transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                      className="shrink-0"
                    >
                      <MediaFrame
                        asset={firstAsset}
                        aspectClass="w-20 h-20 shrink-0 rounded-lg"
                        placeholderTitle={mem.customLabel || 'Meetup'}
                        placeholderSubtitle=""
                      />
                    </motion.div>

                    <div className="flex flex-col justify-center min-w-0 flex-1 pr-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-display-serif text-lg text-[#ecd6a8] leading-tight">
                          {mem.dateLabel}
                        </p>
                        {mem.customLabel && (
                          <span className="text-[10px] text-[#e598aa]/85 tracking-wide shrink-0">
                            {mem.customLabel}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#f7f3f9]/92 font-medium mt-0.5 truncate">
                        {mem.title}
                      </p>
                      {(mem.location || mem.description) && (
                        <p className="text-[11px] text-[#c7b4e8]/68 mt-0.5 truncate">
                          {mem.location || mem.description}
                        </p>
                      )}
                    </div>
                  </motion.div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Closing poetic line & Replay Sequence control after all cards arrive */}
      <AnimatePresence>
        {revealedCount >= totalCount && totalCount > 0 && (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7 }}
            className="mt-3 text-center flex flex-col items-center gap-2 shrink-0"
          >
            {scene.lines[1] && (
              <p className="text-xs text-[#f7f3f9]/80 max-w-[280px] leading-relaxed">
                {scene.lines[1]}
              </p>
            )}
            <p className="text-[11px] text-[#c7b4e8]/55">Tap any date card to open its keepsake</p>
            <button
              type="button"
              onClick={() => setSequenceKey((k) => k + 1)}
              className="inline-flex items-center gap-1.5 text-[11px] text-[#d8b46e]/85 hover:text-[#fff3d6] transition-colors px-3 py-1.5 rounded-full border border-[#d8b46e]/25 bg-[#d8b46e]/8"
            >
              <RotateCcw className="w-3 h-3" />
              Replay sequence
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive Keepsake Modal for ANY Chapter 3 meetup card */}
      <AnimatePresence>
        {keepsakeIdx !== null && meetingMemories[keepsakeIdx] && (() => {
          const mem = meetingMemories[keepsakeIdx];
          const memAsset =
            (mem.mediaIds || []).map((id) => mediaById.get(id)).find(Boolean) ||
            attachedMedia[keepsakeIdx] ||
            (media.length > 0 ? media[keepsakeIdx % media.length] : null);
          return (
            <motion.div
              key="keepsake-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setKeepsakeIdx(null)}
              className="absolute inset-0 z-40 bg-[#08050d]/88 backdrop-blur-md flex items-center justify-center p-5"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.92, y: 18 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: 12 }}
                transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[320px] md:max-w-md rounded-2xl border border-[#d8b46e]/35 bg-[#150c24] p-4 md:p-6 shadow-2xl flex flex-col gap-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] tracking-[0.2em] uppercase text-[#d8b46e]">
                    {mem.customLabel || 'Memory'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setKeepsakeIdx(null)}
                    aria-label="Close keepsake"
                    className="p-1 text-[#c7b4e8]/70 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <MediaFrame
                  asset={memAsset}
                  aspectClass="aspect-[4/3] rounded-xl"
                  placeholderTitle={mem.dateLabel}
                  placeholderSubtitle="Upload photo or video in Studio"
                  onClick={memAsset ? () => onSelectMedia(memAsset) : undefined}
                />

                <div className="text-center px-1">
                  <p className="font-display-serif text-2xl text-[#ecd6a8]">{mem.dateLabel}</p>
                  <p className="text-sm font-medium text-[#fff9ee] mt-0.5">{mem.title}</p>
                  {mem.location && (
                    <p className="text-xs text-[#e598aa]/85 mt-1 inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {mem.location}
                    </p>
                  )}
                  {mem.description && (
                    <p className="text-xs text-[#c7b4e8]/80 leading-relaxed mt-2">
                      {mem.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#c7b4e8]/12">
                  <button
                    type="button"
                    disabled={keepsakeIdx <= 0}
                    onClick={() => setKeepsakeIdx((i) => (i !== null && i > 0 ? i - 1 : i))}
                    className="inline-flex items-center gap-1 text-xs text-[#c7b4e8]/80 hover:text-[#ecd6a8] disabled:opacity-30 px-2 py-1"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Prev
                  </button>
                  <span className="text-[11px] tabular-nums-clean text-[#c7b4e8]/55">
                    {keepsakeIdx + 1} / {meetingMemories.length}
                  </span>
                  <button
                    type="button"
                    disabled={keepsakeIdx >= meetingMemories.length - 1}
                    onClick={() =>
                      setKeepsakeIdx((i) =>
                        i !== null && i < meetingMemories.length - 1 ? i + 1 : i
                      )
                    }
                    className="inline-flex items-center gap-1 text-xs text-[#c7b4e8]/80 hover:text-[#ecd6a8] disabled:opacity-30 px-2 py-1"
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </div>
  );
}

export function SceneVisual({
  scene,
  memories,
  media,
  letterConfig,
  relationshipStartDate,
  voiceNoteUrl,
  voiceNoteTitle,
  reducedMotion,
  onSelectMedia,
  onReplayFilm,
  onLetterInteract,
}: SceneVisualProps) {
  const attachedMedia = getSceneMedia(scene, media);
  const allMedia = media;
  const align = alignClass(scene.alignment);
  const stagger = Math.max(0.28, Math.min(1.4, scene.textEntranceSec || 0.6));
  const isStill = reducedMotion || scene.animationPreset === 'still';

  const lineAnim = (delay: number, yOffset = 16) =>
    isStill
      ? {}
      : {
          initial: { opacity: 0, y: yOffset, filter: 'blur(3px)' },
          animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
          transition: { duration: 0.85, delay, ease: [0.16, 1, 0.3, 1] as const },
        };

  const [heartbeatActive, setHeartbeatActive] = useState(false);
  const [fireworkBurst, setFireworkBurst] = useState(0);
  const [polaroidStackMode, setPolaroidStackMode] = useState(false);
  const heartbeatTimerRef = useRef<number | null>(null);

  const startHeartbeat = () => {
    setHeartbeatActive(true);
    soundEngine.unlock();
    soundEngine.playHeartbeat();
    if (navigator.vibrate) {
      try {
        navigator.vibrate([22, 160, 16]);
      } catch {
        // Ignore
      }
    }
    if (heartbeatTimerRef.current !== null) window.clearInterval(heartbeatTimerRef.current);
    heartbeatTimerRef.current = window.setInterval(() => {
      soundEngine.playHeartbeat();
      if (navigator.vibrate) {
        try {
          navigator.vibrate([22, 160, 16]);
        } catch {
          // Ignore
        }
      }
    }, 980);
  };

  const stopHeartbeat = () => {
    setHeartbeatActive(false);
    if (heartbeatTimerRef.current !== null) {
      window.clearInterval(heartbeatTimerRef.current);
      heartbeatTimerRef.current = null;
    }
  };

  useEffect(() => () => stopHeartbeat(), []);

  if (scene.sceneType === 'beginning') {
    return (
      <div className="relative z-10 w-full h-full flex flex-col justify-between px-7 pt-20 pb-28">
        <ParticleHeartCanvas reducedMotion={isStill} mode="ambient" />
        <AmbientMotes reducedMotion={isStill} tone="gold" count={14} />

        {/* Warm heartbeat pulse overlay while pressing the glowing core */}
        <AnimatePresence>
          {heartbeatActive && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: [0.18, 0.42, 0.18] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.98, repeat: Infinity }}
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(229,152,170,0.34)_0%,transparent_72%)]"
            />
          )}
        </AnimatePresence>

        <motion.div {...lineAnim(0.1, -8)} className="text-center">
          <p className="text-[11px] tracking-[0.24em] uppercase text-[#d8b46e]/90">
            {scene.chapterLabel || 'Chapter 01'}
          </p>
        </motion.div>

        {/* Two converging stars joined by a delicate beam of light */}
        <div className="relative flex flex-col items-center justify-center my-auto">
          <button
            type="button"
            onPointerDown={startHeartbeat}
            onPointerUp={stopHeartbeat}
            onPointerLeave={stopHeartbeat}
            onPointerCancel={stopHeartbeat}
            aria-label="Hold to feel the heartbeat"
            className="relative w-full max-w-[290px] h-32 flex items-center justify-center mb-6 select-none touch-none"
          >
            {/* Soft aura at collision midpoint */}
            <motion.div
              aria-hidden="true"
              initial={isStill ? { opacity: 0.45, scale: 1 } : { opacity: 0, scale: 0.4 }}
              animate={
                heartbeatActive
                  ? { opacity: [0.55, 0.95, 0.55], scale: [1, 1.38, 1] }
                  : isStill
                  ? { opacity: 0.45, scale: 1 }
                  : { opacity: [0, 0.65, 0.4], scale: [0.4, 1.3, 1] }
              }
              transition={{ duration: heartbeatActive ? 0.98 : 2.6, repeat: heartbeatActive ? Infinity : 0, delay: heartbeatActive ? 0 : 1.0, ease: 'easeOut' }}
              className="absolute w-32 h-32 rounded-full bg-[radial-gradient(circle,rgba(236,214,168,0.3)_0%,rgba(229,152,170,0.16)_45%,transparent_72%)]"
            />
            {/* Orbit ring */}
            <motion.div
              aria-hidden="true"
              initial={isStill ? { opacity: 0.25 } : { opacity: 0, scale: 0.7 }}
              animate={{ opacity: 0.28, scale: heartbeatActive ? 1.12 : 1 }}
              transition={{ duration: 0.8 }}
              className="absolute w-44 h-16 rounded-full border border-[#d8b46e]/25"
            />
            {/* Connecting beam */}
            <motion.div
              initial={isStill ? { scaleX: 1, opacity: 0.9 } : { scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 0.92 }}
              transition={{ duration: 2.2, delay: 0.85, ease: [0.16, 1, 0.3, 1] }}
              className="absolute h-[1.5px] w-40 bg-gradient-to-r from-[#ecd6a8]/30 via-[#fff7e2] to-[#e598aa]/85 shadow-[0_0_18px_rgba(236,214,168,0.9)]"
            />
            {/* Star 1 */}
            <motion.div
              initial={isStill ? { x: -72 } : { x: -125, opacity: 0 }}
              animate={isStill ? { x: -72 } : { x: heartbeatActive ? -48 : -72, opacity: 1, scale: heartbeatActive ? 1.3 : 1 }}
              transition={{ duration: heartbeatActive ? 0.5 : 1.9, ease: [0.16, 1, 0.3, 1] }}
              className="absolute w-3.5 h-3.5 rounded-full bg-[#fff7e2] shadow-[0_0_26px_9px_rgba(216,180,110,0.68)]"
            />
            {/* Star 2 */}
            <motion.div
              initial={isStill ? { x: 72 } : { x: 125, opacity: 0 }}
              animate={isStill ? { x: 72 } : { x: heartbeatActive ? 48 : 72, opacity: 1, scale: heartbeatActive ? 1.3 : 1 }}
              transition={{ duration: heartbeatActive ? 0.5 : 1.9, delay: heartbeatActive ? 0 : 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="absolute w-3.5 h-3.5 rounded-full bg-[#ffe6ec] shadow-[0_0_26px_9px_rgba(229,152,170,0.62)]"
            />
          </button>

          <motion.h1
            {...lineAnim(0.35)}
            className="font-display-serif text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-medium text-[#fff9ee] tracking-wide mb-2 text-center [text-wrap:balance]"
          >
            {scene.title}
          </motion.h1>
          <motion.p
            {...lineAnim(0.35 + stagger * 0.6)}
            className="font-display-serif italic text-xl md:text-2xl text-[#d8b46e] mb-2.5 text-center"
          >
            {scene.subtitle}
          </motion.p>
          <motion.div {...lineAnim(0.75)} className="mb-5">
            <LiveLoveClock startDateLabel={relationshipStartDate} compact />
          </motion.div>

          <div className={`flex flex-col gap-2.5 max-w-[300px] md:max-w-xl ${align}`}>
            {scene.lines.map((line, i) => (
              <motion.p
                key={`${scene.id}-l-${i}`}
                {...lineAnim(0.95 + i * stagger)}
                className="text-[15px] md:text-lg leading-relaxed text-[#f7f3f9]/90"
              >
                {line}
              </motion.p>
            ))}
          </div>

          <motion.p
            {...lineAnim(1.8)}
            className="text-[11px] text-[#e598aa]/75 mt-5"
          >
            {heartbeatActive ? 'Two hearts, one rhythm…' : 'Press & hold the stars to feel the heartbeat'}
          </motion.p>
        </div>
        <div className="h-4" />
      </div>
    );
  }

  if (scene.sceneType === 'two_cities') {
    return (
      <DistanceMapScene
        scene={scene}
        memories={memories}
        media={media}
        reducedMotion={reducedMotion}
        onSelectMedia={onSelectMedia}
      />
    );
  }

  if (scene.sceneType === 'first_meetings') {
    return (
      <FirstMeetingsChapter
        scene={scene}
        memories={memories}
        media={media}
        reducedMotion={reducedMotion}
        onSelectMedia={onSelectMedia}
      />
    );
  }

  if (scene.sceneType === 'journeys') {
    const places = parseSubtitleList(scene.subtitle, [
      'Bahawalnagar',
      'Bahawalpur',
      'Islamabad',
      'Murree',
    ]);
    const stopCount = Math.min(places.length, 6);
    const journeyTagged = allMedia.filter((m) =>
      /murree|bahawalpur|bwp|mountain|trip|drive|night/i.test(
        `${m.location} ${m.caption} ${(m.tags || []).join(' ')} ${m.fileName}`
      )
    );
    const journeyPool =
      attachedMedia.length > 0 ? attachedMedia : journeyTagged.length > 0 ? journeyTagged : allMedia;
    const journeyAsset0 = journeyPool[0] || null;
    const journeyAsset1 = journeyPool[1] || (journeyPool.length > 1 ? journeyPool[1] : null);

    return (
      <div className="relative z-10 w-full h-full flex flex-col justify-between px-6 pt-16 pb-24">
        <AmbientMotes reducedMotion={isStill} tone="lavender" count={12} />

        <div className="text-center">
          <motion.p
            {...lineAnim(0.08, -8)}
            className="text-[11px] tracking-[0.24em] uppercase text-[#d8b46e]/90 mb-1"
          >
            {scene.chapterLabel || 'Chapter 04'}
          </motion.p>
          <motion.h2
            {...lineAnim(0.24)}
            className="font-display-serif text-3xl sm:text-4xl md:text-5xl text-[#fff9ee] tracking-wide [text-wrap:balance]"
          >
            {scene.title}
          </motion.h2>
        </div>

        <div className="my-auto flex flex-col items-center gap-5 md:gap-6 w-full max-w-[336px] md:max-w-2xl lg:max-w-3xl mx-auto">
          {/* Sequential animated journey stops dynamically from Admin subtitle */}
          <div className="relative w-full py-2">
            <motion.svg
              viewBox="0 0 320 42"
              className="w-full h-10 overflow-visible"
              aria-hidden="true"
            >
              <motion.path
                d="M 24 22 Q 100 4 160 22 T 296 22"
                fill="none"
                stroke="rgba(236,214,168,0.55)"
                strokeWidth="1.8"
                strokeDasharray="4 5"
                initial={isStill ? { pathLength: 1 } : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 2.2, delay: 0.4, ease: 'easeInOut' }}
              />
              {!isStill && (
                <circle r="3.5" fill="#fff7e2">
                  <animateMotion
                    dur="4.8s"
                    repeatCount="indefinite"
                    path="M 24 22 Q 100 4 160 22 T 296 22"
                  />
                </circle>
              )}
            </motion.svg>
            <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-2 text-xs text-[#ecd6a8]/95 -mt-1">
              {places.slice(0, stopCount).map((city, i) => (
                <motion.span
                  key={`${city}-${i}`}
                  {...lineAnim(0.45 + i * 0.42, 8)}
                  className="inline-flex items-center gap-1"
                >
                  <MapPin className="w-3 h-3 text-[#e598aa]" />
                  <span>{city}</span>
                  {i < Math.min(places.length, stopCount) - 1 && (
                    <span aria-hidden="true" className="text-[#c7b4e8]/45 ml-1">
                      ·
                    </span>
                  )}
                </motion.span>
              ))}
            </div>
          </div>

          {/* Staggered scenic memory frames */}
          <div className="grid grid-cols-2 gap-3 md:gap-6 w-full max-w-[336px] md:max-w-lg">
            <motion.div
              initial={isStill ? false : { opacity: 0, y: 24, rotate: -4 }}
              animate={{ opacity: 1, y: 0, rotate: -1.5 }}
              transition={{ duration: 0.9, delay: 0.9, ease: [0.16, 1, 0.3, 1] }}
            >
              <MediaFrame
                asset={journeyAsset0}
                aspectClass="aspect-[3/4] rounded-xl shadow-2xl"
                placeholderTitle={places[places.length - 1] || 'Journey 01'}
                placeholderSubtitle="Add in Studio"
                onClick={journeyAsset0 ? () => onSelectMedia(journeyAsset0) : undefined}
              />
            </motion.div>
            <motion.div
              initial={isStill ? false : { opacity: 0, y: 34, rotate: 4 }}
              animate={{ opacity: 1, y: 14, rotate: 1.5 }}
              transition={{ duration: 0.9, delay: 1.35, ease: [0.16, 1, 0.3, 1] }}
            >
              <MediaFrame
                asset={journeyAsset1}
                aspectClass="aspect-[3/4] rounded-xl shadow-2xl"
                placeholderTitle={places[0] || 'Journey 02'}
                placeholderSubtitle="Add in Studio"
                onClick={journeyAsset1 ? () => onSelectMedia(journeyAsset1) : undefined}
              />
            </motion.div>
          </div>

          <div className={`flex flex-col gap-2 pt-5 max-w-[295px] md:max-w-xl ${align}`}>
            {scene.lines.map((line, i) => (
              <motion.p
                key={`${scene.id}-l-${i}`}
                {...lineAnim(1.6 + i * stagger)}
                className="text-[15px] md:text-base leading-relaxed text-[#f7f3f9]/92"
              >
                {line}
              </motion.p>
            ))}
          </div>
        </div>
        <div className="h-2" />
      </div>
    );
  }

  if (scene.sceneType === 'islamabad_visit') {
    const isbTagged = allMedia.find((m) =>
      /islamabad|isb|12\s*aug/i.test(
        `${m.location} ${m.caption} ${m.dateLabel} ${(m.tags || []).join(' ')} ${m.fileName}`
      )
    );
    const heroAsset = attachedMedia[0] || isbTagged || allMedia[0] || null;
    return (
      <div className="relative z-10 w-full h-full flex flex-col justify-between px-6 md:px-12 pt-16 pb-24 overflow-y-auto">
        <AmbientMotes reducedMotion={isStill} tone="gold" count={12} />

        <div className="my-auto w-full max-w-5xl mx-auto flex flex-col lg:grid lg:grid-cols-2 lg:gap-12 lg:items-center gap-6">
          <div className="text-center lg:text-left">
            <motion.p
              {...lineAnim(0.08, -8)}
              className="text-[11px] md:text-xs tracking-[0.24em] uppercase text-[#d8b46e]/92 mb-1"
            >
              {scene.chapterLabel || 'Chapter 05'}
            </motion.p>
            <motion.h2
              {...lineAnim(0.28)}
              className="font-display-serif text-4xl md:text-5xl lg:text-6xl text-[#fff9ee] tracking-wide"
            >
              {scene.title}
            </motion.h2>
            <motion.p
              {...lineAnim(0.5)}
              className="font-display-serif italic text-lg md:text-2xl text-[#ecd6a8]/92 mt-1.5"
            >
              {scene.subtitle}
            </motion.p>

            <div className={`hidden lg:flex flex-col gap-2.5 max-w-md mt-6 ${scene.alignment === 'right' ? 'items-end text-right ml-auto' : 'items-start text-left'}`}>
              {scene.lines.slice(1).map((line, i) => (
                <motion.p
                  key={`${scene.id}-lg-l-${i}`}
                  {...lineAnim(1.0 + i * stagger)}
                  className="text-base leading-relaxed text-[#f7f3f9]/92"
                >
                  {line}
                </motion.p>
              ))}
            </div>
          </div>

          <motion.div
            initial={isStill ? false : { opacity: 0, y: 26, scale: 0.94, rotate: -2 }}
            animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
            transition={{ duration: 1.0, delay: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-[280px] md:max-w-sm lg:max-w-md mx-auto"
          >
            <div className="p-2 md:p-3 rounded-2xl bg-[#f7f0e3]/95 shadow-[0_26px_60px_rgba(0,0,0,0.6)]">
              <MediaFrame
                asset={heroAsset}
                aspectClass="aspect-[4/5] rounded-xl"
                placeholderTitle={scene.title}
                placeholderSubtitle="Assign photo or video in Studio"
                onClick={heroAsset ? () => onSelectMedia(heroAsset) : undefined}
              />
              <p className="font-letter-hand text-xl md:text-2xl text-[#2b212e] text-center pt-2.5 pb-1">
                {heroAsset?.caption || scene.subtitle || 'A warm evening together'}
              </p>
            </div>
          </motion.div>

          <div className={`flex lg:hidden flex-col gap-1.5 max-w-[300px] md:max-w-lg mx-auto ${align}`}>
            {scene.lines.slice(1).map((line, i) => (
              <motion.p
                key={`${scene.id}-l-${i}`}
                {...lineAnim(1.15 + i * stagger)}
                className="text-sm leading-relaxed text-[#f7f3f9]/92"
              >
                {line}
              </motion.p>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (scene.sceneType === 'memory_world') {
    const galleryItems = attachedMedia.length > 0 ? attachedMedia : allMedia;
    const polaroids = galleryItems.slice(0, 2);
    const filmstrip = galleryItems.slice(2, 12);

    return (
      <div className="relative z-10 w-full h-full flex flex-col justify-between px-5 pt-16 pb-24 overflow-y-auto">
        <AmbientMotes reducedMotion={isStill} tone="rose" count={12} />

        <div className="text-center shrink-0 mb-3">
          <motion.p
            {...lineAnim(0.08, -8)}
            className="text-[11px] tracking-[0.24em] uppercase text-[#d8b46e]/90 mb-1"
          >
            {scene.chapterLabel || 'Chapter 06'}
          </motion.p>
          <motion.h2
            {...lineAnim(0.24)}
            className="font-display-serif text-3xl md:text-5xl text-[#fff9ee] tracking-wide"
          >
            {scene.title}
          </motion.h2>
          {scene.lines[0] && (
            <motion.p
              {...lineAnim(0.45)}
              className="text-xs md:text-sm text-[#c7b4e8]/80 mt-1"
            >
              {scene.lines[0]}
            </motion.p>
          )}
          <button
            type="button"
            onClick={() => setPolaroidStackMode((m) => !m)}
            className="mt-2 px-3.5 py-1.5 rounded-full border border-[#d8b46e]/35 bg-[#d8b46e]/10 text-[10.5px] md:text-xs text-[#ecd6a8] hover:bg-[#d8b46e]/20 transition-colors"
          >
            {polaroidStackMode ? 'View Gallery Grid' : 'Swipe Polaroid Stack'}
          </button>
        </div>

        {polaroidStackMode ? (
          <div data-swipe-ignore="true" className="my-auto">
            <PolaroidSwipeStack media={galleryItems} onSelectMedia={onSelectMedia} />
          </div>
        ) : (
        <>
        {/* Sequential Polaroid pair */}
        <div className="grid grid-cols-2 gap-3 md:gap-8 max-w-[330px] md:max-w-xl lg:max-w-2xl w-full mx-auto my-2">
          {[0, 1].map((idx) => {
            const item = polaroids[idx] || null;
            return (
              <motion.div
                key={`pol-${idx}`}
                initial={
                  isStill
                    ? false
                    : { opacity: 0, y: 28, rotate: idx === 0 ? -8 : 8, scale: 0.92 }
                }
                animate={{ opacity: 1, y: idx === 1 ? 14 : 0, rotate: idx === 0 ? -2 : 2, scale: 1 }}
                whileHover={isStill ? undefined : { y: -4, rotate: 0, scale: 1.03 }}
                transition={{ duration: 0.85, delay: 0.55 + idx * 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="bg-[#f7f0e3] p-1.5 md:p-2.5 pb-4 md:pb-6 rounded-sm shadow-xl"
              >
                <MediaFrame
                  asset={item}
                  aspectClass="aspect-[4/5]"
                  placeholderTitle={`Memory 0${idx + 1}`}
                  placeholderSubtitle="Upload in Studio"
                  onClick={item ? () => onSelectMedia(item) : undefined}
                />
                <p className="font-letter-hand text-base md:text-xl text-[#2b212e] text-center mt-1.5 truncate px-1">
                  {item?.caption || item?.dateLabel || 'Our moment'}
                </p>
              </motion.div>
            );
          })}
        </div>

        {/* Horizontal Filmstrip with staggered frame entrance */}
        <motion.div
          initial={isStill ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 1.25 }}
          className="mt-4 pt-3 border-t border-b border-[#d8b46e]/25 py-3 bg-[#0a0612]/70 -mx-5 px-5 md:px-10"
        >
          <p className="text-[10px] tracking-[0.2em] uppercase text-[#c7b4e8]/70 mb-2 max-w-6xl mx-auto">
            Filmstrip
          </p>
          <div className="flex gap-2.5 md:gap-4 overflow-x-auto pb-1 max-w-6xl mx-auto">
            {(filmstrip.length > 0 ? filmstrip : [null, null, null, null]).map((item, idx) => (
              <motion.div
                key={item?.id || `strip-${idx}`}
                initial={isStill ? false : { opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.55, delay: 1.45 + idx * 0.16 }}
                className="w-24 md:w-32 lg:w-36 shrink-0 relative"
              >
                <MediaFrame
                  asset={item}
                  aspectClass="aspect-[4/5] rounded-md"
                  placeholderTitle={`Frame ${idx + 3}`}
                  placeholderSubtitle=""
                  onClick={item ? () => onSelectMedia(item) : undefined}
                />
                {item?.mediaType === 'video' && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-7 h-7 rounded-full bg-black/60 flex items-center justify-center text-[#fff9ee]">
                      <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                    </div>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </motion.div>
        </>
        )}
      </div>
    );
  }

  if (scene.sceneType === 'challenges') {
    return (
      <div className="relative z-10 w-full h-full flex flex-col justify-center px-8 pb-20">
        <ParticleHeartCanvas reducedMotion={isStill} mode="ambient" />
        <AmbientMotes reducedMotion={isStill} tone="lavender" count={10} />
        <div className="text-center max-w-[300px] md:max-w-2xl mx-auto">
          <motion.p
            {...lineAnim(0.1, -8)}
            className="text-[11px] md:text-xs tracking-[0.24em] uppercase text-[#c7b4e8]/80 mb-4"
          >
            {scene.chapterLabel || 'Chapter 07'}
          </motion.p>
          <motion.h2
            {...lineAnim(0.3)}
            className="font-display-serif text-4xl md:text-5xl lg:text-6xl text-[#fff9ee] tracking-wide mb-7 [text-wrap:balance]"
          >
            {scene.title}
          </motion.h2>

          <motion.div
            initial={isStill ? false : { scaleX: 0, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ duration: 1.2, delay: 0.55 }}
            className="w-20 md:w-28 h-[1px] bg-gradient-to-r from-transparent via-[#d8b46e]/80 to-transparent mx-auto mb-8"
          />

          <div className={`flex flex-col gap-4 ${align}`}>
            {scene.lines.map((line, i) => (
              <motion.p
                key={`${scene.id}-l-${i}`}
                {...lineAnim(0.85 + i * (stagger * 1.15))}
                className="text-[16px] md:text-lg leading-relaxed text-[#f7f3f9]/90"
              >
                {line}
              </motion.p>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (scene.sceneType === 'letter') {
    return (
      <div className="relative z-10 w-full h-full flex flex-col">
        <AmbientMotes reducedMotion={isStill} tone="gold" count={10} />
        <div className="flex-1 min-h-0">
          <EnvelopeLetterScene
            letterConfig={letterConfig}
            reducedMotion={isStill}
            onUserInteract={onLetterInteract}
          />
        </div>
        <div className="px-5 pb-20 shrink-0 max-w-xl mx-auto w-full" data-swipe-ignore="true">
          <VoiceNotePlayer
            audioUrl={voiceNoteUrl}
            title={voiceNoteTitle || 'A Midnight Note for Ashu'}
            reducedMotion={isStill}
            compact
          />
        </div>
      </div>
    );
  }

  if (scene.sceneType === 'dream_2027') {
    return <WishLanternScene scene={scene} reducedMotion={reducedMotion} />;
  }

  if (scene.sceneType === 'finale') {
    return (
      <div className="relative z-10 w-full h-full flex flex-col justify-between px-7 pt-16 pb-24">
        <ParticleHeartCanvas
          reducedMotion={isStill}
          mode="finale"
          burstTrigger={fireworkBurst}
        />
        <AmbientMotes reducedMotion={isStill} tone="gold" count={14} />
        <div className="h-4" />
        <div className="mt-auto text-center max-w-[320px] md:max-w-2xl mx-auto flex flex-col items-center">
          <motion.p
            {...lineAnim(0.3)}
            className="text-[11px] md:text-xs tracking-[0.24em] uppercase text-[#d8b46e] mb-2 inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-3 h-3" />
            {relationshipStartDate || '31 July 2023'} — 2027
          </motion.p>
          <motion.h2
            {...lineAnim(0.5)}
            className="font-display-serif text-4xl sm:text-5xl md:text-6xl text-[#fff9ee] leading-tight mb-4 [text-wrap:balance]"
          >
            {scene.lines[0] || scene.title}
          </motion.h2>

          <div className="flex flex-col gap-2 mb-6">
            {scene.lines.slice(1).map((line, i) => (
              <motion.p
                key={`${scene.id}-l-${i}`}
                {...lineAnim(1.0 + i * stagger)}
                className="text-[15px] md:text-lg text-[#f7f3f9]/90 leading-relaxed"
              >
                {line}
              </motion.p>
            ))}
          </div>

          <motion.div {...lineAnim(2.2)} className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playFireworkBurst();
                setFireworkBurst((b) => b + 1);
                if (navigator.vibrate) {
                  try {
                    navigator.vibrate([16, 40, 16]);
                  } catch {
                    // Ignore
                  }
                }
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#d8b46e] text-[#08050d] text-xs font-semibold hover:bg-[#ecd6a8] transition-colors shadow-[0_10px_28px_rgba(216,180,110,0.28)]"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Celebrate 2027
            </button>
            <button
              type="button"
              onClick={onReplayFilm}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#d8b46e]/40 text-[#ecd6a8] text-xs font-medium hover:bg-[#d8b46e]/12 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Replay
            </button>
          </motion.div>
          <motion.div
            animate={isStill ? undefined : { scale: [1, 1.18, 1] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            className="mt-4"
          >
            <Heart className="w-4 h-4 text-[#e598aa] fill-[#e598aa]/45" />
          </motion.div>
        </div>
      </div>
    );
  }

  // Custom editable scene with sequential line & media reveals
  return (
    <div className="relative z-10 w-full h-full flex flex-col justify-center px-7 pb-20">
      <AmbientMotes reducedMotion={isStill} tone="lavender" count={12} />
      <div className={`relative max-w-[320px] md:max-w-2xl w-full mx-auto flex flex-col gap-3 ${align}`}>
        {scene.chapterLabel && (
          <motion.p
            {...lineAnim(0.1, -8)}
            className="text-[11px] md:text-xs tracking-[0.22em] uppercase text-[#d8b46e]/85"
          >
            {scene.chapterLabel}
          </motion.p>
        )}
        <motion.h2
          {...lineAnim(0.28)}
          className="font-display-serif text-4xl md:text-5xl text-[#fff9ee] tracking-wide [text-wrap:balance]"
        >
          {scene.title}
        </motion.h2>
        {scene.subtitle && (
          <motion.p
            {...lineAnim(0.46)}
            className="font-display-serif italic text-lg text-[#ecd6a8]"
          >
            {scene.subtitle}
          </motion.p>
        )}
        {attachedMedia[0] && (
          <motion.div
            initial={isStill ? false : { opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6 }}
            className="w-full"
          >
            <MediaFrame
              asset={attachedMedia[0]}
              aspectClass="aspect-[4/3] w-full rounded-xl my-2 shadow-xl"
              onClick={() => onSelectMedia(attachedMedia[0])}
            />
          </motion.div>
        )}
        {scene.lines.map((line, i) => (
          <motion.p
            key={`${scene.id}-l-${i}`}
            {...lineAnim(0.75 + i * stagger)}
            className="text-[15px] text-[#f7f3f9]/90 leading-relaxed"
          >
            {line}
          </motion.p>
        ))}
        {scene.bodyText && (
          <motion.p
            {...lineAnim(1.1)}
            className="text-sm text-[#f7f3f9]/82 leading-relaxed whitespace-pre-wrap"
          >
            {scene.bodyText}
          </motion.p>
        )}
      </div>
    </div>
  );
}
