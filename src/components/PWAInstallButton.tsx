import React, { useState } from 'react';
import { Download, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface Props {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<Props> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`ink-btn flex items-center justify-center gap-1.5 rounded-lg bg-[#22c55e] font-comic text-[#1a1109] ${
          compact ? 'min-h-[34px] px-2.5 py-1 text-xs' : 'min-h-[42px] w-full px-3 py-2 text-sm'
        }`}
      >
        <Download className="h-4 w-4 shrink-0" />
        INSTALL APP
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`ink-btn flex items-center justify-center gap-1.5 rounded-lg bg-[#7dd3fc] font-comic text-[#1a1109] ${
            compact ? 'min-h-[34px] px-2.5 py-1 text-xs' : 'min-h-[42px] w-full px-3 py-2 text-sm'
          }`}
        >
          <Smartphone className="h-4 w-4 shrink-0" />
          INSTALL ON IOS
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#140d07]/75 p-4 backdrop-blur-sm">
            <div className="paper-bg ink-box w-full max-w-sm rounded-2xl p-5 text-[#1a1109]">
              <h3 className="font-comic text-xl text-[#ff7e1a] comic-stroke-sm">
                INSTALL ON IPHONE / IPAD
              </h3>
              <p className="mt-2 font-body text-sm font-semibold text-[#452710]">
                1. Tap the <strong>Share</strong> button in your Safari toolbar.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="ink-btn mt-4 min-h-[44px] w-full rounded-xl bg-[#facc15] py-2 font-comic text-base text-[#1a1109]"
              >
                GOT IT!
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
