import { ActiveGameState, GameSettings, GameStats, RoundResult } from '../types';
import { CombinationValidator } from './CombinationValidator';

const STORAGE_KEYS = {
  ACTIVE_GAME: 'escalera_espanola_active_game_v1',
  ACTIVE_ROOM: 'escalera_espanola_active_room_v1',
  STATS: 'escalera_espanola_stats_v1',
  SETTINGS: 'escalera_espanola_settings_v1',
};

export interface SavedRoomSession {
  roomCode: string;
  playerId: string;
  playerName: string;
  savedAt: number;
}

const DEFAULT_SETTINGS: GameSettings = {
  aiDifficulty: 'normal',
  soundEnabled: true,
  musicEnabled: true,
  vibrationEnabled: true,
  fastAnimations: true,
  allowAddToOpponent: true,
  autoSortHand: 'suit',
  playerAvatar: 'gaucho',
  playerName: 'Jugador',
  ambientSoundType: 'playlist',
  ambientVolume: 0.7,
  volumeBoostedV2: true,
  musicTracksV3: true,
  drawButtonsLayout: 'bottom',
  showActionButtons: false,
  tactileDefaultV1: true,
};

const DEFAULT_STATS: GameStats = {
  gamesPlayed: 0,
  wins: 0,
  losses: 0,
  ties: 0,
  bestScore: null,
  totalPlayerScore: 0,
  totalAIScore: 0,
  gamesCompleted: 0,
  sequencesCompleted: 0,
  unlockedAchievements: [],
  coins: 0,
  purchasedItems: [],
};

export class SaveManager {
  /**
   * Save active in-progress game
   */
  static saveActiveGame(state: ActiveGameState): void {
    try {
      localStorage.setItem(STORAGE_KEYS.ACTIVE_GAME, JSON.stringify(state));
    } catch (e) {
      console.warn('Error saving game state:', e);
    }
  }

  /**
   * Load active game state if exists
   */
  static loadActiveGame(): ActiveGameState | null {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.ACTIVE_GAME);
      if (!data) return null;
      const state = JSON.parse(data) as ActiveGameState;

      // Sanitize combinations: ensure no 'game' on the table has more than 1 joker
      if (state && Array.isArray(state.tableCombinations)) {
        state.tableCombinations = state.tableCombinations.map((combo) => {
          if (combo.type === 'game') {
            const natural = combo.cards.filter((c) => !c.isJoker);
            const jokers = combo.cards.filter((c) => c.isJoker);
            if (jokers.length > 1) {
              const sanitizedCards = [...natural, jokers[0]];
              return {
                ...combo,
                cards: sanitizedCards,
                representedValues: CombinationValidator.buildRepresentedValues(
                  sanitizedCards,
                  'game',
                  combo.representedValues
                ),
              };
            }
          }
          if (!combo.representedValues) {
            const sortedCards = CombinationValidator.sortCardsForDisplay(combo.cards, combo.type);
            return {
              ...combo,
              cards: sortedCards,
              representedValues: CombinationValidator.buildRepresentedValues(sortedCards, combo.type),
            };
          }
          return combo;
        });
      }

