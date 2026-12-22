import React, { useEffect, useState, useRef } from 'react';
import { Card, CardBackSkin } from '../types';
import { SpanishCard } from './SpanishCard';
import { AudioManager } from '../utils/AudioManager';

interface DealingAnimationOverlayProps {
  roundNumber: number;
  playerCount: number;
  cardBackSkin?: CardBackSkin;
  topDiscardCard: Card | null;
  deckRemainingCount: number;
  fastAnimations?: boolean;
  onComplete: () => void;
}

type DealPhase = 'shuffle' | 'deal' | 'flip';

interface FlyingCard {
  id: number;
  tx: number;
  ty: number;
  rot: number;
}

export const DealingAnimationOverlay: React.FC<DealingAnimationOverlayProps> = ({
  roundNumber,
  playerCount,
  cardBackSkin = 'sol_de_mayo',
  topDiscardCard,
  deckRemainingCount,
  fastAnimations = false,
  onComplete,
}) => {
  const [phase, setPhase] = useState<DealPhase>('shuffle');
  const [dealtCards, setDealtCards] = useState<FlyingCard[]>([]);
  const [stackDepth, setStackDepth] = useState<number>(6);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const finish = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current();
  };

  useEffect(() => {
    completedRef.current = false;
    const timers: ReturnType<typeof setTimeout>[] = [];

    const shuffleMs = fastAnimations ? 480 : 900;
    const perCardMs = fastAnimations ? 58 : 95;
    const totalCardsToShow = Math.min(Math.max(playerCount * 4, 10), 16);
    const dealEndMs = shuffleMs + totalCardsToShow * perCardMs + 180;
    const flipDurationMs = fastAnimations ? 460 : 760;

    // Phase 1: Riffle shuffle sound
    AudioManager.playShuffleRiffle();
    if (!fastAnimations) {
      timers.push(setTimeout(() => AudioManager.playShuffleRiffle(), 420));
    }

    // Phase 2: Deal cards 1-by-1 alternating to each seat
    timers.push(
      setTimeout(() => {
        setPhase('deal');
      }, shuffleMs)
    );

    const getTargetOffset = (seatIndex: number, roundIdx: number): { tx: number; ty: number; rot: number } => {
      const fanJitter = ((roundIdx % 5) - 2) * 14;
      // Seat 0 = bottom (player)
      if (seatIndex === 0) {
        return {
          tx: fanJitter,
          ty: 175,
          rot: fanJitter * 0.45,
        };
      }
      if (playerCount === 2) {
        return {
          tx: fanJitter,
          ty: -165,
          rot: -fanJitter * 0.4,
        };
      }
      // 3 or 4 players: spread rivals across top/left/right
      if (playerCount === 3) {
        return seatIndex === 1
          ? { tx: -110 + fanJitter * 0.5, ty: -150, rot: -18 }
          : { tx: 110 + fanJitter * 0.5, ty: -150, rot: 18 };
      }
      if (seatIndex === 1) return { tx: -135, ty: -65 + fanJitter * 0.5, rot: -22 };
      if (seatIndex === 2) return { tx: fanJitter * 0.6, ty: -165, rot: 0 };
      return { tx: 135, ty: -65 + fanJitter * 0.5, rot: 22 };
    };

    for (let i = 0; i < totalCardsToShow; i++) {
      timers.push(
        setTimeout(() => {
          const seatIdx = i % playerCount;
          const roundIdx = Math.floor(i / playerCount);
          const { tx, ty, rot } = getTargetOffset(seatIdx, roundIdx);
          AudioManager.playDealCardTick(i);
          setDealtCards((prev) => [...prev.slice(-7), { id: i, tx, ty, rot }]);
          setStackDepth(Math.max(2, 6 - Math.floor((i / totalCardsToShow) * 4)));
        }, shuffleMs + i * perCardMs)
      );
    }

    // Phase 3: Remaining stack glides to Mazo and top card flips face-up to Pozo
    timers.push(
      setTimeout(() => {
        setPhase('flip');
        AudioManager.playCardFlipToDiscard();
      }, dealEndMs)
    );

    // Finish and reveal interactive table
    timers.push(
      setTimeout(() => {
        finish();
      }, dealEndMs + flipDurationMs)
    );

    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, [roundNumber, playerCount, fastAnimations]);

  const cardSizeStyle: React.CSSProperties = {
    width: '74px',
    aspectRatio: '360 / 537',
  };

  return (
    <div
      id="dealing-animation-overlay"
      onClick={finish}
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[180] bg-[#0b120e]/82 backdrop-blur-[3px] flex flex-col items-center justify-center select-none cursor-pointer animate-fadeIn"
    >
      {/* Table center stage */}
      <div className="relative flex items-center justify-center w-[280px] h-[340px]">
        {/* Subtle amber felt halo */}
        <div className="absolute w-44 h-44 rounded-full bg-[#e7a63e]/10 blur-2xl pointer-events-none" />

        {/* Phase 1: Riffle shuffle two packets */}
        {phase === 'shuffle' && (
          <div className="relative flex items-center justify-center">
            <div
              className="absolute"
              style={{
                animation: `shuffleSplitLeft ${fastAnimations ? '0.48s' : '0.9s'} cubic-bezier(0.22, 1, 0.36, 1) forwards`,
              }}
            >
              <SpanishCard
                faceDown
                disableLift
                size="custom"
                style={cardSizeStyle}
                cardBackSkin={cardBackSkin}
                className="shadow-2xl rounded-[7px] pointer-events-none"
              />
            </div>
            <div
              className="absolute"
              style={{
                animation: `shuffleSplitRight ${fastAnimations ? '0.48s' : '0.9s'} cubic-bezier(0.22, 1, 0.36, 1) forwards`,
              }}
            >
              <SpanishCard
                faceDown
                disableLift
                size="custom"
                style={cardSizeStyle}
                cardBackSkin={cardBackSkin}
                className="shadow-2xl rounded-[7px] pointer-events-none"
              />
            </div>
            {/* Center anchor card */}
            <SpanishCard
              faceDown
              disableLift
              size="custom"
              style={cardSizeStyle}
              cardBackSkin={cardBackSkin}
              className="relative z-10 shadow-xl rounded-[7px] pointer-events-none"
            />
          </div>
        )}

        {/* Phase 2: Dealing 1 by 1 from central deck */}
        {phase === 'deal' && (
          <div className="relative flex items-center justify-center">
            {Array.from({ length: stackDepth }).map((_, idx) => (
              <div
                key={idx}
                className="absolute"
                style={{
                  transform: `translate3d(${idx * 1.2}px, ${-idx * 1.6}px, 0)`,
                  zIndex: idx,
                }}
              >
                <SpanishCard
                  faceDown
                  disableLift
                  size="custom"
                  style={cardSizeStyle}
                  cardBackSkin={cardBackSkin}
                  className="shadow-xl rounded-[7px] pointer-events-none"
                />
              </div>
            ))}

            {dealtCards.map((fc) => (
              <div
                key={fc.id}
                className="absolute z-30 pointer-events-none"
                style={
                  {
                    '--deal-x': `${fc.tx}px`,
                    '--deal-y': `${fc.ty}px`,
                    '--deal-rot': `${fc.rot}deg`,
                    animation: `dealFlyCard ${fastAnimations ? '0.24s' : '0.36s'} cubic-bezier(0.2, 0.85, 0.25, 1) forwards`,
                  } as React.CSSProperties
                }
              >
                <SpanishCard
                  faceDown
                  disableLift
                  size="custom"
                  style={cardSizeStyle}
                  cardBackSkin={cardBackSkin}
                  className="shadow-2xl rounded-[7px] pointer-events-none"
                />
              </div>
            ))}
          </div>
        )}

        {/* Phase 3: Remaining stack settles to Mazo + top card flips to Pozo */}
        {phase === 'flip' && (
          <div
            className="relative flex items-center justify-center"
            style={{ perspective: '900px' }}
          >
            {/* Remaining Mazo sliding left */}
            <div
              className="absolute flex flex-col items-center gap-1.5"
              style={{
                animation: `deckSlideLeft ${fastAnimations ? '0.28s' : '0.45s'} cubic-bezier(0.22, 1, 0.36, 1) forwards`,
              }}
            >
              <div className="relative">
                <div
                  style={cardSizeStyle}
                  className="absolute top-[3px] left-[3px] rounded-[7px] bg-[#14171b] border border-white/[0.1]"
                />
                <SpanishCard
                  faceDown
                  disableLift
                  size="custom"
                  style={cardSizeStyle}
                  cardBackSkin={cardBackSkin}
                  deckCount={deckRemainingCount}
                  className="relative z-10 shadow-2xl rounded-[7px] pointer-events-none"
                />
              </div>
              <span className="text-[11px] font-semibold text-[#cfd4da] drop-shadow">
                Mazo
              </span>
            </div>

            {/* Top card flipping face up onto Pozo */}
            <div
              className="absolute flex flex-col items-center gap-1.5 z-20"
              style={{
                animation: `pozoCardFlip ${fastAnimations ? '0.38s' : '0.62s'} cubic-bezier(0.22, 1, 0.36, 1) forwards`,
              }}
            >
              <div className="relative deal-preserve-3d" style={cardSizeStyle}>
                {/* Face-up front */}
                <div className="absolute inset-0 deal-backface-hidden">
                  {topDiscardCard ? (
                    <SpanishCard
                      card={topDiscardCard}
                      disableLift
                      size="custom"
                      style={cardSizeStyle}
                      className="shadow-2xl rounded-[7px] pointer-events-none"
                    />
                  ) : (
                    <SpanishCard
                      faceDown
                      disableLift
                      size="custom"
                      style={cardSizeStyle}
                      cardBackSkin={cardBackSkin}
                      className="shadow-2xl rounded-[7px] pointer-events-none"
                    />
                  )}
                </div>
                {/* Face-down back */}
                <div
                  className="absolute inset-0 deal-backface-hidden"
                  style={{ transform: 'rotateY(180deg)' }}
                >
                  <SpanishCard
                    faceDown
                    disableLift
                    size="custom"
                    style={cardSizeStyle}
                    cardBackSkin={cardBackSkin}
                    className="shadow-2xl rounded-[7px] pointer-events-none"
                  />
                </div>
              </div>
              <span className="text-[11px] font-semibold text-[#e7a63e] drop-shadow">
                Pozo
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Minimal Blender status label */}
      <div className="mt-2 px-4 py-1.5 rounded-full bg-[#16191c]/90 border border-white/[0.1] shadow-lg text-center">
        <p className="text-[12.5px] font-semibold text-[#e8eaed] tracking-wide">
          {phase === 'shuffle'
            ? `Ronda ${roundNumber} · Mezclando cartas…`
            : phase === 'deal'
            ? 'Repartiendo una por una…'
            : 'Abriendo el pozo…'}
        </p>
        <p className="text-[10px] text-[#8d949e] mt-0.5">Tocar para saltar</p>
      </div>
    </div>
  );
};
