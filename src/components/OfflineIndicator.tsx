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

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="ink-box-sm pointer-events-none fixed bottom-3 left-3 z-50 flex items-center gap-2 rounded-xl bg-[#f59e0b] px-3 py-1.5 font-comic text-xs text-[#1a1109] shadow-lg"
    >
      <span className="h-2.5 w-2.5 animate-pulse rounded-full border border-[#1a1109] bg-white" />
      OFFLINE MODE — PLAYING FROM CACHED DATA
    </div>
  );
};
