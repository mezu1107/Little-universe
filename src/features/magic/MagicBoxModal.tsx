import { useState } from 'react';
import { motion } from 'framer-motion';
import {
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
  X,
} from 'lucide-react';
import { DualCityClocks } from '../../components/DualCityClocks.tsx';
import { VoiceNotePlayer } from '../../components/VoiceNotePlayer.tsx';
import type { MediaAssetDoc, PublicPublishedPayload } from '../../types/universe.ts';
import { BouquetBuilder } from './BouquetBuilder.tsx';
import { BucketList2027 } from './BucketList2027.tsx';
import { ConstellationNameSky } from './ConstellationNameSky.tsx';
import { KeepsakePosterExport } from './KeepsakePosterExport.tsx';
import { LoveReasonsJar } from './LoveReasonsJar.tsx';
import { PolaroidSwipeStack } from './PolaroidSwipeStack.tsx';
import { ScratchSecretCard } from './ScratchSecretCard.tsx';
import { StoryQuiz } from './StoryQuiz.tsx';
import { TimeCapsuleCard } from './TimeCapsuleCard.tsx';

type MagicTab =
  | 'voice'
  | 'scratch'
  | 'jar'
  | 'capsule'
  | 'quiz'
  | 'polaroids'
  | 'stars'
  | 'clocks'
  | 'bucket'
  | 'bouquet'
  | 'poster';

interface MagicBoxModalProps {
  data: PublicPublishedPayload;
  reducedMotion: boolean;
  onClose: () => void;
  onSelectMedia: (asset: MediaAssetDoc) => void;
  onRequestNotifications?: () => void;
}

const TABS: Array<{ id: MagicTab; label: string; icon: typeof Gift }> = [
  { id: 'voice', label: 'Voice Note', icon: Mic },
  { id: 'scratch', label: 'Scratch', icon: Sparkles },
  { id: 'jar', label: 'Love Jar', icon: Heart },
  { id: 'capsule', label: 'Capsule', icon: Lock },
  { id: 'quiz', label: 'Story Quiz', icon: HelpCircle },
  { id: 'polaroids', label: 'Polaroids', icon: Gift },
  { id: 'stars', label: 'ASHU Sky', icon: Stars },
  { id: 'clocks', label: '2 Cities', icon: Clock },
  { id: 'bucket', label: '2027 List', icon: CheckSquare },
  { id: 'bouquet', label: 'Bouquet', icon: Flower2 },
  { id: 'poster', label: 'Story Card', icon: Download },
];

export function MagicBoxModal({
  data,
  reducedMotion,
  onClose,
  onSelectMedia,
  onRequestNotifications,
}: MagicBoxModalProps) {
  const [tab, setTab] = useState<MagicTab>('scratch');

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#050209]/88 backdrop-blur-md flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[420px] max-h-[86dvh] rounded-3xl border border-[#d8b46e]/35 bg-[#11081d] flex flex-col overflow-hidden shadow-2xl"
      >
        <div className="px-5 py-4 border-b border-[#c7b4e8]/14 flex items-center justify-between gap-2 shrink-0">
          <div>
            <p className="text-[10px] tracking-[0.22em] uppercase text-[#d8b46e]">
              Magic Box
            </p>
            <h2 className="font-display-serif text-2xl text-[#fff9ee]">For Ashu</h2>
          </div>
          <div className="flex items-center gap-1.5">
            {onRequestNotifications && (
              <button
                type="button"
                onClick={onRequestNotifications}
                title="Enable love note notifications"
                className="p-2 rounded-full border border-[#c7b4e8]/20 text-[#ecd6a8] hover:bg-white/5"
              >
                <Bell className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Magic Box"
              className="p-2 rounded-full text-[#c7b4e8]/80 hover:text-white hover:bg-white/5"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Horizontal scrollable tab strip */}
        <div className="px-3 py-2.5 border-b border-[#c7b4e8]/12 flex gap-1.5 overflow-x-auto shrink-0">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#d8b46e] text-[#08050d]'
                    : 'bg-[#1a102a] text-[#c7b4e8]/80 border border-[#c7b4e8]/14 hover:text-white'
                }`}
              >
                <Icon className="w-3 h-3" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Active interactive panel */}
        <div className="p-5 overflow-y-auto flex-1">
          {tab === 'voice' && (
            <VoiceNotePlayer
              audioUrl={data.voiceNoteUrl}
              title={data.voiceNoteTitle || 'A Midnight Note for Ashu'}
              reducedMotion={reducedMotion}
            />
          )}
          {tab === 'scratch' && <ScratchSecretCard secretText={data.scratchSecretText} />}
          {tab === 'jar' && <LoveReasonsJar />}
          {tab === 'capsule' && <TimeCapsuleCard overrideUnlockDate={data.timeCapsuleDate} />}
          {tab === 'quiz' && <StoryQuiz />}
          {tab === 'polaroids' && (
            <PolaroidSwipeStack media={data.media || []} onSelectMedia={onSelectMedia} />
          )}
          {tab === 'stars' && <ConstellationNameSky />}
          {tab === 'clocks' && <DualCityClocks />}
          {tab === 'bucket' && <BucketList2027 />}
          {tab === 'bouquet' && <BouquetBuilder />}
          {tab === 'poster' && (
            <KeepsakePosterExport
              title={data.title}
              dedication={data.dedication}
              startDate={data.relationshipStartDate}
            />
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
