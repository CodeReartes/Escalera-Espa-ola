import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import type { Card, RoomReaction, RoundResult, TableCombination } from './src/types';
import { CombinationValidator } from './src/utils/CombinationValidator';
import { getRoundObjective } from './src/config/GameRulesConfig';
import { createRateLimiter, createSocketRateGuard } from './server/rateLimiter';

const MIN_ROOM_PLAYERS = 2;
const MAX_ROOM_PLAYERS = 4;
const ROOM_TTL_MS = 6 * 60 * 60 * 1000;
const TURN_TIME_LIMIT_SECONDS = 60;
const TURN_TIME_LIMIT_MS = TURN_TIME_LIMIT_SECONDS * 1000;
const ROOMS_SNAPSHOT_PATH = path.resolve(process.cwd(), '.rooms-cache.json');

const QUICK_REACTIONS: Record<string, { emoji: string; label: string; imageUrl?: string }> = {
  // 10 stickers gratis incluidos
  mate: { emoji: '🧉', label: '¡Bien ahí!', imageUrl: '/stickers/sticker_mate.webp' },
  fuego: { emoji: '🔥', label: '¡Qué jugada!', imageUrl: '/stickers/sticker_fuego.webp' },
  risa: { emoji: '😂', label: '¡Ja ja!', imageUrl: '/stickers/sticker_risa.webp' },
  uf: { emoji: '😅', label: '¡Uf, qué cerca!', imageUrl: '/stickers/sticker_uf.webp' },
  corona: { emoji: '👑', label: '¡Campeón!', imageUrl: '/stickers/sticker_corona.webp' },
  as_oros: { emoji: '🪙', label: '¡As de Oros!', imageUrl: '/stickers/sticker_as_oros.webp' },
  bravo: { emoji: '👏', label: '¡Bravo!', imageUrl: '/stickers/sticker_bravo.webp' },
  pensando: { emoji: '🤔', label: 'Hmm...', imageUrl: '/stickers/sticker_pensando.webp' },
  suerte: { emoji: '🍀', label: '¡Suerte!', imageUrl: '/stickers/sticker_suerte.webp' },
  choca: { emoji: '🤜', label: '¡Chócala!', imageUrl: '/stickers/sticker_choca.webp' },
  // 21 stickers canjeables en la Tienda
  copa_real: { emoji: '🏆', label: '¡Salud!', imageUrl: '/stickers/sticker_copa_real.webp' },
  termo_mate: { emoji: '🧉', label: '¿Un mate?', imageUrl: '/stickers/sticker_termo_mate.webp' },
  empanada: { emoji: '🥟', label: '¡Qué rico!', imageUrl: '/stickers/sticker_empanada.webp' },
  bombo: { emoji: '🥁', label: '¡Dale ritmo!', imageUrl: '/stickers/sticker_bombo.webp' },
  bandera_sol: { emoji: '🇦🇷', label: '¡Vamos!', imageUrl: '/stickers/sticker_bandera_sol.webp' },
  espada_epica: { emoji: '⚔️', label: '¡Zas!', imageUrl: '/stickers/sticker_espada_epica.webp' },
  basto_poder: { emoji: '🌿', label: '¡Toma!', imageUrl: '/stickers/sticker_basto_poder.webp' },
  sota_guino: { emoji: '😉', label: '¡Ojo!', imageUrl: '/stickers/sticker_sota_guino.webp' },
  reloj_corre: { emoji: '⏰', label: '¡Dale que se va!', imageUrl: '/stickers/sticker_reloj_corre.webp' },
  ojos_abiertos: { emoji: '😱', label: '¡No te creo!', imageUrl: '/stickers/sticker_ojos_abiertos.webp' },
  dormido: { emoji: '😴', label: 'Zzz...', imageUrl: '/stickers/sticker_dormido.webp' },
  aprobado: { emoji: '👍', label: '¡Impecable!', imageUrl: '/stickers/sticker_aprobado.webp' },
  corazon_rojo: { emoji: '❤️', label: '¡Grande!', imageUrl: '/stickers/sticker_corazon_rojo.webp' },
  cohete: { emoji: '🚀', label: '¡A volar!', imageUrl: '/stickers/sticker_cohete.webp' },
  rayo_dorado: { emoji: '⚡', label: '¡Relámpago!', imageUrl: '/stickers/sticker_rayo_dorado.webp' },
  rey_lentes: { emoji: '😎', label: '¡Crack!', imageUrl: '/stickers/sticker_rey_lentes.webp' },
  sol_guino: { emoji: '🌞', label: '¡Buen día!', imageUrl: '/stickers/sticker_sol_guino.webp' },
  llave_oro: { emoji: '🔒', label: '¡Cerré!', imageUrl: '/stickers/sticker_llave_oro.webp' },
  diamante: { emoji: '💎', label: '¡Joya!', imageUrl: '/stickers/sticker_diamante.webp' },
  diablito: { emoji: '😈', label: '¡Pícaro!', imageUrl: '/stickers/sticker_diablito.webp' },
  trofeo_oro: { emoji: '🏅', label: '¡Invencible!', imageUrl: '/stickers/sticker_trofeo_oro.webp' },
  // Reacciones rápidas de texto
  bien: { emoji: '👍', label: '¡Bien!' },
  juguemos: { emoji: '🃏', label: '¡Juguemos!' },
  aplauso: { emoji: '👏', label: '¡Bravo!' },
};

interface RoomPlayer {
  id: string;
  name: string;
  isHost: boolean;
  isReady: boolean;
  score: number;
  cards: Card[];
  hasMelded: boolean;
  ws?: WebSocket;
  lastReactionAt?: number;
}

