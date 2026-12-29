import React, { useState, useRef, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Card,
  TableCombination,
  CombinationType,
  TurnStep,
  TurnPlayer,
  RoundObjective,
  GameSettings,
  Suit,
  RoundResult,
  GameMode,
  PlayerCount,
  OpponentPlayer,
} from '../types';
import { SpanishCard } from './SpanishCard';
import { TableMeldsContainer } from './TableMeldView';
import { CombinationValidator } from '../utils/CombinationValidator';
import { triggerHapticPattern } from '../utils/haptics';
import { getRandomDialogue, DialogueTrigger } from '../config/CriolloDialoguesConfig';
import {
  ArrowDownCircle,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Eye,
  Layers,
  Maximize2,
  Minimize2,
  Pause,
  PlusCircle,
  SlidersHorizontal,
  Smile,
  Trophy,
  X,
} from 'lucide-react';
import { PauseModal } from './PauseModal';
import { useHandReorder } from '../hooks/useHandReorder';
import { useIsCompactLandscape } from '../hooks/useIsCompactLandscape';
import { RoundBreakdownModal } from './RoundBreakdownModal';
import { AudioManager } from '../utils/AudioManager';
import { getTurnTimeLimitSeconds } from '../config/GameRulesConfig';
import { StickerPickerPopover, FloatingStickerBanner } from './StickerOverlay';
import { DealingAnimationOverlay } from './DealingAnimationOverlay';
import { GAME_STICKERS, GameSticker } from '../config/StickersConfig';

interface GameBoardProps {
  roundNumber: number;
  objective: RoundObjective;
  playerHand: Card[];
  aiHand: Card[];
  deck: Card[];
  discardPile: Card[];
  tableCombinations: TableCombination[];
  playerScore: number;
  aiScore: number;
  currentTurn: TurnPlayer;
  turnStep: TurnStep;
  hasDrawnThisTurn: boolean;
  playerHasMelded: boolean;
  aiHasMelded: boolean;
  selectedCardIds: string[];
  settings: GameSettings;
  isAIThinking: boolean;
  isRoundOver?: boolean;
  latestRoundResult?: RoundResult | null;
  roundHistory?: RoundResult[];
  playerCount?: PlayerCount;
  opponents?: OpponentPlayer[];
  onNextRound?: () => void;
  onShowRoundEnd?: () => void;
  onSelectCard: (cardId: string) => void;
  onReorderHand?: (newHand: Card[]) => void;
  onDrawDeck: () => void;
  onDrawDiscard: () => void;
  onMeldObjective: (combinations: { type: CombinationType; cards: Card[] }[]) => void;
  onClearSelection?: () => void;
  onDiscardSelected: () => void;
  onDiscardCardById?: (cardId: string) => void;
  onAddCardToCombination: (combinationId: string, card: Card, position?: 'start' | 'end') => void;
  onSortHand: (type: 'suit' | 'value' | 'combo') => void;
  onOpenRules: () => void;
  onOpenTutorial: () => void;
  onOpenSettings: () => void;
  onOpenDeckPoster: () => void;
  onRestartRound?: () => void;
  onToggleSound?: () => void;
  onExitToMenu: () => void;
  gameMode?: GameMode;
  dealAnimKey?: number;
}

