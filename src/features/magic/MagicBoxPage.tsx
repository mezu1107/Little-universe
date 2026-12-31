import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Bell,
  CheckSquare,
  Clock,
  Download,
  Flower2,
  Gift,
  Heart,
  HelpCircle,
  Lock,
  Mic,
  Sparkles,
  Stars,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { DualCityClocks } from '../../components/DualCityClocks.tsx';
import { MediaFrame } from '../../components/MediaFrame.tsx';
import { PWAInstallButton } from '../../components/PWAInstallButton.tsx';
import { VoiceNotePlayer } from '../../components/VoiceNotePlayer.tsx';
import {
  getNotificationPermission,
  requestNotificationPermission,
  showLocalLoveNotification,
} from '../../lib/notifications.ts';
import { soundEngine, type GlobalVoiceStatus } from '../../lib/soundEngine.ts';
import { loadNotifications } from '../../services/universeService.ts';
import type {
  LoveNotificationDoc,
  MediaAssetDoc,
  PublicPublishedPayload,
} from '../../types/universe.ts';
import { BouquetBuilder } from './BouquetBuilder.tsx';
import { BucketList2027 } from './BucketList2027.tsx';
import { ConstellationNameSky } from './ConstellationNameSky.tsx';
import { KeepsakePosterExport } from './KeepsakePosterExport.tsx';
import { LoveReasonsJar } from './LoveReasonsJar.tsx';
import { PolaroidSwipeStack } from './PolaroidSwipeStack.tsx';
import { ScratchSecretCard } from './ScratchSecretCard.tsx';
import { StoryQuiz } from './StoryQuiz.tsx';
import { TimeCapsuleCard } from './TimeCapsuleCard.tsx';

type MagicSection =
  | 'reasons'
  | 'scratch'
  | 'capsule'
  | 'voice'
  | 'quiz'
  | 'polaroids'
  | 'stars'
  | 'clocks'
  | 'bucket'
  | 'bouquet'
  | 'poster';

interface MagicBoxPageProps {
  data: PublicPublishedPayload;
  onBackToFilm: () => void;
}

const SECTIONS: Array<{ id: MagicSection; label: string; subtitle: string; icon: typeof Gift }> = [
  { id: 'reasons', label: '100 Reasons', subtitle: 'Revealed 10 at a time', icon: Heart },
  { id: 'capsule', label: 'Time Capsule', subtitle: 'Sealed until 2027', icon: Lock },
  { id: 'scratch', label: 'Scratch Card', subtitle: 'Hidden duaa under gold foil', icon: Sparkles },
  { id: 'voice', label: 'Voice Note', subtitle: 'Midnight audio player', icon: Mic },
  { id: 'quiz', label: 'Story Quiz', subtitle: 'Test our real dates', icon: HelpCircle },
  { id: 'polaroids', label: 'Polaroids', subtitle: 'Swipeable photo stack', icon: Gift },
  { id: 'stars', label: 'ASHU Sky', subtitle: 'Constellation in the night', icon: Stars },
  { id: 'clocks', label: 'Two Cities', subtitle: 'Islamabad & Bahawalnagar', icon: Clock },
  { id: 'bucket', label: '2027 List', subtitle: 'Shared dreams checklist', icon: CheckSquare },
  { id: 'bouquet', label: 'Bouquet', subtitle: 'Build a rose bouquet', icon: Flower2 },
  { id: 'poster', label: 'Story Card', subtitle: '9:16 status PNG export', icon: Download },
];

