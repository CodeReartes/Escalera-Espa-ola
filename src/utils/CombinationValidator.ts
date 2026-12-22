import { Card, Suit, TableCombination, CombinationType } from '../types';
import { GameRulesConfig, getRoundObjective } from '../config/GameRulesConfig';

export interface ValidationResult {
  isValid: boolean;
  type?: CombinationType;
  reason?: string;
  nominalValue?: number;
  nominalSuit?: Suit;
}

export class CombinationValidator {
  /**
   * Validates if a set of cards forms a valid Juego (Set/Game).
   * Rules:
   * - 3 to 5 cards (min 3, max 5).
   * - All natural cards must have the exact same number value.
   * - No natural card can repeat a suit.
   * - Can include Jokers (Comodines).
   * - Must contain at least 1 natural card to establish the number.
   */
  static isValidGame(cards: Card[], allowDuplicateSuits = false): ValidationResult {
    if (!cards || cards.length < GameRulesConfig.MIN_GAME_SIZE) {
      return {
        isValid: false,
        reason: `Un Juego necesita al menos ${GameRulesConfig.MIN_GAME_SIZE} cartas.`,
      };
    }

    const maxGameSize = allowDuplicateSuits ? 9 : GameRulesConfig.MAX_GAME_SIZE;
    if (cards.length > maxGameSize) {
      return {
        isValid: false,
        reason: `Un Juego no puede tener más de ${maxGameSize} cartas.`,
      };
    }

    const naturalCards = cards.filter((c) => !c.isJoker);
    const jokers = cards.filter((c) => c.isJoker);
    if (jokers.length > GameRulesConfig.MAX_JOKERS_PER_GAME) {
      return {
        isValid: false,
        reason: `Un Juego solo puede contener como máximo ${GameRulesConfig.MAX_JOKERS_PER_GAME} comodín (solamente en escaleras se permiten más).`,
      };
    }

    if (naturalCards.length === 0) {
      return {
        isValid: false,
        reason: 'Un Juego debe tener al menos una carta natural para definir el número.',
      };
    }

    // Check all natural cards have the same value
    const targetValue = naturalCards[0].value;
    for (const card of naturalCards) {
      if (card.value !== targetValue) {
        return {
          isValid: false,
          reason: `Todas las cartas deben tener el mismo número (${targetValue}). Se encontró un ${card.value}.`,
        };
      }
    }

    // Check no duplicate suits among natural cards (unless double-deck twin cards are allowed)
    if (!allowDuplicateSuits) {
      const suitsSeen = new Set<Suit>();
      for (const card of naturalCards) {
        if (suitsSeen.has(card.suit)) {
          return {
            isValid: false,
            reason: `No se pueden repetir palos en un Juego (${card.suit}).`,
          };
        }
        suitsSeen.add(card.suit);
      }
    }

    return {
      isValid: true,
      type: 'game',
      nominalValue: targetValue,
    };
  }

  /**
   * Checks whether a contiguous sequence of slots (true = joker, false = natural)
   * can be partitioned into contiguous segments of length >= 4 where each segment
   * contains at most 1 joker (and therefore >= 3 natural cards).
   */
  private static canPartitionSlotsWithSingleJokerPerMeld(isJokerSlots: boolean[]): boolean {
    const n = isJokerSlots.length;
    if (n < GameRulesConfig.SEQUENCE_SIZE) return false;

    const totalJokers = isJokerSlots.reduce((acc, isJ) => acc + (isJ ? 1 : 0), 0);
    if (totalJokers <= 1) return true;
    if (n < totalJokers * GameRulesConfig.SEQUENCE_SIZE) return false;

    const dp = new Array<boolean>(n + 1).fill(false);
    dp[0] = true;

    for (let i = GameRulesConfig.SEQUENCE_SIZE; i <= n; i++) {
      let jokersInSuffix = 0;
      for (let j = i - 1; j >= 0; j--) {
        if (isJokerSlots[j]) {
          jokersInSuffix++;
          if (jokersInSuffix > 1) break;
        }
        const segLen = i - j;
        if (segLen >= GameRulesConfig.SEQUENCE_SIZE && dp[j]) {
          dp[i] = true;
          break;
        }
      }
    }

    return dp[n];
  }

