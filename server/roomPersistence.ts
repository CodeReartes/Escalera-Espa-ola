import fs from 'fs';
import path from 'path';
import type { WebSocket } from 'ws';
import type { Card, RoomReaction, RoundResult, TableCombination } from '../src/types';

export interface RoomPlayer {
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

export interface Room {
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

export const ROOMS_SNAPSHOT_PATH = path.resolve(process.cwd(), '.rooms-cache.json');

export function createRoomStore(roomTtlMs: number) {
  const rooms = new Map<string, Room>();
  let persistTimer: ReturnType<typeof setTimeout> | null = null;

  function persistRoomsNow() {
    try {
      const cutoff = Date.now() - roomTtlMs;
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
      const cutoff = Date.now() - roomTtlMs;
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

  function clearPersistTimer() {
    if (persistTimer) {
      clearTimeout(persistTimer);
      persistTimer = null;
    }
  }

  return {
    rooms,
    persistRoomsNow,
    schedulePersistRooms,
    loadPersistedRooms,
    clearPersistTimer,
  };
}
