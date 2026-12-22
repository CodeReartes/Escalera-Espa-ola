import React, { useMemo } from 'react';
import { X } from 'lucide-react';
import {
  GAME_STICKERS,
  GameSticker,
  getUnlockedStickers,
} from '../config/StickersConfig';
import { AudioManager } from '../utils/AudioManager';
import { SaveManager } from '../utils/SaveManager';
import { useIsCompactLandscape } from '../hooks/useIsCompactLandscape';

interface StickerPickerPopoverProps {
  onSelect: (sticker: GameSticker) => void;
  onClose: () => void;
  positionClass?: string;
}

export const StickerPickerPopover: React.FC<StickerPickerPopoverProps> = ({
  onSelect,
  onClose,
  positionClass = 'bottom-[calc(100%+8px)] right-0',
}) => {
  const isCompactLandscape = useIsCompactLandscape();
  const { unlocked, lockedCount } = useMemo(() => {
    const stats = SaveManager.loadStats();
    const list = getUnlockedStickers(stats);
    return {
      unlocked: list,
      lockedCount: Math.max(0, GAME_STICKERS.length - list.length),
    };
  }, []);

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className={`absolute ${positionClass} z-[260] w-[274px] rounded-[10px] bg-[#16191c]/96 border border-white/[0.12] backdrop-blur-md shadow-[0_18px_44px_rgba(0,0,0,0.75)] p-2.5 animate-fadeIn`}
    >
      <div className="flex items-center justify-between px-1 mb-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#cfd4da]">
          Enviar sticker ({unlocked.length})
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar stickers"
          className="w-5 h-5 rounded flex items-center justify-center text-[#8d949e] hover:text-white cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      <div
        className={`grid grid-cols-5 gap-1.5 overflow-y-auto pr-0.5 ${
          isCompactLandscape ? 'max-h-[136px]' : 'max-h-[214px]'
        }`}
        style={{ scrollbarWidth: 'thin', scrollbarColor: '#3a3f46 transparent' }}
      >
        {unlocked.map((sticker) => (
          <button
            key={sticker.id}
            type="button"
            title={sticker.label}
            aria-label={`Enviar sticker ${sticker.label}`}
            onClick={() => {
              AudioManager.playCardClick();
              onSelect(sticker);
            }}
            className="group p-1 rounded-[7px] bg-[#101316] hover:bg-[#23282f] border border-white/[0.06] hover:border-[#e7a63e]/50 flex flex-col items-center justify-center transition-transform active:scale-90 cursor-pointer"
          >
            <img
              src={sticker.imageUrl}
              alt={sticker.label}
              className="w-10 h-10 object-contain group-hover:scale-110 transition-transform"
              draggable={false}
            />
          </button>
        ))}
      </div>
      {lockedCount > 0 && (
        <div className="mt-2 pt-1.5 border-t border-white/[0.06] text-center text-[10px] text-[#9aa1aa]">
          +{lockedCount} stickers más para canjear en la Tienda
        </div>
      )}
    </div>
  );
};

interface FloatingStickerBannerProps {
  imageUrl?: string;
  emoji?: string;
  senderName: string;
  label: string;
  isOpponent?: boolean;
}

export const FloatingStickerBanner: React.FC<FloatingStickerBannerProps> = ({
  imageUrl,
  emoji,
  senderName,
  label,
  isOpponent = false,
}) => {
  const isCompactLandscape = useIsCompactLandscape();

  return (
    <div
      className={`pointer-events-none absolute z-[180] left-1/2 -translate-x-1/2 ${
        isCompactLandscape
          ? 'top-1/2 -translate-y-1/2'
          : isOpponent
          ? 'top-10'
          : 'bottom-14'
      } flex flex-col items-center gap-1 animate-fadeIn`}
    >
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={label}
          className={`object-contain drop-shadow-[0_14px_26px_rgba(0,0,0,0.65)] scale-100 ${
            isCompactLandscape
              ? 'w-20 h-20'
              : 'w-24 h-24 sm:w-28 sm:h-28 animate-bounce'
          }`}
          style={
            isCompactLandscape
              ? undefined
              : { animationDuration: '1.15s', animationIterationCount: 2 }
          }
          draggable={false}
        />
      ) : (
        <span className="text-[42px] leading-none drop-shadow-lg">{emoji}</span>
      )}
      <div className="px-2.5 py-1 rounded-[8px] bg-[#16191c]/95 border border-white/[0.12] shadow-lg backdrop-blur-sm flex items-center gap-1.5 text-[11.5px] whitespace-nowrap">
        <span
          className={`font-semibold ${
            isOpponent ? 'text-[#7cb2c8]' : 'text-[#e7a63e]'
          }`}
        >
          {senderName}:
        </span>
        <span className="text-[#e8eaed] font-medium">{label}</span>
      </div>
    </div>
  );
};