  /**
   * Finds all valid numeric window placements [startVal .. startVal + totalLen - 1] in 1..12
   * that accommodate all naturalValues without gaps left unfilled and respect the separated-joker rule.
   */
  private static findValidSequencePlacements(
    naturalValues: number[],
    totalLen: number,
    jokerCount: number,
    preferLeadingJokers = 0
  ): { startVal: number; isJokerSlots: boolean[] }[] {
    if (naturalValues.length === 0 || totalLen > 12) return [];
    const minVal = naturalValues[0];
    const maxVal = naturalValues[naturalValues.length - 1];
    const minAllowedStart = Math.max(1, maxVal - totalLen + 1);
    const maxAllowedStart = Math.min(minVal, 12 - totalLen + 1);
    if (minAllowedStart > maxAllowedStart) return [];

    const natSet = new Set(naturalValues);
    const placements: { startVal: number; isJokerSlots: boolean[]; dist: number }[] = [];

    for (let startVal = minAllowedStart; startVal <= maxAllowedStart; startVal++) {
      const endVal = startVal + totalLen - 1;
      if (minVal < startVal || maxVal > endVal) continue;

      const isJokerSlots: boolean[] = [];
      let jokersUsed = 0;
      for (let v = startVal; v <= endVal; v++) {
        const isJoker = !natSet.has(v);
        if (isJoker) jokersUsed++;
        isJokerSlots.push(isJoker);
      }

      if (jokersUsed !== jokerCount) continue;
      if (jokerCount >= 2 && !this.canPartitionSlotsWithSingleJokerPerMeld(isJokerSlots)) {
        continue;
      }

      const leadingJokers = minVal - startVal;
      placements.push({
        startVal,
        isJokerSlots,
        dist: Math.abs(leadingJokers - preferLeadingJokers),
      });
    }

    placements.sort((a, b) => a.dist - b.dist || a.startVal - b.startVal);
    return placements.map(({ startVal, isJokerSlots }) => ({ startVal, isJokerSlots }));
  }

  /**
   * Validates if a set of cards forms a valid Escalera (Sequence/Run).
   * Rules:
   * - At least 4 consecutive cards of the same suit (max 12 cards, values 1..12).
   * - All natural cards must share the same suit and have unique values.
   * - Up to 1 joker anywhere; 2+ jokers only if separable into >=4-card blocks with <=1 joker each.
   */
  static isValidSequence(cards: Card[]): ValidationResult {
    if (!cards || cards.length < GameRulesConfig.SEQUENCE_SIZE) {
      return {
        isValid: false,
        reason: `Una Escalera necesita al menos ${GameRulesConfig.SEQUENCE_SIZE} cartas consecutivas.`,
      };
    }

    if (cards.length > 12) {
      return {
        isValid: false,
        reason: 'Una Escalera no puede superar las 12 cartas (del 1 al 12).',
      };
    }

    const naturalCards = cards.filter((c) => !c.isJoker);
    if (naturalCards.length === 0) {
      return {
        isValid: false,
        reason: 'Una Escalera debe tener cartas naturales para definir el palo.',
      };
    }

    // All natural cards must have the same suit
    const targetSuit = naturalCards[0].suit;
    for (const card of naturalCards) {
      if (card.suit !== targetSuit) {
        return {
          isValid: false,
          reason: `Todas las cartas deben ser del mismo palo (${targetSuit}). Se encontró ${card.suit}.`,
        };
      }
    }

    // Check if natural values have duplicates
    const naturalValues = naturalCards.map((c) => c.value).sort((a, b) => a - b);
    for (let i = 0; i < naturalValues.length - 1; i++) {
      if (naturalValues[i] === naturalValues[i + 1]) {
        return {
          isValid: false,
          reason: 'Una Escalera no puede tener cartas repetidas.',
        };
      }
    }

    const jokerCount = cards.length - naturalCards.length;
    const minVal = naturalValues[0];
    const maxVal = naturalValues[naturalValues.length - 1];
    const span = maxVal - minVal + 1;

    if (span > cards.length) {
      return {
        isValid: false,
        reason: 'Las cartas no son consecutivas o hay demasiados huecos para los comodines.',
      };
    }

    const gaps = span - naturalValues.length;
    if (gaps > jokerCount) {
      return {
        isValid: false,
        reason: 'Los comodines no son suficientes para cubrir los huecos de la escalera.',
      };
    }

    const remainingJokers = jokerCount - gaps;
    const minPossibleStart = Math.max(1, minVal - remainingJokers);
    const maxPossibleEnd = Math.min(12, maxVal + remainingJokers);
    const maxPossibleLength = maxPossibleEnd - minPossibleStart + 1;

    if (cards.length > maxPossibleLength) {
      return {
        isValid: false,
        reason: 'La escalera excede el límite de 12 o no cabe en el rango numérico.',
      };
    }

    const validPlacements = this.findValidSequencePlacements(
      naturalValues,
      cards.length,
      jokerCount,
      0
    );
    if (validPlacements.length === 0) {
      return {
        isValid: false,
        reason:
          jokerCount >= 2
            ? 'En una escalera con dos comodines, estos deben quedar separados en tramos de al menos 4 cartas (máximo 1 comodín por tramo).'
            : 'No se pudo formar una escalera válida con los comodines disponibles.',
      };
    }

    return {
      isValid: true,
      type: 'sequence',
      nominalSuit: targetSuit,
    };
  }

  /**
   * Validates whether a single combination is either a valid Juego or valid Escalera.
   */
  static validateCombination(cards: Card[], allowDuplicateSuits = false): ValidationResult {
    const gameRes = this.isValidGame(cards, allowDuplicateSuits);
    if (gameRes.isValid) return gameRes;

    const seqRes = this.isValidSequence(cards);
    if (seqRes.isValid) return seqRes;

    // Return the more relevant failure message
    if (cards.length >= GameRulesConfig.SEQUENCE_SIZE) {
      return seqRes;
    }
    return gameRes;
  }

