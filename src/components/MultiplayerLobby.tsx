import React, { useState } from 'react';
import { Users, Copy, Check, Play, LogOut, UserCheck, Clock, Share2, Globe, Lock, Maximize2, Minimize2, MessageCircle } from 'lucide-react';
import { MultiplayerRoomState } from '../types';
import { AudioManager } from '../utils/AudioManager';
import { getRoundObjective } from '../config/GameRulesConfig';
import { useIsCompactLandscape } from '../hooks/useIsCompactLandscape';
import { useFullscreen } from '../hooks/useFullscreen';
import { buildRoomJoinUrl, buildWhatsAppInviteUrl } from '../utils/roomShare';

interface MultiplayerLobbyProps {
  roomState: MultiplayerRoomState;
  myPlayerId: string;
  onStartGame: () => void;
  onLeaveRoom: () => void;
}

export const MultiplayerLobby: React.FC<MultiplayerLobbyProps> = ({
  roomState,
  myPlayerId,
  onStartGame,
  onLeaveRoom,
}) => {
  const [copied, setCopied] = useState(false);
  const isCompactLandscape = useIsCompactLandscape();
  const { isFullscreen, toggleFullscreen } = useFullscreen();
  const isHost = roomState.hostId === myPlayerId;
  const maxPlayers = roomState.maxPlayers || 2;
  const isRoomReady = roomState.players.length >= 2;
  const currentObjective = getRoundObjective(1);

  const handleCopyCode = async () => {
    AudioManager.playCardClick();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(roomState.code);
      } else {
        throw new Error('clipboard unavailable');
      }
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = roomState.code;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
      } catch {
        // ignore fallback error
      }
      document.body.removeChild(textarea);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShareCode = async () => {
    AudioManager.playCardClick();
    const joinUrl = buildRoomJoinUrl(roomState.code);
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'Escalera Real',
          text: `Entrá a mi mesa online con el código ${roomState.code}:`,
          url: joinUrl,
        });
        return;
      } catch {
        // user cancelled or unavailable; fall back to copy
      }
    }
    void handleCopyCode();
  };

  const whatsappInviteUrl = buildWhatsAppInviteUrl(roomState.code);

  return (
    <div className="relative w-full h-[100dvh] max-h-[100dvh] bg-[#141719] text-[#e8eaed] flex flex-col justify-between select-none overflow-hidden">
      {/* Top Studio Header */}
      <header
        className={`shrink-0 border-b border-white/[0.06] bg-[#16191c] px-4 flex items-center justify-between ${
          isCompactLandscape ? 'h-11' : 'h-13'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-[7px] bg-[#242018] border border-[#e7a63e]/40 flex items-center justify-center text-[#e7a63e] shrink-0">
            <Users className="w-4 h-4" />
          </div>
          <div className="min-w-0 leading-tight">
            <h1 className="text-[13.5px] font-semibold text-[#e8eaed] truncate">
              Mesa online · {maxPlayers} jugadores
            </h1>
            <p className="text-[11px] text-[#8d949e] truncate flex items-center gap-1">
              {roomState.isPublic ? (
                <Globe className="w-3 h-3 text-[#73b89a] shrink-0" />
              ) : (
                <Lock className="w-3 h-3 text-[#e7a63e] shrink-0" />
              )}
              <span>
                {roomState.isPublic
                  ? 'Pública · Visible en salas'
                  : 'Privada · Solo con código'}
                {maxPlayers >= 3 ? ' · Doble baraja' : ''}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            id="btn-lobby-fullscreen"
            type="button"
            onClick={() => {
              AudioManager.playCardClick();
              void toggleFullscreen();
            }}
            aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
            title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
            className={`w-8 h-8 rounded-[7px] border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
              isFullscreen
                ? 'bg-[#2e271c] border-[#e7a63e]/50 text-[#e7a63e]'
                : 'bg-[#23272c] hover:bg-[#2c3138] border-white/[0.08] text-[#cfd4da] hover:text-[#e8eaed]'
            }`}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>

          <button
            id="btn-lobby-leave"
            type="button"
            onClick={() => {
              AudioManager.playCardClick();
              onLeaveRoom();
            }}
            className="px-3 py-1.5 rounded-[7px] bg-[#2a1618] hover:bg-[#381d20] text-[#f3b5b5] text-[12px] font-medium border border-[#9b3434]/50 flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Salir</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main
        className={`flex-1 min-h-0 overflow-y-auto flex items-center justify-center ${
          isCompactLandscape ? 'p-3' : 'p-4'
        }`}
      >
        <div
          className={`w-full mx-auto ${
            isCompactLandscape
              ? 'max-w-3xl grid grid-cols-2 gap-3 items-stretch'
              : 'max-w-md space-y-3.5'
          }`}
        >
          {/* Room Code Card */}
          <section className="studio-panel rounded-[10px] border border-white/[0.08] p-4 flex flex-col justify-between text-center space-y-3">
            <div className="space-y-1">
              <span className="text-[11px] font-semibold text-[#e7a63e] uppercase tracking-[0.14em]">
                Código de la mesa
              </span>
              <p className="text-[12px] text-[#9aa2ac]">
                Compartilo con tu rival para jugar juntos
              </p>
            </div>

            <div className="flex items-center justify-center gap-2">
              <div
                id="lobby-room-code-display"
                className="px-5 py-2.5 bg-[#0f1113] rounded-[8px] border border-[#e7a63e]/45 text-3xl sm:text-4xl font-mono font-bold tracking-[0.2em] text-[#e7a63e] shadow-inner select-text"
              >
                {roomState.code}
              </div>

              <button
                id="btn-copy-room-code"
                type="button"
                onClick={() => void handleCopyCode()}
                className={`h-12 w-12 rounded-[8px] border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                  copied
                    ? 'bg-[#1c3329] border-[#73b89a]/60 text-[#73b89a]'
                    : 'studio-btn-primary'
                }`}
                title={copied ? 'Código copiado' : 'Copiar código'}
                aria-label="Copiar código"
              >
                {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
              </button>

              <button
                id="btn-share-room-code"
                type="button"
                onClick={() => void handleShareCode()}
                className="h-12 w-12 rounded-[8px] studio-btn-secondary flex items-center justify-center cursor-pointer shrink-0"
                title="Compartir código"
                aria-label="Compartir código"
              >
                <Share2 className="w-4.5 h-4.5 text-[#cfd4da]" />
              </button>
            </div>

            {copied && (
              <p className="text-[11.5px] font-medium text-[#73b89a]">
                Código {roomState.code} copiado al portapapeles
              </p>
            )}

            <a
              id="btn-invite-whatsapp"
              href={whatsappInviteUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => AudioManager.playCardClick()}
              className="w-full min-h-[38px] px-3 rounded-[8px] bg-[#1a3326] hover:bg-[#214231] border border-[#3aa76d]/45 text-[#8ce0b3] text-[12.5px] font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>Invitar por WhatsApp</span>
            </a>

            <div className="pt-1 border-t border-white/[0.06] text-[11px] text-[#8d949e]">
              Ronda 1: <span className="text-[#e7a63e] font-semibold">{currentObjective.code}</span> · {currentObjective.title}
            </div>
          </section>

          {/* Players & Start Action */}
          <section className="studio-panel rounded-[10px] border border-white/[0.08] p-4 flex flex-col justify-between space-y-3">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-2">
                <h2 className="text-[12px] font-semibold text-[#e8eaed] uppercase tracking-wide flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#e7a63e]" />
                  <span>Jugadores ({roomState.players.length}/{maxPlayers})</span>
                </h2>
                <span
                  className={`text-[11px] font-medium ${
                    isRoomReady ? 'text-[#73b89a]' : 'text-[#8d949e]'
                  }`}
                >
                  {roomState.players.length >= maxPlayers
                    ? 'Mesa completa'
                    : isRoomReady
                    ? 'Lista para iniciar'
                    : 'Esperando rival'}
                </span>
              </div>

              <div className="space-y-2">
                {roomState.players.map((p) => {
                  const isMe = p.id === myPlayerId;
                  return (
                    <div
                      key={p.id}
                      className={`p-2.5 rounded-[8px] border flex items-center justify-between gap-2 ${
                        isMe
                          ? 'bg-[#211d17] border-[#e7a63e]/45'
                          : 'bg-[#171d22] border-[#7cb2c8]/30'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-[7px] border flex items-center justify-center font-semibold text-[13px] shrink-0 ${
                            isMe
                              ? 'bg-[#2b2418] border-[#e7a63e]/50 text-[#e7a63e]'
                              : 'bg-[#1b252c] border-[#7cb2c8]/40 text-[#7cb2c8]'
                          }`}
                        >
                          {p.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="leading-tight min-w-0">
                          <div className="text-[13px] font-semibold text-[#e8eaed] flex items-center gap-1.5 truncate">
                            <span className="truncate">{p.name}</span>
                            {isMe && (
                              <span className="text-[9.5px] bg-[#e7a63e] text-[#16120b] font-bold px-1.5 py-[1px] rounded">
                                Tú
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-[#8d949e]">
                            {p.isHost ? 'Anfitrión' : 'Invitado'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 text-[11px] text-[#73b89a] font-medium bg-[#16231e] px-2 py-1 rounded-md border border-[#73b89a]/30 shrink-0">
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Listo</span>
                      </div>
                    </div>
                  );
                })}

                {roomState.players.length < maxPlayers && (
                  <div className="p-3 rounded-[8px] border border-dashed border-white/[0.14] bg-[#0f1113]/60 flex items-center justify-center gap-2 text-[#8d949e] text-[12px]">
                    <Clock className="w-3.5 h-3.5 animate-pulse text-[#e7a63e]" />
                    <span>
                      {maxPlayers - roomState.players.length === 1
                        ? 'Esperando 1 jugador más…'
                        : `Esperando hasta ${maxPlayers - roomState.players.length} jugadores más…`}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Host / Guest footer action */}
            <div className="pt-1">
              {isHost ? (
                <button
                  id="btn-host-start-game"
                  type="button"
                  onClick={() => {
                    AudioManager.playCardClick();
                    onStartGame();
                  }}
                  disabled={!isRoomReady}
                  className={`w-full py-3 px-4 rounded-[8px] font-semibold text-[13.5px] flex items-center justify-center gap-2 transition-colors ${
                    isRoomReady
                      ? 'studio-btn-primary cursor-pointer'
                      : 'bg-[#1a1d21] text-[#5c636c] border border-white/[0.06] cursor-not-allowed'
                  }`}
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>
                    {isRoomReady
                      ? 'Comenzar partida'
                      : 'Esperando al segundo jugador…'}
                  </span>
                </button>
              ) : (
                <div className="p-3 bg-[#101316] border border-white/[0.08] rounded-[8px] text-center text-[12px] text-[#cfd4da]">
                  Esperando que <span className="text-[#e7a63e] font-semibold">{roomState.players.find((p) => p.isHost)?.name || 'el anfitrión'}</span> inicie la partida…
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
