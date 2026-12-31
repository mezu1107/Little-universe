import { useEffect, useState } from 'react';
import { Cloud, CloudRain, Moon, Sun } from 'lucide-react';

interface CityWeather {
  tempC: number;
  code: number;
  isDay: boolean;
}

const CITIES = [
  { key: 'isb', name: 'Islamabad', lat: 33.6844, lon: 73.0479, note: 'Where I miss you from' },
  { key: 'bwn', name: 'Bahawalnagar', lat: 29.9987, lon: 73.2536, note: 'Where my heart lives' },
] as const;

function weatherLabel(code: number): { text: string; kind: 'sun' | 'cloud' | 'rain' } {
  if (code === 0) return { text: 'Clear sky', kind: 'sun' };
  if (code <= 3) return { text: 'Soft clouds', kind: 'cloud' };
  if (code >= 51 && code <= 82) return { text: 'Light rain', kind: 'rain' };
  return { text: 'Calm air', kind: 'cloud' };
}

function formatPktTime(now: Date): string {
  try {
    return new Intl.DateTimeFormat('en-PK', {
      timeZone: 'Asia/Karachi',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }).format(now);
  } catch {
    return now.toLocaleTimeString();
  }
}

function getPktHour(now: Date): number {
  try {
    const str = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Karachi',
      hour: '2-digit',
      hour12: false,
    }).format(now);
    return Number(str) || 0;
  } catch {
    return now.getHours();
  }
}

export function DualCityClocks() {
  const [now, setNow] = useState(() => new Date());
  const [weather, setWeather] = useState<Record<string, CityWeather>>({});

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let active = true;
    const fetchAll = async () => {
      const results: Record<string, CityWeather> = {};
      await Promise.all(
        CITIES.map(async (city) => {
          try {
            const url = `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&current=temperature_2m,weather_code,is_day&timezone=Asia%2FKarachi`;
            const res = await fetch(url);
            if (!res.ok) return;
            const data = (await res.json()) as {
              current?: { temperature_2m?: number; weather_code?: number; is_day?: number };
            };
            if (data.current && typeof data.current.temperature_2m === 'number') {
              results[city.key] = {
                tempC: Math.round(data.current.temperature_2m),
                code: Number(data.current.weather_code || 0),
                isDay: data.current.is_day === 1,
              };
            }
          } catch {
            // Silent fallback when offline
          }
        })
      );
      if (active && Object.keys(results).length > 0) {
        setWeather(results);
      }
    };
    void fetchAll();
    return () => {
      active = false;
    };
  }, []);

  const pktHour = getPktHour(now);
  const isNight = pktHour < 6 || pktHour >= 19;
  const moodLine = isNight
    ? 'Same night sky watching over both cities.'
    : 'Same golden sunlight warming both cities.';

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2.5">
        {CITIES.map((city) => {
          const w = weather[city.key];
          const wMeta = w ? weatherLabel(w.code) : null;
          return (
            <div
              key={city.key}
              className="rounded-2xl border border-[#c7b4e8]/20 bg-[#130b1f]/85 p-3.5 flex flex-col gap-1.5"
            >
              <div className="flex items-center justify-between gap-1">
                <p className="text-[11px] tracking-wide uppercase text-[#d8b46e] font-medium">
                  {city.name}
                </p>
                {wMeta?.kind === 'rain' ? (
                  <CloudRain className="w-3.5 h-3.5 text-[#c7b4e8]" />
                ) : wMeta?.kind === 'cloud' ? (
                  <Cloud className="w-3.5 h-3.5 text-[#c7b4e8]" />
                ) : isNight ? (
                  <Moon className="w-3.5 h-3.5 text-[#ecd6a8]" />
                ) : (
                  <Sun className="w-3.5 h-3.5 text-[#ecd6a8]" />
                )}
              </div>
              <p className="font-display-serif text-2xl text-[#fff9ee] tabular-nums-clean leading-tight">
                {formatPktTime(now)}
              </p>
              <p className="text-[10.5px] text-[#c7b4e8]/75">
                {w ? `${w.tempC}°C · ${wMeta?.text}` : city.note}
              </p>
            </div>
          );
        })}
      </div>
      <p className="text-center text-xs text-[#ecd6a8]/80 font-display-serif italic">
        {moodLine}
      </p>
    </div>
  );
}
