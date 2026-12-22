import React, { useState } from 'react';
import { X, Check, Play } from 'lucide-react';
import { GameMode, PlayerCount, AIDifficulty } from '../types';
import { AudioManager } from '../utils/AudioManager';

interface Table34PlayersModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartGame: (playerCount: PlayerCount, mode: GameMode, difficulty: AIDifficulty) => void;
}

interface PlayerOption {
  count: 3 | 4;
  id: string;
  rivals: string;
  dealt: number;
  deckRemaining: number;
}

const PLAYER_OPTIONS: PlayerOption[] = [
  {
    count: 3,
    id: 'select-3-players-card',
    rivals: 'Vos + Facundo y Rosa',
    dealt: 36,
    deckRemaining: 63,
  },
  {
    count: 4,
    id: 'select-4-players-card',
    rivals: 'Vos + Facundo, Rosa y Tape',
    dealt: 48,
    deckRemaining: 51,
  },
];

export const Table34PlayersModal: React.FC<Table34PlayersModalProps> = ({
  isOpen,
  onClose,
  onStartGame,
}) => {
  const [selectedCount, setSelectedCount] = useState<PlayerCount>(3);

  if (!isOpen) return null;

  const handleClose = () => {
    AudioManager.playCardClick();
    onClose();
  };

  const handleStart = () => {
    AudioManager.playDealingRound();
    onStartGame(selectedCount, 'clasico', 'normal');
  };

  const handleCountChange = (count: PlayerCount) => {
    AudioManager.playCardClick();
    setSelectedCount(count);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm select-none sm:p-4 animate-fadeIn"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="table34-modal-title"
    >
      <div
        id="table-34-flyer-modal"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-[440px] max-h-[100dvh] sm:max-h-[90dvh] flex flex-col bg-[#141719] text-[#e8eaed] sm:rounded-[10px] sm:border sm:border-white/[0.09] sm:shadow-[0_24px_60px_rgba(0,0,0,0.75)] overflow-hidden"
      >
        {/* Top studio bar */}
        <header className="shrink-0 h-12 px-4 flex items-center justify-between border-b border-white/[0.06] bg-[#16191c]">
          <div className="flex items-baseline gap-2">
            <h1
              id="table34-modal-title"
              className="font-sans font-semibold text-[15px] tracking-[0.01em] text-[#e8eaed]"
            >
              Mesa 3–4 jugadores
            </h1>
            <span className="text-[12px] text-[#8d949e] tabular-nums">
              100 cartas
            </span>
          </div>

          <button
            id="close-table34-modal-btn"
            type="button"
            onClick={handleClose}
            aria-label="Cerrar ventana"
            title="Cerrar"
            className="w-9 h-9 -mr-1.5 rounded-[6px] flex items-center justify-center text-[#9aa1aa] hover:text-white hover:bg-white/[0.06] active:bg-black/25 transition-colors cursor-pointer"
          >
            <X className="w-[18px] h-[18px]" />
          </button>
        </header>

        {/* Scrollable body */}
        <div
          className="flex-1 min-h-0 overflow-y-auto px-4 py-4 space-y-4"
          style={{ scrollbarWidth: 'thin', scrollbarColor: '#3a3f46 transparent' }}
        >
          {/* 1. Player count selector */}
          <section className="space-y-2">
            <h2 className="font-sans text-[12px] font-semibold text-[#b8bec6] tracking-[0.02em]">
              Cantidad de jugadores
            </h2>

            <div className="grid grid-cols-2 gap-2.5">
              {PLAYER_OPTIONS.map((opt) => {
                const isSelected = selectedCount === opt.count;
                return (
                  <button
                    key={opt.count}
                    id={opt.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleCountChange(opt.count)}
                    className={`relative p-3.5 rounded-[8px] border text-left transition-colors cursor-pointer flex flex-col gap-2 ${
                      isSelected
                        ? 'bg-[#24282e] border-[#e7a63e]/65 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                        : 'bg-[#1c1f23] border-white/[0.06] hover:bg-[#22262b] hover:border-white/[0.12]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-baseline gap-1.5 leading-none">
                        <span
                          className={`text-[26px] font-semibold tabular-nums ${
                            isSelected ? 'text-[#e7a63e]' : 'text-[#e8eaed]'
                          }`}
                        >
                          {opt.count}
                        </span>
                        <span className="text-[12px] font-medium text-[#b8bec6]">
                          jugadores
                        </span>
                      </div>

                      {isSelected && (
                        <Check className="w-4 h-4 text-[#e7a63e] shrink-0 mt-0.5" />
                      )}
                    </div>

                    <p className="text-[12px] text-[#cfd4da] leading-snug">
                      {opt.rivals}
                    </p>

                    <div className="pt-2 border-t border-white/[0.06] text-[11px] text-[#8d949e] tabular-nums space-y-0.5">
                      <div>{opt.dealt} cartas repartidas</div>
                      <div>{opt.deckRemaining} en el mazo</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Concise double-deck rules */}
          <section className="space-y-2">
            <h2 className="font-sans text-[12px] font-semibold text-[#b8bec6] tracking-[0.02em]">
              Doble baraja
            </h2>

            <div className="studio-panel rounded-[8px] divide-y divide-white/[0.06] text-[12.5px] leading-relaxed">
              <div className="px-3.5 py-3">
                <span className="font-medium text-[#e8eaed]">2 ejemplares por carta y 4 comodines: </span>
                <span className="text-[#a2a9b2]">
                  dos mazos de 50 naipes; cada comodín vale 20 puntos si queda en mano.
                </span>
              </div>

              <div className="px-3.5 py-3">
                <span className="font-medium text-[#e8eaed]">Cartas gemelas válidas: </span>
                <span className="text-[#a2a9b2]">
                  podés armar tríos o cuartetos usando cartas idénticas de ambos mazos.
                </span>
              </div>

              <div className="px-3.5 py-3">
                <span className="font-medium text-[#e8eaed]">Rotación horaria: </span>
                <span className="text-[#a2a9b2]">
                  en cada turno robás del mazo o levantás el descarte anterior.
                </span>
              </div>
            </div>
          </section>
        </div>

        {/* Pinned studio footer */}
        <footer className="shrink-0 px-4 py-3 border-t border-white/[0.06] bg-[#16191c]">
          <button
            id="start-table34-game-btn"
            type="button"
            onClick={handleStart}
            className="studio-btn-primary w-full min-h-[48px] px-5 rounded-[8px] flex items-center justify-center gap-2 font-sans font-semibold text-[14.5px] cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current shrink-0" />
            <span>Jugar · {selectedCount} jugadores</span>
          </button>
        </footer>
      </div>
    </div>
  );
};
