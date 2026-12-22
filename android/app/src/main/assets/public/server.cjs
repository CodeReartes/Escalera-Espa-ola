var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_express = __toESM(require("express"), 1);
var import_fs = __toESM(require("fs"), 1);
var import_http = __toESM(require("http"), 1);
var import_path = __toESM(require("path"), 1);
var import_ws = require("ws");
var import_vite = require("vite");

// src/config/GameRulesConfig.ts
var GameRulesConfig = {
  INITIAL_HAND_SIZE: 12,
  DECK_SIZE: 50,
  MIN_GAME_SIZE: 3,
  MAX_GAME_SIZE: 5,
  SEQUENCE_SIZE: 4,
  TOTAL_ROUNDS: 9,
  MAX_JOKERS_PER_GAME: 1,
  // Only 1 joker allowed in a Game (sets). Sequences can have more.
  ALLOW_JOKERS: true,
  ALLOW_JOKER_IN_GAME: true,
  ALLOW_JOKER_IN_SEQUENCE: true,
  ALLOW_JOKER_REPLACEMENT: true,
  ALLOW_ADD_TO_EXISTING_GAME: true,
  ALLOW_ADD_TO_EXISTING_SEQUENCE: true,
  ALLOW_ADD_TO_OPPONENT_COMBINATIONS: false,
  LOW_SCORE_WINS: true,
  END_ROUND_WHEN_DECK_EXHAUSTED: true,
  JOKER_POINT_VALUE: 20,
  // Jokers remaining in hand count as 20 points
  CLASSIC_TURN_SECONDS: 60,
  TIMED_TURN_SECONDS: 30
};
var ROUND_OBJECTIVES = [
  {
    roundNumber: 1,
    code: "J",
    title: "1 Juego",
    shortTitle: "1 Juego (3+ cartas mismo n\xBA)",
    gamesRequired: 1,
    sequencesRequired: 0,
    description: "Forma 1 Juego de al menos 3 cartas del mismo n\xFAmero con diferentes palos."
  },
  {
    roundNumber: 2,
    code: "E",
    title: "1 Escalera",
    shortTitle: "1 Escalera (4 cartas consecutivas)",
    gamesRequired: 0,
    sequencesRequired: 1,
    description: "Forma 1 Escalera de al menos 4 cartas consecutivas del mismo palo."
  },
  {
    roundNumber: 3,
    code: "JJ",
    title: "2 Juegos",
    shortTitle: "2 Juegos",
    gamesRequired: 2,
    sequencesRequired: 0,
    description: "Forma 2 Juegos distintos (cada uno de al menos 3 cartas del mismo n\xFAmero)."
  },
  {
    roundNumber: 4,
    code: "EE",
    title: "2 Escaleras",
    shortTitle: "2 Escaleras (pueden ser del mismo palo)",
    gamesRequired: 0,
    sequencesRequired: 2,
    description: "Forma 2 Escaleras distintas de 4 cartas (pueden ser del mismo o diferente palo)."
  },
  {
    roundNumber: 5,
    code: "JE",
    title: "1 Juego + 1 Escalera",
    shortTitle: "1 Juego + 1 Escalera",
    gamesRequired: 1,
    sequencesRequired: 1,
    description: "Forma 1 Juego de al menos 3 cartas y 1 Escalera de al menos 4 cartas."
  },
  {
    roundNumber: 6,
    code: "JJE",
    title: "2 Juegos + 1 Escalera",
    shortTitle: "2 Juegos + 1 Escalera",
    gamesRequired: 2,
    sequencesRequired: 1,
    description: "Forma 2 Juegos distintos y 1 Escalera de 4 cartas consecutivas."
  },
  {
    roundNumber: 7,
    code: "EEJ",
    title: "2 Escaleras + 1 Juego",
    shortTitle: "2 Escaleras + 1 Juego",
    gamesRequired: 1,
    sequencesRequired: 2,
    description: "Forma 2 Escaleras distintas y 1 Juego de al menos 3 cartas."
  },
  {
    roundNumber: 8,
    code: "JJJ",
    title: "3 Juegos",
    shortTitle: "3 Juegos",
    gamesRequired: 3,
    sequencesRequired: 0,
    description: "Forma 3 Juegos distintos de al menos 3 cartas cada uno."
  },
  {
    roundNumber: 9,
    code: "EEE",
    title: "3 Escaleras",
    shortTitle: "3 Escaleras",
    gamesRequired: 0,
    sequencesRequired: 3,
    description: "Forma 3 Escaleras distintas de al menos 4 cartas consecutivas cada una."
  }
];
function getRoundObjective(roundNumber) {
  const index = Math.max(0, Math.min(ROUND_OBJECTIVES.length - 1, roundNumber - 1));
  return ROUND_OBJECTIVES[index];
}

