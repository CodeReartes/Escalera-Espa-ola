import { Card, TableCombination, CombinationType, AIDifficulty } from '../types';
import { CombinationValidator } from './CombinationValidator';
import { getRoundObjective } from '../config/GameRulesConfig';

export interface AIDecision {
  drawSource: 'deck' | 'discard';
  meldsToPlay?: { type: CombinationType; cards: Card[] }[];
  cardsToAddToTable?: { combinationId: string; card: Card }[];
  cardToDiscard: Card;
  thoughtLog?: string;
}

export class AIPlayer {
  /**
   * Decide whether AI should draw from Deck or Discard pile
   */
  static decideDraw(
    aiHand: Card[],
    topDiscard: Card | null,
    roundNumber: number,
    tableCombinations: TableCombination[],
    difficulty: AIDifficulty,
    aiHasMelded: boolean,
    allowAddToOpponent: boolean,
    ownerTag: string = 'ai',
    allowDuplicateSuits = false
  ): 'deck' | 'discard' {
    if (!topDiscard) return 'deck';

    // Easy AI: 20% random interest in discard if it matches any number or suit
    if (difficulty === 'easy') {
      const sharesNumber = aiHand.some((c) => !c.isJoker && c.value === topDiscard.value);
      if (sharesNumber && Math.random() > 0.4) return 'discard';
      return 'deck';
    }

    // Check if adding topDiscard allows AI to fulfill the round objective immediately
    const objective = getRoundObjective(roundNumber);
    if (!aiHasMelded) {
      const simulatedHand = [...aiHand, topDiscard];
      const solutions = this.findBestObjectiveCombinations(
        simulatedHand,
        objective,
        allowDuplicateSuits
      );
      if (solutions && solutions.length > 0) {
        // Hand can fulfill objective with topDiscard!
        return 'discard';
      }
    }

    // Check if topDiscard can be added to existing table meld
    if (aiHasMelded) {
      const validCombos = tableCombinations.filter(
        (c) => c.owner === ownerTag || allowAddToOpponent
      );
      for (const combo of validCombos) {
        if (
          combo.type === 'game' &&
          CombinationValidator.canAddToGame(combo, topDiscard, allowDuplicateSuits).canAdd
        ) {
          return 'discard';
        }
        if (combo.type === 'sequence' && CombinationValidator.canAddToSequence(combo, topDiscard).canAdd) {
          return 'discard';
        }
      }
    }

    // Evaluate synergy with existing hand
    let synergyScore = 0;
    const sameRankCount = aiHand.filter((c) => !c.isJoker && c.value === topDiscard.value).length;
    if (sameRankCount >= 1) synergyScore += sameRankCount * 3;

    const suitedConnectors = aiHand.filter(
      (c) => !c.isJoker && c.suit === topDiscard.suit && Math.abs(c.value - topDiscard.value) <= 2
    ).length;
    if (suitedConnectors >= 1) synergyScore += suitedConnectors * 2.5;

    if (topDiscard.isJoker) synergyScore += 10;

    // High value cards (10, 11, 12) without good synergy are dangerous to pick
    if (topDiscard.value >= 10 && synergyScore < 3) {
      return 'deck';
    }

    if (difficulty === 'hard') {
      return synergyScore >= 3 ? 'discard' : 'deck';
    } else {
      // Normal difficulty
      return synergyScore >= 3.5 ? 'discard' : 'deck';
    }
  }

