import React from 'react';
import { ChevronRight, RotateCcw, Trophy } from 'lucide-react';
import type { MultiplayerRoomState, RoundObjective } from '../types';

interface MultiplayerRoundEndModalProps {
  roomState: MultiplayerRoomState;
  myPlayerId: string;
  isHost: boolean;
  currentObjective: RoundObjective;
  rivalName?: string;
  onNextRound: () => void;
  onRematch?: () => void;
  onLeaveRoom: () => void;
}

export const MultiplayerRoundEndModal: React.FC<MultiplayerRoundEndModalProps> = ({
  roomState,
  myPlayerId,
  isHost,
  currentObjective,
  rivalName,
  onNextRound,
  onRematch,
  onLeaveRoom,
}) => {
  const hostName = roomState.players.find((p) => p.isHost)?.name || rivalName || 'el anfitrión';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0b0d0e]/85 backdrop-blur-sm animate-fadeIn">
      <div className="studio-panel rounded-xl border border-white/[0.09] max-w-sm w-full overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.75)]">
        <div className="px-4 py-3 bg-[#16191c] border-b border-white/[0.06] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[#e7a63e]" />
            <h3 className="text-[14px] font-semibold text-[#e8eaed]">
              {roomState.status === 'game_end'
                ? 'Partida finalizada'
                : `Ronda ${roomState.roundNumber}/9 terminada`}
            </h3>
          </div>
          <span className="text-[11px] text-[#8d949e] font-mono">{currentObjective.code}</span>
        </div>

        <div className="p-4 space-y-3">
          {roomState.lastAction?.description && (
            <p className="text-[12px] text-[#cfd4da]">{roomState.lastAction.description}</p>
          )}

          <div className="space-y-1.5">
            {[...roomState.players]
              .sort((a, b) => a.score - b.score)
              .map((p, idx) => {
                const isMe = p.id === myPlayerId;
                const latestRound =
                  roomState.roundScoresHistory?.[roomState.roundScoresHistory.length - 1];
                const detail = latestRound?.playersDetails?.find((d) => d.id === p.id);
                return (
                  <div
                    key={p.id}
                    className={`p-2.5 rounded-lg border flex items-center justify-between ${
                      idx === 0
                        ? 'bg-[#211d17] border-[#e7a63e]/45'
                        : 'bg-[#171c20] border-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[12px] font-semibold text-[#e8eaed] truncate">
                        {p.name} {isMe ? '(Tú)' : ''}
                      </span>
                      {detail && (
                        <span className="text-[11px] text-[#8d949e] tabular-nums">
                          +{detail.roundScore} pts
                        </span>
                      )}
                    </div>
                    <span className="text-[13px] font-semibold text-[#e7a63e] tabular-nums">
                      {p.score} pts
                    </span>
                  </div>
                );
              })}
          </div>
        </div>

        <div className="px-4 py-3 bg-[#16191c] border-t border-white/[0.06] flex flex-col gap-2">
          {roomState.status === 'round_end' ? (
            isHost ? (
              <button
                type="button"
                onClick={onNextRound}
                className="studio-btn-primary w-full py-2.5 rounded-lg text-[13px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Siguiente ronda ({roomState.roundNumber + 1}/9)</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <p className="text-center text-[12px] text-[#9aa2ac] py-1">
                Esperando a que {hostName} pase a la ronda siguiente…
              </p>
            )
          ) : (
            <>
              {isHost && onRematch && (
                <button
                  type="button"
                  onClick={onRematch}
                  className="studio-btn-primary w-full py-2.5 rounded-lg text-[13px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Jugar revancha</span>
                </button>
              )}
              <button
                type="button"
                onClick={onLeaveRoom}
                className="studio-btn-secondary w-full py-2 rounded-lg text-[12.5px] font-medium cursor-pointer"
              >
                Volver al menú
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
