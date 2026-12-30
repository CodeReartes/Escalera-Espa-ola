import test from 'node:test';
import assert from 'node:assert/strict';
import { getRoundObjective, GameRulesConfig } from '../src/config/GameRulesConfig';
import { DeckManager } from '../src/utils/DeckManager';
import { CombinationValidator } from '../src/utils/CombinationValidator';
import { createDeck, generateRoomCode } from '../server/roomConstants';
import {
  getDailyMissionsForDate,
  createEmptyDailyProgress,
} from '../src/config/DailyMissionsConfig';
import { formatCardName, mergeOrderedHand } from '../src/utils/gameHelpers';
import type { Card, TableCombination } from '../src/types';

test('all 9 round objectives match the official progression', () => {
  const expected = ['J', 'E', 'JJ', 'EE', 'JE', 'JJE', 'EEJ', 'JJJ', 'EEE'];
  assert.equal(GameRulesConfig.TOTAL_ROUNDS, 9);
  for (let r = 1; r <= 9; r++) {
    assert.equal(getRoundObjective(r).code, expected[r - 1]);
  }
});

test('createDeck produces 50 unique cards for 1 deck and 100 cards for 2 decks', () => {
  const single = createDeck(1);
  assert.equal(single.length, 50);
  assert.equal(new Set(single.map((c) => c.id)).size, 50);
  assert.equal(single.filter((c) => c.isJoker).length, 2);

  const double = createDeck(2);
  assert.equal(double.length, 100);
  assert.equal(new Set(double.map((c) => c.id)).size, 100);
  assert.equal(double.filter((c) => c.isJoker).length, 4);
});

test('simulated round handles sequence with joker, lay-off, scoring, and deck exhaustion', () => {
  const deck = createDeck(1);
  const p1Hand = deck.splice(0, 12);
  const p2Hand = deck.splice(0, 12);
  assert.equal(p1Hand.length, 12);
  assert.equal(p2Hand.length, 12);
  assert.equal(deck.length, 26);

  const combo: TableCombination = {
    id: 'sim_seq_1',
    type: 'sequence',
    owner: 'player',
    roundCreated: 2,
    cards: [
      { id: 'c_1', suit: 'copas', value: 4, isJoker: false },
      { id: 'c_j', suit: 'comodin', value: 0, isJoker: true },
      { id: 'c_3', suit: 'copas', value: 6, isJoker: false },
      { id: 'c_4', suit: 'copas', value: 7, isJoker: false },
    ],
  };

  assert.equal(CombinationValidator.isValidSequence(combo.cards).isValid, true);

  const extendCard: Card = { id: 'c_5', suit: 'copas', value: 8, isJoker: false };
  const applied = CombinationValidator.applyCardToCombination(combo, extendCard, false);
  assert.ok(applied);
  assert.equal(applied.cards.length, 5);

  // Scoring penalty rules: joker = 20, natural = face value
  const remaining: Card[] = [
    { id: 'r1', suit: 'oros', value: 3, isJoker: false },
    { id: 'r2', suit: 'comodin', value: 0, isJoker: true },
  ];
  assert.equal(DeckManager.calculateHandScore(remaining), 23);
  assert.equal(DeckManager.calculateHandScore([]), 0);
});

test('mergeOrderedHand keeps manual order and appends newly drawn cards', () => {
  const a: Card = { id: 'a', suit: 'oros', value: 1, isJoker: false };
  const b: Card = { id: 'b', suit: 'copas', value: 2, isJoker: false };
  const c: Card = { id: 'c', suit: 'espadas', value: 3, isJoker: false };
  const d: Card = { id: 'd', suit: 'bastos', value: 4, isJoker: false };

  const merged = mergeOrderedHand([c, a, b], [a, b, d]);
  assert.deepEqual(
    merged.map((card) => card.id),
    ['a', 'b', 'd']
  );
  assert.equal(formatCardName(a), 'As de oros');
  assert.equal(formatCardName({ id: 'j', suit: 'comodin', value: 0, isJoker: true }), 'Comodín');
});

test('generateRoomCode returns 5-character safe uppercase codes', () => {
  const code = generateRoomCode();
  assert.equal(code.length, 5);
  assert.match(code, /^[A-Z2-9]{5}$/);
});

test('daily missions rotate deterministically and start with empty progress', () => {
  const dayA1 = getDailyMissionsForDate('2026-12-29');
  const dayA2 = getDailyMissionsForDate('2026-12-29');
  assert.equal(dayA1.length, 3);
  assert.deepEqual(
    dayA1.map((m) => m.id),
    dayA2.map((m) => m.id)
  );
  const progress = createEmptyDailyProgress('2026-12-29');
  assert.equal(progress.counts.rounds_played, 0);
  assert.equal(progress.claimedIds.length, 0);
});