  /**
   * Checks if a card can be added to an existing Juego on the table.
   * Key rules:
   * - Max 5 cards total.
   * - If card is Joker, valid if current length < 5.
   * - If card is natural: value must match the Juego nominal value,
   *   and its suit must not already exist as a NATURAL card in the Juego.
   * - (Special prompt rule: if a Joker is already in the Juego, a player holding
   *   the natural card CAN still add it, yielding up to 5 cards!).
   */
  static canAddToGame(
    game: TableCombination,
    card: Card,
    allowDuplicateSuits = false
  ): { canAdd: boolean; reason?: string } {
    if (game.type !== 'game') {
      return { canAdd: false, reason: 'La combinación no es un Juego.' };
    }

    const maxGameSize = allowDuplicateSuits ? 9 : GameRulesConfig.MAX_GAME_SIZE;
    if (game.cards.length >= maxGameSize) {
      return {
        canAdd: false,
        reason: `El Juego ya alcanzó el límite máximo de ${maxGameSize} cartas.`,
      };
    }

    if (card.isJoker) {
      const existingJokers = game.cards.filter((c) => c.isJoker).length;
      if (existingJokers >= GameRulesConfig.MAX_JOKERS_PER_GAME) {
        return {
          canAdd: false,
          reason: 'El Juego ya tiene un comodín. No se permite agregar un segundo comodín (solamente en escaleras).',
        };
      }
      return { canAdd: true };
    }

    const naturalCards = game.cards.filter((c) => !c.isJoker);
    if (naturalCards.length === 0) {
      return { canAdd: true };
    }

    const gameValue = naturalCards[0].value;
    if (card.value !== gameValue) {
      return {
        canAdd: false,
        reason: `La carta debe ser un ${gameValue} para este Juego.`,
      };
    }

    if (!allowDuplicateSuits) {
      const naturalSuits = new Set(naturalCards.map((c) => c.suit));
      if (naturalSuits.has(card.suit)) {
        return {
          canAdd: false,
          reason: `El palo ${card.suit} ya está presente de forma natural en este Juego.`,
        };
      }
    }

    return { canAdd: true };
  }

  /**
   * Determines the resolved values of an Escalera on table, strictly honoring
   * any locked `representedValues` so placed Jokers never move or get replaced.
   */
  static resolveSequenceDetails(sequence: TableCombination): {
    suit: Suit;
    minVal: number;
    maxVal: number;
    canAddLow: boolean;
    canAddHigh: boolean;
    nextLowValue: number | null;
    nextHighValue: number | null;
    occupiedValues: Set<number>;
    jokerOccupiedValues: Set<number>;
    repMap: Map<string, number>;
  } {
    const cards = sequence.cards;
    const naturalCards = cards.filter((c) => !c.isJoker);
    const suit = naturalCards.length > 0 ? naturalCards[0].suit : 'oros';

    const sorted = this.sortCardsForDisplay(cards, 'sequence', sequence.representedValues);
    const repMap = this.getRepresentedValuesMap(sorted, 'sequence', sequence.representedValues);

    const occupiedValues = new Set<number>();
    const jokerOccupiedValues = new Set<number>();
    let minVal = 12;
    let maxVal = 1;

    if (sorted.length > 0) {
      sorted.forEach((card, idx) => {
        const val = repMap.get(card.id) ?? (idx + 1);
        occupiedValues.add(val);
        if (card.isJoker) {
          jokerOccupiedValues.add(val);
        }
        if (val < minVal) minVal = val;
        if (val > maxVal) maxVal = val;
      });
    } else {
      minVal = 1;
      maxVal = 12;
    }

    const canAddLow = minVal > 1;
    const canAddHigh = maxVal < 12;
    const nextLowValue = canAddLow ? minVal - 1 : null;
    const nextHighValue = canAddHigh ? maxVal + 1 : null;

    return {
      suit,
      minVal,
      maxVal,
      canAddLow,
      canAddHigh,
      nextLowValue,
      nextHighValue,
      occupiedValues,
      jokerOccupiedValues,
      repMap,
    };
  }

  /**
   * Builds a locked `representedValues` map for a table combination.
   * Existing entries are preserved untouched so Jokers never shift position.
   */
  static buildRepresentedValues(
    cards: Card[],
    type: CombinationType,
    existing?: TableCombination['representedValues']
  ): { [cardId: string]: { value: number; suit: Suit } } {
    const result: { [cardId: string]: { value: number; suit: Suit } } = {};
    if (!cards || cards.length === 0) return result;

    if (type === 'game') {
      const natural = cards.find((c) => !c.isJoker);
      const nominalValue = natural ? natural.value : cards[0].value;
      for (const c of cards) {
        result[c.id] = existing?.[c.id] ?? { value: nominalValue, suit: c.suit };
      }
      return result;
    }

    const natural = cards.find((c) => !c.isJoker);
    const suit: Suit = natural ? natural.suit : 'oros';
    const repMap = this.getRepresentedValuesMap(cards, 'sequence', existing);
    for (const c of cards) {
      if (existing?.[c.id]) {
        result[c.id] = existing[c.id];
      } else {
        result[c.id] = { value: repMap.get(c.id) ?? c.value, suit: c.isJoker ? suit : c.suit };
      }
    }
    return result;
  }

