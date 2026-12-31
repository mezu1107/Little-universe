import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Download,
  Heart,
  RotateCcw,
  Send,
  Share2,
  Shuffle,
  Undo2,
} from 'lucide-react';
import { soundEngine } from '../../lib/soundEngine.ts';
import { saveBouquetNote } from '../../services/universeService.ts';

type BloomId = 'rose' | 'blush' | 'gold' | 'lavender' | 'ivory' | 'babysbreath';
type WrapId = 'kraft' | 'midnight' | 'blush' | 'ivory';

interface BloomMeta {
  id: BloomId;
  label: string;
  meaning: string;
  outer: string;
  mid: string;
  inner: string;
  center: string;
  heightBias: number;
}

interface WrapMeta {
  id: WrapId;
  label: string;
  paperLight: string;
  paperDark: string;
  paperStroke: string;
  innerSheet: string;
  ribbon: string;
  ribbonLight: string;
  tagBg: string;
  tagInk: string;
}

interface SavedBouquetEntry {
  id: string;
  flowers: BloomId[];
  wrap: WrapId;
  note: string;
  fromName: string;
  createdAt: string;
}

const BLOOMS: BloomMeta[] = [
  {
    id: 'rose',
    label: 'Crimson Rose',
    meaning: 'Deep, unwavering love',
    outer: '#7d1333',
    mid: '#c92e55',
    inner: '#ec5b7c',
    center: '#ffd2d9',
    heightBias: 0,
  },
  {
    id: 'blush',
    label: 'Blush Peony',
    meaning: 'Gentle affection & grace',
    outer: '#c96d8a',
    mid: '#ef9db6',
    inner: '#fbd0dc',
    center: '#fff5f7',
    heightBias: -8,
  },
  {
    id: 'gold',
    label: 'Champagne Rose',
    meaning: 'Our 2027 promise',
    outer: '#9b6d28',
    mid: '#d8b46e',
    inner: '#f2dfb2',
    center: '#fff9e8',
    heightBias: 6,
  },
  {
    id: 'lavender',
    label: 'Lavender Sprig',
    meaning: 'Calm nights & devotion',
    outer: '#6a4ea0',
    mid: '#9f82d8',
    inner: '#cfc0ee',
    center: '#f3edff',
    heightBias: 30,
  },
  {
    id: 'ivory',
    label: 'Ivory Jasmine',
    meaning: 'Pure, lasting peace',
    outer: '#c7b8a1',
    mid: '#eee6d6',
    inner: '#fcfaf4',
    center: '#e8c468',
    heightBias: 14,
  },
  {
    id: 'babysbreath',
    label: "Baby's Breath",
    meaning: 'Soft halo of memories',
    outer: '#b7c4b4',
    mid: '#ecebe6',
    inner: '#ffffff',
    center: '#f7efd7',
    heightBias: 24,
  },
];

const WRAPS: WrapMeta[] = [
  {
    id: 'kraft',
    label: 'Kraft Linen',
    paperLight: '#d8bc93',
    paperDark: '#9d7c52',
    paperStroke: '#ebd4b0',
    innerSheet: '#f4ead8',
    ribbon: '#9e2648',
    ribbonLight: '#cf486d',
    tagBg: '#f9f2e4',
    tagInk: '#2e1d18',
  },
  {
    id: 'midnight',
    label: 'Midnight Velvet',
    paperLight: '#2f2042',
    paperDark: '#160d24',
    paperStroke: '#8d73a8',
    innerSheet: '#3e2c57',
    ribbon: '#d8b46e',
    ribbonLight: '#f3dfb0',
    tagBg: '#1c112b',
    tagInk: '#f6ebd2',
  },
  {
    id: 'blush',
    label: 'Blush Organza',
    paperLight: '#e7bac6',
    paperDark: '#b87f91',
    paperStroke: '#f7dde4',
    innerSheet: '#faf0f3',
    ribbon: '#8f475e',
    ribbonLight: '#c4758f',
    tagBg: '#fff8fa',
    tagInk: '#3d1f29',
  },
  {
    id: 'ivory',
    label: 'Ivory Editorial',
    paperLight: '#efe6d5',
    paperDark: '#c6b69d',
    paperStroke: '#fffaf0',
    innerSheet: '#d9ccb6',
    ribbon: '#7d1c35',
    ribbonLight: '#b53858',
    tagBg: '#fffdf7',
    tagInk: '#271a1e',
  },
];

const PRESETS: Array<{ label: string; wrap: WrapId; stems: BloomId[] }> = [
  {
    label: 'Classic Red',
    wrap: 'kraft',
    stems: ['lavender', 'rose', 'babysbreath', 'rose', 'ivory', 'rose', 'babysbreath'],
  },
  {
    label: 'Nikah Gold',
    wrap: 'ivory',
    stems: ['babysbreath', 'gold', 'ivory', 'gold', 'blush', 'ivory', 'gold'],
  },
  {
    label: 'Midnight Romance',
    wrap: 'midnight',
    stems: ['lavender', 'rose', 'gold', 'blush', 'rose', 'babysbreath', 'lavender'],
  },
  {
    label: 'Full 11 Stems',
    wrap: 'blush',
    stems: [
      'lavender',
      'babysbreath',
      'rose',
      'blush',
      'gold',
      'rose',
      'ivory',
      'blush',
      'rose',
      'babysbreath',
      'lavender',
    ],
  },
];

const MAX_STEMS = 11;
const STORAGE_KEY = 'olu_bouquets_v2';