export function MagicBoxPage({ data, onBackToFilm }: MagicBoxPageProps) {
  const [active, setActive] = useState<MagicSection>('reasons');
  const [lightboxAsset, setLightboxAsset] = useState<MediaAssetDoc | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<LoveNotificationDoc[]>([]);
  const [voiceStatus, setVoiceStatus] = useState<GlobalVoiceStatus>(() =>
    soundEngine.getGlobalVoiceStatus()
  );

  useEffect(() => {
    void loadNotifications().then(setNotifications);
    return soundEngine.subscribeGlobalVoice(setVoiceStatus);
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

  const currentMeta = SECTIONS.find((s) => s.id === active) || SECTIONS[0];

  return (
    <div className="min-h-screen bg-[#08050d] text-[#f7f3f9] flex flex-col">
      {/* Ambient top glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(124,78,166,0.2)_0%,rgba(8,5,13,0)_55%)]"
      />

      {/* Sticky Navigation Header (ZERO admin links on public pages) */}
      <header className="sticky top-0 z-30 border-b border-[#c7b4e8]/14 bg-[#0a0612]/90 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToFilm}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#d8b46e]/35 bg-[#d8b46e]/10 text-xs text-[#ecd6a8] hover:bg-[#d8b46e]/20 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Film</span>
          </button>

          <div className="text-center hidden sm:block">
            <p className="text-[10px] tracking-[0.24em] uppercase text-[#d8b46e]">
              {data.dedication || 'For Ashu'}
            </p>
            <p className="font-display-serif text-xl text-[#fff9ee] leading-tight">
              Magic Box & Keepsakes
            </p>
          </div>

          <div className="flex items-center gap-2">
            {voiceStatus.enabled && voiceStatus.hasSource && (
              <button
                type="button"
                onClick={() => soundEngine.toggleGlobalVoice()}
                title={voiceStatus.playing ? 'Pause story voice' : 'Play story voice'}
                aria-label={voiceStatus.playing ? 'Pause story voice' : 'Play story voice'}
                className="w-9 h-9 rounded-full border border-[#d8b46e]/30 bg-[#d8b46e]/10 text-[#ecd6a8] hover:bg-[#d8b46e]/20 flex items-center justify-center transition-colors"
              >
                {voiceStatus.playing && !voiceStatus.muted ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
              </button>
            )}
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              aria-label="Love notes & notifications"
              className="w-9 h-9 rounded-full border border-[#c7b4e8]/20 text-[#ecd6a8] hover:bg-white/5 flex items-center justify-center"
            >
              <Bell className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Responsive Layout */}
      <main className="relative z-10 max-w-5xl w-full mx-auto px-4 sm:px-6 py-7 flex-1 flex flex-col lg:flex-row gap-6">
        {/* Sidebar / Mobile Horizontal Navigation */}
        <aside className="lg:w-64 shrink-0">
          <div className="sm:hidden mb-4 text-center">
            <p className="text-[10px] tracking-[0.24em] uppercase text-[#d8b46e]">
              {data.dedication || 'For Ashu'}
            </p>
            <h1 className="font-display-serif text-3xl text-[#fff9ee]">Magic Box & Keepsakes</h1>
          </div>

          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0">
            {SECTIONS.map((sec) => {
              const Icon = sec.icon;
              const isActive = sec.id === active;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActive(sec.id)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left whitespace-nowrap transition-all shrink-0 lg:w-full ${
                    isActive
                      ? 'bg-[#d8b46e]/18 border border-[#d8b46e]/45 text-[#fff9ee]'
                      : 'bg-[#120a1f]/75 border border-[#c7b4e8]/14 text-[#c7b4e8]/80 hover:border-[#d8b46e]/30 hover:text-white'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#ecd6a8]' : 'text-[#c7b4e8]/65'}`}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-medium leading-tight">{sec.label}</p>
                    <p className="text-[10px] text-[#c7b4e8]/60 hidden lg:block truncate">
                      {sec.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Spacious Feature Stage */}
        <section className="flex-1 min-w-0">
          <motion.div
            key={active}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28 }}
            className="rounded-3xl border border-[#d8b46e]/25 bg-[#12091e]/90 p-5 sm:p-8 shadow-2xl"
          >
            <div className="mb-6 pb-4 border-b border-[#c7b4e8]/12 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10.5px] tracking-[0.22em] uppercase text-[#d8b46e]">
                  {currentMeta.subtitle}
                </p>
                <h2 className="font-display-serif text-3xl text-[#fff9ee] mt-0.5">
                  {currentMeta.label}
                </h2>
              </div>
            </div>

            {active === 'reasons' && <LoveReasonsJar />}
            {active === 'capsule' && (
              <div className="max-w-lg mx-auto">
                <TimeCapsuleCard overrideUnlockDate={data.timeCapsuleDate} />
              </div>
            )}
            {active === 'scratch' && (
              <div className="max-w-lg mx-auto">
                <ScratchSecretCard secretText={data.scratchSecretText} />
              </div>
            )}
            {active === 'voice' && (
              <div className="max-w-xl mx-auto">
                <VoiceNotePlayer
                  audioUrl={data.voiceNoteUrl}
                  title={data.voiceNoteTitle || 'A Midnight Note for Ashu'}
                  reducedMotion={Boolean(data.reducedMotionDefault)}
                />
              </div>
            )}
            {active === 'quiz' && (
              <div className="max-w-xl mx-auto">
                <StoryQuiz />
              </div>
            )}
            {active === 'polaroids' && (
              <div className="py-2">
                <PolaroidSwipeStack
                  media={data.media || []}
                  onSelectMedia={(asset) => setLightboxAsset(asset)}
                />
              </div>
            )}
            {active === 'stars' && (
              <div className="max-w-xl mx-auto">
                <ConstellationNameSky />
              </div>
            )}
            {active === 'clocks' && (
              <div className="max-w-xl mx-auto">
                <DualCityClocks />
              </div>
            )}
            {active === 'bucket' && (
              <div className="max-w-xl mx-auto">
                <BucketList2027 />
              </div>
            )}
            {active === 'bouquet' && (
              <div className="max-w-xl mx-auto">
                <BouquetBuilder />
              </div>
            )}
            {active === 'poster' && (
              <div className="py-2">
                <KeepsakePosterExport
                  title={data.title}
                  dedication={data.dedication}
                  startDate={data.relationshipStartDate}
                />
              </div>
            )}
          </motion.div>
        </section>
      </main>

      {/* Media Lightbox */}
      {lightboxAsset && (
        <div
          onClick={() => setLightboxAsset(null)}
          className="fixed inset-0 z-50 bg-black/92 backdrop-blur-md flex items-center justify-center p-5"
        >
          <button
            type="button"
            onClick={() => setLightboxAsset(null)}
            aria-label="Close photo"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-white/20"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="w-full max-w-[360px]" onClick={(e) => e.stopPropagation()}>
            <MediaFrame asset={lightboxAsset} aspectClass="aspect-[4/5] rounded-xl" />
            {(lightboxAsset.caption || lightboxAsset.dateLabel) && (
              <div className="text-center mt-4">
                {lightboxAsset.caption && (
                  <p className="font-display-serif text-xl text-[#fff9ee]">
                    {lightboxAsset.caption}
                  </p>
                )}
                <p className="text-xs text-[#c7b4e8]/75 mt-1">
                  {[lightboxAsset.dateLabel, lightboxAsset.location].filter(Boolean).join(' · ')}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Love Notes Notifications Modal */}
      {notifOpen && (
        <div
          onClick={() => setNotifOpen(false)}
          className="fixed inset-0 z-50 bg-[#08050d]/85 backdrop-blur-md flex items-center justify-center p-5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-[#d8b46e]/30 bg-[#140b22] p-5 flex flex-col gap-3 shadow-2xl"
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
            <div className="flex flex-col gap-2 max-h-[260px] overflow-y-auto">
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
          </div>
        </div>
      )}
    </div>
  );
}
