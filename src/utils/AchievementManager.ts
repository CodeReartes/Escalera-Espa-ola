import { SaveManager } from './SaveManager';
import { getAchievementById, Achievement } from '../config/AchievementsConfig';
import { Card, RoundResult, TableCombination } from '../types';

export class AchievementManager {
  /**
   * Evaluates achievements and unlocks any newly earned ones.
   * Returns the first newly unlocked achievement (if any) to display in the notification toast.
   */
  static checkAndUnlock(
    type: 'round_end' | 'match_end' | 'meld' | 'discard',
    data: {
      roundNumber?: number;
      reason?: string;
      playerRoundScore?: number;
      aiRoundScore?: number;
      turnCount?: number;
      playerHandLength?: number;
      combinations?: TableCombination[] | { type: string; cards: Card[] }[];
      playerTotalScore?: number;
      aiTotalScore?: number;
      roundHistory?: RoundResult[];
    }
  ): Achievement | null {
    let newlyUnlockedAchievement: Achievement | null = null;

    const tryUnlock = (id: string) => {
      const { newlyUnlocked } = SaveManager.unlockAchievement(id);
      if (newlyUnlocked && !newlyUnlockedAchievement) {
        const ach = getAchievementById(id);
        if (ach) newlyUnlockedAchievement = ach;
      }
    };

    // 1. MELD / COMBINATIONS EVENTS
    if (type === 'meld' && data.combinations) {
      // Check if any combination contains a joker
      const usedJoker = data.combinations.some((c) =>
        c.cards.some((card) => card.isJoker || card.suit === 'comodin')
      );
      if (usedJoker) {
        tryUnlock('master_jokers');
      }

      // Check if melded on turn 1 or with 0 remaining cards (Cierre Relámpago)
      if (data.playerHandLength === 0 && (data.turnCount === 1 || data.reason === 'player_out')) {
        tryUnlock('lightning_meld');
      }
    }

    // 2. DISCARD / CUT EVENTS
    if (type === 'discard') {
      if (data.playerHandLength === 0 && data.turnCount === 1) {
        tryUnlock('lightning_meld');
      }
    }

    // 3. ROUND END EVENTS
    if (type === 'round_end') {
      // Mano Perfecta (0 points)
      if (data.playerRoundScore === 0) {
        tryUnlock('zero_points_round');
      }

      // Leyenda de la Ronda 9 (Win round 9)
      if (
        data.roundNumber === 9 &&
        (data.reason === 'player_out' || (data.playerRoundScore ?? 999) <= (data.aiRoundScore ?? 999))
      ) {
        tryUnlock('triple_es');
      }

      // Racha Imperial (3 consecutive rounds won in history)
      if (data.roundHistory && data.roundHistory.length >= 3) {
        const last3 = data.roundHistory.slice(-3);
        const wonAll3 = last3.every(
          (r) => r.playerRoundScore < r.aiRoundScore || r.reason === 'player_out'
        );
        if (wonAll3) {
          tryUnlock('streak_3_rounds');
        }
      }
    }

    // 4. MATCH END EVENTS
    if (type === 'match_end') {
      const pScore = data.playerTotalScore ?? 999;
      const aScore = data.aiTotalScore ?? 999;

      // First Win / Match Win
      if (pScore < aScore) {
        tryUnlock('first_win');

        // Campeón Invicto (< 30 total points)
        if (pScore < 30) {
          tryUnlock('perfect_match');
        }
      }
    }

    // 5. LIFETIME STATS EVENTS
    const currentStats = SaveManager.loadStats();
    if (currentStats.sequencesCompleted >= 10) {
      tryUnlock('escalera_master');
    }

    return newlyUnlockedAchievement;
  }
}
