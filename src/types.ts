import { AmbientType } from './config/AmbientConfig';

export type Suit = 'oros' | 'copas' | 'espadas' | 'bastos' | 'comodin';

export interface Card {
  id: string;
  suit: Suit;
  value: number; // 1-12 for regular cards, 0 for comodin or 20 for points
  isJoker: boolean;
  jokerIndex?: number; // 1 or 2
  deckIndex?: number; // 1 or 2 for double deck (100 cards)
}

export type CombinationType = 'game' | 'sequence';

export interface TableCombination {
  id: string;
  type: CombinationType;
  cards: Card[];
  owner: 'player' | 'ai' | string; // 'player', 'ai' or player ID/username
  roundCreated: number;
  representedValues?: { [cardId: string]: { value: number; suit: Suit } };
}

export interface RoundObjective {
  roundNumber: number;
  code: 'J' | 'E' | 'JJ' | 'EE' | 'JE' | 'JJE' | 'EEJ' | 'JJJ' | 'EEE';
  title: string;
  shortTitle: string;
  gamesRequired: number;
  sequencesRequired: number;
  description: string;
}

export type TurnStep = 'draw' | 'action' | 'discard';
export type TurnPlayer = 'player' | 'ai' | string;
export type AIDifficulty = 'easy' | 'normal' | 'hard';

export interface PlayerRoundDetail {
  id: string;
  name: string;
  avatar: string;
  isAI: boolean;
  roundScore: number;
  totalScore: number;
  remainingCards: Card[];
  theme: 'emerald' | 'amber' | 'purple' | 'cyan';
}

export interface RoundResult {
  roundNumber: number;
  roundCode: string;
  playerCount?: PlayerCount;
  playerRoundScore: number;
  aiRoundScore: number;
  playerTotalScore: number;
  aiTotalScore: number;
  playerRemainingCards: Card[];
  aiRemainingCards: Card[];
  playersDetails?: PlayerRoundDetail[];
  reason: 'player_out' | 'ai_out' | 'deck_exhausted';
  winnerName?: string;
}

export interface GameStats {
  gamesPlayed: number;
  wins: number;
  losses: number;
  ties: number;
  bestScore: number | null; // lowest score
  totalPlayerScore: number;
  totalAIScore: number;
  gamesCompleted: number; // J combinations formed
  sequencesCompleted: number; // E combinations formed
  unlockedAchievements?: string[]; // Array of achievement IDs
  coins?: number; // Spendable points earned by winning complete matches
  purchasedItems?: string[]; // Shop item IDs unlocked by purchase
  onlineGamesPlayed?: number;
  onlineWins?: number;
  tournamentGamesPlayed?: number;
  tournamentWins?: number;
}

export type CardBackSkin = 'sol_de_mayo' | 'madera_noble' | 'tapete_azul' | 'rubi_real';
export type TableFeltTheme = 'verde_esmeralda' | 'azul_imperial' | 'caoba_noble' | 'borgona_real';
export type GameMode = 'clasico' | 'muerte_subita' | 'desafio_tiempo';
export type PlayerCount = 2 | 3 | 4;

export interface OpponentPlayer {
  id: string;
  name: string;
  avatar: string;
  hand: Card[];
  score: number;
  hasMelded: boolean;
  isAI: boolean;
  difficulty?: AIDifficulty;
}

export interface GameSettings {
  aiDifficulty: AIDifficulty;
  soundEnabled: boolean;
  musicEnabled: boolean;
  vibrationEnabled: boolean;
  fastAnimations: boolean;
  allowAddToOpponent: boolean;
  autoSortHand: 'none' | 'suit' | 'value';
  playerAvatar?: string;
  playerName?: string;
  ambientSoundType?: AmbientType;
  ambientVolume?: number; // 0.0 to 1.0
  volumeBoostedV2?: boolean;
  musicTracksV3?: boolean;
  cardBackSkin?: CardBackSkin;
  tableFeltTheme?: TableFeltTheme;
  aiCommentsEnabled?: boolean;
  defaultPlayerCount?: PlayerCount;
  drawButtonsLayout?: 'bottom' | 'sides' | 'hidden';
  showActionButtons?: boolean;
  tactileDefaultV1?: boolean;
  screenOrientation?: 'auto' | 'portrait' | 'landscape';
}

export interface ActiveGameState {
  roundNumber: number; // 1 to 9
  gameMode?: GameMode;
  playerCount?: PlayerCount;
  deckCount?: number; // 1 or 2 (50 or 100 cards)
  playerHand: Card[];
  aiHand: Card[];
  opponents?: OpponentPlayer[];
  deck: Card[];
  discardPile: Card[];
  tableCombinations: TableCombination[];
  playerScore: number;
  aiScore: number;
  roundScoresHistory: RoundResult[];
  playerHasMeldedThisRound: boolean;
  aiHasMeldedThisRound: boolean;
  currentTurn: TurnPlayer;
  turnStep: TurnStep;
  hasDrawnThisTurn: boolean;
  aiDifficulty: AIDifficulty;
  createdAt: number;
  updatedAt: number;
}

// Multiplayer Room Types
export interface RoomPlayer {
  id: string;
  name: string;
  isHost: boolean;
  isReady: boolean;
  score: number;
  cardCount: number;
  hasMelded: boolean;
  connected: boolean;
}

export interface RoomReaction {
  id: string;
  playerId: string;
  playerName: string;
  code: string;
  emoji: string;
  label: string;
  imageUrl?: string;
  createdAt: number;
}

export interface PublicRoomSummary {
  code: string;
  hostName: string;
  playerCount: number;
  maxPlayers: number;
  createdAt: number;
}

export interface MultiplayerRoomState {
  code: string;
  status: 'lobby' | 'playing' | 'round_end' | 'game_end';
  hostId: string;
  isPublic?: boolean;
  maxPlayers?: number;
  players: RoomPlayer[];
  roundNumber: number;
  currentTurnId: string;
  turnStep: TurnStep;
  hasDrawnThisTurn: boolean;
  turnDeadline?: number;
  turnTimeLimitSeconds?: number;
  tableCombinations: TableCombination[];
  discardPile: Card[];
  deckCount: number;
  lastActionDescription?: string;
  lastAction?: {
    playerId: string;
    type: string;
    description: string;
  };
  lastReaction?: RoomReaction;
  roundScoresHistory?: RoundResult[];
}
