import React, { useState, useRef, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Card,
  CombinationType,
  GameSettings,
  MultiplayerRoomState,
  TableCombination,
} from '../types';
import { SpanishCard } from './SpanishCard';
import { TableMeldsContainer } from './TableMeldView';
import { CombinationValidator } from '../utils/CombinationValidator';
import { DeckManager } from '../utils/DeckManager';
import { getRoundObjective } from '../config/GameRulesConfig';
import {
  ArrowDownCircle,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Eye,
  Layers,
  LogOut,
  Maximize2,
  Minimize2,
  PlusCircle,
  RotateCcw,
  SlidersHorizontal,
  Smile,
  Trophy,
  WifiOff,
  X,
} from 'lucide-react';
import { DeckPosterModal } from './DeckPosterModal';
import { RulesModal } from './RulesModal';
import { RoundBreakdownModal } from './RoundBreakdownModal';
import { useHandReorder } from '../hooks/useHandReorder';
import { useIsCompactLandscape } from '../hooks/useIsCompactLandscape';
import { useFullscreen } from '../hooks/useFullscreen';
import { AudioManager } from '../utils/AudioManager';
import { SaveManager } from '../utils/SaveManager';
import { FloatingStickerBanner } from './StickerOverlay';
import { GAME_STICKERS, getStickerById, getUnlockedStickers } from '../config/StickersConfig';
import { DealingAnimationOverlay } from './DealingAnimationOverlay';

interface MultiplayerGameBoardProps {
  roomState: MultiplayerRoomState;
  myPlayerId: string;
  myHand: Card[];
  settings?: GameSettings;
  onReorderHand?: (newHand: Card[]) => void;
  onDrawCard: (source: 'deck' | 'discard') => void;
  onPlayMeld: (combinations: { type: CombinationType; cards: Card[] }[]) => void;
  onAddToMeld: (combinationId: string, card: Card, position: 'start' | 'end') => void;
  onDiscardCard: (cardId: string) => void;
  onNextRound: () => void;
  onRematch?: () => void;
  onSendReaction?: (code: string) => void;
  onOpenSettings?: () => void;
  onLeaveRoom: () => void;
  error?: string | null;
}

