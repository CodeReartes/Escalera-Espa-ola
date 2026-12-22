import React, { useEffect, useState } from 'react';
import { RoundResult } from '../types';
import {
  RotateCcw,
  Home,
  BarChart2,
  Trophy,
  Award,
  ListOrdered,
  TrendingDown,
  TrendingUp,
  BarChart3,
  Coins,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { triggerSparkles } from './SparkleCelebration';
import { RoundBreakdownModal } from './RoundBreakdownModal';
import { getRoundObjective } from '../config/GameRulesConfig';
import { useIsCompactLandscape } from '../hooks/useIsCompactLandscape';

interface GameEndModalProps {
  isOpen: boolean;
  playerTotalScore: number;
  aiTotalScore: number;
  roundHistory: RoundResult[];
  aiDifficulty?: 'easy' | 'normal' | 'hard';
  roundNumber?: number;
  coinsEarned?: number;
  onNewGame: () => void;
  onGoToMenu: () => void;
  onOpenStats: () => void;
}

export const GameEndModal: React.FC<GameEndModalProps> = ({
  isOpen,
  playerTotalScore,
  aiTotalScore,
  roundHistory,
  aiDifficulty = 'normal',
  roundNumber = 9,
  coinsEarned = 0,
  onNewGame,
  onGoToMenu,
  onOpenStats,
}) => {
  const [showBreakdownModal, setShowBreakdownModal] = useState(false);
  const isCompactLandscape = useIsCompactLandscape();

  const isPlayerWinner = playerTotalScore < aiTotalScore;
  const isTie = playerTotalScore === aiTotalScore;

  useEffect(() => {
    if (isOpen && isPlayerWinner) {
      triggerSparkles({
        type: 'game_win',
        title: '¡Ganaste la partida!',
        subtitle:
          coinsEarned > 0
            ? `Campeón · +${coinsEarned} pts para la Tienda`
            : 'Campeón de las 9 rondas',
        originX: 0.5,
        originY: 0.35,
      });
      confetti({
        particleCount: 90,
        spread: 70,
        origin: { y: 0.42 },
        colors: ['#e7a63e', '#f4d38c', '#7cb2c8', '#e8eaed'],
      });
    }
  }, [isOpen, isPlayerWinner, coinsEarned]);

  if (!isOpen) return null;

  const playerScores = roundHistory.map((r) => r.playerRoundScore);
  const bestRoundScore = playerScores.length > 0 ? Math.min(...playerScores) : 0;
  const worstRoundScore = playerScores.length > 0 ? Math.max(...playerScores) : 0;
  const avgScore =
    playerScores.length > 0
      ? (playerScores.reduce((a, b) => a + b, 0) / playerScores.length).toFixed(1)
      : '0.0';

  const diffLabel =
    aiDifficulty === 'easy' ? 'Fácil' : aiDifficulty === 'hard' ? 'Difícil' : 'Normal';
  const objCode = getRoundObjective(roundNumber).code;

  const headline = isPlayerWinner ? 'Victoria' : isTie ? 'Empate' : 'Derrota';
  const subtitle = isPlayerWinner
    ? `Ganaste con la menor puntuación (${playerTotalScore} a ${aiTotalScore} pts).`
    : isTie
    ? `Empate exacto en ${playerTotalScore} pts.`
    : `El rival terminó con menor puntuación (${aiTotalScore} a ${playerTotalScore} pts).`;

  return (
    <div
      id="game-end-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 select-none bg-[#0c0e11]/92 backdrop-blur-sm overflow-y-auto"
    >
      {/* Subtle studio viewport grid */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none opacity-[0.04]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
          backgroundSize: '40px 40px',
          maskImage: 'radial-gradient(ellipse 75% 65% at 50% 50%, black 0%, transparent 80%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 75% 65% at 50% 50%, black 0%, transparent 80%)',
        }}
      />

      <div
        id="game-end-modal"
        className={`studio-panel relative z-10 w-full rounded-xl border border-white/[0.09] bg-[#16191c] shadow-[0_24px_60px_rgba(0,0,0,0.8)] overflow-hidden text-[#e8eaed] ${
          isCompactLandscape ? 'max-w-[680px]' : 'max-w-[420px]'
        }`}
      >
        {/* Top studio header */}
        <header className="flex items-center justify-between gap-2 px-4 h-11 border-b border-white/[0.06] bg-[#131619]">
          <span className="font-sans text-[13px] font-semibold text-[#e8eaed] tracking-[0.01em]">
            Partida finalizada
          </span>
          <div className="flex items-center gap-2 text-[11px] font-medium text-[#9aa2ac] tabular-nums">
            <span>
              R{roundNumber}/9 · {objCode}
            </span>
            <span aria-hidden="true" className="text-white/15">
              |
            </span>
            <span>{diffLabel}</span>
            <span aria-hidden="true" className="text-white/15">
              |
            </span>
            <span>{roundHistory.length} rondas</span>
          </div>
        </header>

        {/* Main workspace content */}
        <div
          className={`p-4 ${
            isCompactLandscape
              ? 'grid grid-cols-[1.15fr_0.85fr] gap-4 items-center'
              : 'flex flex-col gap-3.5'
          }`}
        >
          {/* Left / Top: Outcome + Scores + Round stats */}
          <div className="flex flex-col gap-3">
            {/* Result banner */}
            <div className="flex items-center gap-3">
              <div
                className={`w-11 h-11 rounded-lg border flex items-center justify-center shrink-0 ${
                  isPlayerWinner
                    ? 'bg-[#e7a63e]/12 border-[#e7a63e]/45 text-[#e7a63e]'
                    : isTie
                    ? 'bg-[#7cb2c8]/12 border-[#7cb2c8]/40 text-[#7cb2c8]'
                    : 'bg-[#202429] border-white/[0.1] text-[#a2a9b2]'
                }`}
              >
                {isPlayerWinner ? (
                  <Trophy className="w-5 h-5" />
                ) : (
                  <Award className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0">
                <h1 className="font-sans text-[22px] font-semibold tracking-tight leading-none text-[#f1f3f5]">
                  {headline}
                </h1>
                <p className="text-[12px] text-[#9aa2ac] leading-snug mt-1">{subtitle}</p>
                {coinsEarned > 0 && (
                  <div className="inline-flex items-center gap-1.5 mt-1.5 px-2 py-0.5 rounded-md bg-[#232018] border border-[#e7a63e]/35 text-[11px] font-semibold text-[#e7a63e] tabular-nums">
                    <Coins className="w-3 h-3 shrink-0" />
                    <span>+{coinsEarned} pts para la Tienda</span>
                  </div>
                )}
              </div>
            </div>

            {/* Two matte score pillars */}
            <div className="grid grid-cols-2 gap-2">
              <div
                className={`p-3 rounded-lg border bg-[#111417] flex flex-col gap-1 ${
                  isPlayerWinner ? 'border-[#e7a63e]/55' : 'border-white/[0.07]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-medium text-[#9aa2ac]">Tú</span>
                  {isPlayerWinner && (
                    <span className="text-[10px] font-semibold text-[#e7a63e]">Ganador</span>
                  )}
                </div>
                <div className="text-[24px] font-sans font-semibold tabular-nums leading-none text-[#f1f3f5]">
                  {playerTotalScore}{' '}
                  <span className="text-[12px] font-medium text-[#8d949e]">pts</span>
                </div>
              </div>

              <div
                className={`p-3 rounded-lg border bg-[#111417] flex flex-col gap-1 ${
                  !isPlayerWinner && !isTie ? 'border-[#e7a63e]/55' : 'border-white/[0.07]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-medium text-[#9aa2ac]">Rival (IA)</span>
                  {!isPlayerWinner && !isTie && (
                    <span className="text-[10px] font-semibold text-[#e7a63e]">Ganador</span>
                  )}
                </div>
                <div className="text-[24px] font-sans font-semibold tabular-nums leading-none text-[#f1f3f5]">
                  {aiTotalScore}{' '}
                  <span className="text-[12px] font-medium text-[#8d949e]">pts</span>
                </div>
              </div>
            </div>

            {/* Compact 3-column stat strip */}
            <div className="grid grid-cols-3 gap-1.5">
              <div className="px-2.5 py-2 rounded-lg bg-[#111417] border border-white/[0.06]">
                <div className="flex items-center gap-1 text-[10px] text-[#8d949e]">
                  <TrendingDown className="w-3 h-3 text-[#73b89a] shrink-0" />
                  <span className="truncate">Mejor</span>
                </div>
                <div className="text-[13px] font-semibold text-[#73b89a] tabular-nums mt-0.5">
                  +{bestRoundScore}
                </div>
              </div>

              <div className="px-2.5 py-2 rounded-lg bg-[#111417] border border-white/[0.06]">
                <div className="flex items-center gap-1 text-[10px] text-[#8d949e]">
                  <TrendingUp className="w-3 h-3 text-[#d98585] shrink-0" />
                  <span className="truncate">Peor</span>
                </div>
                <div className="text-[13px] font-semibold text-[#d98585] tabular-nums mt-0.5">
                  +{worstRoundScore}
                </div>
              </div>

              <div className="px-2.5 py-2 rounded-lg bg-[#111417] border border-white/[0.06]">
                <div className="flex items-center gap-1 text-[10px] text-[#8d949e]">
                  <BarChart3 className="w-3 h-3 text-[#7cb2c8] shrink-0" />
                  <span className="truncate">Promedio</span>
                </div>
                <div className="text-[13px] font-semibold text-[#cfd4da] tabular-nums mt-0.5">
                  {avgScore}
                </div>
              </div>
            </div>
          </div>

          {/* Right / Bottom: Action buttons */}
          <div className="flex flex-col gap-2">
            <button
              id="btn-game-end-new-game"
              type="button"
              onClick={onNewGame}
              className="studio-btn-primary w-full min-h-[44px] px-4 rounded-lg flex items-center justify-center gap-2 font-sans font-semibold text-[13.5px] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>Nueva partida</span>
            </button>

            <button
              id="btn-game-end-breakdown"
              type="button"
              onClick={() => setShowBreakdownModal(true)}
              className="studio-btn-secondary w-full min-h-[40px] px-3.5 rounded-lg flex items-center justify-center gap-2 font-sans font-medium text-[13px] cursor-pointer"
            >
              <ListOrdered className="w-4 h-4 text-[#e7a63e] shrink-0" />
              <span>Desglose de rondas</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                id="btn-game-end-stats"
                type="button"
                onClick={onOpenStats}
                className="studio-btn-secondary min-h-[38px] px-3 rounded-lg flex items-center justify-center gap-1.5 font-sans font-medium text-[12.5px] cursor-pointer"
              >
                <BarChart2 className="w-3.5 h-3.5 text-[#7cb2c8] shrink-0" />
                <span>Estadísticas</span>
              </button>

              <button
                id="btn-game-end-menu"
                type="button"
                onClick={onGoToMenu}
                className="studio-btn-secondary min-h-[38px] px-3 rounded-lg flex items-center justify-center gap-1.5 font-sans font-medium text-[12.5px] cursor-pointer"
              >
                <Home className="w-3.5 h-3.5 text-[#a2a9b2] shrink-0" />
                <span>Menú</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <RoundBreakdownModal
        isOpen={showBreakdownModal}
        onClose={() => setShowBreakdownModal(false)}
        roundHistory={roundHistory}
      />
    </div>
  );
};
