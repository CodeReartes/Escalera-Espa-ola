import React, { useState, useEffect, useCallback } from 'react';
import { X, AlertCircle, Play, Lock, Globe, RefreshCw, Search, Users } from 'lucide-react';
import { AudioManager } from '../utils/AudioManager';
import { useIsCompactLandscape } from '../hooks/useIsCompactLandscape';
import { getApiUrl, getMultiplayerConnectErrorMessage } from '../utils/apiConfig';
import { PublicRoomSummary } from '../types';

export interface SavedRoomBannerInfo {
  roomCode: string;
  playerName: string;
  status: 'lobby' | 'playing' | 'round_end' | 'game_end';
  roundNumber: number;
  isMyTurn: boolean;
  playerCount: number;
}

interface MultiplayerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateRoom: (playerName: string, maxPlayers: 2 | 3 | 4, isPublic: boolean) => Promise<void>;
  onJoinRoom: (roomCode: string, playerName: string) => Promise<void>;
  onQuickMatch?: (playerName: string, maxPlayers: 2 | 3 | 4) => Promise<void>;
  savedRoom?: SavedRoomBannerInfo | null;
  onResumeSavedRoom?: () => Promise<void>;
  onDiscardSavedRoom?: () => void;
  isLoading?: boolean;
  error?: string | null;
  initialRoomCode?: string | null;
}

const PLAYER_NAME_KEY = 'escalera_espanola_mp_name_v1';

