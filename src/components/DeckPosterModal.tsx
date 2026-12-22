import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { Card, Suit } from '../types';
import { SpanishCard } from './SpanishCard';
import { AudioManager } from '../utils/AudioManager';
import { useIsCompactLandscape } from '../hooks/useIsCompactLandscape';

interface DeckPosterModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type SuitCategory = 'oros_bastos' | 'espadas_copas' | 'comodines';

const TABS: { id: SuitCategory; label: string }[] = [
  { id: 'oros_bastos', label: 'Oros y Bastos' },
  { id: 'espadas_copas', label: 'Espadas y Copas' },
  { id: 'comodines', label: 'Comodines' },
];

const SUIT_LABELS: Record<Suit, string> = {
  oros: 'Oros',
  copas: 'Copas',
  espadas: 'Espadas',
  bastos: 'Bastos',
  comodin: 'Comodín',
};

const getCardTitle = (card: Card) => {
  if (card.isJoker) {
    return card.jokerIndex === 2 ? 'Comodín (Cetro)' : 'Comodín (Danzante)';
  }
  const rankNames: Record<number, string> = {
    1: 'As',
    2: 'Dos',
    3: 'Tres',
    4: 'Cuatro',
    5: 'Cinco',
    6: 'Seis',
    7: 'Siete',
    8: 'Ocho',
    9: 'Nueve',
    10: 'Sota (10)',
    11: 'Caballo (11)',
    12: 'Rey (12)',
  };
  return `${rankNames[card.value]} de ${SUIT_LABELS[card.suit]}`;
};

const getCardDescription = (card: Card) => {
  if (card.isJoker) {
    return 'Reemplaza a cualquier carta para completar un Juego o una Escalera.';
  }
  if (card.value === 1) {
    switch (card.suit) {
      case 'oros':
        return 'Medallón imperial dorado con laurel y corona.';
      case 'espadas':
        return 'Gran espada toledana ceñida por laurel y cinta carmesí.';
      case 'bastos':
        return 'Clava nudosa de roble con brotes y follaje verde.';
      case 'copas':
        return 'Cáliz gótico ceremonial labrado en oro.';
    }
  }
  if (card.value === 10) {
    return `Sota: paje real sosteniendo el emblema de ${SUIT_LABELS[card.suit].toLowerCase()}.`;
  }
  if (card.value === 11) {
    return `Caballo: jinete español portando el emblema de ${SUIT_LABELS[card.suit].toLowerCase()}.`;
  }
  if (card.value === 12) {
    return `Rey: monarca con manto real y emblema de ${SUIT_LABELS[card.suit].toLowerCase()}.`;
  }
  return `Naipe numérico tradicional de ${SUIT_LABELS[card.suit].toLowerCase()}.`;
};

