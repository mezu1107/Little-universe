import { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`inline-flex items-center gap-1.5 rounded-full border border-[#d8b46e]/40 bg-[#d8b46e]/15 text-[#ecd6a8] hover:bg-[#d8b46e]/25 transition-colors font-medium ${
          compact ? 'px-2.5 py-1 text-[10.5px]' : 'px-3.5 py-1.5 text-xs'
        }`}
      >
        <Download className="w-3 h-3" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center gap-1.5 rounded-full border border-[#d8b46e]/40 bg-[#d8b46e]/15 text-[#ecd6a8] hover:bg-[#d8b46e]/25 transition-colors font-medium ${
            compact ? 'px-2.5 py-1 text-[10.5px]' : 'px-3.5 py-1.5 text-xs'
          }`}
        >
          <Download className="w-3 h-3" />
          Install App
        </button>

        {showIOSGuide && (
          <div
            onClick={() => setShowIOSGuide(false)}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-5"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xs rounded-2xl bg-[#130b1f] border border-[#d8b46e]/35 p-5 text-center shadow-2xl"
            >
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-display-serif text-xl text-[#ecd6a8]">Add to Home Screen</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 text-[#c7b4e8]/70 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-[#f7f3f9]/85 leading-relaxed mb-4">
                Tap the <strong>Share</strong> button in Safari, then choose{' '}
                <strong>Add to Home Screen</strong> to install Our Little Universe.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2 rounded-lg bg-[#d8b46e] text-[#08050d] text-xs font-semibold"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
