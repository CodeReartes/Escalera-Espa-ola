import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Card, TableCombination, PlayerCount, OpponentPlayer, TurnPlayer } from '../types';
import { SpanishCard } from './SpanishCard';
import { CombinationValidator } from '../utils/CombinationValidator';
import { PlusCircle, User, Crown, ZoomIn, X } from 'lucide-react';

export interface TableMeldItemProps {
  combination: TableCombination;
  selectedCard: Card | null;
  onAddCardToCombination?: (combinationId: string, card: Card, position?: 'start' | 'end') => void;
  canModify: boolean;
  cardSize?: 'tiny' | 'compact' | 'medium' | 'large';
  theme?: 'emerald' | 'amber' | 'purple' | 'cyan';
  showOwnerBadge?: boolean;
  ownerLabel?: string;
  dimmed?: boolean;
  isCompactLandscape?: boolean;
  maxCardWidth?: number;
  inlineHeaderTag?: string;
  isDragDropTarget?: boolean;
  dragHoverPosition?: 'start' | 'end';
  allowDuplicateSuits?: boolean;
}

const SUIT_LABELS: Record<string, string> = {
  oros: 'Oros',
  copas: 'Copas',
  espadas: 'Espadas',
  bastos: 'Bastos',
  comodin: 'Comodín',
};

function getCardShortLabel(card: Card): string {
  if (card.isJoker) return 'Comodín';
  const rank =
    card.value === 1
      ? 'As'
      : card.value === 10
      ? 'Sota'
      : card.value === 11
      ? 'Cab.'
      : card.value === 12
      ? 'Rey'
      : `${card.value}`;
  return `${rank} ${SUIT_LABELS[card.suit] || card.suit}`;
}

