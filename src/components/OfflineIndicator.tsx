import React, { useEffect, useState } from 'react';

export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

export const OfflineIndicator: React.FC<{ inline?: boolean }> = ({ inline }) => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={inline ? "game-hud-notice bg-[#f59e0b] text-[#1a1109]" : "ink-box-sm pointer-events-none fixed bottom-3 left-3 z-50 rounded-xl bg-[#f59e0b] px-3 py-1.5 font-comic text-xs text-[#1a1109] shadow-lg"}
    >
      {inline ? "Offline" : "OFFLINE MODE — PLAYING FROM CACHED DATA"}
    </div>
  );
};
