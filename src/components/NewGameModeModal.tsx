import React, { useState } from 'react';
import { X, Zap, Clock, ShieldCheck, ChevronRight } from 'lucide-react';
import { GameMode, PlayerCount } from '../types';
import { AudioManager } from '../utils/AudioManager';

interface NewGameModeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectMode: (mode: GameMode, playerCount: PlayerCount) => void;
}

const PLAYER_COUNTS: { count: PlayerCount; label: string; deckLabel: string }[] = [
  { count: 2, label: '2 jugadores', deckLabel: '1 vs 1 · 50 cartas' },
  { count: 3, label: '3 jugadores', deckLabel: '100 cartas' },
  { count: 4, label: '4 jugadores', deckLabel: '100 cartas' },
];

const GAME_MODES: {
  id: GameMode;
  title: string;
  description: string;
  accentClass: string;
  Icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'clasico',
    title: 'Clásico · 9 rondas (60 s)',
    description: '1 minuto por turno. J, E, JJ, EE, JE, JJE, EEJ, JJJ y EEE. Si vence, descarta automático.',
    accentClass: 'text-[#e7a63e]',
    Icon: ShieldCheck,
  },
  {
    id: 'muerte_subita',
    title: 'Muerte súbita · 100 pts',
    description: 'El primero en superar 100 puntos queda eliminado.',
    accentClass: 'text-[#d97373]',
    Icon: Zap,
  },
  {
    id: 'desafio_tiempo',
    title: 'Con tiempo · 30 s',
    description: '30 segundos por turno. Si vence, se roba o descarta automáticamente.',
    accentClass: 'text-[#7cb2c8]',
    Icon: Clock,
  },
];

export const NewGameModeModal: React.FC<NewGameModeModalProps> = ({
  isOpen,
  onClose,
  onSelectMode,
}) => {
  const [playerCount, setPlayerCount] = useState<PlayerCount>(2);

  if (!isOpen) return null;

  const handleClose = () => {
    AudioManager.playCardClick();
    onClose();
  };

  const handleSelect = (mode: GameMode) => {
    AudioManager.playCardClick();
    onSelectMode(mode, playerCount);
  };

  const handlePlayerCountChange = (count: PlayerCount) => {
    AudioManager.playCardClick();
    setPlayerCount(count);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm select-none p-4 animate-fadeIn"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-game-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[420px] max-h-[92dvh] flex flex-col bg-[#141719] text-[#e8eaed] rounded-[10px] border border-white/[0.09] shadow-[0_24px_60px_rgba(0,0,0,0.75)] overflow-hidden"
      >
        {/* Top studio bar */}
        <header className="shrink-0 h-12 px-4 flex items-center justify-between border-b border-white/[0.06] bg-[#16191c]">
          <h1
            id="new-game-modal-title"
            className="font-sans font-semibold text-[15px] tracking-[0.01em] text-[#e8eaed]"
          >
            Nueva partida
          </h1>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Cerrar nueva partida"
            title="Cerrar"
            className="w-9 h-9 -mr-1.5 rounded-[6px] flex items-center justify-center text-[#9aa1aa] hover:text-white hover:bg-white/[0.06] active:bg-black/25 transition-colors cursor-pointer"
          >
            <X className="w-[18px] h-[18px]" />
          </button>
        </header>

        {/* Body */}
        <div
          className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4"
          style={{ scrollbarWidth: 'thin', scrollbarColor: '#3a3f46 transparent' }}
        >
          {/* 1. Player count selector */}
          <section className="space-y-2">
            <h2 className="font-sans text-[12px] font-semibold text-[#b8bec6] tracking-[0.02em]">
              Jugadores
            </h2>

            <div className="grid grid-cols-3 gap-1 p-1 rounded-[8px] bg-[#0f1113] border border-white/[0.06]">
              {PLAYER_COUNTS.map((opt) => {
                const isSelected = playerCount === opt.count;
                return (
                  <button
                    key={opt.count}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handlePlayerCountChange(opt.count)}
                    className={`py-2.5 px-1.5 rounded-[6px] text-center transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#2a2e34] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                        : 'hover:bg-white/[0.04]'
                    }`}
                  >
                    <div
                      className={`text-[12.5px] font-semibold leading-tight ${
                        isSelected ? 'text-[#e7a63e]' : 'text-[#cfd4da]'
                      }`}
                    >
                      {opt.label}
                    </div>
                    <div className="text-[10.5px] text-[#8d949e] mt-0.5 tabular-nums">
                      {opt.deckLabel}
                    </div>
                  </button>
                );
              })}
            </div>

            {playerCount >= 3 && (
              <p className="text-[11.5px] text-[#9aa1aa] px-0.5">
                Doble baraja: 8 palos completos y 4 comodines (20 pts c/u).
              </p>
            )}
          </section>

          {/* 2. Mode selector */}
          <section className="space-y-2">
            <h2 className="font-sans text-[12px] font-semibold text-[#b8bec6] tracking-[0.02em]">
              Modalidad
            </h2>

            <div className="space-y-2">
              {GAME_MODES.map(({ id, title, description, accentClass, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelect(id)}
                  className="studio-panel w-full rounded-[8px] px-3.5 py-3 flex items-center gap-3 text-left hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer"
                >
                  <Icon className={`w-5 h-5 shrink-0 ${accentClass}`} />

                  <div className="flex-1 min-w-0">
                    <div className="text-[13.5px] font-semibold text-[#e8eaed] leading-snug">
                      {title}
                    </div>
                    <p className="text-[12px] text-[#9aa1aa] leading-snug mt-0.5">
                      {description}
                    </p>
                  </div>

                  <ChevronRight className="w-4 h-4 text-[#68707a] shrink-0" />
                </button>
              ))}
            </div>
          </section>
        </div>

        {/* Minimal footer */}
        <footer className="shrink-0 px-4 py-2.5 border-t border-white/[0.06] bg-[#16191c] text-center text-[12px] text-[#8d949e] tabular-nums">
          {playerCount} jugadores · {playerCount === 2 ? '50' : '100'} cartas
        </footer>
      </div>
    </div>
  );
};