export const TableMeldItem: React.FC<TableMeldItemProps> = ({
  combination,
  selectedCard,
  onAddCardToCombination,
  canModify,
  cardSize = 'compact',
  theme = 'emerald',
  showOwnerBadge = false,
  ownerLabel,
  dimmed = false,
  isCompactLandscape = false,
  maxCardWidth,
  inlineHeaderTag,
  isDragDropTarget = false,
  dragHoverPosition,
  allowDuplicateSuits = false,
}) => {
  const isGame = combination.type === 'game';
  const isPlayerOwned = combination.owner === 'player';

  const defaultZoom =
    cardSize === 'tiny' ? 0 : cardSize === 'compact' ? 1 : cardSize === 'medium' ? 2 : 3;
  const [zoomLevel, setZoomLevel] = useState<number>(defaultZoom);
  const [hasManualZoom, setHasManualZoom] = useState<boolean>(false);
  const [showInspect, setShowInspect] = useState<boolean>(false);

  useEffect(() => {
    if (!hasManualZoom) {
      setZoomLevel(defaultZoom);
    }
  }, [defaultZoom, hasManualZoom]);

  const rowRef = useRef<HTMLDivElement>(null);
  const [rowWidth, setRowWidth] = useState<number>(152);

  useEffect(() => {
    const el = rowRef.current;
    if (!el) return;
    const update = () => {
      if (el.clientWidth > 0) setRowWidth(el.clientWidth);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const sortedCards = useMemo(() => {
    return CombinationValidator.sortCardsForDisplay(
      combination.cards,
      combination.type,
      combination.representedValues
    );
  }, [combination.cards, combination.type, combination.representedValues]);

  const representedValuesMap = useMemo(() => {
    return CombinationValidator.getRepresentedValuesMap(
      sortedCards,
      combination.type,
      combination.representedValues
    );
  }, [sortedCards, combination.type, combination.representedValues]);

  let canAddSelected = false;
  let seqMatchInfo: {
    canAddStart?: boolean;
    canAddEnd?: boolean;
    startValue?: number | null;
    endValue?: number | null;
  } | null = null;
  if (selectedCard && canModify) {
    if (isGame) {
      canAddSelected = CombinationValidator.canAddToGame(
        combination,
        selectedCard,
        allowDuplicateSuits
      ).canAdd;
    } else {
      const check = CombinationValidator.canAddToSequence(combination, selectedCard);
      canAddSelected = check.canAdd;
      if (check.canAdd) {
        seqMatchInfo = {
          canAddStart: check.canAddStart,
          canAddEnd: check.canAddEnd,
          startValue: check.startValue,
          endValue: check.endValue,
        };
      }
    }
  }
  const canChooseBothEnds = Boolean(
    !isGame &&
      selectedCard?.isJoker &&
      canAddSelected &&
      seqMatchInfo?.canAddStart &&
      seqMatchInfo?.canAddEnd
  );

  const handleMeldClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (canAddSelected && selectedCard && onAddCardToCombination) {
      if (canChooseBothEnds) {
        const rect = e.currentTarget.getBoundingClientRect();
        const chosenPos: 'start' | 'end' =
          e.clientX < rect.left + rect.width / 2 ? 'start' : 'end';
        onAddCardToCombination(combination.id, selectedCard, chosenPos);
      } else {
        onAddCardToCombination(combination.id, selectedCard);
      }
    }
  };

  const getTargetCardWidth = () => {
    if (isCompactLandscape) {
      switch (zoomLevel) {
        case 0:
          return 50;
        case 1:
          return 64;
        case 2:
          return 78;
        case 3:
        default:
          return 92;
      }
    }
    switch (zoomLevel) {
      case 0:
        return 44;
      case 1:
        return 56;
      case 2:
        return 68;
      case 3:
      default:
        return 82;
    }
  };

  const targetW = getTargetCardWidth();
  const cardCount = sortedCards.length;
  const availableW = Math.max(88, rowWidth - 6);
  const clampedByHeight =
    maxCardWidth !== undefined ? Math.min(targetW, maxCardWidth) : targetW;
  const cardW = Math.max(26, Math.min(clampedByHeight, availableW));
  const cardH = Math.round(cardW * (537 / 360));

  const desiredGap = 2;
  const unoverlappedTotal = cardCount * cardW + Math.max(0, cardCount - 1) * desiredGap;
  const step =
    cardCount <= 1
      ? cardW
      : unoverlappedTotal <= availableW
      ? cardW + desiredGap
      : Math.max(14, (availableW - cardW) / (cardCount - 1));
  const marginLeftForNext = cardCount > 1 ? step - cardW : 0;

  const ownerColors =
    theme === 'amber' || (showOwnerBadge && isPlayerOwned)
      ? {
          frame: 'border-[#e7a63e]/25 bg-[#1d1c18]/90',
          label: 'text-[#e7a63e]',
          dot: 'bg-[#e7a63e]',
        }
      : theme === 'purple'
      ? {
          frame: 'border-[#b09bd8]/25 bg-[#1c1a22]/90',
          label: 'text-[#c3b1e6]',
          dot: 'bg-[#b09bd8]',
        }
      : {
          frame: 'border-[#7cb2c8]/25 bg-[#171c20]/90',
          label: 'text-[#7cb2c8]',
          dot: 'bg-[#7cb2c8]',
        };

  return (
    <>
      <div
        id={`table-meld-${combination.id}`}
        data-meld-id={combination.id}
        onClick={handleMeldClick}
        className={`relative flex flex-col justify-between p-1 rounded-lg border transition-[opacity,border-color,background-color,box-shadow,transform] duration-150 select-none overflow-hidden min-w-0 ${
          isDragDropTarget
            ? 'border-[#e7a63e] bg-[#2e2618] ring-2 ring-[#e7a63e] shadow-[0_0_20px_rgba(231,166,62,0.45)] scale-[1.02] cursor-pointer z-30 opacity-100'
            : canAddSelected
            ? 'border-[#e7a63e] bg-[#252118] ring-1 ring-[#e7a63e]/75 cursor-pointer z-20 opacity-100'
            : `${ownerColors.frame} ${dimmed ? 'opacity-45' : 'opacity-100'}`
        }`}
      >
        {/* Glowing left/right drop edge indicator when dragging a Joker over a sequence */}
        {isDragDropTarget && dragHoverPosition === 'start' && (
          <span className="pointer-events-none absolute left-0 top-0 bottom-0 w-[5px] bg-[#e7a63e] shadow-[0_0_12px_rgba(231,166,62,0.95)] z-40" />
        )}
        {isDragDropTarget && dragHoverPosition === 'end' && (
          <span className="pointer-events-none absolute right-0 top-0 bottom-0 w-[5px] bg-[#e7a63e] shadow-[0_0_12px_rgba(231,166,62,0.95)] z-40" />
        )}
        {/* Header */}
        <div className="flex items-center justify-between gap-1 mb-0.5 min-w-0 px-0.5">
          <div className="flex items-center gap-1.5 min-w-0">
            {showOwnerBadge && (
              <span className={`inline-flex items-center gap-1 text-[8px] font-semibold uppercase tracking-wider shrink-0 ${ownerColors.label}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${ownerColors.dot}`} />
                <span>{ownerLabel || (isPlayerOwned ? 'Tú' : 'Rival')}</span>
              </span>
            )}
            <span className="text-[9px] font-medium text-[#8d949e] tabular-nums leading-none truncate">
              {isGame ? 'J' : 'E'} · {cardCount}
            </span>
            {inlineHeaderTag && (
              <span className="text-[8.5px] font-semibold uppercase tracking-wider text-[#e7a63e]/90 leading-none truncate">
                · {inlineHeaderTag}
              </span>
            )}
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            {isDragDropTarget ? (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[8.5px] font-semibold bg-[#e7a63e] text-[#16120b]">
                <PlusCircle className="w-2.5 h-2.5" />
                <span>
                  {dragHoverPosition === 'start'
                    ? '← Izq.'
                    : dragHoverPosition === 'end'
                    ? 'Der. →'
                    : 'Soltar'}
                </span>
              </span>
            ) : canChooseBothEnds && selectedCard && onAddCardToCombination ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  id={`btn-add-to-meld-left-${combination.id}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onAddCardToCombination(combination.id, selectedCard, 'start');
                  }}
                  className="studio-btn-primary flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[8.5px] font-bold cursor-pointer tabular-nums"
                  title={`Colocar comodín a la izquierda (=${seqMatchInfo?.startValue})`}
                >
                  <span>← ={seqMatchInfo?.startValue}</span>
                </button>
                <button
                  type="button"
                  id={`btn-add-to-meld-right-${combination.id}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onAddCardToCombination(combination.id, selectedCard, 'end');
                  }}
                  className="studio-btn-primary flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[8.5px] font-bold cursor-pointer tabular-nums"
                  title={`Colocar comodín a la derecha (=${seqMatchInfo?.endValue})`}
                >
                  <span>={seqMatchInfo?.endValue} →</span>
                </button>
              </div>
            ) : canAddSelected && selectedCard && onAddCardToCombination ? (
              <button
                type="button"
                id={`btn-add-to-meld-${combination.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onAddCardToCombination(combination.id, selectedCard);
                }}
                className="studio-btn-primary flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[8.5px] font-semibold cursor-pointer"
                title="Pegar carta seleccionada (+1)"
              >
                <PlusCircle className="w-2.5 h-2.5" />
                <span>Pegar</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  id={`btn-zoom-out-${combination.id}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setHasManualZoom(true);
                    setZoomLevel((prev) => Math.max(0, prev - 1));
                  }}
                  disabled={zoomLevel <= 0}
                  className={`w-4 h-4 rounded bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-[#cfd4da] text-[10px] leading-none flex items-center justify-center transition-colors cursor-pointer ${
                    zoomLevel <= 0 ? 'opacity-30 cursor-not-allowed' : ''
                  }`}
                  title="Achicar cartas (-)"
                >
                  −
                </button>
                <button
                  type="button"
                  id={`btn-zoom-in-${combination.id}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setHasManualZoom(true);
                    setZoomLevel((prev) => Math.min(3, prev + 1));
                  }}
                  disabled={zoomLevel >= 3}
                  className={`w-4 h-4 rounded bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-[#cfd4da] text-[10px] leading-none flex items-center justify-center transition-colors cursor-pointer ${
                    zoomLevel >= 3 ? 'opacity-30 cursor-not-allowed' : ''
                  }`}
                  title="Agrandar cartas (+)"
                >
                  +
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowInspect(true);
                  }}
                  className="w-4 h-4 rounded bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-[#9aa2ac] hover:text-[#e8eaed] flex items-center justify-center transition-colors cursor-pointer"
                  title="Ver cartas en grande"
                  aria-label="Ver combinación en grande"
                >
                  <ZoomIn className="w-2.5 h-2.5" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Cards Row */}
        <div
          ref={rowRef}
          className={`w-full min-w-0 flex items-center justify-center px-[2px] overflow-hidden ${
            isCompactLandscape ? 'py-0' : 'py-0.5'
          }`}
        >
          <div className="flex items-center flex-nowrap shrink-0">
            {sortedCards.map((card, idx) => {
              const repVal = card.isJoker ? representedValuesMap.get(card.id) : undefined;
              return (
                <div
                  key={`${combination.id}_${card.id}_${idx}`}
                  className="relative shrink-0"
                  style={{
                    width: `${cardW}px`,
                    height: `${cardH}px`,
                    zIndex: idx + 1,
                    marginLeft: idx > 0 ? `${marginLeftForNext}px` : '0px',
                  }}
                >
                  <SpanishCard
                    card={card}
                    size="custom"
                    disableLift={true}
                    className="w-full h-full shadow-md pointer-events-none rounded-[4px]"
                    representedValue={repVal !== undefined ? `${repVal}` : undefined}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Enlarged Meld Inspection Modal */}
      {showInspect && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            setShowInspect(false);
          }}
          className="fixed inset-0 z-[80] bg-[#0b0d0e]/80 backdrop-blur-sm flex items-center justify-center p-3"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="studio-panel w-full max-w-md rounded-xl border border-white/[0.08] shadow-[0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden flex flex-col"
          >
            <div className="flex items-center justify-between gap-2 px-4 py-3 bg-[#16191c] border-b border-white/[0.06]">
              <div className="flex items-center gap-2 min-w-0">
                <span className={`inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide ${ownerColors.label}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${ownerColors.dot}`} />
                  {ownerLabel || (isPlayerOwned ? 'Tú' : 'Rival')}
                </span>
                <span className="text-white/[0.15]">·</span>
                <h3 className="text-[14px] font-semibold text-[#e8eaed] truncate">
                  {isGame ? 'Juego' : 'Escalera'} ({sortedCards.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowInspect(false)}
                aria-label="Cerrar vista"
                className="w-7 h-7 rounded-md bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.06] text-[#9aa2ac] hover:text-[#e8eaed] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-center flex-wrap gap-2.5 p-4 bg-[#141719]">
              {sortedCards.map((card, idx) => {
                const repVal = card.isJoker ? representedValuesMap.get(card.id) : undefined;
                return (
                  <div key={`${card.id}_zoom_${idx}`} className="flex flex-col items-center gap-1">
                    <SpanishCard
                      card={card}
                      size="custom"
                      disableLift={true}
                      className="w-16 sm:w-20 aspect-[360/537] rounded-lg shadow-lg pointer-events-none"
                      representedValue={repVal !== undefined ? `${repVal}` : undefined}
                    />
                    <span className="text-[10px] font-medium text-[#9aa2ac] whitespace-nowrap">
                      {getCardShortLabel(card)}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="px-4 py-3 bg-[#16191c] border-t border-white/[0.06]">
              <button
                type="button"
                onClick={() => setShowInspect(false)}
                className="studio-btn-primary w-full py-2.5 rounded-lg text-[13px] font-semibold cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const TableMeldView = TableMeldItem;

export interface PlayerTableQuadrantProps {
  id: string;
  name: string;
  theme: 'emerald' | 'amber' | 'purple' | 'cyan';
  isAI: boolean;
  avatarIcon?: React.ReactNode;
  combinations: TableCombination[];
  selectedCard: Card | null;
  onAddCardToCombination?: (combinationId: string, card: Card, position?: 'start' | 'end') => void;
  canModifyCombination: (combination: TableCombination) => boolean;
  objectiveCode?: string;
  isCurrentTurn?: boolean;
  cardSize?: 'tiny' | 'compact' | 'medium' | 'large';
  compactHeight?: boolean;
  allowDuplicateSuits?: boolean;
}

export const PlayerTableQuadrant: React.FC<PlayerTableQuadrantProps> = ({
  id,
  name,
  theme,
  isAI,
  avatarIcon,
  combinations,
  selectedCard,
  onAddCardToCombination,
  canModifyCombination,
  objectiveCode = 'J',
  isCurrentTurn = false,
  cardSize = 'compact',
  allowDuplicateSuits = false,
}) => {
  const themeStyles = useMemo(() => {
    switch (theme) {
      case 'emerald':
        return {
          border: 'border-[#73b89a]/25',
          activeBorder: 'border-[#73b89a]/70',
          dot: 'bg-[#73b89a]',
          nameColor: 'text-[#9bd0b8]',
        };
      case 'amber':
        return {
          border: 'border-[#e7a63e]/25',
          activeBorder: 'border-[#e7a63e]/70',
          dot: 'bg-[#e7a63e]',
          nameColor: 'text-[#e7a63e]',
        };
      case 'purple':
        return {
          border: 'border-[#b09bd8]/25',
          activeBorder: 'border-[#b09bd8]/70',
          dot: 'bg-[#b09bd8]',
          nameColor: 'text-[#c3b1e6]',
        };
      case 'cyan':
      default:
        return {
          border: 'border-[#7cb2c8]/25',
          activeBorder: 'border-[#7cb2c8]/70',
          dot: 'bg-[#7cb2c8]',
          nameColor: 'text-[#9cc7d8]',
        };
    }
  }, [theme]);

  const hasMelds = combinations.length > 0;

  return (
    <div
      id={`player-quadrant-${id}`}
      className={`relative flex flex-col justify-start p-1.5 rounded-lg border bg-[#14171a]/80 transition-colors duration-150 overflow-hidden select-none min-w-0 min-h-0 ${
        isCurrentTurn ? themeStyles.activeBorder : themeStyles.border
      }`}
    >
      <div className="flex items-center justify-between gap-1 mb-1 px-0.5 shrink-0 min-w-0">
        <div className="flex items-center gap-1 min-w-0">
          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${themeStyles.dot}`} />
          <span className={`text-[9px] font-semibold uppercase tracking-wider truncate ${themeStyles.nameColor}`}>
            {name}
          </span>
        </div>

        <span className="text-[8.5px] font-medium text-[#7f8791] tabular-nums shrink-0">
          {hasMelds ? `${combinations.length}` : '—'}
        </span>
      </div>

      <div className="flex-1 flex flex-col justify-start gap-1 min-h-0 overflow-hidden">
        {hasMelds ? (
          combinations.map((combo) => (
            <TableMeldItem
              key={combo.id}
              combination={combo}
              selectedCard={selectedCard}
              onAddCardToCombination={onAddCardToCombination}
              canModify={canModifyCombination(combo)}
              cardSize={cardSize}
              theme={theme}
              allowDuplicateSuits={allowDuplicateSuits}
            />
          ))
        ) : (
          <div className="flex items-center justify-center py-2 px-1 rounded border border-dashed border-white/[0.08] bg-white/[0.015] text-center">
            <span className="text-[9px] text-[#7f8791] truncate">
              Sin bajar ({objectiveCode})
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export interface TableMeldsContainerProps {
  playerCount: PlayerCount;
  tableCombinations: TableCombination[];
  opponents?: OpponentPlayer[];
  selectedCard: Card | null;
  onAddCardToCombination?: (combinationId: string, card: Card, position?: 'start' | 'end') => void;
  canModifyCombination: (combination: TableCombination) => boolean;
  objective?: {
    code: string;
    description: string;
  };
  emptyTitle?: string;
  emptySubtitle?: string;
  currentTurn?: TurnPlayer;
  isCompactLandscape?: boolean;
  reserveTopLeftTab?: boolean;
  dragHoverComboId?: string | null;
  dragHoverPosition?: 'start' | 'end';
}

export const TableMeldsContainer: React.FC<TableMeldsContainerProps> = ({
  playerCount,
  tableCombinations,
  opponents = [],
  selectedCard,
  onAddCardToCombination,
  canModifyCombination,
  objective,
  currentTurn = 'player',
  isCompactLandscape = false,
  reserveTopLeftTab = false,
  dragHoverComboId = null,
  dragHoverPosition,
}) => {
  const [landscapeView, setLandscapeView] = useState<'player' | 'rival'>('player');
  const lastAutoSwitchedCardIdRef = useRef<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerH, setContainerH] = useState<number>(240);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      if (el.clientHeight > 0) setContainerH(el.clientHeight);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isCompactLandscape, tableCombinations.length]);

  // Compute safe max card width so meld cards fill available vertical space without clipping
  // Chrome in compact landscape = toggle bar (~28px) + meld frame border/padding/header (~32px) + safety (8px) = 68px
  const maxLandscapeCardW = Math.max(
    40,
    Math.min(96, Math.floor((containerH - 68) * (360 / 537)))
  );
  const playerCombos = useMemo(
    () => tableCombinations.filter((c) => c.owner === 'player'),
    [tableCombinations]
  );

  const rival1Combos = useMemo(
    () =>
      tableCombinations.filter(
        (c) =>
          c.owner === 'ai_1' ||
          c.owner === 'ai' ||
          (c.owner !== 'player' && c.owner !== 'ai_2' && c.owner !== 'ai_3')
      ),
    [tableCombinations]
  );

  const rival2Combos = useMemo(
    () => tableCombinations.filter((c) => c.owner === 'ai_2'),
    [tableCombinations]
  );

  const rival3Combos = useMemo(
    () => tableCombinations.filter((c) => c.owner === 'ai_3'),
    [tableCombinations]
  );

  const allowDuplicateSuits = playerCount > 2;
  const matchingComboIds = useMemo(() => {
    const ids = new Set<string>();
    if (!selectedCard) return ids;
    for (const combo of tableCombinations) {
      if (!canModifyCombination(combo)) continue;
      const canAdd =
        combo.type === 'game'
          ? CombinationValidator.canAddToGame(combo, selectedCard, allowDuplicateSuits).canAdd
          : CombinationValidator.canAddToSequence(combo, selectedCard).canAdd;
      if (canAdd) ids.add(combo.id);
    }
    return ids;
  }, [selectedCard, tableCombinations, canModifyCombination, allowDuplicateSuits]);

  const hasAnyPegMatch = matchingComboIds.size > 0;
  const allRivalCombos = useMemo(
    () => [...rival1Combos, ...rival2Combos, ...rival3Combos],
    [rival1Combos, rival2Combos, rival3Combos]
  );
  const hasMatchInPlayer = useMemo(
    () => playerCombos.some((c) => matchingComboIds.has(c.id)),
    [playerCombos, matchingComboIds]
  );
  const hasMatchInRival = useMemo(
    () => allRivalCombos.some((c) => matchingComboIds.has(c.id)),
    [allRivalCombos, matchingComboIds]
  );

  const effectiveLandscapeView: 'player' | 'rival' =
    playerCombos.length === 0 && allRivalCombos.length > 0
      ? 'rival'
      : allRivalCombos.length === 0 && playerCombos.length > 0
      ? 'player'
      : landscapeView;

  // Automatically jump straight to the matching side when the player taps a card that can lay off ("pegar")
  useEffect(() => {
    if (!selectedCard) {
      lastAutoSwitchedCardIdRef.current = null;
      return;
    }
    if (!isCompactLandscape) return;
    if (lastAutoSwitchedCardIdRef.current === selectedCard.id) return;

    if (hasMatchInRival && !hasMatchInPlayer) {
      setLandscapeView('rival');
      lastAutoSwitchedCardIdRef.current = selectedCard.id;
    } else if (hasMatchInPlayer && !hasMatchInRival) {
      setLandscapeView('player');
      lastAutoSwitchedCardIdRef.current = selectedCard.id;
    } else if (hasMatchInPlayer || hasMatchInRival) {
      lastAutoSwitchedCardIdRef.current = selectedCard.id;
    }
  }, [isCompactLandscape, selectedCard, hasMatchInPlayer, hasMatchInRival]);

  const renderLandscapeToggle = (rivalLabel: string) => (
    <div className="flex items-center gap-1.5 px-0.5 mb-0.5 shrink-0">
      <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#14171a] border border-white/[0.08]">
        <button
          type="button"
          id="btn-landscape-view-player"
          onClick={() => setLandscapeView('player')}
          className={`relative px-2 py-0.5 rounded-md text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1 ${
            effectiveLandscapeView === 'player'
              ? 'bg-[#e7a63e] text-[#16120b]'
              : 'text-[#9aa2ac] hover:text-[#e8eaed]'
          }`}
        >
          <span>Mis bajadas ({playerCombos.length})</span>
          {effectiveLandscapeView !== 'player' && hasMatchInPlayer && (
            <span className="w-1.5 h-1.5 rounded-full bg-[#e7a63e]" />
          )}
        </button>
        <button
          type="button"
          id="btn-landscape-view-rival"
          onClick={() => setLandscapeView('rival')}
          className={`relative px-2 py-0.5 rounded-md text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1 ${
            effectiveLandscapeView === 'rival'
              ? 'bg-[#7cb2c8] text-[#10161a]'
              : 'text-[#9aa2ac] hover:text-[#e8eaed]'
          }`}
        >
          <span>
            {rivalLabel} ({allRivalCombos.length})
          </span>
          {effectiveLandscapeView !== 'rival' && hasMatchInRival && (
            <span className="w-1.5 h-1.5 rounded-full bg-[#e7a63e]" />
          )}
        </button>
      </div>
      <div className="flex-1 h-px bg-white/[0.06]" />
    </div>
  );

  // COMPACT LANDSCAPE SINGLE-ROW VIEW (shows all melds side-by-side large & unclipped, with Mis bajadas / Rival toggle)
  if (isCompactLandscape && tableCombinations.length > 0) {
    const activeCombos =
      effectiveLandscapeView === 'player' ? playerCombos : allRivalCombos;
    const isPlayerView = effectiveLandscapeView === 'player';
    const colClass =
      activeCombos.length <= 1
        ? 'grid-cols-1 w-full max-w-[520px] mx-auto'
        : activeCombos.length === 2
        ? 'grid-cols-2'
        : activeCombos.length === 3
        ? 'grid-cols-3'
        : 'grid-cols-4';
    const sizeForRow: 'compact' | 'medium' | 'large' =
      activeCombos.length <= 1 ? 'large' : activeCombos.length <= 3 ? 'medium' : 'compact';

    return (
      <div
        ref={containerRef}
        id="table-melds-landscape-container"
        className="w-full h-full flex flex-col justify-start gap-0.5 py-0 px-0.5 overflow-hidden"
      >
        {renderLandscapeToggle(playerCount > 2 ? 'Rivales' : 'Rival')}

        {activeCombos.length === 0 ? (
          <div className="flex-1 flex items-center justify-center rounded-lg border border-dashed border-white/[0.08] bg-white/[0.015] text-[11px] text-[#7f8791]">
            {isPlayerView
              ? `Todavía no bajaste (${objective?.code || ''})`
              : 'El rival todavía no bajó'}
          </div>
        ) : (
          <div className={`w-full flex-1 min-h-0 grid ${colClass} gap-1.5 items-center content-center`}>
            {activeCombos.map((combo) => {
              const ownerLabel =
                combo.owner === 'player'
                  ? 'Tú'
                  : combo.owner === 'ai_2'
                  ? opponents[1]?.name || 'J2'
                  : combo.owner === 'ai_3'
                  ? opponents[2]?.name || 'J3'
                  : playerCount > 2
                  ? opponents[0]?.name || 'Rival'
                  : 'Rival';
              const comboTheme =
                combo.owner === 'player'
                  ? 'amber'
                  : combo.owner === 'ai_2'
                  ? 'emerald'
                  : combo.owner === 'ai_3'
                  ? 'purple'
                  : 'cyan';
              return (
                <TableMeldItem
                  key={combo.id}
                  combination={combo}
                  selectedCard={selectedCard}
                  onAddCardToCombination={onAddCardToCombination}
                  canModify={canModifyCombination(combo)}
                  cardSize={sizeForRow}
                  theme={comboTheme}
                  showOwnerBadge={true}
                  ownerLabel={ownerLabel}
                  dimmed={hasAnyPegMatch && !matchingComboIds.has(combo.id)}
                  isCompactLandscape={true}
                  maxCardWidth={maxLandscapeCardW}
                  isDragDropTarget={dragHoverComboId === combo.id}
                  dragHoverPosition={dragHoverComboId === combo.id ? dragHoverPosition : undefined}
                  allowDuplicateSuits={allowDuplicateSuits}
                />
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (playerCount === 4) {
    return (
      <div
        id="table-melds-4players-grid"
        className={`w-full grid grid-cols-2 gap-1.5 py-0.5 px-0.5 ${reserveTopLeftTab ? 'pt-6' : ''}`}
      >
        <PlayerTableQuadrant
          id="rival-1"
          name={opponents[0]?.name || 'Rival (IA)'}
          theme="emerald"
          isAI={true}
          avatarIcon={<Crown className="w-2.5 h-2.5" />}
          combinations={rival1Combos}
          selectedCard={selectedCard}
          onAddCardToCombination={onAddCardToCombination}
          canModifyCombination={canModifyCombination}
          objectiveCode={objective?.code}
          isCurrentTurn={currentTurn === 'ai' || currentTurn === 'ai_1'}
          cardSize="tiny"
          allowDuplicateSuits={allowDuplicateSuits}
        />
        <PlayerTableQuadrant
          id="rival-2"
          name={opponents[1]?.name || 'Jugador 2'}
          theme="amber"
          isAI={true}
          avatarIcon={<User className="w-2.5 h-2.5" />}
          combinations={rival2Combos}
          selectedCard={selectedCard}
          onAddCardToCombination={onAddCardToCombination}
          canModifyCombination={canModifyCombination}
          objectiveCode={objective?.code}
          isCurrentTurn={currentTurn === 'ai_2'}
          cardSize="tiny"
          allowDuplicateSuits={allowDuplicateSuits}
        />
        <PlayerTableQuadrant
          id="rival-3"
          name={opponents[2]?.name || 'Jugador 3'}
          theme="purple"
          isAI={true}
          avatarIcon={<User className="w-2.5 h-2.5" />}
          combinations={rival3Combos}
          selectedCard={selectedCard}
          onAddCardToCombination={onAddCardToCombination}
          canModifyCombination={canModifyCombination}
          objectiveCode={objective?.code}
          isCurrentTurn={currentTurn === 'ai_3'}
          cardSize="tiny"
          allowDuplicateSuits={allowDuplicateSuits}
        />
        <PlayerTableQuadrant
          id="player"
          name="Tú"
          theme="cyan"
          isAI={false}
          avatarIcon={<User className="w-2.5 h-2.5" />}
          combinations={playerCombos}
          selectedCard={selectedCard}
          onAddCardToCombination={onAddCardToCombination}
          canModifyCombination={canModifyCombination}
          objectiveCode={objective?.code}
          isCurrentTurn={currentTurn === 'player'}
          cardSize="tiny"
          allowDuplicateSuits={allowDuplicateSuits}
        />
      </div>
    );
  }

  if (playerCount === 3) {
    return (
      <div
        id="table-melds-3players-layout"
        className={`w-full flex flex-col gap-1.5 py-0.5 px-0.5 ${reserveTopLeftTab ? 'pt-6' : ''}`}
      >
        <div className="grid grid-cols-2 gap-1.5">
          <PlayerTableQuadrant
            id="rival-1"
            name={opponents[0]?.name || 'Rival (IA)'}
            theme="emerald"
            isAI={true}
            avatarIcon={<Crown className="w-2.5 h-2.5" />}
            combinations={rival1Combos}
            selectedCard={selectedCard}
            onAddCardToCombination={onAddCardToCombination}
            canModifyCombination={canModifyCombination}
            objectiveCode={objective?.code}
            isCurrentTurn={currentTurn === 'ai' || currentTurn === 'ai_1'}
            cardSize="compact"
            allowDuplicateSuits={allowDuplicateSuits}
          />
          <PlayerTableQuadrant
            id="rival-2"
            name={opponents[1]?.name || 'Jugador 2'}
            theme="amber"
            isAI={true}
            avatarIcon={<User className="w-2.5 h-2.5" />}
            combinations={rival2Combos}
            selectedCard={selectedCard}
            onAddCardToCombination={onAddCardToCombination}
            canModifyCombination={canModifyCombination}
            objectiveCode={objective?.code}
            isCurrentTurn={currentTurn === 'ai_2'}
            cardSize="compact"
            allowDuplicateSuits={allowDuplicateSuits}
          />
        </div>
        <div className="w-full max-w-sm sm:max-w-md mx-auto">
          <PlayerTableQuadrant
            id="player"
            name="Tú"
            theme="cyan"
            isAI={false}
            avatarIcon={<User className="w-2.5 h-2.5" />}
            combinations={playerCombos}
            selectedCard={selectedCard}
            onAddCardToCombination={onAddCardToCombination}
            canModifyCombination={canModifyCombination}
            objectiveCode={objective?.code}
            isCurrentTurn={currentTurn === 'player'}
            cardSize="compact"
            allowDuplicateSuits={allowDuplicateSuits}
          />
        </div>
      </div>
    );
  }

  // 2-PLAYER DUEL LAYOUT
  if (tableCombinations.length === 0) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-0.5 px-3 py-1 text-center overflow-hidden select-none">
        <span className="text-[11px] font-medium text-[#9aa2ac] leading-tight">
          Mesa libre · Nadie bajó todavía
        </span>
        {objective && (
          <p className="text-[10.5px] text-[#7f8791] leading-snug max-w-xs">
            <span className="text-[#e7a63e] font-semibold">{objective.code}</span>
            {' · '}
            {objective.description}
          </p>
        )}
      </div>
    );
  }

  const isEarlySpaciousTable = tableCombinations.length <= 4;
  const isMidTable = tableCombinations.length <= 6;
  const portraitRivalSize: 'compact' | 'medium' | 'large' = isEarlySpaciousTable
    ? 'large'
    : rival1Combos.length === 1 && isMidTable
    ? 'large'
    : isMidTable
    ? 'medium'
    : 'compact';
  const portraitPlayerSize: 'compact' | 'medium' | 'large' = isEarlySpaciousTable
    ? 'large'
    : playerCombos.length === 1 && isMidTable
    ? 'large'
    : isMidTable
    ? 'medium'
    : 'compact';

  const packUnifiedGrid =
    rival1Combos.length >= 2 && rival1Combos.length % 2 === 1 && playerCombos.length > 0;

  const totalPortraitRows = packUnifiedGrid
    ? Math.ceil((rival1Combos.length + playerCombos.length) / 2)
    : (rival1Combos.length > 0 ? Math.ceil(rival1Combos.length / 2) : 0) +
      (playerCombos.length > 0 ? Math.ceil(playerCombos.length / 2) : 0);

  const portraitChromeHeight = packUnifiedGrid
    ? 22 + totalPortraitRows * 32 + Math.max(0, totalPortraitRows - 1) * 6 + 10
    : (rival1Combos.length > 0 ? 24 : 0) +
      (rival1Combos.length > 0 && playerCombos.length > 0 ? 6 : 0) +
      totalPortraitRows * 32 +
      Math.max(0, totalPortraitRows - 1) * 4 +
      12;

  const maxPortraitCardW =
    totalPortraitRows > 0 && totalPortraitRows <= 3
      ? Math.max(
          40,
          Math.min(
            totalPortraitRows <= 2 ? 90 : 72,
            Math.floor(((containerH - portraitChromeHeight) / totalPortraitRows) * (360 / 537))
          )
        )
      : undefined;

  if (packUnifiedGrid) {
    const unifiedCombos = [...rival1Combos, ...playerCombos];
    const hasOddTail = unifiedCombos.length % 2 === 1;

    return (
      <div
        ref={containerRef}
        id="table-melds-2players-container"
        className={`w-full flex flex-col gap-1 py-0.5 px-0.5 ${
          totalPortraitRows <= 3 ? 'h-full justify-evenly' : ''
        }`}
      >
        <div
          className={`flex items-center gap-2 px-0.5 ${
            reserveTopLeftTab ? 'pl-[86px] min-h-[20px]' : ''
          }`}
        >
          <span className="inline-flex items-center gap-1 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-[#7cb2c8]" />
            <span className="text-[9px] font-semibold text-[#7cb2c8] uppercase tracking-wider">
              Rival ({rival1Combos.length})
            </span>
          </span>
          <span className="text-white/[0.2] text-[9px]">·</span>
          <span className="inline-flex items-center gap-1 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-[#e7a63e]" />
            <span className="text-[9px] font-semibold text-[#e7a63e] uppercase tracking-wider">
              Tus bajadas ({playerCombos.length})
            </span>
          </span>
          <div className="flex-1 h-px bg-white/[0.06]" />
        </div>

        <div className="w-full grid grid-cols-2 gap-1.5">
          {unifiedCombos.map((combo, idx) => {
            const isPlayer = combo.owner === 'player';
            const isLoneTail = hasOddTail && idx === unifiedCombos.length - 1;
            return (
              <div
                key={combo.id}
                className={isLoneTail ? 'col-span-2 w-full max-w-[390px] mx-auto' : 'min-w-0'}
              >
                <TableMeldItem
                  combination={combo}
                  selectedCard={selectedCard}
                  onAddCardToCombination={onAddCardToCombination}
                  canModify={canModifyCombination(combo)}
                  cardSize={isPlayer ? portraitPlayerSize : portraitRivalSize}
                  theme={isPlayer ? 'amber' : 'cyan'}
                  showOwnerBadge={true}
                  ownerLabel={isPlayer ? 'Tú' : 'Rival'}
                  dimmed={hasAnyPegMatch && !matchingComboIds.has(combo.id)}
                  maxCardWidth={maxPortraitCardW}
                  isDragDropTarget={dragHoverComboId === combo.id}
                  dragHoverPosition={dragHoverComboId === combo.id ? dragHoverPosition : undefined}
                />
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      id="table-melds-2players-container"
      className={`w-full flex flex-col gap-1.5 py-0.5 px-0.5 ${
        totalPortraitRows <= 3 ? 'h-full justify-evenly' : ''
      }`}
    >
      {rival1Combos.length > 0 && (
        <div className="w-full flex flex-col gap-1">
          <div className={`flex items-center gap-2 px-0.5 ${reserveTopLeftTab ? 'pl-[86px] min-h-[20px]' : ''}`}>
            <span className="inline-flex items-center gap-1 shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-[#7cb2c8]" />
              <span className="text-[9px] font-semibold text-[#7cb2c8] uppercase tracking-wider">
                Rival ({rival1Combos.length})
              </span>
            </span>
            {playerCombos.length > 1 && (
              <>
                <span className="text-white/[0.2] text-[9px]">·</span>
                <span className="inline-flex items-center gap-1 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#e7a63e]" />
                  <span className="text-[9px] font-semibold text-[#e7a63e] uppercase tracking-wider">
                    Tus bajadas ({playerCombos.length})
                  </span>
                </span>
              </>
            )}
            <div className="flex-1 h-px bg-white/[0.06]" />
          </div>
          <div
            className={`w-full grid gap-1.5 ${
              rival1Combos.length === 1 ? 'grid-cols-1 max-w-[390px] mx-auto' : 'grid-cols-2'
            }`}
          >
            {rival1Combos.map((combo) => (
              <TableMeldItem
                key={combo.id}
                combination={combo}
                selectedCard={selectedCard}
                onAddCardToCombination={onAddCardToCombination}
                canModify={canModifyCombination(combo)}
                cardSize={portraitRivalSize}
                theme="cyan"
                showOwnerBadge={true}
                ownerLabel="Rival"
                dimmed={hasAnyPegMatch && !matchingComboIds.has(combo.id)}
                maxCardWidth={maxPortraitCardW}
                isDragDropTarget={dragHoverComboId === combo.id}
                dragHoverPosition={dragHoverComboId === combo.id ? dragHoverPosition : undefined}
              />
            ))}
          </div>
        </div>
      )}

      {playerCombos.length > 0 && (
        <div
          className={`w-full grid gap-1.5 ${
            playerCombos.length === 1 ? 'grid-cols-1 max-w-[390px] mx-auto' : 'grid-cols-2'
          } ${reserveTopLeftTab && rival1Combos.length === 0 ? 'pt-6' : ''}`}
        >
          {playerCombos.map((combo, idx) => (
            <TableMeldItem
              key={combo.id}
              combination={combo}
              selectedCard={selectedCard}
              onAddCardToCombination={onAddCardToCombination}
              canModify={canModifyCombination(combo)}
              cardSize={portraitPlayerSize}
              theme="amber"
              showOwnerBadge={true}
              ownerLabel="Tú"
              inlineHeaderTag={
                playerCombos.length === 1 && idx === 0
                  ? `Tus bajadas (${playerCombos.length})`
                  : undefined
              }
              dimmed={hasAnyPegMatch && !matchingComboIds.has(combo.id)}
              maxCardWidth={maxPortraitCardW}
              isDragDropTarget={dragHoverComboId === combo.id}
              dragHoverPosition={dragHoverComboId === combo.id ? dragHoverPosition : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
};