export const DeckPosterModal: React.FC<DeckPosterModalProps> = ({ isOpen, onClose }) => {
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [activeCategory, setActiveCategory] = useState<SuitCategory>('oros_bastos');
  const isCompactLandscape = useIsCompactLandscape();

  const deck = useMemo(() => {
    const buildSuit = (suit: Exclude<Suit, 'comodin'>): Card[] =>
      Array.from({ length: 12 }, (_, i) => ({
        id: `${suit}_${i + 1}`,
        suit,
        value: i + 1,
        isJoker: false,
      }));

    return {
      oros: buildSuit('oros'),
      bastos: buildSuit('bastos'),
      espadas: buildSuit('espadas'),
      copas: buildSuit('copas'),
      comodines: [
        {
          id: 'comodin_1',
          suit: 'comodin' as Suit,
          value: 0,
          isJoker: true,
          jokerIndex: 1,
        },
        {
          id: 'comodin_2',
          suit: 'comodin' as Suit,
          value: 0,
          isJoker: true,
          jokerIndex: 2,
        },
      ],
    };
  }, []);

  if (!isOpen) return null;

  const handleClose = () => {
    AudioManager.playCardClick();
    setSelectedCard(null);
    onClose();
  };

  const handleTabChange = (cat: SuitCategory) => {
    AudioManager.playCardClick();
    setActiveCategory(cat);
  };

  const handleCardClick = (card: Card) => {
    AudioManager.playCardClick();
    setSelectedCard(card);
  };

  const renderSuitSection = (
    suitName: string,
    pintaDesc: string,
    cards: Card[]
  ) => (
    <section
      className={`studio-panel rounded-[8px] ${
        isCompactLandscape ? 'px-2.5 py-2' : 'p-3'
      }`}
    >
      <div
        className={`flex items-baseline justify-between gap-2 px-0.5 ${
          isCompactLandscape ? 'mb-1.5' : 'mb-2.5'
        }`}
      >
        <h2
          className={`font-sans font-semibold text-[#e8eaed] ${
            isCompactLandscape ? 'text-[12px]' : 'text-[13px]'
          }`}
        >
          {suitName}{' '}
          <span className="font-normal text-[#8d949e] tabular-nums">1–12</span>
        </h2>
        <span className="text-[11px] text-[#8d949e]">{pintaDesc}</span>
      </div>

      <div
        className={
          isCompactLandscape
            ? 'grid grid-cols-12 gap-1'
            : 'grid grid-cols-6 gap-1.5'
        }
      >
        {cards.map((card) => (
          <button
            type="button"
            key={card.id}
            onClick={() => handleCardClick(card)}
            aria-label={getCardTitle(card)}
            className="w-full rounded-[4px] overflow-hidden cursor-pointer hover:scale-[1.05] active:scale-[0.96] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e7a63e]/70"
          >
            <SpanishCard
              card={card}
              size="custom"
              className="w-full aspect-[360/537] shadow-[0_2px_6px_rgba(0,0,0,0.5)] rounded-[4px] pointer-events-none"
            />
          </button>
        ))}
      </div>
    </section>
  );

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm select-none animate-fadeIn ${
        isCompactLandscape ? 'p-2' : 'sm:p-4'
      }`}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="deck-modal-title"
    >
      <div
        className={`w-full flex flex-col bg-[#141719] text-[#e8eaed] overflow-hidden ${
          isCompactLandscape
            ? 'max-w-[920px] h-[94dvh] rounded-[10px] border border-white/[0.09] shadow-[0_24px_60px_rgba(0,0,0,0.7)]'
            : 'sm:max-w-[460px] h-[100dvh] sm:h-[88dvh] sm:max-h-[780px] sm:rounded-[10px] sm:border sm:border-white/[0.09] sm:shadow-[0_24px_60px_rgba(0,0,0,0.7)]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top studio bar */}
        <header
          className={`shrink-0 flex items-center justify-between border-b border-white/[0.06] bg-[#16191c] ${
            isCompactLandscape ? 'h-10 px-3' : 'h-12 px-4'
          }`}
        >
          <div className="flex items-baseline gap-2">
            <h1
              id="deck-modal-title"
              className={`font-sans font-semibold tracking-[0.01em] text-[#e8eaed] ${
                isCompactLandscape ? 'text-[14px]' : 'text-[15px]'
              }`}
            >
              Baraja
            </h1>
            <span className="text-[12px] text-[#8d949e] tabular-nums">
              50 cartas
            </span>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Cerrar baraja"
            title="Cerrar"
            className={`-mr-1.5 rounded-[6px] flex items-center justify-center text-[#9aa1aa] hover:text-white hover:bg-white/[0.06] active:bg-black/25 transition-colors cursor-pointer ${
              isCompactLandscape ? 'w-8 h-8' : 'w-9 h-9'
            }`}
          >
            <X className="w-[18px] h-[18px]" />
          </button>
        </header>

        {/* Segmented studio tabs */}
        <div
          className={`shrink-0 ${
            isCompactLandscape ? 'px-3 pt-2 pb-1.5' : 'px-4 pt-3 pb-2.5'
          }`}
        >
          <div
            role="tablist"
            aria-label="Palos de la baraja"
            className="grid grid-cols-3 gap-1 p-1 rounded-[8px] bg-[#0f1113] border border-white/[0.06]"
          >
            {TABS.map((tab) => {
              const isActive = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleTabChange(tab.id)}
                  className={`px-2 rounded-[6px] text-[12px] font-sans font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    isCompactLandscape ? 'min-h-[30px]' : 'min-h-[34px]'
                  } ${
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

        {/* Scrollable deck showcase */}
        <div
          className={`flex-1 min-h-0 overflow-y-auto ${
            isCompactLandscape ? 'px-3 pb-2 space-y-2' : 'px-4 pb-4 space-y-3'
          }`}
          style={{ scrollbarWidth: 'thin', scrollbarColor: '#3a3f46 transparent' }}
        >
          {activeCategory === 'oros_bastos' && (
            <>
              {renderSuitSection('Oros', 'Sin interrupción', deck.oros)}
              {renderSuitSection('Bastos', '3 interrupciones', deck.bastos)}
            </>
          )}

          {activeCategory === 'espadas_copas' && (
            <>
              {renderSuitSection('Espadas', '2 interrupciones', deck.espadas)}
              {renderSuitSection('Copas', '1 interrupción', deck.copas)}
            </>
          )}

          {activeCategory === 'comodines' && (
            <section
              className={`studio-panel rounded-[8px] flex items-center text-center ${
                isCompactLandscape
                  ? 'p-3.5 justify-center gap-6'
                  : 'p-5 flex-col'
              }`}
            >
              <div className={isCompactLandscape ? 'text-left max-w-[230px]' : ''}>
                <h2 className="font-sans text-[14px] font-semibold text-[#e8eaed]">
                  Comodines universales
                </h2>
                <p className="mt-1 text-[12.5px] text-[#9aa1aa] max-w-[300px] leading-snug">
                  Reemplazan a cualquier carta para formar Juegos o Escaleras.
                </p>
              </div>

              <div
                className={`flex items-center justify-center gap-5 ${
                  isCompactLandscape ? 'mt-0' : 'mt-5'
                }`}
              >
                {deck.comodines.map((card) => (
                  <button
                    type="button"
                    key={card.id}
                    onClick={() => handleCardClick(card)}
                    aria-label={getCardTitle(card)}
                    className="flex flex-col items-center gap-1.5 cursor-pointer hover:scale-[1.04] active:scale-[0.97] transition-transform"
                  >
                    <SpanishCard
                      card={card}
                      size="custom"
                      className={`aspect-[360/537] shadow-[0_10px_24px_rgba(0,0,0,0.65)] rounded-[7px] pointer-events-none ${
                        isCompactLandscape
                          ? 'w-[86px] sm:w-[96px]'
                          : 'w-[108px] sm:w-[120px]'
                      }`}
                    />
                    <span className="text-[12px] font-medium text-[#cfd4da]">
                      {card.jokerIndex === 2 ? 'Cetro' : 'Danzante'}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Minimal studio footer */}
        <footer
          className={`shrink-0 border-t border-white/[0.06] bg-[#16191c] flex items-center justify-between gap-3 ${
            isCompactLandscape ? 'px-3 py-1.5' : 'px-4 py-3'
          }`}
        >
          <span className="text-[11.5px] text-[#8d949e]">
            Tocá una carta para ampliar
          </span>

          <button
            type="button"
            onClick={handleClose}
            className={`studio-btn-primary rounded-[8px] font-sans font-semibold text-[13px] cursor-pointer ${
              isCompactLandscape ? 'min-h-[32px] px-4' : 'min-h-[38px] px-5'
            }`}
          >
            Cerrar
          </button>
        </footer>
      </div>

      {/* Card detail inspector */}
      {selectedCard && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            setSelectedCard(null);
          }}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[70] flex items-center justify-center p-3"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full rounded-[10px] bg-[#141719] border border-white/[0.1] shadow-[0_24px_64px_rgba(0,0,0,0.85)] overflow-hidden ${
              isCompactLandscape ? 'max-w-[480px]' : 'max-w-[340px]'
            }`}
          >
            <header
              className={`px-4 flex items-center justify-between border-b border-white/[0.06] bg-[#16191c] ${
                isCompactLandscape ? 'h-10' : 'h-12'
              }`}
            >
              <h3 className="font-sans text-[14px] font-semibold text-[#e8eaed] truncate">
                {getCardTitle(selectedCard)}
              </h3>
              <button
                type="button"
                onClick={() => {
                  AudioManager.playCardClick();
                  setSelectedCard(null);
                }}
                aria-label="Cerrar vista de carta"
                className="w-8 h-8 -mr-1 rounded-[6px] flex items-center justify-center text-[#9aa1aa] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </header>

            <div
              className={
                isCompactLandscape
                  ? 'p-4 flex items-center gap-5 text-left'
                  : 'p-5 flex flex-col items-center text-center'
              }
            >
              <SpanishCard
                card={selectedCard}
                size="custom"
                className={`aspect-[360/537] shadow-[0_14px_30px_rgba(0,0,0,0.75)] rounded-[9px] pointer-events-none shrink-0 ${
                  isCompactLandscape ? 'w-[126px]' : 'w-44 sm:w-48'
                }`}
              />

              <div className={isCompactLandscape ? 'flex-1 min-w-0' : 'w-full'}>
                <p
                  className={`text-[12.5px] text-[#b8bec6] leading-snug ${
                    isCompactLandscape ? 'mt-0' : 'mt-4'
                  }`}
                >
                  {getCardDescription(selectedCard)}
                </p>

                <div className="mt-4 pt-3 border-t border-white/[0.06] w-full flex items-center justify-between text-[12px] text-[#9aa1aa] tabular-nums">
                  <span>
                    Valor:{' '}
                    <strong className="text-[#e8eaed] font-medium">
                      {selectedCard.isJoker
                        ? '20 pts'
                        : `${Math.min(10, selectedCard.value)} pts`}
                    </strong>
                  </span>
                  <span>
                    Palo:{' '}
                    <strong className="text-[#e8eaed] font-medium">
                      {SUIT_LABELS[selectedCard.suit]}
                    </strong>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