  /**
   * Checks if a card can be added to an existing Escalera on the table.
   * Strictly enforces locked positions: Jokers can NEVER move to fill a new gap
   * and CANNOT be replaced by the natural card whose slot they occupy.
   */
  static canAddToSequence(
    sequence: TableCombination,
    card: Card,
    preferredPosition?: 'start' | 'end'
  ): {
    canAdd: boolean;
    reason?: string;
    position?: 'start' | 'end';
    assignedValue?: number;
    canAddStart?: boolean;
    canAddEnd?: boolean;
    startValue?: number | null;
    endValue?: number | null;
  } {
    if (sequence.type !== 'sequence') {
      return { canAdd: false, reason: 'La combinación no es una Escalera.' };
    }

    if (sequence.cards.length >= 12) {
      return { canAdd: false, reason: 'La Escalera ya alcanzó el límite máximo de 12 cartas (1 al 12).' };
    }

    const {
      suit,
      minVal,
      maxVal,
      canAddLow,
      canAddHigh,
      nextLowValue,
      nextHighValue,
      occupiedValues,
      jokerOccupiedValues,
    } = this.resolveSequenceDetails(sequence);

    const existingSlots: boolean[] = [];
    for (let v = minVal; v <= maxVal; v++) {
      existingSlots.push(jokerOccupiedValues.has(v));
    }

    const checkPartitionForAddition = (pos: 'start' | 'end', isAddedJoker: boolean): boolean => {
      const candidateSlots = pos === 'start' ? [isAddedJoker, ...existingSlots] : [...existingSlots, isAddedJoker];
      const totalJokers = candidateSlots.reduce((acc, s) => acc + (s ? 1 : 0), 0);
      if (totalJokers <= 1) return true;
      return this.canPartitionSlotsWithSingleJokerPerMeld(candidateSlots);
    };

    if (card.isJoker) {
      if (!canAddHigh && !canAddLow) {
        return { canAdd: false, reason: 'La Escalera ya cubre de 1 a 12.' };
      }
      const canStart = Boolean(canAddLow && nextLowValue !== null && checkPartitionForAddition('start', true));
      const canEnd = Boolean(canAddHigh && nextHighValue !== null && checkPartitionForAddition('end', true));

      if (preferredPosition === 'start' && canStart && nextLowValue !== null) {
        return {
          canAdd: true,
          position: 'start',
          assignedValue: nextLowValue,
          canAddStart: canStart,
          canAddEnd: canEnd,
          startValue: nextLowValue,
          endValue: canEnd ? nextHighValue : null,
        };
      }
      if (preferredPosition === 'end' && canEnd && nextHighValue !== null) {
        return {
          canAdd: true,
          position: 'end',
          assignedValue: nextHighValue,
          canAddStart: canStart,
          canAddEnd: canEnd,
          startValue: canStart ? nextLowValue : null,
          endValue: nextHighValue,
        };
      }
      if (canEnd && nextHighValue !== null) {
        return {
          canAdd: true,
          position: 'end',
          assignedValue: nextHighValue,
          canAddStart: canStart,
          canAddEnd: canEnd,
          startValue: canStart ? nextLowValue : null,
          endValue: nextHighValue,
        };
      }
      if (canStart && nextLowValue !== null) {
        return {
          canAdd: true,
          position: 'start',
          assignedValue: nextLowValue,
          canAddStart: canStart,
          canAddEnd: canEnd,
          startValue: nextLowValue,
          endValue: canEnd ? nextHighValue : null,
        };
      }
      return {
        canAdd: false,
        reason:
          'No se puede sumar otro comodín aquí: los comodines deben quedar separados en tramos de al menos 4 cartas.',
      };
    }

    if (card.suit !== suit) {
      return {
        canAdd: false,
        reason: `La carta debe ser del palo ${suit} para esta Escalera.`,
      };
    }

    if (jokerOccupiedValues.has(card.value)) {
      return {
        canAdd: false,
        reason: `El comodín ya ocupa la posición ${card.value} y no se puede mover ni reemplazar.`,
      };
    }

    if (occupiedValues.has(card.value)) {
      return {
        canAdd: false,
        reason: `El ${card.value} de ${suit} ya está en esta Escalera.`,
      };
    }

    if (nextLowValue !== null && card.value === nextLowValue) {
      return { canAdd: true, position: 'start', assignedValue: nextLowValue };
    }

    if (nextHighValue !== null && card.value === nextHighValue) {
      return { canAdd: true, position: 'end', assignedValue: nextHighValue };
    }

    const neededParts: string[] = [];
    if (nextLowValue !== null) neededParts.push(`${nextLowValue}`);
    if (nextHighValue !== null) neededParts.push(`${nextHighValue}`);
    const neededText = neededParts.length > 0 ? neededParts.join(' o ') : 'ninguna';

    return {
      canAdd: false,
      reason: `Para esta Escalera (${minVal}-${maxVal} de ${suit}), se necesita un ${neededText}. El comodín no se puede mover.`,
    };
  }

