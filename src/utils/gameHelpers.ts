import type { Card } from '../types';

export function formatCardName(card: Card): string {
  if (card.isJoker) return 'Comodín';
  const rank =
    card.value === 1
      ? 'As'
      : card.value === 10
      ? 'Sota'
      : card.value === 11
      ? 'Caballo'
      : card.value === 12
      ? 'Rey'
      : `${card.value}`;
  return `${rank} de ${card.suit}`;
}

/**
 * Preserves the player's manual card ordering while dropping removed cards
 * and appending newly drawn cards at the end.
 */
export function mergeOrderedHand(prevHand: Card[], nextHand: Card[]): Card[] {
  const nextById = new Map(nextHand.map((c) => [c.id, c]));
  const kept = prevHand.filter((c) => nextById.has(c.id)).map((c) => nextById.get(c.id)!);
  const keptIds = new Set(kept.map((c) => c.id));
  const added = nextHand.filter((c) => !keptIds.has(c.id));
  return [...kept, ...added];
}
