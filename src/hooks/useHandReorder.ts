import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Card } from '../types';
import { AudioManager } from '../utils/AudioManager';

interface UseHandReorderOptions {
  cards: Card[];
  onReorder?: (newCards: Card[]) => void;
  onSelectCard: (cardId: string) => void;
  onExternalDragMove?: (card: Card | null, clientX: number, clientY: number) => boolean;
  onExternalDrop?: (card: Card, clientX: number, clientY: number) => boolean;
  onDragCancel?: () => void;
}

export function useHandReorder({
  cards,
  onReorder,
  onSelectCard,
  onExternalDragMove,
  onExternalDrop,
  onDragCancel,
}: UseHandReorderOptions) {
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const cardRefs = useRef<Map<number, HTMLElement>>(new Map());
  const justDraggedRef = useRef<boolean>(false);
  const lastTickIndexRef = useRef<number | null>(null);
  const callbacksRef = useRef({
    cards,
    onReorder,
    onExternalDragMove,
    onExternalDrop,
    onDragCancel,
  });
  callbacksRef.current = {
    cards,
    onReorder,
    onExternalDragMove,
    onExternalDrop,
    onDragCancel,
  };

  const dragInfoRef = useRef<{
    startIndex: number;
    cardId: string;
    startX: number;
    startY: number;
    isDragActive: boolean;
    timerId: any;
  } | null>(null);
  const cleanupListenersRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      if (dragInfoRef.current?.timerId) {
        clearTimeout(dragInfoRef.current.timerId);
      }
      if (cleanupListenersRef.current) {
        cleanupListenersRef.current();
        cleanupListenersRef.current = null;
      }
    };
  }, []);

  const registerCardRef = useCallback((index: number, el: HTMLElement | null) => {
    if (el) {
      cardRefs.current.set(index, el);
    } else {
      cardRefs.current.delete(index);
    }
  }, []);

  const findClosestIndex = useCallback(
    (clientX: number, clientY: number): number => {
      let closestIdx = 0;
      let minDistance = Infinity;

      cardRefs.current.forEach((el, idx) => {
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const dx = clientX - centerX;
        const dy = (clientY - centerY) * 1.5;
        const dist = dx * dx + dy * dy;

        if (dist < minDistance) {
          minDistance = dist;
          closestIdx = idx;
        }
      });

      return closestIdx;
    },
    []
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent, index: number, cardId: string) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;

      const startX = e.clientX;
      const startY = e.clientY;
      justDraggedRef.current = false;
      lastTickIndexRef.current = index;

      const timerId = setTimeout(() => {
        if (dragInfoRef.current && !dragInfoRef.current.isDragActive) {
          dragInfoRef.current.isDragActive = true;
          setIsDragging(true);
          setDraggingIndex(index);
          setDragOverIndex(index);
          setDragPos({ x: startX, y: startY });
          AudioManager.playCardGrab();
          try {
            navigator.vibrate?.(18);
          } catch {
            // ignore
          }
        }
      }, 200);

      dragInfoRef.current = {
        startIndex: index,
        cardId,
        startX,
        startY,
        isDragActive: false,
        timerId,
      };

      const handleGlobalPointerMove = (moveEvent: PointerEvent) => {
        if (!dragInfoRef.current) return;

        const deltaX = Math.abs(moveEvent.clientX - startX);
        const deltaY = Math.abs(moveEvent.clientY - startY);

        if (!dragInfoRef.current.isDragActive && (deltaX > 8 || deltaY > 8)) {
          clearTimeout(dragInfoRef.current.timerId);
          dragInfoRef.current.isDragActive = true;
          setIsDragging(true);
          setDraggingIndex(index);
          AudioManager.playCardGrab();
          try {
            navigator.vibrate?.(14);
          } catch {
            // ignore
          }
        }

        if (dragInfoRef.current.isDragActive) {
          moveEvent.preventDefault();
          setDragPos({ x: moveEvent.clientX, y: moveEvent.clientY });

          const currentCards = callbacksRef.current.cards;
          const activeCard =
            currentCards.find((c) => c.id === cardId) || currentCards[index] || null;
          const isOverExternalZone =
            callbacksRef.current.onExternalDragMove?.(
              activeCard,
              moveEvent.clientX,
              moveEvent.clientY
            ) ?? false;

          if (isOverExternalZone) {
            setDragOverIndex(null);
          } else {
            const targetIndex = findClosestIndex(moveEvent.clientX, moveEvent.clientY);
            if (targetIndex !== lastTickIndexRef.current) {
              lastTickIndexRef.current = targetIndex;
              AudioManager.playCardTick();
            }
            setDragOverIndex(targetIndex);
          }
        }
      };

      const handleGlobalPointerUp = (upEvent: PointerEvent) => {
        window.removeEventListener('pointermove', handleGlobalPointerMove);
        window.removeEventListener('pointerup', handleGlobalPointerUp);
        window.removeEventListener('pointercancel', handleGlobalPointerUp);

        if (!dragInfoRef.current) return;

        clearTimeout(dragInfoRef.current.timerId);

        const totalMovement = Math.hypot(upEvent.clientX - startX, upEvent.clientY - startY);
        const wasDragging = dragInfoRef.current.isDragActive;

        if (wasDragging && totalMovement >= 8) {
          justDraggedRef.current = true;
          const currentCards = callbacksRef.current.cards;
          const fromIndex = dragInfoRef.current.startIndex;
          const activeCard =
            currentCards.find((c) => c.id === cardId) || currentCards[fromIndex] || null;

          let handledExternal = false;
          if (activeCard && callbacksRef.current.onExternalDrop) {
            handledExternal = callbacksRef.current.onExternalDrop(
              activeCard,
              upEvent.clientX,
              upEvent.clientY
            );
          }

          if (!handledExternal) {
            const targetIndex = findClosestIndex(upEvent.clientX, upEvent.clientY);
            if (
              targetIndex !== fromIndex &&
              callbacksRef.current.onReorder &&
              fromIndex >= 0 &&
              fromIndex < currentCards.length
            ) {
              const nextCards = [...currentCards];
              const [movedCard] = nextCards.splice(fromIndex, 1);
              if (movedCard) {
                nextCards.splice(targetIndex, 0, movedCard);
                callbacksRef.current.onReorder(nextCards);
                try {
                  navigator.vibrate?.(12);
                } catch {
                  // ignore
                }
              }
            }
            AudioManager.playCardDrop();
          }
        } else if (wasDragging) {
          AudioManager.playCardDrop();
        }

        callbacksRef.current.onDragCancel?.();
        lastTickIndexRef.current = null;
        cleanupListenersRef.current = null;
        dragInfoRef.current = null;
        setIsDragging(false);
        setDraggingIndex(null);
        setDragOverIndex(null);
        setDragPos(null);
      };

      if (cleanupListenersRef.current) {
        cleanupListenersRef.current();
      }
      cleanupListenersRef.current = () => {
        window.removeEventListener('pointermove', handleGlobalPointerMove);
        window.removeEventListener('pointerup', handleGlobalPointerUp);
        window.removeEventListener('pointercancel', handleGlobalPointerUp);
      };

      window.addEventListener('pointermove', handleGlobalPointerMove, { passive: false });
      window.addEventListener('pointerup', handleGlobalPointerUp);
      window.addEventListener('pointercancel', handleGlobalPointerUp);
    },
    [findClosestIndex]
  );

  const handleCardClick = useCallback(
    (cardId: string) => {
      if (justDraggedRef.current) {
        justDraggedRef.current = false;
        return;
      }
      onSelectCard(cardId);
    },
    [onSelectCard]
  );

  const moveCardRelative = useCallback(
    (cardId: string, direction: -1 | 1) => {
      const idx = cards.findIndex((c) => c.id === cardId);
      if (idx === -1) return;
      const targetIdx = idx + direction;
      if (targetIdx < 0 || targetIdx >= cards.length) return;

      const nextCards = [...cards];
      const [movedCard] = nextCards.splice(idx, 1);
      nextCards.splice(targetIdx, 0, movedCard);
      onReorder?.(nextCards);
    },
    [cards, onReorder]
  );

  const draggedCard = draggingIndex !== null && cards[draggingIndex] ? cards[draggingIndex] : null;

  return {
    isDragging,
    draggingIndex,
    dragOverIndex,
    dragPos,
    draggedCard,
    registerCardRef,
    handlePointerDown,
    handleCardClick,
    moveCardRelative,
  };
}
