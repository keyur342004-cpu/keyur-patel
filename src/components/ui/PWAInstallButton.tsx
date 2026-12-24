import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`flex items-center justify-center gap-1.5 rounded-xl bg-[#20C997] font-semibold text-[#05140F] transition-colors hover:bg-[#1AB386] whitespace-nowrap shrink-0 ${
          compact ? 'min-h-[36px] px-3 py-1.5 text-xs' : 'min-h-[44px] w-full px-4 py-2.5 text-sm'
        }`}
      >
        <Download className="h-3.5 w-3.5" />
        Install App
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={`flex items-center justify-center gap-1.5 rounded-xl border border-[#2A2A32] bg-[#18181C] font-medium text-[#E5E7EB] transition-colors hover:border-[#20C997]/60 hover:text-white whitespace-nowrap shrink-0 ${
          compact ? 'min-h-[36px] px-3 py-1.5 text-xs' : 'min-h-[44px] w-full px-4 py-2.5 text-sm'
        }`}
      >
        <Smartphone className="h-3.5 w-3.5 text-[#20C997]" />
        {isIOS ? 'Install' : 'Install App'}
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-4 backdrop-blur-sm sm:items-center">
          <div className="animate-sheet-in w-full max-w-sm rounded-3xl border border-[#232329] bg-[#121214] p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <h3 className="font-display text-lg font-semibold text-[#F5F5F7]">
                {isIOS ? 'Install on iPhone or iPad' : 'Install as Mobile App'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install guide"
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#9EA3AE] hover:bg-[#1E1E24] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {isIOS ? (
              <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#9EA3AE]">
                <li>1. Tap the <strong className="text-white">Share</strong> button in Safari.</li>
                <li>2. Scroll down and select <strong className="text-white">Add to Home Screen</strong>.</li>
                <li>3. Tap <strong className="text-white">Add</strong> to open <strong className="text-white">75 HARD</strong> full screen offline.</li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#9EA3AE]">
                <li>1. Open your browser menu (<strong className="text-white">⋮</strong> on Chrome/Android or address bar on desktop).</li>
                <li>2. Tap <strong className="text-white">Install app</strong> or <strong className="text-white">Add to Home screen</strong>.</li>
                <li>3. Launch <strong className="text-white">75 HARD</strong> directly from your home screen with offline caching.</li>
              </ol>
            )}
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 min-h-[44px] w-full rounded-xl bg-[#20C997] py-2.5 text-sm font-semibold text-[#05140F] transition-colors hover:bg-[#1AB386]"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 left-4 right-4 z-50 mx-auto flex max-w-sm items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-[#1B160C]/95 px-4 py-2.5 text-xs font-medium text-amber-200 shadow-xl backdrop-blur-md lg:bottom-6 lg:left-auto lg:right-6"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-400" />
      <span>Offline mode — logs saved safely on this device</span>
    </div>
  );
};
