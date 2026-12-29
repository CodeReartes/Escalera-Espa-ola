import React from 'react';
import { ArrowDown } from 'lucide-react';

interface DrawPromptBannerProps {
  visible: boolean;
  hasDiscard: boolean;
  isCompactLandscape: boolean;
}

export const DrawPromptBanner: React.FC<DrawPromptBannerProps> = ({
  visible,
  hasDiscard,
  isCompactLandscape,
}) => {
  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none select-none absolute z-30 left-1/2 -translate-x-1/2 flex items-center gap-1 rounded-full border border-[#e7a63e]/75 bg-[#221a0e]/95 text-[#fde6a8] shadow-[0_4px_16px_rgba(231,166,62,0.28)] backdrop-blur-md whitespace-nowrap draw-prompt-badge ${
        isCompactLandscape
          ? 'top-1 px-2 py-[2px] text-[9.5px]'
          : '-top-3 px-2.5 py-[3px] text-[10.5px]'
      }`}
    >
      <span className="relative flex h-1.5 w-1.5 shrink-0">
        <span className="rival-turn-ping absolute inline-flex h-full w-full rounded-full bg-[#fbbf24]" />
        <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#fde047]" />
      </span>
      <span className="font-semibold tracking-wide">
        {hasDiscard ? 'Alzá del Mazo o Pozo' : 'Alzá del Mazo'}
      </span>
      <ArrowDown className="w-3 h-3 text-[#f5b942] shrink-0 draw-prompt-arrow" />
    </div>
  );
};
