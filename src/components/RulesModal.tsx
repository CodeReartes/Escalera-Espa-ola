import React, { useState } from 'react';
import { X, ChevronRight, ChevronLeft } from 'lucide-react';
import { ROUND_OBJECTIVES } from '../config/GameRulesConfig';
import { AudioManager } from '../utils/AudioManager';
import { Suit } from '../types';
import { getCardAssetId, getCardImageUrl } from '../assets/cardAssets';

interface RulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type TabType = 'rondas' | 'combinaciones' | 'puntuacion' | '100cartas';

interface MiniCard {
  value: number;
  suit: Suit;
}

interface RoundExampleConfig {
  groups: {
    type: 'J' | 'E';
    cards: MiniCard[];
  }[];
}

const SUIT_LABELS: Record<Suit, string> = {
  oros: 'Oros',
  copas: 'Copas',
  espadas: 'Espadas',
  bastos: 'Bastos',
  comodin: 'Comodín',
};

const COMPACT_ROUND_TITLES: Record<number, string> = {
  1: '1 Juego',
  2: '1 Escalera',
  3: '2 Juegos',
  4: '2 Escaleras',
  5: '1J + 1E',
  6: '2J + 1E',
  7: '2E + 1J',
  8: '3 Juegos',
  9: '3 Escaleras',
};

// Authentic example cards mapped directly to the real Spanish deck images
const ROUND_CARD_EXAMPLES: Record<number, RoundExampleConfig> = {
  1: {
    groups: [
      {
        type: 'J',
        cards: [
          { value: 12, suit: 'oros' },
          { value: 12, suit: 'copas' },
          { value: 12, suit: 'espadas' },
        ],
      },
    ],
  },
  2: {
    groups: [
      {
        type: 'E',
        cards: [
          { value: 4, suit: 'espadas' },
          { value: 5, suit: 'espadas' },
          { value: 6, suit: 'espadas' },
          { value: 7, suit: 'espadas' },
        ],
      },
    ],
  },
  3: {
    groups: [
      {
        type: 'J',
        cards: [
          { value: 3, suit: 'oros' },
          { value: 3, suit: 'copas' },
          { value: 3, suit: 'bastos' },
        ],
      },
      {
        type: 'J',
        cards: [
          { value: 7, suit: 'oros' },
          { value: 7, suit: 'copas' },
          { value: 7, suit: 'espadas' },
        ],
      },
    ],
  },
  4: {
    groups: [
      {
        type: 'E',
        cards: [
          { value: 1, suit: 'oros' },
          { value: 2, suit: 'oros' },
          { value: 3, suit: 'oros' },
          { value: 4, suit: 'oros' },
        ],
      },
      {
        type: 'E',
        cards: [
          { value: 4, suit: 'espadas' },
          { value: 5, suit: 'espadas' },
          { value: 6, suit: 'espadas' },
          { value: 7, suit: 'espadas' },
        ],
      },
    ],
  },
  5: {
    groups: [
      {
        type: 'J',
        cards: [
          { value: 10, suit: 'oros' },
          { value: 10, suit: 'copas' },
          { value: 10, suit: 'espadas' },
        ],
      },
      {
        type: 'E',
        cards: [
          { value: 1, suit: 'bastos' },
          { value: 2, suit: 'bastos' },
          { value: 3, suit: 'bastos' },
          { value: 4, suit: 'bastos' },
        ],
      },
    ],
  },
  6: {
    groups: [
      {
        type: 'J',
        cards: [
          { value: 3, suit: 'oros' },
          { value: 3, suit: 'copas' },
          { value: 3, suit: 'bastos' },
        ],
      },
      {
        type: 'J',
        cards: [
          { value: 7, suit: 'oros' },
          { value: 7, suit: 'copas' },
          { value: 7, suit: 'espadas' },
        ],
      },
      {
        type: 'E',
        cards: [
          { value: 1, suit: 'espadas' },
          { value: 2, suit: 'espadas' },
          { value: 3, suit: 'espadas' },
          { value: 4, suit: 'espadas' },
        ],
      },
    ],
  },
  7: {
    groups: [
      {
        type: 'E',
        cards: [
          { value: 1, suit: 'oros' },
          { value: 2, suit: 'oros' },
          { value: 3, suit: 'oros' },
          { value: 4, suit: 'oros' },
        ],
      },
      {
        type: 'E',
        cards: [
          { value: 4, suit: 'copas' },
          { value: 5, suit: 'copas' },
          { value: 6, suit: 'copas' },
          { value: 7, suit: 'copas' },
        ],
      },
      {
        type: 'J',
        cards: [
          { value: 12, suit: 'oros' },
          { value: 12, suit: 'copas' },
          { value: 12, suit: 'espadas' },
        ],
      },
    ],
  },
  8: {
    groups: [
      {
        type: 'J',
        cards: [
          { value: 1, suit: 'oros' },
          { value: 1, suit: 'copas' },
          { value: 1, suit: 'espadas' },
        ],
      },
      {
        type: 'J',
        cards: [
          { value: 6, suit: 'oros' },
          { value: 6, suit: 'copas' },
          { value: 6, suit: 'bastos' },
        ],
      },
      {
        type: 'J',
        cards: [
          { value: 12, suit: 'copas' },
          { value: 12, suit: 'espadas' },
          { value: 12, suit: 'bastos' },
        ],
      },
    ],
  },
  9: {
    groups: [
      {
        type: 'E',
        cards: [
          { value: 1, suit: 'oros' },
          { value: 2, suit: 'oros' },
          { value: 3, suit: 'oros' },
          { value: 4, suit: 'oros' },
        ],
      },
      {
        type: 'E',
        cards: [
          { value: 1, suit: 'copas' },
          { value: 2, suit: 'copas' },
          { value: 3, suit: 'copas' },
          { value: 4, suit: 'copas' },
        ],
      },
      {
        type: 'E',
        cards: [
          { value: 4, suit: 'espadas' },
          { value: 5, suit: 'espadas' },
          { value: 6, suit: 'espadas' },
          { value: 7, suit: 'espadas' },
        ],
      },
    ],
  },
};