  /**
   * Safely adds a validated card to a table combination while preserving all
   * previously locked positions in `representedValues`.
   */
  static applyCardToCombination(
    combo: TableCombination,
    card: Card,
    allowDuplicateSuits = false,
    preferredPosition?: 'start' | 'end'
  ): { cards: Card[]; representedValues: { [cardId: string]: { value: number; suit: Suit } } } | null {
    if (combo.type === 'game') {
      const check = this.canAddToGame(combo, card, allowDuplicateSuits);
      if (!check.canAdd) return null;
      const lockedRep = this.buildRepresentedValues(combo.cards, 'game', combo.representedValues);
      const natural = combo.cards.find((c) => !c.isJoker);
      const nominalValue = natural ? natural.value : card.value;
      const nextRep = {
        ...lockedRep,
        [card.id]: { value: nominalValue, suit: card.suit },
      };
      const updatedCards = this.sortCardsForDisplay([...combo.cards, card], 'game', nextRep);
      return { cards: updatedCards, representedValues: nextRep };
    }

    const check = this.canAddToSequence(combo, card, preferredPosition);
    if (!check.canAdd || !check.position || check.assignedValue === undefined) return null;

    const { suit } = this.resolveSequenceDetails(combo);
    const lockedRep = this.buildRepresentedValues(combo.cards, 'sequence', combo.representedValues);
    const nextRep = {
      ...lockedRep,
      [card.id]: { value: check.assignedValue, suit: card.isJoker ? suit : card.suit },
    };
    const nextCards = check.position === 'start' ? [card, ...combo.cards] : [...combo.cards, card];
    const updatedCards = this.sortCardsForDisplay(nextCards, 'sequence', nextRep);
    return { cards: updatedCards, representedValues: nextRep };
  }

  /**
   * Validates if a group of proposed combinations satisfies the round's objective.
   * E.g. for EE: exactly 2 valid sequences (can be same suit!).
   * E.g. for JJE: 2 valid games and 1 valid sequence.
   * All cards used across combinations must be distinct.
   */
  static isValidRoundObjective(
    proposedCombinations: { type: CombinationType; cards: Card[] }[],
    roundNumber: number,
    allowDuplicateSuits = false
  ): { isValid: boolean; reason?: string } {
    const objective = getRoundObjective(roundNumber);

    if (!proposedCombinations || proposedCombinations.length === 0) {
      return { isValid: false, reason: 'No se han seleccionado combinaciones.' };
    }

    // Check unique card IDs across all combinations
    const usedCardIds = new Set<string>();
    for (const comb of proposedCombinations) {
      for (const card of comb.cards) {
        if (usedCardIds.has(card.id)) {
          return { isValid: false, reason: 'Una misma carta no puede utilizarse en dos combinaciones.' };
        }
        usedCardIds.add(card.id);
      }
    }

    let gameCount = 0;
    let sequenceCount = 0;

    for (let i = 0; i < proposedCombinations.length; i++) {
      const comb = proposedCombinations[i];
      if (comb.type === 'game') {
        const res = this.isValidGame(comb.cards, allowDuplicateSuits);
        if (!res.isValid) {
          return {
            isValid: false,
            reason: `Combinación #${i + 1} (Juego) inválida: ${res.reason}`,
          };
        }
        gameCount++;
      } else if (comb.type === 'sequence') {
        const res = this.isValidSequence(comb.cards);
        if (!res.isValid) {
          return {
            isValid: false,
            reason: `Combinación #${i + 1} (Escalera) inválida: ${res.reason}`,
          };
        }
        sequenceCount++;
      }
    }

    if (gameCount !== objective.gamesRequired || sequenceCount !== objective.sequencesRequired) {
      return {
        isValid: false,
        reason: `El objetivo de la Ronda ${roundNumber} (${objective.code}) requiere ${objective.gamesRequired} Juegos y ${objective.sequencesRequired} Escaleras. Tienes ${gameCount} Juegos y ${sequenceCount} Escaleras.`,
      };
    }

    return { isValid: true };
  }

