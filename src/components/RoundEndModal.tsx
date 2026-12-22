import React from 'react';
import { Check, ChevronRight, Eye, Trophy } from 'lucide-react';
import { Card, PlayerRoundDetail, RoundResult } from '../types';
import { SpanishCard } from './SpanishCard';
import { getRoundObjective } from '../config/GameRulesConfig';
import { useIsCompactLandscape } from '../hooks/useIsCompactLandscape';

interface RoundEndModalProps {
  isOpen: boolean;
  roundResult: RoundResult;
  onNextRound: () => void;
  onInspectTable?: () => void;
}

function getCardPointValue(card: Card): number {
  return card.isJoker ? 20 : card.value;
}

const ACCENT_STYLES: Record<
  'emerald' | 'amber' | 'purple' | 'cyan',
  { dot: string; score: string; border: string; bg: string }
> = {
  amber: {
    dot: 'bg-[#e7a63e]',
    score: 'text-[#e7a63e]',
    border: 'border-[#e7a63e]/40',
    bg: 'bg-[#211d17]',
  },
  cyan: {
    dot: 'bg-[#7cb2c8]',
    score: 'text-[#7cb2c8]',
    border: 'border-[#7cb2c8]/35',
    bg: 'bg-[#181f24]',
  },
  emerald: {
    dot: 'bg-[#73b89a]',
    score: 'text-[#73b89a]',
    border: 'border-[#73b89a]/35',
    bg: 'bg-[#17201d]',
  },
  purple: {
    dot: 'bg-[#b09bd8]',
    score: 'text-[#b09bd8]',
    border: 'border-[#b09bd8]/35',
    bg: 'bg-[#1d1a24]',
  },
};

const CardsDisplay: React.FC<{
  cards: Card[];
  emptyMessage: string;
  playerCount: number;
}> = ({ cards, emptyMessage, playerCount }) => {
  if (cards.length === 0) {
    return (
      <div className="flex items-center justify-center gap-2 py-2.5 px-3 text-center">
        <span className="w-5 h-5 rounded-md bg-[#1c2622] border border-[#73b89a]/30 flex items-center justify-center shrink-0">
          <Check className="w-3 h-3 text-[#73b89a]" />
        </span>
        <span className="text-[11.5px] text-[#9aa2ac]">{emptyMessage}</span>
      </div>
    );
  }

  // Adaptive card sizing so up to 6 cards fit per row on mobile (12 cards = 2 full visible rows)
  const cardWidthClass =
    playerCount >= 3
      ? cards.length <= 5
        ? 'w-[50px] sm:w-[60px]'
        : cards.length <= 10
        ? 'w-[44px] sm:w-[54px]'
        : 'w-[40px] sm:w-[48px]'
      : cards.length <= 4
      ? 'w-[58px] sm:w-[68px]'
      : cards.length <= 6
      ? 'w-[50px] sm:w-[62px]'
      : cards.length <= 12
      ? 'w-[46px] sm:w-[58px]'
      : 'w-[42px] sm:w-[50px]';

  return (
    <div className="w-full flex flex-wrap items-start justify-center gap-x-1.5 sm:gap-x-2 gap-y-1.5 px-2 py-2">
      {cards.map((c, idx) => {
        const pts = getCardPointValue(c);
        return (
          <div key={`${c.id}_${idx}`} className="flex flex-col items-center gap-0.5 shrink-0">
            <div className={`${cardWidthClass} aspect-[360/537] relative`}>
              <SpanishCard
                card={c}
                size="custom"
                disableLift
                className="w-full h-full shadow-md rounded-[5px] pointer-events-none"
              />
            </div>
            <span
              className={`text-[9.5px] sm:text-[10px] font-semibold tabular-nums leading-none ${
                c.isJoker ? 'text-[#c3b1e6]' : 'text-[#cfd4da]'
              }`}
            >
              +{pts} {pts === 1 ? 'pt' : 'pts'}
            </span>
          </div>
        );
      })}
    </div>
  );
};

