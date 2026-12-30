export type DailyMissionMetric =
  | 'rounds_played'
  | 'rounds_cut'
  | 'tournament_matches'
  | 'online_matches';

export interface DailyMissionDef {
  id: string;
  title: string;
  metric: DailyMissionMetric;
  target: number;
  rewardCoins: number;
}

export interface DailyMissionProgress {
  dateKey: string;
  counts: Record<DailyMissionMetric, number>;
  claimedIds: string[];
}

const DAILY_STORAGE_KEY = 'escalera_espanola_daily_missions_v1';

const MISSION_POOL: DailyMissionDef[] = [
  { id: 'play_2_rounds', title: 'Jugá 2 rondas completas', metric: 'rounds_played', target: 2, rewardCoins: 20 },
  { id: 'play_3_rounds', title: 'Jugá 3 rondas completas', metric: 'rounds_played', target: 3, rewardCoins: 30 },
  { id: 'cut_1_round', title: 'Cortá en 1 ronda', metric: 'rounds_cut', target: 1, rewardCoins: 35 },
  { id: 'cut_2_rounds', title: 'Cortá en 2 rondas', metric: 'rounds_cut', target: 2, rewardCoins: 55 },
  { id: 'play_1_tournament', title: 'Completá 1 partida de Torneo', metric: 'tournament_matches', target: 1, rewardCoins: 45 },
  { id: 'play_1_online', title: 'Jugá 1 partida en sala online', metric: 'online_matches', target: 1, rewardCoins: 50 },
];

export function getTodayDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function hashDateKey(dateKey: string): number {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return hash;
}

/**
 * Returns 3 deterministic daily missions rotating by calendar date:
 * 1 round-volume goal, 1 cut goal, and 1 competitive (Tournament or Online) goal.
 */
export function getDailyMissionsForDate(dateKey: string): DailyMissionDef[] {
  const seed = hashDateKey(dateKey);
  const volumePool = MISSION_POOL.filter((m) => m.metric === 'rounds_played');
  const cutPool = MISSION_POOL.filter((m) => m.metric === 'rounds_cut');
  const compPool = MISSION_POOL.filter(
    (m) => m.metric === 'tournament_matches' || m.metric === 'online_matches'
  );
  return [
    volumePool[seed % volumePool.length],
    cutPool[(seed >> 1) % cutPool.length],
    compPool[(seed >> 2) % compPool.length],
  ];
}

export function createEmptyDailyProgress(dateKey: string): DailyMissionProgress {
  return {
    dateKey,
    counts: {
      rounds_played: 0,
      rounds_cut: 0,
      tournament_matches: 0,
      online_matches: 0,
    },
    claimedIds: [],
  };
}

export function loadDailyProgress(dateKey = getTodayDateKey()): DailyMissionProgress {
  if (typeof localStorage === 'undefined') {
    return createEmptyDailyProgress(dateKey);
  }
  try {
    const raw = localStorage.getItem(DAILY_STORAGE_KEY);
    if (!raw) return createEmptyDailyProgress(dateKey);
    const parsed = JSON.parse(raw) as Partial<DailyMissionProgress>;
    if (parsed.dateKey !== dateKey) {
      return createEmptyDailyProgress(dateKey);
    }
    return {
      dateKey,
      counts: {
        rounds_played: parsed.counts?.rounds_played ?? 0,
        rounds_cut: parsed.counts?.rounds_cut ?? 0,
        tournament_matches: parsed.counts?.tournament_matches ?? 0,
        online_matches: parsed.counts?.online_matches ?? 0,
      },
      claimedIds: Array.isArray(parsed.claimedIds) ? parsed.claimedIds : [],
    };
  } catch {
    return createEmptyDailyProgress(dateKey);
  }
}

export function saveDailyProgress(progress: DailyMissionProgress): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage quota errors
  }
}

export function incrementDailyMetric(
  metric: DailyMissionMetric,
  amount = 1,
  dateKey = getTodayDateKey()
): DailyMissionProgress {
  const current = loadDailyProgress(dateKey);
  current.counts[metric] = (current.counts[metric] ?? 0) + amount;
  saveDailyProgress(current);
  return current;
}

export function claimDailyMission(
  missionId: string,
  dateKey = getTodayDateKey()
): { claimed: boolean; rewardCoins: number; progress: DailyMissionProgress } {
  const progress = loadDailyProgress(dateKey);
  const missions = getDailyMissionsForDate(dateKey);
  const mission = missions.find((m) => m.id === missionId);
  if (!mission) return { claimed: false, rewardCoins: 0, progress };
  if (progress.claimedIds.includes(missionId)) {
    return { claimed: false, rewardCoins: 0, progress };
  }
  if ((progress.counts[mission.metric] ?? 0) < mission.target) {
    return { claimed: false, rewardCoins: 0, progress };
  }
  progress.claimedIds = [...progress.claimedIds, missionId];
  saveDailyProgress(progress);
  return { claimed: true, rewardCoins: mission.rewardCoins, progress };
}
