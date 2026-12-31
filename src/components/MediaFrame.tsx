import { useEffect, useState } from 'react';
import { Film, Image as ImageIcon } from 'lucide-react';
import { resolveMediaUrl } from '../lib/localMediaStore.ts';
import type { MediaAssetDoc } from '../types/universe.ts';

interface MediaFrameProps {
  asset?: MediaAssetDoc | null;
  aspectClass?: string;
  placeholderTitle?: string;
  placeholderSubtitle?: string;
  className?: string;
  autoPlayVideo?: boolean;
  onClick?: () => void;
}

export function MediaFrame({
  asset,
  aspectClass = 'aspect-[4/5]',
  placeholderTitle = 'Reserved for a memory',
  placeholderSubtitle = 'Add in Admin Studio',
  className = '',
  autoPlayVideo = true,
  onClick,
}: MediaFrameProps) {
  const [resolvedUrl, setResolvedUrl] = useState<string>('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setFailed(false);
    if (!asset?.url) {
      setResolvedUrl('');
      return;
    }
    void resolveMediaUrl(asset.url).then((u) => {
      if (active) setResolvedUrl(u);
    });
    return () => {
      active = false;
    };
  }, [asset?.url]);

  const showPlaceholder = !asset || !resolvedUrl || failed;

  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={`relative overflow-hidden ${aspectClass} ${className} ${
        onClick ? 'cursor-pointer focus-visible:outline-2 focus-visible:outline-[#d8b46e]' : ''
      }`}
    >
      {showPlaceholder ? (
        <div className="relative w-full h-full bg-gradient-to-br from-[#1d122d] via-[#130b1f] to-[#0b0612] border border-[#c7b4e8]/18 flex flex-col items-center justify-center p-4 text-center slot-shimmer">
          <div className="w-9 h-9 rounded-full border border-[#d8b46e]/30 flex items-center justify-center mb-2.5 text-[#d8b46e]/70">
            {asset?.mediaType === 'video' ? (
              <Film className="w-4 h-4" />
            ) : (
              <ImageIcon className="w-4 h-4" />
            )}
          </div>
          <p className="font-display-serif text-sm text-[#ecd6a8]/90 leading-snug">
            {placeholderTitle}
          </p>
          <p className="text-[11px] text-[#c7b4e8]/55 mt-1">{placeholderSubtitle}</p>
        </div>
      ) : asset.mediaType === 'video' ? (
        <video
          src={resolvedUrl}
          playsInline
          muted
          loop
          autoPlay={autoPlayVideo}
          controls={!autoPlayVideo}
          onError={() => setFailed(true)}
          className={`w-full h-full ${asset.displayMode === 'contain' ? 'object-contain bg-black' : 'object-cover'}`}
          style={{ objectPosition: `${asset.focalX ?? 50}% ${asset.focalY ?? 50}%` }}
        />
      ) : (
        <img
          src={resolvedUrl}
          alt={asset.altText || asset.caption || 'Memory'}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className={`w-full h-full ${asset.displayMode === 'contain' ? 'object-contain bg-[#0b0612]' : 'object-cover'}`}
          style={{ objectPosition: `${asset.focalX ?? 50}% ${asset.focalY ?? 50}%` }}
        />
      )}
    </div>
  );
}