export const RoundEndModal: React.FC<RoundEndModalProps> = ({
  isOpen,
  roundResult,
  onNextRound,
  onInspectTable,
}) => {
  const nextObj =
    roundResult.roundNumber < 9 ? getRoundObjective(roundResult.roundNumber + 1) : null;
  const isCompactLandscape = useIsCompactLandscape();

  const players: PlayerRoundDetail[] =
    roundResult.playersDetails && roundResult.playersDetails.length > 0
      ? roundResult.playersDetails
      : [
          {
            id: 'player',
            name: 'Jugador',
            avatar: 'gaucho',
            isAI: false,
            roundScore: roundResult.playerRoundScore,
            totalScore: roundResult.playerTotalScore,
            remainingCards: roundResult.playerRemainingCards,
            theme: 'amber',
          },
          {
            id: 'ai',
            name: 'Rival (IA)',
            avatar: 'ia',
            isAI: true,
            roundScore: roundResult.aiRoundScore,
            totalScore: roundResult.aiTotalScore,
            remainingCards: roundResult.aiRemainingCards,
            theme: 'cyan',
          },
        ];

  const count = players.length;
  const minRoundScore = Math.min(...players.map((p) => p.roundScore));

  const getReasonDetails = () => {
    switch (roundResult.reason) {
      case 'player_out':
        return 'Te quedaste sin cartas en la mano (0 pts sumados).';
      case 'ai_out':
        return 'Un rival se quedó sin cartas. Se cuentan las cartas restantes.';
      case 'deck_exhausted':
        return 'Se agotó el mazo. Se cuentan las cartas restantes.';
      default:
        return 'Ronda finalizada. Conteo de puntos en mano.';
    }
  };

  if (!isOpen) return null;

  return (
    <div
      id="round-end-modal-container"
      className="fixed inset-0 z-50 w-full h-[100dvh] max-h-[100dvh] flex items-center justify-center bg-[#141719] text-[#e8eaed] select-none overflow-hidden"
    >
      <div
        className={`w-full h-full flex flex-col gap-1.5 ${
          isCompactLandscape ? 'max-w-none px-3 py-1.5' : 'max-w-md sm:max-w-lg p-2 sm:p-2.5'
        }`}
      >
        {/* 1. COMPACT HEADER */}
        <header className="shrink-0 rounded-xl bg-[#16191c] border border-white/[0.07] px-3 py-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Trophy className="w-3.5 h-3.5 text-[#e7a63e] shrink-0" />
              <h2 className="font-sans text-[13.5px] font-semibold tracking-tight text-[#e8eaed] truncate">
                Resumen de la ronda
              </h2>
            </div>
            <span className="text-[10.5px] font-medium text-[#8d949e] tabular-nums shrink-0">
              R{roundResult.roundNumber}/9 · {count}J
            </span>
          </div>
          {!isCompactLandscape && (
            <p className="text-[11px] text-[#9aa2ac] leading-tight mt-0.5 truncate">
              {getReasonDetails()}
            </p>
          )}
        </header>

        {/* 2. COMPACT SCORE CARDS */}
        <section
          className={`shrink-0 grid ${
            count === 2
              ? 'grid-cols-2 gap-1.5'
              : count === 3
              ? 'grid-cols-3 gap-1.5'
              : isCompactLandscape
              ? 'grid-cols-4 gap-1.5'
              : 'grid-cols-2 sm:grid-cols-4 gap-1.5'
          }`}
        >
          {players.map((player) => {
            const accent = ACCENT_STYLES[player.theme || 'amber'];
            const isRoundBest = player.roundScore === minRoundScore;
            return (
              <div
                key={player.id}
                className={`rounded-lg border px-2.5 py-1 flex items-center justify-between gap-1.5 ${
                  count >= 3 && !isCompactLandscape ? 'flex-col justify-center text-center py-1 px-1.5 gap-0.5' : ''
                } ${
                  isRoundBest
                    ? `${accent.bg} ${accent.border}`
                    : 'bg-[#1a1e22] border-white/[0.06]'
                }`}
              >
                <div className={`min-w-0 ${count >= 3 && !isCompactLandscape ? 'w-full' : ''}`}>
                  <div
                    className={`flex items-center gap-1.5 min-w-0 ${
                      count >= 3 && !isCompactLandscape ? 'justify-center' : ''
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${accent.dot}`} />
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-[#cfd4da] truncate">
                      {player.name}
                    </span>
                  </div>
                  <div className="text-[10px] text-[#8d949e] tabular-nums leading-tight mt-0.5">
                    Acum. <span className="text-[#cfd4da] font-semibold">{player.totalScore}</span>
                  </div>
                </div>
                <div
                  className={`font-semibold tabular-nums leading-none shrink-0 ${
                    count >= 3 ? 'text-[15px]' : 'text-[18px]'
                  } ${isRoundBest ? accent.score : 'text-[#e8eaed]'}`}
                >
                  +{player.roundScore}
                  <span className="text-[10px] font-medium text-[#8d949e] ml-0.5">pts</span>
                </div>
              </div>
            );
          })}
        </section>

        {/* 3. REMAINING CARDS BREAKDOWN (side-by-side grid in landscape, stacked in portrait) */}
        <section className="studio-panel flex-1 min-h-0 flex flex-col rounded-xl border border-white/[0.07] overflow-hidden">
          <div
            className={`flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-1.5 ${
              isCompactLandscape ? 'grid grid-cols-2 gap-1.5 items-start' : 'flex flex-col gap-1.5'
            }`}
          >
            {players.map((player) => {
              const accent = ACCENT_STYLES[player.theme || 'amber'];
              const cardCount = player.remainingCards.length;
              return (
                <div
                  key={player.id}
                  className="shrink-0 flex flex-col rounded-lg bg-[#121517] border border-white/[0.06]"
                >
                  <div className="shrink-0 flex items-center justify-between gap-2 px-2.5 py-1 bg-[#16191c] border-b border-white/[0.06] rounded-t-lg">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${accent.dot}`} />
                      <span className="text-[11px] font-semibold text-[#e8eaed] truncate">
                        {player.name}
                      </span>
                      <span className="text-[10.5px] text-[#7f8791] tabular-nums shrink-0">
                        · {cardCount} {cardCount === 1 ? 'carta' : 'cartas'}
                      </span>
                    </div>
                    <span className={`text-[11px] font-semibold tabular-nums shrink-0 ${accent.score}`}>
                      +{player.roundScore} pts
                    </span>
                  </div>

                  <CardsDisplay
                    cards={player.remainingCards}
                    emptyMessage={`${player.name} no sumó puntos (0 pts).`}
                    playerCount={count}
                  />
                </div>
              );
            })}
          </div>

          {!isCompactLandscape && (
            <div className="shrink-0 px-3 py-1 bg-[#16191c] border-t border-white/[0.06] text-center">
              <p className="text-[10.5px] text-[#8d949e]">
                Gana quien acumule <span className="text-[#cfd4da] font-medium">menos puntos</span> al
                final de la Ronda 9.
              </p>
            </div>
          )}
        </section>

        {/* 4. FOOTER ACTIONS (side-by-side in landscape) */}
        <footer
          className={`shrink-0 gap-1.5 ${
            isCompactLandscape && onInspectTable ? 'grid grid-cols-2' : 'flex flex-col'
          }`}
        >
          {onInspectTable && (
            <button
              id="btn-inspect-table"
              type="button"
              onClick={onInspectTable}
              className="studio-btn-secondary w-full py-2 px-4 rounded-lg text-[12.5px] font-medium text-[#cfd4da] flex items-center justify-center gap-2 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-[#9aa2ac] shrink-0" />
              <span>Ver mesa / cartas</span>
            </button>
          )}

          <button
            id="btn-next-round-continue"
            type="button"
            onClick={onNextRound}
            className="studio-btn-primary w-full py-2 px-4 rounded-lg flex items-center justify-between gap-2 cursor-pointer"
          >
            <span className="w-4 shrink-0" />
            <div className="text-center leading-tight min-w-0">
              {nextObj ? (
                <>
                  <div className="text-[12.5px] font-semibold">
                    Avanzar a Ronda {nextObj.roundNumber}/9
                  </div>
                  <div className="text-[10.5px] opacity-80 truncate">
                    {nextObj.code}: {nextObj.title}
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-center gap-1.5 text-[12.5px] font-semibold">
                  <Trophy className="w-3.5 h-3.5 shrink-0" />
                  <span>Ver resultado final</span>
                </div>
              )}
            </div>
            <ChevronRight className="w-4 h-4 shrink-0" />
          </button>
        </footer>
      </div>
    </div>
  );
};
