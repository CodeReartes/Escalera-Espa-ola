import React from 'react';
import { BookOpen, LogOut, Pause, Play, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { AudioManager } from '../utils/AudioManager';
import { GameSettings } from '../types';
import { useIsCompactLandscape } from '../hooks/useIsCompactLandscape';

interface PauseModalProps {
  isOpen: boolean;
  roundNumber: number;
  playerScore: number;
  aiScore: number;
  settings: GameSettings;
  onResume: () => void;
  onRestartRound: () => void;
  onOpenRules: () => void;
  onToggleSound: () => void;
  onExitToMenu: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  isOpen,
  roundNumber,
  playerScore,
  aiScore,
  settings,
  onResume,
  onRestartRound,
  onOpenRules,
  onToggleSound,
  onExitToMenu,
}) => {
  const isCompactLandscape = useIsCompactLandscape();

  if (!isOpen) return null;

  const isAudioActive = settings.soundEnabled || settings.musicEnabled;

  const handleAction = (cb: () => void) => {
    AudioManager.playCardClick();
    cb();
  };

  const handleToggleMute = () => {
    const willUnmute = !isAudioActive;
    onToggleSound();
    if (willUnmute) {
      setTimeout(() => AudioManager.playCardClick(), 20);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#0b0d0e]/80 backdrop-blur-sm select-none ${
        isCompactLandscape ? 'p-2 overflow-hidden' : 'p-3 sm:p-4 overflow-y-auto'
      }`}
      onClick={() => handleAction(onResume)}
    >
      <div
        id="pause-flyer-modal-container"
        onClick={(e) => e.stopPropagation()}
        className={`studio-panel relative w-full my-auto rounded-xl border border-white/[0.08] shadow-[0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden flex flex-col text-[#e8eaed] ${
          isCompactLandscape ? 'max-w-[540px]' : 'max-w-[356px]'
        }`}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between bg-[#16191c] border-b border-white/[0.06] ${
            isCompactLandscape ? 'px-3.5 py-2' : 'px-4 py-3'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Pause className="w-4 h-4 text-[#e7a63e] shrink-0" />
            <h2
              className={`font-semibold tracking-tight text-[#e8eaed] truncate ${
                isCompactLandscape ? 'text-[14px]' : 'text-[15px]'
              }`}
            >
              En pausa
            </h2>
          </div>
          <button
            type="button"
            onClick={() => handleAction(onResume)}
            aria-label="Cerrar pausa"
            className="w-7 h-7 rounded-md bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.06] text-[#9aa2ac] hover:text-[#e8eaed] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Score Summary */}
        <div className={isCompactLandscape ? 'px-3.5 pt-2.5' : 'px-4 pt-3.5'}>
          <div
            className={`flex items-center justify-between gap-3 rounded-lg bg-[#0f1113] border border-white/[0.06] text-[12px] tabular-nums ${
              isCompactLandscape ? 'px-3 py-1.5' : 'px-3 py-2'
            }`}
          >
            <span className="text-[#8d949e] font-medium">
              Ronda <span className="text-[#e8eaed] font-semibold">{roundNumber}/9</span>
            </span>
            <div className="flex items-center gap-3">
              <span className="text-[#8d949e]">
                Tú <span className="text-[#e7a63e] font-semibold">{playerScore}</span>
              </span>
              <span className="text-white/[0.12]">|</span>
              <span className="text-[#8d949e]">
                IA <span className="text-[#7cb2c8] font-semibold">{aiScore}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Actions */}
        {isCompactLandscape ? (
          <div className="p-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              id="btn-pause-resume"
              onClick={() => handleAction(onResume)}
              className="col-span-2 studio-btn-primary w-full py-2 px-4 rounded-lg text-[13px] font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current shrink-0" />
              <span>Continuar</span>
            </button>

            <button
              type="button"
              id="btn-pause-sound"
              onClick={handleToggleMute}
              className="studio-btn-secondary w-full py-2 px-3 rounded-lg text-[12.5px] font-medium flex items-center justify-between gap-2 cursor-pointer"
            >
              <span className="flex items-center gap-1.5 text-[#cfd4da] truncate">
                {isAudioActive ? (
                  <Volume2 className="w-4 h-4 text-[#e7a63e] shrink-0" />
                ) : (
                  <VolumeX className="w-4 h-4 text-[#7f8791] shrink-0" />
                )}
                <span>Sonido</span>
              </span>
              <span
                className={`text-[11.5px] font-medium shrink-0 ${
                  isAudioActive ? 'text-[#e7a63e]' : 'text-[#7f8791]'
                }`}
              >
                {isAudioActive ? 'Activado' : 'Silenciado'}
              </span>
            </button>

            <button
              type="button"
              id="btn-pause-rules"
              onClick={() => handleAction(onOpenRules)}
              className="studio-btn-secondary w-full py-2 px-3 rounded-lg text-[12.5px] font-medium text-[#cfd4da] flex items-center justify-center gap-2 cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-[#9aa2ac] shrink-0" />
              <span>Reglas</span>
            </button>

            <button
              type="button"
              id="btn-pause-restart-round"
              onClick={() => handleAction(onRestartRound)}
              className="w-full py-2 px-3 rounded-lg bg-[#281e1f] hover:bg-[#332426] border border-[#d97373]/25 text-[#e49a9a] text-[12.5px] font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Reiniciar ronda</span>
            </button>

            <button
              type="button"
              id="btn-pause-exit"
              onClick={() => handleAction(onExitToMenu)}
              className="w-full py-2 px-3 rounded-lg bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.06] text-[#9aa2ac] hover:text-[#e8eaed] text-[12.5px] font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span>Salir al menú</span>
            </button>
          </div>
        ) : (
          <div className="p-4 flex flex-col gap-2">
            <button
              type="button"
              id="btn-pause-resume"
              onClick={() => handleAction(onResume)}
              className="studio-btn-primary w-full py-2.5 px-4 rounded-lg text-[13px] font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current shrink-0" />
              <span>Continuar</span>
            </button>

            <button
              type="button"
              id="btn-pause-sound"
              onClick={handleToggleMute}
              className="studio-btn-secondary w-full py-2.5 px-4 rounded-lg text-[13px] font-medium flex items-center justify-between cursor-pointer"
            >
              <span className="flex items-center gap-2 text-[#cfd4da]">
                {isAudioActive ? (
                  <Volume2 className="w-4 h-4 text-[#e7a63e] shrink-0" />
                ) : (
                  <VolumeX className="w-4 h-4 text-[#7f8791] shrink-0" />
                )}
                <span>Sonido</span>
              </span>
              <span
                className={`text-[12px] font-medium ${
                  isAudioActive ? 'text-[#e7a63e]' : 'text-[#7f8791]'
                }`}
              >
                {isAudioActive ? 'Activado' : 'Silenciado'}
              </span>
            </button>

            <button
              type="button"
              id="btn-pause-rules"
              onClick={() => handleAction(onOpenRules)}
              className="studio-btn-secondary w-full py-2.5 px-4 rounded-lg text-[13px] font-medium text-[#cfd4da] flex items-center justify-center gap-2 cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-[#9aa2ac] shrink-0" />
              <span>Reglas</span>
            </button>

            <div className="my-1 border-t border-white/[0.06]" />

            <button
              type="button"
              id="btn-pause-restart-round"
              onClick={() => handleAction(onRestartRound)}
              className="w-full py-2.5 px-4 rounded-lg bg-[#281e1f] hover:bg-[#332426] border border-[#d97373]/25 text-[#e49a9a] text-[13px] font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>Reiniciar ronda</span>
            </button>

            <button
              type="button"
              id="btn-pause-exit"
              onClick={() => handleAction(onExitToMenu)}
              className="w-full py-2.5 px-4 rounded-lg bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.06] text-[#9aa2ac] hover:text-[#e8eaed] text-[13px] font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>Salir al menú</span>
            </button>
          </div>
        )}

        {/* Footer */}
        <div
          className={`bg-[#16191c] border-t border-white/[0.06] text-center ${
            isCompactLandscape ? 'px-3.5 py-1.5' : 'px-4 py-2.5'
          }`}
        >
          <p className="text-[11px] text-[#7f8791]">
            Progreso guardado automáticamente en tu dispositivo.
          </p>
        </div>
      </div>
    </div>
  );
};
