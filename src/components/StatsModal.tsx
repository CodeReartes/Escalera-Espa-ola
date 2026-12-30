import React, { useState } from 'react';
import { X, RotateCcw, Lock, Check, BarChart2 } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { GameStats, RoundResult } from '../types';
import { SaveManager } from '../utils/SaveManager';
import { AudioManager } from '../utils/AudioManager';
import { ACHIEVEMENTS } from '../config/AchievementsConfig';

interface StatsModalProps {
  isOpen: boolean;
  onClose: () => void;
  roundHistory?: RoundResult[];
  onStatsUpdated?: (stats: GameStats) => void;
}

const ROUND_CODES = ['J', 'E', 'JJ', 'EE', 'JE', 'JJE', 'EEJ', 'JJJ', 'EEE'];

interface TooltipPayloadItem {
  payload: {
    label: string;
    Jugador: number | null;
    Rival: number | null;
    playerRoundPts: number;
    aiRoundPts: number;
    winner: string | null;
    hasData: boolean;
  };
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
}

const CustomTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || !payload.length) return null;
  const data = payload[0].payload;
  if (!data.hasData) return null;

  return (
    <div className="studio-panel rounded-[6px] px-3 py-2 text-[12px] font-sans text-[#e8eaed] min-w-[156px]">
      <div className="flex items-center justify-between gap-3 pb-1.5 mb-1.5 border-b border-white/[0.08]">
        <span className="font-medium text-[#e8eaed]">{data.label}</span>
        <span className="text-[11px] text-[#a2a9b2]">
          {data.winner === 'Jugador' ? 'Ganaste' : 'Rival'}
        </span>
      </div>
      <div className="space-y-1 tabular-nums">
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 text-[#cfd4da]">
            <span className="w-2 h-2 rounded-full bg-[#e7a63e]" />
            <span>Tú</span>
          </span>
          <span className="font-semibold text-[#e8eaed]">
            {data.Jugador}{' '}
            <span className="text-[11px] font-normal text-[#8d949e]">
              (+{data.playerRoundPts})
            </span>
          </span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 text-[#cfd4da]">
            <span className="w-2 h-2 rounded-full bg-[#7cb2c8]" />
            <span>Rival</span>
          </span>
          <span className="font-semibold text-[#e8eaed]">
            {data.Rival}{' '}
            <span className="text-[11px] font-normal text-[#8d949e]">
              (+{data.aiRoundPts})
            </span>
          </span>
        </div>
      </div>
    </div>
  );
};

export const StatsModal: React.FC<StatsModalProps> = ({
  isOpen,
  onClose,
  roundHistory,
  onStatsUpdated,
}) => {
  const [stats, setStats] = useState<GameStats>(() => SaveManager.loadStats());
  const [confirmReset, setConfirmReset] = useState(false);

  if (!isOpen) return null;

  const winRate =
    stats.gamesPlayed > 0 ? Math.round((stats.wins / stats.gamesPlayed) * 100) : 0;
  const gamesRate =
    stats.gamesPlayed > 0
      ? Math.min(100, Math.round((stats.gamesCompleted / (stats.gamesPlayed * 5)) * 100))
      : stats.gamesCompleted > 0
      ? 100
      : 0;
  const sequencesRate =
    stats.gamesPlayed > 0
      ? Math.min(100, Math.round((stats.sequencesCompleted / (stats.gamesPlayed * 4)) * 100))
      : stats.sequencesCompleted > 0
      ? 100
      : 0;

  const unlockedIds = stats.unlockedAchievements || [];
  const unlockedCount = unlockedIds.length;

  const activeGameHistory: RoundResult[] =
    roundHistory && roundHistory.length > 0
      ? roundHistory
      : SaveManager.loadActiveGame()?.roundScoresHistory || [];

  const hasRealData = activeGameHistory.length > 0;

  const chartData = Array.from({ length: 9 }).map((_, idx) => {
    const roundNum = idx + 1;
    const code = ROUND_CODES[idx];
    const historyItem = hasRealData
      ? activeGameHistory.find((r) => r.roundNumber === roundNum)
      : undefined;

    if (historyItem) {
      return {
        round: `R${roundNum}`,
        code,
        label: `Ronda ${roundNum} (${code})`,
        Jugador: historyItem.playerTotalScore,
        Rival: historyItem.aiTotalScore,
        playerRoundPts: historyItem.playerRoundScore,
        aiRoundPts: historyItem.aiRoundScore,
        winner:
          historyItem.playerRoundScore <= historyItem.aiRoundScore ? 'Jugador' : 'Rival',
        hasData: true,
      };
    }

    return {
      round: `R${roundNum}`,
      code,
      label: `Ronda ${roundNum} (${code})`,
      Jugador: null,
      Rival: null,
      playerRoundPts: 0,
      aiRoundPts: 0,
      winner: null,
      hasData: false,
    };
  });

  const handleClose = () => {
    AudioManager.playCardClick();
    onClose();
  };

  const handleReset = () => {
    AudioManager.playCardClick();
    const fresh = SaveManager.resetStats();
    setStats(fresh);
    setConfirmReset(false);
    if (onStatsUpdated) onStatsUpdated(fresh);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm select-none sm:p-4 animate-fadeIn"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="stats-modal-title"
    >
      <div
        className="w-full sm:max-w-[460px] h-[100dvh] sm:h-auto sm:max-h-[90dvh] flex flex-col bg-[#141719] text-[#e8eaed] sm:rounded-[10px] sm:border sm:border-white/[0.09] sm:shadow-[0_24px_60px_rgba(0,0,0,0.7)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top studio bar */}
        <header className="shrink-0 h-12 px-4 flex items-center justify-between border-b border-white/[0.06] bg-[#16191c]">
          <h1
            id="stats-modal-title"
            className="font-sans font-semibold text-[15px] tracking-[0.01em] text-[#e8eaed]"
          >
            Estadísticas
          </h1>
          <button
            id="btn-close-stats"
            type="button"
            onClick={handleClose}
            aria-label="Cerrar estadísticas"
            title="Cerrar"
            className="w-9 h-9 -mr-1.5 rounded-[6px] flex items-center justify-center text-[#9aa1aa] hover:text-white hover:bg-white/[0.06] active:bg-black/25 transition-colors cursor-pointer"
          >
            <X className="w-[18px] h-[18px]" />
          </button>
        </header>

        {/* Scrollable studio workspace */}
        <div
          className="flex-1 overflow-y-auto px-4 py-4 space-y-4"
          style={{ scrollbarWidth: 'thin', scrollbarColor: '#3a3f46 transparent' }}
        >
          {/* 1. Single unified KPI strip */}
          <section
            aria-label="Resumen"
            className="studio-panel rounded-[8px] grid grid-cols-3 divide-x divide-white/[0.06]"
          >
            <div className="px-3 py-3.5 text-center">
              <div className="text-[11px] font-medium text-[#8d949e]">Victorias</div>
              <div className="mt-1 text-[22px] font-semibold leading-none text-[#e7a63e] tabular-nums">
                {winRate}%
              </div>
              <div className="mt-1.5 text-[11px] text-[#a2a9b2] tabular-nums">
                {stats.wins}V · {stats.losses}D
              </div>
            </div>

            <div className="px-3 py-3.5 text-center">
              <div className="text-[11px] font-medium text-[#8d949e]">Partidas</div>
              <div className="mt-1 text-[22px] font-semibold leading-none text-[#e8eaed] tabular-nums">
                {stats.gamesPlayed}
              </div>
              <div className="mt-1.5 text-[11px] text-[#a2a9b2]">Completas</div>
            </div>

            <div className="px-3 py-3.5 text-center">
              <div className="text-[11px] font-medium text-[#8d949e]">Récord</div>
              <div className="mt-1 text-[22px] font-semibold leading-none text-[#e8eaed] tabular-nums">
                {stats.bestScore !== null ? stats.bestScore : '—'}
              </div>
              <div className="mt-1.5 text-[11px] text-[#a2a9b2]">Menor puntaje</div>
            </div>
          </section>

          {/* 1b. Competitive Online & Tournament strip */}
          <section
            aria-label="Online y Torneo"
            className="studio-panel rounded-[8px] grid grid-cols-2 divide-x divide-white/[0.06]"
          >
            <div className="px-3 py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10.5px] font-medium text-[#8d949e]">Salas online</div>
                <div className="text-[12.5px] font-semibold text-[#7cb2c8] tabular-nums">
                  {stats.onlineWins ?? 0}V / {stats.onlineGamesPlayed ?? 0}P
                </div>
              </div>
              <span className="text-[10.5px] text-[#7f8791] tabular-nums">
                {(stats.onlineGamesPlayed ?? 0) > 0
                  ? `${Math.round(((stats.onlineWins ?? 0) / (stats.onlineGamesPlayed ?? 1)) * 100)}%`
                  : '—'}
              </span>
            </div>
            <div className="px-3 py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10.5px] font-medium text-[#8d949e]">Torneo</div>
                <div className="text-[12.5px] font-semibold text-[#e7a63e] tabular-nums">
                  {stats.tournamentWins ?? 0}V / {stats.tournamentGamesPlayed ?? 0}P
                </div>
              </div>
              <span className="text-[10.5px] text-[#7f8791] tabular-nums">
                {(stats.tournamentGamesPlayed ?? 0) > 0
                  ? `${Math.round(((stats.tournamentWins ?? 0) / (stats.tournamentGamesPlayed ?? 1)) * 100)}%`
                  : '—'}
              </span>
            </div>
          </section>

          {/* 2. Combinations breakdown */}
          <section className="studio-panel rounded-[8px] p-3.5 space-y-3">
            <h2 className="font-sans text-[12px] font-semibold text-[#b8bec6] tracking-[0.02em]">
              Combinaciones
            </h2>

            <div className="space-y-2.5">
              <div>
                <div className="flex items-center justify-between text-[12.5px] mb-1">
                  <span className="text-[#d2d7dd]">Juegos</span>
                  <span className="font-semibold text-[#e7a63e] tabular-nums">
                    {stats.gamesCompleted}
                  </span>
                </div>
                <div className="w-full h-2 rounded-[3px] bg-[#121417] overflow-hidden">
                  <div
                    className="h-full rounded-[3px] bg-[#e7a63e] transition-all duration-500"
                    style={{
                      width: `${Math.max(stats.gamesCompleted > 0 ? 6 : 0, gamesRate)}%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[12.5px] mb-1">
                  <span className="text-[#d2d7dd]">Escaleras</span>
                  <span className="font-semibold text-[#7cb2c8] tabular-nums">
                    {stats.sequencesCompleted}
                  </span>
                </div>
                <div className="w-full h-2 rounded-[3px] bg-[#121417] overflow-hidden">
                  <div
                    className="h-full rounded-[3px] bg-[#7cb2c8] transition-all duration-500"
                    style={{
                      width: `${Math.max(
                        stats.sequencesCompleted > 0 ? 6 : 0,
                        sequencesRate
                      )}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* 3. Score evolution chart (full unobstructed height) */}
          <section className="studio-panel rounded-[8px] p-3.5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="font-sans text-[12px] font-semibold text-[#b8bec6] tracking-[0.02em]">
                Evolución del puntaje
              </h2>
              <div className="flex items-center gap-3 text-[11.5px] text-[#a2a9b2]">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#e7a63e]" />
                  <span>Tú</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#7cb2c8]" />
                  <span>Rival</span>
                </span>
              </div>
            </div>

            <div className="w-full h-44">
              {hasRealData ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={chartData}
                    margin={{ top: 6, right: 8, left: -22, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="studioPlayerFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#e7a63e" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#e7a63e" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="studioRivalFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#7cb2c8" stopOpacity={0.24} />
                        <stop offset="95%" stopColor="#7cb2c8" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(255,255,255,0.06)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="round"
                      stroke="rgba(255,255,255,0.1)"
                      tickLine={false}
                      tick={{ fill: '#8d949e', fontSize: 11 }}
                    />
                    <YAxis
                      stroke="transparent"
                      tickLine={false}
                      tick={{ fill: '#8d949e', fontSize: 10.5 }}
                      allowDecimals={false}
                    />
                    <Tooltip
                      content={<CustomTooltip />}
                      cursor={{ stroke: 'rgba(255,255,255,0.12)' }}
                    />
                    <Area
                      type="monotone"
                      dataKey="Jugador"
                      stroke="#e7a63e"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#studioPlayerFill)"
                      dot={{ r: 3.5, fill: '#e7a63e', stroke: '#1d2023', strokeWidth: 1.5 }}
                      activeDot={{ r: 5, fill: '#f0b857', stroke: '#1d2023', strokeWidth: 1.5 }}
                      connectNulls
                    />
                    <Area
                      type="monotone"
                      dataKey="Rival"
                      stroke="#7cb2c8"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#studioRivalFill)"
                      dot={{ r: 3.5, fill: '#7cb2c8', stroke: '#1d2023', strokeWidth: 1.5 }}
                      activeDot={{ r: 5, fill: '#97c7d9', stroke: '#1d2023', strokeWidth: 1.5 }}
                      connectNulls
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-full h-full rounded-[6px] bg-[#141719] border border-white/[0.04] flex flex-col items-center justify-center text-center px-4">
                  <BarChart2 className="w-5 h-5 text-[#68707a] mb-2" />
                  <p className="text-[12.5px] font-medium text-[#b8bec6]">
                    Sin rondas completadas
                  </p>
                  <p className="text-[11px] text-[#7a828c] mt-0.5">
                    Terminá una ronda para ver el gráfico.
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* 4. Achievements grid */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between px-0.5">
              <h2 className="font-sans text-[12px] font-semibold text-[#b8bec6] tracking-[0.02em]">
                Logros
              </h2>
              <span className="text-[12px] font-medium text-[#8d949e] tabular-nums">
                {unlockedCount} / {ACHIEVEMENTS.length}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {ACHIEVEMENTS.map((achievement) => {
                const isUnlocked = unlockedIds.includes(achievement.id);

                return (
                  <div
                    key={achievement.id}
                    className={`rounded-[6px] p-2.5 flex items-start gap-2.5 border ${
                      isUnlocked
                        ? 'bg-[#23262a] border-[#e7a63e]/35'
                        : 'bg-[#191c1f] border-white/[0.04] opacity-55'
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-[5px] shrink-0 flex items-center justify-center text-[14px] ${
                        isUnlocked ? 'bg-[#181b1e]' : 'bg-[#141719]'
                      }`}
                    >
                      {isUnlocked ? (
                        <span aria-hidden="true">{achievement.badgeIcon}</span>
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-[#68707a]" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`text-[12px] font-medium truncate ${
                            isUnlocked ? 'text-[#eceef0]' : 'text-[#9aa1aa]'
                          }`}
                        >
                          {achievement.title}
                        </span>
                        {isUnlocked && (
                          <Check className="w-3.5 h-3.5 text-[#e7a63e] shrink-0" />
                        )}
                      </div>
                      <p className="text-[10.5px] leading-[1.3] text-[#8d949e] line-clamp-2 mt-0.5">
                        {achievement.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Minimal studio footer */}
        <footer className="shrink-0 px-4 py-3 border-t border-white/[0.06] bg-[#16191c] flex items-center justify-between gap-3">
          {!confirmReset ? (
            <button
              id="btn-confirm-reset-stats"
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[38px] px-2 -ml-2 rounded-[6px] flex items-center gap-1.5 text-[12.5px] font-medium text-[#9aa1aa] hover:text-[#e8eaed] hover:bg-white/[0.05] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reiniciar datos</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                id="btn-do-reset-stats"
                type="button"
                onClick={handleReset}
                className="min-h-[36px] px-3 rounded-[6px] bg-[#9b3434] hover:bg-[#b03c3c] text-[#f5f5f5] text-[12px] font-medium transition-colors cursor-pointer"
              >
                Confirmar
              </button>
              <button
                id="btn-cancel-reset-stats"
                type="button"
                onClick={() => setConfirmReset(false)}
                className="studio-btn-secondary min-h-[36px] px-3 rounded-[6px] text-[12px] font-medium cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          )}

          <button
            id="btn-back-to-menu-from-stats"
            type="button"
            onClick={handleClose}
            className="studio-btn-primary min-h-[38px] px-5 rounded-[8px] font-sans font-semibold text-[13px] cursor-pointer"
          >
            Cerrar
          </button>
        </footer>
      </div>
    </div>
  );
};