export const MultiplayerGameBoard: React.FC<MultiplayerGameBoardProps> = ({
  roomState,
  myPlayerId,
  myHand,
  settings,
  onReorderHand,
  onDrawCard,
  onPlayMeld,
  onAddToMeld,
  onDiscardCard,
  onNextRound,
  onRematch,
  onSendReaction,
  onOpenSettings,
  onLeaveRoom,
  error,
}) => {
  const [selectedCardIds, setSelectedCardIds] = useState<string[]>([]);
  const [showDeckPoster, setShowDeckPoster] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [showDiscardModal, setShowDiscardModal] = useState(false);
  const [showBreakdownModal, setShowBreakdownModal] = useState(false);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [showReactionsMenu, setShowReactionsMenu] = useState(false);
  const [headerOpen, setHeaderOpen] = useState(true);
  const headerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [visibleReactionId, setVisibleReactionId] = useState<string | null>(null);
  const [timerMuted, setTimerMuted] = useState(false);
  const [turnTimeLeft, setTurnTimeLeft] = useState<number>(60);
  const lastTickSecondRef = useRef<number | null>(null);
  const [handLayout, setHandLayout] = useState<'fan' | 'grid'>('grid');
  const [hoveredDropZone, setHoveredDropZone] = useState<
    | { type: 'meld'; comboId: string; position?: 'start' | 'end'; assignedValue?: number }
    | { type: 'pozo' }
    | { type: 'meld_objective' }
    | null
  >(null);

  const isCompactLandscape = useIsCompactLandscape();
  const { isFullscreen, toggleFullscreen } = useFullscreen();
  const handContainerRef = useRef<HTMLDivElement>(null);
  const tableMeldsDropRef = useRef<HTMLDivElement>(null);
  const pozoDropRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState<number>(360);
  const [boardHeight, setBoardHeight] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerHeight : 760
  );
  const boardContainerRef = useRef<HTMLDivElement>(null);
  const lastTabSwitchRef = useRef<number>(0);

  // Drop selected IDs that are no longer in hand after server updates
  useEffect(() => {
    const handIds = new Set(myHand.map((c) => c.id));
    setSelectedCardIds((prev) => prev.filter((id) => handIds.has(id)));
  }, [myHand]);

  useEffect(() => {
    const updateSizes = () => {
      if (handContainerRef.current && handContainerRef.current.clientWidth > 0) {
        setContainerWidth(handContainerRef.current.clientWidth);
      }
      if (boardContainerRef.current && boardContainerRef.current.clientHeight > 0) {
        setBoardHeight(boardContainerRef.current.clientHeight);
      }
    };
    updateSizes();
    const observer = new ResizeObserver(updateSizes);
    if (handContainerRef.current) observer.observe(handContainerRef.current);
    if (boardContainerRef.current) observer.observe(boardContainerRef.current);
    return () => observer.disconnect();
  }, [isCompactLandscape]);

  const lastReactionId = roomState.lastReaction?.id || null;
  useEffect(() => {
    if (!lastReactionId) return;
    setVisibleReactionId(lastReactionId);
    const timer = setTimeout(() => setVisibleReactionId(null), 2600);
    return () => clearTimeout(timer);
  }, [lastReactionId]);

  const scheduleHeaderHide = (delayMs = 3000) => {
    if (headerTimerRef.current) clearTimeout(headerTimerRef.current);
    headerTimerRef.current = setTimeout(() => {
      setHeaderOpen(false);
    }, delayMs);
  };

  const revealHeader = () => {
    AudioManager.playCardClick();
    setHeaderOpen(true);
    scheduleHeaderHide(4500);
  };

  const hideHeader = () => {
    if (headerTimerRef.current) clearTimeout(headerTimerRef.current);
    setShowReactionsMenu(false);
    setHeaderOpen(false);
  };

  useEffect(() => {
    if (
      showReactionsMenu ||
      showDeckPoster ||
      showRules ||
      showDiscardModal ||
      showBreakdownModal ||
      showLeaveConfirm
    ) {
      if (headerTimerRef.current) clearTimeout(headerTimerRef.current);
      return;
    }
    if (headerOpen) {
      scheduleHeaderHide(3000);
    }
    return () => {
      if (headerTimerRef.current) clearTimeout(headerTimerRef.current);
    };
  }, [
    headerOpen,
    showReactionsMenu,
    showDeckPoster,
    showRules,
    showDiscardModal,
    showBreakdownModal,
    showLeaveConfirm,
  ]);

  // Sync live countdown with server-authoritative turnDeadline (60s classic)
  const serverTurnDeadline = roomState.turnDeadline;
  const isPlayingRoom = roomState.status === 'playing';
  const isCurrentUserTurn = roomState.currentTurnId === myPlayerId && isPlayingRoom;
  const [showDealAnim, setShowDealAnim] = useState(false);
  const lastAnimatedRoundRef = useRef<string | null>(null);

  useEffect(() => {
    const roundKey = `${roomState.code}_r${roomState.roundNumber}`;
    if (
      isPlayingRoom &&
      roomState.tableCombinations.length === 0 &&
      roomState.discardPile.length === 1 &&
      !roomState.hasDrawnThisTurn &&
      lastAnimatedRoundRef.current !== roundKey
    ) {
      lastAnimatedRoundRef.current = roundKey;
      setShowDealAnim(true);
    }
  }, [
    isPlayingRoom,
    roomState.code,
    roomState.roundNumber,
    roomState.tableCombinations.length,
    roomState.discardPile.length,
    roomState.hasDrawnThisTurn,
  ]);
  useEffect(() => {
    if (!isPlayingRoom || !serverTurnDeadline) {
      lastTickSecondRef.current = null;
      return;
    }
    const updateClock = () => {
      const remaining = Math.max(0, Math.ceil((serverTurnDeadline - Date.now()) / 1000));
      setTurnTimeLeft(remaining);
      if (isCurrentUserTurn && !timerMuted && remaining > 0 && remaining <= 10) {
        if (lastTickSecondRef.current !== remaining) {
          lastTickSecondRef.current = remaining;
          AudioManager.playTimerTick(remaining);
        }
      } else if (isCurrentUserTurn && !timerMuted && remaining === 0 && lastTickSecondRef.current !== 0) {
        lastTickSecondRef.current = 0;
        AudioManager.playTimerExpired();
      }
    };
    updateClock();
    const interval = setInterval(updateClock, 300);
    return () => clearInterval(interval);
  }, [serverTurnDeadline, isPlayingRoom, isCurrentUserTurn, timerMuted]);

  const currentObjective = getRoundObjective(roomState.roundNumber);
  const activePlayerCount = Math.min(4, Math.max(2, roomState.players.length)) as 2 | 3 | 4;
  const allowDuplicates = activePlayerCount >= 3;
  const isMyTurn = roomState.currentTurnId === myPlayerId && roomState.status === 'playing';
  const isHost = roomState.hostId === myPlayerId;
  const me = roomState.players.find((p) => p.id === myPlayerId);
  const rivals = roomState.players.filter((p) => p.id !== myPlayerId);
  const rival = rivals[0];
  const myHasMelded = me?.hasMelded || false;
  const isRoundOver = roomState.status === 'round_end' || roomState.status === 'game_end';

  const topDiscard =
    roomState.discardPile.length > 0
      ? roomState.discardPile[roomState.discardPile.length - 1]
      : null;

  // Map room table combinations so local player owns 'player' and rival owns 'ai'
  const normalizedTableCombinations: TableCombination[] = useMemo(
    () =>
      roomState.tableCombinations.map((c) => ({
        ...c,
        owner: c.owner === myPlayerId || c.owner === me?.name ? 'player' : 'ai',
      })),
    [roomState.tableCombinations, myPlayerId, me?.name]
  );

  const selectedCards = useMemo(
    () => myHand.filter((c) => selectedCardIds.includes(c.id)),
    [myHand, selectedCardIds]
  );
  const singleSelectedCard = selectedCards.length === 1 ? selectedCards[0] : null;

  // Full 9-round objective validation (J, E, JJ, EE, JE, JJE, EEJ, JJJ, EEE)
  const objectiveValidation = useMemo(() => {
    if (myHasMelded || selectedCards.length === 0) return null;
    return CombinationValidator.validateObjectiveSelection(
      selectedCards,
      roomState.roundNumber,
      allowDuplicates
    );
  }, [myHasMelded, selectedCards, roomState.roundNumber, allowDuplicates]);

  const { gameCardIds, seqCardIds } = useMemo(() => {
    const games = CombinationValidator.findPossibleGames(myHand, allowDuplicates);
    const sequences = CombinationValidator.findPossibleSequences(myHand);
    const gIds = new Set<string>();
    const sIds = new Set<string>();
    games.forEach((g) => g.forEach((c) => gIds.add(c.id)));
    sequences.forEach((s) => s.forEach((c) => sIds.add(c.id)));
    return { gameCardIds: gIds, seqCardIds: sIds };
  }, [myHand, allowDuplicates]);

  const playableToTableCardIds = useMemo(() => {
    if (!myHasMelded || !isMyTurn || !roomState.hasDrawnThisTurn) return new Set<string>();
    const ids = new Set<string>();
    for (const card of myHand) {
      const fits = normalizedTableCombinations.some((combo) =>
        combo.type === 'game'
          ? CombinationValidator.canAddToGame(combo, card, allowDuplicates).canAdd
          : CombinationValidator.canAddToSequence(combo, card).canAdd
      );
      if (fits) ids.add(card.id);
    }
    return ids;
  }, [
    myHand,
    normalizedTableCombinations,
    myHasMelded,
    isMyTurn,
    roomState.hasDrawnThisTurn,
    allowDuplicates,
  ]);

  const matchingComboForSelected = useMemo(() => {
    if (!singleSelectedCard || !myHasMelded || !isMyTurn || !roomState.hasDrawnThisTurn) {
      return null;
    }
    const matches: { combo: TableCombination; isPlayer: boolean }[] = [];
    for (const combo of normalizedTableCombinations) {
      const canAdd =
        combo.type === 'game'
          ? CombinationValidator.canAddToGame(combo, singleSelectedCard, allowDuplicates).canAdd
          : CombinationValidator.canAddToSequence(combo, singleSelectedCard).canAdd;
      if (canAdd) {
        matches.push({ combo, isPlayer: combo.owner === 'player' });
      }
    }
    if (matches.length === 0) return null;
    const playerFirst = matches.find((m) => m.isPlayer);
    return (playerFirst || matches[0]).combo;
  }, [
    singleSelectedCard,
    myHasMelded,
    isMyTurn,
    roomState.hasDrawnThisTurn,
    normalizedTableCombinations,
    allowDuplicates,
  ]);

  const handleAddCardWrapper = (
    comboId: string,
    card: Card,
    preferredPosition?: 'start' | 'end'
  ) => {
    const combo = normalizedTableCombinations.find((c) => c.id === comboId);
    if (combo && combo.type === 'sequence') {
      const res = CombinationValidator.canAddToSequence(combo, card, preferredPosition);
      if (!res.canAdd) return;
      onAddToMeld(comboId, card, res.position || 'end');
    } else {
      onAddToMeld(comboId, card, 'end');
    }
    setSelectedCardIds((prev) => prev.filter((id) => id !== card.id));
  };

  const detectDropTarget = (
    card: Card | null,
    clientX: number,
    clientY: number
  ):
    | { type: 'meld'; comboId: string; position?: 'start' | 'end'; assignedValue?: number }
    | { type: 'pozo' }
    | { type: 'meld_objective' }
    | null => {
    if (!card || !isMyTurn || !roomState.hasDrawnThisTurn || isRoundOver) return null;
    const samplePoints = [
      { x: clientX, y: clientY },
      { x: clientX, y: clientY - 26 },
    ];
    const hitsRect = (rect: DOMRect, pad = 10) =>
      samplePoints.some(
        (pt) =>
          pt.x >= rect.left - pad &&
          pt.x <= rect.right + pad &&
          pt.y >= rect.top - pad &&
          pt.y <= rect.bottom + pad
      );

    if (isCompactLandscape) {
      const now = Date.now();
      if (now - lastTabSwitchRef.current > 320) {
        for (const tabId of ['btn-landscape-view-player', 'btn-landscape-view-rival']) {
          const tabEl = document.getElementById(tabId);
          if (tabEl && hitsRect(tabEl.getBoundingClientRect(), 6)) {
            tabEl.click();
            lastTabSwitchRef.current = now;
            break;
          }
        }
      }
    }

    if (myHasMelded) {
      const meldEls = document.querySelectorAll<HTMLElement>('[data-meld-id]');
      for (const el of Array.from(meldEls)) {
        const comboId = el.getAttribute('data-meld-id');
        if (!comboId || !hitsRect(el.getBoundingClientRect(), 8)) continue;
        const combo = normalizedTableCombinations.find((c) => c.id === comboId);
        if (!combo) continue;
        if (combo.type === 'game') {
          if (CombinationValidator.canAddToGame(combo, card, allowDuplicates).canAdd) {
            return { type: 'meld', comboId };
          }
        } else {
          const rect = el.getBoundingClientRect();
          const preferSide: 'start' | 'end' =
            clientX < rect.left + rect.width / 2 ? 'start' : 'end';
          const seqCheck = CombinationValidator.canAddToSequence(
            combo,
            card,
            card.isJoker ? preferSide : undefined
          );
          if (seqCheck.canAdd) {
            return {
              type: 'meld',
              comboId,
              position: card.isJoker ? seqCheck.position : undefined,
              assignedValue: card.isJoker ? seqCheck.assignedValue : undefined,
            };
          }
        }
      }
    }

    if (pozoDropRef.current && hitsRect(pozoDropRef.current.getBoundingClientRect(), 14)) {
      return { type: 'pozo' };
    }

    if (
      !myHasMelded &&
      objectiveValidation?.isValid &&
      selectedCardIds.includes(card.id) &&
      tableMeldsDropRef.current &&
      hitsRect(tableMeldsDropRef.current.getBoundingClientRect(), 4)
    ) {
      return { type: 'meld_objective' };
    }

    return null;
  };

  const {
    isDragging,
    draggingIndex,
    dragOverIndex,
    dragPos,
    draggedCard,
    registerCardRef,
    handlePointerDown,
    handleCardClick,
  } = useHandReorder({
    cards: myHand,
    onReorder: onReorderHand,
    onSelectCard: (cardId: string) => {
      AudioManager.playCardClick();
      setSelectedCardIds((prev) =>
        prev.includes(cardId) ? prev.filter((id) => id !== cardId) : [...prev, cardId]
      );
    },
    onExternalDragMove: (card, x, y) => {
      const target = detectDropTarget(card, x, y);
      setHoveredDropZone(target);
      if (target) return true;
      if (handContainerRef.current) {
        const handRect = handContainerRef.current.getBoundingClientRect();
        if (y < handRect.top - 16) return true;
      }
      return false;
    },
    onExternalDrop: (card, x, y) => {
      const target = detectDropTarget(card, x, y);
      setHoveredDropZone(null);
      if (!target) return false;
      if (target.type === 'meld') {
        handleAddCardWrapper(target.comboId, card, target.position);
        return true;
      }
      if (target.type === 'pozo') {
        onDiscardCard(card.id);
        setSelectedCardIds([]);
        return true;
      }
      if (target.type === 'meld_objective' && objectiveValidation?.isValid && objectiveValidation.combinations) {
        onPlayMeld(objectiveValidation.combinations);
        setSelectedCardIds([]);
        return true;
      }
      return false;
    },
    onDragCancel: () => setHoveredDropZone(null),
  });

  const handleSortHand = (type: 'suit' | 'value' | 'combo') => {
    if (!onReorderHand) return;
    AudioManager.playCardClick();
    if (type === 'suit') {
      onReorderHand(DeckManager.sortBySuit(myHand));
    } else if (type === 'value') {
      onReorderHand(DeckManager.sortByValue(myHand));
    } else {
      onReorderHand(DeckManager.autoGroupCombos(myHand));
    }
  };

  // Hand card sizing matching solo studio layout
  const cardCount = myHand.length;
  const safeAvailableWidth = Math.max(280, containerWidth - 8);
  const boostRemainingHand = myHasMelded && cardCount <= 9;
  const landscapeCardCapW = Math.max(58, Math.min(92, Math.floor(boardHeight * 0.315 * (360 / 537))));
  const portraitSingleCapW = Math.max(62, Math.min(90, Math.floor(boardHeight * 0.16 * (360 / 537))));
  const portraitTwoRowCapW = Math.max(54, Math.min(74, Math.floor(boardHeight * 0.13 * (360 / 537))));

  const fanCardWidth = isCompactLandscape
    ? Math.min(landscapeCardCapW, boostRemainingHand ? 92 : 84)
    : Math.min(portraitSingleCapW, boostRemainingHand ? 88 : cardCount <= 6 ? 84 : 78);
  const fanCardHeight = Math.round(fanCardWidth * (537 / 360));
  const fanMaxStep =
    cardCount > 1
      ? Math.min(fanCardWidth + 5, Math.max(18, (safeAvailableWidth - fanCardWidth) / (cardCount - 1)))
      : fanCardWidth;
  const overlapMargin = cardCount > 1 ? -(fanCardWidth - fanMaxStep) : 0;

  const isSingleRowGrid = isCompactLandscape || cardCount <= 6;
  const gridGap = cardCount >= 13 ? 3 : 5;
  const gridCols = isSingleRowGrid ? Math.max(1, cardCount) : Math.ceil(cardCount / 2);
  const targetGridCardW = isCompactLandscape
    ? Math.min(landscapeCardCapW, boostRemainingHand ? 92 : 84)
    : isSingleRowGrid
    ? Math.min(portraitSingleCapW, cardCount <= 4 ? 90 : cardCount === 5 ? 84 : 80)
    : Math.min(portraitTwoRowCapW, boostRemainingHand ? 74 : 70);
  const noOverlapGridW =
    gridCols > 0
      ? Math.floor((safeAvailableWidth - gridGap * (gridCols - 1)) / gridCols)
      : targetGridCardW;
  const gridCardWidth = isSingleRowGrid
    ? targetGridCardW
    : Math.min(targetGridCardW, Math.max(60, noOverlapGridW));
  const gridCardHeight = Math.round(gridCardWidth * (537 / 360));
  const gridRowTotalAtGap = gridCols * gridCardWidth + Math.max(0, gridCols - 1) * gridGap;
  const gridCardMarginRight =
    gridCols <= 1
      ? 0
      : gridRowTotalAtGap <= safeAvailableWidth
      ? gridGap
      : Math.max(
          -(gridCardWidth - 22),
          (safeAvailableWidth - gridCardWidth) / (gridCols - 1) - gridCardWidth
        );

  const deckCardW = isCompactLandscape
    ? 72
    : normalizedTableCombinations.length === 0
    ? 96
    : normalizedTableCombinations.length <= 2
    ? 76
    : 64;
  const deckCardStyle: React.CSSProperties = {
    width: `${deckCardW}px`,
    aspectRatio: '360 / 537',
  };

  const showActionButtons = settings?.showActionButtons ?? false;
  const canDraw = isMyTurn && !roomState.hasDrawnThisTurn && roomState.deckCount > 0;
  const canDrawDiscard = isMyTurn && !roomState.hasDrawnThisTurn && Boolean(topDiscard);
  const canMeld = isMyTurn && roomState.hasDrawnThisTurn && !myHasMelded && Boolean(objectiveValidation?.isValid);
  const canAddToMeld = isMyTurn && roomState.hasDrawnThisTurn && myHasMelded && Boolean(singleSelectedCard && matchingComboForSelected);
  const canDiscard = isMyTurn && roomState.hasDrawnThisTurn && selectedCards.length === 1;

  return (
    <div
      ref={boardContainerRef}
      id="multiplayer-game-board"
      className="relative w-full h-[100dvh] max-h-[100dvh] flex flex-col items-center justify-between select-none overflow-hidden overscroll-none studio-backdrop-3d text-[#e8eaed]"
    >
      <div
        className={`w-full h-full flex flex-col justify-between gap-1 relative z-10 overflow-hidden select-none ${
          isCompactLandscape ? 'max-w-none px-2 py-1' : 'max-w-md sm:max-w-lg p-1.5 sm:p-2'
        }`}
      >
        {/* 1. UNIFIED TABLE & TOP BAR */}
        <div
          id="multi-table-panel"
          className={`felt-table-surface felt-theme-${settings?.tableFeltTheme || 'verde_esmeralda'} relative flex-1 min-h-0 flex flex-col rounded-xl border transition-colors overflow-hidden ${
            !isMyTurn && !isRoundOver ? 'border-[#7cb2c8]/50' : 'border-white/[0.09]'
          }`}
        >
          {/* Compact peek tab when header is collapsed */}
          {!headerOpen && (
            <button
              type="button"
              id="btn-reveal-multi-header"
              onClick={revealHeader}
              aria-label="Mostrar barra superior"
              className={`absolute z-30 px-2 py-[3px] bg-[#16191c]/95 hover:bg-[#1f2429] border border-white/[0.12] backdrop-blur-sm flex items-center gap-1.5 text-[9.5px] font-medium text-[#cfd4da] tabular-nums shadow-md transition-colors cursor-pointer ${
                isCompactLandscape
                  ? 'top-0 left-1/2 -translate-x-1/2 rounded-b-lg border-t-0'
                  : 'top-1 left-1.5 rounded-lg'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  isRoundOver || isMyTurn ? 'bg-[#e7a63e]' : 'bg-[#7cb2c8]'
                }`}
              />
              <span>
                R{roomState.roundNumber}/9{' '}
                <span className="text-[#e7a63e] font-semibold">{currentObjective.code}</span>
              </span>
              {rivals.some((rv) => !rv.connected) && (
                <WifiOff className="w-2.5 h-2.5 text-[#fca5a5] shrink-0" />
              )}
              <ChevronDown className="w-3 h-3 text-[#8d949e]" />
            </button>
          )}

          {/* Sliding Overlay Top Header (matches classic GameBoard) */}
          <header
            onPointerDown={() => {
              if (headerOpen) {
                scheduleHeaderHide(4500);
              }
            }}
            className={`absolute top-0 inset-x-0 z-40 flex items-center justify-between gap-1.5 px-2 py-1.5 border-b border-white/[0.06] bg-[#16191c]/95 backdrop-blur-md shadow-xl transition-all duration-200 ease-out ${
              headerOpen
                ? 'translate-y-0 opacity-100'
                : '-translate-y-full opacity-0 pointer-events-none'
            }`}
          >
            {/* Left: Round & Room Code */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowBreakdownModal(true)}
                title="Ver las 9 rondas"
                className="px-2 py-1 rounded-lg bg-[#202429] hover:bg-[#282d33] border border-white/[0.08] flex flex-col items-center justify-center transition-colors cursor-pointer tabular-nums leading-none"
              >
                <span className="text-[8.5px] font-medium uppercase tracking-wider text-[#8d949e]">
                  R{roomState.roundNumber}/9
                </span>
                <span className="text-[11px] font-semibold text-[#e7a63e] mt-0.5">
                  {currentObjective.code}
                </span>
              </button>

              <span className="hidden sm:inline-flex px-2 py-1 rounded-md bg-[#121518] border border-white/[0.07] font-mono text-[10.5px] font-semibold text-[#e7a63e]">
                {roomState.code}
              </span>
            </div>

            {/* Center: All Players Live Score / Turn */}
            <div className="flex-1 min-w-0 flex items-center justify-evenly gap-1.5 px-1 overflow-x-auto scrollbar-none">
              {rivals.map((rv, idx) => {
                const isTheirTurn = roomState.currentTurnId === rv.id && !isRoundOver;
                return (
                  <React.Fragment key={rv.id}>
                    {idx > 0 && <div className="w-px h-5 bg-white/[0.06] shrink-0" />}
                    <div className="flex flex-col items-center leading-tight min-w-0 shrink-0">
                      <div className="flex items-center gap-1 max-w-full">
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            isTheirTurn ? 'bg-[#7cb2c8]' : 'bg-[#565d66]'
                          }`}
                        />
                        <span
                          className={`font-semibold truncate ${
                            rivals.length > 1 ? 'text-[9.5px] max-w-[56px]' : 'text-[10.5px] max-w-[90px]'
                          } ${isTheirTurn ? 'text-[#9cc7d8]' : 'text-[#cfd4da]'}`}
                        >
                          {rv.name}
                        </span>
                        {!rv.connected && (
                          <span
                            title="Sin señal · volviendo"
                            className="inline-flex items-center gap-0.5 px-1 py-[1px] rounded bg-[#3a1618] border border-[#e06c6c]/45 text-[#fca5a5] text-[8.5px] font-semibold leading-none shrink-0"
                          >
                            <WifiOff className="w-2.5 h-2.5 shrink-0" />
                            <span>Sin señal</span>
                          </span>
                        )}
                      </div>
                      <div className="text-[9.5px] text-[#8d949e] tabular-nums whitespace-nowrap">
                        <span className="text-[#7cb2c8] font-semibold">{rv.score}</span>{' '}
                        <span className="text-[#6d747e]">({rv.cardCount})</span>
                      </div>
                    </div>
                  </React.Fragment>
                );
              })}

              <div className="w-px h-6 bg-white/[0.08] shrink-0" />

              {/* Local player block */}
              <div className="flex flex-col items-center leading-tight min-w-0 shrink-0">
                <div className="flex items-center gap-1 max-w-full">
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      isMyTurn ? 'bg-[#e7a63e]' : 'bg-[#565d66]'
                    }`}
                  />
                  <span
                    className={`font-semibold truncate ${
                      rivals.length > 1 ? 'text-[9.5px] max-w-[58px]' : 'text-[10.5px] max-w-[90px]'
                    } ${isMyTurn ? 'text-[#e8eaed]' : 'text-[#9aa2ac]'}`}
                  >
                    {isMyTurn ? 'Tu turno' : me?.name || 'Tú'}
                  </span>
                </div>
                <div className="text-[9.5px] text-[#8d949e] tabular-nums whitespace-nowrap">
                  <span className="text-[#e7a63e] font-semibold">{me?.score ?? 0}</span>{' '}
                  <span className="text-[#6d747e]">({myHand.length})</span>
                </div>
              </div>
            </div>

            {/* Right: Utility Buttons */}
            <div className="relative flex items-center gap-0.5 sm:gap-1 shrink-0">
              {onSendReaction && (
                <button
                  id="btn-multi-reactions"
                  type="button"
                  onClick={() => setShowReactionsMenu((prev) => !prev)}
                  className={`w-7 h-7 sm:w-7.5 sm:h-7.5 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                    showReactionsMenu
                      ? 'bg-[#2e271c] border-[#e7a63e]/60 text-[#e7a63e]'
                      : 'bg-[#23272c] hover:bg-[#2c3138] border-white/[0.08] text-[#cfd4da] hover:text-[#e8eaed]'
                  }`}
                  title="Reacción rápida"
                  aria-label="Enviar reacción rápida"
                >
                  <Smile className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                id="btn-multi-deck-poster"
                type="button"
                onClick={() => setShowDeckPoster(true)}
                className="w-7 h-7 sm:w-7.5 sm:h-7.5 rounded-lg bg-[#23272c] hover:bg-[#2c3138] border border-white/[0.08] text-[#cfd4da] hover:text-[#e8eaed] flex items-center justify-center transition-colors cursor-pointer"
                title="Ver baraja"
              >
                <Layers className="w-3.5 h-3.5" />
              </button>
              <button
                id="btn-multi-rules"
                type="button"
                onClick={() => setShowRules(true)}
                className="w-7 h-7 sm:w-7.5 sm:h-7.5 rounded-lg bg-[#23272c] hover:bg-[#2c3138] border border-white/[0.08] text-[#cfd4da] hover:text-[#e8eaed] flex items-center justify-center transition-colors cursor-pointer"
                title="Ver reglas"
              >
                <BookOpen className="w-3.5 h-3.5" />
              </button>
              <button
                id="btn-multi-fullscreen"
                type="button"
                onClick={() => {
                  AudioManager.playCardClick();
                  void toggleFullscreen();
                }}
                aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
                title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
                className={`w-7 h-7 sm:w-7.5 sm:h-7.5 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                  isFullscreen
                    ? 'bg-[#2e271c] border-[#e7a63e]/50 text-[#e7a63e]'
                    : 'bg-[#23272c] hover:bg-[#2c3138] border-white/[0.08] text-[#cfd4da] hover:text-[#e8eaed]'
                }`}
              >
                {isFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>
              {onOpenSettings && (
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="w-7 h-7 sm:w-7.5 sm:h-7.5 rounded-lg bg-[#23272c] hover:bg-[#2c3138] border border-white/[0.08] text-[#cfd4da] hover:text-[#e8eaed] flex items-center justify-center transition-colors cursor-pointer"
                  title="Ajustes"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                id="btn-multi-exit"
                type="button"
                onClick={() => setShowLeaveConfirm(true)}
                className="w-7 h-7 sm:w-7.5 sm:h-7.5 rounded-lg bg-[#2a1618] hover:bg-[#381d20] border border-[#9b3434]/50 text-[#f3b5b5] flex items-center justify-center transition-colors cursor-pointer"
                title="Salir de la mesa"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
              <button
                id="btn-hide-multi-header"
                type="button"
                onClick={hideHeader}
                title="Ocultar barra superior"
                aria-label="Ocultar barra superior"
                className="w-6.5 h-7 sm:w-7 sm:h-7.5 rounded-lg bg-[#202429] hover:bg-[#2a2f36] border border-white/[0.08] text-[#9aa2ac] hover:text-[#e8eaed] flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <ChevronUp className="w-3.5 h-3.5" />
              </button>

              {showReactionsMenu && onSendReaction && (() => {
                const unlockedStickers = getUnlockedStickers(SaveManager.loadStats());
                const lockedCount = Math.max(0, GAME_STICKERS.length - unlockedStickers.length);
                return (
                  <div
                    role="menu"
                    className="absolute right-0 top-9 z-50 w-[274px] p-2 rounded-[10px] bg-[#16191c]/98 border border-white/[0.12] backdrop-blur-md shadow-[0_14px_36px_rgba(0,0,0,0.75)] space-y-2"
                  >
                    <div className="px-1 flex items-center justify-between text-[10.5px] font-semibold uppercase tracking-wider text-[#9aa2ac]">
                      <span>Stickers ({unlockedStickers.length})</span>
                      {lockedCount > 0 && (
                        <span className="text-[9.5px] font-normal normal-case text-[#7f8791]">
                          +{lockedCount} en Tienda
                        </span>
                      )}
                    </div>
                    <div
                      className={`grid grid-cols-5 gap-1.5 overflow-y-auto pr-0.5 ${
                        isCompactLandscape ? 'max-h-[126px]' : 'max-h-[214px]'
                      }`}
                      style={{ scrollbarWidth: 'thin', scrollbarColor: '#3a3f46 transparent' }}
                    >
                      {unlockedStickers.map((sticker) => (
                        <button
                          key={sticker.id}
                          type="button"
                          title={sticker.label}
                          onClick={() => {
                            AudioManager.playCardClick();
                            onSendReaction(sticker.id);
                            setShowReactionsMenu(false);
                          }}
                          className="p-1 rounded-[7px] bg-[#101316] hover:bg-[#23282f] border border-white/[0.06] hover:border-[#e7a63e]/50 flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
                        >
                          <img
                            src={sticker.imageUrl}
                            alt={sticker.label}
                            className="w-10 h-10 object-contain"
                            draggable={false}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          </header>

          {/* Subtle error or last-action strip */}
          {(error || roomState.lastAction?.description) && (
            <div
              className={`shrink-0 py-1 bg-[#14171a]/90 border-b border-white/[0.05] flex items-center justify-between gap-2 text-[11px] min-h-[28px] transition-all ${
                !headerOpen && !isCompactLandscape ? 'pl-[86px] pr-2.5' : 'px-3'
              }`}
            >
              <span className={error ? 'text-[#f3b5b5] font-medium' : 'text-[#9aa2ac] truncate'}>
                {error || roomState.lastAction?.description}
              </span>
              <span className="font-mono text-[10px] text-[#7f8791] shrink-0">
                Sala {roomState.code}
              </span>
            </div>
          )}

          {/* Floating sticker / quick-reaction bubble */}
          {visibleReactionId && roomState.lastReaction?.id === visibleReactionId && (
            <FloatingStickerBanner
              imageUrl={
                roomState.lastReaction.imageUrl ||
                getStickerById(roomState.lastReaction.code)?.imageUrl
              }
              emoji={roomState.lastReaction.emoji}
              senderName={roomState.lastReaction.playerName}
              label={roomState.lastReaction.label}
              isOpponent={roomState.lastReaction.playerId !== myPlayerId}
            />
          )}

          {/* Table Content */}
          <div
            className={`flex-1 min-h-0 flex ${
              isCompactLandscape ? 'flex-row items-stretch' : 'flex-col'
            }`}
          >
            {/* Table Melds Area */}
            <div
              ref={tableMeldsDropRef}
              id="multi-table-melds-drop-zone"
              className={`min-w-0 flex-1 min-h-0 flex flex-col px-1.5 transition-colors ${
                normalizedTableCombinations.length === 0
                  ? 'justify-center items-center overflow-hidden py-1'
                  : isCompactLandscape
                  ? 'justify-start overflow-hidden py-0.5'
                  : 'justify-start overflow-y-auto overflow-x-hidden py-1'
              } ${
                hoveredDropZone?.type === 'meld_objective'
                  ? 'bg-[#e7a63e]/12 ring-2 ring-inset ring-[#e7a63e]/75'
                  : ''
              }`}
            >
              <TableMeldsContainer
                playerCount={activePlayerCount}
                tableCombinations={normalizedTableCombinations}
                selectedCard={isDragging && draggedCard ? draggedCard : singleSelectedCard}
                onAddCardToCombination={handleAddCardWrapper}
                canModifyCombination={() => isMyTurn && roomState.hasDrawnThisTurn && myHasMelded}
                objective={{
                  code: currentObjective.code,
                  description: currentObjective.description,
                }}
                currentTurn={isMyTurn ? 'player' : 'ai'}
                isCompactLandscape={isCompactLandscape}
                dragHoverComboId={hoveredDropZone?.type === 'meld' ? hoveredDropZone.comboId : null}
                dragHoverPosition={hoveredDropZone?.type === 'meld' ? hoveredDropZone.position : undefined}
              />
            </div>

            {/* Deck & Discard Dock */}
            <div
              className={`felt-deck-bay flex items-center justify-center shrink-0 ${
                isCompactLandscape
                  ? 'flex-row gap-3 px-3 py-1 border-l border-white/[0.07]'
                  : 'gap-6 py-1.5 px-3 border-t border-white/[0.07]'
              }`}
            >
              {/* Mazo */}
              <div className="flex flex-col-reverse items-center gap-1 shrink-0">
                <div className="flex items-center gap-1.5 leading-none tabular-nums min-h-[18px]">
                  <span className="text-[11px] font-semibold text-[#cfd4da]">Mazo</span>
                  <span className="text-[10px] text-[#7f8791]">{roomState.deckCount}</span>
                </div>
                <div
                  onClick={() => {
                    if (canDraw) onDrawCard('deck');
                  }}
                  className={`relative rounded-[7px] transition-transform duration-150 ${
                    canDraw
                      ? 'cursor-pointer hover:scale-[1.03] active:scale-[0.97] ring-2 ring-[#e7a63e]/75'
                      : 'opacity-90'
                  }`}
                >
                  {roomState.deckCount === 0 ? (
                    <div
                      style={deckCardStyle}
                      className="rounded-[7px] border border-dashed border-white/[0.15] bg-[#16191c] flex items-center justify-center p-0.5 text-center"
                    >
                      <span className="text-[8.5px] text-[#7f8791]">Vacío</span>
                    </div>
                  ) : (
                    <div className="relative card-pile-3d">
                      {roomState.deckCount > 14 && (
                        <div
                          style={deckCardStyle}
                          className="absolute top-[4px] left-[4px] rounded-[7px] bg-[#14171b] border border-white/[0.08]"
                        />
                      )}
                      {roomState.deckCount > 4 && (
                        <div
                          style={deckCardStyle}
                          className="absolute top-[2px] left-[2px] rounded-[7px] bg-[#1c2127] border border-white/[0.1]"
                        />
                      )}
                      <SpanishCard
                        faceDown
                        disableLift
                        size="custom"
                        style={deckCardStyle}
                        className="shadow-lg relative z-10 pointer-events-none"
                        deckCount={roomState.deckCount}
                        cardBackSkin={settings?.cardBackSkin || 'sol_de_mayo'}
                      />
                    </div>
                  )}
                </div>
              </div>

              <div
                className={`bg-white/[0.07] shrink-0 ${
                  isCompactLandscape ? 'w-px h-16' : 'w-px h-14'
                }`}
              />

              {/* Pozo */}
              <div className="flex flex-col items-center gap-1 shrink-0">
                <div
                  ref={pozoDropRef}
                  onClick={() => {
                    if (canDrawDiscard) onDrawCard('discard');
                  }}
                  className={`relative rounded-[7px] transition-all duration-150 ${
                    hoveredDropZone?.type === 'pozo'
                      ? 'ring-2 ring-[#e7a63e] scale-[1.06]'
                      : isDragging && isMyTurn && roomState.hasDrawnThisTurn && !isRoundOver
                      ? 'ring-2 ring-dashed ring-[#e7a63e]/65'
                      : canDrawDiscard
                      ? 'cursor-pointer hover:scale-[1.03] active:scale-[0.97] ring-2 ring-[#7cb2c8]/75'
                      : 'opacity-90'
                  }`}
                >
                  {topDiscard ? (
                    <div className="relative card-pile-3d">
                      {roomState.discardPile.length > 1 && (
                        <div
                          style={deckCardStyle}
                          className="absolute -top-0.5 -left-1 rounded-[7px] bg-[#191d21] border border-white/[0.08] -rotate-3"
                        />
                      )}
                      <SpanishCard
                        card={topDiscard}
                        disableLift
                        size="custom"
                        style={deckCardStyle}
                        className="shadow-lg rounded-[7px] relative z-10 pointer-events-none"
                      />
                    </div>
                  ) : (
                    <div
                      style={deckCardStyle}
                      className="rounded-[7px] border border-dashed border-white/[0.15] bg-[#16191c] flex items-center justify-center p-0.5 text-center"
                    >
                      <span className="text-[8.5px] text-[#7f8791]">Vacío</span>
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1.5 leading-none tabular-nums min-h-[18px]">
                  <span className="text-[11px] font-semibold text-[#cfd4da]">Pozo</span>
                  <span className="text-[10px] text-[#7f8791]">{roomState.discardPile.length}</span>
                  {roomState.discardPile.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowDiscardModal(true)}
                      title="Ver cartas del pozo"
                      className="w-4.5 h-4.5 rounded bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] text-[#9aa2ac] hover:text-[#e8eaed] flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Eye className="w-2.5 h-2.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 2. PLAYER HAND PANEL */}
        <div
          className={`studio-tray-3d relative z-20 shrink-0 rounded-xl border transition-all overflow-visible ${
            isCompactLandscape ? 'px-1.5 py-1' : 'px-1.5 py-1.5 sm:px-2.5 sm:py-2'
          } ${isMyTurn ? 'border-[#e7a63e]/50' : 'border-white/[0.08]'}`}
        >
          {/* Hand Header */}
          <div className={`flex items-center justify-between px-1 gap-1.5 ${isCompactLandscape ? 'mb-0.5' : 'mb-1'}`}>
            <div className="flex items-center gap-1.5 min-w-0 shrink">
              <span className="text-[12px] font-semibold text-[#e8eaed] truncate">
                {me?.name || 'Tú'}
              </span>
              <span className="text-[11px] text-[#8d949e] tabular-nums shrink-0">
                {myHand.length}
              </span>
              {myHasMelded && <Check className="w-3.5 h-3.5 text-[#73b89a] shrink-0" />}

              {!isCompactLandscape && isPlayingRoom && serverTurnDeadline && (
                <button
                  type="button"
                  id="btn-multi-turn-timer"
                  onClick={() => setTimerMuted((prev) => !prev)}
                  title={
                    timerMuted
                      ? 'Activar sonido del reloj'
                      : isMyTurn
                      ? 'Tiempo restante (toca para silenciar)'
                      : 'Tiempo del rival'
                  }
                  className={`px-1.5 py-0.5 rounded-md border text-[10.5px] font-semibold tabular-nums flex items-center gap-1 shrink-0 transition-colors cursor-pointer ${
                    isMyTurn && turnTimeLeft <= 10
                      ? 'bg-[#3a1618] border-[#ef4444]/70 text-[#fca5a5] animate-pulse'
                      : isMyTurn
                      ? 'bg-[#191c20] border-[#e7a63e]/40 text-[#e7a63e]'
                      : 'bg-[#191c20] border-white/[0.08] text-[#9aa1aa]'
                  }`}
                >
                  <Clock className="w-3 h-3 shrink-0" />
                  <span>{turnTimeLeft}s</span>
                </button>
              )}

              {isCompactLandscape && !isRoundOver && (
                <div className="flex items-center gap-1 ml-1 shrink-0">
                  <button
                    type="button"
                    id="btn-multi-discard-inline"
                    onClick={() => {
                      if (singleSelectedCard) {
                        onDiscardCard(singleSelectedCard.id);
                        setSelectedCardIds([]);
                      }
                    }}
                    disabled={!canDiscard}
                    className={`px-2.5 py-0.5 sm:py-1 rounded-md text-[10.5px] font-semibold flex items-center gap-1 whitespace-nowrap transition-colors ${
                      canDiscard
                        ? 'studio-btn-primary cursor-pointer'
                        : 'bg-[#1a1d21] border border-white/[0.08] text-[#5c636c] cursor-not-allowed'
                    }`}
                  >
                    <span>Descartar{selectedCards.length === 1 ? ' (1)' : ''}</span>
                  </button>

                  {!myHasMelded ? (
                    <button
                      type="button"
                      id="btn-multi-meld-inline"
                      onClick={() => {
                        if (objectiveValidation?.isValid && objectiveValidation.combinations) {
                          onPlayMeld(objectiveValidation.combinations);
                          setSelectedCardIds([]);
                        }
                      }}
                      disabled={!canMeld}
                      title={objectiveValidation?.reason || `Bajar ${currentObjective.title}`}
                      className={`px-2.5 py-0.5 sm:py-1 rounded-md text-[10.5px] font-semibold flex items-center gap-1 whitespace-nowrap transition-colors ${
                        canMeld
                          ? 'studio-btn-primary cursor-pointer'
                          : 'bg-[#1a1d21] border border-white/[0.08] text-[#5c636c] cursor-not-allowed'
                      }`}
                    >
                      <span>Bajar ({currentObjective.code})</span>
                    </button>
                  ) : matchingComboForSelected ? (
                    <button
                      type="button"
                      id="btn-multi-add-meld-inline"
                      onClick={() => {
                        if (singleSelectedCard) {
                          handleAddCardWrapper(matchingComboForSelected.id, singleSelectedCard);
                        }
                      }}
                      disabled={!canAddToMeld}
                      className={`px-2.5 py-0.5 sm:py-1 rounded-md text-[10.5px] font-semibold flex items-center gap-1 whitespace-nowrap transition-colors ${
                        canAddToMeld
                          ? 'studio-btn-primary cursor-pointer'
                          : 'bg-[#1a1d21] border border-white/[0.08] text-[#5c636c] cursor-not-allowed'
                      }`}
                    >
                      <PlusCircle className="w-3 h-3 shrink-0" />
                      <span>Pegar (+1)</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="px-2 py-0.5 sm:py-1 rounded-md bg-[#1a201e] border border-[#73b89a]/25 text-[#73b89a] text-[10px] font-medium flex items-center gap-1 whitespace-nowrap cursor-not-allowed"
                    >
                      <Check className="w-3 h-3 shrink-0" />
                      <span>Bajado ({currentObjective.code})</span>
                    </button>
                  )}

                  {isPlayingRoom && serverTurnDeadline && (
                    <button
                      type="button"
                      id="btn-multi-turn-timer"
                      onClick={() => setTimerMuted((prev) => !prev)}
                      title={
                        timerMuted
                          ? 'Activar sonido del reloj'
                          : isMyTurn
                          ? 'Tiempo restante (toca para silenciar)'
                          : 'Tiempo del rival'
                      }
                      className={`ml-1.5 px-1.5 py-0.5 rounded-md border text-[10.5px] font-semibold tabular-nums flex items-center gap-1 shrink-0 transition-colors cursor-pointer ${
                        isMyTurn && turnTimeLeft <= 10
                          ? 'bg-[#3a1618] border-[#ef4444]/70 text-[#fca5a5] animate-pulse'
                          : isMyTurn
                          ? 'bg-[#191c20] border-[#e7a63e]/40 text-[#e7a63e]'
                          : 'bg-[#191c20] border-white/[0.08] text-[#9aa1aa]'
                      }`}
                    >
                      <Clock className="w-3 h-3 shrink-0" />
                      <span>{turnTimeLeft}s</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {selectedCards.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedCardIds([])}
                  className="w-6 h-6 rounded-md bg-[#2a1f20] hover:bg-[#352526] text-[#e49a9a] border border-[#d97373]/25 flex items-center justify-center shrink-0 cursor-pointer"
                  title="Limpiar selección"
                >
                  <X className="w-3 h-3" />
                </button>
              )}

              {!isCompactLandscape && (
                <button
                  type="button"
                  onClick={() => setHandLayout(handLayout === 'grid' ? 'fan' : 'grid')}
                  className={`px-2 py-0.5 sm:py-1 rounded-md text-[10px] font-semibold border transition-colors cursor-pointer ${
                    handLayout === 'grid'
                      ? 'bg-[#e7a63e] text-[#16120b] border-[#e7a63e]'
                      : 'bg-[#191c20] hover:bg-[#23272d] text-[#cfd4da] border-white/[0.08]'
                  }`}
                >
                  {handLayout === 'grid' ? '2F' : '1F'}
                </button>
              )}

              <button
                type="button"
                onClick={() => handleSortHand('suit')}
                className="px-2 py-0.5 sm:py-1 rounded-md bg-[#191c20] hover:bg-[#23272d] text-[10px] text-[#cfd4da] font-medium border border-white/[0.08] cursor-pointer"
              >
                Palo
              </button>

              <button
                type="button"
                onClick={() => handleSortHand('value')}
                className="px-2 py-0.5 sm:py-1 rounded-md bg-[#191c20] hover:bg-[#23272d] text-[10px] text-[#cfd4da] font-medium border border-white/[0.08] tabular-nums cursor-pointer"
              >
                123
              </button>

              <button
                type="button"
                onClick={() => handleSortHand('combo')}
                className="px-2 py-0.5 sm:py-1 rounded-md bg-[#191c20] hover:bg-[#23272d] text-[10px] text-[#cfd4da] font-medium border border-white/[0.08] cursor-pointer"
              >
                Agrupar
              </button>
            </div>
          </div>

          {/* Cards Layout */}
          <div
            ref={handContainerRef}
            className={`w-full px-0.5 relative flex justify-center items-center overflow-visible select-none ${
              isCompactLandscape ? 'pt-2 pb-0.5' : 'pt-3.5 pb-1'
            }`}
          >
            {handLayout === 'fan' ? (
              <div
                className="flex items-end justify-center select-none overflow-visible"
                style={{ width: '100%', height: `${fanCardHeight + 14}px` }}
              >
                {myHand.map((card, idx) => {
                  const isSelected = selectedCardIds.includes(card.id);
                  const canPlayToTable = playableToTableCardIds.has(card.id);
                  const isBeingDragged = isDragging && draggingIndex === idx;
                  const isTargetSlot = isDragging && dragOverIndex === idx && draggingIndex !== idx;
                  const comboHint = gameCardIds.has(card.id)
                    ? 'game'
                    : seqCardIds.has(card.id)
                    ? 'sequence'
                    : undefined;

                  return (
                    <div
                      key={card.id}
                      ref={(el) => registerCardRef(idx, el)}
                      onPointerDown={(e) => handlePointerDown(e, idx, card.id)}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCardClick(card.id);
                      }}
                      className={`relative transition-transform duration-150 shrink-0 select-none touch-none cursor-pointer ${
                        isBeingDragged ? 'opacity-25 scale-95' : ''
                      } ${isTargetSlot ? 'ring-2 ring-[#e7a63e] rounded-lg scale-105 z-40' : ''}`}
                      style={{
                        width: `${fanCardWidth}px`,
                        height: `${fanCardHeight}px`,
                        marginRight: idx < cardCount - 1 ? `${overlapMargin}px` : '0px',
                        zIndex: isSelected ? 100 + idx : idx + 1,
                        transform: isSelected ? 'translateY(-14px) scale(1.04)' : undefined,
                      }}
                    >
                      <SpanishCard
                        card={card}
                        selected={isSelected}
                        disableLift={true}
                        isHighlighted={canPlayToTable}
                        badge={canPlayToTable ? 'MESA' : undefined}
                        comboHint={comboHint}
                        size="custom"
                        className="w-full h-full shadow-md pointer-events-none"
                      />
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="w-full flex flex-col items-center justify-center overflow-visible">
                <div
                  className="flex flex-col items-center justify-center overflow-visible"
                  style={{ gap: `${isSingleRowGrid ? 0 : 12}px` }}
                >
                  {(isSingleRowGrid
                    ? [myHand]
                    : [myHand.slice(0, Math.ceil(cardCount / 2)), myHand.slice(Math.ceil(cardCount / 2))]
                  ).map((rowCards, rowIdx) => {
                    const rowOffset = rowIdx === 0 ? 0 : Math.ceil(cardCount / 2);
                    const rowOverlap =
                      rowCards.length <= 1
                        ? 0
                        : rowCards.length * gridCardWidth + (rowCards.length - 1) * gridGap <=
                          safeAvailableWidth
                        ? gridGap
                        : Math.max(
                            -(gridCardWidth - 22),
                            (safeAvailableWidth - gridCardWidth) / (rowCards.length - 1) -
                              gridCardWidth
                          );
                    const activeMargin = isSingleRowGrid ? gridCardMarginRight : rowOverlap;

                    return (
                      <div key={rowIdx} className="flex items-center justify-center flex-nowrap overflow-visible">
                        {rowCards.map((card, localIdx) => {
                          const globalIdx = rowOffset + localIdx;
                          const isSelected = selectedCardIds.includes(card.id);
                          const canPlayToTable = playableToTableCardIds.has(card.id);
                          const isBeingDragged = isDragging && draggingIndex === globalIdx;
                          const isTargetSlot =
                            isDragging && dragOverIndex === globalIdx && draggingIndex !== globalIdx;
                          const comboHint = gameCardIds.has(card.id)
                            ? 'game'
                            : seqCardIds.has(card.id)
                            ? 'sequence'
                            : undefined;

                          return (
                            <div
                              key={card.id}
                              ref={(el) => registerCardRef(globalIdx, el)}
                              onPointerDown={(e) => handlePointerDown(e, globalIdx, card.id)}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCardClick(card.id);
                              }}
                              className={`transition-transform duration-150 relative select-none touch-none cursor-pointer shrink-0 ${
                                isBeingDragged ? 'opacity-25 scale-95' : ''
                              } ${isTargetSlot ? 'ring-2 ring-[#e7a63e] rounded-lg scale-105 z-40' : ''}`}
                              style={{
                                width: `${gridCardWidth}px`,
                                height: `${gridCardHeight}px`,
                                marginRight: localIdx < rowCards.length - 1 ? `${activeMargin}px` : '0px',
                                zIndex: isSelected ? 100 + globalIdx : globalIdx + 1,
                                transform: isSelected ? 'translateY(-13px) scale(1.04)' : undefined,
                              }}
                            >
                              <SpanishCard
                                card={card}
                                selected={isSelected}
                                disableLift={true}
                                isHighlighted={canPlayToTable}
                                badge={canPlayToTable ? 'MESA' : undefined}
                                comboHint={comboHint}
                                size="custom"
                                className="w-full h-full shadow-md pointer-events-none rounded-md sm:rounded-lg"
                              />
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Drag Floating Preview (portaled to body so it always renders ABOVE melds and deck) */}
          {isDragging &&
            draggedCard &&
            dragPos &&
            typeof document !== 'undefined' &&
            createPortal(
              <div
                className="fixed pointer-events-none z-[9999] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1"
                style={{ left: `${dragPos.x}px`, top: `${dragPos.y - 28}px` }}
              >
                {hoveredDropZone && (
                  <span className="px-2.5 py-0.5 rounded-md bg-[#e7a63e] text-[#16120b] text-[10px] font-bold uppercase tracking-wide shadow-lg whitespace-nowrap">
                    {hoveredDropZone.type === 'pozo'
                      ? 'Descartar aquí'
                      : hoveredDropZone.type === 'meld'
                      ? hoveredDropZone.position === 'start'
                        ? `← Pegar izq.${hoveredDropZone.assignedValue ? ` (=${hoveredDropZone.assignedValue})` : ''}`
                        : hoveredDropZone.position === 'end'
                        ? `Pegar der.${hoveredDropZone.assignedValue ? ` (=${hoveredDropZone.assignedValue})` : ''} →`
                        : '+ Pegar en juego'
                      : 'Bajar objetivo'}
                  </span>
                )}
                <div
                  className={`scale-110 shadow-2xl ring-2 rounded-lg rotate-2 opacity-95 ${
                    hoveredDropZone ? 'ring-[#73b89a]' : 'ring-[#e7a63e]'
                  }`}
                >
                  <SpanishCard card={draggedCard} selected={true} size="sm" className="pointer-events-none" />
                </div>
              </div>,
              document.body
            )}
        </div>

        {/* 3. ACTION BUTTONS */}
        {showActionButtons ? (
        <div className="grid gap-1.5 shrink-0 grid-cols-2">
          <button
            type="button"
            id="btn-multi-draw-deck"
            onClick={() => onDrawCard('deck')}
            disabled={!canDraw}
            className={`${isCompactLandscape ? 'py-1.5 px-2 text-[11px]' : 'py-2.5 px-3 text-[12px]'} rounded-lg font-semibold flex items-center justify-center gap-1.5 border transition-colors ${
              canDraw
                ? 'bg-[#202d35] hover:bg-[#273842] border-[#7cb2c8]/55 text-[#e8eaed] cursor-pointer'
                : 'bg-[#1a1d21] border-white/[0.05] text-[#5c636c] cursor-not-allowed'
            }`}
          >
            <Layers className={`w-3.5 h-3.5 shrink-0 ${canDraw ? 'text-[#7cb2c8]' : ''}`} />
            <span>Robar mazo</span>
          </button>

          <button
            type="button"
            id="btn-multi-draw-discard"
            onClick={() => onDrawCard('discard')}
            disabled={!canDrawDiscard}
            className={`${isCompactLandscape ? 'py-1.5 px-2 text-[11px]' : 'py-2.5 px-3 text-[12px]'} rounded-lg font-semibold flex items-center justify-center gap-1.5 border transition-colors ${
              canDrawDiscard
                ? 'bg-[#202d35] hover:bg-[#273842] border-[#7cb2c8]/55 text-[#e8eaed] cursor-pointer'
                : 'bg-[#1a1d21] border-white/[0.05] text-[#5c636c] cursor-not-allowed'
            }`}
          >
            <ArrowDownCircle className={`w-3.5 h-3.5 shrink-0 ${canDrawDiscard ? 'text-[#7cb2c8]' : ''}`} />
            <span>Robar pozo</span>
          </button>

          {!isCompactLandscape && (
            <button
              type="button"
              id="btn-multi-discard"
              onClick={() => {
                if (singleSelectedCard) {
                  onDiscardCard(singleSelectedCard.id);
                  setSelectedCardIds([]);
                }
              }}
              disabled={!canDiscard}
              className={`py-2.5 px-3 text-[12px] rounded-lg font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                canDiscard
                  ? 'studio-btn-primary cursor-pointer'
                  : 'bg-[#1a1d21] border border-white/[0.05] text-[#5c636c] cursor-not-allowed'
              }`}
            >
              <span>Descartar{selectedCards.length === 1 ? ' (1)' : ''}</span>
            </button>
          )}

          {!isCompactLandscape && (!myHasMelded ? (
            <button
              type="button"
              id="btn-multi-meld"
              onClick={() => {
                if (objectiveValidation?.isValid && objectiveValidation.combinations) {
                  onPlayMeld(objectiveValidation.combinations);
                  setSelectedCardIds([]);
                }
              }}
              disabled={!canMeld}
              title={objectiveValidation?.reason || `Bajar ${currentObjective.title}`}
              className="py-2.5 px-3 text-[12px] rounded-lg font-semibold flex items-center justify-center gap-1.5 transition-colors studio-btn-primary disabled:bg-[#1a1d21] disabled:border disabled:border-white/[0.05] disabled:text-[#5c636c] disabled:cursor-not-allowed"
            >
              <span>Bajar ({currentObjective.code})</span>
            </button>
          ) : matchingComboForSelected ? (
            <button
              type="button"
              id="btn-multi-add-meld"
              onClick={() => {
                if (singleSelectedCard) {
                  handleAddCardWrapper(matchingComboForSelected.id, singleSelectedCard);
                }
              }}
              disabled={!canAddToMeld}
              className={`py-2.5 px-3 text-[12px] rounded-lg font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                canAddToMeld
                  ? 'studio-btn-primary cursor-pointer'
                  : 'bg-[#1a1d21] border border-white/[0.05] text-[#5c636c] cursor-not-allowed'
              }`}
            >
              <PlusCircle className="w-3.5 h-3.5 shrink-0" />
              <span>Pegar (+1)</span>
            </button>
          ) : (
            <button
              type="button"
              disabled
              className="py-2.5 px-3 text-[12px] rounded-lg bg-[#1a201e] border border-[#73b89a]/25 text-[#73b89a] font-medium flex items-center justify-center gap-1.5 cursor-not-allowed"
            >
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>Bajado ({currentObjective.code})</span>
            </button>
          ))}
        </div>
        ) : !isCompactLandscape && !isRoundOver ? (
          <div className="grid gap-1.5 shrink-0 grid-cols-2">
            <button
              type="button"
              id="btn-multi-tactile-discard"
              onClick={() => {
                if (singleSelectedCard) {
                  onDiscardCard(singleSelectedCard.id);
                  setSelectedCardIds([]);
                }
              }}
              disabled={!canDiscard}
              className={`py-2.5 px-3 text-[12px] rounded-lg font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                canDiscard
                  ? 'studio-btn-primary cursor-pointer'
                  : 'bg-[#1a1d21] border border-white/[0.05] text-[#5c636c] cursor-not-allowed'
              }`}
            >
              <span>Descartar{selectedCards.length === 1 ? ' (1)' : ''}</span>
            </button>

            {!myHasMelded ? (
              <button
                type="button"
                id="btn-multi-tactile-meld"
                onClick={() => {
                  if (objectiveValidation?.isValid && objectiveValidation.combinations) {
                    onPlayMeld(objectiveValidation.combinations);
                    setSelectedCardIds([]);
                  }
                }}
                disabled={!canMeld}
                title={objectiveValidation?.reason || `Bajar ${currentObjective.title}`}
                className="py-2.5 px-3 text-[12px] rounded-lg font-semibold flex items-center justify-center gap-1.5 transition-colors studio-btn-primary disabled:bg-[#1a1d21] disabled:border disabled:border-white/[0.05] disabled:text-[#5c636c] disabled:cursor-not-allowed"
              >
                <span>Bajar ({currentObjective.code})</span>
              </button>
            ) : matchingComboForSelected ? (
              <button
                type="button"
                id="btn-multi-tactile-add-meld"
                onClick={() => {
                  if (singleSelectedCard) {
                    handleAddCardWrapper(matchingComboForSelected.id, singleSelectedCard);
                  }
                }}
                disabled={!canAddToMeld}
                className={`py-2.5 px-3 text-[12px] rounded-lg font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  canAddToMeld
                    ? 'studio-btn-primary cursor-pointer'
                    : 'bg-[#1a1d21] border border-white/[0.05] text-[#5c636c] cursor-not-allowed'
                }`}
              >
                <PlusCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Pegar (+1)</span>
              </button>
            ) : (
              <button
                type="button"
                disabled
                className="py-2.5 px-3 text-[12px] rounded-lg bg-[#1a201e] border border-[#73b89a]/25 text-[#73b89a] font-medium flex items-center justify-center gap-1.5 cursor-not-allowed"
              >
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>Bajado ({currentObjective.code})</span>
              </button>
            )}
          </div>
        ) : null}
      </div>

      {/* Round End / Game End Overlay */}
      {isRoundOver && (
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
                    Esperando a que {roomState.players.find((p) => p.isHost)?.name || rival?.name || 'el anfitrión'} pase a la ronda siguiente…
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
      )}

      {/* Leave Confirmation */}
      {showLeaveConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0b0d0e]/80 backdrop-blur-sm"
          onClick={() => setShowLeaveConfirm(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="studio-panel rounded-xl border border-white/[0.08] max-w-sm w-full overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
          >
            <div className="p-4 space-y-2">
              <h3 className="text-[15px] font-semibold text-[#e8eaed]">¿Salir de la mesa online?</h3>
              <p className="text-[12px] text-[#8d949e] leading-relaxed">
                Vas a desconectarte de la sala {roomState.code}. Si la partida sigue en curso, puedes volver a entrar desde Salas online o con el código usando tu mismo nombre.
              </p>
            </div>
            <div className="flex gap-2 px-4 py-3 bg-[#16191c] border-t border-white/[0.06]">
              <button
                type="button"
                onClick={() => setShowLeaveConfirm(false)}
                className="studio-btn-secondary flex-1 py-2 rounded-lg text-[12px] font-medium cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowLeaveConfirm(false);
                  onLeaveRoom();
                }}
                className="flex-1 py-2 rounded-lg bg-[#9b3434] hover:bg-[#b23c3c] text-white text-[12px] font-semibold cursor-pointer"
              >
                Sí, salir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Discard Pile Modal */}
      {showDiscardModal && (
        <div
          onClick={() => setShowDiscardModal(false)}
          className="fixed inset-0 z-[75] bg-[#0b0d0e]/80 backdrop-blur-sm flex items-center justify-center p-3"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="studio-panel w-full max-w-md max-h-[85dvh] flex flex-col rounded-xl border border-white/[0.08] overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-3 bg-[#16191c] border-b border-white/[0.06]">
              <h3 className="text-[14px] font-semibold text-[#e8eaed]">
                Pozo ({roomState.discardPile.length})
              </h3>
              <button
                type="button"
                onClick={() => setShowDiscardModal(false)}
                className="w-7 h-7 rounded-md bg-white/[0.04] hover:bg-white/[0.09] text-[#9aa2ac] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto p-3.5 bg-[#141719]">
              <div className="grid grid-cols-4 gap-2.5 justify-items-center">
                {[...roomState.discardPile].reverse().map((card, idx) => (
                  <SpanishCard
                    key={`${card.id}_mp_${idx}`}
                    card={card}
                    disableLift
                    size="custom"
                    className={`w-15 aspect-[360/537] rounded-lg shadow-md pointer-events-none ${
                      idx === 0 ? 'ring-2 ring-[#7cb2c8]' : ''
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <RoundBreakdownModal
        isOpen={showBreakdownModal}
        onClose={() => setShowBreakdownModal(false)}
        roundHistory={roomState.roundScoresHistory || []}
        currentRound={roomState.roundNumber}
      />
      <DeckPosterModal isOpen={showDeckPoster} onClose={() => setShowDeckPoster(false)} />
      <RulesModal isOpen={showRules} onClose={() => setShowRules(false)} />

      {showDealAnim && isPlayingRoom && (
        <DealingAnimationOverlay
          roundNumber={roomState.roundNumber}
          playerCount={Math.max(2, roomState.players.length)}
          cardBackSkin={settings?.cardBackSkin || 'sol_de_mayo'}
          topDiscardCard={
            roomState.discardPile.length > 0
              ? roomState.discardPile[roomState.discardPile.length - 1]
              : null
          }
          deckRemainingCount={roomState.deckCount}
          fastAnimations={settings?.fastAnimations}
          onComplete={() => setShowDealAnim(false)}
        />
      )}
    </div>
  );
};
