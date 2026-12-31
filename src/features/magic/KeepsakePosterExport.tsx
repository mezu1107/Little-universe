import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Image as ImageIcon, RefreshCw, Share2 } from 'lucide-react';
import { soundEngine } from '../../lib/soundEngine.ts';
import type { MediaAssetDoc } from '../../types/universe.ts';

type PosterThemeId = 'midnight' | 'parchment' | 'crimson' | 'polaroid';
type PosterFormatId = 'story' | 'feed';

interface KeepsakePosterExportProps {
  title: string;
  dedication: string;
  startDate: string;
  media?: MediaAssetDoc[];
}

interface ThemePalette {
  id: PosterThemeId;
  label: string;
  bgTop: string;
  bgMid: string;
  bgBot: string;
  glow: string;
  glowSecondary: string;
  border: string;
  innerBorder: string;
  kicker: string;
  title: string;
  accent: string;
  body: string;
  muted: string;
  starColor: string;
  frameBg: string;
  swatch: string;
  isLight: boolean;
}

const THEMES: ThemePalette[] = [
  {
    id: 'midnight',
    label: 'Midnight',
    bgTop: '#08050d',
    bgMid: '#1b0f2f',
    bgBot: '#06030a',
    glow: 'rgba(216,180,110,0.22)',
    glowSecondary: 'rgba(229,152,170,0.1)',
    border: 'rgba(216,180,110,0.5)',
    innerBorder: 'rgba(199,180,232,0.22)',
    kicker: '#d8b46e',
    title: '#fff9ee',
    accent: '#e598aa',
    body: '#f4eef9',
    muted: 'rgba(209,192,235,0.7)',
    starColor: '255,249,238',
    frameBg: '#120a1f',
    swatch: 'linear-gradient(135deg, #1b0f2f 55%, #d8b46e 55%)',
    isLight: false,
  },
  {
    id: 'parchment',
    label: 'Golden Nikah',
    bgTop: '#faf5ea',
    bgMid: '#f2e8d4',
    bgBot: '#ebe0c9',
    glow: 'rgba(216,180,110,0.2)',
    glowSecondary: 'rgba(181,98,118,0.08)',
    border: 'rgba(155,112,48,0.55)',
    innerBorder: 'rgba(155,112,48,0.25)',
    kicker: '#8d5f24',
    title: '#241820',
    accent: '#9c3a58',
    body: '#35262e',
    muted: 'rgba(72,53,58,0.72)',
    starColor: '155,112,48',
    frameBg: '#fffdf8',
    swatch: 'linear-gradient(135deg, #f5ecd9 55%, #8d5f24 55%)',
    isLight: true,
  },
  {
    id: 'crimson',
    label: 'Crimson Velvet',
    bgTop: '#16050d',
    bgMid: '#370e20',
    bgBot: '#12040a',
    glow: 'rgba(229,152,170,0.22)',
    glowSecondary: 'rgba(216,180,110,0.12)',
    border: 'rgba(232,177,191,0.48)',
    innerBorder: 'rgba(216,180,110,0.24)',
    kicker: '#f0c4cf',
    title: '#fff6f8',
    accent: '#e6c57a',
    body: '#f8e9ee',
    muted: 'rgba(240,206,216,0.72)',
    starColor: '255,232,238',
    frameBg: '#270a17',
    swatch: 'linear-gradient(135deg, #370e20 55%, #f0c4cf 55%)',
    isLight: false,
  },
  {
    id: 'polaroid',
    label: 'Film Archive',
    bgTop: '#0d0d10',
    bgMid: '#18181f',
    bgBot: '#09090c',
    glow: 'rgba(236,214,168,0.12)',
    glowSecondary: 'rgba(255,255,255,0.05)',
    border: 'rgba(236,214,168,0.34)',
    innerBorder: 'rgba(255,255,255,0.12)',
    kicker: '#e6c57a',
    title: '#fbf8f2',
    accent: '#e598aa',
    body: '#ebe7e1',
    muted: 'rgba(210,206,198,0.68)',
    starColor: '236,214,168',
    frameBg: '#f6f2ea',
    swatch: 'linear-gradient(135deg, #18181f 55%, #f6f2ea 55%)',
    isLight: false,
  },
];

