import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { ENV_CONFIG } from '../lib/envConfig.ts';

interface CountdownWidgetProps {
  label?: string;
  targetIso?: string;
  compact?: boolean;
}

interface TimeParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  arrived: boolean;
}

function computeCountdown(targetIso: string): TimeParts {
  const targetMs = Date.parse(targetIso);
  if (Number.isNaN(targetMs)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, arrived: true };
  }
  const diff = targetMs - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, arrived: true };
  }
  const totalSec = Math.floor(diff / 1000);
  return {
    days: Math.floor(totalSec / 86400),
    hours: Math.floor((totalSec % 86400) / 3600),
    minutes: Math.floor((totalSec % 3600) / 60),
    seconds: totalSec % 60,
    arrived: false,
  };
}

export function CountdownWidget({
  label = ENV_CONFIG.countdownLabel,
  targetIso = ENV_CONFIG.countdownTarget,
  compact = false,
}: CountdownWidgetProps) {
  const [parts, setParts] = useState<TimeParts>(() => computeCountdown(targetIso));

  useEffect(() => {
    setParts(computeCountdown(targetIso));
    const id = window.setInterval(() => {
      setParts(computeCountdown(targetIso));
    }, 1000);
    return () => window.clearInterval(id);
  }, [targetIso]);

  if (parts.arrived) {
    return (
      <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#d8b46e]/40 bg-[#d8b46e]/14 text-xs text-[#ecd6a8]">
        <Sparkles className="w-3.5 h-3.5" />
        <span>Happy New Year 2027, Ashu</span>
      </div>
    );
  }

  const cells = [
    { label: 'D', value: parts.days },
    { label: 'H', value: parts.hours },
    { label: 'M', value: parts.minutes },
    { label: 'S', value: parts.seconds },
  ];

  return (
    <div
      className={`flex flex-col items-center ${compact ? 'gap-1' : 'gap-2'} rounded-2xl border border-[#c7b4e8]/20 bg-[#130b1f]/65 backdrop-blur-md ${
        compact ? 'px-3 py-2' : 'px-4 py-3'
      }`}
    >
      <p className="text-[10px] tracking-[0.2em] uppercase text-[#d8b46e]/90">{label}</p>
      <div className="flex items-center gap-2">
        {cells.map((c) => (
          <div key={c.label} className="flex flex-col items-center min-w-[34px]">
            <span
              className={`font-display-serif tabular-nums-clean text-[#fff9ee] leading-none ${
                compact ? 'text-lg' : 'text-2xl'
              }`}
            >
              {String(c.value).padStart(2, '0')}
            </span>
            <span className="text-[9px] text-[#c7b4e8]/65 mt-0.5">{c.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
