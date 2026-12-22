import { GameMode, RoundObjective } from '../types';

export const GameRulesConfig = {
  INITIAL_HAND_SIZE: 12,
  DECK_SIZE: 50,
  MIN_GAME_SIZE: 3,
  MAX_GAME_SIZE: 5,
  SEQUENCE_SIZE: 4,
  TOTAL_ROUNDS: 9,
  MAX_JOKERS_PER_GAME: 1, // Only 1 joker allowed in a Game (sets). Sequences can have more.
  ALLOW_JOKERS: true,
  ALLOW_JOKER_IN_GAME: true,
  ALLOW_JOKER_IN_SEQUENCE: true,
  ALLOW_JOKER_REPLACEMENT: true,
  ALLOW_ADD_TO_EXISTING_GAME: true,
  ALLOW_ADD_TO_EXISTING_SEQUENCE: true,
  ALLOW_ADD_TO_OPPONENT_COMBINATIONS: false,
  LOW_SCORE_WINS: true,
  END_ROUND_WHEN_DECK_EXHAUSTED: true,
  JOKER_POINT_VALUE: 20, // Jokers remaining in hand count as 20 points
  CLASSIC_TURN_SECONDS: 60,
  TIMED_TURN_SECONDS: 30,
};

export function getTurnTimeLimitSeconds(gameMode: GameMode | string): number | null {
  if (gameMode === 'clasico') return GameRulesConfig.CLASSIC_TURN_SECONDS;
  if (gameMode === 'desafio_tiempo') return GameRulesConfig.TIMED_TURN_SECONDS;
  return null;
}

export const ROUND_OBJECTIVES: RoundObjective[] = [
  {
    roundNumber: 1,
    code: 'J',
    title: '1 Juego',
    shortTitle: '1 Juego (3+ cartas mismo nº)',
    gamesRequired: 1,
    sequencesRequired: 0,
    description: 'Forma 1 Juego de al menos 3 cartas del mismo número con diferentes palos.',
  },
  {
    roundNumber: 2,
    code: 'E',
    title: '1 Escalera',
    shortTitle: '1 Escalera (4 cartas consecutivas)',
    gamesRequired: 0,
    sequencesRequired: 1,
    description: 'Forma 1 Escalera de al menos 4 cartas consecutivas del mismo palo.',
  },
  {
    roundNumber: 3,
    code: 'JJ',
    title: '2 Juegos',
    shortTitle: '2 Juegos',
    gamesRequired: 2,
    sequencesRequired: 0,
    description: 'Forma 2 Juegos distintos (cada uno de al menos 3 cartas del mismo número).',
  },
  {
    roundNumber: 4,
    code: 'EE',
    title: '2 Escaleras',
    shortTitle: '2 Escaleras (pueden ser del mismo palo)',
    gamesRequired: 0,
    sequencesRequired: 2,
    description: 'Forma 2 Escaleras distintas de 4 cartas (pueden ser del mismo o diferente palo).',
  },
  {
    roundNumber: 5,
    code: 'JE',
    title: '1 Juego + 1 Escalera',
    shortTitle: '1 Juego + 1 Escalera',
    gamesRequired: 1,
    sequencesRequired: 1,
    description: 'Forma 1 Juego de al menos 3 cartas y 1 Escalera de al menos 4 cartas.',
  },
  {
    roundNumber: 6,
    code: 'JJE',
    title: '2 Juegos + 1 Escalera',
    shortTitle: '2 Juegos + 1 Escalera',
    gamesRequired: 2,
    sequencesRequired: 1,
    description: 'Forma 2 Juegos distintos y 1 Escalera de 4 cartas consecutivas.',
  },
  {
    roundNumber: 7,
    code: 'EEJ',
    title: '2 Escaleras + 1 Juego',
    shortTitle: '2 Escaleras + 1 Juego',
    gamesRequired: 1,
    sequencesRequired: 2,
    description: 'Forma 2 Escaleras distintas y 1 Juego de al menos 3 cartas.',
  },
  {
    roundNumber: 8,
    code: 'JJJ',
    title: '3 Juegos',
    shortTitle: '3 Juegos',
    gamesRequired: 3,
    sequencesRequired: 0,
    description: 'Forma 3 Juegos distintos de al menos 3 cartas cada uno.',
  },
  {
    roundNumber: 9,
    code: 'EEE',
    title: '3 Escaleras',
    shortTitle: '3 Escaleras',
    gamesRequired: 0,
    sequencesRequired: 3,
    description: 'Forma 3 Escaleras distintas de al menos 4 cartas consecutivas cada una.',
  },
];

export function getRoundObjective(roundNumber: number): RoundObjective {
  const index = Math.max(0, Math.min(ROUND_OBJECTIVES.length - 1, roundNumber - 1));
  return ROUND_OBJECTIVES[index];
}

export const GAME_ROUNDS = ROUND_OBJECTIVES;