function loadSavedBouquets(): SavedBouquetEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 6) : [];
  } catch {
    return [];
  }
}

function getBloomMeta(id: string): BloomMeta {
  return BLOOMS.find((b) => b.id === id) || BLOOMS[0];
}

function getWrapMeta(id: WrapId): WrapMeta {
  return WRAPS.find((w) => w.id === id) || WRAPS[0];
}

interface StemLayout {
  x: number;
  y: number;
  angle: number;
  scale: number;
  zIndex: number;
}

function computeStemLayouts(stems: BloomId[]): StemLayout[] {
  const count = stems.length;
  if (count === 0) return [];
  const centerX = 200;
  const baseY = 175;

  return stems.map((id, i) => {
    const meta = getBloomMeta(id);
    const norm = count === 1 ? 0 : (i / (count - 1)) * 2 - 1; // -1 to 1
    const spreadX = norm * Math.min(96, 32 + count * 7.5);
    const arcLift = (1 - Math.abs(norm) * 0.85) * 44;
    const rowWave = count > 4 ? (i % 2 === 0 ? -10 : 12) : 0;
    const jitter = Math.sin(i * 2.7 + 0.6) * 4;
    const x = centerX + spreadX + jitter;
    const y = baseY - arcLift - meta.heightBias * 0.65 + rowWave;
    const angle = norm * 24 + Math.cos(i * 1.9) * 4;
    const scale = id === 'babysbreath' ? 0.92 : id === 'lavender' ? 1 : 0.94 + (1 - Math.abs(norm)) * 0.14;
    const zIndex = id === 'lavender' || id === 'babysbreath' ? 1 : 2 + (i % 3);
    return { x, y, angle, scale, zIndex };
  });
}

function BloomHead({ meta, uid }: { meta: BloomMeta; uid: string }) {
  if (meta.id === 'lavender') {
    return (
      <g>
        <path
          d="M 0 18 Q -1 -6 0 -30"
          stroke="#5f7a5a"
          strokeWidth="2.4"
          fill="none"
          strokeLinecap="round"
        />
        {[
          { y: -28, rx: 4.5, ry: 6, dx: 0, fill: meta.inner },
          { y: -21, rx: 5, ry: 6, dx: -5, fill: meta.mid },
          { y: -20, rx: 5, ry: 6, dx: 5, fill: meta.inner },
          { y: -12, rx: 5.5, ry: 6.5, dx: -6, fill: meta.outer },
          { y: -11, rx: 5.5, ry: 6.5, dx: 6, fill: meta.mid },
          { y: -3, rx: 5.5, ry: 6, dx: -5, fill: meta.mid },
          { y: -2, rx: 5.5, ry: 6, dx: 5, fill: meta.outer },
          { y: 5, rx: 4.5, ry: 5, dx: 0, fill: meta.mid },
        ].map((bud, i) => (
          <ellipse
            key={i}
            cx={bud.dx}
            cy={bud.y}
            rx={bud.rx}
            ry={bud.ry}
            fill={bud.fill}
            opacity={0.95}
          />
        ))}
      </g>
    );
  }

  if (meta.id === 'babysbreath') {
    const sprigs = [
      { cx: 0, cy: -18, r: 4.5 },
      { cx: -14, cy: -12, r: 4 },
      { cx: 14, cy: -10, r: 4.2 },
      { cx: -8, cy: -2, r: 3.6 },
      { cx: 10, cy: 1, r: 3.8 },
      { cx: -19, cy: 2, r: 3.4 },
      { cx: 19, cy: -22, r: 3.2 },
      { cx: 2, cy: -28, r: 3.3 },
    ];
    return (
      <g>
        <path
          d="M 0 22 Q -2 0 -14 -12 M 0 18 Q 3 0 14 -10 M 0 8 L 0 -26 M 0 12 Q -10 8 -19 2 M 4 -2 Q 12 -14 19 -22"
          stroke="#6d8f6e"
          strokeWidth="1.5"
          fill="none"
          strokeLinecap="round"
        />
        {sprigs.map((s, i) => (
          <g key={i}>
            <circle cx={s.cx} cy={s.cy} r={s.r} fill="#f7f5f0" />
            <circle cx={s.cx} cy={s.cy} r={s.r * 0.42} fill="#e8d8b0" />
          </g>
        ))}
      </g>
    );
  }

  if (meta.id === 'ivory') {
    return (
      <g>
        <defs>
          <radialGradient id={`grad-${uid}`} cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor={meta.inner} />
            <stop offset="68%" stopColor={meta.mid} />
            <stop offset="100%" stopColor={meta.outer} />
          </radialGradient>
        </defs>
        {[0, 72, 144, 216, 288].map((deg) => (
          <ellipse
            key={deg}
            cx="0"
            cy="-12"
            rx="8.5"
            ry="13"
            fill={`url(#grad-${uid})`}
            stroke="rgba(180,162,135,0.45)"
            strokeWidth="0.6"
            transform={`rotate(${deg})`}
          />
        ))}
        <circle cx="0" cy="0" r="6" fill="#dfb353" />
        <circle cx="0" cy="0" r="2.6" fill="#fff4d4" />
      </g>
    );
  }

  if (meta.id === 'blush') {
    return (
      <g>
        <defs>
          <radialGradient id={`peony-${uid}`} cx="45%" cy="40%" r="60%">
            <stop offset="0%" stopColor={meta.inner} />
            <stop offset="65%" stopColor={meta.mid} />
            <stop offset="100%" stopColor={meta.outer} />
          </radialGradient>
        </defs>
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
          <ellipse
            key={deg}
            cx="0"
            cy="-11"
            rx="11"
            ry="13.5"
            fill={`url(#peony-${uid})`}
            opacity="0.92"
            transform={`rotate(${deg})`}
          />
        ))}
        {[20, 80, 140, 200, 260, 320].map((deg) => (
          <ellipse
            key={`in-${deg}`}
            cx="0"
            cy="-6.5"
            rx="8"
            ry="10"
            fill={meta.inner}
            opacity="0.95"
            transform={`rotate(${deg})`}
          />
        ))}
        <circle cx="0" cy="0" r="5.5" fill={meta.center} opacity="0.9" />
      </g>
    );
  }

  // Crimson & Champagne Rose (layered spiral petals)
  return (
    <g>
      <defs>
        <radialGradient id={`rose-${uid}`} cx="42%" cy="38%" r="62%">
          <stop offset="0%" stopColor={meta.inner} />
          <stop offset="56%" stopColor={meta.mid} />
          <stop offset="100%" stopColor={meta.outer} />
        </radialGradient>
      </defs>
      {[0, 60, 120, 180, 240, 300].map((deg) => (
        <ellipse
          key={`out-${deg}`}
          cx="0"
          cy="-10"
          rx="12.5"
          ry="11"
          fill={`url(#rose-${uid})`}
          stroke="rgba(40,8,20,0.18)"
          strokeWidth="0.6"
          transform={`rotate(${deg})`}
        />
      ))}
      {[30, 102, 174, 246, 318].map((deg) => (
        <ellipse
          key={`mid-${deg}`}
          cx="0"
          cy="-6"
          rx="9.5"
          ry="8.5"
          fill={meta.mid}
          stroke={meta.outer}
          strokeWidth="0.7"
          transform={`rotate(${deg})`}
        />
      ))}
      <path
        d="M -6 -2 C -6 -9, 6 -9, 6 -1 C 6 5, -3 6, -4 0 C -4 -4, 3 -4, 2 1"
        fill={meta.inner}
        stroke={meta.outer}
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <circle cx="-1" cy="-2" r="2.6" fill={meta.center} opacity="0.85" />
    </g>
  );
}