  /**
   * Search for combinations that fulfill the round objective in hand
   */
  static findBestObjectiveCombinations(
    hand: Card[],
    objective: ReturnType<typeof getRoundObjective>,
    allowDuplicateSuits = false
  ): { type: CombinationType; cards: Card[] }[] | null {
    const { gamesRequired, sequencesRequired, roundNumber } = objective;

    // Ronda 1: J (1 Juego)
    if (gamesRequired === 1 && sequencesRequired === 0) {
      const games = CombinationValidator.findPossibleGames(hand, allowDuplicateSuits);
      for (const g of games) {
        const candidate = [{ type: 'game' as const, cards: g }];
        if (CombinationValidator.isValidRoundObjective(candidate, roundNumber, allowDuplicateSuits).isValid) {
          return candidate;
        }
      }
      return null;
    }

    // Ronda 2: E (1 Escalera)
    if (gamesRequired === 0 && sequencesRequired === 1) {
      const seqs = CombinationValidator.findPossibleSequences(hand);
      for (const s of seqs) {
        const candidate = [{ type: 'sequence' as const, cards: s }];
        if (CombinationValidator.isValidRoundObjective(candidate, roundNumber, allowDuplicateSuits).isValid) {
          return candidate;
        }
      }
      return null;
    }

    // Ronda 3: JJ (2 Juegos)
    if (gamesRequired === 2 && sequencesRequired === 0) {
      const games = CombinationValidator.findPossibleGames(hand, allowDuplicateSuits);
      for (let i = 0; i < games.length; i++) {
        for (let j = i + 1; j < games.length; j++) {
          const candidate = [
            { type: 'game' as const, cards: games[i] },
            { type: 'game' as const, cards: games[j] },
          ];
          if (CombinationValidator.isValidRoundObjective(candidate, roundNumber, allowDuplicateSuits).isValid) {
            return candidate;
          }
        }
      }
      return null;
    }

    // Ronda 4: EE (2 Escaleras - can be same suit!)
    if (gamesRequired === 0 && sequencesRequired === 2) {
      const seqs = CombinationValidator.findPossibleSequences(hand);
      for (let i = 0; i < seqs.length; i++) {
        for (let j = i + 1; j < seqs.length; j++) {
          const candidate = [
            { type: 'sequence' as const, cards: seqs[i] },
            { type: 'sequence' as const, cards: seqs[j] },
          ];
          if (CombinationValidator.isValidRoundObjective(candidate, roundNumber, allowDuplicateSuits).isValid) {
            return candidate;
          }
        }
      }
      return null;
    }

    // Ronda 5: JE (1 Juego + 1 Escalera)
    if (gamesRequired === 1 && sequencesRequired === 1) {
      const games = CombinationValidator.findPossibleGames(hand, allowDuplicateSuits);
      const seqs = CombinationValidator.findPossibleSequences(hand);
      for (const g of games) {
        for (const s of seqs) {
          const candidate = [
            { type: 'game' as const, cards: g },
            { type: 'sequence' as const, cards: s },
          ];
          if (CombinationValidator.isValidRoundObjective(candidate, roundNumber, allowDuplicateSuits).isValid) {
            return candidate;
          }
        }
      }
      return null;
    }

    // Ronda 6: JJE (2 Juegos + 1 Escalera)
    if (gamesRequired === 2 && sequencesRequired === 1) {
      const games = CombinationValidator.findPossibleGames(hand, allowDuplicateSuits);
      const seqs = CombinationValidator.findPossibleSequences(hand);
      for (let i = 0; i < games.length; i++) {
        for (let j = i + 1; j < games.length; j++) {
          for (const s of seqs) {
            const candidate = [
              { type: 'game' as const, cards: games[i] },
              { type: 'game' as const, cards: games[j] },
              { type: 'sequence' as const, cards: s },
            ];
            if (CombinationValidator.isValidRoundObjective(candidate, roundNumber, allowDuplicateSuits).isValid) {
              return candidate;
            }
          }
        }
      }
      return null;
    }

    // Ronda 7: EEJ (2 Escaleras + 1 Juego)
    if (gamesRequired === 1 && sequencesRequired === 2) {
      const games = CombinationValidator.findPossibleGames(hand, allowDuplicateSuits);
      const seqs = CombinationValidator.findPossibleSequences(hand);
      for (let i = 0; i < seqs.length; i++) {
        for (let j = i + 1; j < seqs.length; j++) {
          for (const g of games) {
            const candidate = [
              { type: 'sequence' as const, cards: seqs[i] },
              { type: 'sequence' as const, cards: seqs[j] },
              { type: 'game' as const, cards: g },
            ];
            if (CombinationValidator.isValidRoundObjective(candidate, roundNumber, allowDuplicateSuits).isValid) {
              return candidate;
            }
          }
        }
      }
      return null;
    }

    // Ronda 8: JJJ (3 Juegos)
    if (gamesRequired === 3 && sequencesRequired === 0) {
      const games = CombinationValidator.findPossibleGames(hand, allowDuplicateSuits);
      for (let i = 0; i < games.length; i++) {
        for (let j = i + 1; j < games.length; j++) {
          for (let k = j + 1; k < games.length; k++) {
            const candidate = [
              { type: 'game' as const, cards: games[i] },
              { type: 'game' as const, cards: games[j] },
              { type: 'game' as const, cards: games[k] },
            ];
            if (CombinationValidator.isValidRoundObjective(candidate, roundNumber, allowDuplicateSuits).isValid) {
              return candidate;
            }
          }
        }
      }
      return null;
    }

    // Ronda 9: EEE (3 Escaleras)
    if (gamesRequired === 0 && sequencesRequired === 3) {
      const seqs = CombinationValidator.findPossibleSequences(hand);
      for (let i = 0; i < seqs.length; i++) {
        for (let j = i + 1; j < seqs.length; j++) {
          for (let k = j + 1; k < seqs.length; k++) {
            const candidate = [
              { type: 'sequence' as const, cards: seqs[i] },
              { type: 'sequence' as const, cards: seqs[j] },
              { type: 'sequence' as const, cards: seqs[k] },
            ];
            if (CombinationValidator.isValidRoundObjective(candidate, roundNumber, allowDuplicateSuits).isValid) {
              return candidate;
            }
          }
        }
      }
      return null;
    }

    return null;
  }