  /**
   * Intelligently sorts cards within a combination for optimal visual presentation on table.
   * Games: all natural cards with matching number first, jokers at the end.
   * Sequences: if `representedValues` is provided (locked table sequence), preserves exact
   * locked slot order so Jokers never shift position. Otherwise computes initial placement.
   */
  static sortCardsForDisplay(
    cards: Card[],
    type: CombinationType,
    representedValues?: TableCombination['representedValues']
  ): Card[] {
    if (type === 'game') {
      const natural = cards.filter((c) => !c.isJoker);
      const jokers = cards.filter((c) => c.isJoker);
      return [...natural, ...jokers];
    }

    // If the sequence already has locked positions, strictly sort by them and never move Jokers
    if (representedValues && cards.some((c) => representedValues[c.id] !== undefined)) {
      return [...cards].sort((a, b) => {
        const valA = representedValues[a.id]?.value ?? (a.isJoker ? 99 : a.value);
        const valB = representedValues[b.id]?.value ?? (b.isJoker ? 99 : b.value);
        return valA - valB;
      });
    }

    const natural = cards.filter((c) => !c.isJoker).sort((a, b) => a.value - b.value);
    const jokers = [...cards.filter((c) => c.isJoker)];
    if (natural.length === 0) return cards;

    // Check where jokers originally were in relation to natural cards
    const firstNatIndex = cards.findIndex((c) => !c.isJoker);
    let originalLeadingJokers = 0;
    if (firstNatIndex > 0) {
      originalLeadingJokers = cards.slice(0, firstNatIndex).filter((c) => c.isJoker).length;
    }

    const natValues = natural.map((c) => c.value);
    const validPlacements = this.findValidSequencePlacements(
      natValues,
      cards.length,
      jokers.length,
      originalLeadingJokers
    );

    if (validPlacements.length > 0) {
      const { startVal, isJokerSlots } = validPlacements[0];
      const natMap = new Map<number, Card>();
      natural.forEach((c) => natMap.set(c.value, c));
      const result: Card[] = [];
      for (let i = 0; i < isJokerSlots.length; i++) {
        const val = startVal + i;
        if (natMap.has(val) && !isJokerSlots[i]) {
          result.push(natMap.get(val)!);
        } else if (jokers.length > 0) {
          result.push(jokers.shift()!);
        }
      }
      if (jokers.length > 0) {
        result.push(...jokers);
      }
      return result;
    }

    const minNat = natural[0].value;
    const maxNat = natural[natural.length - 1].value;

    const natMap = new Map<number, Card>();
    natural.forEach((c) => natMap.set(c.value, c));

    // 1. Fill all internal gaps between minNat and maxNat with available jokers
    const middleCards: Card[] = [];
    for (let v = minNat; v <= maxNat; v++) {
      if (natMap.has(v)) {
        middleCards.push(natMap.get(v)!);
      } else if (jokers.length > 0) {
        middleCards.push(jokers.shift()!);
      }
    }

    // 2. Any excess jokers can extend the sequence downwards (down to 1) or upwards (up to 12)
    const leadingJokers: Card[] = [];
    const trailingJokers: Card[] = [];
    let currentStart = minNat;
    let currentEnd = maxNat;

    while (jokers.length > 0) {
      const j = jokers.shift()!;
      const canPrepend = currentStart > 1;
      const canAppend = currentEnd < 12;

      if (canPrepend && canAppend) {
        if (originalLeadingJokers > 0) {
          leadingJokers.unshift(j);
          currentStart--;
          originalLeadingJokers--;
        } else {
          trailingJokers.push(j);
          currentEnd++;
        }
      } else if (canAppend) {
        trailingJokers.push(j);
        currentEnd++;
      } else if (canPrepend) {
        leadingJokers.unshift(j);
        currentStart--;
      } else {
        trailingJokers.push(j);
      }
    }

    return [...leadingJokers, ...middleCards, ...trailingJokers];
  }

  /**
   * Returns a map from card ID to its represented numeric value in a combination.
   * - In a Game: all cards (including Jokers) represent the game's nominal number.
   * - In an Escalera: strictly preserves any locked `representedValues` entries.
   */
  static getRepresentedValuesMap(
    cards: Card[],
    type: CombinationType,
    representedValues?: TableCombination['representedValues']
  ): Map<string, number> {
    const map = new Map<string, number>();
    if (!cards || cards.length === 0) return map;

    if (type === 'game') {
      const natural = cards.find((c) => !c.isJoker);
      const val = natural ? natural.value : cards[0].value;
      for (const c of cards) {
        map.set(c.id, representedValues?.[c.id]?.value ?? val);
      }
      return map;
    }

    // If locked positions exist, honor them strictly so Jokers never shift value
    if (representedValues && cards.some((c) => representedValues[c.id] !== undefined)) {
      const sorted = this.sortCardsForDisplay(cards, 'sequence', representedValues);
      let minLocked = 12;
      let maxLocked = 1;
      let hasLocked = false;
      for (const c of sorted) {
        const locked = representedValues[c.id];
        if (locked !== undefined) {
          map.set(c.id, locked.value);
          if (locked.value < minLocked) minLocked = locked.value;
          if (locked.value > maxLocked) maxLocked = locked.value;
          hasLocked = true;
        }
      }
      // Assign any unmapped cards (defensive fallback) without disturbing locked entries
      if (hasLocked) {
        for (const c of sorted) {
          if (!map.has(c.id)) {
            if (!c.isJoker) {
              map.set(c.id, c.value);
            } else if (maxLocked < 12) {
              maxLocked++;
              map.set(c.id, maxLocked);
            } else if (minLocked > 1) {
              minLocked--;
              map.set(c.id, minLocked);
            } else {
              map.set(c.id, c.value);
            }
          }
        }
      }
      return map;
    }

    // For initial unlocked sequence: sort first
    const sorted = this.sortCardsForDisplay(cards, 'sequence');
    const firstNatIdx = sorted.findIndex((c) => !c.isJoker);
    if (firstNatIdx === -1) {
      // All jokers edge case
      sorted.forEach((c, idx) => map.set(c.id, idx + 1));
      return map;
    }

    const maxStart = Math.max(1, 12 - sorted.length + 1);
    const startVal = Math.min(maxStart, Math.max(1, sorted[firstNatIdx].value - firstNatIdx));
    sorted.forEach((c, idx) => {
      map.set(c.id, startVal + idx);
    });

    return map;
  }

