import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';
import { soundEngine } from '../../lib/soundEngine.ts';

interface ScratchSecretCardProps {
  secretText?: string;
}

const DEFAULT_SECRET =
  'InshaAllah 2027 brings our Nikah, a calm home full of laughter, late-night chai without watching the clock, and every dream we prayed for together. — Yours always';

export function ScratchSecretCard({ secretText }: ScratchSecretCardProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [revealed, setRevealed] = useState(false);
  const [resetKey, setResetKey] = useState(0);

  const message = (secretText || '').trim() || DEFAULT_SECRET;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 320;
    const h = 170;
    canvas.width = w;
    canvas.height = h;

    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#c89b4b');
    grad.addColorStop(0.5, '#f2dfa8');
    grad.addColorStop(1, '#b88636');
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle shimmer lines
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.5;
    for (let i = -h; i < w + h; i += 22) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 48, h);
      ctx.stroke();
    }

    ctx.fillStyle = '#2d1e07';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Scratch gently with your finger', w / 2, h / 2 - 4);
    ctx.font = '400 11px system-ui, sans-serif';
    ctx.fillText('A hidden duaa waits underneath', w / 2, h / 2 + 16);
    setRevealed(false);
  }, [resetKey]);

  const scratchAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;

    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();

    // Sample cleared percentage
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let transparent = 0;
    const step = 16 * 4;
    let total = 0;
    for (let i = 3; i < pixels.length; i += step) {
      total += 1;
      if (pixels[i] < 64) transparent += 1;
    }
    if (total > 0 && transparent / total > 0.42 && !revealed) {
      setRevealed(true);
      soundEngine.unlock();
      soundEngine.playSparkle();
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <p className="text-xs text-[#ecd6a8] inline-flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" />
          Golden Foil Secret Card
        </p>
        <button
          type="button"
          onClick={() => setResetKey((k) => k + 1)}
          className="inline-flex items-center gap-1 text-[11px] text-[#c7b4e8]/75 hover:text-[#ecd6a8]"
        >
          <RotateCcw className="w-3 h-3" />
          Reset foil
        </button>
      </div>

      <div className="relative w-full h-[170px] rounded-2xl overflow-hidden border border-[#d8b46e]/40 bg-gradient-to-br from-[#241534] via-[#170c24] to-[#11081c] flex items-center justify-center p-5 text-center select-none touch-none">
        <p className="font-display-serif text-[17px] leading-relaxed text-[#fff5dc]">
          “{message}”
        </p>

        {!revealed && (
          <canvas
            ref={canvasRef}
            onPointerDown={(e) => {
              drawingRef.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              scratchAt(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!drawingRef.current) return;
              scratchAt(e.clientX, e.clientY);
            }}
            onPointerUp={() => {
              drawingRef.current = false;
            }}
            onPointerCancel={() => {
              drawingRef.current = false;
            }}
            className="absolute inset-0 w-full h-full cursor-crosshair"
          />
        )}
      </div>

      <p className="text-[11px] text-center text-[#c7b4e8]/65">
        {revealed
          ? 'Hidden note revealed — edit this message anytime in Admin Studio.'
          : 'Drag across the gold card to uncover your secret note.'}
      </p>
    </div>
  );
}