      return state;
    } catch (e) {
      console.warn('Error loading active game:', e);
      return null;
    }
  }

  /**
   * Clears saved active game
   */
  static clearActiveGame(): void {
    try {
      localStorage.removeItem(STORAGE_KEYS.ACTIVE_GAME);
    } catch (e) {
      console.warn('Error clearing active game:', e);
    }
  }

  /**
   * Save active online multiplayer room session so player can resume after app close
   */
  static saveActiveRoomSession(session: SavedRoomSession): void {
    try {
      localStorage.setItem(STORAGE_KEYS.ACTIVE_ROOM, JSON.stringify(session));
    } catch (e) {
      console.warn('Error saving room session:', e);
    }
  }

  /**
   * Load saved online multiplayer room session if available
   */
  static loadActiveRoomSession(): SavedRoomSession | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.ACTIVE_ROOM);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<SavedRoomSession>;
      if (
        typeof parsed.roomCode === 'string' &&
        parsed.roomCode.trim() &&
        typeof parsed.playerId === 'string' &&
        parsed.playerId.trim()
      ) {
        return {
          roomCode: parsed.roomCode.trim().toUpperCase(),
          playerId: parsed.playerId.trim(),
          playerName: typeof parsed.playerName === 'string' ? parsed.playerName : 'Jugador',
          savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : Date.now(),
        };
      }
      return null;
    } catch {
      return null;
    }
  }

  /**
   * Clear saved online multiplayer room session
   */
  static clearActiveRoomSession(): void {
    try {
      localStorage.removeItem(STORAGE_KEYS.ACTIVE_ROOM);
    } catch (e) {
      console.warn('Error clearing room session:', e);
    }
  }

  /**
   * Load persistent settings
   */
  static loadSettings(): GameSettings {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (!data) return { ...DEFAULT_SETTINGS };
      const parsed = JSON.parse(data);
      if (parsed.allowAddToOpponent === undefined) {
        parsed.allowAddToOpponent = true;
      }
      if (!parsed.volumeBoostedV2) {
        parsed.ambientVolume = 0.7;
        parsed.volumeBoostedV2 = true;
      }
      let dirty = false;
      if (!parsed.musicTracksV3) {
        parsed.musicEnabled = true;
        parsed.ambientSoundType = 'playlist';
        if (typeof parsed.ambientVolume !== 'number' || parsed.ambientVolume > 0.85) {
          parsed.ambientVolume = 0.7;
        }
        parsed.musicTracksV3 = true;
        dirty = true;
      }
      if (!parsed.tactileDefaultV1) {
        parsed.showActionButtons = false;
        parsed.tactileDefaultV1 = true;
        dirty = true;
      }
      const merged = { ...DEFAULT_SETTINGS, ...parsed };
      if (dirty) {
        this.saveSettings(merged);
      }
      return merged;
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  /**
   * Save settings
   */
  static saveSettings(settings: GameSettings): void {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch (e) {
      console.warn('Error saving settings:', e);
    }
  }

  /**
   * Load statistics
   */
  static loadStats(): GameStats {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.STATS);
      if (!data) return { ...DEFAULT_STATS };
      return { ...DEFAULT_STATS, ...JSON.parse(data) };
    } catch {
      return { ...DEFAULT_STATS };
    }
  }

  /**
   * Save statistics
   */
  static saveStats(stats: GameStats): void {
    try {
      localStorage.setItem(STORAGE_KEYS.STATS, JSON.stringify(stats));
    } catch (e) {
      console.warn('Error saving stats:', e);
    }
  }

  /**
   * Reset all statistics
   */
  static resetStats(): GameStats {
    this.saveStats(DEFAULT_STATS);
    return { ...DEFAULT_STATS };
  }

  /**
   * Award spendable points/coins after finishing a match
   */
  static awardCoins(amount: number): GameStats {
    const stats = this.loadStats();
    const safeAmount = Math.max(0, Math.floor(amount));
    stats.coins = (stats.coins ?? 0) + safeAmount;
    this.saveStats(stats);
    return stats;
  }

  /**
   * Purchase a shop item atomically if the player has enough coins
   */
  static purchaseShopItem(
    itemId: string,
    price: number
  ): { ok: boolean; reason?: 'owned' | 'insufficient'; stats: GameStats } {
    const stats = this.loadStats();
    const owned = Array.isArray(stats.purchasedItems) ? stats.purchasedItems : [];
    if (owned.includes(itemId)) {
      return { ok: false, reason: 'owned', stats };
    }
    const balance = stats.coins ?? 0;
    if (balance < price) {
      return { ok: false, reason: 'insufficient', stats };
    }
    stats.coins = balance - price;
    stats.purchasedItems = [...owned, itemId];
    this.saveStats(stats);
    return { ok: true, stats };
  }

  /**
   * Unlock an achievement by ID if not already unlocked.
   */
  static unlockAchievement(achievementId: string): { newlyUnlocked: boolean; stats: GameStats } {
    const stats = this.loadStats();
    if (!Array.isArray(stats.unlockedAchievements)) {
      stats.unlockedAchievements = [];
    }

    if (!stats.unlockedAchievements.includes(achievementId)) {
      stats.unlockedAchievements.push(achievementId);
      this.saveStats(stats);
      return { newlyUnlocked: true, stats };
    }

    return { newlyUnlocked: false, stats };
  }

  /**
   * Record a finished 9-round match into lifetime stats
   */
  static recordMatchFinished(
    playerTotalScore: number,
    aiTotalScore: number,
    roundHistory: RoundResult[],
    playerMeldsCount: { games: number; sequences: number }
  ): GameStats {
    const stats = this.loadStats();
    stats.gamesPlayed += 1;

    if (playerTotalScore < aiTotalScore) {
      stats.wins += 1;
    } else if (playerTotalScore > aiTotalScore) {
      stats.losses += 1;
    } else {
      stats.ties += 1;
    }

    if (stats.bestScore === null || playerTotalScore < stats.bestScore) {
      stats.bestScore = playerTotalScore;
    }

    stats.totalPlayerScore += playerTotalScore;
    stats.totalAIScore += aiTotalScore;
    stats.gamesCompleted += playerMeldsCount.games;
    stats.sequencesCompleted += playerMeldsCount.sequences;

    this.saveStats(stats);
    return stats;
  }
}