  /**
   * Evaluates hand and chooses the optimal card to discard
   */
  static chooseDiscard(
    hand: Card[],
    tableCombinations: TableCombination[],
    difficulty: AIDifficulty,
    aiHasMelded: boolean
  ): Card {
    if (hand.length === 1) return hand[0];

    // Exclude jokers from discard if possible
    const nonJokers = hand.filter((c) => !c.isJoker);
    const candidatePool = nonJokers.length > 0 ? nonJokers : hand;

    // Easy AI: randomly discard from upper half of hand
    if (difficulty === 'easy') {
      const sorted = [...candidatePool].sort((a, b) => b.value - a.value);
      const topFew = sorted.slice(0, Math.max(1, Math.floor(sorted.length / 2)));
      return topFew[Math.floor(Math.random() * topFew.length)];
    }

    // Normal and Hard: score cards based on isolation & point value
    let worstCard = candidatePool[0];
    let maxDiscardScore = -Infinity;

    for (const card of candidatePool) {
      let score = card.value * 2; // High value cards want to be discarded

      // Check pairs in hand
      const hasPair = hand.some((c) => c.id !== card.id && !c.isJoker && c.value === card.value);
      if (hasPair) score -= 8;

      // Check suited neighbors
      const hasNeighbor = hand.some(
        (c) => c.id !== card.id && !c.isJoker && c.suit === card.suit && Math.abs(c.value - card.value) === 1
      );
      if (hasNeighbor) score -= 6;

      const hasSkipNeighbor = hand.some(
        (c) => c.id !== card.id && !c.isJoker && c.suit === card.suit && Math.abs(c.value - card.value) === 2
      );
      if (hasSkipNeighbor) score -= 3;

      if (score > maxDiscardScore) {
        maxDiscardScore = score;
        worstCard = card;
      }
    }

    return worstCard;
  }
}
