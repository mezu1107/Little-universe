import { useEffect, useState } from 'react';
import { Lock, Unlock } from 'lucide-react';
import { CountdownWidget } from '../../components/CountdownWidget.tsx';
import { ENV_CONFIG } from '../../lib/envConfig.ts';
import { loadTimeCapsules } from '../../services/universeService.ts';
import type { TimeCapsuleDoc } from '../../types/universe.ts';

interface TimeCapsuleCardProps {
  overrideUnlockDate?: string;
}

export function TimeCapsuleCard({ overrideUnlockDate }: TimeCapsuleCardProps) {
  const [capsules, setCapsules] = useState<TimeCapsuleDoc[]>([]);

  useEffect(() => {
    void loadTimeCapsules().then(setCapsules);
  }, []);

  const primary = capsules[0] || {
    id: 'capsule_2027',
    title: 'Open on New Year 2027',
    message:
      'My dear Ashu, thank you for walking through every mile, every prayer, and every season with me. May 2027 bring our Nikah, endless calm, and a home built on love and patience.',
    unlockAt: overrideUnlockDate || ENV_CONFIG.timeCapsuleDate,
  };

  const unlockTarget = overrideUnlockDate || primary.unlockAt || ENV_CONFIG.timeCapsuleDate;
  const unlockMs = Date.parse(unlockTarget);
  const isUnlocked = Number.isNaN(unlockMs) ? false : Date.now() >= unlockMs;

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-2xl border border-[#d8b46e]/30 bg-gradient-to-b from-[#1a0f2a] to-[#0f081a] p-5 text-center flex flex-col items-center gap-3">
        <div
          className={`w-12 h-12 rounded-full flex items-center justify-center border ${
            isUnlocked
              ? 'bg-[#d8b46e]/18 border-[#ecd6a8]/55 text-[#ecd6a8]'
              : 'bg-[#c7b4e8]/12 border-[#c7b4e8]/30 text-[#c7b4e8]'
          }`}
        >
          {isUnlocked ? <Unlock className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
        </div>

        <div>
          <p className="text-[10.5px] uppercase tracking-[0.2em] text-[#d8b46e]">
            Time Capsule
          </p>
          <h3 className="font-display-serif text-2xl text-[#fff9ee] mt-0.5">{primary.title}</h3>
        </div>

        {isUnlocked ? (
          <div className="rounded-xl bg-[#f7f0e3] text-[#2b212e] p-4 text-left text-sm leading-relaxed font-display-serif shadow-inner">
            {primary.message}
          </div>
        ) : (
          <>
            <p className="text-xs text-[#c7b4e8]/75 max-w-[260px] leading-relaxed">
              This secret message stays sealed until its special day arrives.
            </p>
            <CountdownWidget label="Unlocks in" targetIso={unlockTarget} compact />
          </>
        )}
      </div>
    </div>
  );
}