  /**
   * Validates if a set of cards directly selected in the player's hand
   * satisfies the current round's objective (e.g. 3 or 4 cards for 1 game/sequence,
   * or up to 12 cards for multi-combination objectives).
   * Automatically partitions the cards into the required combinations.
   */
  static validateObjectiveSelection(
    selectedCards: Card[],
    roundNumber: number,
    allowDuplicateSuits = false
  ): {
    isValid: boolean;
    combinations?: { type: CombinationType; cards: Card[] }[];
    reason?: string;
  } {
    const objective = getRoundObjective(roundNumber);
    const gamesRequired = objective.gamesRequired;
    const sequencesRequired = objective.sequencesRequired;
    const minCards = gamesRequired * 3 + sequencesRequired * 4;

    if (!selectedCards || selectedCards.length === 0) {
      return { isValid: false, reason: 'Ninguna carta seleccionada.' };
    }

    if (selectedCards.length < minCards) {
      return {
        isValid: false,
        reason: `Faltan cartas: tienes ${selectedCards.length} de al menos ${minCards} para ${objective.title}.`,
      };
    }

    // Fast path: Single Game
    if (gamesRequired === 1 && sequencesRequired === 0) {
      const res = this.isValidGame(selectedCards, allowDuplicateSuits);
      if (res.isValid) {
        return {
          isValid: true,
          combinations: [
            { type: 'game', cards: this.sortCardsForDisplay(selectedCards, 'game') },
          ],
        };
      }
      return { isValid: false, reason: res.reason };
    }

    // Fast path: Single Sequence
    if (gamesRequired === 0 && sequencesRequired === 1) {
      const res = this.isValidSequence(selectedCards);
      if (res.isValid) {
        return {
          isValid: true,
          combinations: [
            { type: 'sequence', cards: this.sortCardsForDisplay(selectedCards, 'sequence') },
          ],
        };
      }
      return { isValid: false, reason: res.reason };
    }

    // Multi-combination search: find disjoint partition of selectedCards into games and sequences
    const partitioned = this.findObjectivePartition(
      selectedCards,
      gamesRequired,
      sequencesRequired,
      allowDuplicateSuits
    );

    if (partitioned) {
      return {
        isValid: true,
        combinations: partitioned.map((p) => ({
          type: p.type,
          cards: this.sortCardsForDisplay(p.cards, p.type),
        })),
      };
    }

    return {
      isValid: false,
      reason: `Las cartas seleccionadas no forman el objetivo (${objective.title}).`,
    };
  }

  private static generateSubsetsForGame(
    firstCard: Card,
    pool: Card[],
    allowDuplicateSuits = false
  ): Card[][] {
    const results: Card[][] = [];
    const maxGameSize = allowDuplicateSuits ? 9 : GameRulesConfig.MAX_GAME_SIZE;
    const candidates = pool.filter(
      (c) =>
        c.isJoker ||
        (c.value === firstCard.value && (allowDuplicateSuits || c.suit !== firstCard.suit))
    );

    const seenSuits = new Set<Suit>();
    const uniqueCandidates: Card[] = [];
    for (const c of candidates) {
      if (c.isJoker || allowDuplicateSuits) {
        uniqueCandidates.push(c);
      } else if (!seenSuits.has(c.suit)) {
        seenSuits.add(c.suit);
        uniqueCandidates.push(c);
      }
    }

    const backtrack = (start: number, current: Card[]) => {
      const currentJokerCount = current.filter((c) => c.isJoker).length;
      if (currentJokerCount > GameRulesConfig.MAX_JOKERS_PER_GAME) return;

      if (current.length >= 3) {
        if (this.isValidGame(current, allowDuplicateSuits).isValid) {
          results.push([...current]);
        }
      }
      if (current.length >= maxGameSize) return;

      for (let i = start; i < uniqueCandidates.length; i++) {
        if (uniqueCandidates[i].isJoker && currentJokerCount >= GameRulesConfig.MAX_JOKERS_PER_GAME) {
          continue;
        }
        current.push(uniqueCandidates[i]);
        backtrack(i + 1, current);
        current.pop();
      }
    };

    backtrack(0, [firstCard]);
    return results;
  }

  private static generateSubsetsForSequence(firstCard: Card, pool: Card[]): Card[][] {
    const results: Card[][] = [];
    const candidates = pool.filter(
      (c) => c.isJoker || (c.suit === firstCard.suit && c.value !== firstCard.value)
    );

    const seenValues = new Set<number>();
    const uniqueCandidates: Card[] = [];
    for (const c of candidates) {
      if (c.isJoker) {
        uniqueCandidates.push(c);
      } else if (!seenValues.has(c.value)) {
        seenValues.add(c.value);
        uniqueCandidates.push(c);
      }
    }

    const backtrack = (start: number, current: Card[]) => {
      if (current.length >= 4) {
        if (this.isValidSequence(current).isValid) {
          results.push([...current]);
        }
      }
      if (current.length >= 12) return;

      for (let i = start; i < uniqueCandidates.length; i++) {
        current.push(uniqueCandidates[i]);
        backtrack(i + 1, current);
        current.pop();
      }
    };

    backtrack(0, [firstCard]);
    return results;
  }

