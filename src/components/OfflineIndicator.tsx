import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="studio-panel fixed top-3 left-1/2 -translate-x-1/2 z-[100] flex items-center gap-2 px-3.5 py-1.5 rounded-[6px] text-[#e6e8eb] text-[11.5px] font-sans font-medium pointer-events-none whitespace-nowrap"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#e7a63e] shrink-0" />
      <span>Sin conexión · Datos guardados</span>
    </div>
  );
};