export const GameBoard: React.FC<GameBoardProps> = ({
  roundNumber,
  objective,
  playerHand,
  aiHand,
  deck,
  discardPile,
  tableCombinations,
  playerScore,
  aiScore,
  currentTurn,
  hasDrawnThisTurn,
  playerHasMelded,
  selectedCardIds,
  settings,
  isRoundOver = false,
  roundHistory = [],
  playerCount = 2,
  opponents = [],
  onNextRound,
  onShowRoundEnd,
  onSelectCard,
  onReorderHand,
  onDrawDeck,
  onDrawDiscard,
  onMeldObjective,
  onClearSelection,
  onDiscardSelected,
  onDiscardCardById,
  onAddCardToCombination,
  onSortHand,
  onOpenRules,
  onOpenSettings,
  onRestartRound,
  onToggleSound,
  onExitToMenu,
  gameMode = 'clasico',
  dealAnimKey = 0,
}) => {
  const [showPauseModal, setShowPauseModal] = useState(false);
  const [showDealAnim, setShowDealAnim] = useState(false);
  const lastDealKeyRef = useRef<number>(0);

  useEffect(() => {
    if (dealAnimKey > 0 && dealAnimKey !== lastDealKeyRef.current) {
      lastDealKeyRef.current = dealAnimKey;
      setShowDealAnim(true);
    }
  }, [dealAnimKey]);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [showBreakdownModal, setShowBreakdownModal] = useState(false);
  const [showDiscardModal, setShowDiscardModal] = useState(false);
  const [showStickerPicker, setShowStickerPicker] = useState(false);
  const [activeSticker, setActiveSticker] = useState<{
    sticker: GameSticker;
    senderName: string;
    isOpponent: boolean;
  } | null>(null);
  const stickerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stickerReplyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [handLayout, setHandLayout] = useState<'fan' | 'grid' | 'suits'>('grid');
  const [showComboHints] = useState<boolean>(true);
  const handContainerRef = useRef<HTMLDivElement>(null);
  const handPanelRef = useRef<HTMLDivElement>(null);
  const boardContainerRef = useRef<HTMLDivElement>(null);
  const tablePanelRef = useRef<HTMLDivElement>(null);
  const tableMeldsDropRef = useRef<HTMLDivElement>(null);
  const pozoDropRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState<number>(360);
  const [boardHeight, setBoardHeight] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerHeight : 760
  );
  const [tableSize, setTableSize] = useState<{ width: number; height: number }>({
    width: 360,
    height: 360,
  });
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const isCompactLandscape = useIsCompactLandscape();
  const [landscapeHeaderOpen, setLandscapeHeaderOpen] = useState<boolean>(true);
  const [hoveredDropZone, setHoveredDropZone] = useState<
    | { type: 'meld'; comboId: string; position?: 'start' | 'end'; assignedValue?: number }
    | { type: 'pozo' }
    | { type: 'meld_objective' }
    | null
  >(null);
  const [drawDragState, setDrawDragState] = useState<{
    source: 'deck' | 'discard';
    x: number;
    y: number;
    overHand: boolean;
  } | null>(null);
  const drawDragJustFinishedRef = useRef<boolean>(false);
  const drawDragCleanupRef = useRef<(() => void) | null>(null);
  const lastTabSwitchRef = useRef<number>(0);
  const landscapeHeaderTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scheduleLandscapeHeaderHide = (delayMs = 4000) => {
    if (landscapeHeaderTimerRef.current) clearTimeout(landscapeHeaderTimerRef.current);
    landscapeHeaderTimerRef.current = setTimeout(() => {
      setLandscapeHeaderOpen(false);
    }, delayMs);
  };

  const revealLandscapeHeader = () => {
    setLandscapeHeaderOpen(true);
    scheduleLandscapeHeaderHide(4500);
  };

  const hideLandscapeHeader = () => {
    if (landscapeHeaderTimerRef.current) clearTimeout(landscapeHeaderTimerRef.current);
    setLandscapeHeaderOpen(false);
  };

  useEffect(() => {
    const syncFullscreen = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsFullscreen(Boolean(document.fullscreenElement || doc.webkitFullscreenElement));
    };
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    syncFullscreen();
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
    };
  }, []);

  // Auto-tuck header bar shortly after loading/closing modals in both portrait and landscape
  useEffect(() => {
    if (showPauseModal || showBreakdownModal || showDiscardModal || showExitConfirm) {
      if (landscapeHeaderTimerRef.current) clearTimeout(landscapeHeaderTimerRef.current);
      return;
    }
    if (landscapeHeaderOpen) {
      scheduleLandscapeHeaderHide(3000);
    }
    return () => {
      if (landscapeHeaderTimerRef.current) clearTimeout(landscapeHeaderTimerRef.current);
    };
  }, [
    landscapeHeaderOpen,
    showPauseModal,
    showBreakdownModal,
    showDiscardModal,
    showExitConfirm,
  ]);

  const handleToggleFullscreen = async () => {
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
        // Allow free rotation on mobile when entering fullscreen
        const orient = screen.orientation as ScreenOrientation & { unlock?: () => void };
        orient?.unlock?.();
      }
    } catch {
      // Browser/iframe may restrict native fullscreen; fail silently
    }
  };

  // AI Criollo Dialogues State
  const [aiDialogue, setAiDialogue] = useState<string | null>(null);
  const dialogueTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suddenDeathTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerAIDialogue = (trigger: DialogueTrigger) => {
    if (settings.aiCommentsEnabled === false) return;
    const phrase = getRandomDialogue(trigger);
    setAiDialogue(phrase);
    if (dialogueTimerRef.current) clearTimeout(dialogueTimerRef.current);
    dialogueTimerRef.current = setTimeout(() => {
      setAiDialogue(null);
    }, 4000);
  };

  const showStickerBubble = (sticker: GameSticker, senderName: string, isOpponent: boolean) => {
    setActiveSticker({ sticker, senderName, isOpponent });
    if (stickerTimerRef.current) clearTimeout(stickerTimerRef.current);
    stickerTimerRef.current = setTimeout(() => {
      setActiveSticker(null);
    }, 2600);
  };

  const handleSendSticker = (sticker: GameSticker) => {
    setShowStickerPicker(false);
    showStickerBubble(sticker, playerNameDisplay, false);

    if (stickerReplyTimerRef.current) clearTimeout(stickerReplyTimerRef.current);
    if (Math.random() < 0.48) {
      stickerReplyTimerRef.current = setTimeout(() => {
        const replyPool = GAME_STICKERS.filter((s) => s.id !== sticker.id);
        const pick = replyPool[Math.floor(Math.random() * replyPool.length)] || GAME_STICKERS[0];
        const rivalName = opponents[0]?.name || 'Rival';
        showStickerBubble(pick, rivalName, true);
      }, 1250);
    }
  };

  useEffect(() => {
    return () => {
      if (dialogueTimerRef.current) clearTimeout(dialogueTimerRef.current);
      if (suddenDeathTimerRef.current) clearTimeout(suddenDeathTimerRef.current);
      if (stickerTimerRef.current) clearTimeout(stickerTimerRef.current);
      if (stickerReplyTimerRef.current) clearTimeout(stickerReplyTimerRef.current);
      if (drawDragCleanupRef.current) {
        drawDragCleanupRef.current();
        drawDragCleanupRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    triggerAIDialogue('match_start');
    if (gameMode === 'muerte_subita' && (playerScore >= 75 || aiScore >= 75)) {
      if (suddenDeathTimerRef.current) clearTimeout(suddenDeathTimerRef.current);
      suddenDeathTimerRef.current = setTimeout(() => triggerAIDialogue('sudden_death_danger'), 2000);
    }
  }, [roundNumber]);

  useEffect(() => {
    if (playerHasMelded) {
      triggerAIDialogue('player_meld');
    }
  }, [playerHasMelded]);

  // Turn countdown timer: Clásico = 60s, Con tiempo = 30s, Muerte súbita = sin límite
  const turnTimeLimit = getTurnTimeLimitSeconds(gameMode);
  const [turnTimeLeft, setTurnTimeLeft] = useState<number>(turnTimeLimit ?? 60);
  const [timerTickMuted, setTimerTickMuted] = useState<boolean>(false);
  const timerTickMutedRef = useRef<boolean>(false);
  timerTickMutedRef.current = timerTickMuted;

  const timeoutStateRef = useRef({
    playerHand,
    hasDrawnThisTurn,
    onDrawDeck,
    onDiscardCardById,
    onSelectCard,
    onDiscardSelected,
  });
  timeoutStateRef.current = {
    playerHand,
    hasDrawnThisTurn,
    onDrawDeck,
    onDiscardCardById,
    onSelectCard,
    onDiscardSelected,
  };

  useEffect(() => {
    if (turnTimeLimit === null || isRoundOver || showDealAnim) return;

    let remaining = turnTimeLimit;
    setTurnTimeLeft(remaining);
    if (currentTurn !== 'player') return;

    const interval = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        clearInterval(interval);
        AudioManager.playTimerExpired();
        const {
          playerHand: hand,
          hasDrawnThisTurn: hasDrawn,
          onDrawDeck: drawDeckFn,
          onDiscardCardById: discardByIdFn,
        } = timeoutStateRef.current;
        if (!hasDrawn) {
          drawDeckFn();
        } else if (hand.length > 0) {
          const nonJokers = hand.filter((c) => !c.isJoker);
          const pool = nonJokers.length > 0 ? nonJokers : hand;
          const cardToDiscard = [...pool].sort((a, b) => b.value - a.value)[0];
          if (discardByIdFn) {
            discardByIdFn(cardToDiscard.id);
          }
        }
        setTurnTimeLeft(turnTimeLimit);
        return;
      }
      if (remaining <= 10 && !timerTickMutedRef.current) {
        AudioManager.playTimerTick(remaining);
      }
      if (remaining === 10) {
        triggerAIDialogue('time_warning');
      }
      setTurnTimeLeft(remaining);
    }, 1000);

    return () => clearInterval(interval);
  }, [turnTimeLimit, currentTurn, hasDrawnThisTurn, isRoundOver, roundNumber, showDealAnim]);

  const playerNameDisplay = settings.playerName || 'Jugador';

  useEffect(() => {
    const updateSizes = () => {
      if (handContainerRef.current && handContainerRef.current.clientWidth > 0) {
        setContainerWidth(handContainerRef.current.clientWidth);
      }
      if (boardContainerRef.current && boardContainerRef.current.clientHeight > 0) {
        setBoardHeight(boardContainerRef.current.clientHeight);
      }
      if (tablePanelRef.current && tablePanelRef.current.clientHeight > 0) {
        setTableSize({
          width: tablePanelRef.current.clientWidth,
          height: tablePanelRef.current.clientHeight,
        });
      }
    };
    updateSizes();
    const observer = new ResizeObserver(updateSizes);
    if (handContainerRef.current) observer.observe(handContainerRef.current);
    if (boardContainerRef.current) observer.observe(boardContainerRef.current);
    if (tablePanelRef.current) observer.observe(tablePanelRef.current);
    return () => observer.disconnect();
  }, [isCompactLandscape]);

  const isPlayerTurn = currentTurn === 'player';
  const topDiscard = discardPile.length > 0 ? discardPile[discardPile.length - 1] : null;
  const isDeckEmpty = deck.length === 0;
  const allowTwinCards = playerCount > 2;

  const selectedCards = useMemo(
    () => playerHand.filter((c) => selectedCardIds.includes(c.id)),
    [playerHand, selectedCardIds]
  );
  const singleSelectedCard = selectedCards.length === 1 ? selectedCards[0] : null;

  const objectiveValidation = useMemo(() => {
    if (playerHasMelded || selectedCards.length === 0) return null;
    return CombinationValidator.validateObjectiveSelection(
      selectedCards,
      roundNumber,
      allowTwinCards
    );
  }, [playerHasMelded, selectedCards, roundNumber, allowTwinCards]);

  const detectDropTarget = (
    card: Card | null,
    clientX: number,
    clientY: number
  ):
    | { type: 'meld'; comboId: string; position?: 'start' | 'end'; assignedValue?: number }
    | { type: 'pozo' }
    | { type: 'meld_objective' }
    | null => {
    if (!card || !isPlayerTurn || !hasDrawnThisTurn || isRoundOver) return null;

    // Test both exact pointer coordinates and the visual lifted-card center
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

    // 1. In compact landscape, hovering a tab button switches between Mis bajadas / Rival smoothly
    if (isCompactLandscape) {
      const now = Date.now();
      if (now - lastTabSwitchRef.current > 320) {
        const tabIds = ['btn-landscape-view-player', 'btn-landscape-view-rival'];
        for (const tabId of tabIds) {
          const tabEl = document.getElementById(tabId);
          if (tabEl && hitsRect(tabEl.getBoundingClientRect(), 6)) {
            tabEl.click();
            lastTabSwitchRef.current = now;
            break;
          }
        }
      }
    }

    // 2. Check existing table melds (yours or rival's) when already melded
    if (playerHasMelded) {
      const meldEls = document.querySelectorAll<HTMLElement>('[data-meld-id]');
      for (const el of Array.from(meldEls)) {
        const comboId = el.getAttribute('data-meld-id');
        if (!comboId) continue;
        if (!hitsRect(el.getBoundingClientRect(), 8)) continue;
        const combo = tableCombinations.find((c) => c.id === comboId);
        if (!combo) continue;
        if (combo.owner !== 'player' && settings.allowAddToOpponent === false) continue;
        if (combo.type === 'game') {
          if (CombinationValidator.canAddToGame(combo, card, allowTwinCards).canAdd) {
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

    // 3. Check Pozo (discard pile)
    if (pozoDropRef.current && hitsRect(pozoDropRef.current.getBoundingClientRect(), 14)) {
      return { type: 'pozo' };
    }

    // 4. Check Table Melds drop area for lowering an already-selected valid objective
    if (
      !playerHasMelded &&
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
    cards: playerHand,
    onReorder: onReorderHand,
    onSelectCard,
    onExternalDragMove: (card, x, y) => {
      const target = detectDropTarget(card, x, y);
      setHoveredDropZone(target);
      if (target) return true;
      // Suppress hand-slot ticks whenever dragging high above the hand panel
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
        onAddCardToCombination(target.comboId, card, target.position);
        return true;
      }
      if (target.type === 'pozo') {
        if (onDiscardCardById) {
          onDiscardCardById(card.id);
        }
        return true;
      }
      if (target.type === 'meld_objective' && objectiveValidation?.isValid && objectiveValidation.combinations) {
        onMeldObjective(objectiveValidation.combinations);
        return true;
      }
      return false;
    },
    onDragCancel: () => setHoveredDropZone(null),
  });

  const latestDrawActionRef = useRef({
    canDraw: isPlayerTurn && !hasDrawnThisTurn && !isRoundOver && !isDeckEmpty,
    canDrawDiscard: isPlayerTurn && !hasDrawnThisTurn && !isRoundOver && Boolean(topDiscard),
    onDrawDeck,
    onDrawDiscard,
  });
  latestDrawActionRef.current = {
    canDraw: isPlayerTurn && !hasDrawnThisTurn && !isRoundOver && !isDeckEmpty,
    canDrawDiscard: isPlayerTurn && !hasDrawnThisTurn && !isRoundOver && Boolean(topDiscard),
    onDrawDeck,
    onDrawDiscard,
  };

  const handleDrawPilePointerDown = (
    e: React.PointerEvent,
    source: 'deck' | 'discard'
  ) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const allowed =
      source === 'deck'
        ? latestDrawActionRef.current.canDraw
        : latestDrawActionRef.current.canDrawDiscard;
    if (!allowed) return;

    const startX = e.clientX;
    const startY = e.clientY;
    let active = false;
    drawDragJustFinishedRef.current = false;

    const isOverHandPanel = (clientX: number, clientY: number) => {
      const panel = handPanelRef.current;
      if (!panel) return false;
      const r = panel.getBoundingClientRect();
      const pad = 12;
      return (
        clientX >= r.left - pad &&
        clientX <= r.right + pad &&
        clientY >= r.top - pad &&
        clientY <= r.bottom + pad
      );
    };

    const onMove = (moveEvent: PointerEvent) => {
      const dist = Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY);
      if (!active && dist > 8) {
        active = true;
        AudioManager.playCardGrab();
        triggerHapticPattern(14);
      }
      if (active) {
        moveEvent.preventDefault();
        setDrawDragState({
          source,
          x: moveEvent.clientX,
          y: moveEvent.clientY,
          overHand: isOverHandPanel(moveEvent.clientX, moveEvent.clientY),
        });
      }
    };

    const onUp = (upEvent: PointerEvent) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      drawDragCleanupRef.current = null;

      if (active) {
        drawDragJustFinishedRef.current = true;
        setTimeout(() => {
          drawDragJustFinishedRef.current = false;
        }, 120);

        if (isOverHandPanel(upEvent.clientX, upEvent.clientY)) {
          if (source === 'deck') {
            latestDrawActionRef.current.onDrawDeck();
          } else {
            latestDrawActionRef.current.onDrawDiscard();
          }
        } else {
          AudioManager.playCardDrop();
        }
      }
      setDrawDragState(null);
    };

    if (drawDragCleanupRef.current) {
      drawDragCleanupRef.current();
    }
    drawDragCleanupRef.current = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const { gameCardIds, seqCardIds } = useMemo(() => {
    const games = CombinationValidator.findPossibleGames(playerHand, allowTwinCards);
    const sequences = CombinationValidator.findPossibleSequences(playerHand);
    const gIds = new Set<string>();
    const sIds = new Set<string>();

    games.forEach((g) => g.forEach((c) => gIds.add(c.id)));
    sequences.forEach((s) => s.forEach((c) => sIds.add(c.id)));

    return { gameCardIds: gIds, seqCardIds: sIds };
  }, [playerHand, allowTwinCards]);

  const playableToTableCardIds = useMemo(() => {
    if (!playerHasMelded || !isPlayerTurn || !hasDrawnThisTurn) return new Set<string>();
    const ids = new Set<string>();
    for (const card of playerHand) {
      const fits = tableCombinations.some((combo) => {
        if (combo.owner !== 'player' && settings.allowAddToOpponent === false) return false;
        return combo.type === 'game'
          ? CombinationValidator.canAddToGame(combo, card, allowTwinCards).canAdd
          : CombinationValidator.canAddToSequence(combo, card).canAdd;
      });
      if (fits) ids.add(card.id);
    }
    return ids;
  }, [
    playerHand,
    tableCombinations,
    playerHasMelded,
    isPlayerTurn,
    hasDrawnThisTurn,
    settings.allowAddToOpponent,
    allowTwinCards,
  ]);

  const matchingComboForSelected = useMemo(() => {
    if (!singleSelectedCard || !playerHasMelded || !isPlayerTurn || !hasDrawnThisTurn) {
      return null;
    }
    const matches: { combo: TableCombination; isPlayer: boolean }[] = [];
    for (const combo of tableCombinations) {
      if (combo.owner !== 'player' && settings.allowAddToOpponent === false) continue;
      const canAdd =
        combo.type === 'game'
          ? CombinationValidator.canAddToGame(combo, singleSelectedCard, allowTwinCards).canAdd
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
    playerHasMelded,
    isPlayerTurn,
    hasDrawnThisTurn,
    tableCombinations,
    settings.allowAddToOpponent,
    allowTwinCards,
  ]);

  const getCardFullName = (card?: Card | null) => {
    if (!card) return '';
    if (card.isJoker) return 'Comodín (20 pts)';
    const suitNames: Record<Suit, string> = {
      oros: 'Oros',
      copas: 'Copas',
      espadas: 'Espadas',
      bastos: 'Bastos',
      comodin: 'Comodín',
    };
    const valName =
      card.value === 1
        ? 'As'
        : card.value === 10
        ? 'Sota'
        : card.value === 11
        ? 'Caballo'
        : card.value === 12
        ? 'Rey'
        : `${card.value}`;
    const pts = card.value >= 10 ? 10 : card.value;
    return `${valName} de ${suitNames[card.suit]} (${pts} pts)`;
  };

  const cardsBySuit = useMemo(() => {
    const grouped: { suit: Suit; label: string; color: string; cards: Card[] }[] = [
      { suit: 'oros', label: 'Oros', color: 'border-[#e7a63e]/30 bg-[#1d1c17] text-[#e7a63e]', cards: [] },
      { suit: 'copas', label: 'Copas', color: 'border-[#d97373]/30 bg-[#1f1819] text-[#e49a9a]', cards: [] },
      { suit: 'espadas', label: 'Espadas', color: 'border-[#7cb2c8]/30 bg-[#171d21] text-[#9cc7d8]', cards: [] },
      { suit: 'bastos', label: 'Bastos', color: 'border-[#73b89a]/30 bg-[#171f1c] text-[#9bd0b8]', cards: [] },
      { suit: 'comodin', label: 'Comodín', color: 'border-[#b09bd8]/30 bg-[#1c1a22] text-[#c3b1e6]', cards: [] },
    ];

    playerHand.forEach((card) => {
      const g = grouped.find((item) => item.suit === card.suit);
      if (g) g.cards.push(card);
    });

    grouped.forEach((g) => g.cards.sort((a, b) => a.value - b.value));
    return grouped.filter((g) => g.cards.length > 0);
  }, [playerHand]);

  // Dynamic hand distribution math maximizing card size within viewport width & height
  const cardCount = playerHand.length;
  const safeAvailableWidth = Math.max(280, containerWidth - 8);
  const boostRemainingHand = playerHasMelded && cardCount <= 9;

  const landscapeCardCapW = Math.max(
    58,
    Math.min(92, Math.floor(boardHeight * 0.315 * (360 / 537)))
  );
  const portraitSingleCapW = Math.max(
    64,
    Math.min(94, Math.floor(boardHeight * 0.165 * (360 / 537)))
  );
  const portraitTwoRowCapW = Math.max(
    56,
    Math.min(76, Math.floor(boardHeight * 0.135 * (360 / 537)))
  );

  const fanCardWidth = isCompactLandscape
    ? Math.min(landscapeCardCapW, boostRemainingHand ? 92 : 84)
    : Math.min(
        portraitSingleCapW,
        boostRemainingHand ? 90 : cardCount <= 6 ? 86 : 80
      );
  const fanCardHeight = Math.round(fanCardWidth * (537 / 360));
  const fanMaxStep =
    cardCount > 1
      ? Math.min(
          fanCardWidth + 5,
          Math.max(18, (safeAvailableWidth - fanCardWidth) / (cardCount - 1))
        )
      : fanCardWidth;
  const overlapMargin = cardCount > 1 ? -(fanCardWidth - fanMaxStep) : 0;

  const gridGap = cardCount >= 13 ? 3 : isCompactLandscape ? 5 : 5;
  const isSingleRowGrid = isCompactLandscape || cardCount <= 6;
  const gridCols = isSingleRowGrid ? Math.max(1, cardCount) : Math.ceil(cardCount / 2);

  const targetGridCardW = isCompactLandscape
    ? Math.min(landscapeCardCapW, boostRemainingHand ? 92 : 84)
    : isSingleRowGrid
    ? Math.min(
        portraitSingleCapW,
        cardCount <= 4 ? 92 : cardCount === 5 ? 86 : 82
      )
    : Math.min(
        portraitTwoRowCapW,
        boostRemainingHand ? 76 : 72
      );

  const noOverlapGridW =
    gridCols > 0
      ? Math.floor((safeAvailableWidth - gridGap * (gridCols - 1)) / gridCols)
      : targetGridCardW;
  const gridCardWidth = isSingleRowGrid
    ? targetGridCardW
    : Math.min(targetGridCardW, Math.max(64, noOverlapGridW));
  const gridCardHeight = Math.round(gridCardWidth * (537 / 360));
  const gridRowTotalAtGap =
    gridCols * gridCardWidth + Math.max(0, gridCols - 1) * gridGap;
  const gridCardMarginRight =
    gridCols <= 1
      ? 0
      : gridRowTotalAtGap <= safeAvailableWidth
      ? gridGap
      : Math.max(
          -(gridCardWidth - 22),
          (safeAvailableWidth - gridCardWidth) / (gridCols - 1) - gridCardWidth
        );

  // Subtle matte studio tints for the table surface preserving the Tapete theme setting
  const tableSurfaceTints: Record<string, string> = {
    verde_esmeralda: '#171f1d',
    azul_imperial: '#161b22',
    caoba_noble: '#1f1a17',
    borgona_real: '#20171a',
  };
  const activeTableBg = tableSurfaceTints[settings.tableFeltTheme || 'verde_esmeralda'] || tableSurfaceTints.verde_esmeralda;

  const drawLayout = settings.drawButtonsLayout || 'bottom';
  const showActionButtons = settings.showActionButtons ?? false;
  const showBottomDrawButtons = showActionButtons && drawLayout === 'bottom';
  const canDraw = isPlayerTurn && !hasDrawnThisTurn;
  const canDrawDiscard = canDraw && Boolean(topDiscard);
  const canMeld = isPlayerTurn && hasDrawnThisTurn && Boolean(objectiveValidation?.isValid);
  const canAddToMeld = isPlayerTurn && hasDrawnThisTurn && Boolean(singleSelectedCard && matchingComboForSelected);
  const canDiscard = isPlayerTurn && hasDrawnThisTurn && selectedCards.length === 1;

  const activeOpp =
    !isPlayerTurn && currentTurn.startsWith('ai_')
      ? opponents.find((o) => o.id === currentTurn)
      : null;
  const turnScore = isRoundOver
    ? playerScore
    : isPlayerTurn
    ? playerScore
    : activeOpp?.score ?? aiScore;
  const turnCardCount = isRoundOver
    ? playerHand.length
    : isPlayerTurn
    ? playerHand.length
    : activeOpp?.hand?.length ?? aiHand.length;

  return (
    <div
      ref={boardContainerRef}
      id="game-board-container"
      className="relative w-full h-[100dvh] max-h-[100dvh] flex flex-col items-center justify-between select-none overflow-hidden overscroll-none studio-backdrop-3d text-[#e8eaed]"
    >
      <div
        className={`w-full h-full flex flex-col justify-between gap-1 relative z-10 overflow-hidden select-none ${
          isCompactLandscape
            ? 'max-w-none px-2 py-1'
            : 'max-w-md sm:max-w-lg p-1.5 sm:p-2'
        }`}
      >
        {/* Sticky Round-End Banner (portrait only; landscape uses the bottom bar directly to maximize meld card height) */}
        {isRoundOver && !isCompactLandscape && (
          <div className="shrink-0 px-3 py-1.5 rounded-lg bg-[#242018] border border-[#e7a63e]/40 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Trophy className="w-4 h-4 text-[#e7a63e] shrink-0" />
              <span className="text-[12px] font-semibold text-[#e8eaed] truncate">
                Ronda {roundNumber}/9 finalizada
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {onShowRoundEnd && (
                <button
                  type="button"
                  id="btn-banner-show-score"
                  onClick={onShowRoundEnd}
                  className="studio-btn-secondary px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer"
                >
                  Resumen
                </button>
              )}
              {onNextRound && (
                <button
                  type="button"
                  id="btn-banner-next-round"
                  onClick={onNextRound}
                  className="studio-btn-primary px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-0.5 cursor-pointer"
                >
                  <span>{roundNumber < 9 ? `Ronda ${roundNumber + 1}` : 'Final'}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* 1. UNIFIED TABLE & HEADER BOX (single panel frees vertical room for larger meld cards) */}
        <div
          ref={tablePanelRef}
          id="table-board-panel"
          className={`felt-table-surface felt-theme-${settings.tableFeltTheme || 'verde_esmeralda'} relative flex-1 min-h-0 flex flex-col rounded-xl border transition-colors overflow-hidden ${
            !isPlayerTurn && !isRoundOver ? 'border-[#7cb2c8]/50' : 'border-white/[0.09]'
          }`}
          style={{ backgroundColor: activeTableBg }}
        >
          {/* Compact peek tab ONLY (no invisible full-width blocker so Rival / Mis bajadas stay 100% clickable) */}
          {!landscapeHeaderOpen && (
            <button
              type="button"
              id="btn-reveal-landscape-header"
              onClick={revealLandscapeHeader}
              aria-label="Mostrar barra superior"
              className={`absolute z-30 px-2.5 py-[3px] bg-[#16191c]/92 hover:bg-[#1f2429] border border-white/[0.12] backdrop-blur-sm flex items-center gap-1.5 text-[9.5px] font-medium text-[#cfd4da] tabular-nums shadow-md transition-colors cursor-pointer ${
                isCompactLandscape
                  ? 'top-0 left-1/2 -translate-x-1/2 rounded-b-lg border-t-0'
                  : 'top-1 left-1.5 rounded-lg'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  isRoundOver || isPlayerTurn ? 'bg-[#e7a63e]' : 'bg-[#7cb2c8]'
                }`}
              />
              <span>
                R{roundNumber}/9 <span className="text-[#e7a63e] font-semibold">{objective.code}</span>
              </span>
              <ChevronDown className="w-3 h-3 text-[#8d949e]" />
            </button>
          )}

          {/* Unified Header: sliding overlay drawer in both portrait and compact landscape */}
          <div
            onPointerDown={() => {
              if (landscapeHeaderOpen) {
                scheduleLandscapeHeaderHide(4500);
              }
            }}
            className={`absolute top-0 inset-x-0 z-40 flex items-center justify-between gap-2 px-2 py-1.5 border-b border-white/[0.06] bg-[#16191c]/95 backdrop-blur-md shadow-xl shrink-0 transition-all duration-200 ease-out ${
              landscapeHeaderOpen
                ? 'translate-y-0 opacity-100'
                : '-translate-y-full opacity-0 pointer-events-none'
            }`}
          >
            {/* Left: Round & Objective button */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowBreakdownModal(true)}
                title="Ver desglose de las 9 rondas"
                className="px-2 py-1 rounded-lg bg-[#202429] hover:bg-[#282d33] border border-white/[0.08] flex flex-col items-center justify-center transition-colors cursor-pointer tabular-nums leading-none"
              >
                <span className="text-[8.5px] font-medium uppercase tracking-wider text-[#8d949e]">
                  R{roundNumber}/9
                </span>
                <span className="text-[11px] font-semibold text-[#e7a63e] mt-0.5">
                  {objective.code}
                </span>
              </button>

              {turnTimeLimit !== null && !isRoundOver && (
                <button
                  type="button"
                  onClick={() => {
                    AudioManager.playCardClick();
                    setTimerTickMuted((prev) => !prev);
                  }}
                  title={
                    timerTickMuted
                      ? 'Sonido del reloj silenciado (toca para activar)'
                      : `Temporizador de ${turnTimeLimit}s (toca para silenciar tic-tac)`
                  }
                  className={`px-2 py-1 rounded-md border flex items-center gap-1 text-[10.5px] font-semibold tabular-nums cursor-pointer transition-colors ${
                    isPlayerTurn && turnTimeLeft <= 10
                      ? 'bg-[#361e20] border-[#d97373]/70 text-[#f2a0a0] animate-pulse'
                      : isPlayerTurn
                      ? 'bg-[#202429] border-[#e7a63e]/40 text-[#e7a63e]'
                      : 'bg-[#1a1d21] border-white/[0.06] text-[#7f8791]'
                  }`}
                >
                  <Clock className="w-3 h-3 shrink-0" />
                  <span>{isPlayerTurn ? `${turnTimeLeft}s` : `${turnTimeLimit}s`}</span>
                </button>
              )}
            </div>

            {/* Center: Evenly distributed Rival & Player Turn/Score */}
            {playerCount > 2 && opponents.length > 0 ? (
              <div className="flex-1 min-w-0 flex items-center justify-center gap-1.5 overflow-x-auto scrollbar-none">
                {opponents.map((opp) => {
                  const isThisOppTurn = currentTurn === opp.id || (opp.id === 'ai_1' && currentTurn === 'ai');
                  return (
                    <div
                      key={opp.id}
                      className={`flex flex-col items-center px-1.5 py-0.5 rounded-md border shrink-0 leading-tight text-[9.5px] tabular-nums ${
                        isThisOppTurn && !isRoundOver
                          ? 'bg-[#1c262d] border-[#7cb2c8]/55 text-[#e8eaed]'
                          : 'bg-[#1d2125] border-white/[0.06] text-[#cfd4da]'
                      }`}
                    >
                      <span className="font-semibold truncate max-w-[54px]">{opp.name}</span>
                      <span className="text-[#7cb2c8] font-medium">
                        {opp.score} <span className="text-[#7f8791]">({opp.hand?.length ?? aiHand.length})</span>
                      </span>
                    </div>
                  );
                })}
                <div className="flex flex-col items-center px-1.5 py-0.5 rounded-md border border-[#e7a63e]/40 bg-[#232018] shrink-0 leading-tight text-[9.5px] tabular-nums">
                  <span className="font-semibold text-[#e8eaed]">
                    {isRoundOver ? 'Fin' : isPlayerTurn ? 'Tu turno' : 'Tú'}
                  </span>
                  <span className="text-[#e7a63e] font-medium">
                    {isRoundOver ? playerScore : turnScore} <span className="text-[#8d949e]">({isRoundOver ? playerHand.length : turnCardCount})</span>
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex-1 min-w-0 flex items-center justify-evenly gap-2 px-1">
                {/* Rival block */}
                <div
                  className="flex flex-col items-center leading-tight min-w-0"
                  title={`Rival (${
                    settings.aiDifficulty === 'easy'
                      ? 'Fácil'
                      : settings.aiDifficulty === 'hard'
                      ? 'Difícil'
                      : 'Normal'
                  })`}
                >
                  <div className="flex items-center gap-1">
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        !isPlayerTurn && !isRoundOver ? 'bg-[#7cb2c8]' : 'bg-[#565d66]'
                      }`}
                    />
                    <span
                      className={`text-[10.5px] font-semibold truncate ${
                        !isPlayerTurn && !isRoundOver ? 'text-[#9cc7d8]' : 'text-[#cfd4da]'
                      }`}
                    >
                      {!isPlayerTurn && !isRoundOver ? 'Turno rival' : 'Rival'}
                    </span>
                  </div>
                  <div className="text-[10px] text-[#8d949e] tabular-nums whitespace-nowrap">
                    <span className="text-[#7cb2c8] font-semibold">{aiScore}</span> pts{' '}
                    <span className="text-[#6d747e]">({aiHand.length})</span>
                    {gameMode === 'muerte_subita' && (
                      <span className={aiScore >= 75 ? 'text-[#e49a9a] font-semibold ml-0.5' : 'ml-0.5'}>
                        /100
                      </span>
                    )}
                  </div>
                </div>

                <div className="w-px h-6 bg-white/[0.08] shrink-0" />

                {/* Player / Tu turno block */}
                <div className="flex flex-col items-center leading-tight min-w-0">
                  <div className="flex items-center gap-1">
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        isRoundOver || isPlayerTurn ? 'bg-[#e7a63e]' : 'bg-[#565d66]'
                      }`}
                    />
                    <span
                      className={`text-[10.5px] font-semibold truncate ${
                        isRoundOver || isPlayerTurn ? 'text-[#e8eaed]' : 'text-[#9aa2ac]'
                      }`}
                    >
                      {isRoundOver ? 'Finalizada' : isPlayerTurn ? 'Tu turno' : 'Tú'}
                    </span>
                  </div>
                  <div className="text-[10px] text-[#8d949e] tabular-nums whitespace-nowrap">
                    <span className="text-[#e7a63e] font-semibold">{playerScore}</span> pts{' '}
                    <span className="text-[#6d747e]">({playerHand.length})</span>
                  </div>
                </div>
              </div>
            )}

            {/* Right: Fullscreen, Pause & Settings buttons */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                id="btn-toggle-fullscreen"
                onClick={handleToggleFullscreen}
                title={isFullscreen ? 'Salir de pantalla completa' : 'Ampliar a pantalla completa'}
                aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Ampliar a pantalla completa'}
                className={`w-7.5 h-7.5 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                  isFullscreen
                    ? 'bg-[#e7a63e]/20 border-[#e7a63e]/55 text-[#e7a63e]'
                    : 'bg-[#23272c] hover:bg-[#2c3138] border-white/[0.08] text-[#cfd4da] hover:text-[#e8eaed]'
                }`}
              >
                {isFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowPauseModal(true)}
                title="Pausar partida"
                aria-label="Pausar partida"
                className="w-7.5 h-7.5 rounded-lg bg-[#23272c] hover:bg-[#2c3138] border border-white/[0.08] text-[#cfd4da] hover:text-[#e8eaed] flex items-center justify-center transition-colors cursor-pointer"
              >
                <Pause className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onOpenSettings}
                title="Ajustes de partida"
                aria-label="Ajustes de partida"
                className="w-7.5 h-7.5 rounded-lg bg-[#23272c] hover:bg-[#2c3138] border border-white/[0.08] text-[#cfd4da] hover:text-[#e8eaed] flex items-center justify-center transition-colors cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                id="btn-hide-landscape-header"
                onClick={hideLandscapeHeader}
                title="Ocultar barra superior"
                aria-label="Ocultar barra superior"
                className="w-7.5 h-7.5 rounded-lg bg-[#23272c] hover:bg-[#2c3138] border border-white/[0.08] text-[#9aa2ac] hover:text-[#e8eaed] flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* AI Criollo Dialogue Overlay (floating right below unified header, zero layout shift) */}
            {aiDialogue && (
              <div className="absolute top-[calc(100%+4px)] inset-x-1.5 z-30 px-3 py-1.5 rounded-lg bg-[#1c2024]/95 backdrop-blur-sm border border-white/[0.1] shadow-lg flex items-center justify-between gap-2">
                <p className="text-[11px] text-[#cfd4da] truncate">
                  <span className="text-[#e7a63e] font-semibold mr-1.5">Rival:</span>
                  <span className="italic">"{aiDialogue}"</span>
                </p>
                <button
                  type="button"
                  onClick={() => setAiDialogue(null)}
                  aria-label="Cerrar mensaje"
                  className="text-[#7f8791] hover:text-[#e8eaed] p-0.5 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Floating Sticker reaction bubble */}
          {activeSticker && (
            <FloatingStickerBanner
              imageUrl={activeSticker.sticker.imageUrl}
              emoji={activeSticker.sticker.emoji}
              senderName={activeSticker.senderName}
              label={activeSticker.sticker.label}
              isOpponent={activeSticker.isOpponent}
            />
          )}

          {/* Table Content: stacked in portrait, side-by-side in compact landscape */}
          <div
            onPointerDown={() => {
              if (landscapeHeaderOpen) {
                hideLandscapeHeader();
              }
            }}
            className={`flex-1 min-h-0 flex ${
              isCompactLandscape ? 'flex-row items-stretch' : 'flex-col'
            }`}
          >
            {/* Table Melds Area (static and locked when empty, scrollable only when melds exist) */}
            <div
              ref={tableMeldsDropRef}
              id="table-melds-drop-zone"
              className={`min-w-0 flex-1 min-h-0 flex flex-col px-1.5 transition-colors rounded-t-xl ${
                tableCombinations.length === 0
                  ? 'justify-center items-center overflow-hidden touch-none overscroll-none py-1'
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
                playerCount={playerCount}
                tableCombinations={tableCombinations}
                opponents={opponents}
                selectedCard={isDragging && draggedCard ? draggedCard : singleSelectedCard}
                onAddCardToCombination={onAddCardToCombination}
                canModifyCombination={(combo) =>
                  isPlayerTurn &&
                  hasDrawnThisTurn &&
                  playerHasMelded &&
                  (combo.owner === 'player' || settings.allowAddToOpponent !== false)
                }
                objective={objective}
                currentTurn={currentTurn}
                isCompactLandscape={isCompactLandscape}
                reserveTopLeftTab={!isCompactLandscape && !landscapeHeaderOpen}
                dragHoverComboId={hoveredDropZone?.type === 'meld' ? hoveredDropZone.comboId : null}
                dragHoverPosition={hoveredDropZone?.type === 'meld' ? hoveredDropZone.position : undefined}
              />
            </div>

            {/* Deck & Discard Dock: LARGE and cleanly centered in both portrait and landscape */}
            {(() => {
              const isTwoRowPortraitHand =
                !isCompactLandscape && handLayout === 'grid' && playerHand.length > 6;
              const deckCardW = isCompactLandscape
                ? Math.max(
                    60,
                    Math.min(
                      96,
                      Math.floor((tableSize.height - 44) * (360 / 537))
                    )
                  )
                : playerCount === 4
                ? Math.max(
                    56,
                    Math.min(
                      74,
                      Math.floor(tableSize.height * 0.24 * (360 / 537))
                    )
                  )
                : tableCombinations.length === 0
                ? Math.max(
                    96,
                    Math.min(
                      126,
                      Math.floor(tableSize.height * 0.56 * (360 / 537)),
                      Math.floor((tableSize.width - 48) * 0.36)
                    )
                  )
                : tableCombinations.length <= 2
                ? isTwoRowPortraitHand
                  ? Math.max(
                      72,
                      Math.min(
                        92,
                        Math.floor(tableSize.height * 0.275 * (360 / 537)),
                        Math.floor((tableSize.width - 48) * 0.31)
                      )
                    )
                  : Math.max(
                      84,
                      Math.min(
                        110,
                        Math.floor(tableSize.height * 0.34 * (360 / 537)),
                        Math.floor((tableSize.width - 48) * 0.34)
                      )
                    )
                : tableCombinations.length <= 4
                ? isTwoRowPortraitHand
                  ? Math.max(
                      64,
                      Math.min(
                        82,
                        Math.floor(tableSize.height * 0.24 * (360 / 537)),
                        Math.floor((tableSize.width - 48) * 0.29)
                      )
                    )
                  : Math.max(
                      76,
                      Math.min(
                        96,
                        Math.floor(tableSize.height * 0.29 * (360 / 537)),
                        Math.floor((tableSize.width - 48) * 0.31)
                      )
                    )
                : Math.max(
                    60,
                    Math.min(
                      78,
                      Math.floor(tableSize.height * 0.22 * (360 / 537))
                    )
                  );
              const showPortraitSideDraw =
                showActionButtons && drawLayout === 'sides' && !isCompactLandscape;
              const effectiveDeckCardW = showPortraitSideDraw
                ? Math.max(
                    56,
                    Math.min(
                      deckCardW,
                      80,
                      Math.floor((tableSize.width - 164) / 2)
                    )
                  )
                : deckCardW;
              const deckCardStyle: React.CSSProperties = {
                width: `${effectiveDeckCardW}px`,
                aspectRatio: '360 / 537',
              };

              return (
                <div
                  className={`felt-deck-bay flex items-center justify-center shrink-0 ${
                    isCompactLandscape
                      ? 'flex-row gap-3 px-3 py-1 border-l border-white/[0.07]'
                      : showPortraitSideDraw
                      ? 'gap-2 sm:gap-4 py-1.5 px-2.5 border-t border-white/[0.07] w-full max-w-full overflow-hidden'
                      : 'gap-5 sm:gap-7 py-1.5 px-3 border-t border-white/[0.07]'
                  }`}
                >
                  {/* Optional side draw deck button */}
                  {showActionButtons && drawLayout === 'sides' && (
                    <button
                      type="button"
                      id="btn-side-draw-deck"
                      onClick={onDrawDeck}
                      disabled={!canDraw}
                      title={hasDrawnThisTurn ? 'Ya robaste en este turno' : 'Robar del mazo'}
                      className={`px-1.5 py-2 rounded-lg text-[10px] sm:text-[10.5px] font-medium flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer shrink-0 w-[48px] sm:w-[58px] ${
                        canDraw
                          ? 'studio-btn-secondary border-[#7cb2c8]/50 text-[#e8eaed]'
                          : 'bg-white/[0.03] border border-white/[0.05] text-[#5e656e] cursor-not-allowed'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5 text-[#7cb2c8] shrink-0" />
                      <span className="leading-none">Mazo</span>
                    </button>
                  )}

                  {/* Deck (Mazo) with compact caption tucked neatly below */}
                  <div className="flex flex-col-reverse items-center gap-1 shrink-0">
                    <div className="flex items-center gap-1.5 leading-none tabular-nums min-h-[18px]">
                      <span className="text-[11px] font-semibold text-[#cfd4da]">Mazo</span>
                      <span className="text-[10px] text-[#7f8791]">
                        {deck.length}{playerCount > 2 ? '/100' : ''}
                      </span>
                    </div>
                    <div
                      id="draw-deck-area"
                      onPointerDown={(e) => handleDrawPilePointerDown(e, 'deck')}
                      onClick={() => {
                        if (drawDragJustFinishedRef.current) {
                          drawDragJustFinishedRef.current = false;
                          return;
                        }
                        if (canDraw) onDrawDeck();
                      }}
                      className={`relative rounded-[7px] transition-transform duration-150 ${
                        drawDragState?.source === 'deck'
                          ? 'opacity-50 scale-95 touch-none'
                          : canDraw
                          ? 'cursor-grab active:cursor-grabbing hover:scale-[1.03] active:scale-[0.97] ring-2 ring-[#e7a63e]/75 touch-none'
                          : 'opacity-90'
                      }`}
                    >
                      {isDeckEmpty ? (
                        <div
                          style={deckCardStyle}
                          className="rounded-[7px] border border-dashed border-white/[0.15] bg-[#16191c] flex items-center justify-center p-0.5 text-center"
                        >
                          <span className="text-[8.5px] text-[#7f8791] leading-tight">Vacío</span>
                        </div>
                      ) : (
                        <div className="relative card-pile-3d">
                          {deck.length > 14 && (
                            <div
                              style={deckCardStyle}
                              className="absolute top-[4px] left-[4px] rounded-[7px] bg-[#14171b] border border-white/[0.08]"
                            />
                          )}
                          {deck.length > 4 && (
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
                            deckCount={deck.length}
                            cardBackSkin={settings.cardBackSkin || 'sol_de_mayo'}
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

                  {/* Discard (Pozo) with compact caption tucked neatly below + Drag Drop target */}
                  <div className="flex flex-col items-center gap-1 shrink-0">
                    <div
                      ref={pozoDropRef}
                      id="draw-discard-area"
                      onPointerDown={(e) => handleDrawPilePointerDown(e, 'discard')}
                      onClick={() => {
                        if (drawDragJustFinishedRef.current) {
                          drawDragJustFinishedRef.current = false;
                          return;
                        }
                        if (canDrawDiscard) onDrawDiscard();
                      }}
                      className={`relative rounded-[7px] transition-all duration-150 ${
                        drawDragState?.source === 'discard'
                          ? 'opacity-45 scale-95 touch-none'
                          : hoveredDropZone?.type === 'pozo'
                          ? 'ring-2 ring-[#e7a63e] scale-[1.06] shadow-[0_0_20px_rgba(231,166,62,0.55)]'
                          : isDragging && isPlayerTurn && hasDrawnThisTurn && !isRoundOver
                          ? 'ring-2 ring-dashed ring-[#e7a63e]/65'
                          : canDrawDiscard
                          ? 'cursor-grab active:cursor-grabbing hover:scale-[1.03] active:scale-[0.97] ring-2 ring-[#7cb2c8]/75 touch-none'
                          : 'opacity-90'
                      }`}
                    >
                      {topDiscard ? (
                        <div className="relative card-pile-3d">
                          {discardPile.length > 1 && (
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
                      {hoveredDropZone?.type === 'pozo' && (
                        <div className="absolute inset-0 z-20 rounded-[7px] bg-[#e7a63e]/25 flex items-center justify-center pointer-events-none">
                          <span className="px-1.5 py-0.5 rounded bg-[#16120b]/90 text-[#e7a63e] text-[9px] font-bold uppercase tracking-wide shadow">
                            Descartar
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 leading-none tabular-nums min-h-[18px]">
                      <span className="text-[11px] font-semibold text-[#cfd4da]">Pozo</span>
                      <span className="text-[10px] text-[#7f8791]">{discardPile.length}</span>
                      {discardPile.length > 0 && (
                        <button
                          type="button"
                          id="btn-inspect-discard"
                          onClick={() => setShowDiscardModal(true)}
                          title="Ver cartas descartadas en el pozo"
                          aria-label="Ver historial del pozo"
                          className="w-4.5 h-4.5 rounded bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] text-[#9aa2ac] hover:text-[#e8eaed] flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Eye className="w-2.5 h-2.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Optional side draw discard button */}
                  {showActionButtons && drawLayout === 'sides' && (
                    <button
                      type="button"
                      id="btn-side-draw-discard"
                      onClick={onDrawDiscard}
                      disabled={!canDrawDiscard}
                      title={
                        !topDiscard
                          ? 'El pozo está vacío'
                          : hasDrawnThisTurn
                          ? 'Ya robaste en este turno'
                          : 'Robar la carta superior del pozo de descarte'
                      }
                      className={`px-1.5 py-2 rounded-lg text-[10px] sm:text-[10.5px] font-medium flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer shrink-0 w-[48px] sm:w-[58px] ${
                        canDrawDiscard
                          ? 'studio-btn-secondary border-[#7cb2c8]/50 text-[#e8eaed]'
                          : 'bg-white/[0.03] border border-white/[0.05] text-[#5e656e] cursor-not-allowed'
                      }`}
                    >
                      <ArrowDownCircle className="w-3.5 h-3.5 text-[#7cb2c8] shrink-0" />
                      <span className="leading-none">Pozo</span>
                    </button>
                  )}
                </div>
              );
            })()}
          </div>
        </div>

        {/* 3. PLAYER HAND PANEL */}
        <div
          ref={handPanelRef}
          id="player-hand-panel"
          className={`studio-tray-3d relative z-20 shrink-0 rounded-xl border transition-all overflow-visible ${
            isCompactLandscape ? 'px-1.5 py-1' : 'px-1.5 py-1.5 sm:px-2.5 sm:py-2'
          } ${
            drawDragState?.overHand
              ? 'border-[#e7a63e] ring-2 ring-[#e7a63e]/80 shadow-[0_0_20px_rgba(231,166,62,0.35)]'
              : drawDragState
              ? 'border-[#7cb2c8]/80 ring-2 ring-dashed ring-[#7cb2c8]/65'
              : isPlayerTurn && !isRoundOver
              ? 'border-[#e7a63e]/50'
              : 'border-white/[0.08]'
          }`}
        >
          {/* Hand Header (high z-index so Bajar/Descartar buttons are always cleanly clickable above cards) */}
          <div
            className={`relative z-[150] flex items-center justify-between px-1 gap-1.5 w-full min-w-0 ${
              isCompactLandscape ? 'mb-1' : 'mb-1.5'
            }`}
          >
            <div className="flex items-center gap-1.5 min-w-0 shrink">
              <span className="text-[12px] font-semibold text-[#e8eaed] truncate max-w-[92px] sm:max-w-[140px]">
                {playerNameDisplay}
              </span>
              <span className="text-[11px] text-[#8d949e] tabular-nums shrink-0">
                {playerHand.length}
              </span>
              {playerHasMelded && (
                <Check
                  className="w-3.5 h-3.5 text-[#73b89a] shrink-0"
                  aria-label="Objetivo bajado"
                />
              )}

              {/* Always-visible interactive Timer button (portrait placement) */}
              {!isCompactLandscape && turnTimeLimit !== null && !isRoundOver && (
                <button
                  type="button"
                  id="btn-turn-timer"
                  onClick={() => {
                    AudioManager.playCardClick();
                    setTimerTickMuted((prev) => !prev);
                  }}
                  aria-label={`Tiempo restante: ${isPlayerTurn ? turnTimeLeft : turnTimeLimit} segundos`}
                  title={
                    timerTickMuted
                      ? 'Reloj silenciado (toca para activar sonido)'
                      : `Turno: ${turnTimeLimit}s (toca para silenciar tic-tac)`
                  }
                  className={`px-1.5 py-0.5 rounded-md border flex items-center gap-1 text-[10.5px] font-semibold tabular-nums shrink-0 transition-colors cursor-pointer ${
                    isPlayerTurn && turnTimeLeft <= 10
                      ? 'bg-[#361e20] border-[#d97373]/75 text-[#f2a0a0] animate-pulse'
                      : isPlayerTurn && turnTimeLeft <= 20
                      ? 'bg-[#2a2318] border-[#e7a63e]/55 text-[#e7a63e]'
                      : isPlayerTurn
                      ? 'bg-[#1a1f24] border-white/[0.12] text-[#cfd4da]'
                      : 'bg-[#171a1e] border-white/[0.06] text-[#6d747e]'
                  } ${timerTickMuted ? 'opacity-70' : ''}`}
                >
                  <Clock className="w-3 h-3 shrink-0" />
                  <span>{isPlayerTurn ? `${turnTimeLeft}s` : `${turnTimeLimit}s`}</span>
                </button>
              )}

              {/* Compact landscape inline Descartar / Bajar followed by timer on the right */}
              {isCompactLandscape && !isRoundOver && (
                <div className="flex items-center gap-1 ml-1 shrink-0">
                  <button
                    type="button"
                    id="btn-action-discard-inline"
                    onClick={onDiscardSelected}
                    disabled={!canDiscard}
                    title={
                      !hasDrawnThisTurn
                        ? 'Debes robar antes de descartar'
                        : selectedCards.length !== 1
                        ? 'Selecciona exactamente 1 carta de tu mano para descartar'
                        : 'Descartar la carta seleccionada para terminar tu turno'
                    }
                    className={`px-2.5 py-0.5 sm:py-1 rounded-md text-[10.5px] font-semibold flex items-center gap-1 whitespace-nowrap transition-colors ${
                      canDiscard
                        ? 'studio-btn-primary cursor-pointer'
                        : 'bg-[#1a1d21] border border-white/[0.08] text-[#5c636c] cursor-not-allowed'
                    }`}
                  >
                    <span>Descartar{selectedCards.length === 1 ? ' (1)' : ''}</span>
                  </button>

                  {!playerHasMelded ? (
                    <button
                      type="button"
                      id="btn-action-meld-inline"
                      onClick={() => {
                        if (objectiveValidation?.isValid && objectiveValidation.combinations) {
                          onMeldObjective(objectiveValidation.combinations);
                        }
                      }}
                      disabled={!canMeld}
                      title={
                        !hasDrawnThisTurn
                          ? 'Debes robar una carta primero'
                          : objectiveValidation?.isValid
                          ? `Bajar objetivo (${objective.title})`
                          : objectiveValidation?.reason ||
                            `Selecciona las cartas de tu mano para ${objective.title}`
                      }
                      className={`px-2.5 py-0.5 sm:py-1 rounded-md text-[10.5px] font-semibold flex items-center gap-1 whitespace-nowrap transition-colors ${
                        canMeld
                          ? 'studio-btn-primary cursor-pointer'
                          : 'bg-[#1a1d21] border border-white/[0.08] text-[#5c636c] cursor-not-allowed'
                      }`}
                    >
                      <span>Bajar ({objective.code})</span>
                    </button>
                  ) : matchingComboForSelected ? (
                    <button
                      type="button"
                      id="btn-action-add-to-meld-inline"
                      onClick={() => {
                        if (singleSelectedCard && onAddCardToCombination) {
                          onAddCardToCombination(matchingComboForSelected.id, singleSelectedCard);
                        }
                      }}
                      disabled={!canAddToMeld}
                      title={`Colocar ${getCardFullName(singleSelectedCard)} en la mesa`}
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
                      id="btn-action-meld-done-inline"
                      disabled
                      title="Ya has bajado tu objetivo en esta ronda"
                      className="px-2 py-0.5 sm:py-1 rounded-md bg-[#1a201e] border border-[#73b89a]/25 text-[#73b89a] text-[10px] font-medium flex items-center gap-1 whitespace-nowrap cursor-not-allowed"
                    >
                      <Check className="w-3 h-3 shrink-0" />
                      <span>Bajado ({objective.code})</span>
                    </button>
                  )}

                  {turnTimeLimit !== null && (
                    <button
                      type="button"
                      id="btn-turn-timer"
                      onClick={() => {
                        AudioManager.playCardClick();
                        setTimerTickMuted((prev) => !prev);
                      }}
                      aria-label={`Tiempo restante: ${isPlayerTurn ? turnTimeLeft : turnTimeLimit} segundos`}
                      title={
                        timerTickMuted
                          ? 'Reloj silenciado (toca para activar sonido)'
                          : `Turno: ${turnTimeLimit}s (toca para silenciar tic-tac)`
                      }
                      className={`ml-1.5 px-1.5 py-0.5 rounded-md border flex items-center gap-1 text-[10.5px] font-semibold tabular-nums shrink-0 transition-colors cursor-pointer ${
                        isPlayerTurn && turnTimeLeft <= 10
                          ? 'bg-[#361e20] border-[#d97373]/75 text-[#f2a0a0] animate-pulse'
                          : isPlayerTurn && turnTimeLeft <= 20
                          ? 'bg-[#2a2318] border-[#e7a63e]/55 text-[#e7a63e]'
                          : isPlayerTurn
                          ? 'bg-[#1a1f24] border-white/[0.12] text-[#cfd4da]'
                          : 'bg-[#171a1e] border-white/[0.06] text-[#6d747e]'
                      } ${timerTickMuted ? 'opacity-70' : ''}`}
                    >
                      <Clock className="w-3 h-3 shrink-0" />
                      <span>{isPlayerTurn ? `${turnTimeLeft}s` : `${turnTimeLimit}s`}</span>
                    </button>
                  )}
                </div>
              )}

              {drawDragState && (
                <span className="px-1.5 py-0.5 rounded bg-[#e7a63e]/20 text-[#e7a63e] text-[9.5px] font-semibold whitespace-nowrap">
                  {drawDragState.overHand ? 'Soltar aquí' : 'Arrastrar aquí'}
                </span>
              )}
            </div>

            {/* Hand Sort & View Controls */}
            <div className="flex items-center gap-1 shrink-0">
              {selectedCards.length > 0 && onClearSelection && (
                <button
                  type="button"
                  id="btn-clear-selection"
                  onClick={onClearSelection}
                  className="w-6 h-6 rounded-md bg-[#2a1f20] hover:bg-[#352526] text-[#e49a9a] border border-[#d97373]/25 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                  title="Limpiar selección"
                  aria-label="Limpiar selección"
                >
                  <X className="w-3 h-3" />
                </button>
              )}

              {!isCompactLandscape && (
                <button
                  type="button"
                  id="btn-toggle-rows"
                  onClick={() => setHandLayout(handLayout === 'grid' ? 'fan' : 'grid')}
                  className={`px-2 py-0.5 sm:py-1 rounded-md text-[10px] font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    handLayout === 'grid'
                      ? 'bg-[#e7a63e] text-[#16120b] border-[#e7a63e]'
                      : 'bg-[#191c20] hover:bg-[#23272d] text-[#cfd4da] border-white/[0.08]'
                  }`}
                  title={
                    handLayout === 'grid'
                      ? 'Viendo en 2 filas (toca para 1 fila)'
                      : 'Viendo en 1 fila (toca para 2 filas)'
                  }
                >
                  {handLayout === 'grid' ? '2F' : '1F'}
                </button>
              )}

              <button
                type="button"
                id="btn-sort-suit"
                onClick={() => onSortHand('suit')}
                className="px-2 py-0.5 sm:py-1 rounded-md bg-[#191c20] hover:bg-[#23272d] text-[10px] text-[#cfd4da] font-medium border border-white/[0.08] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="Ordenar por palo"
              >
                Palo
              </button>

              <button
                type="button"
                id="btn-sort-value"
                onClick={() => onSortHand('value')}
                className="px-2 py-0.5 sm:py-1 rounded-md bg-[#191c20] hover:bg-[#23272d] text-[10px] text-[#cfd4da] font-medium border border-white/[0.08] tabular-nums transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="Ordenar por número (1 al 12)"
              >
                123
              </button>

              <button
                type="button"
                id="btn-sort-combo"
                onClick={() => onSortHand('combo')}
                className="px-2 py-0.5 sm:py-1 rounded-md bg-[#191c20] hover:bg-[#23272d] text-[10px] text-[#cfd4da] font-medium border border-white/[0.08] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="Agrupar tríos y escaleras"
              >
                Agrupar
              </button>

              <div className="relative shrink-0">
                <button
                  type="button"
                  id="btn-open-stickers"
                  onClick={() => {
                    AudioManager.playCardClick();
                    setShowStickerPicker((prev) => !prev);
                  }}
                  title="Enviar sticker al rival"
                  aria-label="Enviar sticker al rival"
                  className={`w-6.5 h-6.5 rounded-md border flex items-center justify-center transition-colors cursor-pointer ${
                    showStickerPicker
                      ? 'bg-[#e7a63e]/20 border-[#e7a63e]/60 text-[#e7a63e]'
                      : 'bg-[#191c20] hover:bg-[#23272d] border-white/[0.08] text-[#cfd4da] hover:text-[#e7a63e]'
                  }`}
                >
                  <Smile className="w-3.5 h-3.5" />
                </button>

                {showStickerPicker && (
                  <StickerPickerPopover
                    onSelect={handleSendSticker}
                    onClose={() => setShowStickerPicker(false)}
                  />
                )}
              </div>
            </div>
          </div>

          {/* Cards Layout */}
          <div
            ref={handContainerRef}
            className={`w-full px-0.5 relative z-10 flex justify-center items-center overflow-visible select-none ${
              isCompactLandscape ? 'pt-3 pb-0.5' : 'pt-4 pb-1'
            }`}
          >
            {/* 1-Row Fan */}
            {handLayout === 'fan' && (
              <div
                className="flex items-end justify-center select-none overflow-visible"
                style={{
                  width: '100%',
                  height: `${fanCardHeight + 14}px`,
                }}
              >
                {playerHand.map((card, idx) => {
                  const isSelected = selectedCardIds.includes(card.id);
                  const canPlayToTable = playableToTableCardIds.has(card.id);
                  const isBeingDragged = isDragging && draggingIndex === idx;
                  const isTargetSlot = isDragging && dragOverIndex === idx && draggingIndex !== idx;
                  const comboHint = showComboHints
                    ? gameCardIds.has(card.id)
                      ? 'game'
                      : seqCardIds.has(card.id)
                      ? 'sequence'
                      : undefined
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
                        zIndex: isSelected ? 80 + idx : idx + 1,
                        transform: isSelected
                          ? isCompactLandscape
                            ? 'translateY(-7px) scale(1.02)'
                            : 'translateY(-13px) scale(1.04)'
                          : undefined,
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
            )}

            {/* 2-Row / Spacious Grid with smart overlap when needed */}
            {handLayout === 'grid' && (
              <div className="w-full flex flex-col items-center justify-center overflow-visible">
                <div
                  className="flex flex-col items-center justify-center overflow-visible"
                  style={{ gap: `${isSingleRowGrid ? 0 : 12}px` }}
                >
                  {(isSingleRowGrid
                    ? [playerHand]
                    : [
                        playerHand.slice(0, Math.ceil(cardCount / 2)),
                        playerHand.slice(Math.ceil(cardCount / 2)),
                      ]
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
                      <div
                        key={rowIdx}
                        className="flex items-center justify-center flex-nowrap overflow-visible"
                      >
                        {rowCards.map((card, localIdx) => {
                          const globalIdx = rowOffset + localIdx;
                          const isSelected = selectedCardIds.includes(card.id);
                          const canPlayToTable = playableToTableCardIds.has(card.id);
                          const isBeingDragged = isDragging && draggingIndex === globalIdx;
                          const isTargetSlot =
                            isDragging && dragOverIndex === globalIdx && draggingIndex !== globalIdx;
                          const comboHint = showComboHints
                            ? gameCardIds.has(card.id)
                              ? 'game'
                              : seqCardIds.has(card.id)
                              ? 'sequence'
                              : undefined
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
                                marginRight:
                                  localIdx < rowCards.length - 1 ? `${activeMargin}px` : '0px',
                                zIndex: isSelected ? 80 + globalIdx : globalIdx + 1,
                                transform: isSelected
                                  ? isCompactLandscape
                                    ? 'translateY(-7px) scale(1.02)'
                                    : 'translateY(-13px) scale(1.04)'
                                  : undefined,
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

            {/* Suits Mode */}
            {handLayout === 'suits' && (
              <div className="w-full flex items-center justify-center gap-2 overflow-x-auto overflow-y-visible py-2.5 scrollbar-none">
                {cardsBySuit.map((group) => (
                  <div
                    key={`group-${group.suit}`}
                    className={`flex flex-col items-center p-1.5 rounded-lg border ${group.color} shrink-0 overflow-visible`}
                  >
                    <div className="text-[9.5px] font-semibold tracking-wide uppercase flex items-center gap-1 mb-1.5">
                      <span>{group.label}</span>
                      <span className="opacity-70 tabular-nums">({group.cards.length})</span>
                    </div>
                    <div className="flex items-center -space-x-3 sm:-space-x-4 overflow-visible">
                      {group.cards.map((card) => {
                        const globalIdx = playerHand.findIndex((c) => c.id === card.id);
                        const isSelected = selectedCardIds.includes(card.id);
                        const isBeingDragged = isDragging && draggingIndex === globalIdx;
                        const isTargetSlot =
                          isDragging && dragOverIndex === globalIdx && draggingIndex !== globalIdx;
                        const comboHint = showComboHints
                          ? gameCardIds.has(card.id)
                            ? 'game'
                            : seqCardIds.has(card.id)
                            ? 'sequence'
                            : undefined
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
                            className={`transition-transform duration-150 relative select-none touch-none cursor-pointer ${
                              isBeingDragged ? 'opacity-25 scale-95' : ''
                            } ${isTargetSlot ? 'ring-2 ring-[#e7a63e] rounded-lg scale-105 z-40' : ''}`}
                            style={{
                              zIndex: isSelected ? 80 : globalIdx + 1,
                              transform: isSelected
                                ? isCompactLandscape
                                  ? 'translateY(-6px) scale(1.02)'
                                  : 'translateY(-11px) scale(1.04)'
                                : undefined,
                            }}
                          >
                            <SpanishCard
                              card={card}
                              selected={isSelected}
                              disableLift={true}
                              comboHint={comboHint}
                              size="md"
                              className="shadow-md pointer-events-none"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Floating Dragged Card Overlay (portaled to body so it always renders ABOVE melds and deck) */}
          {isDragging &&
            draggedCard &&
            dragPos &&
            typeof document !== 'undefined' &&
            createPortal(
              <div
                className="fixed pointer-events-none z-[9999] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1"
                style={{
                  left: `${dragPos.x}px`,
                  top: `${dragPos.y - 28}px`,
                }}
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
                  <SpanishCard
                    card={draggedCard}
                    selected={true}
                    size="sm"
                    className="pointer-events-none"
                  />
                </div>
              </div>,
              document.body
            )}

          {drawDragState &&
            typeof document !== 'undefined' &&
            createPortal(
              <div
                className="fixed pointer-events-none z-[9999] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1"
                style={{
                  left: `${drawDragState.x}px`,
                  top: `${drawDragState.y - 22}px`,
                }}
              >
                {drawDragState.overHand && (
                  <span className="px-2.5 py-0.5 rounded-md bg-[#e7a63e] text-[#16120b] text-[10px] font-bold uppercase tracking-wide shadow-lg whitespace-nowrap">
                    {drawDragState.source === 'deck' ? 'Robar del mazo' : 'Robar del pozo'}
                  </span>
                )}
                <div
                  className={`scale-110 shadow-2xl ring-2 rounded-lg -rotate-2 opacity-95 ${
                    drawDragState.overHand ? 'ring-[#73b89a]' : 'ring-[#e7a63e]'
                  }`}
                >
                  {drawDragState.source === 'deck' ? (
                    <SpanishCard
                      faceDown
                      disableLift
                      size="sm"
                      cardBackSkin={settings.cardBackSkin || 'sol_de_mayo'}
                      className="pointer-events-none"
                    />
                  ) : topDiscard ? (
                    <SpanishCard
                      card={topDiscard}
                      disableLift
                      size="sm"
                      className="pointer-events-none"
                    />
                  ) : null}
                </div>
              </div>,
              document.body
            )}
        </div>

        {/* 4. ACTION BUTTONS */}
        {isRoundOver ? (
          <div className="flex items-center gap-2 shrink-0">
            {onShowRoundEnd && (
              <button
                type="button"
                id="btn-board-reopen-score"
                onClick={onShowRoundEnd}
                className={`studio-btn-secondary px-4 rounded-lg text-[12px] font-medium shrink-0 cursor-pointer ${
                  isCompactLandscape ? 'py-1.5' : 'py-2.5'
                }`}
              >
                Ver puntos
              </button>
            )}
            {onNextRound && (
              <button
                type="button"
                id="btn-board-next-round"
                onClick={onNextRound}
                className={`studio-btn-primary flex-1 px-4 rounded-lg text-[13px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                  isCompactLandscape ? 'py-1.5' : 'py-2.5'
                }`}
              >
                <span>
                  {roundNumber < 9
                    ? `Avanzar a la ronda ${roundNumber + 1}/9`
                    : 'Ver resultado final'}
                </span>
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        ) : showActionButtons && (!isCompactLandscape || showBottomDrawButtons) ? (
          <div
            className={`grid gap-1.5 shrink-0 grid-cols-2`}
          >
            {showBottomDrawButtons && (
              <>
                <button
                  type="button"
                  id="btn-action-draw-deck"
                  onClick={onDrawDeck}
                  disabled={!canDraw}
                  title={hasDrawnThisTurn ? 'Ya has robado carta este turno' : 'Robar carta del mazo'}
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
                  id="btn-action-draw-discard"
                  onClick={onDrawDiscard}
                  disabled={!canDrawDiscard}
                  title={
                    !topDiscard
                      ? 'El pozo está vacío'
                      : hasDrawnThisTurn
                      ? 'Ya has robado carta este turno'
                      : 'Robar la carta superior del pozo de descarte'
                  }
                  className={`${isCompactLandscape ? 'py-1.5 px-2 text-[11px]' : 'py-2.5 px-3 text-[12px]'} rounded-lg font-semibold flex items-center justify-center gap-1.5 border transition-colors ${
                    canDrawDiscard
                      ? 'bg-[#202d35] hover:bg-[#273842] border-[#7cb2c8]/55 text-[#e8eaed] cursor-pointer'
                      : 'bg-[#1a1d21] border-white/[0.05] text-[#5c636c] cursor-not-allowed'
                  }`}
                >
                  <ArrowDownCircle
                    className={`w-3.5 h-3.5 shrink-0 ${canDrawDiscard ? 'text-[#7cb2c8]' : ''}`}
                  />
                  <span>Robar pozo</span>
                </button>
              </>
            )}

            {!isCompactLandscape && (<>
            <button
              type="button"
              id="btn-action-discard"
              onClick={onDiscardSelected}
              disabled={!canDiscard}
              title={
                !hasDrawnThisTurn
                  ? 'Debes robar antes de descartar'
                  : selectedCards.length !== 1
                  ? 'Selecciona exactamente 1 carta de tu mano para descartar'
                  : 'Descartar la carta seleccionada para terminar tu turno'
              }
              className={`${isCompactLandscape ? 'py-1.5 px-2 text-[11px]' : 'py-2.5 px-3 text-[12px]'} rounded-lg font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                canDiscard
                  ? 'studio-btn-primary cursor-pointer'
                  : 'bg-[#1a1d21] border border-white/[0.05] text-[#5c636c] cursor-not-allowed'
              }`}
            >
              <span>Descartar{selectedCards.length === 1 ? ' (1)' : ''}</span>
            </button>

            {!playerHasMelded ? (
              <button
                type="button"
                id="btn-action-meld"
                onClick={() => {
                  if (objectiveValidation?.isValid && objectiveValidation.combinations) {
                    onMeldObjective(objectiveValidation.combinations);
                  }
                }}
                disabled={!canMeld}
                title={
                  !hasDrawnThisTurn
                    ? 'Debes robar una carta primero'
                    : objectiveValidation?.isValid
                    ? `Bajar objetivo (${objective.title})`
                    : objectiveValidation?.reason ||
                      `Selecciona las cartas de tu mano para ${objective.title}`
                }
                className={`${isCompactLandscape ? 'py-1.5 px-2 text-[11px]' : 'py-2.5 px-3 text-[12px]'} rounded-lg font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  canMeld
                    ? 'studio-btn-primary cursor-pointer'
                    : 'bg-[#1a1d21] border border-white/[0.05] text-[#5c636c] cursor-not-allowed'
                }`}
              >
                <span>Bajar ({objective.code})</span>
              </button>
            ) : matchingComboForSelected ? (
              <button
                type="button"
                id="btn-action-add-to-meld"
                onClick={() => {
                  if (singleSelectedCard && onAddCardToCombination) {
                    onAddCardToCombination(matchingComboForSelected.id, singleSelectedCard);
                  }
                }}
                disabled={!canAddToMeld}
                title={`Colocar ${getCardFullName(singleSelectedCard)} en la mesa`}
                className={`${isCompactLandscape ? 'py-1.5 px-2 text-[11px]' : 'py-2.5 px-3 text-[12px]'} rounded-lg font-semibold flex items-center justify-center gap-1.5 transition-colors ${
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
                id="btn-action-meld-done"
                disabled
                title="Ya has bajado tu objetivo en esta ronda"
                className={`${isCompactLandscape ? 'py-1.5 px-2 text-[11px]' : 'py-2.5 px-3 text-[12px]'} rounded-lg bg-[#1a201e] border border-[#73b89a]/25 text-[#73b89a] font-medium flex items-center justify-center gap-1.5 cursor-not-allowed`}
              >
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>Bajado ({objective.code})</span>
              </button>
            )}
            </>)}
          </div>
        ) : !isCompactLandscape && !showActionButtons && !isRoundOver ? (
          <div className="grid gap-1.5 shrink-0 grid-cols-2">
            <button
              type="button"
              id="btn-tactile-discard"
              onClick={onDiscardSelected}
              disabled={!canDiscard}
              title={
                !hasDrawnThisTurn
                  ? 'Debes robar antes de descartar'
                  : selectedCards.length !== 1
                  ? 'Selecciona exactamente 1 carta de tu mano para descartar'
                  : 'Descartar la carta seleccionada para terminar tu turno'
              }
              className={`py-2.5 px-3 text-[12px] rounded-lg font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                canDiscard
                  ? 'studio-btn-primary cursor-pointer'
                  : 'bg-[#1a1d21] border border-white/[0.05] text-[#5c636c] cursor-not-allowed'
              }`}
            >
              <span>Descartar{selectedCards.length === 1 ? ' (1)' : ''}</span>
            </button>

            {!playerHasMelded ? (
              <button
                type="button"
                id="btn-tactile-meld-objective"
                onClick={() => {
                  if (objectiveValidation?.isValid && objectiveValidation.combinations) {
                    onMeldObjective(objectiveValidation.combinations);
                  }
                }}
                disabled={!canMeld}
                title={objectiveValidation?.reason || `Bajar ${objective.title}`}
                className={`py-2.5 px-3 text-[12px] rounded-lg font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  canMeld
                    ? 'studio-btn-primary cursor-pointer'
                    : 'bg-[#1a1d21] border border-white/[0.05] text-[#5c636c] cursor-not-allowed'
                }`}
              >
                <span>Bajar ({objective.code})</span>
              </button>
            ) : matchingComboForSelected ? (
              <button
                type="button"
                id="btn-tactile-add-to-meld"
                onClick={() => {
                  if (singleSelectedCard && onAddCardToCombination) {
                    onAddCardToCombination(matchingComboForSelected.id, singleSelectedCard);
                  }
                }}
                disabled={!canAddToMeld}
                title={`Colocar ${getCardFullName(singleSelectedCard)} en la mesa`}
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
                id="btn-tactile-meld-done"
                disabled
                title="Ya has bajado tu objetivo en esta ronda"
                className="py-2.5 px-3 text-[12px] rounded-lg bg-[#1a201e] border border-[#73b89a]/25 text-[#73b89a] font-medium flex items-center justify-center gap-1.5 cursor-not-allowed"
              >
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>Bajado ({objective.code})</span>
              </button>
            )}
          </div>
        ) : null}
      </div>

      {/* Pause Modal */}
      <PauseModal
        isOpen={showPauseModal}
        roundNumber={roundNumber}
        playerScore={playerScore}
        aiScore={aiScore}
        settings={settings}
        onResume={() => setShowPauseModal(false)}
        onRestartRound={() => {
          setShowPauseModal(false);
          if (onRestartRound) onRestartRound();
        }}
        onOpenRules={() => {
          setShowPauseModal(false);
          onOpenRules();
        }}
        onToggleSound={() => {
          if (onToggleSound) onToggleSound();
        }}
        onExitToMenu={() => {
          setShowPauseModal(false);
          onExitToMenu();
        }}
      />

      {/* Exit Confirmation Modal */}
      {showExitConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0b0d0e]/80 backdrop-blur-sm"
          onClick={() => setShowExitConfirm(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="studio-panel rounded-xl border border-white/[0.08] max-w-sm w-full overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
          >
            <div className="p-4 space-y-2">
              <h3 className="text-[15px] font-semibold text-[#e8eaed]">
                ¿Volver al menú principal?
              </h3>
              <p className="text-[12px] text-[#8d949e] leading-relaxed">
                Tu progreso en la ronda {roundNumber} quedará guardado para continuar cuando quieras.
              </p>
            </div>
            <div className="flex gap-2 px-4 py-3 bg-[#16191c] border-t border-white/[0.06]">
              <button
                id="btn-cancel-exit"
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="studio-btn-secondary flex-1 py-2 rounded-lg text-[12px] font-medium cursor-pointer"
              >
                Cancelar
              </button>
              <button
                id="btn-confirm-exit"
                type="button"
                onClick={() => {
                  setShowExitConfirm(false);
                  onExitToMenu();
                }}
                className="studio-btn-primary flex-1 py-2 rounded-lg text-[12px] font-semibold cursor-pointer"
              >
                Guardar y salir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 9-Round Breakdown Modal */}
      <RoundBreakdownModal
        isOpen={showBreakdownModal}
        onClose={() => setShowBreakdownModal(false)}
        roundHistory={roundHistory}
        currentRound={roundNumber}
      />

      {/* Discard Pile Inspector Modal */}
      {showDiscardModal && (
        <div
          onClick={() => setShowDiscardModal(false)}
          className="fixed inset-0 z-[75] bg-[#0b0d0e]/80 backdrop-blur-sm flex items-center justify-center p-3"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="studio-panel w-full max-w-md max-h-[85dvh] flex flex-col rounded-xl border border-white/[0.08] shadow-[0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden"
          >
            <div className="flex items-center justify-between gap-2 px-4 py-3 bg-[#16191c] border-b border-white/[0.06] shrink-0">
              <div className="min-w-0">
                <h3 className="text-[14px] font-semibold text-[#e8eaed] truncate">
                  Pozo <span className="text-[#8d949e] font-normal tabular-nums">({discardPile.length})</span>
                </h3>
                <p className="text-[11px] text-[#7f8791]">
                  Ordenado desde la última carta descartada
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDiscardModal(false)}
                aria-label="Cerrar pozo"
                className="w-7 h-7 rounded-md bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.06] text-[#9aa2ac] hover:text-[#e8eaed] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-3.5 bg-[#141719]">
              {discardPile.length === 0 ? (
                <div className="text-center text-[12px] text-[#7f8791] py-8">
                  El pozo está vacío.
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-2.5 justify-items-center">
                  {[...discardPile].reverse().map((card, revIdx) => (
                    <div key={`${card.id}_pozo_${revIdx}`} className="flex flex-col items-center gap-1">
                      <div className="relative">
                        <SpanishCard
                          card={card}
                          disableLift
                          size="custom"
                          className={`w-15 sm:w-17 aspect-[360/537] rounded-lg shadow-md pointer-events-none ${
                            revIdx === 0 ? 'ring-2 ring-[#7cb2c8]' : ''
                          }`}
                        />
                        {revIdx === 0 && (
                          <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 px-1.5 py-[1px] rounded bg-[#7cb2c8] text-[#111518] text-[8px] font-semibold uppercase tracking-wide whitespace-nowrap">
                            Tope
                          </span>
                        )}
                      </div>
                      <span className="text-[9.5px] text-[#9aa2ac] text-center leading-tight">
                        {getCardFullName(card).split(' (')[0]}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="px-4 py-3 bg-[#16191c] border-t border-white/[0.06] shrink-0">
              <button
                type="button"
                onClick={() => setShowDiscardModal(false)}
                className="studio-btn-primary w-full py-2.5 rounded-lg text-[13px] font-semibold cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {showDealAnim && !isRoundOver && (
        <DealingAnimationOverlay
          roundNumber={roundNumber}
          playerCount={playerCount}
          cardBackSkin={settings.cardBackSkin || 'sol_de_mayo'}
          topDiscardCard={discardPile.length > 0 ? discardPile[discardPile.length - 1] : null}
          deckRemainingCount={deck.length}
          fastAnimations={settings.fastAnimations}
          onComplete={() => setShowDealAnim(false)}
        />
      )}
    </div>
  );
};
