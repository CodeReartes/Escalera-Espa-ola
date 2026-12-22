import React, { useState, useEffect } from 'react';
import {
  X,
  Cloud,
  CloudUpload,
  CloudDownload,
  LogOut,
  CheckCircle,
  AlertCircle,
  User,
} from 'lucide-react';
import {
  auth,
  loginWithGoogle,
  logoutFirebase,
  saveStatsToCloud,
  loadStatsFromCloud,
  saveActiveGameToCloud,
  loadActiveGameFromCloud,
} from '../lib/firebase';
import { GameStats, GameSettings, ActiveGameState } from '../types';
import { AudioManager } from '../utils/AudioManager';
import { User as FirebaseUser, onAuthStateChanged } from 'firebase/auth';
import { useIsCompactLandscape } from '../hooks/useIsCompactLandscape';

interface CloudSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentStats: GameStats;
  currentSettings: GameSettings;
  activeGame: ActiveGameState | null;
  onStatsLoaded: (stats: GameStats) => void;
  onSettingsLoaded: (settings: Partial<GameSettings>) => void;
  onActiveGameLoaded?: (game: ActiveGameState) => void;
}

const GoogleGIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
    />
  </svg>
);

export const CloudSyncModal: React.FC<CloudSyncModalProps> = ({
  isOpen,
  onClose,
  currentStats,
  currentSettings,
  activeGame,
  onStatsLoaded,
  onSettingsLoaded,
  onActiveGameLoaded,
}) => {
  const isCompactLandscape = useIsCompactLandscape();
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(auth.currentUser);
  const [loading, setLoading] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
    });
    return () => unsubscribe();
  }, []);

  if (!isOpen) return null;

  const handleClose = () => {
    AudioManager.playCardClick();
    onClose();
  };

  const handleLogin = async () => {
    AudioManager.playCardClick();
    setLoading(true);
    setStatusMessage(null);
    try {
      const user = await loginWithGoogle();
      if (user) {
        setStatusMessage({
          type: 'success',
          text: `Sesión iniciada como ${user.displayName || 'Jugador'}.`,
        });
        await saveStatsToCloud(currentStats, currentSettings);
        if (activeGame) {
          await saveActiveGameToCloud(activeGame);
        }
      }
    } catch (error) {
      console.error(error);
      setStatusMessage({
        type: 'error',
        text: 'No se pudo iniciar sesión con Google. Revisá tu conexión.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    AudioManager.playCardClick();
    setLoading(true);
    setStatusMessage(null);
    try {
      await logoutFirebase();
      setStatusMessage({
        type: 'info',
        text: 'Cerraste sesión. Tus datos locales se conservan.',
      });
    } catch (error) {
      console.error(error);
      setStatusMessage({
        type: 'error',
        text: 'Error al cerrar sesión.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleManualUpload = async () => {
    if (!currentUser) return;
    AudioManager.playCardClick();
    setLoading(true);
    setStatusMessage(null);
    try {
      await saveStatsToCloud(currentStats, currentSettings);
      if (activeGame) {
        await saveActiveGameToCloud(activeGame);
      }
      setStatusMessage({
        type: 'success',
        text: 'Datos y partida guardados en la nube.',
      });
    } catch (error) {
      console.error(error);
      setStatusMessage({
        type: 'error',
        text: 'Error al subir los datos a la nube.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleManualDownload = async () => {
    if (!currentUser) return;
    AudioManager.playCardClick();
    setLoading(true);
    setStatusMessage(null);
    try {
      const { stats, profile } = await loadStatsFromCloud();
      if (stats) {
        onStatsLoaded(stats);
      }
      if (profile) {
        onSettingsLoaded(profile);
      }

      const cloudGame = await loadActiveGameFromCloud();
      if (cloudGame && onActiveGameLoaded) {
        onActiveGameLoaded(cloudGame);
      }

      setStatusMessage({
        type: 'success',
        text: 'Datos y partida recuperados desde la nube.',
      });
    } catch (error) {
      console.error(error);
      setStatusMessage({
        type: 'error',
        text: 'No se encontraron datos previos o hubo un error al descargarlos.',
      });
    } finally {
      setLoading(false);
    }
  };

  const unlockedCount = (currentStats.unlockedAchievements || []).length;

  const accountSection = (
    <section
      className={`studio-panel rounded-[8px] flex flex-col justify-center ${
        isCompactLandscape ? 'p-3.5 h-full' : 'p-4'
      }`}
    >
      {currentUser ? (
        <div className={isCompactLandscape ? 'space-y-2.5' : 'space-y-3.5'}>
          <div className="flex items-center gap-3">
            {currentUser.photoURL ? (
              <img
                src={currentUser.photoURL}
                alt={currentUser.displayName || 'Avatar'}
                className="w-10 h-10 rounded-full border border-white/15 shrink-0"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-[#121417] border border-white/10 flex items-center justify-center text-[#b8bec6] shrink-0">
                <User className="w-5 h-5" />
              </div>
            )}
            <div className="min-w-0">
              <div className="text-[13.5px] font-semibold text-[#e8eaed] truncate">
                {currentUser.displayName || 'Jugador'}
              </div>
              <div className="text-[11.5px] text-[#8d949e] truncate">
                {currentUser.email}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              id="btn-cloud-upload"
              onClick={handleManualUpload}
              disabled={loading}
              className="studio-btn-primary min-h-[38px] px-3 rounded-[7px] flex items-center justify-center gap-1.5 text-[12.5px] font-semibold disabled:opacity-50 cursor-pointer"
            >
              <CloudUpload className="w-4 h-4 shrink-0" />
              <span>Subir datos</span>
            </button>

            <button
              type="button"
              id="btn-cloud-download"
              onClick={handleManualDownload}
              disabled={loading}
              className="studio-btn-secondary min-h-[38px] px-3 rounded-[7px] flex items-center justify-center gap-1.5 text-[12.5px] font-medium disabled:opacity-50 cursor-pointer"
            >
              <CloudDownload className="w-4 h-4 shrink-0" />
              <span>Recuperar</span>
            </button>
          </div>

          <button
            type="button"
            id="btn-cloud-logout"
            onClick={handleLogout}
            disabled={loading}
            className="w-full min-h-[32px] text-[12px] font-medium text-[#9aa1aa] hover:text-[#e8eaed] transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      ) : (
        <div
          className={`flex flex-col items-center text-center ${
            isCompactLandscape ? 'gap-2.5' : 'gap-3'
          }`}
        >
          <Cloud className={`${isCompactLandscape ? 'w-6 h-6' : 'w-7 h-7'} text-[#8d949e]`} />
          <div className="space-y-1">
            <h2 className="font-sans text-[14.5px] font-semibold text-[#e8eaed]">
              Sin sesión iniciada
            </h2>
            <p className="text-[12px] text-[#9aa1aa] leading-snug">
              Iniciá sesión con Google para guardar tus logros, estadísticas y partidas en otros dispositivos.
            </p>
          </div>

          <button
            type="button"
            id="btn-google-login"
            onClick={handleLogin}
            disabled={loading}
            className={`mt-0.5 w-full px-4 rounded-[8px] bg-[#eceef0] hover:bg-white text-[#181b1e] font-sans font-semibold text-[13.5px] flex items-center justify-center gap-2.5 transition-colors disabled:opacity-50 cursor-pointer ${
              isCompactLandscape ? 'min-h-[40px]' : 'min-h-[44px]'
            }`}
          >
            <GoogleGIcon className="w-4 h-4 shrink-0" />
            <span>{loading ? 'Conectando…' : 'Continuar con Google'}</span>
          </button>
        </div>
      )}
    </section>
  );

  const localStatsSection = (
    <section className="studio-panel rounded-[8px] p-3.5 space-y-2">
      <h2 className="font-sans text-[12px] font-semibold text-[#b8bec6] tracking-[0.02em]">
        Datos locales
      </h2>

      <div className="divide-y divide-white/[0.06] text-[12.5px] tabular-nums">
        <div className="flex items-center justify-between py-1.5 first:pt-0">
          <span className="text-[#9aa1aa]">Partidas</span>
          <span className="text-[#e8eaed] font-medium">
            {currentStats.gamesPlayed} ({currentStats.wins} V)
          </span>
        </div>
        <div className="flex items-center justify-between py-1.5">
          <span className="text-[#9aa1aa]">Mejor puntaje</span>
          <span className="text-[#e8eaed] font-medium">
            {currentStats.bestScore !== null ? `${currentStats.bestScore} pts` : '—'}
          </span>
        </div>
        <div className="flex items-center justify-between py-1.5 last:pb-0">
          <span className="text-[#9aa1aa]">Logros</span>
          <span className="text-[#e8eaed] font-medium">
            {unlockedCount} desbloqueados
          </span>
        </div>
      </div>
    </section>
  );

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm select-none animate-fadeIn ${
        isCompactLandscape ? 'p-2' : 'p-4'
      }`}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cloud-sync-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full flex flex-col bg-[#141719] text-[#e8eaed] rounded-[10px] border border-white/[0.09] shadow-[0_24px_60px_rgba(0,0,0,0.75)] overflow-hidden ${
          isCompactLandscape ? 'max-w-[700px]' : 'max-w-[400px]'
        }`}
      >
        {/* Top studio bar */}
        <header
          className={`shrink-0 px-4 flex items-center justify-between border-b border-white/[0.06] bg-[#16191c] ${
            isCompactLandscape ? 'h-10' : 'h-12'
          }`}
        >
          <h1
            id="cloud-sync-title"
            className={`font-sans font-semibold tracking-[0.01em] text-[#e8eaed] ${
              isCompactLandscape ? 'text-[14px]' : 'text-[15px]'
            }`}
          >
            Nube
          </h1>

          <button
            id="btn-close-cloud-sync"
            type="button"
            onClick={handleClose}
            aria-label="Cerrar sincronización en la nube"
            title="Cerrar"
            className={`-mr-1.5 rounded-[6px] flex items-center justify-center text-[#9aa1aa] hover:text-white hover:bg-white/[0.06] active:bg-black/25 transition-colors cursor-pointer ${
              isCompactLandscape ? 'w-8 h-8' : 'w-9 h-9'
            }`}
          >
            <X className="w-[18px] h-[18px]" />
          </button>
        </header>

        {/* Body */}
        {isCompactLandscape ? (
          <div className="p-3 grid grid-cols-[1.3fr_1fr] gap-3 items-stretch">
            {accountSection}
            <div className="flex flex-col justify-between gap-2.5">
              {statusMessage && (
                <div
                  role="status"
                  className={`rounded-[7px] px-3 py-2 border flex items-center gap-2 text-[12px] ${
                    statusMessage.type === 'success'
                      ? 'bg-[#16261f] border-[#2e6b50] text-[#b4e3cd]'
                      : statusMessage.type === 'error'
                      ? 'bg-[#2a1618] border-[#9b3434]/70 text-[#f3b5b5]'
                      : 'bg-[#1f2328] border-white/[0.1] text-[#cfd4da]'
                  }`}
                >
                  {statusMessage.type === 'success' ? (
                    <CheckCircle className="w-4 h-4 text-[#5ec497] shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-[#e7a63e] shrink-0" />
                  )}
                  <span>{statusMessage.text}</span>
                </div>
              )}
              {localStatsSection}
              <p className="text-center text-[11px] text-[#7a828c]">
                Tus datos se guardan de forma privada en tu cuenta.
              </p>
            </div>
          </div>
        ) : (
          <div className="p-4 space-y-3.5">
            {accountSection}

            {/* Status alert */}
            {statusMessage && (
              <div
                role="status"
                className={`rounded-[7px] px-3 py-2.5 border flex items-center gap-2 text-[12.5px] ${
                  statusMessage.type === 'success'
                    ? 'bg-[#16261f] border-[#2e6b50] text-[#b4e3cd]'
                    : statusMessage.type === 'error'
                    ? 'bg-[#2a1618] border-[#9b3434]/70 text-[#f3b5b5]'
                    : 'bg-[#1f2328] border-white/[0.1] text-[#cfd4da]'
                }`}
              >
                {statusMessage.type === 'success' ? (
                  <CheckCircle className="w-4 h-4 text-[#5ec497] shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-[#e7a63e] shrink-0" />
                )}
                <span>{statusMessage.text}</span>
              </div>
            )}

            {localStatsSection}

            <p className="text-center text-[11px] text-[#7a828c]">
              Tus datos se guardan de forma privada en tu cuenta.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
