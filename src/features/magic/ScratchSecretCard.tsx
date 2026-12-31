import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, RotateCcw, Sparkles } from 'lucide-react';
import { soundEngine } from '../../lib/soundEngine.ts';

interface ScratchSecretCardProps {
  secretText?: string;
}

interface ScratchCardItem {
  id: string;
  label: string;
  foilSubtitle: string;
  headline: string;
  message: string;
  isPrank?: boolean;
  emoji: string;
  accentBg: string;
}

const DEFAULT_FINALE_SECRET =
  'InshaAllah 2027 brings our Nikah, a calm home full of laughter, late-night chai without watching the clock, and every dream we prayed for together. — Yours always';

export function ScratchSecretCard({ secretText }: ScratchSecretCardProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const revealedLockRef = useRef(false);

  const cards = useMemo<ScratchCardItem[]>(
    () => [
      {
        id: 'card-1',
        label: 'Card 1 of 4',
        foilSubtitle: 'Your first secret awaits…',
        headline: 'Better luck next time! 😅',
        message: 'Arey itni jaldi? Ye wala to prank tha Ashu! Agla card scratch karo, asli romantic baat aage hai.',
        isPrank: true,
        emoji: '🤭',
        accentBg: 'from-[#281629] via-[#1c0f24] to-[#12081c]',
      },
      {
        id: 'card-2',
        label: 'Card 2 of 4',
        foilSubtitle: 'Something true from my heart',
        headline: 'My Favourite Feeling',
        message:
          'Tumhari aik muskurahat mera poora din roshan kar deti hai. Chahe distance jitna bhi ho — Islamabad se Bahawalnagar tak — mera sukoon hamesha tumse baat kar ke hi milta hai.',
        emoji: '💗',
        accentBg: 'from-[#2d1327] via-[#1c0c1f] to-[#110818]',
      },
      {
        id: 'card-3',
        label: 'Card 3 of 4',
        foilSubtitle: 'A memory I replay often',
        headline: 'Days I Never Want to Forget',
        message:
          'Murree ki thandi shaam, late-night bahar ghoomna, aur 12 August 2026 ko tumhara pehli baar Islamabad aana — ye sab mere dil ke sab se pyare hisse hain.',
        emoji: '✨',
        accentBg: 'from-[#1f1738] via-[#150d29] to-[#0f081b]',
      },
      {
        id: 'card-4',
        label: 'Card 4 of 4',
        foilSubtitle: 'Final golden secret',
        headline: 'My Biggest Duaa for Us',
        message: (secretText || '').trim() || DEFAULT_FINALE_SECRET,
        emoji: '💍',
        accentBg: 'from-[#2d1d14] via-[#1c1022] to-[#12091c]',
      },
    ],
    [secretText]
  );

  const [cardIdx, setCardIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [foilResetKey, setFoilResetKey] = useState(0);
  const [burstKey, setBurstKey] = useState(0);

  const currentCard = cards[cardIdx];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 420;
    const h = 230;
    canvas.width = w;
    canvas.height = h;

    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#c1923f');
    grad.addColorStop(0.35, '#f2dfa8');
    grad.addColorStop(0.7, '#d5a856');
    grad.addColorStop(1, '#a9772a');
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Metallic diagonal sheen lines
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    for (let i = -h; i < w + h; i += 24) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 64, h);
      ctx.stroke();
    }

    // Fine foil border
    ctx.strokeStyle = 'rgba(65,42,10,0.26)';
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 12, w - 24, h - 24);

    ctx.fillStyle = '#2d1e07';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(currentCard.label.toUpperCase(), w / 2, h / 2 - 22);
    ctx.font = '600 19px Georgia, serif';
    ctx.fillText('Scratch gently with your finger', w / 2, h / 2 + 6);
    ctx.font = '400 12px system-ui, sans-serif';
    ctx.fillText(currentCard.foilSubtitle, w / 2, h / 2 + 30);

    revealedLockRef.current = false;
    setRevealed(false);
  }, [cardIdx, foilResetKey, currentCard.label, currentCard.foilSubtitle]);

  const completeReveal = () => {
    if (revealedLockRef.current) return;
    revealedLockRef.current = true;
    setRevealed(true);
    soundEngine.unlock();
    if (currentCard.isPrank) {
      soundEngine.playSoftTap();
    } else {
      soundEngine.playSparkle();
      setBurstKey((k) => k + 1);
    }
  };

  const scratchAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || revealedLockRef.current) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;

    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 28, 0, Math.PI * 2);
    ctx.fill();

    // Sample cleared percentage
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let transparent = 0;
    const step = 20 * 4;
    let total = 0;
    for (let i = 3; i < pixels.length; i += step) {
      total += 1;
      if (pixels[i] < 64) transparent += 1;
    }
    if (total > 0 && transparent / total > 0.38) {
      completeReveal();
    }
  };

  const handleNextCard = () => {
    soundEngine.unlock();
    soundEngine.playSoftTap();
    if (cardIdx < cards.length - 1) {
      setCardIdx((i) => i + 1);
    } else {
      setCardIdx(0);
      setFoilResetKey((k) => k + 1);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Header & progress dots */}
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-[#ecd6a8] inline-flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{currentCard.label}</span>
        </p>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5" aria-label={`Card ${cardIdx + 1} of ${cards.length}`}>
            {cards.map((c, i) => (
              <span
                key={c.id}
                className={`h-1.5 rounded-full transition-all ${
                  i === cardIdx
                    ? 'w-5 bg-[#d8b46e]'
                    : i < cardIdx
                      ? 'w-1.5 bg-[#e598aa]/80'
                      : 'w-1.5 bg-[#c7b4e8]/25'
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => setFoilResetKey((k) => k + 1)}
            className="inline-flex items-center gap-1 text-[11px] text-[#c7b4e8]/75 hover:text-[#ecd6a8]"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        </div>
      </div>

      {/* Interactive Scratch Stage */}
      <div
        className={`relative w-full min-h-[230px] rounded-2xl overflow-hidden border border-[#d8b46e]/40 bg-gradient-to-br ${currentCard.accentBg} flex items-center justify-center p-6 text-center select-none touch-none shadow-xl`}
      >
        {/* Hearts burst on romantic cards */}
        <AnimatePresence>
          {revealed && !currentCard.isPrank && burstKey > 0 && (
            <div key={`${cardIdx}-${burstKey}`} className="pointer-events-none absolute inset-0 overflow-hidden z-10">
              {Array.from({ length: 10 }).map((_, i) => (
                <motion.span
                  key={i}
                  initial={{ y: 20, opacity: 1, scale: 0.5 }}
                  animate={{
                    y: -90 - (i % 3) * 20,
                    x: (i % 2 === 0 ? 1 : -1) * (25 + i * 10),
                    opacity: 0,
                    scale: 1.15,
                  }}
                  transition={{ duration: 1.1, ease: 'easeOut' }}
                  className="absolute left-1/2 bottom-1/3 text-base"
                >
                  {i % 2 === 0 ? '💖' : '✨'}
                </motion.span>
              ))}
            </div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          <motion.div
            key={currentCard.id}
            initial={{ opacity: 0.6, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.24 }}
            className="flex flex-col items-center gap-2 max-w-md z-0"
          >
            <span className="text-3xl leading-none">{currentCard.emoji}</span>
            <h4 className="font-display-serif text-2xl text-[#ecd6a8]">{currentCard.headline}</h4>
            <p className="font-display-serif text-[16px] leading-relaxed text-[#fff5dc]">
              {currentCard.isPrank ? currentCard.message : `“${currentCard.message}”`}
            </p>
          </motion.div>
        </AnimatePresence>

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
            className="absolute inset-0 w-full h-full cursor-crosshair z-20"
          />
        )}
      </div>

      {/* Bottom Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 min-h-[40px]">
        <p className="text-[11px] text-[#c7b4e8]/70">
          {revealed
            ? cardIdx < cards.length - 1
              ? 'Ready for the next secret card?'
              : 'All 4 cards revealed — replay anytime!'
            : 'Drag across the gold foil to uncover this card.'}
        </p>

        {revealed ? (
          <button
            type="button"
            onClick={handleNextCard}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#d8b46e] text-[#08050d] text-xs font-semibold hover:bg-[#ecd6a8] transition-colors whitespace-nowrap"
          >
            <span>{cardIdx < cards.length - 1 ? 'Next Card' : 'Replay All 4'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={completeReveal}
            className="text-[11px] text-[#ecd6a8]/80 hover:text-[#ecd6a8] underline underline-offset-4"
          >
            Tap to reveal
          </button>
        )}
      </div>
    </div>
  );
}
