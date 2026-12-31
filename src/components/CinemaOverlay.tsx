interface CinemaOverlayProps {
  enabled: boolean;
}

/**
 * Toggleable 35mm cinema letterbox bars & subtle warm film grain overlay.
 */
export function CinemaOverlay({ enabled }: CinemaOverlayProps) {
  if (!enabled) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-35 overflow-hidden">
      {/* Classic 35mm top & bottom letterbox bars */}
      <div className="absolute top-0 inset-x-0 h-[5.5%] bg-black/95 border-b border-white/5" />
      <div className="absolute bottom-0 inset-x-0 h-[5.5%] bg-black/95 border-t border-white/5" />
      {/* Subtle warm projector grain texture using inline CSS repeating pattern */}
      <div
        className="absolute inset-0 opacity-[0.06] mix-blend-screen"
        style={{
          backgroundImage:
            'radial-gradient(rgba(255,245,220,0.9) 0.6px, transparent 0.7px), radial-gradient(rgba(236,214,168,0.6) 0.5px, transparent 0.7px)',
          backgroundSize: '5px 5px, 7px 7px',
          backgroundPosition: '0 0, 2px 3px',
        }}
      />
      {/* Warm edge vignette */}
      <div className="absolute inset-0 shadow-[inset_0_0_90px_rgba(0,0,0,0.65)]" />
    </div>
  );
}
