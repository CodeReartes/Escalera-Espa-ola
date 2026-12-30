import React, { useEffect, useState } from 'react';
import type { Card, CardBackSkin } from '../types';
import { SpanishCard } from './SpanishCard';

export interface CardFlightEvent {
  id: number;
  kind: 'draw_deck' | 'draw_discard' | 'meld' | 'discard';
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  faceDown?: boolean;
  card?: Card;
}

interface CardFlightOverlayProps {
  event: CardFlightEvent | null;
  cardBackSkin?: CardBackSkin;
  fastAnimations?: boolean;
}

export const CardFlightOverlay: React.FC<CardFlightOverlayProps> = ({
  event,
  cardBackSkin = 'sol_de_mayo',
  fastAnimations = true,
}) => {
  const [active, setActive] = useState<CardFlightEvent | null>(null);
  const [launched, setLaunched] = useState(false);

  useEffect(() => {
    if (!event) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    setActive(event);
    setLaunched(false);

    const raf = requestAnimationFrame(() => {
      requestAnimationFrame(() => setLaunched(true));
    });

    const duration = fastAnimations ? 260 : 360;
    const timer = setTimeout(() => {
      setActive((curr) => (curr?.id === event.id ? null : curr));
    }, duration + 40);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [event, fastAnimations]);

  if (!active) return null;

  const durationMs = fastAnimations ? 240 : 340;
  const dx = active.toX - active.fromX;
  const dy = active.toY - active.fromY;
  const rotate =
    active.kind === 'discard' ? 6 : active.kind === 'meld' ? 0 : active.kind === 'draw_deck' ? -5 : 4;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[190] pointer-events-none overflow-hidden"
    >
      <div
        className="absolute will-change-transform"
        style={{
          left: `${active.fromX - 24}px`,
          top: `${active.fromY - 36}px`,
          width: '48px',
          height: '72px',
          opacity: launched ? 0.15 : 0.98,
          transform: launched
            ? `translate3d(${dx}px, ${dy}px, 0) scale(0.92) rotate(${rotate}deg)`
            : 'translate3d(0, 0, 0) scale(1.04) rotate(0deg)',
          transition: `transform ${durationMs}ms cubic-bezier(0.22, 1, 0.36, 1), opacity ${durationMs}ms ease-out`,
        }}
      >
        <SpanishCard
          card={active.faceDown ? undefined : active.card}
          faceDown={active.faceDown || !active.card}
          cardBackSkin={cardBackSkin}
          disableLift
          size="custom"
          className="w-full h-full rounded-[6px] shadow-[0_12px_24px_rgba(0,0,0,0.6)]"
        />
      </div>
    </div>
  );
};

export function measureElementCenter(el: Element | null | undefined): { x: number; y: number } | null {
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return null;
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
  };
}