function renderBouquetToCanvas(
  stems: BloomId[],
  wrap: WrapMeta,
  note: string,
  fromName: string
): HTMLCanvasElement {
  const w = 1080;
  const h = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Rich background
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0a0511');
  bg.addColorStop(0.45, '#1d102e');
  bg.addColorStop(1, '#09040e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Warm ambient halo
  const halo = ctx.createRadialGradient(w / 2, 540, 40, w / 2, 540, 480);
  halo.addColorStop(0, 'rgba(216,180,110,0.22)');
  halo.addColorStop(0.5, 'rgba(229,152,170,0.09)');
  halo.addColorStop(1, 'transparent');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h);

  // Gold hairline border
  ctx.strokeStyle = 'rgba(216,180,110,0.42)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(48, 48, w - 96, h - 96);
  ctx.strokeStyle = 'rgba(199,180,232,0.16)';
  ctx.lineWidth = 1;
  ctx.strokeRect(64, 64, w - 128, h - 128);

  // Header typography
  ctx.textAlign = 'center';
  ctx.fillStyle = '#d8b46e';
  ctx.font = '500 24px system-ui, sans-serif';
  ctx.fillText('A DIGITAL BOUQUET FOR ASHU', w / 2, 132);

  ctx.fillStyle = '#fff8ec';
  ctx.font = '600 62px Georgia, serif';
  ctx.fillText('Handpicked With Love', w / 2, 206);

  // Scale bouquet drawing area (viewBox 400x360 mapped cleanly into center)
  const scale = 2.15;
  const ox = w / 2 - 200 * scale;
  const oy = 250;

  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);

  // Back wrap paper
  ctx.beginPath();
  ctx.moveTo(200, 326);
  ctx.lineTo(106, 136);
  ctx.quadraticCurveTo(155, 108, 200, 126);
  ctx.quadraticCurveTo(245, 108, 294, 136);
  ctx.closePath();
  ctx.fillStyle = wrap.innerSheet;
  ctx.fill();
  ctx.strokeStyle = wrap.paperStroke;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Compute stem layout
  const layouts = computeStemLayouts(stems);

  // Stems
  layouts.forEach((l) => {
    ctx.beginPath();
    ctx.moveTo(200, 292);
    ctx.quadraticCurveTo((200 + l.x) / 2, 232, l.x, l.y + 8);
    ctx.strokeStyle = '#4e734e';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
  });

  // Eucalyptus leaves flanking
  const leaves = [
    { x: 138, y: 196, r: -0.65 },
    { x: 262, y: 196, r: 0.65 },
    { x: 122, y: 164, r: -0.85 },
    { x: 278, y: 164, r: 0.85 },
  ];
  leaves.forEach((lf) => {
    ctx.save();
    ctx.translate(lf.x, lf.y);
    ctx.rotate(lf.r);
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 10, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#3f6a4a';
    ctx.fill();
    ctx.restore();
  });

  // Sort blooms by zIndex and paint
  const ordered = stems
    .map((id, i) => ({ id, layout: layouts[i] }))
    .sort((a, b) => a.layout.zIndex - b.layout.zIndex);

  ordered.forEach(({ id, layout }) => {
    const meta = getBloomMeta(id);
    ctx.save();
    ctx.translate(layout.x, layout.y);
    ctx.rotate((layout.angle * Math.PI) / 180);
    ctx.scale(layout.scale, layout.scale);

    if (id === 'babysbreath') {
      const dots = [
        [0, -18, 4.5],
        [-14, -12, 4],
        [14, -10, 4.2],
        [-8, -2, 3.6],
        [10, 1, 3.8],
        [-19, 2, 3.4],
        [19, -22, 3.2],
        [2, -28, 3.3],
      ];
      dots.forEach(([dx, dy, dr]) => {
        ctx.beginPath();
        ctx.arc(dx, dy, dr, 0, Math.PI * 2);
        ctx.fillStyle = '#f8f6f0';
        ctx.fill();
      });
    } else if (id === 'lavender') {
      for (let k = 0; k < 7; k += 1) {
        ctx.beginPath();
        ctx.ellipse(k % 2 === 0 ? -5 : 5, -26 + k * 5, 5.5, 6.2, 0, 0, Math.PI * 2);
        ctx.fillStyle = k < 3 ? meta.inner : meta.mid;
        ctx.fill();
      }
    } else if (id === 'ivory') {
      for (let k = 0; k < 5; k += 1) {
        ctx.save();
        ctx.rotate((k * 72 * Math.PI) / 180);
        ctx.beginPath();
        ctx.ellipse(0, -12, 8.5, 13, 0, 0, Math.PI * 2);
        ctx.fillStyle = meta.mid;
        ctx.fill();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = '#dfb353';
      ctx.fill();
    } else {
      // Rose / Peony layered petals
      const count = id === 'blush' ? 8 : 6;
      for (let k = 0; k < count; k += 1) {
        ctx.save();
        ctx.rotate(((k * 360) / count) * (Math.PI / 180));
        ctx.beginPath();
        ctx.ellipse(0, -10, id === 'blush' ? 11 : 12.5, 11.5, 0, 0, Math.PI * 2);
        ctx.fillStyle = meta.outer;
        ctx.fill();
        ctx.restore();
      }
      for (let k = 0; k < 5; k += 1) {
        ctx.save();
        ctx.rotate(((k * 72 + 24) * Math.PI) / 180);
        ctx.beginPath();
        ctx.ellipse(0, -6.5, 9.2, 8.2, 0, 0, Math.PI * 2);
        ctx.fillStyle = meta.mid;
        ctx.fill();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
      ctx.fillStyle = meta.inner;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-1, -1.5, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = meta.center;
      ctx.fill();
    }

    ctx.restore();
  });

  // Front wrap paper
  const pGrad = ctx.createLinearGradient(130, 195, 270, 326);
  pGrad.addColorStop(0, wrap.paperLight);
  pGrad.addColorStop(1, wrap.paperDark);
  ctx.beginPath();
  ctx.moveTo(132, 200);
  ctx.quadraticCurveTo(200, 224, 268, 200);
  ctx.lineTo(228, 326);
  ctx.quadraticCurveTo(200, 336, 172, 326);
  ctx.closePath();
  ctx.fillStyle = pGrad;
  ctx.fill();
  ctx.strokeStyle = wrap.paperStroke;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Satin ribbon & bow
  ctx.fillStyle = wrap.ribbon;
  ctx.fillRect(156, 250, 88, 12);
  ctx.beginPath();
  ctx.ellipse(180, 256, 22, 11, -0.22, 0, Math.PI * 2);
  ctx.ellipse(220, 256, 22, 11, 0.22, 0, Math.PI * 2);
  ctx.fillStyle = wrap.ribbonLight;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(200, 256, 8, 0, Math.PI * 2);
  ctx.fillStyle = wrap.ribbon;
  ctx.fill();

  ctx.restore();

  // Note card box
  const noteCardY = 988;
  ctx.fillStyle = wrap.tagBg;
  ctx.strokeStyle = 'rgba(216,180,110,0.45)';
  ctx.lineWidth = 2;
  const r = 22;
  const x = 140;
  const cw = w - 280;
  const ch = 226;
  ctx.beginPath();
  ctx.moveTo(x + r, noteCardY);
  ctx.lineTo(x + cw - r, noteCardY);
  ctx.quadraticCurveTo(x + cw, noteCardY, x + cw, noteCardY + r);
  ctx.lineTo(x + cw, noteCardY + ch - r);
  ctx.quadraticCurveTo(x + cw, noteCardY + ch, x + cw - r, noteCardY + ch);
  ctx.lineTo(x + r, noteCardY + ch);
  ctx.quadraticCurveTo(x, noteCardY + ch, x, noteCardY + ch - r);
  ctx.lineTo(x, noteCardY + r);
  ctx.quadraticCurveTo(x, noteCardY, x + r, noteCardY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Wrap note lines nicely
  const finalNote = note.trim() || 'Every flower here carries a piece of my heart for you, Ashu.';
  ctx.fillStyle = wrap.tagInk;
  ctx.font = 'italic 34px Georgia, serif';
  const words = finalNote.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  words.forEach((word) => {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > cw - 90 && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  });
  if (current) lines.push(current);

  const visibleLines = lines.slice(0, 3);
  const lineStartY = noteCardY + (visibleLines.length === 1 ? 105 : visibleLines.length === 2 ? 84 : 68);
  visibleLines.forEach((line, i) => {
    ctx.fillText(line, w / 2, lineStartY + i * 44);
  });

  ctx.fillStyle = wrap.tagInk;
  ctx.globalAlpha = 0.72;
  ctx.font = '500 22px system-ui, sans-serif';
  ctx.fillText(
    `To Ashu  ·  From ${fromName.trim() || 'Yours Always'}  ·  ${stems.length} Stems`,
    w / 2,
    noteCardY + ch - 30
  );
  ctx.globalAlpha = 1;

  // Footer
  ctx.fillStyle = 'rgba(216,180,110,0.72)';
  ctx.font = '400 22px Georgia, serif';
  ctx.fillText('Our Little Universe  ·  New Year 2027', w / 2, 1272);

  return canvas;
}

export function BouquetBuilder() {
  const [stems, setStems] = useState<BloomId[]>([
    'lavender',
    'rose',
    'babysbreath',
    'gold',
    'rose',
    'blush',
  ]);
  const [wrapId, setWrapId] = useState<WrapId>('midnight');
  const [note, setNote] = useState('');
  const [fromName, setFromName] = useState('');
  const [lastAdded, setLastAdded] = useState<BloomId | null>('rose');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [gifted, setGifted] = useState(false);
  const [petalBurst, setPetalBurst] = useState(0);
  const [saving, setSaving] = useState(false);
  const [shareMsg, setShareMsg] = useState<string | null>(null);
  const [savedList, setSavedList] = useState<SavedBouquetEntry[]>(() => loadSavedBouquets());
  const stageRef = useRef<HTMLDivElement | null>(null);

  const wrap = getWrapMeta(wrapId);
  const layouts = useMemo(() => computeStemLayouts(stems), [stems]);
  const sortedIndices = useMemo(
    () => stems.map((_, i) => i).sort((a, b) => layouts[a].zIndex - layouts[b].zIndex),
    [stems, layouts]
  );

  const activeBloomMeta = useMemo(() => {
    if (hoveredIdx !== null && stems[hoveredIdx]) return getBloomMeta(stems[hoveredIdx]);
    if (lastAdded) return getBloomMeta(lastAdded);
    return stems.length > 0 ? getBloomMeta(stems[stems.length - 1]) : null;
  }, [hoveredIdx, lastAdded, stems]);

  const addBloom = (id: BloomId) => {
    if (stems.length >= MAX_STEMS) return;
    soundEngine.unlock();
    soundEngine.playSparkle();
    setStems((prev) => [...prev, id]);
    setLastAdded(id);
    setGifted(false);
    setShareMsg(null);
  };

  const removeStem = (idx: number) => {
    soundEngine.unlock();
    soundEngine.playSoftTap();
    setStems((prev) => prev.filter((_, i) => i !== idx));
    setHoveredIdx(null);
    setGifted(false);
  };

  const undoLast = () => {
    if (stems.length === 0) return;
    setStems((prev) => prev.slice(0, -1));
    setGifted(false);
  };

  const randomize = () => {
    soundEngine.unlock();
    soundEngine.playChime();
    const count = 7 + Math.floor(Math.random() * 4);
    const pool: BloomId[] = ['rose', 'blush', 'gold', 'lavender', 'ivory', 'babysbreath'];
    const next: BloomId[] = Array.from({ length: count }, () => pool[Math.floor(Math.random() * pool.length)]);
    setStems(next);
    setWrapId(WRAPS[Math.floor(Math.random() * WRAPS.length)].id);
    setLastAdded(next[next.length - 1]);
    setGifted(false);
  };

  const applyPreset = (preset: (typeof PRESETS)[number]) => {
    soundEngine.unlock();
    soundEngine.playSparkle();
    setWrapId(preset.wrap);
    setStems([...preset.stems]);
    setLastAdded(preset.stems[preset.stems.length - 1]);
    setGifted(false);
  };

  const handleGift = async () => {
    if (stems.length === 0 || saving) return;
    setSaving(true);
    try {
      const finalNote = note.trim() || 'Every flower here carries a piece of my heart for you, Ashu.';
      await saveBouquetNote(stems, finalNote);
      const entry: SavedBouquetEntry = {
        id: `bq-${Date.now()}`,
        flowers: [...stems],
        wrap: wrapId,
        note: finalNote,
        fromName: fromName.trim(),
        createdAt: new Date().toLocaleDateString('en-GB', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }),
      };
      const updated = [entry, ...savedList].slice(0, 6);
      setSavedList(updated);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {
        /* ignore storage quota */
      }
      soundEngine.unlock();
      soundEngine.playChime();
      setGifted(true);
      setPetalBurst((n) => n + 1);
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadCard = () => {
    if (stems.length === 0) return;
    const canvas = renderBouquetToCanvas(stems, wrap, note, fromName);
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = 'bouquet-for-ashu.png';
    link.click();
    soundEngine.unlock();
    soundEngine.playChime();
    setShareMsg('Bouquet PNG saved!');
  };

  const handleShareCard = async () => {
    if (stems.length === 0) return;
    const canvas = renderBouquetToCanvas(stems, wrap, note, fromName);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) return;
    const file = new File([blob], 'bouquet-for-ashu.png', { type: 'image/png' });
    if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          title: 'A Bouquet for Ashu',
          text: note.trim() || 'Handpicked just for you, Ashu.',
          files: [file],
        });
        setShareMsg('Shared with love.');
      } catch {
        /* user cancelled */
      }
    } else {
      handleDownloadCard();
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 lg:grid-cols-[1.08fr_1fr] gap-6 items-start">
        {/* LEFT: Lush Interactive Bouquet Stage */}
        <div
          ref={stageRef}
          className="relative rounded-2xl border border-[#d8b46e]/30 bg-[radial-gradient(circle_at_50%_42%,#2c173d_0%,#13091f_62%,#09050f_100%)] overflow-hidden flex flex-col justify-between min-h-[410px] sm:min-h-[460px] p-4"
        >
          {/* Floating Petal Celebration Shower */}
          <AnimatePresence>
            {petalBurst > 0 && (
              <div key={petalBurst} className="pointer-events-none absolute inset-0 overflow-hidden z-20">
                {Array.from({ length: 18 }).map((_, i) => {
                  const leftPct = 8 + ((i * 37) % 84);
                  const color = i % 3 === 0 ? '#e04f73' : i % 3 === 1 ? '#f2a4b8' : '#e6c57a';
                  return (
                    <motion.span
                      key={i}
                      initial={{ y: -24, x: 0, opacity: 1, rotate: 0, scale: 0.7 + (i % 3) * 0.25 }}
                      animate={{
                        y: 470,
                        x: (i % 2 === 0 ? 1 : -1) * (18 + (i % 4) * 14),
                        opacity: 0,
                        rotate: (i % 2 === 0 ? 1 : -1) * 260,
                      }}
                      transition={{ duration: 2.2 + (i % 5) * 0.28, delay: i * 0.04, ease: 'easeOut' }}
                      className="absolute w-3.5 h-2 rounded-full"
                      style={{ left: `${leftPct}%`, top: 0, backgroundColor: color }}
                    />
                  );
                })}
              </div>
            )}
          </AnimatePresence>

          {/* Top quiet unboxed status line */}
          <div className="flex items-center justify-between text-[11px] text-[#ecd6a8]/80 z-10 tabular-nums-clean">
            <span>
              {stems.length} / {MAX_STEMS} stems · {wrap.label}
            </span>
            <span>Tap a bloom to remove</span>
          </div>

          {/* Central Botanical SVG Stage */}
          <div className="relative flex-1 flex items-center justify-center my-1">
            {stems.length === 0 ? (
              <div className="text-center px-6 py-12">
                <p className="font-display-serif text-2xl text-[#fff9ee]/85">Start building her bouquet</p>
                <p className="text-xs text-[#c7b4e8]/65 mt-1.5">
                  Pick flowers on the right or tap a preset arrangement.
                </p>
              </div>
            ) : (
              <svg
                viewBox="0 0 400 355"
                className="w-full max-w-[390px] h-auto drop-shadow-[0_18px_36px_rgba(0,0,0,0.55)]"
                role="img"
                aria-label={`Custom bouquet with ${stems.length} flowers wrapped in ${wrap.label}`}
              >
                <defs>
                  <linearGradient id="frontPaperGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={wrap.paperLight} />
                    <stop offset="100%" stopColor={wrap.paperDark} />
                  </linearGradient>
                  <linearGradient id="leftFoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={wrap.paperLight} stopOpacity="0.95" />
                    <stop offset="100%" stopColor={wrap.paperDark} stopOpacity="0.98" />
                  </linearGradient>
                  <linearGradient id="rightFoldGrad" x1="100%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor={wrap.paperLight} stopOpacity="0.9" />
                    <stop offset="100%" stopColor={wrap.paperDark} />
                  </linearGradient>
                  <radialGradient id="stageWarmGlow" cx="50%" cy="46%" r="48%">
                    <stop offset="0%" stopColor="rgba(236,214,168,0.18)" />
                    <stop offset="100%" stopColor="rgba(236,214,168,0)" />
                  </radialGradient>
                </defs>

                {/* Back glow behind flowers */}
                <circle cx="200" cy="146" r="138" fill="url(#stageWarmGlow)" />

                {/* Back wrapping paper silhouette */}
                <path
                  d="M 200 326 L 98 134 Q 148 102 200 124 Q 252 102 302 134 Z"
                  fill={wrap.innerSheet}
                  stroke={wrap.paperStroke}
                  strokeWidth="1.2"
                  opacity="0.95"
                />
                {/* Inner tissue paper pleats */}
                <path
                  d="M 118 148 Q 160 128 200 144 Q 240 128 282 148 L 244 252 L 156 252 Z"
                  fill={wrap.paperStroke}
                  opacity="0.28"
                />

                {/* Back eucalyptus sprigs */}
                <g opacity="0.92">
                  <path d="M 196 270 Q 152 214 114 152" stroke="#395c44" strokeWidth="2.5" fill="none" />
                  <path d="M 204 270 Q 248 214 286 152" stroke="#395c44" strokeWidth="2.5" fill="none" />
                  {[
                    { cx: 122, cy: 162, r: -48 },
                    { cx: 136, cy: 184, r: -38 },
                    { cx: 148, cy: 204, r: -30 },
                    { cx: 278, cy: 162, r: 48 },
                    { cx: 264, cy: 184, r: 38 },
                    { cx: 252, cy: 204, r: 30 },
                  ].map((lf, i) => (
                    <ellipse
                      key={i}
                      cx={lf.cx}
                      cy={lf.cy}
                      rx="18"
                      ry="8"
                      fill={i % 2 === 0 ? '#416f4f' : '#2f543b'}
                      transform={`rotate(${lf.r} ${lf.cx} ${lf.cy})`}
                    />
                  ))}
                </g>

                {/* Curved stems fanning downward */}
                {stems.map((id, i) => {
                  const l = layouts[i];
                  return (
                    <path
                      key={`stem-${id}-${i}`}
                      d={`M 200 296 Q ${(200 + l.x) / 2} 230 ${l.x} ${l.y + 8}`}
                      stroke="#4a734d"
                      strokeWidth={id === 'babysbreath' ? '1.8' : '3.2'}
                      fill="none"
                      strokeLinecap="round"
                    />
                  );
                })}

                {/* Interactive Blooms */}
                {sortedIndices.map((idx) => {
                  const id = stems[idx];
                  const meta = getBloomMeta(id);
                  const l = layouts[idx];
                  const isHovered = hoveredIdx === idx;
                  return (
                    <g
                      key={`bloom-${id}-${idx}`}
                      transform={`translate(${l.x}, ${l.y}) rotate(${l.angle}) scale(${isHovered ? l.scale * 1.16 : l.scale})`}
                      onClick={() => removeStem(idx)}
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      className="cursor-pointer transition-transform duration-150"
                      style={{
                        filter: isHovered
                          ? 'drop-shadow(0 0 12px rgba(236,214,168,0.85))'
                          : 'drop-shadow(0 4px 6px rgba(0,0,0,0.32))',
                      }}
                    >
                      <title>{`${meta.label} — click to remove`}</title>
                      <BloomHead meta={meta} uid={`${idx}-${id}`} />
                    </g>
                  );
                })}

                {/* Front layered folded wrapping paper */}
                <path
                  d="M 128 202 L 172 328 Q 200 338 200 326 L 200 220 Q 160 218 128 202 Z"
                  fill="url(#leftFoldGrad)"
                  stroke={wrap.paperStroke}
                  strokeWidth="1.1"
                />
                <path
                  d="M 272 202 L 228 328 Q 200 338 200 326 L 200 220 Q 240 218 272 202 Z"
                  fill="url(#rightFoldGrad)"
                  stroke={wrap.paperStroke}
                  strokeWidth="1.1"
                />
                <path
                  d="M 136 206 Q 200 228 264 206 L 227 325 Q 200 334 173 325 Z"
                  fill="url(#frontPaperGrad)"
                  opacity="0.96"
                  stroke={wrap.paperStroke}
                  strokeWidth="0.9"
                />

                {/* Satin ribbon wrap + flowing bow tails */}
                <path
                  d="M 156 250 Q 200 258 244 250 L 241 263 Q 200 271 159 263 Z"
                  fill={wrap.ribbon}
                />
                <path
                  d="M 196 262 Q 178 294 166 322 L 178 318 L 182 328 Q 192 296 202 262 Z"
                  fill={wrap.ribbon}
                  opacity="0.92"
                />
                <path
                  d="M 204 262 Q 222 294 234 322 L 222 318 L 218 328 Q 208 296 198 262 Z"
                  fill={wrap.ribbonLight}
                  opacity="0.92"
                />
                <ellipse
                  cx="178"
                  cy="256"
                  rx="23"
                  ry="11"
                  fill={wrap.ribbonLight}
                  transform="rotate(-14 178 256)"
                />
                <ellipse
                  cx="222"
                  cy="256"
                  rx="23"
                  ry="11"
                  fill={wrap.ribbonLight}
                  transform="rotate(14 222 256)"
                />
                <rect x="191" y="247" width="18" height="17" rx="5" fill={wrap.ribbon} />

                {/* Hanging handwritten gift tag */}
                <line x1="214" y1="262" x2="256" y2="288" stroke={wrap.paperStroke} strokeWidth="1" />
                <g transform="translate(252, 282) rotate(8)">
                  <rect
                    x="0"
                    y="0"
                    width="82"
                    height="36"
                    rx="4"
                    fill={wrap.tagBg}
                    stroke={wrap.paperStroke}
                    strokeWidth="1"
                  />
                  <circle cx="8" cy="18" r="2.2" fill={wrap.ribbon} />
                  <text
                    x="46"
                    y="16"
                    textAnchor="middle"
                    fill={wrap.tagInk}
                    fontSize="8.5"
                    fontFamily="Georgia, serif"
                    fontStyle="italic"
                  >
                    For Ashu
                  </text>
                  <text
                    x="46"
                    y="27"
                    textAnchor="middle"
                    fill={wrap.tagInk}
                    opacity="0.7"
                    fontSize="6.5"
                    fontFamily="system-ui, sans-serif"
                  >
                    {(fromName.trim() || 'Always Yours').slice(0, 14)}
                  </text>
                </g>
              </svg>
            )}
          </div>

          {/* Live floral meaning caption */}
          <div className="z-10 pt-2 border-t border-[#c7b4e8]/12 flex items-center justify-between gap-2 text-xs">
            <span className="font-display-serif italic text-[#fff9ee]/90 text-sm truncate">
              {activeBloomMeta
                ? `${activeBloomMeta.label} — ${activeBloomMeta.meaning}`
                : 'Choose a flower to add meaning'}
            </span>
            {gifted && (
              <span className="inline-flex items-center gap-1 text-[#ecd6a8] text-[11px] shrink-0">
                <Heart className="w-3 h-3 fill-current text-[#e598aa]" />
                Gifted
              </span>
            )}
          </div>
        </div>

        {/* RIGHT: Interactive Florist Controls */}
        <div className="flex flex-col gap-5">
          {/* Quick Presets */}
          <div>
            <p className="text-[11px] text-[#d8b46e] mb-2">Ready-made arrangements</p>
            <div className="grid grid-cols-2 gap-1.5">
              {PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="px-3 py-2 rounded-lg border border-[#c7b4e8]/18 bg-[#150c24] text-xs text-[#f7f3f9] hover:border-[#d8b46e]/55 hover:bg-[#1e1133] transition-colors text-left truncate whitespace-nowrap"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Flower Stem Picker */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-[11px] text-[#d8b46e]">Add flowers (max {MAX_STEMS})</p>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={undoLast}
                  disabled={stems.length === 0}
                  title="Undo last flower"
                  className="p-1.5 rounded-md text-[#c7b4e8]/80 hover:text-white hover:bg-white/5 disabled:opacity-35"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={randomize}
                  title="Random bouquet"
                  className="p-1.5 rounded-md text-[#c7b4e8]/80 hover:text-[#ecd6a8] hover:bg-white/5"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStems([]);
                    setGifted(false);
                  }}
                  title="Clear bouquet"
                  className="p-1.5 rounded-md text-[#c7b4e8]/80 hover:text-rose-300 hover:bg-white/5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {BLOOMS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  disabled={stems.length >= MAX_STEMS}
                  onClick={() => addBloom(b.id)}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-[#c7b4e8]/18 bg-[#120a1f] text-left hover:border-[#d8b46e]/55 hover:bg-[#1b102d] disabled:opacity-45 transition-colors min-h-[44px]"
                >
                  <span
                    className="w-4 h-4 rounded-full shrink-0 border border-white/25"
                    style={{
                      background: `radial-gradient(circle at 35% 35%, ${b.inner}, ${b.mid} 60%, ${b.outer})`,
                    }}
                  />
                  <span className="text-xs text-[#fff9ee] truncate">{b.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Wrapping Paper & Ribbon Style */}
          <div>
            <p className="text-[11px] text-[#d8b46e] mb-2">Wrapping paper & ribbon</p>
            <div className="grid grid-cols-2 gap-1.5">
              {WRAPS.map((w) => {
                const active = w.id === wrapId;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.playSoftTap();
                      setWrapId(w.id);
                    }}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[#d8b46e] bg-[#d8b46e]/16 text-[#fff9ee]'
                        : 'border-[#c7b4e8]/16 bg-[#120a1f] text-[#c7b4e8]/85 hover:border-[#d8b46e]/40'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-sm shrink-0 border border-white/20"
                      style={{
                        background: `linear-gradient(135deg, ${w.paperLight} 55%, ${w.ribbon} 55%)`,
                      }}
                    />
                    <span className="truncate">{w.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Gift Card Message */}
          <div className="flex flex-col gap-2">
            <input
              type="text"
              value={fromName}
              onChange={(e) => setFromName(e.target.value)}
              placeholder="From name on tag (e.g. Always Yours)"
              maxLength={32}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0a0612] border border-[#c7b4e8]/20 text-xs text-[#fff9ee] placeholder:text-[#c7b4e8]/45"
            />
            <textarea
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                setGifted(false);
              }}
              rows={2}
              maxLength={180}
              placeholder="Write a sweet card note for Ashu…"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0a0612] border border-[#c7b4e8]/20 text-xs text-[#fff9ee] placeholder:text-[#c7b4e8]/45 resize-none"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={stems.length === 0 || saving}
              onClick={() => void handleGift()}
              className="flex-1 min-w-[140px] py-2.5 px-4 rounded-xl bg-[#d8b46e] text-[#08050d] text-xs font-semibold hover:bg-[#ecd6a8] disabled:opacity-45 inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
            >
              {gifted ? <Check className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
              {saving ? 'Saving…' : gifted ? 'Gifted to Ashu' : 'Gift to Ashu'}
            </button>
            <button
              type="button"
              disabled={stems.length === 0}
              onClick={handleDownloadCard}
              className="py-2.5 px-3.5 rounded-xl border border-[#d8b46e]/35 bg-[#d8b46e]/10 text-[#ecd6a8] text-xs font-medium hover:bg-[#d8b46e]/20 disabled:opacity-45 inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Save PNG
            </button>
            <button
              type="button"
              disabled={stems.length === 0}
              onClick={() => void handleShareCard()}
              className="py-2.5 px-3.5 rounded-xl border border-[#c7b4e8]/25 bg-[#160c25] text-[#f7f3f9] text-xs font-medium hover:border-[#d8b46e]/45 disabled:opacity-45 inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              Share
            </button>
          </div>
          {shareMsg && <p className="text-[11px] text-[#ecd6a8]/85 text-center">{shareMsg}</p>}
        </div>
      </div>

      {/* Live Saved Bouquet Shelf */}
      {savedList.length > 0 && (
        <div className="pt-5 border-t border-[#c7b4e8]/12">
          <p className="text-xs text-[#d8b46e] mb-3">Saved bouquets · tap to open</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {savedList.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setStems(item.flowers);
                  setWrapId(item.wrap);
                  setNote(item.note);
                  setFromName(item.fromName);
                  setGifted(true);
                  soundEngine.unlock();
                  soundEngine.playSoftTap();
                }}
                className="text-left p-3 rounded-xl border border-[#c7b4e8]/16 bg-[#0d0716] hover:border-[#d8b46e]/45 transition-colors"
              >
                <p className="font-display-serif italic text-sm text-[#fff9ee] truncate">
                  “{item.note}”
                </p>
                <p className="text-[10.5px] text-[#c7b4e8]/65 mt-1 tabular-nums-clean">
                  {item.flowers.length} stems · {getWrapMeta(item.wrap).label} · {item.createdAt}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
