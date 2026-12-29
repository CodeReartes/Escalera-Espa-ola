import test from 'node:test';
import assert from 'node:assert/strict';
import { CombinationValidator } from '../src/utils/CombinationValidator';
import { extractRoomCodeFromUrl, buildWhatsAppInviteUrl } from '../src/utils/roomShare';
import type { Card, Suit, TableCombination } from '../src/types';

let seq = 0;
function makeCard(suit: Suit, value: number, isJoker = false): Card {
  seq += 1;
  return {
    id: `c-${seq}`,
    suit,
    value,
    isJoker,
  };
}

test('isValidGame accepts 3 and 4 cards of same value with distinct suits', () => {
  const trio = [makeCard('oros', 10), makeCard('copas', 10), makeCard('espadas', 10)];
  const quartet = [...trio, makeCard('bastos', 10)];
  assert.equal(CombinationValidator.isValidGame(trio).isValid, true);
  assert.equal(CombinationValidator.isValidGame(quartet).isValid, true);
});

test('isValidGame rejects duplicate suits in single deck and accepts them in double deck', () => {
  const dup = [makeCard('oros', 7), makeCard('oros', 7), makeCard('copas', 7)];
  assert.equal(CombinationValidator.isValidGame(dup, false).isValid, false);
  assert.equal(CombinationValidator.isValidGame(dup, true).isValid, true);
});

test('isValidGame enforces max 1 joker and at least 1 natural card', () => {
  const oneJoker = [makeCard('oros', 5), makeCard('copas', 5), makeCard('comodin', 0, true)];
  const twoJokers = [makeCard('oros', 5), makeCard('comodin', 0, true), makeCard('comodin', 0, true)];
  const allJokers = [
    makeCard('comodin', 0, true),
    makeCard('comodin', 0, true),
    makeCard('comodin', 0, true),
  ];
  assert.equal(CombinationValidator.isValidGame(oneJoker).isValid, true);
  assert.equal(CombinationValidator.isValidGame(twoJokers).isValid, false);
  assert.equal(CombinationValidator.isValidGame(allJokers).isValid, false);
});

test('isValidSequence validates straight runs of same suit including joker gap', () => {
  const run = [
    makeCard('copas', 3),
    makeCard('copas', 4),
    makeCard('copas', 5),
    makeCard('copas', 6),
  ];
  const runWithJoker = [
    makeCard('espadas', 4),
    makeCard('comodin', 0, true),
    makeCard('espadas', 6),
    makeCard('espadas', 7),
  ];
  const mixedSuit = [
    makeCard('copas', 3),
    makeCard('oros', 4),
    makeCard('copas', 5),
    makeCard('copas', 6),
  ];
  assert.equal(CombinationValidator.isValidSequence(run).isValid, true);
  assert.equal(CombinationValidator.isValidSequence(runWithJoker).isValid, true);
  assert.equal(CombinationValidator.isValidSequence(mixedSuit).isValid, false);
});

test('canAddToGame allows extending a game meld with valid new suit', () => {
  const meld: TableCombination = {
    id: 'm1',
    type: 'game',
    owner: 'p1',
    roundCreated: 1,
    cards: [makeCard('oros', 10), makeCard('copas', 10), makeCard('espadas', 10)],
  };
  assert.equal(CombinationValidator.canAddToGame(meld, makeCard('bastos', 10)).canAdd, true);
  assert.equal(CombinationValidator.canAddToGame(meld, makeCard('oros', 10), false).canAdd, false);
  assert.equal(CombinationValidator.canAddToGame(meld, makeCard('bastos', 9)).canAdd, false);
});

test('roomShare extracts codes from web query and Android deep links', () => {
  assert.equal(extractRoomCodeFromUrl('https://escalera-espa-ola.onrender.com/?sala=ab123'), 'AB123');
  assert.equal(extractRoomCodeFromUrl('escalerareal://sala/ZX9KP'), 'ZX9KP');
  assert.equal(extractRoomCodeFromUrl('https://escalera-espa-ola.onrender.com/sala/qwert'), 'QWERT');
  assert.equal(extractRoomCodeFromUrl('https://escalera-espa-ola.onrender.com/'), null);
  const waUrl = buildWhatsAppInviteUrl('ab123');
  assert.equal(waUrl.startsWith('https://wa.me/?text='), true);
  assert.equal(waUrl.includes('AB123'), true);
});
