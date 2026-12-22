import { Card, Suit } from '../types';
import { GameRulesConfig } from '../config/GameRulesConfig';

export class DeckManager {
  /**
   * Creates a full standard 50-card Spanish deck:
   * 4 suits (Oros, Copas, Espadas, Bastos) x 12 cards (1 to 12) = 48 cards
   * + 2 Comodines (Jokers) = 50 cards total
   */
  static createFullDeck(): Card[] {
    const suits: Suit[] = ['oros', 'copas', 'espadas', 'bastos'];
    const deck: Card[] = [];

    // Regular cards 1 to 12 for each suit
    for (const suit of suits) {
      for (let val = 1; val <= 12; val++) {
        deck.push({
          id: `${suit}_${val}`,
          suit,
          value: val,
          isJoker: false,
        });
      }
    }

    // Add 2 Jokers (Comodines)
    deck.push({
      id: 'comodin_1',
      suit: 'comodin',
      value: 0,
      isJoker: true,
      jokerIndex: 1,
    });

    deck.push({
      id: 'comodin_2',
      suit: 'comodin',
      value: 0,
      isJoker: true,
      jokerIndex: 2,
    });

    return deck;
  }

  /**
   * Creates a double standard Spanish deck (100 cards):
   * 2 x (4 suits x 12 cards = 48 cards + 2 Jokers = 50 cards) = 100 cards total.
   * Standard for 3 and 4 players.
   */
  static createDoubleDeck(): Card[] {
    const suits: Suit[] = ['oros', 'copas', 'espadas', 'bastos'];
    const deck: Card[] = [];

    for (let d = 1; d <= 2; d++) {
      for (const suit of suits) {
        for (let val = 1; val <= 12; val++) {
          deck.push({
            id: `${suit}_${val}_d${d}`,
            suit,
            value: val,
            isJoker: false,
            deckIndex: d,
          });
        }
      }

      deck.push({
        id: `comodin_1_d${d}`,
        suit: 'comodin',
        value: 0,
        isJoker: true,
        jokerIndex: 1,
        deckIndex: d,
      });

      deck.push({
        id: `comodin_2_d${d}`,
        suit: 'comodin',
        value: 0,
        isJoker: true,
        jokerIndex: 2,
        deckIndex: d,
      });
    }

    return deck;
  }

