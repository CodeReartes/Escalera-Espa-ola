import React from 'react';
import { WifiOff } from 'lucide-react';

interface RivalTurnBannerProps {
  visible: boolean;
  rivalName: string;
  isCompactLandscape: boolean;
  isDisconnected?: boolean;
}

export const RivalTurnBanner: React.FC<RivalTurnBannerProps> = ({
  visible,
  rivalName,
  isCompactLandscape,
  isDisconnected = false,
}) => {
  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none select-none absolute z-30 flex items-center gap-1.5 rounded-full border backdrop-blur-md transition-opacity duration-200 top-1 right-1.5 ${
        isCompactLandscape
          ? 'px-2.5 py-[3px] text-[10px]'
          : 'px-2.5 py-1 text-[11px]'
      } ${
        isDisconnected
          ? 'bg-[#2a1719]/92 border-[#f87171]/60 text-[#fecaca] shadow-[0_4px_14px_rgba(248,113,113,0.22)]'
          : 'rival-turn-badge bg-[#0e2229]/92 border-[#5ed3ec]/70 text-[#d8f6fc] shadow-[0_4px_16px_rgba(34,211,238,0.28)]'
      }`}
    >
      {isDisconnected ? (
        <WifiOff className="w-3 h-3 text-[#fca5a5] shrink-0" />
      ) : (
        <span className="relative flex h-2 w-2 shrink-0">
          <span className="rival-turn-ping absolute inline-flex h-full w-full rounded-full bg-[#38d9f5]" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-[#7de8fb]" />
        </span>
      )}
      <span className="font-semibold tracking-wide truncate max-w-[140px] sm:max-w-[180px]">
        {isDisconnected ? `${rivalName} · bot` : `Turno de ${rivalName}`}
      </span>
      {!isDisconnected && (
        <span className="rival-turn-dots flex items-center gap-[2px] shrink-0" aria-hidden="true">
          <span className="w-1 h-1 rounded-full bg-[#7de8fb]" />
          <span className="w-1 h-1 rounded-full bg-[#7de8fb]" />
          <span className="w-1 h-1 rounded-full bg-[#7de8fb]" />
        </span>
      )}
    </div>
  );
};
