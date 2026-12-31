import { useState } from 'react';
import { Download, Heart } from 'lucide-react';
import { soundEngine } from '../../lib/soundEngine.ts';

interface KeepsakePosterExportProps {
  title: string;
  dedication: string;
  startDate: string;
}

export function KeepsakePosterExport({
  title,
  dedication,
  startDate,
}: KeepsakePosterExportProps) {
  const [downloading, setDownloading] = useState(false);

  const handleDownload = () => {
    setDownloading(true);
    try {
      const canvas = document.createElement('canvas');
      const w = 1080;
      const h = 1920;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Obsidian night gradient
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#09050f');
      bg.addColorStop(0.45, '#190d2b');
      bg.addColorStop(1, '#07040c');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Soft warm radial glow
      const glow = ctx.createRadialGradient(w / 2, h * 0.44, 40, w / 2, h * 0.44, 520);
      glow.addColorStop(0, 'rgba(216,180,110,0.22)');
      glow.addColorStop(0.5, 'rgba(229,152,170,0.1)');
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Star specks
      for (let i = 0; i < 85; i += 1) {
        const sx = (i * 197 + 41) % w;
        const sy = (i * 353 + 87) % h;
        const sr = (i % 3) + 1;
        ctx.fillStyle = `rgba(255,249,238,${0.2 + (i % 5) * 0.12})`;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Elegant double border
      ctx.strokeStyle = 'rgba(216,180,110,0.45)';
      ctx.lineWidth = 3;
      ctx.strokeRect(64, 64, w - 128, h - 128);
      ctx.strokeStyle = 'rgba(199,180,232,0.2)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(84, 84, w - 168, h - 168);

      // Typography
      ctx.textAlign = 'center';
      ctx.fillStyle = '#d8b46e';
      ctx.font = '500 32px Georgia, serif';
      ctx.fillText('NEW YEAR 2027 KEEPSAKE', w / 2, 290);

      ctx.fillStyle = '#fff9ee';
      ctx.font = '600 92px Georgia, serif';
      ctx.fillText(title || 'Our Little Universe', w / 2, 470);

      ctx.fillStyle = '#e598aa';
      ctx.font = 'italic 44px Georgia, serif';
      ctx.fillText(dedication || 'For Ashu', w / 2, 550);

      // Divider
      ctx.strokeStyle = 'rgba(236,214,168,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(w / 2 - 140, 640);
      ctx.lineTo(w / 2 + 140, 640);
      ctx.stroke();

      // Verified milestones block
      const lines = [
        `${startDate || '31 July 2023'} — Where our story began`,
        '18 April — Online Nikah milestone',
        '3 Nov 2025 — Arrived in Bahawalnagar',
        '4, 5, 10 & 14 Nov 2025 — 1st to 4th Meetups',
        '16–18 Nov 2025 — Days in Bahawalpur',
        '23 Nov 2025 — 6th Meetup & return to ISB',
        '13 Dec 2025 — 7th Meetup in BWN',
        '12 Aug 2026 — Ashu’s first visit to Islamabad',
      ];

      ctx.font = '400 34px Georgia, serif';
      ctx.fillStyle = '#f4eef9';
      lines.forEach((line, i) => {
        ctx.fillText(line, w / 2, 790 + i * 86);
      });

      // Route badge
      ctx.fillStyle = '#ecd6a8';
      ctx.font = '500 32px system-ui, sans-serif';
      ctx.fillText('Islamabad  ·  Bahawalnagar  ·  Bahawalpur  ·  Murree', w / 2, 1590);

      ctx.fillStyle = '#e598aa';
      ctx.font = 'italic 40px Georgia, serif';
      ctx.fillText('Hoping for our Nikah in 2027, InshaAllah.', w / 2, 1690);

      ctx.fillStyle = 'rgba(199,180,232,0.65)';
      ctx.font = '400 26px system-ui, sans-serif';
      ctx.fillText('Always yours · Every chapter, every mile', w / 2, 1785);

      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = 'our-little-universe-2027-story.png';
      a.click();
      soundEngine.unlock();
      soundEngine.playChime();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <div className="w-full max-w-[230px] aspect-[9/16] rounded-2xl border border-[#d8b46e]/40 bg-gradient-to-b from-[#1a0e2c] via-[#0e0719] to-[#08040e] p-4 flex flex-col justify-between shadow-2xl">
        <p className="text-[9px] tracking-[0.22em] uppercase text-[#d8b46e]">New Year 2027</p>
        <div>
          <p className="font-display-serif text-xl text-[#fff9ee] leading-tight">
            {title || 'Our Little Universe'}
          </p>
          <p className="font-display-serif italic text-xs text-[#e598aa] mt-1">
            {dedication || 'For Ashu'}
          </p>
          <div className="h-[1px] w-10 bg-[#d8b46e]/50 mx-auto my-2.5" />
          <p className="text-[9px] text-[#f7f3f9]/80 leading-relaxed">
            {startDate || '31 July 2023'} → 2027
            <br />
            ISB · BWN · BWP · Murree
            <br />
            7+ Meetups · 18 April Nikah
          </p>
        </div>
        <p className="text-[9px] text-[#ecd6a8]/80 inline-flex items-center justify-center gap-1">
          <Heart className="w-2.5 h-2.5 fill-current text-[#e598aa]" />
          Ready for Status / Story
        </p>
      </div>

      <button
        type="button"
        disabled={downloading}
        onClick={handleDownload}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#d8b46e] text-[#08050d] text-xs font-semibold hover:bg-[#ecd6a8] transition-colors"
      >
        <Download className="w-3.5 h-3.5" />
        {downloading ? 'Creating poster…' : 'Download 9:16 Story Card'}
      </button>
      <p className="text-[10.5px] text-[#c7b4e8]/65">
        Saves a crisp 1080×1920 PNG made for WhatsApp & Instagram status.
      </p>
    </div>
  );
}