export const MultiplayerModal: React.FC<MultiplayerModalProps> = ({
  isOpen,
  onClose,
  onCreateRoom,
  onJoinRoom,
  onQuickMatch,
  savedRoom = null,
  onResumeSavedRoom,
  onDiscardSavedRoom,
  isLoading = false,
  error = null,
  initialRoomCode = null,
}) => {
  const isCompactLandscape = useIsCompactLandscape();
  const [tab, setTab] = useState<'create' | 'join' | 'public'>(
    initialRoomCode ? 'join' : 'create'
  );
  const [maxPlayers, setMaxPlayers] = useState<2 | 3 | 4>(2);
  const [isPublic, setIsPublic] = useState<boolean>(false);
  const [playerName, setPlayerName] = useState(() => {
    try {
      const saved =
        localStorage.getItem(PLAYER_NAME_KEY) ||
        localStorage.getItem('continental_player_name');
      if (saved) {
        localStorage.setItem(PLAYER_NAME_KEY, saved);
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'Jugador ' + Math.floor(Math.random() * 100);
  });
  const [roomCodeInput, setRoomCodeInput] = useState(initialRoomCode || '');
  const [localError, setLocalError] = useState<string | null>(null);
  const [publicRooms, setPublicRooms] = useState<PublicRoomSummary[]>([]);
  const [loadingPublic, setLoadingPublic] = useState(false);
  const [slowConnect, setSlowConnect] = useState(false);

  useEffect(() => {
    if (isOpen && initialRoomCode) {
      setTab('join');
      setRoomCodeInput(initialRoomCode.toUpperCase());
      setLocalError(null);
    }
  }, [isOpen, initialRoomCode]);

  useEffect(() => {
    if (!isLoading && !loadingPublic) {
      setSlowConnect(false);
      return;
    }
    const timer = setTimeout(() => setSlowConnect(true), 2500);
    return () => clearTimeout(timer);
  }, [isLoading, loadingPublic]);

  const fetchPublicRooms = useCallback(async () => {
    setLoadingPublic(true);
    try {
      const res = await fetch(getApiUrl('/api/rooms/public'));
      if (!res.ok) return;
      const data = await res.json();
      if (data.success && Array.isArray(data.rooms)) {
        setPublicRooms(data.rooms);
      }
    } catch {
      setLocalError(
        getMultiplayerConnectErrorMessage(
          'No se pudo conectar al servidor online. Si estaba en reposo, esperá unos segundos y volvé a intentar.'
        )
      );
    } finally {
      setLoadingPublic(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen && tab === 'public') {
      void fetchPublicRooms();
    }
  }, [isOpen, tab, fetchPublicRooms]);

  if (!isOpen) return null;

  const handleClose = () => {
    AudioManager.playCardClick();
    onClose();
  };

  const handleNameChange = (name: string) => {
    setPlayerName(name);
    try {
      localStorage.setItem(PLAYER_NAME_KEY, name);
    } catch {
      // ignore storage errors
    }
  };

  const handleTabChange = (newTab: 'create' | 'join' | 'public') => {
    AudioManager.playCardClick();
    setTab(newTab);
    setLocalError(null);
  };

  const handleCreate = async () => {
    if (!playerName.trim()) {
      setLocalError('Ingresá tu nombre o apodo.');
      return;
    }
    setLocalError(null);
    AudioManager.playCardClick();
    await onCreateRoom(playerName.trim(), maxPlayers, isPublic);
  };

  const handleJoin = async () => {
    if (!playerName.trim()) {
      setLocalError('Ingresá tu nombre o apodo.');
      return;
    }
    if (!roomCodeInput.trim() || roomCodeInput.trim().length < 4) {
      setLocalError('Ingresá un código de sala válido (ej. AB123).');
      return;
    }
    setLocalError(null);
    AudioManager.playCardClick();
    await onJoinRoom(roomCodeInput.trim().toUpperCase(), playerName.trim());
  };

  const handleQuickMatchClick = async () => {
    if (!onQuickMatch) return;
    if (!playerName.trim()) {
      setLocalError('Ingresá tu nombre o apodo.');
      return;
    }
    setLocalError(null);
    AudioManager.playCardClick();
    await onQuickMatch(playerName.trim(), maxPlayers);
  };

  const handleJoinPublic = async (code: string) => {
    if (!playerName.trim()) {
      setLocalError('Ingresá tu nombre o apodo.');
      return;
    }
    setLocalError(null);
    AudioManager.playCardClick();
    await onJoinRoom(code, playerName.trim());
  };

  const displayError = localError || error;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm select-none animate-fadeIn ${
        isCompactLandscape ? 'p-2' : 'p-4'
      }`}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="multiplayer-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full flex flex-col max-h-[92dvh] bg-[#141719] text-[#e8eaed] rounded-[10px] border border-white/[0.09] shadow-[0_24px_60px_rgba(0,0,0,0.75)] overflow-hidden ${
          isCompactLandscape ? 'max-w-[660px]' : 'max-w-[400px]'
        }`}
      >
        {/* Top studio bar */}
        <header
          className={`shrink-0 px-4 flex items-center justify-between border-b border-white/[0.06] bg-[#16191c] ${
            isCompactLandscape ? 'h-10' : 'h-12'
          }`}
        >
          <h1
            id="multiplayer-modal-title"
            className={`font-sans font-semibold tracking-[0.01em] text-[#e8eaed] ${
              isCompactLandscape ? 'text-[14px]' : 'text-[15px]'
            }`}
          >
            Salas online
          </h1>

          <button
            id="btn-close-multiplayer"
            type="button"
            onClick={handleClose}
            aria-label="Cerrar multijugador"
            title="Cerrar"
            className={`-mr-1.5 rounded-[6px] flex items-center justify-center text-[#9aa1aa] hover:text-white hover:bg-white/[0.06] active:bg-black/25 transition-colors cursor-pointer ${
              isCompactLandscape ? 'w-8 h-8' : 'w-9 h-9'
            }`}
          >
            <X className="w-[18px] h-[18px]" />
          </button>
        </header>

        {/* Form body */}
        <div
          className={`flex-1 min-h-0 overflow-y-auto ${
            isCompactLandscape ? 'p-3 space-y-2.5' : 'p-4 space-y-3.5'
          }`}
          style={{ scrollbarWidth: 'thin', scrollbarColor: '#3a3f46 transparent' }}
        >
          {savedRoom && onResumeSavedRoom && (
            <div className="rounded-[9px] bg-[#211d15] border border-[#e7a63e]/45 p-2.5 flex items-center justify-between gap-2.5">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#e7a63e]">
                  <span>Sala en curso</span>
                  <span className="font-mono text-[#e8eaed] tracking-wider">
                    {savedRoom.roomCode}
                  </span>
                </div>
                <p className="text-[11px] text-[#cfd4da] truncate mt-0.5">
                  {savedRoom.status === 'lobby'
                    ? `En espera · ${savedRoom.playerCount} jug.`
                    : savedRoom.status === 'game_end'
                    ? 'Partida finalizada'
                    : `Ronda ${savedRoom.roundNumber}/9 · ${
                        savedRoom.isMyTurn ? 'Tu turno' : 'En juego'
                      }`}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {onDiscardSavedRoom && (
                  <button
                    type="button"
                    onClick={() => {
                      AudioManager.playCardClick();
                      onDiscardSavedRoom();
                    }}
                    className="px-2 py-1.5 rounded-[6px] text-[11px] font-medium text-[#9aa1aa] hover:text-[#e8eaed] hover:bg-white/[0.06] cursor-pointer"
                  >
                    Salir
                  </button>
                )}
                <button
                  id="btn-resume-online-room"
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    AudioManager.playCardClick();
                    void onResumeSavedRoom();
                  }}
                  className="studio-btn-primary px-3 py-1.5 rounded-[7px] text-[12px] font-semibold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                  <span>Retomar</span>
                </button>
              </div>
            </div>
          )}

          {/* Segmented studio tabs */}
          <div
            role="tablist"
            aria-label="Modo de sala"
            className="grid grid-cols-3 gap-1 p-1 rounded-[8px] bg-[#0f1113] border border-white/[0.06]"
          >
            <button
              id="tab-btn-create-room"
              type="button"
              role="tab"
              aria-selected={tab === 'create'}
              onClick={() => handleTabChange('create')}
              className={`px-1.5 rounded-[6px] text-[12px] font-medium transition-colors cursor-pointer ${
                isCompactLandscape ? 'min-h-[30px]' : 'min-h-[34px]'
              } ${
                tab === 'create'
                  ? 'bg-[#2a2e34] text-[#e7a63e] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                  : 'text-[#9aa1aa] hover:text-[#e8eaed]'
              }`}
            >
              Crear sala
            </button>

            <button
              id="tab-btn-join-room"
              type="button"
              role="tab"
              aria-selected={tab === 'join'}
              onClick={() => handleTabChange('join')}
              className={`px-1.5 rounded-[6px] text-[12px] font-medium transition-colors cursor-pointer ${
                isCompactLandscape ? 'min-h-[30px]' : 'min-h-[34px]'
              } ${
                tab === 'join'
                  ? 'bg-[#2a2e34] text-[#e7a63e] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                  : 'text-[#9aa1aa] hover:text-[#e8eaed]'
              }`}
            >
              Por código
            </button>

            <button
              id="tab-btn-public-rooms"
              type="button"
              role="tab"
              aria-selected={tab === 'public'}
              onClick={() => handleTabChange('public')}
              className={`px-1.5 rounded-[6px] text-[12px] font-medium transition-colors cursor-pointer ${
                isCompactLandscape ? 'min-h-[30px]' : 'min-h-[34px]'
              } ${
                tab === 'public'
                  ? 'bg-[#2a2e34] text-[#e7a63e] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                  : 'text-[#9aa1aa] hover:text-[#e8eaed]'
              }`}
            >
              Públicas
            </button>
          </div>

          <div
            className={
              isCompactLandscape ? 'grid grid-cols-2 gap-3 items-start' : 'space-y-3'
            }
          >
            {/* Player name */}
            <div className="space-y-1.5">
              <label
                htmlFor="input-player-name"
                className="block text-[12px] font-medium text-[#b8bec6]"
              >
                Tu nombre o apodo
              </label>
              <input
                id="input-player-name"
                type="text"
                maxLength={18}
                value={playerName}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="Tu nombre"
                className={`w-full px-3 rounded-[7px] bg-[#0f1113] border border-white/[0.09] text-[14px] text-[#e8eaed] placeholder-[#68707a] focus:outline-none focus:border-[#e7a63e]/70 transition-colors ${
                  isCompactLandscape ? 'h-9' : 'h-10'
                }`}
              />
            </div>

            {/* Contextual tab panel */}
            {tab === 'create' && (
              <div className="space-y-2.5">
                {/* Visibility toggle: Private vs Public */}
                <div className="space-y-1">
                  <span className="block text-[12px] font-medium text-[#b8bec6]">
                    Privacidad de la sala
                  </span>
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-[7px] bg-[#0f1113] border border-white/[0.06]">
                    <button
                      id="btn-room-visibility-private"
                      type="button"
                      aria-pressed={!isPublic}
                      onClick={() => {
                        AudioManager.playCardClick();
                        setIsPublic(false);
                      }}
                      className={`min-h-[34px] px-2 rounded-[5px] text-[12px] font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        !isPublic
                          ? 'bg-[#2a2e34] text-[#e7a63e] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                          : 'text-[#9aa1aa] hover:text-[#e8eaed]'
                      }`}
                    >
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span>Privada</span>
                    </button>
                    <button
                      id="btn-room-visibility-public"
                      type="button"
                      aria-pressed={isPublic}
                      onClick={() => {
                        AudioManager.playCardClick();
                        setIsPublic(true);
                      }}
                      className={`min-h-[34px] px-2 rounded-[5px] text-[12px] font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        isPublic
                          ? 'bg-[#2a2e34] text-[#73b89a] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                          : 'text-[#9aa1aa] hover:text-[#e8eaed]'
                      }`}
                    >
                      <Globe className="w-3.5 h-3.5 shrink-0" />
                      <span>Pública</span>
                    </button>
                  </div>
                </div>

                {/* Max players */}
                <div className="space-y-1">
                  <span className="block text-[12px] font-medium text-[#b8bec6]">
                    Capacidad de la mesa
                  </span>
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-[7px] bg-[#0f1113] border border-white/[0.06]">
                    {([2, 3, 4] as const).map((count) => {
                      const active = maxPlayers === count;
                      return (
                        <button
                          key={count}
                          id={`btn-mp-max-${count}`}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            AudioManager.playCardClick();
                            setMaxPlayers(count);
                          }}
                          className={`min-h-[32px] rounded-[5px] text-[12px] font-medium transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#2a2e34] text-[#e7a63e] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                              : 'text-[#9aa1aa] hover:text-[#e8eaed]'
                          }`}
                        >
                          {count} jug.
                        </button>
                      );
                    })}
                  </div>
                </div>

                <p
                  className={`studio-panel rounded-[8px] text-[11px] leading-snug text-[#a2a9b2] ${
                    isCompactLandscape ? 'px-2.5 py-1.5' : 'px-3 py-2'
                  }`}
                >
                  {isPublic
                    ? 'Cualquiera puede verla en Públicas o entrar con Buscar rival.'
                    : 'Solo entra quien tenga el código de 5 letras. Ideal para esperar amigos.'}
                  {maxPlayers >= 3 ? ' Usa doble baraja (100 cartas).' : ''}
                </p>
              </div>
            )}

            {tab === 'join' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="input-room-code"
                  className="block text-[12px] font-medium text-[#b8bec6]"
                >
                  Código de sala
                </label>
                <input
                  id="input-room-code"
                  type="text"
                  maxLength={6}
                  value={roomCodeInput}
                  onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                  placeholder="AB123"
                  className={`w-full px-3.5 rounded-[7px] bg-[#0f1113] border border-white/[0.09] text-center font-mono text-[16px] font-semibold tracking-[0.22em] text-[#e7a63e] placeholder-[#555c65] uppercase focus:outline-none focus:border-[#e7a63e]/70 transition-colors ${
                    isCompactLandscape ? 'h-9' : 'h-10'
                  }`}
                />
                <p className="text-[11px] text-[#8d949e]">
                  Pedile el código de 5 letras al anfitrión. Sirve para salas privadas y públicas.
                </p>
              </div>
            )}

            {tab === 'public' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-medium text-[#b8bec6] flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-[#73b89a]" />
                    <span>Salas abiertas ({publicRooms.length})</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => void fetchPublicRooms()}
                    disabled={loadingPublic}
                    className="px-2 py-1 rounded-[6px] text-[11px] text-[#9aa1aa] hover:text-[#e8eaed] hover:bg-white/[0.06] flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3 h-3 ${loadingPublic ? 'animate-spin' : ''}`} />
                    <span>Actualizar</span>
                  </button>
                </div>

                <div
                  className={`space-y-1.5 overflow-y-auto pr-0.5 ${
                    isCompactLandscape ? 'max-h-[112px]' : 'max-h-[156px]'
                  }`}
                  style={{ scrollbarWidth: 'thin', scrollbarColor: '#3a3f46 transparent' }}
                >
                  {loadingPublic && publicRooms.length === 0 ? (
                    <div className="p-3 rounded-[8px] bg-[#0f1113] border border-white/[0.05] text-center text-[11.5px] text-[#8d949e]">
                      Buscando salas públicas…
                    </div>
                  ) : publicRooms.length === 0 ? (
                    <div className="p-3 rounded-[8px] bg-[#0f1113] border border-dashed border-white/[0.1] text-center text-[11.5px] text-[#8d949e]">
                      No hay salas públicas esperando ahora. Tocá <span className="text-[#e7a63e] font-medium">Buscar rival</span> para abrir una.
                    </div>
                  ) : (
                    publicRooms.map((room) => (
                      <div
                        key={room.code}
                        className="px-2.5 py-2 rounded-[8px] bg-[#0f1113] border border-white/[0.07] flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0 leading-tight">
                          <div className="text-[12.5px] font-medium text-[#e8eaed] truncate">
                            {room.hostName}
                          </div>
                          <div className="text-[10.5px] text-[#8d949e] flex items-center gap-1.5 mt-0.5">
                            <Users className="w-3 h-3 text-[#73b89a]" />
                            <span>
                              {room.playerCount}/{room.maxPlayers} jug.
                            </span>
                            <span className="font-mono text-[#68707a]">{room.code}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={isLoading}
                          onClick={() => void handleJoinPublic(room.code)}
                          className="px-2.5 py-1.5 rounded-[6px] studio-btn-secondary text-[11.5px] font-semibold text-[#e7a63e] hover:border-[#e7a63e]/50 cursor-pointer shrink-0 disabled:opacity-50"
                        >
                          Entrar
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Slow server cold-start hint */}
          {slowConnect && !displayError && (
            <div className="rounded-[7px] px-3 py-2 bg-[#211d15] border border-[#e7a63e]/40 flex items-center gap-2 text-[12px] text-[#e8d5a8]">
              <RefreshCw className="w-3.5 h-3.5 text-[#e7a63e] animate-spin shrink-0" />
              <span>Conectando con el servidor… si estaba en reposo puede tardar unos segundos.</span>
            </div>
          )}

          {/* Error alert */}
          {displayError && (
            <div
              role="alert"
              className={`rounded-[7px] px-3 bg-[#2a1618] border border-[#9b3434]/60 flex items-center gap-2 text-[12px] text-[#f3b5b5] ${
                isCompactLandscape ? 'py-1.5' : 'py-2 text-[12.5px]'
              }`}
            >
              <AlertCircle className="w-4 h-4 text-[#e06c6c] shrink-0" />
              <span>{displayError}</span>
            </div>
          )}
        </div>

        {/* Minimal studio footer */}
        <footer
          className={`shrink-0 border-t border-white/[0.06] bg-[#16191c] ${
            isCompactLandscape ? 'px-3 py-2' : 'px-4 py-2.5'
          }`}
        >
          {tab === 'create' && (
            <button
              id="btn-create-room-action"
              type="button"
              onClick={handleCreate}
              disabled={isLoading}
              className={`studio-btn-primary w-full rounded-[8px] font-sans font-semibold text-[14px] flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer ${
                isCompactLandscape ? 'min-h-[38px]' : 'min-h-[44px]'
              }`}
            >
              {isPublic ? <Globe className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              <span>
                {isLoading
                  ? 'Creando sala…'
                  : isPublic
                  ? 'Crear sala pública'
                  : 'Crear sala privada'}
              </span>
            </button>
          )}
          {tab === 'join' && (
            <button
              id="btn-join-room-action"
              type="button"
              onClick={handleJoin}
              disabled={isLoading}
              className={`studio-btn-primary w-full rounded-[8px] font-sans font-semibold text-[14px] disabled:opacity-50 cursor-pointer ${
                isCompactLandscape ? 'min-h-[38px]' : 'min-h-[44px]'
              }`}
            >
              {isLoading ? 'Conectando…' : 'Entrar a la sala'}
            </button>
          )}
          {tab === 'public' && (
            <button
              id="btn-quick-match-action"
              type="button"
              onClick={() => void handleQuickMatchClick()}
              disabled={isLoading || !onQuickMatch}
              className={`studio-btn-primary w-full rounded-[8px] font-sans font-semibold text-[14px] flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer ${
                isCompactLandscape ? 'min-h-[38px]' : 'min-h-[44px]'
              }`}
            >
              <Search className="w-4 h-4" />
              <span>{isLoading ? 'Buscando rival…' : 'Buscar rival ahora'}</span>
            </button>
          )}
        </footer>
      </div>
    </div>
  );
};
