import React from 'react';
import { X } from 'lucide-react';
import type { Card } from '../types';
import { SpanishCard } from './SpanishCard';
import { formatCardName } from '../utils/gameHelpers';

interface DiscardPileModalProps {
  isOpen: boolean;
  discardPile: Card[];
  onClose: () => void;
  getCardLabel?: (card: Card) => string;
  keyPrefix?: string;
}

export const DiscardPileModal: React.FC<DiscardPileModalProps> = ({
  isOpen,
  discardPile,
  onClose,
  getCardLabel,
  keyPrefix = 'pozo',
}) => {
  if (!isOpen) return null;

  const resolveLabel = (card: Card) =>
    getCardLabel ? getCardLabel(card) : formatCardName(card);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[75] bg-[#0b0d0e]/80 backdrop-blur-sm flex items-center justify-center p-3"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="studio-panel w-full max-w-md max-h-[85dvh] flex flex-col rounded-xl border border-white/[0.08] shadow-[0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden"
      >
        <div className="flex items-center justify-between gap-2 px-4 py-3 bg-[#16191c] border-b border-white/[0.06] shrink-0">
          <div className="min-w-0">
            <h3 className="text-[14px] font-semibold text-[#e8eaed] truncate">
              Pozo <span className="text-[#8d949e] font-normal tabular-nums">({discardPile.length})</span>
            </h3>
            <p className="text-[11px] text-[#7f8791]">
              Ordenado desde la última carta descartada
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar pozo"
            className="w-7 h-7 rounded-md bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.06] text-[#9aa2ac] hover:text-[#e8eaed] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-3.5 bg-[#141719]">
          {discardPile.length === 0 ? (
            <div className="text-center text-[12px] text-[#7f8791] py-8">
              El pozo está vacío.
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-2.5 justify-items-center">
              {[...discardPile].reverse().map((card, revIdx) => (
                <div key={`${card.id}_${keyPrefix}_${revIdx}`} className="flex flex-col items-center gap-1">
                  <div className="relative">
                    <SpanishCard
                      card={card}
                      disableLift
                      size="custom"
                      className={`w-15 sm:w-17 aspect-[360/537] rounded-lg shadow-md pointer-events-none ${
                        revIdx === 0 ? 'ring-2 ring-[#7cb2c8]' : ''
                      }`}
                    />
                    {revIdx === 0 && (
                      <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 px-1.5 py-[1px] rounded bg-[#7cb2c8] text-[#111518] text-[8px] font-semibold uppercase tracking-wide whitespace-nowrap">
                        Tope
                      </span>
                    )}
                  </div>
                  <span className="text-[9.5px] text-[#9aa2ac] text-center leading-tight">
                    {resolveLabel(card)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="px-4 py-3 bg-[#16191c] border-t border-white/[0.06] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="studio-btn-primary w-full py-2.5 rounded-lg text-[13px] font-semibold cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
