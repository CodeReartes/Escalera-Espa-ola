import React from 'react';
import { X } from 'lucide-react';
import { RoundResult } from '../types';
import { ROUND_OBJECTIVES } from '../config/GameRulesConfig';

interface RoundBreakdownModalProps {
  isOpen: boolean;
  onClose: () => void;
  roundHistory?: RoundResult[];
  currentRound?: number;
}

export const RoundBreakdownModal: React.FC<RoundBreakdownModalProps> = ({
  isOpen,
  onClose,
  roundHistory = [],
  currentRound,
}) => {
  if (!isOpen) return null;

  const sampleResult = roundHistory.find((r) => r.playersDetails && r.playersDetails.length > 0);
  const playersList = sampleResult?.playersDetails || null;
  const hasMulti = Boolean(playersList && playersList.length > 2);

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-4 bg-[#0b0d0e]/80 backdrop-blur-sm select-none"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="studio-panel relative w-full max-w-[440px] rounded-xl border border-white/[0.08] shadow-[0_24px_60px_rgba(0,0,0,0.65)] flex flex-col max-h-[88dvh] overflow-hidden text-[#e8eaed]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-[#16191c] border-b border-white/[0.06] shrink-0">
          <div className="flex items-baseline gap-2 min-w-0">
            <h3 className="text-[15px] font-semibold tracking-tight text-[#e8eaed]">
              Desglose
            </h3>
            <span className="text-[12px] text-[#7f8791] tabular-nums">9 rondas</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar desglose"
            className="w-7 h-7 rounded-md bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.06] text-[#9aa2ac] hover:text-[#e8eaed] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Table Body */}
        <div className="flex-1 min-h-0 overflow-y-auto bg-[#141719] px-2 sm:px-3 py-1.5">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] text-[10px] font-semibold uppercase tracking-wider text-[#8d949e]">
                <th className="py-2 pl-2 pr-1 text-center w-9">R</th>
                <th className="py-2 px-2">Objetivo</th>
                {hasMulti && playersList ? (
                  playersList.map((p) => (
                    <th key={p.id} className="py-2 px-1.5 text-right">
                      <span className="inline-block truncate max-w-[54px] align-bottom">
                        {p.name}
                      </span>
                    </th>
                  ))
                ) : (
                  <>
                    <th className="py-2 px-2 text-right text-[#e7a63e]">Tú</th>
                    <th className="py-2 px-2 text-right text-[#7cb2c8]">IA</th>
                    <th className="py-2 pl-2 pr-2 text-right text-[#cfd4da]">Total</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {ROUND_OBJECTIVES.map((obj) => {
                const res = roundHistory.find((r) => r.roundNumber === obj.roundNumber);
                const isCurrent = currentRound === obj.roundNumber;

                return (
                  <tr
                    key={obj.roundNumber}
                    className={`transition-colors ${
                      isCurrent ? 'bg-[#22262c]' : 'hover:bg-white/[0.025]'
                    }`}
                  >
                    <td className="py-2.5 pl-2 pr-1 text-center tabular-nums align-middle">
                      <span
                        className={`inline-flex items-center justify-center w-5 h-5 rounded text-[11px] font-semibold ${
                          isCurrent
                            ? 'bg-[#e7a63e]/15 text-[#e7a63e]'
                            : 'text-[#8d949e]'
                        }`}
                      >
                        {obj.roundNumber}
                      </span>
                    </td>

                    <td className="py-2.5 px-2 align-middle">
                      <div className="flex flex-col leading-tight">
                        <span className="text-[12px] font-semibold text-[#e8eaed]">
                          {obj.code}
                        </span>
                        <span className="text-[11px] text-[#8d949e]">
                          {obj.title}
                        </span>
                      </div>
                    </td>

                    {hasMulti && playersList ? (
                      playersList.map((p) => {
                        const pDetail = res?.playersDetails?.find((d) => d.id === p.id);
                        const score = pDetail ? pDetail.roundScore : 0;
                        return (
                          <td
                            key={p.id}
                            className={`py-2.5 px-1.5 text-right text-[12px] tabular-nums align-middle ${
                              res ? 'font-medium text-[#cfd4da]' : 'text-[#5b626b]'
                            }`}
                          >
                            {res ? (score >= 0 ? `+${score}` : `${score}`) : '—'}
                          </td>
                        );
                      })
                    ) : (
                      <>
                        <td
                          className={`py-2.5 px-2 text-right text-[12px] tabular-nums align-middle ${
                            res ? 'font-medium text-[#e7a63e]' : 'text-[#5b626b]'
                          }`}
                        >
                          {res
                            ? res.playerRoundScore >= 0
                              ? `+${res.playerRoundScore}`
                              : `${res.playerRoundScore}`
                            : '—'}
                        </td>
                        <td
                          className={`py-2.5 px-2 text-right text-[12px] tabular-nums align-middle ${
                            res ? 'font-medium text-[#7cb2c8]' : 'text-[#5b626b]'
                          }`}
                        >
                          {res
                            ? res.aiRoundScore >= 0
                              ? `+${res.aiRoundScore}`
                              : `${res.aiRoundScore}`
                            : '—'}
                        </td>
                        <td
                          className={`py-2.5 pl-2 pr-2 text-right text-[12px] tabular-nums align-middle ${
                            res ? 'font-semibold text-[#e8eaed]' : 'text-[#5b626b]'
                          }`}
                        >
                          {res ? res.playerTotalScore : '—'}
                        </td>
                      </>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="px-4 py-3 bg-[#16191c] border-t border-white/[0.06] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="studio-btn-primary w-full py-2.5 rounded-lg text-[13px] font-semibold cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