  /**
   * Shuffles an array of cards using Fisher-Yates algorithm
   */
  static shuffleDeck(cards: Card[]): Card[] {
    const shuffled = [...cards];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  /**
   * Deals initial round state:
   * 12 cards to player, 12 to AI, 1 card to discard pile, rest to draw pile
   */
  static dealNewRound(): {
    playerHand: Card[];
    aiHand: Card[];
    deck: Card[];
    discardPile: Card[];
  } {
    const fullDeck = this.shuffleDeck(this.createFullDeck());
    const handSize = GameRulesConfig.INITIAL_HAND_SIZE; // 12

    const playerHand = fullDeck.slice(0, handSize);
    const aiHand = fullDeck.slice(handSize, handSize * 2);
    const discardPile = [fullDeck[handSize * 2]];
    const deck = fullDeck.slice(handSize * 2 + 1);

    return {
      playerHand,
      aiHand,
      deck,
      discardPile,
    };
  }

  /**
   * Deals initial round state for 2, 3, or 4 players.
   * If playerCount >= 3, automatically uses double deck (100 cards).
   */
  static dealNewRoundMulti(playerCount: 2 | 3 | 4 = 2): {
    hands: Card[][];
    deck: Card[];
    discardPile: Card[];
    deckCount: number;
    totalCards: number;
  } {
    const isDouble = playerCount >= 3;
    const rawDeck = isDouble ? this.createDoubleDeck() : this.createFullDeck();
    const fullDeck = this.shuffleDeck(rawDeck);
    const handSize = GameRulesConfig.INITIAL_HAND_SIZE; // 12

    const hands: Card[][] = [];
    for (let i = 0; i < playerCount; i++) {
      hands.push(fullDeck.slice(i * handSize, (i + 1) * handSize));
    }

    const discardStartIndex = playerCount * handSize;
    const discardPile = [fullDeck[discardStartIndex]];
    const deck = fullDeck.slice(discardStartIndex + 1);

    return {
      hands,
      deck,
      discardPile,
      deckCount: isDouble ? 2 : 1,
      totalCards: fullDeck.length,
    };
  }

  /**
   * Checks if deck has no more cards
   */
  static isDeckExhausted(deck: Card[]): boolean {
    return !deck || deck.length === 0;
  }

  /**
   * Calculates hand points:
   * 1-12 = their numeric value
   * Joker = 20 points
   */
  static calculateHandScore(cards: Card[]): number {
    return cards.reduce((sum, card) => {
      if (card.isJoker) {
        return sum + GameRulesConfig.JOKER_POINT_VALUE;
      }
      return sum + card.value;
    }, 0);
  }

  /**
   * Sorts cards by suit then value
   */
  static sortBySuit(cards: Card[]): Card[] {
    const suitOrder: Record<Suit, number> = {
      oros: 1,
      copas: 2,
      espadas: 3,
      bastos: 4,
      comodin: 5,
    };

    return [...cards].sort((a, b) => {
      if (suitOrder[a.suit] !== suitOrder[b.suit]) {
        return suitOrder[a.suit] - suitOrder[b.suit];
      }
      return a.value - b.value;
    });
  }

  /**
   * Sorts cards by value then suit
   */
  static sortByValue(cards: Card[]): Card[] {
    const suitOrder: Record<Suit, number> = {
      oros: 1,
      copas: 2,
      espadas: 3,
      bastos: 4,
      comodin: 5,
    };

    return [...cards].sort((a, b) => {
      if (a.isJoker && !b.isJoker) return 1;
      if (!a.isJoker && b.isJoker) return -1;
      if (a.value !== b.value) {
        return a.value - b.value;
      }
      return suitOrder[a.suit] - suitOrder[b.suit];
    });
  }

  /**
   * Automatically groups combinations (Juegos & Escaleras) to the front of the hand
   */
  static autoGroupCombos(cards: Card[]): Card[] {
    const hand = [...cards];
    // Group natural cards by value to find sets
    const valueMap = new Map<number, Card[]>();
    const jokers = hand.filter((c) => c.isJoker);
    const nonJokers = hand.filter((c) => !c.isJoker);

    nonJokers.forEach((c) => {
      const list = valueMap.get(c.value) || [];
      list.push(c);
      valueMap.set(c.value, list);
    });

    const groupedIds = new Set<string>();
    const groupedCards: Card[] = [];

    // 1. First extract trios / sets (3 or 4 of a kind)
    for (const [, list] of valueMap.entries()) {
      if (list.length >= 3) {
        list.forEach((c) => {
          groupedIds.add(c.id);
          groupedCards.push(c);
        });
      }
    }

    // 2. Extract sequences of 3+ consecutive same suit
    const suits: Suit[] = ['oros', 'copas', 'espadas', 'bastos'];
    suits.forEach((s) => {
      const suitCards = nonJokers
        .filter((c) => c.suit === s && !groupedIds.has(c.id))
        .sort((a, b) => a.value - b.value);

      if (suitCards.length >= 3) {
        let currentRun: Card[] = [suitCards[0]];
        for (let i = 1; i < suitCards.length; i++) {
          if (suitCards[i].value === currentRun[currentRun.length - 1].value + 1) {
            currentRun.push(suitCards[i]);
          } else {
            if (currentRun.length >= 3) {
              currentRun.forEach((c) => {
                groupedIds.add(c.id);
                groupedCards.push(c);
              });
            }
            currentRun = [suitCards[i]];
          }
        }
        if (currentRun.length >= 3) {
          currentRun.forEach((c) => {
            groupedIds.add(c.id);
            groupedCards.push(c);
          });
        }
      }
    });

    // 3. Collect remaining ungrouped cards and sort them by suit & value
    const remaining = nonJokers.filter((c) => !groupedIds.has(c.id));
    const sortedRemaining = this.sortBySuit(remaining);

    return [...groupedCards, ...jokers, ...sortedRemaining];
  }
}