const VERIFIED_MILESTONES = [
  { date: '31 July 2023', label: 'Where our story began' },
  { date: '18 April', label: 'Online Nikah milestone' },
  { date: '3–14 Nov 2025', label: '1st to 4th Meetups in BWN' },
  { date: '16–18 Nov 2025', label: 'Days together in Bahawalpur' },
  { date: '23 Nov 2025', label: '6th Meetup & back to ISB' },
  { date: '13 Dec 2025', label: '7th Meetup in Bahawalnagar' },
  { date: '12 Aug 2026', label: 'First visit to Islamabad' },
];

function computeDaysTogether(startStr: string): number | null {
  const parsed = Date.parse(startStr || '31 July 2023');
  if (Number.isNaN(parsed)) return null;
  const diff = Math.floor((Date.now() - parsed) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : null;
}

function drawCornerFlourish(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  sx: number,
  sy: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, 42);
  ctx.lineTo(0, 0);
  ctx.lineTo(42, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(10, 10, 4, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, maxLines);
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = dw / dh;
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  if (imgRatio > boxRatio) {
    sw = sh * boxRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = sw / boxRatio;
    sy = (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function drawRouteConstellation(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  span: number,
  theme: ThemePalette
) {
  const pts = [
    { x: cx - span * 0.44, y: cy + 16, label: 'ISB' },
    { x: cx - span * 0.14, y: cy - 18, label: 'BWN' },
    { x: cx + span * 0.16, y: cy + 12, label: 'BWP' },
    { x: cx + span * 0.44, y: cy - 16, label: 'Murree' },
  ];

  // Subtle dashed connecting arcs
  ctx.save();
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i += 1) {
    const prev = pts[i - 1];
    const curr = pts[i];
    ctx.quadraticCurveTo((prev.x + curr.x) / 2, Math.min(prev.y, curr.y) - 22, curr.x, curr.y);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  pts.forEach((p, idx) => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, idx === 0 || idx === 3 ? 8 : 6.5, 0, Math.PI * 2);
    ctx.fillStyle = idx % 2 === 0 ? theme.kicker : theme.accent;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(p.x, p.y, 14, 0, Math.PI * 2);
    ctx.strokeStyle = theme.innerBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = theme.muted;
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.label, p.x, p.y + 42);
  });
  ctx.restore();
}

function paintPosterCanvas(
  canvas: HTMLCanvasElement,
  opts: {
    theme: ThemePalette;
    format: PosterFormatId;
    title: string;
    dedication: string;
    closingLine: string;
    startDate: string;
    showDays: boolean;
    showRoute: boolean;
    showTimeline: boolean;
    loadedImg: HTMLImageElement | null;
    daysTogether: number | null;
  }
) {
  const {
    theme,
    format,
    title,
    dedication,
    closingLine,
    startDate,
    showDays,
    showRoute,
    showTimeline,
    loadedImg,
    daysTogether,
  } = opts;

  const isStory = format === 'story';
  const w = 1080;
  const h = isStory ? 1920 : 1350;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Base gradient
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, theme.bgTop);
  bg.addColorStop(0.5, theme.bgMid);
  bg.addColorStop(1, theme.bgBot);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Ambient glows
  const g1 = ctx.createRadialGradient(w / 2, h * 0.34, 40, w / 2, h * 0.34, 540);
  g1.addColorStop(0, theme.glow);
  g1.addColorStop(0.55, theme.glowSecondary);
  g1.addColorStop(1, 'transparent');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, w, h);

  // Starfield / archival grain specks
  const starCount = theme.isLight ? 40 : 95;
  for (let i = 0; i < starCount; i += 1) {
    const sx = (i * 197 + 43) % w;
    const sy = (i * 353 + 79) % h;
    const sr = (i % 3) + 0.9;
    ctx.fillStyle = `rgba(${theme.starColor},${theme.isLight ? 0.14 : 0.18 + (i % 5) * 0.12})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Editorial film sprocket accent for polaroid theme
  if (theme.id === 'polaroid') {
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let y = 110; y < h - 100; y += 92) {
      drawRoundedRectPath(ctx, 22, y, 22, 34, 5);
      ctx.fill();
      drawRoundedRectPath(ctx, w - 44, y, 22, 34, 5);
      ctx.fill();
    }
  }

  // Double editorial border + corner flourishes
  const pad = theme.id === 'polaroid' ? 68 : 56;
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 2.6;
  ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
  ctx.strokeStyle = theme.innerBorder;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(pad + 18, pad + 18, w - (pad + 18) * 2, h - (pad + 18) * 2);

  drawCornerFlourish(ctx, pad - 2, pad - 2, 1, 1, theme.kicker);
  drawCornerFlourish(ctx, w - pad + 2, pad - 2, -1, 1, theme.kicker);
  drawCornerFlourish(ctx, pad - 2, h - pad + 2, 1, -1, theme.kicker);
  drawCornerFlourish(ctx, w - pad + 2, h - pad + 2, -1, -1, theme.kicker);

  let cursorY = isStory ? 185 : 150;
  ctx.textAlign = 'center';

  // Kicker
  ctx.fillStyle = theme.kicker;
  ctx.font = '600 24px system-ui, sans-serif';
  ctx.fillText('NEW YEAR 2027  ·  KEEPSAKE EDITION', w / 2, cursorY);
  cursorY += isStory ? 84 : 68;

  // Main Headline
  ctx.fillStyle = theme.title;
  ctx.font = `600 ${isStory ? 82 : 68}px Georgia, serif`;
  const titleLines = wrapText(ctx, title || 'Our Little Universe', w - 220, 2);
  titleLines.forEach((ln) => {
    ctx.fillText(ln, w / 2, cursorY);
    cursorY += isStory ? 92 : 76;
  });

  // Dedication
  ctx.fillStyle = theme.accent;
  ctx.font = `italic ${isStory ? 42 : 34}px Georgia, serif`;
  ctx.fillText(dedication || 'For Ashu', w / 2, cursorY - 6);
  cursorY += isStory ? 54 : 40;

  // Optional Photo Frame
  if (loadedImg) {
    const imgW = isStory ? (showTimeline ? 580 : 720) : showTimeline ? 420 : 620;
    const imgH = isStory ? (showTimeline ? 440 : 690) : showTimeline ? 310 : 470;
    const imgX = (w - imgW) / 2;

    ctx.save();
    if (theme.id === 'polaroid') {
      ctx.translate(w / 2, cursorY + imgH / 2 + 12);
      ctx.rotate(-0.028);
      ctx.fillStyle = '#f6f2ea';
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 32;
      ctx.shadowOffsetY = 18;
      ctx.fillRect(-imgW / 2 - 22, -imgH / 2 - 22, imgW + 44, imgH + 92);
      ctx.shadowColor = 'transparent';
      drawCoverImage(ctx, loadedImg, -imgW / 2, -imgH / 2, imgW, imgH);
      ctx.fillStyle = '#2d2528';
      ctx.font = 'italic 26px Georgia, serif';
      ctx.fillText(`${startDate || '31 July 2023'} → Forever`, 0, imgH / 2 + 44);
    } else {
      drawRoundedRectPath(ctx, imgX - 10, cursorY - 10, imgW + 20, imgH + 20, 26);
      ctx.fillStyle = theme.frameBg;
      ctx.fill();
      ctx.strokeStyle = theme.border;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.save();
      drawRoundedRectPath(ctx, imgX, cursorY, imgW, imgH, 18);
      ctx.clip();
      drawCoverImage(ctx, loadedImg, imgX, cursorY, imgW, imgH);
      ctx.restore();
    }
    ctx.restore();

    cursorY += imgH + (theme.id === 'polaroid' ? 104 : isStory ? 66 : 48);
  } else {
    // Divider hairline
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 140, cursorY);
    ctx.lineTo(w / 2 + 140, cursorY);
    ctx.stroke();
    cursorY += isStory ? 74 : 56;
  }

  // Optional Days Together Hero Stat
  if (showDays && daysTogether) {
    ctx.fillStyle = theme.kicker;
    ctx.font = `600 ${isStory ? 62 : 50}px Georgia, serif`;
    ctx.fillText(`${daysTogether.toLocaleString()} Days`, w / 2, cursorY + 8);
    ctx.fillStyle = theme.muted;
    ctx.font = '500 22px system-ui, sans-serif';
    ctx.fillText(`SINCE ${String(startDate || '31 July 2023').toUpperCase()}`, w / 2, cursorY + 46);
    cursorY += isStory ? 112 : 88;
  }

  // Optional Milestones List
  if (showTimeline) {
    const visibleCount = !isStory && loadedImg ? 4 : VERIFIED_MILESTONES.length;
    const rowStep = isStory ? (loadedImg ? 66 : 84) : loadedImg ? 52 : 66;
    ctx.textAlign = 'left';
    const leftCol = 158;
    const rightCol = w - 158;

    VERIFIED_MILESTONES.slice(0, visibleCount).forEach((m, i) => {
      const y = cursorY + i * rowStep;
      ctx.fillStyle = theme.kicker;
      ctx.font = `600 ${isStory ? 25 : 22}px Georgia, serif`;
      ctx.fillText(m.date, leftCol, y);

      ctx.fillStyle = theme.body;
      ctx.font = `400 ${isStory ? 25 : 22}px Georgia, serif`;
      ctx.textAlign = 'right';
      ctx.fillText(m.label, rightCol, y);
      ctx.textAlign = 'left';

      if (i < visibleCount - 1) {
        ctx.strokeStyle = theme.innerBorder;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(leftCol, y + 20);
        ctx.lineTo(rightCol, y + 20);
        ctx.stroke();
      }
    });
    ctx.textAlign = 'center';
    cursorY += visibleCount * rowStep + 26;
  }

  // Route Constellation positioned cleanly near bottom
  const footerTop = h - (isStory ? 258 : 196);
  if (showRoute) {
    const routeY = Math.min(footerTop - 78, Math.max(cursorY + 34, footerTop - 108));
    drawRouteConstellation(ctx, w / 2, routeY, isStory ? 740 : 680, theme);
  }

  // Closing line / Duaa
  ctx.fillStyle = theme.accent;
  ctx.font = `italic ${isStory ? 38 : 30}px Georgia, serif`;
  const closingLines = wrapText(
    ctx,
    closingLine || 'Hoping for our Nikah in 2027, InshaAllah.',
    w - 220,
    2
  );
  closingLines.forEach((ln, i) => {
    ctx.fillText(ln, w / 2, footerTop + 26 + i * 44);
  });

  ctx.fillStyle = theme.muted;
  ctx.font = '500 21px system-ui, sans-serif';
  ctx.fillText('Every chapter  ·  Every mile  ·  Always yours', w / 2, h - (isStory ? 112 : 96));
}

export function KeepsakePosterExport({
  title,
  dedication,
  startDate,
  media = [],
}: KeepsakePosterExportProps) {
  const imageAssets = useMemo(
    () => media.filter((m) => m.mediaType === 'image' && Boolean(m.url)),
    [media]
  );

  const [themeId, setThemeId] = useState<PosterThemeId>('midnight');
  const [format, setFormat] = useState<PosterFormatId>('story');
  const [selectedMediaId, setSelectedMediaId] = useState<string>(() => imageAssets[0]?.id || 'none');
  const [customTitle, setCustomTitle] = useState(title || 'Our Little Universe');
  const [customDedication, setCustomDedication] = useState(dedication || 'For Ashu');
  const [closingLine, setClosingLine] = useState('Hoping for our Nikah in 2027, InshaAllah.');
  const [showDays, setShowDays] = useState(true);
  const [showRoute, setShowRoute] = useState(true);
  const [showTimeline, setShowTimeline] = useState(true);
  const [loadedImg, setLoadedImg] = useState<HTMLImageElement | null>(null);
  const [imgStatus, setImgStatus] = useState<'none' | 'loading' | 'ready' | 'error'>('none');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const theme = useMemo(
    () => THEMES.find((t) => t.id === themeId) || THEMES[0],
    [themeId]
  );
  const daysTogether = useMemo(() => computeDaysTogether(startDate), [startDate]);

  // Keep selectedMediaId synced if assets load later
  useEffect(() => {
    if (selectedMediaId === 'none') return;
    if (!imageAssets.some((a) => a.id === selectedMediaId) && imageAssets.length > 0) {
      setSelectedMediaId(imageAssets[0].id);
    }
  }, [imageAssets, selectedMediaId]);

  // Preload selected image with CORS support for safe PNG export
  useEffect(() => {
    const asset = imageAssets.find((a) => a.id === selectedMediaId);
    if (!asset) {
      setLoadedImg(null);
      setImgStatus('none');
      return;
    }
    let cancelled = false;
    setImgStatus('loading');
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      if (!cancelled) {
        setLoadedImg(img);
        setImgStatus('ready');
      }
    };
    img.onerror = () => {
      if (!cancelled) {
        setLoadedImg(null);
        setImgStatus('error');
      }
    };
    img.src = asset.url;
    return () => {
      cancelled = true;
    };
  }, [selectedMediaId, imageAssets]);

  // Live paint preview canvas
  useEffect(() => {
    if (!previewCanvasRef.current) return;
    paintPosterCanvas(previewCanvasRef.current, {
      theme,
      format,
      title: customTitle,
      dedication: customDedication,
      closingLine,
      startDate,
      showDays,
      showRoute,
      showTimeline,
      loadedImg,
      daysTogether,
    });
  }, [
    theme,
    format,
    customTitle,
    customDedication,
    closingLine,
    startDate,
    showDays,
    showRoute,
    showTimeline,
    loadedImg,
    daysTogether,
  ]);

  const exportFreshCanvas = () => {
    const out = document.createElement('canvas');
    paintPosterCanvas(out, {
      theme,
      format,
      title: customTitle,
      dedication: customDedication,
      closingLine,
      startDate,
      showDays,
      showRoute,
      showTimeline,
      loadedImg,
      daysTogether,
    });
    return out;
  };

  const handleDownload = () => {
    setBusy(true);
    setFeedback(null);
    try {
      const canvas = exportFreshCanvas();
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `our-little-universe-${format}-${themeId}.png`;
      a.click();
      soundEngine.unlock();
      soundEngine.playChime();
      setFeedback(`Saved crisp ${format === 'story' ? '1080×1920' : '1080×1350'} PNG.`);
    } catch {
      setFeedback('Could not export with this external photo. Choose "No photo" to download.');
    } finally {
      setBusy(false);
    }
  };

  const handleShare = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const canvas = exportFreshCanvas();
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/png')
      );
      if (!blob) throw new Error('export failed');
      const file = new File([blob], `our-little-universe-${format}.png`, { type: 'image/png' });
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: customTitle || 'Our Little Universe',
          text: closingLine,
          files: [file],
        });
        setFeedback('Story card shared!');
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `our-little-universe-${format}-${themeId}.png`;
        a.click();
        URL.revokeObjectURL(url);
        setFeedback('Saved PNG (ready for WhatsApp / Instagram status).');
      }
      soundEngine.unlock();
      soundEngine.playChime();
    } catch {
      setFeedback('Download or share was cancelled.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,360px)_1fr] gap-7 items-start">
      {/* LEFT: Live WYSIWYG Canvas Preview */}
      <div className="flex flex-col items-center gap-3">
        <div
          className={`w-full rounded-2xl border border-[#d8b46e]/30 bg-[#07040b] p-3 shadow-2xl ${
            format === 'story' ? 'max-w-[300px]' : 'max-w-[330px]'
          }`}
        >
          <canvas
            ref={previewCanvasRef}
            className="w-full h-auto rounded-xl block"
            aria-label="Live preview of your keepsake story card"
          />
        </div>
        <p className="text-[11px] text-[#c7b4e8]/65 tabular-nums-clean">
          {format === 'story' ? '1080 × 1920 · 9:16 Status / Story' : '1080 × 1350 · 4:5 Post'}
          {imgStatus === 'loading' ? ' · Loading photo…' : ''}
          {imgStatus === 'error' ? ' · Photo blocked by host CORS (typographic fallback active)' : ''}
        </p>
      </div>

      {/* RIGHT: Live Customization Controls */}
      <div className="flex flex-col gap-5">
        {/* Format Switcher */}
        <div>
          <p className="text-[11px] text-[#d8b46e] mb-2">Card format</p>
          <div className="inline-flex p-1 rounded-xl bg-[#0d0716] border border-[#c7b4e8]/18 gap-1">
            <button
              type="button"
              onClick={() => setFormat('story')}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                format === 'story'
                  ? 'bg-[#d8b46e] text-[#08050d]'
                  : 'text-[#c7b4e8]/80 hover:text-white'
              }`}
            >
              9:16 Story / Status
            </button>
            <button
              type="button"
              onClick={() => setFormat('feed')}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                format === 'feed'
                  ? 'bg-[#d8b46e] text-[#08050d]'
                  : 'text-[#c7b4e8]/80 hover:text-white'
              }`}
            >
              4:5 Feed Post
            </button>
          </div>
        </div>

        {/* Theme Picker */}
        <div>
          <p className="text-[11px] text-[#d8b46e] mb-2">Poster theme</p>
          <div className="grid grid-cols-2 gap-2">
            {THEMES.map((t) => {
              const active = t.id === themeId;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    soundEngine.unlock();
                    soundEngine.playSoftTap();
                    setThemeId(t.id);
                  }}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-xs transition-colors whitespace-nowrap ${
                    active
                      ? 'border-[#d8b46e] bg-[#d8b46e]/16 text-[#fff9ee]'
                      : 'border-[#c7b4e8]/18 bg-[#120a1f] text-[#c7b4e8]/85 hover:border-[#d8b46e]/40'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-sm shrink-0 border border-white/25"
                    style={{ background: t.swatch }}
                  />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Dynamic Photo Picker from Media Library */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-[11px] text-[#d8b46e] inline-flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5" />
              Featured photo
            </p>
            {imageAssets.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  const idx = imageAssets.findIndex((a) => a.id === selectedMediaId);
                  const next = imageAssets[(idx + 1) % imageAssets.length];
                  if (next) setSelectedMediaId(next.id);
                }}
                className="inline-flex items-center gap-1 text-[11px] text-[#ecd6a8]/80 hover:text-[#ecd6a8]"
              >
                <RefreshCw className="w-3 h-3" />
                Next photo
              </button>
            )}
          </div>
          {imageAssets.length === 0 ? (
            <p className="text-xs text-[#c7b4e8]/65">
              Upload photos in your Media Library to feature them on this poster automatically.
            </p>
          ) : (
            <div className="flex gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedMediaId('none')}
                className={`w-14 h-14 shrink-0 rounded-xl border text-[10px] flex items-center justify-center text-center leading-tight transition-colors ${
                  selectedMediaId === 'none'
                    ? 'border-[#d8b46e] bg-[#d8b46e]/16 text-[#fff9ee]'
                    : 'border-[#c7b4e8]/18 bg-[#120a1f] text-[#c7b4e8]/75'
                }`}
              >
                Text only
              </button>
              {imageAssets.slice(0, 12).map((asset) => {
                const active = asset.id === selectedMediaId;
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => setSelectedMediaId(asset.id)}
                    className={`w-14 h-14 shrink-0 rounded-xl overflow-hidden border transition-all ${
                      active
                        ? 'border-[#d8b46e] ring-2 ring-[#d8b46e]/40'
                        : 'border-[#c7b4e8]/20 opacity-80 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={asset.url}
                      alt={asset.caption || asset.fileName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Custom Copy */}
        <div className="flex flex-col gap-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              maxLength={42}
              placeholder="Poster title"
              className="px-3.5 py-2.5 rounded-xl bg-[#0a0612] border border-[#c7b4e8]/20 text-xs text-[#fff9ee] placeholder:text-[#c7b4e8]/45"
            />
            <input
              type="text"
              value={customDedication}
              onChange={(e) => setCustomDedication(e.target.value)}
              maxLength={42}
              placeholder="Dedication (e.g. For Ashu)"
              className="px-3.5 py-2.5 rounded-xl bg-[#0a0612] border border-[#c7b4e8]/20 text-xs text-[#fff9ee] placeholder:text-[#c7b4e8]/45"
            />
          </div>
          <input
            type="text"
            value={closingLine}
            onChange={(e) => setClosingLine(e.target.value)}
            maxLength={90}
            placeholder="Closing line / Duaa"
            className="px-3.5 py-2.5 rounded-xl bg-[#0a0612] border border-[#c7b4e8]/20 text-xs text-[#fff9ee] placeholder:text-[#c7b4e8]/45"
          />
        </div>

        {/* Section Toggles */}
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#f7f3f9]/85">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showDays}
              onChange={(e) => setShowDays(e.target.checked)}
              className="accent-[#d8b46e]"
            />
            Days together
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showTimeline}
              onChange={(e) => setShowTimeline(e.target.checked)}
              className="accent-[#d8b46e]"
            />
            Milestones
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showRoute}
              onChange={(e) => setShowRoute(e.target.checked)}
              className="accent-[#d8b46e]"
            />
            Route constellation
          </label>
        </div>

        {/* Download & Share Actions */}
        <div className="flex flex-wrap gap-2.5 pt-1">
          <button
            type="button"
            disabled={busy}
            onClick={handleDownload}
            className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#d8b46e] text-[#08050d] text-xs font-semibold hover:bg-[#ecd6a8] disabled:opacity-50 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            {busy ? 'Rendering…' : 'Download PNG'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleShare()}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-[#d8b46e]/40 bg-[#d8b46e]/10 text-[#ecd6a8] text-xs font-medium hover:bg-[#d8b46e]/20 disabled:opacity-50 transition-colors whitespace-nowrap"
          >
            <Share2 className="w-4 h-4" />
            Share Card
          </button>
        </div>
        {feedback && <p className="text-[11px] text-[#ecd6a8]/90">{feedback}</p>}
      </div>
    </div>
  );
}