interface Room {
  code: string;
  status: 'lobby' | 'playing' | 'round_end' | 'game_end';
  hostId: string;
  maxPlayers: 2 | 3 | 4;
  isPublic?: boolean;
  players: RoomPlayer[];
  roundNumber: number;
  currentTurnId: string;
  turnStep: 'draw' | 'action' | 'discard';
  hasDrawnThisTurn: boolean;
  turnDeadline?: number;
  deck: Card[];
  discardPile: Card[];
  tableCombinations: TableCombination[];
  roundScoresHistory: RoundResult[];
  lastAction?: {
    playerId: string;
    type: string;
    description: string;
  };
  lastReaction?: RoomReaction;
  createdAt: number;
  updatedAt: number;
}

const rooms = new Map<string, Room>();
let persistTimer: ReturnType<typeof setTimeout> | null = null;

function persistRoomsNow() {
  try {
    const cutoff = Date.now() - ROOM_TTL_MS;
    const serialized = Array.from(rooms.values())
      .filter((r) => (r.updatedAt || r.createdAt) >= cutoff)
      .map((r) => ({
        ...r,
        players: r.players.map(({ ws: _ws, ...rest }) => rest),
      }));
    const tmpPath = `${ROOMS_SNAPSHOT_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(serialized), 'utf8');
    fs.renameSync(tmpPath, ROOMS_SNAPSHOT_PATH);
  } catch (err) {
    console.warn('Could not persist multiplayer rooms snapshot:', err);
  }
}

function schedulePersistRooms() {
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    persistRoomsNow();
  }, 150);
  persistTimer.unref?.();
}

function loadPersistedRooms() {
  try {
    if (!fs.existsSync(ROOMS_SNAPSHOT_PATH)) return;
    const raw = fs.readFileSync(ROOMS_SNAPSHOT_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return;
    const cutoff = Date.now() - ROOM_TTL_MS;
    let restored = 0;
    for (const item of parsed) {
      if (
        !item ||
        typeof item.code !== 'string' ||
        !Array.isArray(item.players) ||
        item.players.length === 0 ||
        (item.updatedAt || item.createdAt || 0) < cutoff
      ) {
        continue;
      }
      const maxPlayers: 2 | 3 | 4 =
        item.maxPlayers === 3 || item.maxPlayers === 4 ? item.maxPlayers : 2;
      rooms.set(item.code, {
        ...item,
        maxPlayers,
        players: item.players.map((p: RoomPlayer) => ({ ...p, ws: undefined })),
        roundScoresHistory: Array.isArray(item.roundScoresHistory) ? item.roundScoresHistory : [],
        tableCombinations: Array.isArray(item.tableCombinations) ? item.tableCombinations : [],
        discardPile: Array.isArray(item.discardPile) ? item.discardPile : [],
        deck: Array.isArray(item.deck) ? item.deck : [],
        updatedAt: item.updatedAt || item.createdAt || Date.now(),
      });
      restored++;
    }
    if (restored > 0) {
      console.log(`Restored ${restored} persisted multiplayer room(s).`);
    }
  } catch (err) {
    console.warn('Could not load persisted rooms snapshot:', err);
  }
}

loadPersistedRooms();

// Helper to create full 50-card Spanish deck
function createDeck(deckCount = 1): Card[] {
  const suits: ('oros' | 'copas' | 'espadas' | 'bastos')[] = ['oros', 'copas', 'espadas', 'bastos'];
  const deck: Card[] = [];
  for (let d = 0; d < deckCount; d++) {
    const suffix = deckCount > 1 ? `_d${d + 1}` : '';
    for (const suit of suits) {
      for (let v = 1; v <= 12; v++) {
        deck.push({
          id: `${suit}_${v}${suffix}`,
          suit,
          value: v,
          isJoker: false,
        });
      }
    }
    // 2 Comodines per deck
    deck.push({ id: `comodin_1${suffix}`, suit: 'comodin', value: 0, isJoker: true, jokerIndex: 1 });
    deck.push({ id: `comodin_2${suffix}`, suit: 'comodin', value: 0, isJoker: true, jokerIndex: 2 });
  }

  // Fisher-Yates shuffle
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function getCardLabel(card: Card): string {
  if (card.isJoker) return 'Comodín';
  const rank =
    card.value === 1
      ? 'As'
      : card.value === 10
      ? 'Sota'
      : card.value === 11
      ? 'Caballo'
      : card.value === 12
      ? 'Rey'
      : `${card.value}`;
  return `${rank} de ${card.suit}`;
}

function finalizeRound(
  room: Room,
  reason: 'player_out' | 'ai_out' | 'deck_exhausted',
  winnerId?: string
) {
  const objective = getRoundObjective(room.roundNumber);
  const themes: ('amber' | 'cyan' | 'emerald' | 'purple')[] = ['amber', 'cyan', 'emerald', 'purple'];

  const roundPenalties = new Map<string, number>();
  room.players.forEach((p) => {
    const penalty =
      winnerId && p.id === winnerId
        ? 0
        : p.cards.reduce((sum, c) => sum + (c.isJoker ? 20 : c.value), 0);
    roundPenalties.set(p.id, penalty);
    p.score += penalty;
  });

  const hostPlayer = room.players[0];
  const guestPlayer = room.players[1] || room.players[0];
  const winnerPlayer = winnerId ? room.players.find((p) => p.id === winnerId) : undefined;

  const roundResult: RoundResult = {
    roundNumber: room.roundNumber,
    roundCode: objective.code,
    playerCount: Math.min(4, Math.max(2, room.players.length)) as 2 | 3 | 4,
    playerRoundScore: roundPenalties.get(hostPlayer.id) ?? 0,
    aiRoundScore: roundPenalties.get(guestPlayer.id) ?? 0,
    playerTotalScore: hostPlayer.score,
    aiTotalScore: guestPlayer.score,
    playerRemainingCards: [...hostPlayer.cards],
    aiRemainingCards: [...guestPlayer.cards],
    playersDetails: room.players.map((p, idx) => ({
      id: p.id,
      name: p.name,
      avatar: p.isHost ? '👑' : '👤',
      isAI: false,
      roundScore: roundPenalties.get(p.id) ?? 0,
      totalScore: p.score,
      remainingCards: [...p.cards],
      theme: themes[idx % themes.length],
    })),
    reason,
    winnerName: winnerPlayer?.name,
  };

  room.roundScoresHistory.push(roundResult);
  room.status = room.roundNumber >= 9 ? 'game_end' : 'round_end';
}

function generateRoomCode(): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += letters.charAt(Math.floor(Math.random() * letters.length));
  }
  return code;
}

function serializeRoomForPlayer(room: Room, player: RoomPlayer) {
  return {
    code: room.code,
    status: room.status,
    hostId: room.hostId,
    maxPlayers: room.maxPlayers,
    isPublic: Boolean(room.isPublic),
    roundNumber: room.roundNumber,
    currentTurnId: room.currentTurnId,
    turnStep: room.turnStep,
    hasDrawnThisTurn: room.hasDrawnThisTurn,
    turnDeadline: room.status === 'playing' ? room.turnDeadline : undefined,
    turnTimeLimitSeconds: TURN_TIME_LIMIT_SECONDS,
    tableCombinations: room.tableCombinations,
    discardPile: room.discardPile,
    deckCount: room.deck.length,
    lastAction: room.lastAction,
    lastActionDescription: room.lastAction?.description,
    lastReaction: room.lastReaction,
    roundScoresHistory: room.roundScoresHistory,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      isHost: p.isHost,
      isReady: p.isReady,
      score: p.score,
      cardCount: p.cards.length,
      hasMelded: p.hasMelded,
      connected: Boolean(p.ws && p.ws.readyState === WebSocket.OPEN),
    })),
    myHand: player.cards,
  };
}

function broadcastRoomState(room: Room) {
  room.updatedAt = Date.now();
  schedulePersistRooms();
  room.players.forEach((player) => {
    if (player.ws && player.ws.readyState === WebSocket.OPEN) {
      player.ws.send(
        JSON.stringify({
          type: 'ROOM_UPDATE',
          room: serializeRoomForPlayer(room, player),
        })
      );
    }
  });
}

function startRound(room: Room) {
  const deckCount = room.players.length >= 3 ? 2 : 1;
  const fullDeck = createDeck(deckCount);
  room.tableCombinations = [];
  room.hasDrawnThisTurn = false;
  room.turnStep = 'draw';

  // Deal 12 cards to each player
  room.players.forEach((player) => {
    player.cards = fullDeck.splice(0, 12);
    player.hasMelded = false;
  });

  // 1 card to discard pile, remaining to draw pile
  room.discardPile = [fullDeck.pop()!];
  room.deck = fullDeck;
  // Rotate starting player each round
  const starterIdx = (room.roundNumber - 1) % room.players.length;
  room.currentTurnId = room.players[starterIdx].id;
  room.turnDeadline = Date.now() + TURN_TIME_LIMIT_MS;
  room.status = 'playing';
  room.lastAction = {
    playerId: room.currentTurnId,
    type: 'START_ROUND',
    description: `Ronda ${room.roundNumber} (${getRoundObjective(room.roundNumber).code}) iniciada`,
  };
}

function handleRoomTurnTimeout(room: Room) {
  if (room.status !== 'playing') return;
  const activeIdx = room.players.findIndex((p) => p.id === room.currentTurnId);
  if (activeIdx === -1) return;
  const activePlayer = room.players[activeIdx];

  // Auto-draw if absent player hadn't drawn yet
  if (!room.hasDrawnThisTurn) {
    if (room.deck.length === 0) {
      if (room.discardPile.length > 1) {
        const topCard = room.discardPile.pop()!;
        const recycled = [...room.discardPile];
        for (let i = recycled.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [recycled[i], recycled[j]] = [recycled[j], recycled[i]];
        }
        room.deck = recycled;
        room.discardPile = [topCard];
      } else {
        room.turnDeadline = undefined;
        room.lastAction = {
          playerId: activePlayer.id,
          type: 'DECK_EXHAUSTED',
          description: 'Se agotó el mazo',
        };
        finalizeRound(room, 'deck_exhausted');
        broadcastRoomState(room);
        return;
      }
    }
    const drawn = room.deck.pop();
    if (drawn) {
      activePlayer.cards.push(drawn);
      room.hasDrawnThisTurn = true;
    }
  }

  // If player has already melded and is disconnected, let the bot lay off safe matching cards first
  const isDisconnected = !activePlayer.ws || activePlayer.ws.readyState !== WebSocket.OPEN;
  if (isDisconnected && activePlayer.hasMelded && activePlayer.cards.length > 1) {
    const allowDuplicateSuits = room.maxPlayers >= 3;
    for (let i = activePlayer.cards.length - 1; i >= 0 && activePlayer.cards.length > 1; i--) {
      const candidate = activePlayer.cards[i];
      if (candidate.isJoker) continue;
      for (let t = 0; t < room.tableCombinations.length; t++) {
        const meld = room.tableCombinations[t];
        const applied = CombinationValidator.applyCardToCombination(
          meld,
          candidate,
          allowDuplicateSuits
        );
        if (applied) {
          room.tableCombinations[t] = {
            ...meld,
            cards: applied.cards,
            representedValues: applied.representedValues,
          };
          activePlayer.cards.splice(i, 1);
          break;
        }
      }
    }
  }

  // Pick highest non-joker card to discard automatically (fallback index 0)
  if (activePlayer.cards.length === 0) {
    room.turnDeadline = undefined;
    finalizeRound(room, 'player_out', activePlayer.id);
    broadcastRoomState(room);
    return;
  }

  let discardIdx = -1;
  let highestVal = -1;
  activePlayer.cards.forEach((c, idx) => {
    if (!c.isJoker && c.value > highestVal) {
      highestVal = c.value;
      discardIdx = idx;
    }
  });
  if (discardIdx === -1) discardIdx = 0;

  const [discarded] = activePlayer.cards.splice(discardIdx, 1);
  room.discardPile.push(discarded);

  if (activePlayer.cards.length === 0) {
    room.turnDeadline = undefined;
    room.lastAction = {
      playerId: activePlayer.id,
      type: 'CUT_WIN',
      description: `${activePlayer.name} cortó por descarte automático (${getCardLabel(discarded)})`,
    };
    finalizeRound(room, 'player_out', activePlayer.id);
  } else {
    const nextIdx = (activeIdx + 1) % room.players.length;
    const nextPlayer = room.players[nextIdx];
    const nextDisconnected = !nextPlayer.ws || nextPlayer.ws.readyState !== WebSocket.OPEN;
    room.currentTurnId = nextPlayer.id;
    room.hasDrawnThisTurn = false;
    room.turnStep = 'draw';
    room.turnDeadline = Date.now() + (nextDisconnected ? 15_000 : TURN_TIME_LIMIT_MS);
    room.lastAction = {
      playerId: activePlayer.id,
      type: 'AUTO_DISCARD',
      description: isDisconnected
        ? `${activePlayer.name} (bot suplente) · descartó ${getCardLabel(discarded)}`
        : `${activePlayer.name} · descarte automático (${getCardLabel(discarded)})`,
    };
  }
  broadcastRoomState(room);
}

interface ActionResult {
  ok: boolean;
  error?: string;
}

function executeRoomAction(room: Room, playerId: string, msg: any): ActionResult {
  const player = room.players.find((p) => p.id === playerId);
  if (!player) {
    return { ok: false, error: 'Jugador no registrado en esta sala.' };
  }

  switch (msg.type) {
    case 'START_GAME': {
      if (room.hostId !== playerId) {
        return { ok: false, error: 'Solo el anfitrión puede iniciar la partida.' };
      }
      if (room.players.length < 2) {
        return { ok: false, error: 'Esperá a que entre tu rival para empezar.' };
      }
      room.players.forEach((p) => {
        p.score = 0;
        p.hasMelded = false;
        p.cards = [];
      });
      room.roundScoresHistory = [];
      room.roundNumber = 1;
      startRound(room);
      broadcastRoomState(room);
      return { ok: true };
    }

    case 'REMATCH': {
      if (room.hostId !== playerId) {
        return { ok: false, error: 'Solo el anfitrión puede iniciar la revancha.' };
      }
      if (room.players.length < 2) {
        return { ok: false, error: 'Se necesitan 2 jugadores en la sala.' };
      }
      room.players.forEach((p) => {
        p.score = 0;
        p.hasMelded = false;
        p.cards = [];
      });
      room.roundScoresHistory = [];
      room.roundNumber = 1;
      startRound(room);
      broadcastRoomState(room);
      return { ok: true };
    }

    case 'DRAW_CARD': {
      if (room.status !== 'playing') {
        return { ok: false, error: 'La ronda no está activa.' };
      }
      if (room.currentTurnId !== playerId || room.hasDrawnThisTurn) {
        return { ok: false, error: 'No podés robar ahora.' };
      }

      const { source } = msg;
      let drawnCard: Card | undefined;

      if (source === 'deck') {
        if (room.deck.length === 0) {
          room.lastAction = {
            playerId,
            type: 'DECK_EXHAUSTED',
            description: 'Se agotó el mazo',
          };
          finalizeRound(room, 'deck_exhausted');
          broadcastRoomState(room);
          return { ok: true };
        }
        drawnCard = room.deck.pop();
      } else if (source === 'discard') {
        if (room.discardPile.length === 0) {
          return { ok: false, error: 'El pozo está vacío.' };
        }
        drawnCard = room.discardPile.pop();
      } else {
        return { ok: false, error: 'Origen de robo inválido.' };
      }

      if (!drawnCard) {
        return { ok: false, error: 'No se pudo robar carta.' };
      }

      player.cards.push(drawnCard);
      room.hasDrawnThisTurn = true;
      room.turnStep = 'action';
      room.lastAction = {
        playerId,
        type: 'DRAW_CARD',
        description:
          source === 'deck'
            ? `${player.name} robó del mazo`
            : `${player.name} levantó ${getCardLabel(drawnCard)} del pozo`,
      };
      broadcastRoomState(room);
      return { ok: true };
    }

    case 'PLAY_MELD': {
      if (room.status !== 'playing') {
        return { ok: false, error: 'La ronda no está activa.' };
      }
      if (room.currentTurnId !== playerId || !room.hasDrawnThisTurn || player.hasMelded) {
        return { ok: false, error: 'No podés bajar objetivo en este momento.' };
      }

      const { combinations } = msg;
      if (!Array.isArray(combinations) || combinations.length === 0) {
        return { ok: false, error: 'Seleccioná las cartas para bajar.' };
      }

      const handById = new Map(player.cards.map((c) => [c.id, c]));
      const claimedIds = new Set<string>();
      const proposedCombos: { type: 'game' | 'sequence'; cards: Card[] }[] = [];

      for (const combo of combinations) {
        if (!combo || (combo.type !== 'game' && combo.type !== 'sequence') || !Array.isArray(combo.cards)) {
          return { ok: false, error: 'Formato de combinación inválido.' };
        }
        const realCards: Card[] = [];
        for (const c of combo.cards) {
          if (!c || typeof c.id !== 'string' || claimedIds.has(c.id)) {
            return { ok: false, error: 'Cartas inválidas o duplicadas en la bajada.' };
          }
          const owned = handById.get(c.id);
          if (!owned) {
            return { ok: false, error: 'Solo podés bajar cartas de tu mano.' };
          }
          claimedIds.add(c.id);
          realCards.push(owned);
        }
        proposedCombos.push({ type: combo.type, cards: realCards });
      }

      const allowDuplicates = (room.maxPlayers || 2) > 2;
      const objCheck = CombinationValidator.isValidRoundObjective(
        proposedCombos,
        room.roundNumber,
        allowDuplicates
      );
      if (!objCheck.isValid) {
        return { ok: false, error: objCheck.reason || 'La jugada no cumple el objetivo de la ronda.' };
      }

      const baseTimestamp = Date.now();
      proposedCombos.forEach((combo, idx) => {
        const sortedCards = CombinationValidator.sortCardsForDisplay(combo.cards, combo.type);
        const representedValues = CombinationValidator.buildRepresentedValues(sortedCards, combo.type);
        room.tableCombinations.push({
          id: `meld_${baseTimestamp}_${idx}`,
          type: combo.type,
          cards: sortedCards,
          owner: player.id,
          roundCreated: room.roundNumber,
          representedValues,
        });
      });

      player.cards = player.cards.filter((c) => !claimedIds.has(c.id));
      player.hasMelded = true;

      const obj = getRoundObjective(room.roundNumber);
      room.lastAction = {
        playerId,
        type: 'PLAY_MELD',
        description: `${player.name} bajó ${obj.code} (${obj.title})`,
      };

      if (player.cards.length === 0) {
        room.lastAction = {
          playerId,
          type: 'CUT_WIN',
          description: `${player.name} cortó al bajar`,
        };
        finalizeRound(room, 'player_out', player.id);
      }

      broadcastRoomState(room);
      return { ok: true };
    }

    case 'ADD_TO_MELD': {
      if (room.status !== 'playing') {
        return { ok: false, error: 'La ronda no está activa.' };
      }
      if (room.currentTurnId !== playerId || !room.hasDrawnThisTurn || !player.hasMelded) {
        return { ok: false, error: 'Tenés que haber bajado tu objetivo para pegar cartas.' };
      }

      const { combinationId, card } = msg;
      const preferredPosition: 'start' | 'end' | undefined =
        msg.position === 'start' || msg.position === 'end' ? msg.position : undefined;
      if (!card || typeof card.id !== 'string' || typeof combinationId !== 'string') {
        return { ok: false, error: 'Datos inválidos para pegar carta.' };
      }
      const ownedCard = player.cards.find((c) => c.id === card.id);
      if (!ownedCard) {
        return { ok: false, error: 'Esa carta no está en tu mano.' };
      }

      const targetIndex = room.tableCombinations.findIndex((c) => c.id === combinationId);
      if (targetIndex === -1) {
        return { ok: false, error: 'Juego de mesa no encontrado.' };
      }

      const allowDuplicates = room.players.length >= 3;
      const targetMeld = room.tableCombinations[targetIndex];
      const check =
        targetMeld.type === 'game'
          ? CombinationValidator.canAddToGame(targetMeld, ownedCard, allowDuplicates)
          : CombinationValidator.canAddToSequence(targetMeld, ownedCard, preferredPosition);

      if (!check.canAdd) {
        return { ok: false, error: check.reason || 'Esa carta no encaja en este juego.' };
      }

      const applied = CombinationValidator.applyCardToCombination(
        targetMeld,
        ownedCard,
        allowDuplicates,
        preferredPosition
      );
      if (!applied) {
        return { ok: false, error: 'No se pudo colocar la carta en la mesa.' };
      }

      room.tableCombinations[targetIndex] = {
        ...targetMeld,
        cards: applied.cards,
        representedValues: applied.representedValues,
      };
      player.cards = player.cards.filter((c) => c.id !== ownedCard.id);
      room.lastAction = {
        playerId,
        type: 'ADD_TO_MELD',
        description: `${player.name} sumó ${getCardLabel(ownedCard)}`,
      };

      if (player.cards.length === 0) {
        room.lastAction = {
          playerId,
          type: 'CUT_WIN',
          description: `${player.name} cortó pegando ${getCardLabel(ownedCard)}`,
        };
        finalizeRound(room, 'player_out', player.id);
      }

      broadcastRoomState(room);
      return { ok: true };
    }

    case 'DISCARD_CARD': {
      if (room.status !== 'playing') {
        return { ok: false, error: 'La ronda no está activa.' };
      }
      if (room.currentTurnId !== playerId || !room.hasDrawnThisTurn) {
        return { ok: false, error: 'Robá una carta antes de descartar.' };
      }

      const { cardId } = msg;
      const cardIdx = player.cards.findIndex((c) => c.id === cardId);
      if (cardIdx === -1) {
        return { ok: false, error: 'Carta no encontrada en tu mano.' };
      }

      const [discarded] = player.cards.splice(cardIdx, 1);
      room.discardPile.push(discarded);

      if (player.cards.length === 0) {
        room.turnDeadline = undefined;
        room.lastAction = {
          playerId,
          type: 'CUT_WIN',
          description: `${player.name} cortó descartando ${getCardLabel(discarded)}`,
        };
        finalizeRound(room, 'player_out', player.id);
      } else {
        const currentIdx = room.players.findIndex((p) => p.id === playerId);
        const nextIdx = (currentIdx + 1) % room.players.length;
        room.currentTurnId = room.players[nextIdx].id;
        room.hasDrawnThisTurn = false;
        room.turnStep = 'draw';
        room.turnDeadline = Date.now() + TURN_TIME_LIMIT_MS;
        room.lastAction = {
          playerId,
          type: 'DISCARD_CARD',
          description: `${player.name} tiró ${getCardLabel(discarded)}`,
        };
      }

      broadcastRoomState(room);
      return { ok: true };
    }

    case 'NEXT_ROUND': {
      if (room.hostId !== playerId) {
        return { ok: false, error: 'Solo el anfitrión puede avanzar a la siguiente ronda.' };
      }
      if (room.status !== 'round_end') {
        return { ok: false, error: 'La ronda actual todavía no terminó.' };
      }
      if (room.roundNumber < 9) {
        room.roundNumber += 1;
        startRound(room);
        broadcastRoomState(room);
      }
      return { ok: true };
    }

    case 'SEND_REACTION': {
      const code = typeof msg.code === 'string' ? msg.code.trim() : '';
      const def = QUICK_REACTIONS[code];
      if (!def) {
        return { ok: false, error: 'Reacción no válida.' };
      }
      const now = Date.now();
      if (player.lastReactionAt && now - player.lastReactionAt < 1200) {
        return { ok: false, error: 'Esperá un segundo antes de enviar otra reacción.' };
      }
      player.lastReactionAt = now;
      room.lastReaction = {
        id: `rx_${now}_${Math.random().toString(36).slice(2, 6)}`,
        playerId: player.id,
        playerName: player.name,
        code,
        emoji: def.emoji,
        label: def.label,
        ...(def.imageUrl ? { imageUrl: def.imageUrl } : {}),
        createdAt: now,
      };
      broadcastRoomState(room);
      return { ok: true };
    }

    default:
      return { ok: false, error: 'Acción desconocida.' };
  }
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  const server = http.createServer(app);

  // Server-authoritative turn timer: auto-draw & auto-discard if a player is absent/times out
  const turnTimerInterval = setInterval(() => {
    const now = Date.now();
    for (const room of rooms.values()) {
      if (room.status !== 'playing') continue;
      if (!room.turnDeadline) {
        room.turnDeadline = now + TURN_TIME_LIMIT_MS;
        continue;
      }
      if (now >= room.turnDeadline) {
        handleRoomTurnTimeout(room);
      }
    }
  }, 1000);
  turnTimerInterval.unref?.();

  // Periodically prune stale rooms with no connected sockets (older than TTL)
  const roomPruneInterval = setInterval(() => {
    const cutoff = Date.now() - ROOM_TTL_MS;
    let changed = false;
    for (const [code, room] of rooms.entries()) {
      const anyConnected = room.players.some((p) => p.ws && p.ws.readyState === WebSocket.OPEN);
      if (!anyConnected && (room.updatedAt || room.createdAt) < cutoff) {
        rooms.delete(code);
        changed = true;
      }
    }
    if (changed) schedulePersistRooms();
  }, 15 * 60 * 1000);
  roomPruneInterval.unref?.();

  app.use(express.json({ limit: '64kb' }));

  // CORS headers for Android APK (Capacitor/WebView) and configured web origins
  const allowedOrigins = new Set<string>([
    'https://localhost',
    'http://localhost',
    'capacitor://localhost',
    ...(process.env.APP_URL ? [process.env.APP_URL.replace(/\/+$/, '')] : []),
    ...(process.env.ALLOWED_ORIGINS
      ? process.env.ALLOWED_ORIGINS.split(',').map((o) => o.trim().replace(/\/+$/, '')).filter(Boolean)
      : []),
  ]);

  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    if (origin && (allowedOrigins.has(origin) || origin.startsWith('http://localhost:') || origin.startsWith('https://'))) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    }
    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }
    next();
  });

  const apiLimiter = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 120,
    message: 'Demasiadas solicitudes. Esperá unos segundos antes de reintentar.',
  });
  const roomCreateLimiter = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 20,
    message: 'Creaste demasiadas salas seguidas. Esperá un momento.',
  });

  app.use('/api', apiLimiter);
  app.use('/api/rooms/create', roomCreateLimiter);
  app.use('/api/rooms/quick-match', roomCreateLimiter);

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      activeRooms: rooms.size,
      minPlayersPerRoom: MIN_ROOM_PLAYERS,
      maxPlayersPerRoom: MAX_ROOM_PLAYERS,
      uptimeSec: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  // Create 2–4 player online room
  app.post('/api/rooms/create', (req, res) => {
    const { playerName, maxPlayers: requestedMax, isPublic: requestedPublic } = req.body || {};
    let code = generateRoomCode();
    while (rooms.has(code)) {
      code = generateRoomCode();
    }

    const parsedMax = Number(requestedMax);
    const maxPlayers: 2 | 3 | 4 =
      parsedMax === 3 || parsedMax === 4 ? parsedMax : 2;
    const isPublic = Boolean(requestedPublic);

    const cleanName =
      typeof playerName === 'string' && playerName.trim()
        ? playerName.trim().slice(0, 18)
        : 'Anfitrión';

    const now = Date.now();
    const hostId = `player_${now}_${Math.random().toString(36).substring(2, 6)}`;
    const newRoom: Room = {
      code,
      status: 'lobby',
      hostId,
      maxPlayers,
      isPublic,
      players: [
        {
          id: hostId,
          name: cleanName,
          isHost: true,
          isReady: true,
          score: 0,
          cards: [],
          hasMelded: false,
        },
      ],
      roundNumber: 1,
      currentTurnId: hostId,
      turnStep: 'draw',
      hasDrawnThisTurn: false,
      deck: [],
      discardPile: [],
      tableCombinations: [],
      roundScoresHistory: [],
      createdAt: now,
      updatedAt: now,
    };

    rooms.set(code, newRoom);
    schedulePersistRooms();
    res.json({
      success: true,
      roomCode: code,
      playerId: hostId,
      room: serializeRoomForPlayer(newRoom, newRoom.players[0]),
    });
  });

  // List open public rooms (never exposes private rooms)
  app.get('/api/rooms/public', (_req, res) => {
    const openRooms = Array.from(rooms.values())
      .filter(
        (r) =>
          r.isPublic === true &&
          r.status === 'lobby' &&
          r.players.length > 0 &&
          r.players.length < r.maxPlayers
      )
      .sort((a, b) => {
        const aFill = a.players.length / a.maxPlayers;
        const bFill = b.players.length / b.maxPlayers;
        if (bFill !== aFill) return bFill - aFill;
        return b.updatedAt - a.updatedAt;
      })
      .slice(0, 20)
      .map((r) => ({
        code: r.code,
        hostName: r.players.find((p) => p.isHost)?.name || r.players[0]?.name || 'Jugador',
        playerCount: r.players.length,
        maxPlayers: r.maxPlayers,
        createdAt: r.createdAt,
      }));

    res.json({ success: true, rooms: openRooms });
  });

  // Quick match: join an open public room or create a new public room
  app.post('/api/rooms/quick-match', (req, res) => {
    const { playerName, maxPlayers: requestedMax } = req.body || {};
    const parsedMax = Number(requestedMax);
    const maxPlayers: 2 | 3 | 4 =
      parsedMax === 3 || parsedMax === 4 ? parsedMax : 2;

    const cleanName =
      typeof playerName === 'string' && playerName.trim()
        ? playerName.trim().slice(0, 18)
        : 'Jugador';

    const candidates = Array.from(rooms.values())
      .filter(
        (r) =>
          r.isPublic === true &&
          r.status === 'lobby' &&
          r.players.length > 0 &&
          r.players.length < r.maxPlayers
      )
      .sort((a, b) => {
        const aExact = a.maxPlayers === maxPlayers ? 1 : 0;
        const bExact = b.maxPlayers === maxPlayers ? 1 : 0;
        if (bExact !== aExact) return bExact - aExact;
        return b.updatedAt - a.updatedAt;
      });

    if (candidates.length > 0) {
      const target = candidates[0];
      const playerId = `player_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      const guest: RoomPlayer = {
        id: playerId,
        name: cleanName,
        isHost: false,
        isReady: true,
        score: 0,
        cards: [],
        hasMelded: false,
      };
      target.players.push(guest);
      target.lastAction = {
        playerId,
        type: 'PLAYER_JOINED',
        description: `${cleanName} entró por búsqueda rápida`,
      };
      broadcastRoomState(target);
      return res.json({
        success: true,
        matched: true,
        roomCode: target.code,
        playerId,
        room: serializeRoomForPlayer(target, guest),
      });
    }

    let code = generateRoomCode();
    while (rooms.has(code)) {
      code = generateRoomCode();
    }
    const now = Date.now();
    const hostId = `player_${now}_${Math.random().toString(36).substring(2, 6)}`;
    const newRoom: Room = {
      code,
      status: 'lobby',
      hostId,
      maxPlayers,
      isPublic: true,
      players: [
        {
          id: hostId,
          name: cleanName,
          isHost: true,
          isReady: true,
          score: 0,
          cards: [],
          hasMelded: false,
        },
      ],
      roundNumber: 1,
      currentTurnId: hostId,
      turnStep: 'draw',
      hasDrawnThisTurn: false,
      deck: [],
      discardPile: [],
      tableCombinations: [],
      roundScoresHistory: [],
      createdAt: now,
      updatedAt: now,
    };
    rooms.set(code, newRoom);
    schedulePersistRooms();
    return res.json({
      success: true,
      matched: false,
      roomCode: code,
      playerId: hostId,
      room: serializeRoomForPlayer(newRoom, newRoom.players[0]),
    });
  });

  // Join 2–4 player online room (supports returning player reconnection via playerId)
  app.post('/api/rooms/join', (req, res) => {
    const { roomCode, playerName, playerId: returningPlayerId } = req.body || {};
    const cleanCode = (roomCode || '').toUpperCase().trim();
    const room = rooms.get(cleanCode);

    if (!room) {
      return res.status(404).json({ success: false, error: 'Código de sala no encontrado.' });
    }

    if (typeof returningPlayerId === 'string' && returningPlayerId.trim()) {
      const existing = room.players.find((p) => p.id === returningPlayerId.trim());
      if (existing) {
        room.lastAction = {
          playerId: existing.id,
          type: 'PLAYER_RECONNECTED',
          description: `${existing.name} volvió a la mesa`,
        };
        broadcastRoomState(room);
        return res.json({
          success: true,
          roomCode: cleanCode,
          playerId: existing.id,
          reconnected: true,
          room: serializeRoomForPlayer(room, existing),
        });
      }
    }

    if (room.status !== 'lobby') {
      const normalizedTarget =
        typeof playerName === 'string' ? playerName.trim().toLowerCase() : '';
      if (normalizedTarget) {
        const disconnectedSeat = room.players.find(
          (p) =>
            (!p.ws || p.ws.readyState !== WebSocket.OPEN) &&
            p.name.trim().toLowerCase() === normalizedTarget
        );
        if (disconnectedSeat) {
          room.lastAction = {
            playerId: disconnectedSeat.id,
            type: 'PLAYER_RECONNECTED',
            description: `${disconnectedSeat.name} volvió a la mesa`,
          };
          broadcastRoomState(room);
          return res.json({
            success: true,
            roomCode: cleanCode,
            playerId: disconnectedSeat.id,
            reconnected: true,
            room: serializeRoomForPlayer(room, disconnectedSeat),
          });
        }
      }
      return res
        .status(400)
        .json({ success: false, error: 'La partida en esa sala ya comenzó.' });
    }

    if (room.players.length >= room.maxPlayers) {
      return res.status(400).json({
        success: false,
        error: `La sala ya está completa (${room.maxPlayers} jugadores máximo).`,
      });
    }

    const cleanName =
      typeof playerName === 'string' && playerName.trim()
        ? playerName.trim().slice(0, 18)
        : 'Rival';

    const playerId = `player_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const guest: RoomPlayer = {
      id: playerId,
      name: cleanName,
      isHost: false,
      isReady: true,
      score: 0,
      cards: [],
      hasMelded: false,
    };
    room.players.push(guest);
    room.lastAction = {
      playerId,
      type: 'PLAYER_JOINED',
      description: `${cleanName} se unió a la mesa`,
    };
    broadcastRoomState(room);

    res.json({
      success: true,
      roomCode: cleanCode,
      playerId,
      room: serializeRoomForPlayer(room, guest),
    });
  });

  // REST polling fallback (for mobile networks/proxies where WS drops or delays)
  app.get('/api/rooms/:code/state', (req, res) => {
    const cleanCode = (req.params.code || '').toUpperCase().trim();
    const playerId = String(req.query.playerId || '');
    const room = rooms.get(cleanCode);
    if (!room) {
      return res.status(404).json({ success: false, error: 'La sala ya no existe.' });
    }
    const player = room.players.find((p) => p.id === playerId);
    if (!player) {
      return res.status(403).json({ success: false, error: 'Jugador no autorizado en esta sala.' });
    }
    res.json({ success: true, room: serializeRoomForPlayer(room, player) });
  });

  // REST action fallback
  app.post('/api/rooms/:code/action', (req, res) => {
    const cleanCode = (req.params.code || '').toUpperCase().trim();
    const { playerId, action } = req.body || {};
    const room = rooms.get(cleanCode);
    if (!room) {
      return res.status(404).json({ success: false, error: 'Sala no encontrada.' });
    }
    const player = room.players.find((p) => p.id === playerId);
    if (!player) {
      return res.status(403).json({ success: false, error: 'Jugador no autorizado.' });
    }
    const result = executeRoomAction(room, playerId, action || {});
    if (!result.ok) {
      return res.status(400).json({ success: false, error: result.error });
    }
    res.json({ success: true, room: serializeRoomForPlayer(room, player) });
  });

  // REST leave room
  app.post('/api/rooms/:code/leave', (req, res) => {
    const cleanCode = (req.params.code || '').toUpperCase().trim();
    const { playerId } = req.body || {};
    const room = rooms.get(cleanCode);
    if (room && typeof playerId === 'string') {
      const leaving = room.players.find((p) => p.id === playerId);
      if (leaving) {
        if (leaving.ws && leaving.ws.readyState === WebSocket.OPEN) {
          leaving.ws.close();
        }
        if (room.status === 'lobby') {
          room.players = room.players.filter((p) => p.id !== playerId);
          if (room.players.length === 0) {
            rooms.delete(cleanCode);
          } else {
            if (room.hostId === playerId) {
              room.hostId = room.players[0].id;
              room.players[0].isHost = true;
            }
            room.lastAction = {
              playerId,
              type: 'PLAYER_LEFT',
              description: `${leaving.name} salió de la sala`,
            };
            broadcastRoomState(room);
          }
        } else {
          leaving.ws = undefined;
          room.lastAction = {
            playerId,
            type: 'PLAYER_DISCONNECTED',
            description: `${leaving.name} abandonó la mesa`,
          };
          broadcastRoomState(room);
        }
      }
    }
    res.json({ success: true });
  });

  // WebSocket Server for Real-Time 2-Player Multiplayer synchronization
  const wss = new WebSocketServer({ server, path: '/ws/multiplayer' });

  wss.on('error', (err) => {
    console.error('Multiplayer WebSocketServer error:', err);
  });

  wss.on('connection', (ws: WebSocket) => {
    let currentRoomCode: string | null = null;
    let currentPlayerId: string | null = null;
    const allowMessage = createSocketRateGuard(30, 5000);

    ws.on('message', (raw) => {
      try {
        const rawText = raw.toString();
        if (rawText.length > 16_384 || !allowMessage()) {
          ws.send(JSON.stringify({ type: 'ERROR', message: 'Demasiados mensajes seguidos.' }));
          return;
        }
        const msg = JSON.parse(rawText);

        if (msg.type === 'JOIN_ROOM') {
          const { roomCode, playerId } = msg;
          const cleanCode = (roomCode || '').toUpperCase().trim();
          const room = rooms.get(cleanCode);

          if (!room) {
            ws.send(JSON.stringify({ type: 'ERROR', message: 'Sala no encontrada' }));
            return;
          }

          const player = room.players.find((p) => p.id === playerId);
          if (!player) {
            ws.send(JSON.stringify({ type: 'ERROR', message: 'Jugador no registrado en esta sala' }));
            return;
          }

          currentRoomCode = cleanCode;
          currentPlayerId = playerId;
          player.ws = ws;
          broadcastRoomState(room);
          return;
        }

        if (!currentRoomCode || !currentPlayerId) return;
        const room = rooms.get(currentRoomCode);
        if (!room) {
          ws.send(JSON.stringify({ type: 'ERROR', message: 'La sala expiró.' }));
          return;
        }

        const result = executeRoomAction(room, currentPlayerId, msg);
        if (!result.ok && result.error) {
          ws.send(JSON.stringify({ type: 'ERROR', message: result.error }));
        }
      } catch (err) {
        console.error('Error handling WS message:', err);
      }
    });

    ws.on('close', () => {
      if (currentRoomCode && currentPlayerId) {
        const room = rooms.get(currentRoomCode);
        if (room) {
          const player = room.players.find((p) => p.id === currentPlayerId);
          if (player && player.ws === ws) {
            player.ws = undefined;
            broadcastRoomState(room);
          }
        }
      }
    });
  });

  // Vite integration (dev only; bundled dist/server.cjs always serves dist/)
  const isRunningBuiltServer = path.basename(process.argv[1] || '').endsWith('.cjs');
  if (process.env.NODE_ENV !== 'production' && !isRunningBuiltServer) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) return next();
        const patched = result.code
          .replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR WebSocket disabled in middleware mode */'
          )
          .replace('throw new Error("send was called before connect");', 'return;')
          .replace('throw new Error("invoke was called before connect");', 'return;');
        res.setHeader('Content-Type', 'application/javascript');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(patched);
      } catch {
        next();
      }
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(
      express.static(distPath, {
        maxAge: '1y',
        immutable: true,
        setHeaders: (res, filePath) => {
          if (
            filePath.endsWith('index.html') ||
            filePath.endsWith('sw.js') ||
            filePath.endsWith('manifest.webmanifest') ||
            filePath.endsWith('registerSW.js') ||
            filePath.endsWith('qr-escalera-real.png')
          ) {
            res.setHeader('Cache-Control', 'no-cache, max-age=0, must-revalidate');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache, max-age=0, must-revalidate');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use.`);
      process.exit(1);
    } else {
      console.error('Server error:', err);
    }
  });

  const cleanup = () => {
    try {
      clearInterval(roomPruneInterval);
      if (persistTimer) {
        clearTimeout(persistTimer);
        persistTimer = null;
      }
      persistRoomsNow();
      wss.close();
      server.closeAllConnections?.();
      server.close(() => process.exit(0));
      setTimeout(() => process.exit(0), 2000).unref?.();
    } catch {
      process.exit(0);
    }
  };

  process.on('SIGTERM', cleanup);
  process.on('SIGINT', cleanup);

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server & WebSockets running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
