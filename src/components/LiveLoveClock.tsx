import { useEffect, useMemo, useState } from 'react';

interface LiveLoveClockProps {
  startDateLabel: string;
  compact?: boolean;
}

function parseStoryDate(label: string): Date | null {
  if (!label) return null;
  const parsed = Date.parse(label);
  if (!Number.isNaN(parsed)) return new Date(parsed);
  return new Date('2023-07-31T00:00:00');
}

function computeElapsed(from: Date, now: Date) {
  const diffMs = Math.max(0, now.getTime() - from.getTime());
  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds };
}

export function LiveLoveClock({ startDateLabel, compact = false }: LiveLoveClockProps) {
  const originDate = useMemo(() => parseStoryDate(startDateLabel), [startDateLabel]);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  if (!originDate) return null;
  const { days, hours, minutes, seconds } = computeElapsed(originDate, now);

  if (compact) {
    return (
      <p className="text-[11px] tabular-nums-clean text-[#ecd6a8]/80 tracking-wide">
        {days.toLocaleString()} days · {String(hours).padStart(2, '0')}h{' '}
        {String(minutes).padStart(2, '0')}m {String(seconds).padStart(2, '0')}s together
      </p>
    );
  }

  const units = [
    { label: 'Days', value: days.toLocaleString() },
    { label: 'Hrs', value: String(hours).padStart(2, '0') },
    { label: 'Min', value: String(minutes).padStart(2, '0') },
    { label: 'Sec', value: String(seconds).padStart(2, '0') },
  ];

  return (
    <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-xl bg-[#130b1f]/65 border border-[#d8b46e]/25 backdrop-blur-md">
      {units.map((u, idx) => (
        <div key={u.label} className="flex items-center gap-3">
          <div className="text-center min-w-[38px]">
            <p className="font-display-serif text-xl text-[#ecd6a8] tabular-nums-clean leading-none">
              {u.value}
            </p>
            <p className="text-[9px] uppercase tracking-[0.16em] text-[#c7b4e8]/65 mt-1">
              {u.label}
            </p>
          </div>
          {idx < units.length - 1 && (
            <span aria-hidden="true" className="text-[#d8b46e]/35 text-xs">
              :
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
