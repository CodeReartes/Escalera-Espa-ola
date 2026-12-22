import React, { useState, useEffect, lazy, Suspense } from 'react';
import {
  Play,
  RotateCcw,
  Layers,
  Users,
  Globe,
  Trophy,
  Cloud,
  QrCode,
  Settings,
  ShoppingBag,
  Coins,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { ActiveGameState } from '../types';
import { AudioManager } from '../utils/AudioManager';
import argentinaBg from '../assets/images/argentina_escalera_bg_1789158919221.webp';
import argentinaLogo from '../assets/images/escalera_argentina_crest_transparent.webp';
import { PWAInstallButton } from './PWAInstallButton';
import { useIsCompactLandscape } from '../hooks/useIsCompactLandscape';

const ShareQRModal = lazy(() =>
  import('./ShareQRModal').then((m) => ({ default: m.ShareQRModal }))
);

interface MainMenuProps {
  hasActiveGame: boolean;
  activeGame: ActiveGameState | null;
  onResumeGame: () => void;
  onNewGame: () => void;
  onOpenTable34Players?: () => void;
  onOpenMultiplayer: () => void;
  savedRoomCode?: string | null;
  onOpenTournament?: () => void;
  onOpenShop?: () => void;
  coins?: number;
  onOpenTutorial: () => void;
  onOpenRules: () => void;
  onOpenStats: () => void;
  onOpenSettings: () => void;
  onOpenDeckPoster: () => void;
  onOpenCloudSync?: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  hasActiveGame,
  activeGame,
  onResumeGame,
  onNewGame,
  onOpenTable34Players,
  onOpenMultiplayer,
  savedRoomCode = null,
  onOpenTournament,
  onOpenShop,
  coins = 0,
  onOpenTutorial,
  onOpenRules,
  onOpenStats,
  onOpenSettings,
  onOpenDeckPoster,
  onOpenCloudSync,
}) => {
  const handleAction = (action: () => void) => {
    AudioManager.playCardClick();
    action();
  };

  const canResume = Boolean(hasActiveGame && activeGame);
  const isCompactLandscape = useIsCompactLandscape();

  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false;
    const doc = document as Document & { webkitFullscreenElement?: Element | null };
    return Boolean(document.fullscreenElement || doc.webkitFullscreenElement);
  });
  const [showShareQR, setShowShareQR] = useState(false);

  useEffect(() => {
    const onFullscreenChange = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsFullscreen(Boolean(document.fullscreenElement || doc.webkitFullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', onFullscreenChange);
    };
  }, []);

  const handleToggleFullscreen = async () => {
    AudioManager.playCardClick();
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const root = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    try {
      if (document.fullscreenElement || doc.webkitFullscreenElement) {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
      } else {
        if (root.requestFullscreen) {
          await root.requestFullscreen();
        } else if (root.webkitRequestFullscreen) {
          await root.webkitRequestFullscreen();
        }
        const orient = screen.orientation as ScreenOrientation & { unlock?: () => void };
        orient?.unlock?.();
      }
    } catch {
      // Browser/iframe may restrict native fullscreen; fail silently
    }
  };

  return (
    <div
      id="main-menu"
      className="fixed inset-0 w-full h-[100dvh] max-h-[100dvh] overflow-y-auto overflow-x-hidden flex flex-col justify-between items-center select-none bg-[#141719] text-[#e8eaed]"
    >
      {/* Subtle atmospheric backdrop darkened into a matte dark-graphite studio stage */}
      <img
        src={argentinaBg}
        alt=""
        aria-hidden="true"
        decoding="async"
        fetchPriority="high"
        referrerPolicy="no-referrer"
        className="fixed inset-0 w-full h-full object-cover object-center pointer-events-none select-none z-0 opacity-20 saturate-[0.55]"
      />
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-0"
        style={{
          background:
            'radial-gradient(ellipse 90% 60% at 50% 36%, rgba(28, 38, 34, 0.35) 0%, rgba(18, 21, 24, 0.88) 58%, rgba(12, 14, 16, 0.98) 100%)',
        }}
      />
      {/* Ultra-fine studio viewport floor grid fading quietly into dark charcoal */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-0 opacity-[0.045]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          maskImage: 'radial-gradient(ellipse 70% 55% at 50% 42%, black 0%, transparent 78%)',
          WebkitMaskImage: 'radial-gradient(ellipse 70% 55% at 50% 42%, black 0%, transparent 78%)',
        }}
      />

      {/* ================================================================= */}
      {/* 1. CLEAN STUDIO TOP BAR (No pills, no clutter)                    */}
      {/* ================================================================= */}
      <header className="relative z-20 w-full border-b border-white/[0.06] bg-[#16191c]/80 backdrop-blur-sm shrink-0">
        <div
          className={`mx-auto w-full px-4 flex items-center justify-between gap-4 ${
            isCompactLandscape ? 'max-w-none h-10 px-5' : 'max-w-[460px] h-12'
          }`}
        >
          <div className="flex items-center gap-3 shrink-0">
            <button
              id="btn-open-deck-poster"
              type="button"
              onClick={() => handleAction(onOpenDeckPoster)}
              className="flex items-center gap-1.5 min-h-[38px] text-[13px] font-medium text-[#c2c7ce] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Layers className="w-4 h-4 text-[#9aa1aa]" />
              <span>Baraja</span>
            </button>

            {onOpenShop && (
              <button
                id="btn-open-shop"
                type="button"
                onClick={() => handleAction(onOpenShop)}
                title="Abrir tienda"
                className="flex items-center gap-1.5 min-h-[38px] text-[13px] font-medium text-[#e7a63e] hover:text-[#f2be63] transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
              >
                <ShoppingBag className="w-4 h-4 shrink-0" />
                <span>Tienda</span>
                <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#cfd4da] bg-white/[0.06] px-1.5 py-0.5 rounded">
                  <Coins className="w-3 h-3 text-[#e7a63e]" />
                  {coins}
                </span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {onOpenCloudSync && (
              <button
                id="btn-header-cloud-sync"
                type="button"
                onClick={() => handleAction(onOpenCloudSync)}
                title="Sincronización en la nube"
                className="flex items-center gap-1.5 min-h-[38px] text-[13px] font-medium text-[#c2c7ce] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Cloud className="w-4 h-4 text-[#9aa1aa]" />
                <span>Nube</span>
              </button>
            )}

            <button
              id="btn-menu-share-qr"
              type="button"
              onClick={() => handleAction(() => setShowShareQR(true))}
              aria-label="Compartir por QR"
              title="Compartir por QR"
              className="flex items-center justify-center w-9 h-9 rounded-md text-[#b8bec6] hover:text-white hover:bg-white/[0.06] transition-colors shrink-0 cursor-pointer"
            >
              <QrCode className="w-[18px] h-[18px]" />
            </button>

            <button
              id="btn-menu-toggle-fullscreen"
              type="button"
              onClick={handleToggleFullscreen}
              aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
              title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
              className={`flex items-center justify-center w-9 h-9 rounded-md transition-colors shrink-0 cursor-pointer ${
                isFullscreen
                  ? 'text-[#e7a63e] bg-[#e7a63e]/15 hover:bg-[#e7a63e]/25'
                  : 'text-[#b8bec6] hover:text-white hover:bg-white/[0.06]'
              }`}
            >
              {isFullscreen ? (
                <Minimize2 className="w-[18px] h-[18px]" />
              ) : (
                <Maximize2 className="w-[18px] h-[18px]" />
              )}
            </button>

            <button
              id="btn-open-settings"
              type="button"
              onClick={() => handleAction(onOpenSettings)}
              aria-label="Ajustes"
              title="Ajustes"
              className="flex items-center justify-center w-9 h-9 rounded-md text-[#b8bec6] hover:text-white hover:bg-white/[0.06] transition-colors shrink-0 cursor-pointer"
            >
              <Settings className="w-[18px] h-[18px]" />
            </button>
          </div>
        </div>
      </header>

      {/* ================================================================= */}
      {/* 2. HERO EMBLEM & CLEAN ACTION CONSOLE                             */}
      {/* ================================================================= */}
      <main
        className={`relative z-10 w-full flex-1 flex items-center justify-center ${
          isCompactLandscape
            ? 'max-w-4xl flex-row px-5 py-2 gap-6 overflow-hidden'
            : 'max-w-[400px] flex-col px-5 py-6 gap-7 sm:gap-8'
        }`}
      >
        {/* Emblem resting on a subtle studio contact shadow */}
        <div
          className={`flex flex-col items-center ${
            isCompactLandscape ? 'flex-1 min-w-0 justify-center' : 'w-full'
          }`}
        >
          <div className="relative flex flex-col items-center">
            <div
              aria-hidden="true"
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[82%] aspect-square rounded-full pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle, rgba(231, 166, 62, 0.14) 0%, rgba(20, 23, 25, 0) 68%)',
              }}
            />

            <div
              className={`relative aspect-[1079/771] flex items-center justify-center ${
                isCompactLandscape
                  ? 'w-[200px] sm:w-[230px]'
                  : 'w-full max-w-[260px] sm:max-w-[300px]'
              }`}
              style={{ maxHeight: isCompactLandscape ? '48dvh' : '28dvh' }}
            >
              <img
                src={argentinaLogo}
                alt="Escalera Juego Argentino"
                width={1079}
                height={771}
                decoding="async"
                fetchPriority="high"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain pointer-events-none select-none drop-shadow-[0_14px_24px_rgba(0,0,0,0.65)]"
              />
            </div>

            {/* Quiet contact shadow ellipse like a grounded 3D studio render */}
            <div
              aria-hidden="true"
              className="w-44 h-2.5 rounded-full bg-black/55 blur-md -mt-2 pointer-events-none"
            />
          </div>

          <p
            className={`font-medium tracking-[0.02em] text-[#a2a9b2] text-center ${
              isCompactLandscape ? 'mt-2 text-[12px]' : 'mt-4 text-[13px]'
            }`}
          >
            Naipes españoles <span aria-hidden="true">·</span> 50 cartas <span aria-hidden="true">·</span> 9 rondas
          </p>

          {canResume && activeGame && (
            <p
              className={`font-normal text-[#cfd4da] tabular-nums text-center ${
                isCompactLandscape ? 'mt-1 text-[11.5px]' : 'mt-1.5 text-[12.5px]'
              }`}
            >
              Guardada: ronda {activeGame.roundNumber} de 9
              <span aria-hidden="true"> · </span>
              {activeGame.playerScore} – {activeGame.aiScore} pts
              {activeGame.playerCount && activeGame.playerCount > 2
                ? ` · ${activeGame.playerCount}J`
                : ''}
            </p>
          )}
        </div>

        {/* Minimal tactile Blender-style control stack */}
        <div
          className={`flex flex-col ${
            isCompactLandscape ? 'w-[300px] sm:w-[340px] shrink-0 gap-2' : 'w-full gap-3'
          }`}
        >
          {/* Primary single focal button */}
          <div className={`flex flex-col ${isCompactLandscape ? 'gap-1.5' : 'gap-2'}`}>
            <button
              id="btn-resume-game"
              type="button"
              onClick={() => handleAction(canResume ? onResumeGame : onNewGame)}
              className={`studio-btn-primary w-full px-5 rounded-[8px] flex items-center justify-center gap-2.5 font-sans font-semibold tracking-[0.01em] whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e7a63e]/70 ${
                isCompactLandscape ? 'min-h-[42px] text-[14px]' : 'min-h-[52px] text-[15px]'
              }`}
            >
              <Play className="w-4 h-4 fill-current shrink-0" />
              <span>{canResume ? 'Continuar partida' : 'Jugar'}</span>
            </button>

            {canResume && (
              <button
                id="btn-new-game-overwrite"
                type="button"
                onClick={() => handleAction(onNewGame)}
                className={`studio-btn-secondary w-full px-4 rounded-[8px] flex items-center justify-center gap-2 font-sans font-medium whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 ${
                  isCompactLandscape ? 'min-h-[38px] text-[13px]' : 'min-h-[44px] text-[13.5px]'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#a4abb4] shrink-0" />
                <span>Nueva partida</span>
              </button>
            )}
          </div>

          {/* Single unified segmented studio shelf for alternate modes (zero badge clutter) */}
          <div className="studio-panel w-full rounded-[8px] p-1 grid grid-cols-3 divide-x divide-white/[0.06]">
            <button
              id="btn-open-table-34"
              type="button"
              onClick={() => handleAction(onOpenTable34Players || onNewGame)}
              className={`group px-1.5 rounded-[6px] hover:bg-white/[0.05] active:bg-black/25 transition-colors flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                isCompactLandscape ? 'min-h-[42px]' : 'min-h-[50px]'
              }`}
            >
              <div className="flex items-center gap-1 text-[11.5px] sm:text-[12px] font-medium text-[#e2e5e9] whitespace-nowrap">
                <Users className="w-3.5 h-3.5 text-[#d49635] shrink-0" />
                <span>Mesa 3–4J</span>
              </div>
              <span className="text-[9.5px] sm:text-[10px] text-[#8d949e] font-normal whitespace-nowrap">
                100 cartas
              </span>
            </button>

            <button
              id="btn-open-multiplayer"
              type="button"
              onClick={() => handleAction(onOpenMultiplayer)}
              className={`group px-1.5 rounded-[6px] hover:bg-white/[0.05] active:bg-black/25 transition-colors flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                isCompactLandscape ? 'min-h-[42px]' : 'min-h-[50px]'
              }`}
            >
              <div className="flex items-center gap-1 text-[11.5px] sm:text-[12px] font-medium text-[#e2e5e9] whitespace-nowrap">
                <Globe className="w-3.5 h-3.5 text-[#7cb2c8] shrink-0" />
                <span>Crear sala</span>
              </div>
              <span
                className={`text-[9.5px] sm:text-[10px] font-normal whitespace-nowrap ${
                  savedRoomCode ? 'text-[#e7a63e]' : 'text-[#8d949e]'
                }`}
              >
                {savedRoomCode ? `Retomar ${savedRoomCode}` : 'Con amigos'}
              </span>
            </button>

            <button
              id="btn-open-tournament"
              type="button"
              onClick={() => handleAction(onOpenTournament || onNewGame)}
              className={`group px-1.5 rounded-[6px] hover:bg-white/[0.05] active:bg-black/25 transition-colors flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                isCompactLandscape ? 'min-h-[42px]' : 'min-h-[50px]'
              }`}
            >
              <div className="flex items-center gap-1 text-[11.5px] sm:text-[12px] font-medium text-[#e2e5e9] whitespace-nowrap">
                <Trophy className="w-3.5 h-3.5 text-[#e7a63e] shrink-0" />
                <span>Torneo</span>
              </div>
              <span className="text-[9.5px] sm:text-[10px] text-[#8d949e] font-normal whitespace-nowrap">
                Mundial
              </span>
            </button>
          </div>

          {isCompactLandscape && (
            <div className="flex flex-col items-center gap-1 pt-0.5">
              <nav
                aria-label="Información del juego"
                className="flex items-center justify-center gap-4 text-[12.5px] font-medium text-[#98a0aa]"
              >
                <button
                  id="btn-open-tutorial"
                  type="button"
                  onClick={() => handleAction(onOpenTutorial)}
                  className="min-h-[30px] px-1 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                >
                  Tutorial
                </button>
                <span aria-hidden="true" className="text-white/15">·</span>
                <button
                  id="btn-open-rules"
                  type="button"
                  onClick={() => handleAction(onOpenRules)}
                  className="min-h-[30px] px-1 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                >
                  Reglas
                </button>
                <span aria-hidden="true" className="text-white/15">·</span>
                <button
                  id="btn-open-stats"
                  type="button"
                  onClick={() => handleAction(onOpenStats)}
                  className="min-h-[30px] px-1 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                >
                  Logros
                </button>
              </nav>
              <PWAInstallButton />
            </div>
          )}
        </div>
      </main>

      {/* ================================================================= */}
      {/* 3. QUIET FOOTER LINKS (portrait only; tucked inside right col in landscape) */}
      {/* ================================================================= */}
      {!isCompactLandscape && (
        <footer className="relative z-20 w-full max-w-[400px] px-5 pb-5 pt-2 flex flex-col items-center gap-3 shrink-0">
          <PWAInstallButton />

          <nav
            aria-label="Información del juego"
            className="flex items-center justify-center gap-5 text-[13px] font-medium text-[#98a0aa]"
          >
            <button
              id="btn-open-tutorial"
              type="button"
              onClick={() => handleAction(onOpenTutorial)}
              className="min-h-[36px] px-1 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              Tutorial
            </button>
            <span aria-hidden="true" className="text-white/15">·</span>
            <button
              id="btn-open-rules"
              type="button"
              onClick={() => handleAction(onOpenRules)}
              className="min-h-[36px] px-1 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              Reglas
            </button>
            <span aria-hidden="true" className="text-white/15">·</span>
            <button
              id="btn-open-stats"
              type="button"
              onClick={() => handleAction(onOpenStats)}
              className="min-h-[36px] px-1 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              Logros
            </button>
          </nav>
        </footer>
      )}

      {showShareQR && (
        <Suspense fallback={null}>
          <ShareQRModal
            isOpen={showShareQR}
            onClose={() => setShowShareQR(false)}
          />
        </Suspense>
      )}
    </div>
  );
};