// src/utils/CombinationValidator.ts
var CombinationValidator = class {
  /**
   * Validates if a set of cards forms a valid Juego (Set/Game).
   * Rules:
   * - 3 to 5 cards (min 3, max 5).
   * - All natural cards must have the exact same number value.
   * - No natural card can repeat a suit.
   * - Can include Jokers (Comodines).
   * - Must contain at least 1 natural card to establish the number.
   */
  static isValidGame(cards, allowDuplicateSuits = false) {
    if (!cards || cards.length < GameRulesConfig.MIN_GAME_SIZE) {
      return {
        isValid: false,
        reason: `Un Juego necesita al menos ${GameRulesConfig.MIN_GAME_SIZE} cartas.`
      };
    }
    const maxGameSize = allowDuplicateSuits ? 9 : GameRulesConfig.MAX_GAME_SIZE;
    if (cards.length > maxGameSize) {
      return {
        isValid: false,
        reason: `Un Juego no puede tener m\xE1s de ${maxGameSize} cartas.`
      };
    }
    const naturalCards = cards.filter((c) => !c.isJoker);
    const jokers = cards.filter((c) => c.isJoker);
    if (jokers.length > GameRulesConfig.MAX_JOKERS_PER_GAME) {
      return {
        isValid: false,
        reason: `Un Juego solo puede contener como m\xE1ximo ${GameRulesConfig.MAX_JOKERS_PER_GAME} comod\xEDn (solamente en escaleras se permiten m\xE1s).`
      };
    }
    if (naturalCards.length === 0) {
      return {
        isValid: false,
        reason: "Un Juego debe tener al menos una carta natural para definir el n\xFAmero."
      };
    }
    const targetValue = naturalCards[0].value;
    for (const card of naturalCards) {
      if (card.value !== targetValue) {
        return {
          isValid: false,
          reason: `Todas las cartas deben tener el mismo n\xFAmero (${targetValue}). Se encontr\xF3 un ${card.value}.`
        };
      }
    }
    if (!allowDuplicateSuits) {
      const suitsSeen = /* @__PURE__ */ new Set();
      for (const card of naturalCards) {
        if (suitsSeen.has(card.suit)) {
          return {
            isValid: false,
            reason: `No se pueden repetir palos en un Juego (${card.suit}).`
          };
        }
        suitsSeen.add(card.suit);
      }
    }
    return {
      isValid: true,
      type: "game",
      nominalValue: targetValue
    };
  }
  /**
   * Checks whether a contiguous sequence of slots (true = joker, false = natural)
   * can be partitioned into contiguous segments of length >= 4 where each segment
   * contains at most 1 joker (and therefore >= 3 natural cards).
   */
  static canPartitionSlotsWithSingleJokerPerMeld(isJokerSlots) {
    const n = isJokerSlots.length;
    if (n < GameRulesConfig.SEQUENCE_SIZE) return false;
    const totalJokers = isJokerSlots.reduce((acc, isJ) => acc + (isJ ? 1 : 0), 0);
    if (totalJokers <= 1) return true;
    if (n < totalJokers * GameRulesConfig.SEQUENCE_SIZE) return false;
    const dp = new Array(n + 1).fill(false);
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
  static findValidSequencePlacements(naturalValues, totalLen, jokerCount, preferLeadingJokers = 0) {
    if (naturalValues.length === 0 || totalLen > 12) return [];
    const minVal = naturalValues[0];
    const maxVal = naturalValues[naturalValues.length - 1];
    const minAllowedStart = Math.max(1, maxVal - totalLen + 1);
    const maxAllowedStart = Math.min(minVal, 12 - totalLen + 1);
    if (minAllowedStart > maxAllowedStart) return [];
    const natSet = new Set(naturalValues);
    const placements = [];
    for (let startVal = minAllowedStart; startVal <= maxAllowedStart; startVal++) {
      const endVal = startVal + totalLen - 1;
      if (minVal < startVal || maxVal > endVal) continue;
      const isJokerSlots = [];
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
        dist: Math.abs(leadingJokers - preferLeadingJokers)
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
  static isValidSequence(cards) {
    if (!cards || cards.length < GameRulesConfig.SEQUENCE_SIZE) {
      return {
        isValid: false,
        reason: `Una Escalera necesita al menos ${GameRulesConfig.SEQUENCE_SIZE} cartas consecutivas.`
      };
    }
    if (cards.length > 12) {
      return {
        isValid: false,
        reason: "Una Escalera no puede superar las 12 cartas (del 1 al 12)."
      };
    }
    const naturalCards = cards.filter((c) => !c.isJoker);
    if (naturalCards.length === 0) {
      return {
        isValid: false,
        reason: "Una Escalera debe tener cartas naturales para definir el palo."
      };
    }
    const targetSuit = naturalCards[0].suit;
    for (const card of naturalCards) {
      if (card.suit !== targetSuit) {
        return {
          isValid: false,
          reason: `Todas las cartas deben ser del mismo palo (${targetSuit}). Se encontr\xF3 ${card.suit}.`
        };
      }
    }
    const naturalValues = naturalCards.map((c) => c.value).sort((a, b) => a - b);
    for (let i = 0; i < naturalValues.length - 1; i++) {
      if (naturalValues[i] === naturalValues[i + 1]) {
        return {
          isValid: false,
          reason: "Una Escalera no puede tener cartas repetidas."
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
        reason: "Las cartas no son consecutivas o hay demasiados huecos para los comodines."
      };
    }
    const gaps = span - naturalValues.length;
    if (gaps > jokerCount) {
      return {
        isValid: false,
        reason: "Los comodines no son suficientes para cubrir los huecos de la escalera."
      };
    }
    const remainingJokers = jokerCount - gaps;
    const minPossibleStart = Math.max(1, minVal - remainingJokers);
    const maxPossibleEnd = Math.min(12, maxVal + remainingJokers);
    const maxPossibleLength = maxPossibleEnd - minPossibleStart + 1;
    if (cards.length > maxPossibleLength) {
      return {
        isValid: false,
        reason: "La escalera excede el l\xEDmite de 12 o no cabe en el rango num\xE9rico."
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
        reason: jokerCount >= 2 ? "En una escalera con dos comodines, estos deben quedar separados en tramos de al menos 4 cartas (m\xE1ximo 1 comod\xEDn por tramo)." : "No se pudo formar una escalera v\xE1lida con los comodines disponibles."
      };
    }
    return {
      isValid: true,
      type: "sequence",
      nominalSuit: targetSuit
    };
  }
  /**
   * Validates whether a single combination is either a valid Juego or valid Escalera.
   */
  static validateCombination(cards, allowDuplicateSuits = false) {
    const gameRes = this.isValidGame(cards, allowDuplicateSuits);
    if (gameRes.isValid) return gameRes;
    const seqRes = this.isValidSequence(cards);
    if (seqRes.isValid) return seqRes;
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
  static canAddToGame(game, card, allowDuplicateSuits = false) {
    if (game.type !== "game") {
      return { canAdd: false, reason: "La combinaci\xF3n no es un Juego." };
    }
    const maxGameSize = allowDuplicateSuits ? 9 : GameRulesConfig.MAX_GAME_SIZE;
    if (game.cards.length >= maxGameSize) {
      return {
        canAdd: false,
        reason: `El Juego ya alcanz\xF3 el l\xEDmite m\xE1ximo de ${maxGameSize} cartas.`
      };
    }
    if (card.isJoker) {
      const existingJokers = game.cards.filter((c) => c.isJoker).length;
      if (existingJokers >= GameRulesConfig.MAX_JOKERS_PER_GAME) {
        return {
          canAdd: false,
          reason: "El Juego ya tiene un comod\xEDn. No se permite agregar un segundo comod\xEDn (solamente en escaleras)."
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
        reason: `La carta debe ser un ${gameValue} para este Juego.`
      };
    }
    if (!allowDuplicateSuits) {
      const naturalSuits = new Set(naturalCards.map((c) => c.suit));
      if (naturalSuits.has(card.suit)) {
        return {
          canAdd: false,
          reason: `El palo ${card.suit} ya est\xE1 presente de forma natural en este Juego.`
        };
      }
    }
    return { canAdd: true };
  }
  /**
   * Determines the resolved values of an Escalera on table, strictly honoring
   * any locked `representedValues` so placed Jokers never move or get replaced.
   */
  static resolveSequenceDetails(sequence) {
    const cards = sequence.cards;
    const naturalCards = cards.filter((c) => !c.isJoker);
    const suit = naturalCards.length > 0 ? naturalCards[0].suit : "oros";
    const sorted = this.sortCardsForDisplay(cards, "sequence", sequence.representedValues);
    const repMap = this.getRepresentedValuesMap(sorted, "sequence", sequence.representedValues);
    const occupiedValues = /* @__PURE__ */ new Set();
    const jokerOccupiedValues = /* @__PURE__ */ new Set();
    let minVal = 12;
    let maxVal = 1;
    if (sorted.length > 0) {
      sorted.forEach((card, idx) => {
        const val = repMap.get(card.id) ?? idx + 1;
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
      repMap
    };
  }
  /**
   * Builds a locked `representedValues` map for a table combination.
   * Existing entries are preserved untouched so Jokers never shift position.
   */
  static buildRepresentedValues(cards, type, existing) {
    const result = {};
    if (!cards || cards.length === 0) return result;
    if (type === "game") {
      const natural2 = cards.find((c) => !c.isJoker);
      const nominalValue = natural2 ? natural2.value : cards[0].value;
      for (const c of cards) {
        result[c.id] = existing?.[c.id] ?? { value: nominalValue, suit: c.suit };
      }
      return result;
    }
    const natural = cards.find((c) => !c.isJoker);
    const suit = natural ? natural.suit : "oros";
    const repMap = this.getRepresentedValuesMap(cards, "sequence", existing);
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
  static canAddToSequence(sequence, card, preferredPosition) {
    if (sequence.type !== "sequence") {
      return { canAdd: false, reason: "La combinaci\xF3n no es una Escalera." };
    }
    if (sequence.cards.length >= 12) {
      return { canAdd: false, reason: "La Escalera ya alcanz\xF3 el l\xEDmite m\xE1ximo de 12 cartas (1 al 12)." };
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
      jokerOccupiedValues
    } = this.resolveSequenceDetails(sequence);
    const existingSlots = [];
    for (let v = minVal; v <= maxVal; v++) {
      existingSlots.push(jokerOccupiedValues.has(v));
    }
    const checkPartitionForAddition = (pos, isAddedJoker) => {
      const candidateSlots = pos === "start" ? [isAddedJoker, ...existingSlots] : [...existingSlots, isAddedJoker];
      const totalJokers = candidateSlots.reduce((acc, s) => acc + (s ? 1 : 0), 0);
      if (totalJokers <= 1) return true;
      return this.canPartitionSlotsWithSingleJokerPerMeld(candidateSlots);
    };
    if (card.isJoker) {
      if (!canAddHigh && !canAddLow) {
        return { canAdd: false, reason: "La Escalera ya cubre de 1 a 12." };
      }
      const canStart = Boolean(canAddLow && nextLowValue !== null && checkPartitionForAddition("start", true));
      const canEnd = Boolean(canAddHigh && nextHighValue !== null && checkPartitionForAddition("end", true));
      if (preferredPosition === "start" && canStart && nextLowValue !== null) {
        return {
          canAdd: true,
          position: "start",
          assignedValue: nextLowValue,
          canAddStart: canStart,
          canAddEnd: canEnd,
          startValue: nextLowValue,
          endValue: canEnd ? nextHighValue : null
        };
      }
      if (preferredPosition === "end" && canEnd && nextHighValue !== null) {
        return {
          canAdd: true,
          position: "end",
          assignedValue: nextHighValue,
          canAddStart: canStart,
          canAddEnd: canEnd,
          startValue: canStart ? nextLowValue : null,
          endValue: nextHighValue
        };
      }
      if (canEnd && nextHighValue !== null) {
        return {
          canAdd: true,
          position: "end",
          assignedValue: nextHighValue,
          canAddStart: canStart,
          canAddEnd: canEnd,
          startValue: canStart ? nextLowValue : null,
          endValue: nextHighValue
        };
      }
      if (canStart && nextLowValue !== null) {
        return {
          canAdd: true,
          position: "start",
          assignedValue: nextLowValue,
          canAddStart: canStart,
          canAddEnd: canEnd,
          startValue: nextLowValue,
          endValue: canEnd ? nextHighValue : null
        };
      }
      return {
        canAdd: false,
        reason: "No se puede sumar otro comod\xEDn aqu\xED: los comodines deben quedar separados en tramos de al menos 4 cartas."
      };
    }
    if (card.suit !== suit) {
      return {
        canAdd: false,
        reason: `La carta debe ser del palo ${suit} para esta Escalera.`
      };
    }
    if (jokerOccupiedValues.has(card.value)) {
      return {
        canAdd: false,
        reason: `El comod\xEDn ya ocupa la posici\xF3n ${card.value} y no se puede mover ni reemplazar.`
      };
    }
    if (occupiedValues.has(card.value)) {
      return {
        canAdd: false,
        reason: `El ${card.value} de ${suit} ya est\xE1 en esta Escalera.`
      };
    }
    if (nextLowValue !== null && card.value === nextLowValue) {
      return { canAdd: true, position: "start", assignedValue: nextLowValue };
    }
    if (nextHighValue !== null && card.value === nextHighValue) {
      return { canAdd: true, position: "end", assignedValue: nextHighValue };
    }
    const neededParts = [];
    if (nextLowValue !== null) neededParts.push(`${nextLowValue}`);
    if (nextHighValue !== null) neededParts.push(`${nextHighValue}`);
    const neededText = neededParts.length > 0 ? neededParts.join(" o ") : "ninguna";
    return {
      canAdd: false,
      reason: `Para esta Escalera (${minVal}-${maxVal} de ${suit}), se necesita un ${neededText}. El comod\xEDn no se puede mover.`
    };
  }
  /**
   * Safely adds a validated card to a table combination while preserving all
   * previously locked positions in `representedValues`.
   */
  static applyCardToCombination(combo, card, allowDuplicateSuits = false, preferredPosition) {
    if (combo.type === "game") {
      const check2 = this.canAddToGame(combo, card, allowDuplicateSuits);
      if (!check2.canAdd) return null;
      const lockedRep2 = this.buildRepresentedValues(combo.cards, "game", combo.representedValues);
      const natural = combo.cards.find((c) => !c.isJoker);
      const nominalValue = natural ? natural.value : card.value;
      const nextRep2 = {
        ...lockedRep2,
        [card.id]: { value: nominalValue, suit: card.suit }
      };
      const updatedCards2 = this.sortCardsForDisplay([...combo.cards, card], "game", nextRep2);
      return { cards: updatedCards2, representedValues: nextRep2 };
    }
    const check = this.canAddToSequence(combo, card, preferredPosition);
    if (!check.canAdd || !check.position || check.assignedValue === void 0) return null;
    const { suit } = this.resolveSequenceDetails(combo);
    const lockedRep = this.buildRepresentedValues(combo.cards, "sequence", combo.representedValues);
    const nextRep = {
      ...lockedRep,
      [card.id]: { value: check.assignedValue, suit: card.isJoker ? suit : card.suit }
    };
    const nextCards = check.position === "start" ? [card, ...combo.cards] : [...combo.cards, card];
    const updatedCards = this.sortCardsForDisplay(nextCards, "sequence", nextRep);
    return { cards: updatedCards, representedValues: nextRep };
  }
  /**
   * Validates if a group of proposed combinations satisfies the round's objective.
   * E.g. for EE: exactly 2 valid sequences (can be same suit!).
   * E.g. for JJE: 2 valid games and 1 valid sequence.
   * All cards used across combinations must be distinct.
   */
  static isValidRoundObjective(proposedCombinations, roundNumber, allowDuplicateSuits = false) {
    const objective = getRoundObjective(roundNumber);
    if (!proposedCombinations || proposedCombinations.length === 0) {
      return { isValid: false, reason: "No se han seleccionado combinaciones." };
    }
    const usedCardIds = /* @__PURE__ */ new Set();
    for (const comb of proposedCombinations) {
      for (const card of comb.cards) {
        if (usedCardIds.has(card.id)) {
          return { isValid: false, reason: "Una misma carta no puede utilizarse en dos combinaciones." };
        }
        usedCardIds.add(card.id);
      }
    }
    let gameCount = 0;
    let sequenceCount = 0;
    for (let i = 0; i < proposedCombinations.length; i++) {
      const comb = proposedCombinations[i];
      if (comb.type === "game") {
        const res = this.isValidGame(comb.cards, allowDuplicateSuits);
        if (!res.isValid) {
          return {
            isValid: false,
            reason: `Combinaci\xF3n #${i + 1} (Juego) inv\xE1lida: ${res.reason}`
          };
        }
        gameCount++;
      } else if (comb.type === "sequence") {
        const res = this.isValidSequence(comb.cards);
        if (!res.isValid) {
          return {
            isValid: false,
            reason: `Combinaci\xF3n #${i + 1} (Escalera) inv\xE1lida: ${res.reason}`
          };
        }
        sequenceCount++;
      }
    }
    if (gameCount !== objective.gamesRequired || sequenceCount !== objective.sequencesRequired) {
      return {
        isValid: false,
        reason: `El objetivo de la Ronda ${roundNumber} (${objective.code}) requiere ${objective.gamesRequired} Juegos y ${objective.sequencesRequired} Escaleras. Tienes ${gameCount} Juegos y ${sequenceCount} Escaleras.`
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
  static sortCardsForDisplay(cards, type, representedValues) {
    if (type === "game") {
      const natural2 = cards.filter((c) => !c.isJoker);
      const jokers2 = cards.filter((c) => c.isJoker);
      return [...natural2, ...jokers2];
    }
    if (representedValues && cards.some((c) => representedValues[c.id] !== void 0)) {
      return [...cards].sort((a, b) => {
        const valA = representedValues[a.id]?.value ?? (a.isJoker ? 99 : a.value);
        const valB = representedValues[b.id]?.value ?? (b.isJoker ? 99 : b.value);
        return valA - valB;
      });
    }
    const natural = cards.filter((c) => !c.isJoker).sort((a, b) => a.value - b.value);
    const jokers = [...cards.filter((c) => c.isJoker)];
    if (natural.length === 0) return cards;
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
      const natMap2 = /* @__PURE__ */ new Map();
      natural.forEach((c) => natMap2.set(c.value, c));
      const result = [];
      for (let i = 0; i < isJokerSlots.length; i++) {
        const val = startVal + i;
        if (natMap2.has(val) && !isJokerSlots[i]) {
          result.push(natMap2.get(val));
        } else if (jokers.length > 0) {
          result.push(jokers.shift());
        }
      }
      if (jokers.length > 0) {
        result.push(...jokers);
      }
      return result;
    }
    const minNat = natural[0].value;
    const maxNat = natural[natural.length - 1].value;
    const natMap = /* @__PURE__ */ new Map();
    natural.forEach((c) => natMap.set(c.value, c));
    const middleCards = [];
    for (let v = minNat; v <= maxNat; v++) {
      if (natMap.has(v)) {
        middleCards.push(natMap.get(v));
      } else if (jokers.length > 0) {
        middleCards.push(jokers.shift());
      }
    }
    const leadingJokers = [];
    const trailingJokers = [];
    let currentStart = minNat;
    let currentEnd = maxNat;
    while (jokers.length > 0) {
      const j = jokers.shift();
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
  static getRepresentedValuesMap(cards, type, representedValues) {
    const map = /* @__PURE__ */ new Map();
    if (!cards || cards.length === 0) return map;
    if (type === "game") {
      const natural = cards.find((c) => !c.isJoker);
      const val = natural ? natural.value : cards[0].value;
      for (const c of cards) {
        map.set(c.id, representedValues?.[c.id]?.value ?? val);
      }
      return map;
    }
    if (representedValues && cards.some((c) => representedValues[c.id] !== void 0)) {
      const sorted2 = this.sortCardsForDisplay(cards, "sequence", representedValues);
      let minLocked = 12;
      let maxLocked = 1;
      let hasLocked = false;
      for (const c of sorted2) {
        const locked = representedValues[c.id];
        if (locked !== void 0) {
          map.set(c.id, locked.value);
          if (locked.value < minLocked) minLocked = locked.value;
          if (locked.value > maxLocked) maxLocked = locked.value;
          hasLocked = true;
        }
      }
      if (hasLocked) {
        for (const c of sorted2) {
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
    const sorted = this.sortCardsForDisplay(cards, "sequence");
    const firstNatIdx = sorted.findIndex((c) => !c.isJoker);
    if (firstNatIdx === -1) {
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
  static validateObjectiveSelection(selectedCards, roundNumber, allowDuplicateSuits = false) {
    const objective = getRoundObjective(roundNumber);
    const gamesRequired = objective.gamesRequired;
    const sequencesRequired = objective.sequencesRequired;
    const minCards = gamesRequired * 3 + sequencesRequired * 4;
    if (!selectedCards || selectedCards.length === 0) {
      return { isValid: false, reason: "Ninguna carta seleccionada." };
    }
    if (selectedCards.length < minCards) {
      return {
        isValid: false,
        reason: `Faltan cartas: tienes ${selectedCards.length} de al menos ${minCards} para ${objective.title}.`
      };
    }
    if (gamesRequired === 1 && sequencesRequired === 0) {
      const res = this.isValidGame(selectedCards, allowDuplicateSuits);
      if (res.isValid) {
        return {
          isValid: true,
          combinations: [
            { type: "game", cards: this.sortCardsForDisplay(selectedCards, "game") }
          ]
        };
      }
      return { isValid: false, reason: res.reason };
    }
    if (gamesRequired === 0 && sequencesRequired === 1) {
      const res = this.isValidSequence(selectedCards);
      if (res.isValid) {
        return {
          isValid: true,
          combinations: [
            { type: "sequence", cards: this.sortCardsForDisplay(selectedCards, "sequence") }
          ]
        };
      }
      return { isValid: false, reason: res.reason };
    }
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
          cards: this.sortCardsForDisplay(p.cards, p.type)
        }))
      };
    }
    return {
      isValid: false,
      reason: `Las cartas seleccionadas no forman el objetivo (${objective.title}).`
    };
  }
  static generateSubsetsForGame(firstCard, pool, allowDuplicateSuits = false) {
    const results = [];
    const maxGameSize = allowDuplicateSuits ? 9 : GameRulesConfig.MAX_GAME_SIZE;
    const candidates = pool.filter(
      (c) => c.isJoker || c.value === firstCard.value && (allowDuplicateSuits || c.suit !== firstCard.suit)
    );
    const seenSuits = /* @__PURE__ */ new Set();
    const uniqueCandidates = [];
    for (const c of candidates) {
      if (c.isJoker || allowDuplicateSuits) {
        uniqueCandidates.push(c);
      } else if (!seenSuits.has(c.suit)) {
        seenSuits.add(c.suit);
        uniqueCandidates.push(c);
      }
    }
    const backtrack = (start, current) => {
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
  static generateSubsetsForSequence(firstCard, pool) {
    const results = [];
    const candidates = pool.filter(
      (c) => c.isJoker || c.suit === firstCard.suit && c.value !== firstCard.value
    );
    const seenValues = /* @__PURE__ */ new Set();
    const uniqueCandidates = [];
    for (const c of candidates) {
      if (c.isJoker) {
        uniqueCandidates.push(c);
      } else if (!seenValues.has(c.value)) {
        seenValues.add(c.value);
        uniqueCandidates.push(c);
      }
    }
    const backtrack = (start, current) => {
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
  static findObjectivePartition(cards, gamesRemaining, sequencesRemaining, allowDuplicateSuits = false) {
    if (gamesRemaining === 0 && sequencesRemaining === 0) {
      return cards.length === 0 ? [] : null;
    }
    if (cards.length < gamesRemaining * 3 + sequencesRemaining * 4) {
      return null;
    }
    const sorted = [...cards].sort((a, b) => {
      if (!a.isJoker && b.isJoker) return -1;
      if (a.isJoker && !b.isJoker) return 1;
      return 0;
    });
    const firstCard = sorted[0];
    const pool = sorted.slice(1);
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
          return [{ type: "game", cards: group }, ...sub];
        }
      }
    }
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
          return [{ type: "sequence", cards: group }, ...sub];
        }
      }
    }
    return null;
  }
  /**
   * Helper algorithm to find all valid potential Games in a hand
   */
  static findPossibleGames(hand, allowDuplicateSuits = false) {
    const validGames = [];
    const jokers = hand.filter((c) => c.isJoker);
    const natural = hand.filter((c) => !c.isJoker);
    const byValue = /* @__PURE__ */ new Map();
    for (const card of natural) {
      const group = byValue.get(card.value) || [];
      if (allowDuplicateSuits || !group.some((c) => c.suit === card.suit)) {
        group.push(card);
      }
      byValue.set(card.value, group);
    }
    for (const [, group] of byValue.entries()) {
      if (group.length >= 3) {
        validGames.push([...group.slice(0, 3)]);
        if (group.length >= 4) {
          validGames.push([...group.slice(0, 4)]);
        }
      }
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
  static findPossibleSequences(hand) {
    const validSequences = [];
    const jokers = hand.filter((c) => c.isJoker);
    const natural = hand.filter((c) => !c.isJoker);
    const suits = ["oros", "copas", "espadas", "bastos"];
    for (const suit of suits) {
      const suitCards = natural.filter((c) => c.suit === suit).sort((a, b) => a.value - b.value);
      if (suitCards.length === 0) continue;
      for (let startVal = 1; startVal <= 9; startVal++) {
        const requiredValues = [startVal, startVal + 1, startVal + 2, startVal + 3];
        const matchedCards = [];
        let missingCount = 0;
        for (const val of requiredValues) {
          const match = suitCards.find((c) => c.value === val);
          if (match) {
            matchedCards.push(match);
          } else {
            missingCount++;
          }
        }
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
};

// server.ts
var MIN_ROOM_PLAYERS = 2;
var MAX_ROOM_PLAYERS = 4;
var ROOM_TTL_MS = 6 * 60 * 60 * 1e3;
var TURN_TIME_LIMIT_SECONDS = 60;
var TURN_TIME_LIMIT_MS = TURN_TIME_LIMIT_SECONDS * 1e3;
var ROOMS_SNAPSHOT_PATH = import_path.default.resolve(process.cwd(), ".rooms-cache.json");
var QUICK_REACTIONS = {
  // 10 stickers gratis incluidos
  mate: { emoji: "\u{1F9C9}", label: "\xA1Bien ah\xED!", imageUrl: "/stickers/sticker_mate.webp" },
  fuego: { emoji: "\u{1F525}", label: "\xA1Qu\xE9 jugada!", imageUrl: "/stickers/sticker_fuego.webp" },
  risa: { emoji: "\u{1F602}", label: "\xA1Ja ja!", imageUrl: "/stickers/sticker_risa.webp" },
  uf: { emoji: "\u{1F605}", label: "\xA1Uf, qu\xE9 cerca!", imageUrl: "/stickers/sticker_uf.webp" },
  corona: { emoji: "\u{1F451}", label: "\xA1Campe\xF3n!", imageUrl: "/stickers/sticker_corona.webp" },
  as_oros: { emoji: "\u{1FA99}", label: "\xA1As de Oros!", imageUrl: "/stickers/sticker_as_oros.webp" },
  bravo: { emoji: "\u{1F44F}", label: "\xA1Bravo!", imageUrl: "/stickers/sticker_bravo.webp" },
  pensando: { emoji: "\u{1F914}", label: "Hmm...", imageUrl: "/stickers/sticker_pensando.webp" },
  suerte: { emoji: "\u{1F340}", label: "\xA1Suerte!", imageUrl: "/stickers/sticker_suerte.webp" },
  choca: { emoji: "\u{1F91C}", label: "\xA1Ch\xF3cala!", imageUrl: "/stickers/sticker_choca.webp" },
  // 21 stickers canjeables en la Tienda
  copa_real: { emoji: "\u{1F3C6}", label: "\xA1Salud!", imageUrl: "/stickers/sticker_copa_real.webp" },
  termo_mate: { emoji: "\u{1F9C9}", label: "\xBFUn mate?", imageUrl: "/stickers/sticker_termo_mate.webp" },
  empanada: { emoji: "\u{1F95F}", label: "\xA1Qu\xE9 rico!", imageUrl: "/stickers/sticker_empanada.webp" },
  bombo: { emoji: "\u{1F941}", label: "\xA1Dale ritmo!", imageUrl: "/stickers/sticker_bombo.webp" },
  bandera_sol: { emoji: "\u{1F1E6}\u{1F1F7}", label: "\xA1Vamos!", imageUrl: "/stickers/sticker_bandera_sol.webp" },
  espada_epica: { emoji: "\u2694\uFE0F", label: "\xA1Zas!", imageUrl: "/stickers/sticker_espada_epica.webp" },
  basto_poder: { emoji: "\u{1F33F}", label: "\xA1Toma!", imageUrl: "/stickers/sticker_basto_poder.webp" },
  sota_guino: { emoji: "\u{1F609}", label: "\xA1Ojo!", imageUrl: "/stickers/sticker_sota_guino.webp" },
  reloj_corre: { emoji: "\u23F0", label: "\xA1Dale que se va!", imageUrl: "/stickers/sticker_reloj_corre.webp" },
  ojos_abiertos: { emoji: "\u{1F631}", label: "\xA1No te creo!", imageUrl: "/stickers/sticker_ojos_abiertos.webp" },
  dormido: { emoji: "\u{1F634}", label: "Zzz...", imageUrl: "/stickers/sticker_dormido.webp" },
  aprobado: { emoji: "\u{1F44D}", label: "\xA1Impecable!", imageUrl: "/stickers/sticker_aprobado.webp" },
  corazon_rojo: { emoji: "\u2764\uFE0F", label: "\xA1Grande!", imageUrl: "/stickers/sticker_corazon_rojo.webp" },
  cohete: { emoji: "\u{1F680}", label: "\xA1A volar!", imageUrl: "/stickers/sticker_cohete.webp" },
  rayo_dorado: { emoji: "\u26A1", label: "\xA1Rel\xE1mpago!", imageUrl: "/stickers/sticker_rayo_dorado.webp" },
  rey_lentes: { emoji: "\u{1F60E}", label: "\xA1Crack!", imageUrl: "/stickers/sticker_rey_lentes.webp" },
  sol_guino: { emoji: "\u{1F31E}", label: "\xA1Buen d\xEDa!", imageUrl: "/stickers/sticker_sol_guino.webp" },
  llave_oro: { emoji: "\u{1F512}", label: "\xA1Cerr\xE9!", imageUrl: "/stickers/sticker_llave_oro.webp" },
  diamante: { emoji: "\u{1F48E}", label: "\xA1Joya!", imageUrl: "/stickers/sticker_diamante.webp" },
  diablito: { emoji: "\u{1F608}", label: "\xA1P\xEDcaro!", imageUrl: "/stickers/sticker_diablito.webp" },
  trofeo_oro: { emoji: "\u{1F3C5}", label: "\xA1Invencible!", imageUrl: "/stickers/sticker_trofeo_oro.webp" },
  // Reacciones rápidas de texto
  bien: { emoji: "\u{1F44D}", label: "\xA1Bien!" },
  juguemos: { emoji: "\u{1F0CF}", label: "\xA1Juguemos!" },
  aplauso: { emoji: "\u{1F44F}", label: "\xA1Bravo!" }
};
var rooms = /* @__PURE__ */ new Map();
var persistTimer = null;
function persistRoomsNow() {
  try {
    const cutoff = Date.now() - ROOM_TTL_MS;
    const serialized = Array.from(rooms.values()).filter((r) => (r.updatedAt || r.createdAt) >= cutoff).map((r) => ({
      ...r,
      players: r.players.map(({ ws: _ws, ...rest }) => rest)
    }));
    const tmpPath = `${ROOMS_SNAPSHOT_PATH}.tmp`;
    import_fs.default.writeFileSync(tmpPath, JSON.stringify(serialized), "utf8");
    import_fs.default.renameSync(tmpPath, ROOMS_SNAPSHOT_PATH);
  } catch (err) {
    console.warn("Could not persist multiplayer rooms snapshot:", err);
  }
}
function schedulePersistRooms() {
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    persistRoomsNow();
  }, 150);
  persistTimer.unref?.();
}
function loadPersistedRooms() {
  try {
    if (!import_fs.default.existsSync(ROOMS_SNAPSHOT_PATH)) return;
    const raw = import_fs.default.readFileSync(ROOMS_SNAPSHOT_PATH, "utf8");
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return;
    const cutoff = Date.now() - ROOM_TTL_MS;
    let restored = 0;
    for (const item of parsed) {
      if (!item || typeof item.code !== "string" || !Array.isArray(item.players) || item.players.length === 0 || (item.updatedAt || item.createdAt || 0) < cutoff) {
        continue;
      }
      const maxPlayers = item.maxPlayers === 3 || item.maxPlayers === 4 ? item.maxPlayers : 2;
      rooms.set(item.code, {
        ...item,
        maxPlayers,
        players: item.players.map((p) => ({ ...p, ws: void 0 })),
        roundScoresHistory: Array.isArray(item.roundScoresHistory) ? item.roundScoresHistory : [],
        tableCombinations: Array.isArray(item.tableCombinations) ? item.tableCombinations : [],
        discardPile: Array.isArray(item.discardPile) ? item.discardPile : [],
        deck: Array.isArray(item.deck) ? item.deck : [],
        updatedAt: item.updatedAt || item.createdAt || Date.now()
      });
      restored++;
    }
    if (restored > 0) {
      console.log(`Restored ${restored} persisted multiplayer room(s).`);
    }
  } catch (err) {
    console.warn("Could not load persisted rooms snapshot:", err);
  }
}
loadPersistedRooms();
function createDeck(deckCount = 1) {
  const suits = ["oros", "copas", "espadas", "bastos"];
  const deck = [];
  for (let d = 0; d < deckCount; d++) {
    const suffix = deckCount > 1 ? `_d${d + 1}` : "";
    for (const suit of suits) {
      for (let v = 1; v <= 12; v++) {
        deck.push({
          id: `${suit}_${v}${suffix}`,
          suit,
          value: v,
          isJoker: false
        });
      }
    }
    deck.push({ id: `comodin_1${suffix}`, suit: "comodin", value: 0, isJoker: true, jokerIndex: 1 });
    deck.push({ id: `comodin_2${suffix}`, suit: "comodin", value: 0, isJoker: true, jokerIndex: 2 });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
function getCardLabel(card) {
  if (card.isJoker) return "Comod\xEDn";
  const rank = card.value === 1 ? "As" : card.value === 10 ? "Sota" : card.value === 11 ? "Caballo" : card.value === 12 ? "Rey" : `${card.value}`;
  return `${rank} de ${card.suit}`;
}
function finalizeRound(room, reason, winnerId) {
  const objective = getRoundObjective(room.roundNumber);
  const themes = ["amber", "cyan", "emerald", "purple"];
  const roundPenalties = /* @__PURE__ */ new Map();
  room.players.forEach((p) => {
    const penalty = winnerId && p.id === winnerId ? 0 : p.cards.reduce((sum, c) => sum + (c.isJoker ? 20 : c.value), 0);
    roundPenalties.set(p.id, penalty);
    p.score += penalty;
  });
  const hostPlayer = room.players[0];
  const guestPlayer = room.players[1] || room.players[0];
  const winnerPlayer = winnerId ? room.players.find((p) => p.id === winnerId) : void 0;
  const roundResult = {
    roundNumber: room.roundNumber,
    roundCode: objective.code,
    playerCount: Math.min(4, Math.max(2, room.players.length)),
    playerRoundScore: roundPenalties.get(hostPlayer.id) ?? 0,
    aiRoundScore: roundPenalties.get(guestPlayer.id) ?? 0,
    playerTotalScore: hostPlayer.score,
    aiTotalScore: guestPlayer.score,
    playerRemainingCards: [...hostPlayer.cards],
    aiRemainingCards: [...guestPlayer.cards],
    playersDetails: room.players.map((p, idx) => ({
      id: p.id,
      name: p.name,
      avatar: p.isHost ? "\u{1F451}" : "\u{1F464}",
      isAI: false,
      roundScore: roundPenalties.get(p.id) ?? 0,
      totalScore: p.score,
      remainingCards: [...p.cards],
      theme: themes[idx % themes.length]
    })),
    reason,
    winnerName: winnerPlayer?.name
  };
  room.roundScoresHistory.push(roundResult);
  room.status = room.roundNumber >= 9 ? "game_end" : "round_end";
}
function generateRoomCode() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 5; i++) {
    code += letters.charAt(Math.floor(Math.random() * letters.length));
  }
  return code;
}
function serializeRoomForPlayer(room, player) {
  return {
    code: room.code,
    status: room.status,
    hostId: room.hostId,
    maxPlayers: room.maxPlayers,
    isPublic: Boolean(room.isPublic),
    roundNumber: room.roundNumber,
    currentTurnId: room.currentTurnId,
    turnStep: room.turnStep,
    hasDrawnThisTurn: room.hasDrawnThisTurn,
    turnDeadline: room.status === "playing" ? room.turnDeadline : void 0,
    turnTimeLimitSeconds: TURN_TIME_LIMIT_SECONDS,
    tableCombinations: room.tableCombinations,
    discardPile: room.discardPile,
    deckCount: room.deck.length,
    lastAction: room.lastAction,
    lastActionDescription: room.lastAction?.description,
    lastReaction: room.lastReaction,
    roundScoresHistory: room.roundScoresHistory,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      isHost: p.isHost,
      isReady: p.isReady,
      score: p.score,
      cardCount: p.cards.length,
      hasMelded: p.hasMelded,
      connected: Boolean(p.ws && p.ws.readyState === import_ws.WebSocket.OPEN)
    })),
    myHand: player.cards
  };
}
function broadcastRoomState(room) {
  room.updatedAt = Date.now();
  schedulePersistRooms();
  room.players.forEach((player) => {
    if (player.ws && player.ws.readyState === import_ws.WebSocket.OPEN) {
      player.ws.send(
        JSON.stringify({
          type: "ROOM_UPDATE",
          room: serializeRoomForPlayer(room, player)
        })
      );
    }
  });
}
function startRound(room) {
  const deckCount = room.players.length >= 3 ? 2 : 1;
  const fullDeck = createDeck(deckCount);
  room.tableCombinations = [];
  room.hasDrawnThisTurn = false;
  room.turnStep = "draw";
  room.players.forEach((player) => {
    player.cards = fullDeck.splice(0, 12);
    player.hasMelded = false;
  });
  room.discardPile = [fullDeck.pop()];
  room.deck = fullDeck;
  const starterIdx = (room.roundNumber - 1) % room.players.length;
  room.currentTurnId = room.players[starterIdx].id;
  room.turnDeadline = Date.now() + TURN_TIME_LIMIT_MS;
  room.status = "playing";
  room.lastAction = {
    playerId: room.currentTurnId,
    type: "START_ROUND",
    description: `Ronda ${room.roundNumber} (${getRoundObjective(room.roundNumber).code}) iniciada`
  };
}
function handleRoomTurnTimeout(room) {
  if (room.status !== "playing") return;
  const activeIdx = room.players.findIndex((p) => p.id === room.currentTurnId);
  if (activeIdx === -1) return;
  const activePlayer = room.players[activeIdx];
  if (!room.hasDrawnThisTurn) {
    if (room.deck.length === 0) {
      if (room.discardPile.length > 1) {
        const topCard = room.discardPile.pop();
        const recycled = [...room.discardPile];
        for (let i = recycled.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [recycled[i], recycled[j]] = [recycled[j], recycled[i]];
        }
        room.deck = recycled;
        room.discardPile = [topCard];
      } else {
        room.turnDeadline = void 0;
        room.lastAction = {
          playerId: activePlayer.id,
          type: "DECK_EXHAUSTED",
          description: "Se agot\xF3 el mazo"
        };
        finalizeRound(room, "deck_exhausted");
        broadcastRoomState(room);
        return;
      }
    }
    const drawn = room.deck.pop();
    if (drawn) {
      activePlayer.cards.push(drawn);
      room.hasDrawnThisTurn = true;
    }
  }
  if (activePlayer.cards.length === 0) {
    room.turnDeadline = void 0;
    finalizeRound(room, "player_out", activePlayer.id);
    broadcastRoomState(room);
    return;
  }
  let discardIdx = -1;
  let highestVal = -1;
  activePlayer.cards.forEach((c, idx) => {
    if (!c.isJoker && c.value > highestVal) {
      highestVal = c.value;
      discardIdx = idx;
    }
  });
  if (discardIdx === -1) discardIdx = 0;
  const [discarded] = activePlayer.cards.splice(discardIdx, 1);
  room.discardPile.push(discarded);
  if (activePlayer.cards.length === 0) {
    room.turnDeadline = void 0;
    room.lastAction = {
      playerId: activePlayer.id,
      type: "CUT_WIN",
      description: `${activePlayer.name} cort\xF3 por descarte autom\xE1tico (${getCardLabel(discarded)})`
    };
    finalizeRound(room, "player_out", activePlayer.id);
  } else {
    const nextIdx = (activeIdx + 1) % room.players.length;
    room.currentTurnId = room.players[nextIdx].id;
    room.hasDrawnThisTurn = false;
    room.turnStep = "draw";
    room.turnDeadline = Date.now() + TURN_TIME_LIMIT_MS;
    room.lastAction = {
      playerId: activePlayer.id,
      type: "AUTO_DISCARD",
      description: `${activePlayer.name} \xB7 descarte autom\xE1tico (${getCardLabel(discarded)})`
    };
  }
  broadcastRoomState(room);
}
function executeRoomAction(room, playerId, msg) {
  const player = room.players.find((p) => p.id === playerId);
  if (!player) {
    return { ok: false, error: "Jugador no registrado en esta sala." };
  }
  switch (msg.type) {
    case "START_GAME": {
      if (room.hostId !== playerId) {
        return { ok: false, error: "Solo el anfitri\xF3n puede iniciar la partida." };
      }
      if (room.players.length < 2) {
        return { ok: false, error: "Esper\xE1 a que entre tu rival para empezar." };
      }
      room.players.forEach((p) => {
        p.score = 0;
        p.hasMelded = false;
        p.cards = [];
      });
      room.roundScoresHistory = [];
      room.roundNumber = 1;
      startRound(room);
      broadcastRoomState(room);
      return { ok: true };
    }
    case "REMATCH": {
      if (room.hostId !== playerId) {
        return { ok: false, error: "Solo el anfitri\xF3n puede iniciar la revancha." };
      }
      if (room.players.length < 2) {
        return { ok: false, error: "Se necesitan 2 jugadores en la sala." };
      }
      room.players.forEach((p) => {
        p.score = 0;
        p.hasMelded = false;
        p.cards = [];
      });
      room.roundScoresHistory = [];
      room.roundNumber = 1;
      startRound(room);
      broadcastRoomState(room);
      return { ok: true };
    }
    case "DRAW_CARD": {
      if (room.status !== "playing") {
        return { ok: false, error: "La ronda no est\xE1 activa." };
      }
      if (room.currentTurnId !== playerId || room.hasDrawnThisTurn) {
        return { ok: false, error: "No pod\xE9s robar ahora." };
      }
      const { source } = msg;
      let drawnCard;
      if (source === "deck") {
        if (room.deck.length === 0) {
          room.lastAction = {
            playerId,
            type: "DECK_EXHAUSTED",
            description: "Se agot\xF3 el mazo"
          };
          finalizeRound(room, "deck_exhausted");
          broadcastRoomState(room);
          return { ok: true };
        }
        drawnCard = room.deck.pop();
      } else if (source === "discard") {
        if (room.discardPile.length === 0) {
          return { ok: false, error: "El pozo est\xE1 vac\xEDo." };
        }
        drawnCard = room.discardPile.pop();
      } else {
        return { ok: false, error: "Origen de robo inv\xE1lido." };
      }
      if (!drawnCard) {
        return { ok: false, error: "No se pudo robar carta." };
      }
      player.cards.push(drawnCard);
      room.hasDrawnThisTurn = true;
      room.turnStep = "action";
      room.lastAction = {
        playerId,
        type: "DRAW_CARD",
        description: source === "deck" ? `${player.name} rob\xF3 del mazo` : `${player.name} levant\xF3 ${getCardLabel(drawnCard)} del pozo`
      };
      broadcastRoomState(room);
      return { ok: true };
    }
    case "PLAY_MELD": {
      if (room.status !== "playing") {
        return { ok: false, error: "La ronda no est\xE1 activa." };
      }
      if (room.currentTurnId !== playerId || !room.hasDrawnThisTurn || player.hasMelded) {
        return { ok: false, error: "No pod\xE9s bajar objetivo en este momento." };
      }
      const { combinations } = msg;
      if (!Array.isArray(combinations) || combinations.length === 0) {
        return { ok: false, error: "Seleccion\xE1 las cartas para bajar." };
      }
      const handById = new Map(player.cards.map((c) => [c.id, c]));
      const claimedIds = /* @__PURE__ */ new Set();
      const proposedCombos = [];
      for (const combo of combinations) {
        if (!combo || combo.type !== "game" && combo.type !== "sequence" || !Array.isArray(combo.cards)) {
          return { ok: false, error: "Formato de combinaci\xF3n inv\xE1lido." };
        }
        const realCards = [];
        for (const c of combo.cards) {
          if (!c || typeof c.id !== "string" || claimedIds.has(c.id)) {
            return { ok: false, error: "Cartas inv\xE1lidas o duplicadas en la bajada." };
          }
          const owned = handById.get(c.id);
          if (!owned) {
            return { ok: false, error: "Solo pod\xE9s bajar cartas de tu mano." };
          }
          claimedIds.add(c.id);
          realCards.push(owned);
        }
        proposedCombos.push({ type: combo.type, cards: realCards });
      }
      const allowDuplicates = (room.maxPlayers || 2) > 2;
      const objCheck = CombinationValidator.isValidRoundObjective(
        proposedCombos,
        room.roundNumber,
        allowDuplicates
      );
      if (!objCheck.isValid) {
        return { ok: false, error: objCheck.reason || "La jugada no cumple el objetivo de la ronda." };
      }
      const baseTimestamp = Date.now();
      proposedCombos.forEach((combo, idx) => {
        const sortedCards = CombinationValidator.sortCardsForDisplay(combo.cards, combo.type);
        const representedValues = CombinationValidator.buildRepresentedValues(sortedCards, combo.type);
        room.tableCombinations.push({
          id: `meld_${baseTimestamp}_${idx}`,
          type: combo.type,
          cards: sortedCards,
          owner: player.id,
          roundCreated: room.roundNumber,
          representedValues
        });
      });
      player.cards = player.cards.filter((c) => !claimedIds.has(c.id));
      player.hasMelded = true;
      const obj = getRoundObjective(room.roundNumber);
      room.lastAction = {
        playerId,
        type: "PLAY_MELD",
        description: `${player.name} baj\xF3 ${obj.code} (${obj.title})`
      };
      if (player.cards.length === 0) {
        room.lastAction = {
          playerId,
          type: "CUT_WIN",
          description: `${player.name} cort\xF3 al bajar`
        };
        finalizeRound(room, "player_out", player.id);
      }
      broadcastRoomState(room);
      return { ok: true };
    }
    case "ADD_TO_MELD": {
      if (room.status !== "playing") {
        return { ok: false, error: "La ronda no est\xE1 activa." };
      }
      if (room.currentTurnId !== playerId || !room.hasDrawnThisTurn || !player.hasMelded) {
        return { ok: false, error: "Ten\xE9s que haber bajado tu objetivo para pegar cartas." };
      }
      const { combinationId, card } = msg;
      const preferredPosition = msg.position === "start" || msg.position === "end" ? msg.position : void 0;
      if (!card || typeof card.id !== "string" || typeof combinationId !== "string") {
        return { ok: false, error: "Datos inv\xE1lidos para pegar carta." };
      }
      const ownedCard = player.cards.find((c) => c.id === card.id);
      if (!ownedCard) {
        return { ok: false, error: "Esa carta no est\xE1 en tu mano." };
      }
      const targetIndex = room.tableCombinations.findIndex((c) => c.id === combinationId);
      if (targetIndex === -1) {
        return { ok: false, error: "Juego de mesa no encontrado." };
      }
      const allowDuplicates = room.players.length >= 3;
      const targetMeld = room.tableCombinations[targetIndex];
      const check = targetMeld.type === "game" ? CombinationValidator.canAddToGame(targetMeld, ownedCard, allowDuplicates) : CombinationValidator.canAddToSequence(targetMeld, ownedCard, preferredPosition);
      if (!check.canAdd) {
        return { ok: false, error: check.reason || "Esa carta no encaja en este juego." };
      }
      const applied = CombinationValidator.applyCardToCombination(
        targetMeld,
        ownedCard,
        allowDuplicates,
        preferredPosition
      );
      if (!applied) {
        return { ok: false, error: "No se pudo colocar la carta en la mesa." };
      }
      room.tableCombinations[targetIndex] = {
        ...targetMeld,
        cards: applied.cards,
        representedValues: applied.representedValues
      };
      player.cards = player.cards.filter((c) => c.id !== ownedCard.id);
      room.lastAction = {
        playerId,
        type: "ADD_TO_MELD",
        description: `${player.name} sum\xF3 ${getCardLabel(ownedCard)}`
      };
      if (player.cards.length === 0) {
        room.lastAction = {
          playerId,
          type: "CUT_WIN",
          description: `${player.name} cort\xF3 pegando ${getCardLabel(ownedCard)}`
        };
        finalizeRound(room, "player_out", player.id);
      }
      broadcastRoomState(room);
      return { ok: true };
    }
    case "DISCARD_CARD": {
      if (room.status !== "playing") {
        return { ok: false, error: "La ronda no est\xE1 activa." };
      }
      if (room.currentTurnId !== playerId || !room.hasDrawnThisTurn) {
        return { ok: false, error: "Rob\xE1 una carta antes de descartar." };
      }
      const { cardId } = msg;
      const cardIdx = player.cards.findIndex((c) => c.id === cardId);
      if (cardIdx === -1) {
        return { ok: false, error: "Carta no encontrada en tu mano." };
      }
      const [discarded] = player.cards.splice(cardIdx, 1);
      room.discardPile.push(discarded);
      if (player.cards.length === 0) {
        room.turnDeadline = void 0;
        room.lastAction = {
          playerId,
          type: "CUT_WIN",
          description: `${player.name} cort\xF3 descartando ${getCardLabel(discarded)}`
        };
        finalizeRound(room, "player_out", player.id);
      } else {
        const currentIdx = room.players.findIndex((p) => p.id === playerId);
        const nextIdx = (currentIdx + 1) % room.players.length;
        room.currentTurnId = room.players[nextIdx].id;
        room.hasDrawnThisTurn = false;
        room.turnStep = "draw";
        room.turnDeadline = Date.now() + TURN_TIME_LIMIT_MS;
        room.lastAction = {
          playerId,
          type: "DISCARD_CARD",
          description: `${player.name} tir\xF3 ${getCardLabel(discarded)}`
        };
      }
      broadcastRoomState(room);
      return { ok: true };
    }
    case "NEXT_ROUND": {
      if (room.hostId !== playerId) {
        return { ok: false, error: "Solo el anfitri\xF3n puede avanzar a la siguiente ronda." };
      }
      if (room.status !== "round_end") {
        return { ok: false, error: "La ronda actual todav\xEDa no termin\xF3." };
      }
      if (room.roundNumber < 9) {
        room.roundNumber += 1;
        startRound(room);
        broadcastRoomState(room);
      }
      return { ok: true };
    }
    case "SEND_REACTION": {
      const code = typeof msg.code === "string" ? msg.code.trim() : "";
      const def = QUICK_REACTIONS[code];
      if (!def) {
        return { ok: false, error: "Reacci\xF3n no v\xE1lida." };
      }
      const now = Date.now();
      if (player.lastReactionAt && now - player.lastReactionAt < 1200) {
        return { ok: false, error: "Esper\xE1 un segundo antes de enviar otra reacci\xF3n." };
      }
      player.lastReactionAt = now;
      room.lastReaction = {
        id: `rx_${now}_${Math.random().toString(36).slice(2, 6)}`,
        playerId: player.id,
        playerName: player.name,
        code,
        emoji: def.emoji,
        label: def.label,
        ...def.imageUrl ? { imageUrl: def.imageUrl } : {},
        createdAt: now
      };
      broadcastRoomState(room);
      return { ok: true };
    }
    default:
      return { ok: false, error: "Acci\xF3n desconocida." };
  }
}
async function startServer() {
  const app = (0, import_express.default)();
  const PORT = 3e3;
  const server = import_http.default.createServer(app);
  const turnTimerInterval = setInterval(() => {
    const now = Date.now();
    for (const room of rooms.values()) {
      if (room.status !== "playing") continue;
      if (!room.turnDeadline) {
        room.turnDeadline = now + TURN_TIME_LIMIT_MS;
        continue;
      }
      if (now >= room.turnDeadline) {
        handleRoomTurnTimeout(room);
      }
    }
  }, 1e3);
  turnTimerInterval.unref?.();
  const roomPruneInterval = setInterval(() => {
    const cutoff = Date.now() - ROOM_TTL_MS;
    let changed = false;
    for (const [code, room] of rooms.entries()) {
      const anyConnected = room.players.some((p) => p.ws && p.ws.readyState === import_ws.WebSocket.OPEN);
      if (!anyConnected && (room.updatedAt || room.createdAt) < cutoff) {
        rooms.delete(code);
        changed = true;
      }
    }
    if (changed) schedulePersistRooms();
  }, 15 * 60 * 1e3);
  roomPruneInterval.unref?.();
  app.use(import_express.default.json({ limit: "64kb" }));
  const allowedOrigins = /* @__PURE__ */ new Set([
    "https://localhost",
    "http://localhost",
    "capacitor://localhost",
    ...process.env.APP_URL ? [process.env.APP_URL.replace(/\/+$/, "")] : [],
    ...process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(",").map((o) => o.trim().replace(/\/+$/, "")).filter(Boolean) : []
  ]);
  app.use("/api", (req, res, next) => {
    const origin = req.headers.origin;
    if (origin && (allowedOrigins.has(origin) || origin.startsWith("http://localhost:") || origin.startsWith("https://"))) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");
    }
    if (req.method === "OPTIONS") {
      return res.sendStatus(204);
    }
    next();
  });
  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      activeRooms: rooms.size,
      minPlayersPerRoom: MIN_ROOM_PLAYERS,
      maxPlayersPerRoom: MAX_ROOM_PLAYERS
    });
  });
  app.post("/api/rooms/create", (req, res) => {
    const { playerName, maxPlayers: requestedMax, isPublic: requestedPublic } = req.body || {};
    let code = generateRoomCode();
    while (rooms.has(code)) {
      code = generateRoomCode();
    }
    const parsedMax = Number(requestedMax);
    const maxPlayers = parsedMax === 3 || parsedMax === 4 ? parsedMax : 2;
    const isPublic = Boolean(requestedPublic);
    const cleanName = typeof playerName === "string" && playerName.trim() ? playerName.trim().slice(0, 18) : "Anfitri\xF3n";
    const now = Date.now();
    const hostId = `player_${now}_${Math.random().toString(36).substring(2, 6)}`;
    const newRoom = {
      code,
      status: "lobby",
      hostId,
      maxPlayers,
      isPublic,
      players: [
        {
          id: hostId,
          name: cleanName,
          isHost: true,
          isReady: true,
          score: 0,
          cards: [],
          hasMelded: false
        }
      ],
      roundNumber: 1,
      currentTurnId: hostId,
      turnStep: "draw",
      hasDrawnThisTurn: false,
      deck: [],
      discardPile: [],
      tableCombinations: [],
      roundScoresHistory: [],
      createdAt: now,
      updatedAt: now
    };
    rooms.set(code, newRoom);
    schedulePersistRooms();
    res.json({
      success: true,
      roomCode: code,
      playerId: hostId,
      room: serializeRoomForPlayer(newRoom, newRoom.players[0])
    });
  });
  app.get("/api/rooms/public", (_req, res) => {
    const openRooms = Array.from(rooms.values()).filter(
      (r) => r.isPublic === true && r.status === "lobby" && r.players.length > 0 && r.players.length < r.maxPlayers
    ).sort((a, b) => {
      const aFill = a.players.length / a.maxPlayers;
      const bFill = b.players.length / b.maxPlayers;
      if (bFill !== aFill) return bFill - aFill;
      return b.updatedAt - a.updatedAt;
    }).slice(0, 20).map((r) => ({
      code: r.code,
      hostName: r.players.find((p) => p.isHost)?.name || r.players[0]?.name || "Jugador",
      playerCount: r.players.length,
      maxPlayers: r.maxPlayers,
      createdAt: r.createdAt
    }));
    res.json({ success: true, rooms: openRooms });
  });
  app.post("/api/rooms/quick-match", (req, res) => {
    const { playerName, maxPlayers: requestedMax } = req.body || {};
    const parsedMax = Number(requestedMax);
    const maxPlayers = parsedMax === 3 || parsedMax === 4 ? parsedMax : 2;
    const cleanName = typeof playerName === "string" && playerName.trim() ? playerName.trim().slice(0, 18) : "Jugador";
    const candidates = Array.from(rooms.values()).filter(
      (r) => r.isPublic === true && r.status === "lobby" && r.players.length > 0 && r.players.length < r.maxPlayers
    ).sort((a, b) => {
      const aExact = a.maxPlayers === maxPlayers ? 1 : 0;
      const bExact = b.maxPlayers === maxPlayers ? 1 : 0;
      if (bExact !== aExact) return bExact - aExact;
      return b.updatedAt - a.updatedAt;
    });
    if (candidates.length > 0) {
      const target = candidates[0];
      const playerId = `player_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      const guest = {
        id: playerId,
        name: cleanName,
        isHost: false,
        isReady: true,
        score: 0,
        cards: [],
        hasMelded: false
      };
      target.players.push(guest);
      target.lastAction = {
        playerId,
        type: "PLAYER_JOINED",
        description: `${cleanName} entr\xF3 por b\xFAsqueda r\xE1pida`
      };
      broadcastRoomState(target);
      return res.json({
        success: true,
        matched: true,
        roomCode: target.code,
        playerId,
        room: serializeRoomForPlayer(target, guest)
      });
    }
    let code = generateRoomCode();
    while (rooms.has(code)) {
      code = generateRoomCode();
    }
    const now = Date.now();
    const hostId = `player_${now}_${Math.random().toString(36).substring(2, 6)}`;
    const newRoom = {
      code,
      status: "lobby",
      hostId,
      maxPlayers,
      isPublic: true,
      players: [
        {
          id: hostId,
          name: cleanName,
          isHost: true,
          isReady: true,
          score: 0,
          cards: [],
          hasMelded: false
        }
      ],
      roundNumber: 1,
      currentTurnId: hostId,
      turnStep: "draw",
      hasDrawnThisTurn: false,
      deck: [],
      discardPile: [],
      tableCombinations: [],
      roundScoresHistory: [],
      createdAt: now,
      updatedAt: now
    };
    rooms.set(code, newRoom);
    schedulePersistRooms();
    return res.json({
      success: true,
      matched: false,
      roomCode: code,
      playerId: hostId,
      room: serializeRoomForPlayer(newRoom, newRoom.players[0])
    });
  });
  app.post("/api/rooms/join", (req, res) => {
    const { roomCode, playerName, playerId: returningPlayerId } = req.body || {};
    const cleanCode = (roomCode || "").toUpperCase().trim();
    const room = rooms.get(cleanCode);
    if (!room) {
      return res.status(404).json({ success: false, error: "C\xF3digo de sala no encontrado." });
    }
    if (typeof returningPlayerId === "string" && returningPlayerId.trim()) {
      const existing = room.players.find((p) => p.id === returningPlayerId.trim());
      if (existing) {
        room.lastAction = {
          playerId: existing.id,
          type: "PLAYER_RECONNECTED",
          description: `${existing.name} volvi\xF3 a la mesa`
        };
        broadcastRoomState(room);
        return res.json({
          success: true,
          roomCode: cleanCode,
          playerId: existing.id,
          reconnected: true,
          room: serializeRoomForPlayer(room, existing)
        });
      }
    }
    if (room.status !== "lobby") {
      const normalizedTarget = typeof playerName === "string" ? playerName.trim().toLowerCase() : "";
      if (normalizedTarget) {
        const disconnectedSeat = room.players.find(
          (p) => (!p.ws || p.ws.readyState !== import_ws.WebSocket.OPEN) && p.name.trim().toLowerCase() === normalizedTarget
        );
        if (disconnectedSeat) {
          room.lastAction = {
            playerId: disconnectedSeat.id,
            type: "PLAYER_RECONNECTED",
            description: `${disconnectedSeat.name} volvi\xF3 a la mesa`
          };
          broadcastRoomState(room);
          return res.json({
            success: true,
            roomCode: cleanCode,
            playerId: disconnectedSeat.id,
            reconnected: true,
            room: serializeRoomForPlayer(room, disconnectedSeat)
          });
        }
      }
      return res.status(400).json({ success: false, error: "La partida en esa sala ya comenz\xF3." });
    }
    if (room.players.length >= room.maxPlayers) {
      return res.status(400).json({
        success: false,
        error: `La sala ya est\xE1 completa (${room.maxPlayers} jugadores m\xE1ximo).`
      });
    }
    const cleanName = typeof playerName === "string" && playerName.trim() ? playerName.trim().slice(0, 18) : "Rival";
    const playerId = `player_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const guest = {
      id: playerId,
      name: cleanName,
      isHost: false,
      isReady: true,
      score: 0,
      cards: [],
      hasMelded: false
    };
    room.players.push(guest);
    room.lastAction = {
      playerId,
      type: "PLAYER_JOINED",
      description: `${cleanName} se uni\xF3 a la mesa`
    };
    broadcastRoomState(room);
    res.json({
      success: true,
      roomCode: cleanCode,
      playerId,
      room: serializeRoomForPlayer(room, guest)
    });
  });
  app.get("/api/rooms/:code/state", (req, res) => {
    const cleanCode = (req.params.code || "").toUpperCase().trim();
    const playerId = String(req.query.playerId || "");
    const room = rooms.get(cleanCode);
    if (!room) {
      return res.status(404).json({ success: false, error: "La sala ya no existe." });
    }
    const player = room.players.find((p) => p.id === playerId);
    if (!player) {
      return res.status(403).json({ success: false, error: "Jugador no autorizado en esta sala." });
    }
    res.json({ success: true, room: serializeRoomForPlayer(room, player) });
  });
  app.post("/api/rooms/:code/action", (req, res) => {
    const cleanCode = (req.params.code || "").toUpperCase().trim();
    const { playerId, action } = req.body || {};
    const room = rooms.get(cleanCode);
    if (!room) {
      return res.status(404).json({ success: false, error: "Sala no encontrada." });
    }
    const player = room.players.find((p) => p.id === playerId);
    if (!player) {
      return res.status(403).json({ success: false, error: "Jugador no autorizado." });
    }
    const result = executeRoomAction(room, playerId, action || {});
    if (!result.ok) {
      return res.status(400).json({ success: false, error: result.error });
    }
    res.json({ success: true, room: serializeRoomForPlayer(room, player) });
  });
  app.post("/api/rooms/:code/leave", (req, res) => {
    const cleanCode = (req.params.code || "").toUpperCase().trim();
    const { playerId } = req.body || {};
    const room = rooms.get(cleanCode);
    if (room && typeof playerId === "string") {
      const leaving = room.players.find((p) => p.id === playerId);
      if (leaving) {
        if (leaving.ws && leaving.ws.readyState === import_ws.WebSocket.OPEN) {
          leaving.ws.close();
        }
        if (room.status === "lobby") {
          room.players = room.players.filter((p) => p.id !== playerId);
          if (room.players.length === 0) {
            rooms.delete(cleanCode);
          } else {
            if (room.hostId === playerId) {
              room.hostId = room.players[0].id;
              room.players[0].isHost = true;
            }
            room.lastAction = {
              playerId,
              type: "PLAYER_LEFT",
              description: `${leaving.name} sali\xF3 de la sala`
            };
            broadcastRoomState(room);
          }
        } else {
          leaving.ws = void 0;
          room.lastAction = {
            playerId,
            type: "PLAYER_DISCONNECTED",
            description: `${leaving.name} abandon\xF3 la mesa`
          };
          broadcastRoomState(room);
        }
      }
    }
    res.json({ success: true });
  });
  const wss = new import_ws.WebSocketServer({ server, path: "/ws/multiplayer" });
  wss.on("error", (err) => {
    console.error("Multiplayer WebSocketServer error:", err);
  });
  wss.on("connection", (ws) => {
    let currentRoomCode = null;
    let currentPlayerId = null;
    ws.on("message", (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (msg.type === "JOIN_ROOM") {
          const { roomCode, playerId } = msg;
          const cleanCode = (roomCode || "").toUpperCase().trim();
          const room2 = rooms.get(cleanCode);
          if (!room2) {
            ws.send(JSON.stringify({ type: "ERROR", message: "Sala no encontrada" }));
            return;
          }
          const player = room2.players.find((p) => p.id === playerId);
          if (!player) {
            ws.send(JSON.stringify({ type: "ERROR", message: "Jugador no registrado en esta sala" }));
            return;
          }
          currentRoomCode = cleanCode;
          currentPlayerId = playerId;
          player.ws = ws;
          broadcastRoomState(room2);
          return;
        }
        if (!currentRoomCode || !currentPlayerId) return;
        const room = rooms.get(currentRoomCode);
        if (!room) {
          ws.send(JSON.stringify({ type: "ERROR", message: "La sala expir\xF3." }));
          return;
        }
        const result = executeRoomAction(room, currentPlayerId, msg);
        if (!result.ok && result.error) {
          ws.send(JSON.stringify({ type: "ERROR", message: result.error }));
        }
      } catch (err) {
        console.error("Error handling WS message:", err);
      }
    });
    ws.on("close", () => {
      if (currentRoomCode && currentPlayerId) {
        const room = rooms.get(currentRoomCode);
        if (room) {
          const player = room.players.find((p) => p.id === currentPlayerId);
          if (player && player.ws === ws) {
            player.ws = void 0;
            broadcastRoomState(room);
          }
        }
      }
    });
  });
  if (process.env.NODE_ENV !== "production") {
    const vite = await (0, import_vite.createServer)({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false
      },
      appType: "spa"
    });
    app.get("/@vite/client", async (_req, res, next) => {
      try {
        const result = await vite.transformRequest("/@vite/client");
        if (!result) return next();
        const patched = result.code.replace(
          "transport.connect(createHMRHandler(handleMessage));",
          "/* HMR WebSocket disabled in middleware mode */"
        ).replace('throw new Error("send was called before connect");', "return;").replace('throw new Error("invoke was called before connect");', "return;");
        res.setHeader("Content-Type", "application/javascript");
        res.setHeader("Cache-Control", "no-cache");
        res.send(patched);
      } catch {
        next();
      }
    });
    app.use(vite.middlewares);
  } else {
    const distPath = import_path.default.join(process.cwd(), "dist");
    app.use(
      import_express.default.static(distPath, {
        maxAge: "1y",
        immutable: true,
        setHeaders: (res, filePath) => {
          if (filePath.endsWith("index.html") || filePath.endsWith("sw.js") || filePath.endsWith("manifest.webmanifest") || filePath.endsWith("registerSW.js") || filePath.endsWith("qr-escalera-real.png")) {
            res.setHeader("Cache-Control", "no-cache, max-age=0, must-revalidate");
          }
        }
      })
    );
    app.get("*", (_req, res) => {
      res.setHeader("Cache-Control", "no-cache, max-age=0, must-revalidate");
      res.sendFile(import_path.default.join(distPath, "index.html"));
    });
  }
  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      console.error(`Port ${PORT} is already in use.`);
      process.exit(1);
    } else {
      console.error("Server error:", err);
    }
  });
  const cleanup = () => {
    try {
      clearInterval(roomPruneInterval);
      if (persistTimer) {
        clearTimeout(persistTimer);
        persistTimer = null;
      }
      persistRoomsNow();
      wss.close();
      server.closeAllConnections?.();
      server.close(() => process.exit(0));
      setTimeout(() => process.exit(0), 2e3).unref?.();
    } catch {
      process.exit(0);
    }
  };
  process.on("SIGTERM", cleanup);
  process.on("SIGINT", cleanup);
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server & WebSockets running on http://0.0.0.0:${PORT}`);
  });
}
startServer();
//# sourceMappingURL=server.cjs.map