const TABS: { id: TabType; domId: string; label: string }[] = [
  { id: 'rondas', domId: 'tab-btn-rondas', label: '9 rondas' },
  { id: 'combinaciones', domId: 'tab-btn-combinaciones', label: 'J y E' },
  { id: 'puntuacion', domId: 'tab-btn-puntuacion', label: 'Puntos' },
  { id: '100cartas', domId: 'tab-btn-100cartas', label: '100 cartas' },
];

export const RulesModal: React.FC<RulesModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<TabType>('rondas');
  const [selectedRound, setSelectedRound] = useState<number | null>(null);

  if (!isOpen) return null;

  const handleTabChange = (tab: TabType) => {
    AudioManager.playCardClick();
    setActiveTab(tab);
  };

  const handleClose = () => {
    AudioManager.playCardClick();
    setSelectedRound(null);
    onClose();
  };

  const handleOpenRound = (roundNumber: number) => {
    AudioManager.playCardClick();
    setSelectedRound(roundNumber);
  };

  const handlePrevRound = () => {
    if (selectedRound === null) return;
    AudioManager.playCardClick();
    setSelectedRound(selectedRound === 1 ? 9 : selectedRound - 1);
  };

  const handleNextRound = () => {
    if (selectedRound === null) return;
    AudioManager.playCardClick();
    setSelectedRound(selectedRound === 9 ? 1 : selectedRound + 1);
  };

  const selectedObjective =
    selectedRound !== null
      ? ROUND_OBJECTIVES.find((o) => o.roundNumber === selectedRound) || null
      : null;
  const selectedExample =
    selectedRound !== null ? ROUND_CARD_EXAMPLES[selectedRound] || null : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm select-none sm:p-4 animate-fadeIn"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-modal-title"
    >
      <div
        className="w-full sm:max-w-[460px] h-[100dvh] sm:h-[88dvh] sm:max-h-[780px] flex flex-col bg-[#141719] text-[#e8eaed] sm:rounded-[10px] sm:border sm:border-white/[0.09] sm:shadow-[0_24px_60px_rgba(0,0,0,0.7)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top studio bar */}
        <header className="shrink-0 h-12 px-4 flex items-center justify-between border-b border-white/[0.06] bg-[#16191c]">
          <h1
            id="rules-modal-title"
            className="font-sans font-semibold text-[15px] tracking-[0.01em] text-[#e8eaed]"
          >
            Reglas
          </h1>
          <button
            id="btn-close-rules"
            type="button"
            onClick={handleClose}
            aria-label="Cerrar reglas"
            title="Cerrar"
            className="w-9 h-9 -mr-1.5 rounded-[6px] flex items-center justify-center text-[#9aa1aa] hover:text-white hover:bg-white/[0.06] active:bg-black/25 transition-colors cursor-pointer"
          >
            <X className="w-[18px] h-[18px]" />
          </button>
        </header>

        {/* Segmented studio tabs */}
        <div className="shrink-0 px-4 pt-3 pb-2">
          <div
            role="tablist"
            aria-label="Secciones de reglas"
            className="grid grid-cols-4 gap-1 p-1 rounded-[8px] bg-[#0f1113] border border-white/[0.06]"
          >
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={tab.domId}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleTabChange(tab.id)}
                  className={`min-h-[34px] px-1 rounded-[6px] text-[12px] font-sans font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#2a2e34] text-[#e7a63e] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                      : 'text-[#9aa1aa] hover:text-[#e8eaed]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main workspace */}
        <div className="flex-1 min-h-0 flex flex-col px-4 pb-3 overflow-hidden">
          {/* TAB 1: 9 RONDAS */}
          {activeTab === 'rondas' && (
            <div className="flex-1 min-h-0 flex flex-col gap-2.5">
              <p className="shrink-0 text-[12px] text-[#9aa1aa] leading-snug">
                Objetivo: gana quien sume <strong className="text-[#e8eaed] font-medium">menos puntos</strong> tras las 9 rondas.
              </p>

              {/* 3x3 matte round tiles */}
              <div className="flex-1 min-h-0 grid grid-cols-3 grid-rows-3 gap-2">
                {ROUND_OBJECTIVES.map((obj) => {
                  const minCards = obj.gamesRequired * 3 + obj.sequencesRequired * 4;
                  const example = ROUND_CARD_EXAMPLES[obj.roundNumber];
                  const groupCount = example?.groups.length || 1;
                  const cardWidthClass =
                    groupCount === 1
                      ? 'w-[24px] sm:w-[27px]'
                      : groupCount === 2
                      ? 'w-[20px] sm:w-[22px]'
                      : 'w-[17px] sm:w-[19px]';

                  return (
                    <button
                      type="button"
                      key={obj.roundNumber}
                      id={`btn-rule-round-${obj.roundNumber}`}
                      onClick={() => handleOpenRound(obj.roundNumber)}
                      aria-label={`Ampliar ejemplo de Ronda ${obj.roundNumber}: ${obj.title}`}
                      className="group min-h-0 p-1.5 rounded-[7px] bg-[#1c1f23] border border-white/[0.06] hover:border-[#e7a63e]/45 hover:bg-[#22262b] active:scale-[0.98] transition-all flex flex-col justify-between text-center overflow-hidden cursor-pointer"
                    >
                      {/* Top line */}
                      <div className="w-full flex items-center justify-between gap-1 shrink-0 leading-none">
                        <span className="text-[11px] font-semibold text-[#e7a63e] tabular-nums">
                          {obj.roundNumber}
                        </span>
                        <span className="text-[10.5px] font-medium text-[#e2e5e9] truncate">
                          {COMPACT_ROUND_TITLES[obj.roundNumber] || obj.code}
                        </span>
                      </div>

                      {/* Real Spanish card examples */}
                      <div className="flex-1 min-h-0 w-full flex flex-col items-center justify-center gap-[3px] py-1 overflow-hidden">
                        {example?.groups.map((grp, gIdx) => (
                          <div
                            key={gIdx}
                            className="flex items-center justify-center gap-[2px] flex-nowrap"
                          >
                            {grp.cards.map((c, cIdx) => {
                              const imgUrl = getCardImageUrl(
                                getCardAssetId({ value: c.value, suit: c.suit })
                              );
                              return (
                                <div
                                  key={`${c.suit}_${c.value}_${cIdx}`}
                                  className={`${cardWidthClass} aspect-[360/537] rounded-[2px] overflow-hidden bg-[#fbf7ee] shadow-[0_1px_3px_rgba(0,0,0,0.65)] shrink-0`}
                                  title={`${c.value} de ${SUIT_LABELS[c.suit]}`}
                                >
                                  {imgUrl ? (
                                    <img
                                      src={imgUrl}
                                      alt={`${c.value} de ${SUIT_LABELS[c.suit]}`}
                                      decoding="async"
                                      className="w-full h-full object-contain"
                                    />
                                  ) : (
                                    <span className="flex items-center justify-center w-full h-full text-[7px] font-bold text-stone-900">
                                      {c.value}
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        ))}
                      </div>

                      {/* Quiet bottom card count */}
                      <div className="shrink-0 text-[10px] text-[#8d949e] tabular-nums leading-none">
                        {minCards} cartas mín.
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Quiet unboxed legend */}
              <div className="shrink-0 flex items-center justify-center gap-3 text-[11px] text-[#9aa1aa] pt-0.5">
                <span>
                  <strong className="text-[#e7a63e] font-semibold">J</strong> 3+ igual número
                </span>
                <span aria-hidden="true" className="text-white/15">·</span>
                <span>
                  <strong className="text-[#7cb2c8] font-semibold">E</strong> 4+ mismo palo
                </span>
              </div>
            </div>
          )}

          {/* TAB 2: COMBINACIONES (J y E) */}
          {activeTab === 'combinaciones' && (
            <div
              className="flex-1 min-h-0 overflow-y-auto space-y-3 pt-1"
              style={{ scrollbarWidth: 'thin', scrollbarColor: '#3a3f46 transparent' }}
            >
              <section className="studio-panel rounded-[8px] p-4 space-y-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-sans text-[14px] font-semibold text-[#e7a63e]">
                    Juego (J) · Trío o pierna
                  </h2>
                  <span className="text-[11.5px] text-[#8d949e] tabular-nums whitespace-nowrap">
                    3 a 5 cartas
                  </span>
                </div>
                <ul className="space-y-2 text-[13px] leading-relaxed text-[#cfd4da]">
                  <li>
                    <strong className="text-[#e8eaed] font-medium">Mismo número, distintos palos.</strong>{' '}
                    Por ejemplo: 12 de Oros, 12 de Copas y 12 de Espadas.
                  </li>
                  <li>
                    <strong className="text-[#e8eaed] font-medium">Comodín:</strong> si hay un comodín en mesa, podés agregar el palo faltante sin quitarlo (máximo 5 cartas).
                  </li>
                </ul>
              </section>

              <section className="studio-panel rounded-[8px] p-4 space-y-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-sans text-[14px] font-semibold text-[#7cb2c8]">
                    Escalera (E) · Corrida
                  </h2>
                  <span className="text-[11.5px] text-[#8d949e] tabular-nums whitespace-nowrap">
                    4+ cartas
                  </span>
                </div>
                <ul className="space-y-2 text-[13px] leading-relaxed text-[#cfd4da]">
                  <li>
                    <strong className="text-[#e8eaed] font-medium">Consecutivas del mismo palo.</strong>{' '}
                    Por ejemplo: 1, 2, 3 y 4 de Espadas. El comodín reemplaza cualquier carta.
                  </li>
                  <li>
                    <strong className="text-[#e8eaed] font-medium">Mismo palo repetido:</strong> en rondas con varias escaleras (EE, EEE, EEJ), sí se permiten escaleras del mismo palo.
                  </li>
                </ul>
              </section>
            </div>
          )}

          {/* TAB 3: PUNTUACIÓN */}
          {activeTab === 'puntuacion' && (
            <div
              className="flex-1 min-h-0 overflow-y-auto space-y-3 pt-1"
              style={{ scrollbarWidth: 'thin', scrollbarColor: '#3a3f46 transparent' }}
            >
              <section className="studio-panel rounded-[8px] p-4 space-y-3">
                <h2 className="font-sans text-[13px] font-semibold text-[#e8eaed]">
                  Valor de cartas en mano al cerrar
                </h2>
                <div className="divide-y divide-white/[0.06] text-[13px]">
                  <div className="flex items-center justify-between py-2 first:pt-0">
                    <span className="text-[#cfd4da]">As (1)</span>
                    <span className="font-semibold text-[#e8eaed] tabular-nums">1 pt</span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-[#cfd4da]">Del 2 al 9</span>
                    <span className="font-semibold text-[#e8eaed] tabular-nums">Valor nominal</span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-[#cfd4da]">Sota, Caballo y Rey (10–12)</span>
                    <span className="font-semibold text-[#e8eaed] tabular-nums">10 pts c/u</span>
                  </div>
                  <div className="flex items-center justify-between py-2 last:pb-0">
                    <span className="text-[#cfd4da]">Comodín</span>
                    <span className="font-semibold text-[#e7a63e] tabular-nums">20 pts</span>
                  </div>
                </div>
              </section>

              <section className="studio-panel rounded-[8px] p-4 space-y-3">
                <h2 className="font-sans text-[13px] font-semibold text-[#e8eaed]">
                  Flujo del turno
                </h2>
                <ol className="grid grid-cols-3 gap-2 text-center text-[12px]">
                  <li className="rounded-[6px] bg-[#16191c] border border-white/[0.05] px-2 py-2.5 text-[#cfd4da]">
                    <div className="text-[10.5px] text-[#7cb2c8] font-semibold mb-0.5 tabular-nums">
                      1
                    </div>
                    Robar mazo o pozo
                  </li>
                  <li className="rounded-[6px] bg-[#16191c] border border-white/[0.05] px-2 py-2.5 text-[#cfd4da]">
                    <div className="text-[10.5px] text-[#e7a63e] font-semibold mb-0.5 tabular-nums">
                      2
                    </div>
                    Bajar o agregar
                  </li>
                  <li className="rounded-[6px] bg-[#16191c] border border-white/[0.05] px-2 py-2.5 text-[#cfd4da]">
                    <div className="text-[10.5px] text-[#a2a9b2] font-semibold mb-0.5 tabular-nums">
                      3
                    </div>
                    Descartar 1 carta
                  </li>
                </ol>
                <p className="text-[12px] text-[#9aa1aa] leading-snug">
                  Si el mazo llega a 0 cartas, la ronda termina de inmediato sumando lo que queda en mano.
                </p>
              </section>
            </div>
          )}

          {/* TAB 4: 100 CARTAS (3–4 JUGADORES) */}
          {activeTab === '100cartas' && (
            <div
              className="flex-1 min-h-0 overflow-y-auto space-y-3 pt-1"
              style={{ scrollbarWidth: 'thin', scrollbarColor: '#3a3f46 transparent' }}
            >
              <section className="studio-panel rounded-[8px] p-4 space-y-1.5">
                <h2 className="font-sans text-[14px] font-semibold text-[#e8eaed]">
                  2 barajas · 100 cartas
                </h2>
                <p className="text-[13px] leading-relaxed text-[#cfd4da]">
                  Para 3 o 4 jugadores se mezclan 2 barajas españolas completas: 96 cartas de palo y 4 comodines.
                </p>
              </section>

              <div className="studio-panel rounded-[8px] grid grid-cols-2 divide-x divide-white/[0.06]">
                <div className="p-3.5 space-y-2">
                  <div className="text-[13px] font-semibold text-[#e7a63e]">
                    3 jugadores
                  </div>
                  <ul className="space-y-1.5 text-[12px] text-[#cfd4da] tabular-nums">
                    <li>12 cartas c/u (36)</li>
                    <li>1 carta en pozo</li>
                    <li>63 cartas en mazo</li>
                    <li>Sentido horario</li>
                  </ul>
                </div>

                <div className="p-3.5 space-y-2">
                  <div className="text-[13px] font-semibold text-[#7cb2c8]">
                    4 jugadores
                  </div>
                  <ul className="space-y-1.5 text-[12px] text-[#cfd4da] tabular-nums">
                    <li>12 cartas c/u (48)</li>
                    <li>1 carta en pozo</li>
                    <li>51 cartas en mazo</li>
                    <li>Sentido horario</li>
                  </ul>
                </div>
              </div>

              <section className="studio-panel rounded-[8px] p-4 space-y-2 text-[13px] leading-relaxed text-[#cfd4da]">
                <p>
                  <strong className="text-[#e8eaed] font-medium">Cartas gemelas:</strong>{' '}
                  al haber dos copias idénticas (por ejemplo, dos 4 de Bastos), se pueden usar juntas en un mismo juego.
                </p>
                <p>
                  <strong className="text-[#e8eaed] font-medium">4 comodines:</strong>{' '}
                  cada comodín que quede sin bajar al cerrar penaliza 20 puntos.
                </p>
              </section>
            </div>
          )}
        </div>

        {/* Minimal studio footer */}
        <footer className="shrink-0 px-4 py-3 border-t border-white/[0.06] bg-[#16191c] flex items-center justify-between gap-3">
          <span className="text-[11.5px] text-[#8d949e]">
            {activeTab === 'rondas' ? 'Tocá una ronda para ampliar' : 'Escalera Española'}
          </span>

          <button
            id="btn-understand-rules"
            type="button"
            onClick={handleClose}
            className="studio-btn-primary min-h-[38px] px-5 rounded-[8px] font-sans font-semibold text-[13px] cursor-pointer"
          >
            Entendido
          </button>
        </footer>
      </div>

      {/* Enlarged round example modal */}
      {selectedObjective && selectedExample && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            setSelectedRound(null);
          }}
          className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[440px] max-h-[90dvh] flex flex-col rounded-[10px] bg-[#141719] border border-white/[0.1] shadow-[0_24px_64px_rgba(0,0,0,0.8)] overflow-hidden"
          >
            <header className="shrink-0 h-12 px-4 flex items-center justify-between gap-3 border-b border-white/[0.06] bg-[#16191c]">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[13px] font-semibold text-[#e7a63e] tabular-nums">
                  R{selectedObjective.roundNumber}
                </span>
                <h2 className="font-sans font-semibold text-[14px] text-[#e8eaed] truncate">
                  {selectedObjective.title}
                </h2>
                <span className="text-[11.5px] text-[#8d949e] font-mono shrink-0">
                  {selectedObjective.code}
                </span>
              </div>

              <button
                type="button"
                id="btn-close-round-zoom"
                onClick={() => {
                  AudioManager.playCardClick();
                  setSelectedRound(null);
                }}
                aria-label="Cerrar ejemplo ampliado"
                className="w-8 h-8 -mr-1 rounded-[6px] flex items-center justify-center text-[#9aa1aa] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </header>

            <div
              className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3"
              style={{ scrollbarWidth: 'thin', scrollbarColor: '#3a3f46 transparent' }}
            >
              <p className="text-[12.5px] text-[#b8bec6] leading-snug text-center">
                {selectedObjective.description}
              </p>

              {(() => {
                const groupCount = selectedExample.groups.length;
                const zoomCardClass =
                  groupCount === 1
                    ? 'w-[74px] sm:w-[88px]'
                    : groupCount === 2
                    ? 'w-[62px] sm:w-[74px]'
                    : 'w-[54px] sm:w-[66px]';

                let gameIdx = 0;
                let seqIdx = 0;

                return selectedExample.groups.map((grp, gIdx) => {
                  const isGame = grp.type === 'J';
                  const label = isGame
                    ? `Juego ${++gameIdx} · Mismo número (${grp.cards.length})`
                    : `Escalera ${++seqIdx} · Consecutivas mismo palo (${grp.cards.length})`;

                  return (
                    <div
                      key={gIdx}
                      className="studio-panel rounded-[8px] p-3 flex flex-col items-center gap-2.5"
                    >
                      <div className="text-[11.5px] font-medium flex items-center gap-1.5">
                        <span
                          className={`font-semibold ${
                            isGame ? 'text-[#e7a63e]' : 'text-[#7cb2c8]'
                          }`}
                        >
                          {grp.type}
                        </span>
                        <span className="text-[#b8bec6]">{label}</span>
                      </div>

                      <div className="flex items-center justify-center gap-2 flex-nowrap">
                        {grp.cards.map((c, cIdx) => {
                          const imgUrl = getCardImageUrl(
                            getCardAssetId({ value: c.value, suit: c.suit })
                          );
                          const rankLabel =
                            c.value === 1
                              ? 'As'
                              : c.value === 10
                              ? 'Sota'
                              : c.value === 11
                              ? 'Cab.'
                              : c.value === 12
                              ? 'Rey'
                              : `${c.value}`;
                          return (
                            <div
                              key={`${c.suit}_${c.value}_${cIdx}`}
                              className="flex flex-col items-center gap-1 shrink-0"
                            >
                              <div
                                className={`${zoomCardClass} aspect-[360/537] rounded-[5px] overflow-hidden bg-[#fbf7ee] shadow-[0_4px_12px_rgba(0,0,0,0.65)]`}
                              >
                                {imgUrl ? (
                                  <img
                                    src={imgUrl}
                                    alt={`${c.value} de ${SUIT_LABELS[c.suit]}`}
                                    decoding="async"
                                    className="w-full h-full object-contain"
                                  />
                                ) : (
                                  <span className="flex items-center justify-center w-full h-full text-xs font-bold text-stone-900">
                                    {c.value}
                                  </span>
                                )}
                              </div>
                              <span className="text-[10.5px] text-[#9aa1aa] whitespace-nowrap">
                                {rankLabel} {SUIT_LABELS[c.suit]}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                });
              })()}
            </div>

            <footer className="shrink-0 px-4 py-3 border-t border-white/[0.06] bg-[#16191c] flex items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={handlePrevRound}
                className="studio-btn-secondary min-h-[38px] px-3 rounded-[7px] flex items-center gap-1 text-[12.5px] font-medium cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Ant.</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  AudioManager.playCardClick();
                  setSelectedRound(null);
                }}
                className="studio-btn-primary flex-1 min-h-[38px] rounded-[7px] font-sans font-semibold text-[13px] cursor-pointer"
              >
                Cerrar ejemplo
              </button>

              <button
                type="button"
                onClick={handleNextRound}
                className="studio-btn-secondary min-h-[38px] px-3 rounded-[7px] flex items-center gap-1 text-[12.5px] font-medium cursor-pointer"
              >
                <span>Sig.</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
};
