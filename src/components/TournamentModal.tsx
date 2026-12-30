import React, { useEffect, useState, useCallback } from 'react';
import {
  X,
  Trophy,
  RefreshCw,
  Play,
  Upload,
  LogIn,
  AlertCircle,
  CheckCircle,
} from 'lucide-react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import {
  auth,
  loginWithGoogle,
  loadTournamentLeaderboard,
  publishTournamentScore,
  computeTournamentRating,
  getCurrentSeasonId,
  getDaysUntilSeasonReset,
  TournamentEntry,
} from '../lib/firebase';
import { GameStats, GameSettings } from '../types';
import { getAvatarById } from '../config/AvatarsConfig';
import {
  claimDailyMission,
  getDailyMissionsForDate,
  getTodayDateKey,
  loadDailyProgress,
  type DailyMissionProgress,
} from '../config/DailyMissionsConfig';
import { SaveManager } from '../utils/SaveManager';
import { AudioManager } from '../utils/AudioManager';
import { useIsCompactLandscape } from '../hooks/useIsCompactLandscape';

interface TournamentModalProps {
  isOpen: boolean;
  onClose: () => void;
  stats: GameStats;
  settings: GameSettings;
  onStartTournamentMatch: () => void;
}

export const TournamentModal: React.FC<TournamentModalProps> = ({
  isOpen,
  onClose,
  stats,
  settings,
  onStartTournamentMatch,
}) => {
  const isCompactLandscape = useIsCompactLandscape();
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(auth.currentUser);
  const [entries, setEntries] = useState<TournamentEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [boardScope, setBoardScope] = useState<'global' | 'weekly'>('global');
  const [dailyProgress, setDailyProgress] = useState<DailyMissionProgress>(() =>
    loadDailyProgress(getTodayDateKey())
  );
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => setCurrentUser(user));
    return () => unsub();
  }, []);

  const fetchBoard = useCallback(async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const list = await loadTournamentLeaderboard(50);
      setEntries(list);
    } catch {
      setFeedback({
        type: 'error',
        text: 'No se pudo cargar el ranking mundial. Reintenta en unos segundos.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      fetchBoard();
      setDailyProgress(loadDailyProgress(getTodayDateKey()));
    }
  }, [isOpen, fetchBoard]);

  if (!isOpen) return null;

  const handleClose = () => {
    AudioManager.playCardClick();
    onClose();
  };

  const handleSignIn = async () => {
    AudioManager.playCardClick();
    setFeedback(null);
    try {
      const user = await loginWithGoogle();
      if (user) {
        setFeedback({ type: 'success', text: 'Cuenta vinculada al torneo mundial.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'No se pudo iniciar sesión con Google.' });
    }
  };

  const handlePublish = async () => {
    if (!currentUser) return;
    AudioManager.playCardClick();
    setPublishing(true);
    setFeedback(null);
    try {
      const published = await publishTournamentScore(stats, settings);
      if (published) {
        setFeedback({
          type: 'success',
          text: `Puntaje actualizado (${published.ratingPoints} pts).`,
        });
        await fetchBoard();
      }
    } catch {
      setFeedback({
        type: 'error',
        text: 'No se pudo publicar tu puntaje. Verifica tu conexión.',
      });
    } finally {
      setPublishing(false);
    }
  };

  const currentSeasonId = getCurrentSeasonId();
  const daysUntilReset = getDaysUntilSeasonReset();
  const visibleEntries =
    boardScope === 'weekly'
      ? entries.filter((entry) => entry.seasonId === currentSeasonId)
      : entries;

  const todayKey = getTodayDateKey();
  const dailyMissions = getDailyMissionsForDate(todayKey);

  const handleClaimMission = (missionId: string) => {
    const res = claimDailyMission(missionId, todayKey);
    if (!res.claimed) return;
    AudioManager.playRoundComplete();
    SaveManager.awardCoins(res.rewardCoins);
    setDailyProgress(res.progress);
    setFeedback({
      type: 'success',
      text: `Misión completada: +${res.rewardCoins} monedas.`,
    });
  };

  const myRating = computeTournamentRating(stats);
  const myRankIndex = currentUser
    ? visibleEntries.findIndex((entry) => entry.userId === currentUser.uid)
    : -1;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm select-none animate-fadeIn ${
        isCompactLandscape ? 'p-2' : 'p-4'
      }`}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="tournament-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full flex flex-col bg-[#141719] text-[#e8eaed] rounded-[10px] border border-white/[0.09] shadow-[0_24px_60px_rgba(0,0,0,0.75)] overflow-hidden ${
          isCompactLandscape ? 'max-w-[700px] max-h-[92dvh]' : 'max-w-[440px] max-h-[88dvh]'
        }`}
      >
        {/* Top studio bar */}
        <header
          className={`shrink-0 px-4 flex items-center justify-between border-b border-white/[0.06] bg-[#16191c] ${
            isCompactLandscape ? 'h-10' : 'h-12'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Trophy className="w-4 h-4 text-[#e7a63e] shrink-0" />
            <h1
              id="tournament-modal-title"
              className="font-sans font-semibold text-[15px] tracking-[0.01em] text-[#e8eaed] truncate"
            >
              Torneo mundial
            </h1>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                AudioManager.playCardClick();
                fetchBoard();
              }}
              disabled={loading}
              aria-label="Actualizar ranking"
              title="Actualizar ranking"
              className="w-8 h-8 rounded-[6px] flex items-center justify-center text-[#9aa1aa] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              id="btn-close-tournament"
              type="button"
              onClick={handleClose}
              aria-label="Cerrar torneo"
              title="Cerrar"
              className="w-8 h-8 -mr-1 rounded-[6px] flex items-center justify-center text-[#9aa1aa] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <X className="w-[18px] h-[18px]" />
            </button>
          </div>
        </header>

        {/* Body */}
        <div
          className={`flex-1 min-h-0 overflow-y-auto p-4 ${
            isCompactLandscape ? 'grid grid-cols-[240px_1fr] gap-3.5 items-start' : 'space-y-3.5'
          }`}
          style={{ scrollbarWidth: 'thin', scrollbarColor: '#3a3f46 transparent' }}
        >
          {/* Left / Top: Player standing & launch match */}
          <div className="space-y-3">
            <div className="rounded-[8px] bg-[#1a1e22] border border-white/[0.07] p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-[#111417] border border-white/[0.08] flex items-center justify-center text-[18px] shrink-0">
                    {getAvatarById(settings.playerAvatar || 'gaucho').emoji}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-[#e8eaed] truncate">
                      {settings.playerName || currentUser?.displayName || 'Jugador'}
                    </div>
                    <div className="text-[11px] text-[#8d949e] tabular-nums">
                      {myRankIndex >= 0
                        ? `Puesto #${myRankIndex + 1} mundial`
                        : currentUser
                        ? 'Aún sin publicar'
                        : 'Sin vincular cuenta'}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0 tabular-nums">
                  <div className="text-[14px] font-bold text-[#e7a63e]">{myRating}</div>
                  <div className="text-[10px] text-[#8d949e]">pts</div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-white/[0.06] text-center tabular-nums">
                <div>
                  <div className="text-[12.5px] font-semibold text-[#e8eaed]">{stats.wins}</div>
                  <div className="text-[10px] text-[#8d949e]">Victorias</div>
                </div>
                <div>
                  <div className="text-[12.5px] font-semibold text-[#e8eaed]">
                    {stats.gamesPlayed}
                  </div>
                  <div className="text-[10px] text-[#8d949e]">Partidas</div>
                </div>
                <div>
                  <div className="text-[12.5px] font-semibold text-[#7cb2c8]">
                    {stats.bestScore !== null ? stats.bestScore : '—'}
                  </div>
                  <div className="text-[10px] text-[#8d949e]">Mejor</div>
                </div>
              </div>

              {currentUser ? (
                <button
                  id="btn-tournament-publish"
                  type="button"
                  onClick={handlePublish}
                  disabled={publishing}
                  className="studio-btn-secondary w-full py-2 px-3 rounded-[6px] text-[12px] font-medium flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Upload className="w-3.5 h-3.5 text-[#7cb2c8]" />
                  <span>{publishing ? 'Publicando...' : 'Publicar mi puntaje'}</span>
                </button>
              ) : (
                <button
                  id="btn-tournament-signin"
                  type="button"
                  onClick={handleSignIn}
                  className="studio-btn-secondary w-full py-2 px-3 rounded-[6px] text-[12px] font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5 text-[#e7a63e]" />
                  <span>Entrar con Google</span>
                </button>
              )}
            </div>

            <button
              id="btn-start-tournament-match"
              type="button"
              onClick={() => {
                AudioManager.playCardClick();
                onStartTournamentMatch();
              }}
              className="studio-btn-primary w-full py-2.5 px-4 rounded-[8px] text-[13.5px] font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current shrink-0" />
              <span>Jugar Torneo (30 s)</span>
            </button>

            <p className="text-[11px] text-[#8d949e] leading-snug text-center">
              Rival en nivel Difícil · 30 segundos por turno. Tus victorias y tu menor puntaje
              suman puntos para el ranking global.
            </p>

            {/* Daily Missions */}
            <div className="rounded-[8px] bg-[#1a1e22] border border-white/[0.07] p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[#e8eaed]">Misiones de hoy</span>
                <span className="text-[10px] text-[#8d949e] tabular-nums">
                  {dailyProgress.claimedIds.length}/{dailyMissions.length}
                </span>
              </div>
              <div className="space-y-1.5">
                {dailyMissions.map((mission) => {
                  const rawCount = dailyProgress.counts[mission.metric] ?? 0;
                  const count = Math.min(mission.target, rawCount);
                  const isDone = count >= mission.target;
                  const isClaimed = dailyProgress.claimedIds.includes(mission.id);
                  const pct = Math.round((count / mission.target) * 100);
                  return (
                    <div
                      key={mission.id}
                      className="rounded-[6px] bg-[#121518] border border-white/[0.05] px-2.5 py-2 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[#d6dbe0] truncate">{mission.title}</span>
                        {isClaimed ? (
                          <span className="text-[10px] font-medium text-[#73b89a] shrink-0">
                            Listo
                          </span>
                        ) : isDone ? (
                          <button
                            type="button"
                            onClick={() => handleClaimMission(mission.id)}
                            className="px-2 py-0.5 rounded bg-[#e7a63e] hover:bg-[#f0b758] text-[#16120b] text-[10px] font-bold shrink-0 cursor-pointer"
                          >
                            +{mission.rewardCoins}
                          </button>
                        ) : (
                          <span className="text-[10px] text-[#8d949e] tabular-nums shrink-0">
                            {count}/{mission.target} · +{mission.rewardCoins}
                          </span>
                        )}
                      </div>
                      <div className="h-1 rounded-full bg-white/[0.06] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isDone ? 'bg-[#73b89a]' : 'bg-[#e7a63e]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {feedback && (
              <div
                className={`rounded-[6px] px-2.5 py-2 border text-[11.5px] flex items-start gap-2 ${
                  feedback.type === 'success'
                    ? 'bg-[#17211d] border-[#73b89a]/35 text-[#9bd0b8]'
                    : 'bg-[#24191a] border-[#d97373]/35 text-[#e49a9a]'
                }`}
              >
                {feedback.type === 'success' ? (
                  <CheckCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}
          </div>

          {/* Right / Bottom: Global & Weekly Season Top 50 Leaderboard */}
          <div className="space-y-2 min-w-0">
            <div className="grid grid-cols-2 gap-1 p-1 rounded-[7px] bg-[#0f1113] border border-white/[0.06]">
              <button
                type="button"
                onClick={() => {
                  AudioManager.playCardClick();
                  setBoardScope('global');
                }}
                className={`py-1.5 rounded-[5px] text-[11.5px] font-medium transition-colors cursor-pointer ${
                  boardScope === 'global'
                    ? 'bg-[#2a2e34] text-[#e7a63e]'
                    : 'text-[#8d949e] hover:text-[#e8eaed]'
                }`}
              >
                Global
              </button>
              <button
                type="button"
                onClick={() => {
                  AudioManager.playCardClick();
                  setBoardScope('weekly');
                }}
                className={`py-1.5 rounded-[5px] text-[11.5px] font-medium transition-colors cursor-pointer ${
                  boardScope === 'weekly'
                    ? 'bg-[#2a2e34] text-[#e7a63e]'
                    : 'text-[#8d949e] hover:text-[#e8eaed]'
                }`}
              >
                Temporada semanal
              </button>
            </div>

            <div className="flex items-center justify-between px-0.5">
              <h2 className="text-[11.5px] font-semibold text-[#b8bec6] tracking-[0.02em]">
                {boardScope === 'weekly'
                  ? `Semana ${currentSeasonId} · cierra en ${daysUntilReset}d`
                  : 'Ranking mundial (Top 50)'}
              </h2>
              <span className="text-[10.5px] text-[#7f8791] tabular-nums">
                {visibleEntries.length}{' '}
                {visibleEntries.length === 1 ? 'jugador' : 'jugadores'}
              </span>
            </div>

            <div className="rounded-[8px] bg-[#0f1113] border border-white/[0.06] overflow-hidden">
              {loading && entries.length === 0 ? (
                <div className="py-10 text-center text-[12px] text-[#8d949e]">
                  Cargando ranking...
                </div>
              ) : visibleEntries.length === 0 ? (
                <div className="py-10 px-4 text-center space-y-1.5">
                  <div className="text-[13px] font-medium text-[#cfd4da]">
                    {boardScope === 'weekly'
                      ? 'Esta semana todavía no hay puntajes'
                      : 'El podio mundial está abierto'}
                  </div>
                  <p className="text-[11.5px] text-[#7f8791] leading-relaxed">
                    Inicia sesión con Google y publica tu puntaje para ser el #1.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-white/[0.05] max-h-[310px] overflow-y-auto">
                  {visibleEntries.map((entry, idx) => {
                    const isMe = currentUser?.uid === entry.userId;
                    const rankColor =
                      idx === 0
                        ? 'text-[#e7a63e]'
                        : idx === 1
                        ? 'text-[#cfd4da]'
                        : idx === 2
                        ? 'text-[#d4966a]'
                        : 'text-[#7f8791]';
                    const avatar = getAvatarById(entry.avatarId);

                    return (
                      <div
                        key={entry.userId}
                        className={`relative px-3 py-2 flex items-center gap-2.5 text-[12px] ${
                          isMe ? 'bg-[#211d15]' : 'hover:bg-white/[0.02]'
                        }`}
                      >
                        {isMe && (
                          <span className="absolute left-0 top-0 bottom-0 w-[3px] bg-[#e7a63e]" />
                        )}
                        <span
                          className={`w-6 text-center font-bold tabular-nums shrink-0 ${rankColor}`}
                        >
                          {idx + 1}
                        </span>
                        <div className="w-7 h-7 rounded-md bg-[#16191c] border border-white/[0.08] flex items-center justify-center text-[14px] shrink-0">
                          {avatar.emoji}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-[#e8eaed] truncate">
                            {entry.displayName}
                            {isMe && (
                              <span className="text-[10px] font-medium text-[#e7a63e] ml-1.5">
                                (Tú)
                              </span>
                            )}
                          </div>
                          <div className="text-[10.5px] text-[#8d949e] tabular-nums">
                            {entry.wins}V / {entry.gamesPlayed}P · Mejor: {entry.bestScore}
                          </div>
                        </div>
                        <div className="text-right shrink-0 tabular-nums">
                          <div className="font-bold text-[#e7a63e]">{entry.ratingPoints}</div>
                          <div className="text-[9.5px] text-[#7f8791]">pts</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