  private static findObjectivePartition(
    cards: Card[],
    gamesRemaining: number,
    sequencesRemaining: number,
    allowDuplicateSuits = false
  ): { type: CombinationType; cards: Card[] }[] | null {
    if (gamesRemaining === 0 && sequencesRemaining === 0) {
      return cards.length === 0 ? [] : null;
    }

    if (cards.length < gamesRemaining * 3 + sequencesRemaining * 4) {
      return null;
    }

    // Sort so natural cards are first (natural cards establish value/suit anchor)
    const sorted = [...cards].sort((a, b) => {
      if (!a.isJoker && b.isJoker) return -1;
      if (a.isJoker && !b.isJoker) return 1;
      return 0;
    });

    const firstCard = sorted[0];
    const pool = sorted.slice(1);

    // Try games if games are remaining
    if (gamesRemaining > 0) {
      const gameSubsets = this.generateSubsetsForGame(firstCard, pool, allowDuplicateSuits);
      for (const group of gameSubsets) {
        const groupIds = new Set(group.map((c) => c.id));
        const remaining = sorted.filter((c) => !groupIds.has(c.id));
        const sub = this.findObjectivePartition(
          remaining,
          gamesRemaining - 1,
          sequencesRemaining,
          allowDuplicateSuits
        );
        if (sub) {
          return [{ type: 'game', cards: group }, ...sub];
        }
      }
    }

    // Try sequences if sequences are remaining
    if (sequencesRemaining > 0) {
      const seqSubsets = this.generateSubsetsForSequence(firstCard, pool);
      for (const group of seqSubsets) {
        const groupIds = new Set(group.map((c) => c.id));
        const remaining = sorted.filter((c) => !groupIds.has(c.id));
        const sub = this.findObjectivePartition(
          remaining,
          gamesRemaining,
          sequencesRemaining - 1,
          allowDuplicateSuits
        );
        if (sub) {
          return [{ type: 'sequence', cards: group }, ...sub];
        }
      }
    }

    return null;
  }

  /**
   * Helper algorithm to find all valid potential Games in a hand
   */
  static findPossibleGames(hand: Card[], allowDuplicateSuits = false): Card[][] {
    const validGames: Card[][] = [];
    const jokers = hand.filter((c) => c.isJoker);
    const natural = hand.filter((c) => !c.isJoker);

    // Group natural cards by value
    const byValue = new Map<number, Card[]>();
    for (const card of natural) {
      const group = byValue.get(card.value) || [];
      // Prevent duplicate suits in single-deck mode; allow twin cards in double-deck (3-4J)
      if (allowDuplicateSuits || !group.some((c) => c.suit === card.suit)) {
        group.push(card);
      }
      byValue.set(card.value, group);
    }

    for (const [, group] of byValue.entries()) {
      // Natural 3-card or 4-card games
      if (group.length >= 3) {
        validGames.push([...group.slice(0, 3)]);
        if (group.length >= 4) {
          validGames.push([...group.slice(0, 4)]);
        }
      }
      // With 1 joker (max 1 joker per game; only sequences allow multiple jokers)
      if (jokers.length >= 1) {
        if (group.length >= 2) {
          validGames.push([...group.slice(0, 2), jokers[0]]);
        }
        if (group.length >= 3) {
          validGames.push([...group.slice(0, 3), jokers[0]]);
        }
      }
    }

    return validGames;
  }

  /**
   * Helper algorithm to find all valid potential Sequences in a hand
   */
  static findPossibleSequences(hand: Card[]): Card[][] {
    const validSequences: Card[][] = [];
    const jokers = hand.filter((c) => c.isJoker);
    const natural = hand.filter((c) => !c.isJoker);

    const suits: Suit[] = ['oros', 'copas', 'espadas', 'bastos'];

    for (const suit of suits) {
      const suitCards = natural.filter((c) => c.suit === suit).sort((a, b) => a.value - b.value);
      if (suitCards.length === 0) continue;

      // Try windows of 4 cards starting from value 1 to 9
      for (let startVal = 1; startVal <= 9; startVal++) {
        const requiredValues = [startVal, startVal + 1, startVal + 2, startVal + 3];
        const matchedCards: Card[] = [];
        let missingCount = 0;

        for (const val of requiredValues) {
          const match = suitCards.find((c) => c.value === val);
          if (match) {
            matchedCards.push(match);
          } else {
            missingCount++;
          }
        }

        // At most 1 joker in any 4-card Escalera window; verify full rule
        if (missingCount <= Math.min(1, jokers.length) && matchedCards.length >= 3) {
          const combo = [...matchedCards, ...jokers.slice(0, missingCount)];
          if (this.isValidSequence(combo).isValid) {
            validSequences.push(combo);
          }
        }
      }
    }

    return validSequences;
  }
}
