import React, { useState, useEffect, useCallback, useRef, lazy, Suspense } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import {
  ActiveGameState,
  Card,
  CombinationType,
  GameMode,
  GameSettings,
  GameStats,
  RoundResult,
  PlayerRoundDetail,
  TableCombination,
  TurnPlayer,
  TurnStep,
  MultiplayerRoomState,
  PlayerCount,
  OpponentPlayer,
  AIDifficulty,
} from './types';
import { GameRulesConfig, getRoundObjective } from './config/GameRulesConfig';
import { DeckManager } from './utils/DeckManager';
import { CombinationValidator } from './utils/CombinationValidator';
import { AIPlayer } from './utils/AIPlayer';
import { AudioManager } from './utils/AudioManager';
import { SaveManager, SavedRoomSession } from './utils/SaveManager';
import type { SavedRoomBannerInfo } from './components/MultiplayerModal';

import { MainMenu } from './components/MainMenu';
import { GameBoard } from './components/GameBoard';
import { SparkleCelebration, triggerSparkles } from './components/SparkleCelebration';
import { preloadAllCardImages, preloadPriorityCards } from './assets/cardAssets';
import { AchievementManager } from './utils/AchievementManager';
import { AchievementNotification } from './components/AchievementNotification';
import { Achievement } from './config/AchievementsConfig';
import { getApiUrl, getMultiplayerWsUrl, getMultiplayerConnectErrorMessage } from './utils/apiConfig';
import { extractRoomCodeFromUrl } from './utils/roomShare';
import { formatCardName, mergeOrderedHand } from './utils/gameHelpers';
import { incrementDailyMetric } from './config/DailyMissionsConfig';
import { OfflineIndicator } from './components/OfflineIndicator';
import { auth, publishTournamentScore, saveStatsToCloud } from './lib/firebase';
import { calculateMatchReward } from './config/ShopConfig';

const RulesModal = lazy(() =>
  import('./components/RulesModal').then((m) => ({ default: m.RulesModal }))
);
const TutorialModal = lazy(() =>
  import('./components/TutorialModal').then((m) => ({ default: m.TutorialModal }))
);
const StatsModal = lazy(() =>
  import('./components/StatsModal').then((m) => ({ default: m.StatsModal }))
);
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal }))
);
const RoundEndModal = lazy(() =>
  import('./components/RoundEndModal').then((m) => ({ default: m.RoundEndModal }))
);
const GameEndModal = lazy(() =>
  import('./components/GameEndModal').then((m) => ({ default: m.GameEndModal }))
);
const DeckPosterModal = lazy(() =>
  import('./components/DeckPosterModal').then((m) => ({ default: m.DeckPosterModal }))
);
const MultiplayerModal = lazy(() =>
  import('./components/MultiplayerModal').then((m) => ({ default: m.MultiplayerModal }))
);
const MultiplayerLobby = lazy(() =>
  import('./components/MultiplayerLobby').then((m) => ({ default: m.MultiplayerLobby }))
);
const MultiplayerGameBoard = lazy(() =>
  import('./components/MultiplayerGameBoard').then((m) => ({ default: m.MultiplayerGameBoard }))
);
const NewGameModeModal = lazy(() =>
  import('./components/NewGameModeModal').then((m) => ({ default: m.NewGameModeModal }))
);
const Table34PlayersModal = lazy(() =>
  import('./components/Table34PlayersModal').then((m) => ({ default: m.Table34PlayersModal }))
);
const CloudSyncModal = lazy(() =>
  import('./components/CloudSyncModal').then((m) => ({ default: m.CloudSyncModal }))
);
const TournamentModal = lazy(() =>
  import('./components/TournamentModal').then((m) => ({ default: m.TournamentModal }))
);
const ShopModal = lazy(() =>
  import('./components/ShopModal').then((m) => ({ default: m.ShopModal }))
);

export default function App() {
  // App navigation state: 'menu' | 'game' | 'multiplayer_lobby' | 'multiplayer_game'
  const [view, setView] = useState<'menu' | 'game' | 'multiplayer_lobby' | 'multiplayer_game'>('menu');

  // Modals state
  const [showRules, setShowRules] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showRoundEnd, setShowRoundEnd] = useState(false);
  const [showGameEnd, setShowGameEnd] = useState(false);
  const [showDeckPoster, setShowDeckPoster] = useState(false);
  const [showMultiplayerModal, setShowMultiplayerModal] = useState(false);
  const [showNewGameModeModal, setShowNewGameModeModal] = useState(false);
  const [showTable34PlayersModal, setShowTable34PlayersModal] = useState(false);
  const [showCloudSyncModal, setShowCloudSyncModal] = useState(false);
  const [showTournamentModal, setShowTournamentModal] = useState(false);
  const [showShopModal, setShowShopModal] = useState(false);
  const [deepLinkRoomCode, setDeepLinkRoomCode] = useState<string | null>(null);
  const [lastMatchCoinsEarned, setLastMatchCoinsEarned] = useState(0);
  const [dealAnimKey, setDealAnimKey] = useState(0);
  const [savedRoomSession, setSavedRoomSession] = useState<SavedRoomSession | null>(() =>
    SaveManager.loadActiveRoomSession()
  );
  const [savedRoomBanner, setSavedRoomBanner] = useState<SavedRoomBannerInfo | null>(null);

  // Settings & Persistent Stats
  const [settings, setSettings] = useState<GameSettings>(() => SaveManager.loadSettings());
  const [stats, setStats] = useState<GameStats>(() => SaveManager.loadStats());
  const [activeAchievement, setActiveAchievement] = useState<Achievement | null>(null);

  // Active Game State
  const [activeGame, setActiveGame] = useState<ActiveGameState | null>(() =>
    SaveManager.loadActiveGame()
  );
  const [gameMode, setGameMode] = useState<GameMode>(() => activeGame?.gameMode || 'clasico');
  const [playerCount, setPlayerCount] = useState<PlayerCount>(() => activeGame?.playerCount || 2);
  const [opponents, setOpponents] = useState<OpponentPlayer[]>(() => activeGame?.opponents || []);

  // Core In-Game State (vs AI)
  const [roundNumber, setRoundNumber] = useState<number>(1);
  const [playerHand, setPlayerHand] = useState<Card[]>([]);
  const [aiHand, setAiHand] = useState<Card[]>([]);
  const [deck, setDeck] = useState<Card[]>([]);
  const [discardPile, setDiscardPile] = useState<Card[]>([]);
  const [tableCombinations, setTableCombinations] = useState<TableCombination[]>([]);
  const [playerScore, setPlayerScore] = useState<number>(0);
  const [aiScore, setAiScore] = useState<number>(0);
  const [roundScoresHistory, setRoundScoresHistory] = useState<RoundResult[]>([]);
  const [playerHasMelded, setPlayerHasMelded] = useState<boolean>(false);
  const [aiHasMelded, setAiHasMelded] = useState<boolean>(false);
  const [currentTurn, setCurrentTurn] = useState<TurnPlayer>('player');
  const [turnStep, setTurnStep] = useState<TurnStep>('draw');
  const [hasDrawnThisTurn, setHasDrawnThisTurn] = useState<boolean>(false);

  // User UI selection state
  const [selectedCardIds, setSelectedCardIds] = useState<string[]>([]);
  const [isAIThinking, setIsAIThinking] = useState<boolean>(false);
  const [latestRoundResult, setLatestRoundResult] = useState<RoundResult | null>(null);
  const roundEndedRef = useRef<boolean>(false);

  // Multiplayer online state
  const [multiplayerRoom, setMultiplayerRoom] = useState<MultiplayerRoomState | null>(null);
  const [myPlayerId, setMyPlayerId] = useState<string>('');
  const [myMultiplayerHand, setMyMultiplayerHand] = useState<Card[]>([]);
  const [multiplayerLoading, setMultiplayerLoading] = useState(false);
  const [multiplayerError, setMultiplayerError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const wsReconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const manualLeaveRef = useRef<boolean>(false);
  const countedOnlineEndRef = useRef<string | null>(null);

  const activeGameCreatedAtRef = useRef<number>(activeGame?.createdAt || Date.now());
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestGameStateRef = useRef<ActiveGameState | null>(null);

  // Gently preload card assets after the home screen has painted
  useEffect(() => {
    const startPreload = () => {
      void preloadAllCardImages();
    };
    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      const id = (window as any).requestIdleCallback(startPreload, { timeout: 1200 });
      return () => (window as any).cancelIdleCallback?.(id);
    }
    const timer = setTimeout(startPreload, 600);
    return () => clearTimeout(timer);
  }, []);

  // Prioritize visible cards as soon as a game is active
  useEffect(() => {
    if (view === 'game') {
      preloadPriorityCards([...playerHand, ...discardPile.slice(-2)]);
    }
  }, [view, playerHand, discardPile]);

  // Sync settings with audio manager
  useEffect(() => {
    AudioManager.setSoundEnabled(settings.soundEnabled);
    AudioManager.syncAmbientSettings(
      settings.musicEnabled,
      settings.ambientSoundType,
      settings.ambientVolume
    );
  }, [settings]);

  // Apply preferred screen orientation when supported (installed PWA / Android WebView)
  useEffect(() => {
    const orient = settings.screenOrientation || 'auto';
    if (typeof window === 'undefined' || !window.screen?.orientation) return;
    const api = window.screen.orientation as ScreenOrientation & {
      lock?: (mode: string) => Promise<void>;
      unlock?: () => void;
    };
    try {
      if (orient === 'auto') {
        api.unlock?.();
      } else {
        api.lock?.(orient)?.catch(() => {});
      }
    } catch {
      // Orientation lock requires fullscreen/native WebView
    }
  }, [settings.screenOrientation]);

  // Debounce localStorage persistence without triggering redundant setActiveGame re-renders during play
  useEffect(() => {
    if (view !== 'game') return;
    const state: ActiveGameState = {
      roundNumber,
      playerHand,
      aiHand,
      deck,
      discardPile,
      tableCombinations,
      playerScore,
      aiScore,
      roundScoresHistory,
      playerHasMeldedThisRound: playerHasMelded,
      aiHasMeldedThisRound: aiHasMelded,
      currentTurn,
      turnStep,
      hasDrawnThisTurn,
      aiDifficulty: settings.aiDifficulty,
      gameMode,
      playerCount,
      opponents,
      createdAt: activeGameCreatedAtRef.current,
      updatedAt: Date.now(),
    };
    latestGameStateRef.current = state;

    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      SaveManager.saveActiveGame(state);
    }, 250);

    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [
    view,
    roundNumber,
    playerHand,
    aiHand,
    deck,
    discardPile,
    tableCombinations,
    playerScore,
    aiScore,
    roundScoresHistory,
    playerHasMelded,
    aiHasMelded,
    currentTurn,
    turnStep,
    hasDrawnThisTurn,
    settings.aiDifficulty,
    gameMode,
    playerCount,
    opponents,
  ]);

  const applyRoomSnapshot = useCallback(
    (roomPayload: MultiplayerRoomState & { myHand?: Card[] }) => {
      setMultiplayerRoom(roomPayload);
      if (roomPayload.myHand) {
        const nextHand = roomPayload.myHand;
        setMyMultiplayerHand((prev) => mergeOrderedHand(prev, nextHand));
      }
      setMultiplayerError(null);
      if (roomPayload.status === 'game_end') {
        const endKey = `${roomPayload.code}:${roomPayload.roundScoresHistory?.length || 0}`;
        if (countedOnlineEndRef.current !== endKey) {
          countedOnlineEndRef.current = endKey;
          incrementDailyMetric('online_matches');
          const sorted = [...roomPayload.players].sort((a, b) => a.score - b.score);
          const didWin = sorted[0]?.id === myPlayerId;
          const updated = SaveManager.loadStats();
          updated.onlineGamesPlayed = (updated.onlineGamesPlayed ?? 0) + 1;
          if (didWin) {
            updated.onlineWins = (updated.onlineWins ?? 0) + 1;
          }
          SaveManager.saveStats(updated);
          setStats(updated);
        }
      }
      if (roomPayload.status === 'lobby') {
        setView('multiplayer_lobby');
      } else {
        setView('multiplayer_game');
      }
    },
    [myPlayerId]
  );

  // WebSocket Connection Helper for Multiplayer with auto-reconnect
  const connectMultiplayerWebSocket = useCallback(
    (roomCode: string, pId: string, attempt = 0) => {
      if (wsReconnectTimerRef.current) {
        clearTimeout(wsReconnectTimerRef.current);
        wsReconnectTimerRef.current = null;
      }
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {
          // ignore close errors
        }
      }

      manualLeaveRef.current = false;
      const ws = new WebSocket(getMultiplayerWsUrl());
      wsRef.current = ws;

      ws.onopen = () => {
        setMultiplayerError(null);
        ws.send(JSON.stringify({ type: 'JOIN_ROOM', roomCode, playerId: pId }));
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'ROOM_UPDATE' && data.room) {
            applyRoomSnapshot(data.room);
          } else if (data.type === 'ERROR') {
            setMultiplayerError(data.message || 'Error en la sala.');
          }
        } catch (err) {
          console.error('Error parsing WS message:', err);
        }
      };

      ws.onclose = () => {
        if (!manualLeaveRef.current && attempt < 5) {
          const delay = Math.min(4000, 800 * (attempt + 1));
          wsReconnectTimerRef.current = setTimeout(() => {
            if (!manualLeaveRef.current) {
              connectMultiplayerWebSocket(roomCode, pId, attempt + 1);
            }
          }, delay);
        }
      };
    },
    [applyRoomSnapshot]
  );

  // REST polling safety net whenever actively inside a multiplayer room (in case WS drops behind a mobile proxy)
  useEffect(() => {
    if (
      (view !== 'multiplayer_lobby' && view !== 'multiplayer_game') ||
      !multiplayerRoom?.code ||
      !myPlayerId
    ) {
      return;
    }

    const pollInterval = setInterval(async () => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) return;
      try {
        const res = await fetch(
          getApiUrl(`/api/rooms/${multiplayerRoom.code}/state?playerId=${encodeURIComponent(myPlayerId)}`)
        );
        if (!res.ok) return;
        const data = await res.json();
        if (data.success && data.room) {
          applyRoomSnapshot(data.room);
        }
      } catch {
        // silent retry next tick
      }
    }, 1800);

    return () => clearInterval(pollInterval);
  }, [view, multiplayerRoom?.code, myPlayerId, applyRoomSnapshot]);

  // Verify saved online room session on startup and whenever opening "Crear sala"
  const checkSavedRoomSession = useCallback(async () => {
    const session = SaveManager.loadActiveRoomSession();
    if (!session) {
      setSavedRoomSession(null);
      setSavedRoomBanner(null);
      return;
    }
    try {
      const res = await fetch(
        getApiUrl(
          `/api/rooms/${encodeURIComponent(session.roomCode)}/state?playerId=${encodeURIComponent(
            session.playerId
          )}`
        )
      );
      if (res.status === 404 || res.status === 403) {
        SaveManager.clearActiveRoomSession();
        setSavedRoomSession(null);
        setSavedRoomBanner(null);
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      if (data.success && data.room) {
        const rm = data.room as MultiplayerRoomState;
        setSavedRoomSession(session);
        setSavedRoomBanner({
          roomCode: rm.code,
          playerName: session.playerName,
          status: rm.status,
          roundNumber: rm.roundNumber,
          isMyTurn: rm.currentTurnId === session.playerId,
          playerCount: rm.players.length,
        });
      }
    } catch {
      // Keep local session intact if temporarily offline
    }
  }, []);

  useEffect(() => {
    void checkSavedRoomSession();
  }, [checkSavedRoomSession]);

  useEffect(() => {
    if (showMultiplayerModal) {
      void checkSavedRoomSession();
    }
  }, [showMultiplayerModal, checkSavedRoomSession]);

  // Auto-reconnect WebSocket when returning from background/minimized app
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      if (
        (view === 'multiplayer_lobby' || view === 'multiplayer_game') &&
        multiplayerRoom?.code &&
        myPlayerId &&
        (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN)
      ) {
        connectMultiplayerWebSocket(multiplayerRoom.code, myPlayerId, 0);
      } else if (view === 'menu') {
        void checkSavedRoomSession();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [view, multiplayerRoom?.code, myPlayerId, connectMultiplayerWebSocket, checkSavedRoomSession]);

  const sendMultiplayerAction = useCallback(
    async (action: Record<string, any>) => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify(action));
        return;
      }
      if (!multiplayerRoom?.code || !myPlayerId) return;
      try {
        const res = await fetch(getApiUrl(`/api/rooms/${multiplayerRoom.code}/action`), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ playerId: myPlayerId, action }),
        });
        const data = await res.json();
        if (data.success && data.room) {
          applyRoomSnapshot(data.room);
        } else if (data.error) {
          setMultiplayerError(data.error);
        }
      } catch {
        setMultiplayerError('No se pudo enviar la jugada al servidor.');
      }
    },
    [multiplayerRoom?.code, myPlayerId, applyRoomSnapshot]
  );

  // Create Multiplayer Room (2–4 players, private or public)
  const handleCreateMultiplayerRoom = async (
    playerName: string,
    maxPlayers: 2 | 3 | 4 = 2,
    isPublic = false
  ) => {
    setMultiplayerLoading(true);
    setMultiplayerError(null);
    try {
      const res = await fetch(getApiUrl('/api/rooms/create'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerName, maxPlayers, isPublic }),
      });
      const data = await res.json();
      if (data.success) {
        const session: SavedRoomSession = {
          roomCode: data.roomCode,
          playerId: data.playerId,
          playerName,
          savedAt: Date.now(),
        };
        SaveManager.saveActiveRoomSession(session);
        setSavedRoomSession(session);
        setSavedRoomBanner(null);
        setMyPlayerId(data.playerId);
        if (data.room) applyRoomSnapshot(data.room);
        setShowMultiplayerModal(false);
        connectMultiplayerWebSocket(data.roomCode, data.playerId);
      } else {
        setMultiplayerError(data.error || 'Error al crear la sala');
      }
    } catch {
      setMultiplayerError(getMultiplayerConnectErrorMessage('No se pudo conectar con el servidor.'));
    } finally {
      setMultiplayerLoading(false);
    }
  };

  // Quick match into an open public room (or open a new public room if none exist)
  const handleQuickMatch = async (playerName: string, maxPlayers: 2 | 3 | 4 = 2) => {
    setMultiplayerLoading(true);
    setMultiplayerError(null);
    try {
      const res = await fetch(getApiUrl('/api/rooms/quick-match'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerName, maxPlayers }),
      });
      const data = await res.json();
      if (data.success) {
        const session: SavedRoomSession = {
          roomCode: data.roomCode,
          playerId: data.playerId,
          playerName,
          savedAt: Date.now(),
        };
        SaveManager.saveActiveRoomSession(session);
        setSavedRoomSession(session);
        setSavedRoomBanner(null);
        setMyPlayerId(data.playerId);
        if (data.room) applyRoomSnapshot(data.room);
        setShowMultiplayerModal(false);
        connectMultiplayerWebSocket(data.roomCode, data.playerId);
      } else {
        setMultiplayerError(data.error || 'No se pudo buscar rival.');
      }
    } catch {
      setMultiplayerError(getMultiplayerConnectErrorMessage('No se pudo conectar con el servidor.'));
    } finally {
      setMultiplayerLoading(false);
    }
  };

  // Join Multiplayer Room (passes returning playerId if matching saved session so player reclaims seat)
  const handleJoinMultiplayerRoom = async (roomCode: string, playerName: string) => {
    setMultiplayerLoading(true);
    setMultiplayerError(null);
    const existing = SaveManager.loadActiveRoomSession();
    const returningPlayerId =
      existing && existing.roomCode === roomCode.toUpperCase().trim()
        ? existing.playerId
        : undefined;
    try {
      const res = await fetch(getApiUrl('/api/rooms/join'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomCode, playerName, playerId: returningPlayerId }),
      });
      const data = await res.json();
      if (data.success) {
        const session: SavedRoomSession = {
          roomCode: data.roomCode,
          playerId: data.playerId,
          playerName,
          savedAt: Date.now(),
        };
        SaveManager.saveActiveRoomSession(session);
        setSavedRoomSession(session);
        setSavedRoomBanner(null);
        setMyPlayerId(data.playerId);
        if (data.room) applyRoomSnapshot(data.room);
        setShowMultiplayerModal(false);
        connectMultiplayerWebSocket(data.roomCode, data.playerId);
      } else {
        setMultiplayerError(data.error || 'Código de sala no válido o inexistente.');
      }
    } catch {
      setMultiplayerError(getMultiplayerConnectErrorMessage('Error al contactar con el servidor.'));
    } finally {
      setMultiplayerLoading(false);
    }
  };

  const handleResumeSavedRoom = async () => {
    const session = savedRoomSession || SaveManager.loadActiveRoomSession();
    if (!session) return;
    setMultiplayerLoading(true);
    setMultiplayerError(null);
    try {
      const res = await fetch(
        getApiUrl(
          `/api/rooms/${encodeURIComponent(session.roomCode)}/state?playerId=${encodeURIComponent(
            session.playerId
          )}`
        )
      );
      if (res.status === 404 || res.status === 403) {
        SaveManager.clearActiveRoomSession();
        setSavedRoomSession(null);
        setSavedRoomBanner(null);
        setMultiplayerError('Esa sala ya no está disponible.');
        return;
      }
      const data = await res.json();
      if (data.success && data.room) {
        setMyPlayerId(session.playerId);
        applyRoomSnapshot(data.room);
        setShowMultiplayerModal(false);
        setSavedRoomBanner(null);
        connectMultiplayerWebSocket(session.roomCode, session.playerId);
      } else {
        setMultiplayerError(data.error || 'No se pudo retomar la sala.');
      }
    } catch {
      setMultiplayerError(
        getMultiplayerConnectErrorMessage('No se pudo conectar con el servidor para retomar la sala.')
      );
    } finally {
      setMultiplayerLoading(false);
    }
  };

  const handleDiscardSavedRoom = () => {
    const session = savedRoomSession || SaveManager.loadActiveRoomSession();
    if (session) {
      void fetch(getApiUrl(`/api/rooms/${session.roomCode}/leave`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: session.playerId }),
      }).catch(() => {});
    }
    SaveManager.clearActiveRoomSession();
    setSavedRoomSession(null);
    setSavedRoomBanner(null);
  };

  // Multiplayer Actions
  const handleMultiplayerStartGame = () => {
    void sendMultiplayerAction({ type: 'START_GAME' });
  };

  const handleMultiplayerDraw = (source: 'deck' | 'discard') => {
    AudioManager.playCardDraw();
    void sendMultiplayerAction({ type: 'DRAW_CARD', source });
  };

  const handleMultiplayerPlayMeld = (combinations: { type: CombinationType; cards: Card[] }[]) => {
    const obj = getRoundObjective(multiplayerRoom?.roundNumber || 1);
    AudioManager.playMeld();
    triggerSparkles({
      type: 'combination',
      title: `Bajaste ${obj.code}`,
      subtitle: obj.title,
      originX: 0.5,
      originY: 0.38,
    });
    void sendMultiplayerAction({ type: 'PLAY_MELD', combinations });
  };

  const handleMultiplayerAddToMeld = (combinationId: string, card: Card, position: 'start' | 'end') => {
    AudioManager.playAddToMeld();
    triggerSparkles({
      type: 'peg_card',
      title: '¡A la mesa!',
      subtitle: `${formatCardName(card)} · +1`,
      originX: 0.5,
      originY: 0.35,
    });
    void sendMultiplayerAction({ type: 'ADD_TO_MELD', combinationId, card, position });
  };

  const handleMultiplayerDiscard = (cardId: string) => {
    AudioManager.playCardDiscard();
    void sendMultiplayerAction({ type: 'DISCARD_CARD', cardId });
  };

  const handleMultiplayerNextRound = () => {
    void sendMultiplayerAction({ type: 'NEXT_ROUND' });
  };

  const handleMultiplayerRematch = () => {
    void sendMultiplayerAction({ type: 'REMATCH' });
  };

  const handleMultiplayerSendReaction = (code: string) => {
    void sendMultiplayerAction({ type: 'SEND_REACTION', code });
  };

  const handleLeaveMultiplayerRoom = () => {
    manualLeaveRef.current = true;
    const roomInProgress =
      multiplayerRoom?.status === 'playing' || multiplayerRoom?.status === 'round_end';
    if (wsReconnectTimerRef.current) {
      clearTimeout(wsReconnectTimerRef.current);
      wsReconnectTimerRef.current = null;
    }
    if (multiplayerRoom?.code && myPlayerId) {
      void fetch(getApiUrl(`/api/rooms/${multiplayerRoom.code}/leave`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: myPlayerId }),
      }).catch(() => {});
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    if (roomInProgress && multiplayerRoom?.code && myPlayerId) {
      const me = multiplayerRoom.players.find((p) => p.id === myPlayerId);
      const preserved: SavedRoomSession = {
        roomCode: multiplayerRoom.code,
        playerId: myPlayerId,
        playerName: me?.name || savedRoomSession?.playerName || 'Jugador',
        savedAt: Date.now(),
      };
      SaveManager.saveActiveRoomSession(preserved);
      setSavedRoomSession(preserved);
      setSavedRoomBanner({
        roomCode: multiplayerRoom.code,
        playerName: preserved.playerName,
        status: multiplayerRoom.status,
        roundNumber: multiplayerRoom.roundNumber,
        isMyTurn: multiplayerRoom.currentTurnId === myPlayerId,
        playerCount: multiplayerRoom.players.length,
      });
    } else {
      SaveManager.clearActiveRoomSession();
      setSavedRoomSession(null);
      setSavedRoomBanner(null);
    }
    setMultiplayerRoom(null);
    setMyMultiplayerHand([]);
    setMultiplayerError(null);
    setView('menu');
  };

  const OPPONENT_PROFILES = [
    { name: 'RIVAL (IA)', avatar: '👑' },
    { name: 'JUGADOR 2', avatar: '👤' },
    { name: 'JUGADOR 3', avatar: '👤' },
  ];

  // Start fresh game (Round 1) vs AI (supports 2, 3, 4 players)
  const startNewGame = (
    mode: GameMode = 'clasico',
    count: PlayerCount = 2,
    customDifficulty?: AIDifficulty
  ) => {
    roundEndedRef.current = false;
    setDealAnimKey((k) => k + 1);

    const isMulti = count > 2;
    const deal = isMulti ? DeckManager.dealNewRoundMulti(count) : null;
    const standardDeal = !isMulti ? DeckManager.dealNewRound() : null;

    const pHand = deal ? deal.hands[0] : standardDeal!.playerHand;
    const firstAiHand = deal ? deal.hands[1] : standardDeal!.aiHand;
    const curDeck = deal ? deal.deck : standardDeal!.deck;
    const curDiscard = deal ? deal.discardPile : standardDeal!.discardPile;

    const newOpponents: OpponentPlayer[] = [];
    if (isMulti && deal) {
      for (let i = 1; i < count; i++) {
        const profile = OPPONENT_PROFILES[(i - 1) % OPPONENT_PROFILES.length];
        newOpponents.push({
          id: `ai_${i}`,
          name: profile.name,
          avatar: profile.avatar,
          difficulty: customDifficulty || settings.aiDifficulty,
          hand: deal.hands[i],
          score: 0,
          hasMelded: false,
          isAI: true,
        });
      }
    }

    setGameMode(mode);
    setPlayerCount(count);
    setOpponents(newOpponents);
    setRoundNumber(1);
    setPlayerHand(pHand);
    setAiHand(firstAiHand);
    setDeck(curDeck);
    setDiscardPile(curDiscard);
    setTableCombinations([]);
    setPlayerScore(0);
    setAiScore(0);
    setRoundScoresHistory([]);
    setPlayerHasMelded(false);
    setAiHasMelded(false);
    setCurrentTurn('player');
    setTurnStep('draw');
    setHasDrawnThisTurn(false);
    setSelectedCardIds([]);
    setIsAIThinking(false);
    setLatestRoundResult(null);
    setLastMatchCoinsEarned(0);
    setShowRoundEnd(false);
    setView('game');
  };

  // Resume saved active game
  const resumeActiveGame = () => {
    if (!activeGame) return;
    if (activeGame.gameMode) {
      setGameMode(activeGame.gameMode);
    }
    if (activeGame.playerCount) {
      setPlayerCount(activeGame.playerCount);
    }
    if (activeGame.opponents) {
      setOpponents(activeGame.opponents);
    }
    setRoundNumber(activeGame.roundNumber);
    setPlayerHand(activeGame.playerHand);
    setAiHand(activeGame.aiHand);
    setDeck(activeGame.deck);
    setDiscardPile(activeGame.discardPile);
    setTableCombinations(activeGame.tableCombinations);
    setPlayerScore(activeGame.playerScore);
    setAiScore(activeGame.aiScore);
    setRoundScoresHistory(activeGame.roundScoresHistory);
    setPlayerHasMelded(activeGame.playerHasMeldedThisRound);
    setAiHasMelded(activeGame.aiHasMeldedThisRound);
    setCurrentTurn(activeGame.currentTurn);
    setTurnStep(activeGame.turnStep);
    setHasDrawnThisTurn(activeGame.hasDrawnThisTurn);
    setSelectedCardIds([]);
    setIsAIThinking(false);

    // If active game was already completed for this round, load the round result
    const isCompleted =
      activeGame.playerHand.length === 0 ||
      activeGame.aiHand.length === 0 ||
      Boolean(
        activeGame.roundScoresHistory &&
          activeGame.roundScoresHistory.length > 0 &&
          activeGame.roundScoresHistory[activeGame.roundScoresHistory.length - 1]?.roundNumber ===
            activeGame.roundNumber
      );
    roundEndedRef.current = isCompleted;

    if (isCompleted) {
      if (activeGame.roundScoresHistory && activeGame.roundScoresHistory.length > 0) {
        const last = activeGame.roundScoresHistory[activeGame.roundScoresHistory.length - 1];
        if (last && last.roundNumber === activeGame.roundNumber) {
          setLatestRoundResult(last);
        }
      }
    } else {
      setLatestRoundResult(null);
    }

    setShowRoundEnd(false);
    setView('game');
  };

  // Restart current round
  const restartCurrentRound = () => {
    roundEndedRef.current = false;
    setDealAnimKey((k) => k + 1);
    const isMulti = playerCount > 2;
    const deal = isMulti ? DeckManager.dealNewRoundMulti(playerCount) : null;
    const standardDeal = !isMulti ? DeckManager.dealNewRound() : null;

    setPlayerHand(deal ? deal.hands[0] : standardDeal!.playerHand);
    setAiHand(deal ? deal.hands[1] : standardDeal!.aiHand);
    setDeck(deal ? deal.deck : standardDeal!.deck);
    setDiscardPile(deal ? deal.discardPile : standardDeal!.discardPile);
    if (isMulti && deal && opponents.length > 0) {
      setOpponents((prev) =>
        prev.map((opp, idx) => ({
          ...opp,
          hand: deal.hands[idx + 1] || [],
          hasMelded: false,
        }))
      );
    }
    setTableCombinations([]);
    setPlayerHasMelded(false);
    setAiHasMelded(false);
    setCurrentTurn('player');
    setTurnStep('draw');
    setHasDrawnThisTurn(false);
    setSelectedCardIds([]);
    setIsAIThinking(false);
    setLatestRoundResult(null);
    setShowRoundEnd(false);
  };

  // Toggle ALL audio (SFX + background music) from Pause modal
  const handleToggleSound = () => {
    const isAnyAudioOn = settings.soundEnabled || settings.musicEnabled;
    const nextEnabled = !isAnyAudioOn;
    const updated = {
      ...settings,
      soundEnabled: nextEnabled,
      musicEnabled: nextEnabled,
    };
    setSettings(updated);
    SaveManager.saveSettings(updated);
    AudioManager.setSoundEnabled(nextEnabled);
    AudioManager.setMusicEnabled(nextEnabled);
  };

  // Helper: Find valid table combination that can receive a card from hand
  const findTableCombinationForCard = (card: Card): { comboId: string; position?: 'start' | 'end' } | null => {
    if (!playerHasMelded || currentTurn !== 'player' || !hasDrawnThisTurn) return null;

    const matches: { comboId: string; position?: 'start' | 'end'; isPlayerOwner: boolean }[] = [];

    for (const combo of tableCombinations) {
      if (combo.owner !== 'player' && settings.allowAddToOpponent === false) continue;

      if (combo.type === 'game') {
        const res = CombinationValidator.canAddToGame(combo, card, playerCount > 2);
        if (res.canAdd) {
          matches.push({ comboId: combo.id, isPlayerOwner: combo.owner === 'player' });
        }
      } else {
        const res = CombinationValidator.canAddToSequence(combo, card);
        if (res.canAdd) {
          matches.push({ comboId: combo.id, position: res.position, isPlayerOwner: combo.owner === 'player' });
        }
      }
    }

    if (matches.length === 0) return null;
    const playerFirst = matches.find((m) => m.isPlayerOwner);
    return playerFirst || matches[0];
  };

  // Card Selection in Hand:
  const handleSelectCard = (cardId: string) => {
    AudioManager.playCardClick();
    if (selectedCardIds.includes(cardId)) {
      setSelectedCardIds(selectedCardIds.filter((id) => id !== cardId));
    } else {
      setSelectedCardIds([...selectedCardIds, cardId]);
    }
  };

  // Player Draws Card from Deck (Mazo)
  const handlePlayerDrawDeck = () => {
    if (roundEndedRef.current || latestRoundResult !== null || currentTurn !== 'player' || hasDrawnThisTurn) return;
    if (deck.length === 0) {
      handleEndRound('deck_exhausted');
      return;
    }
    AudioManager.playCardDraw();
    const newDeck = [...deck];
    const drawn = newDeck.pop()!;
    setDeck(newDeck);
    setPlayerHand([...playerHand, drawn]);
    setHasDrawnThisTurn(true);
    setTurnStep('action');
  };

  // Player Draws Card from Discard Pile (Pozo)
  const handlePlayerDrawDiscard = () => {
    if (roundEndedRef.current || latestRoundResult !== null || currentTurn !== 'player' || hasDrawnThisTurn || discardPile.length === 0) return;
    AudioManager.playCardDraw();
    const newDiscard = [...discardPile];
    const drawn = newDiscard.pop()!;
    setDiscardPile(newDiscard);
    setPlayerHand([...playerHand, drawn]);
    setHasDrawnThisTurn(true);
    setTurnStep('action');
  };

  // Player Discards a Specific Card ID to End Turn (also used safely by desafio_tiempo timeout)
  const handlePlayerDiscardCardById = (discardCardId: string) => {
    if (roundEndedRef.current || latestRoundResult !== null || currentTurn !== 'player' || !hasDrawnThisTurn) return;
    const cardToDiscard = playerHand.find((c) => c.id === discardCardId);
    if (!cardToDiscard) return;

    AudioManager.playCardDiscard();
    const updatedHand = playerHand.filter((c) => c.id !== discardCardId);
    setPlayerHand(updatedHand);
    setDiscardPile([...discardPile, cardToDiscard]);
    setSelectedCardIds([]);

    // Check if player won round by going out (emptying hand)
    if (updatedHand.length === 0) {
      handleEndRound('player_out', updatedHand);
      return;
    }

    // Close round immediately if the deck is exhausted so next player never faces Mazo 0
    if (deck.length === 0) {
      handleEndRound('deck_exhausted', updatedHand);
      return;
    }

    // Switch turn to AI (or ai_1 if 3 or 4 players)
    setCurrentTurn(playerCount > 2 ? 'ai_1' : 'ai');
    setTurnStep('draw');
    setHasDrawnThisTurn(false);
  };

  // Player Discards Selected Card to End Turn
  const handlePlayerDiscardSelected = () => {
    if (selectedCardIds.length !== 1) return;
    handlePlayerDiscardCardById(selectedCardIds[0]);
  };

  // Sort Player Hand
  const handleSortHand = (type: 'suit' | 'value' | 'combo') => {
    AudioManager.playCardClick();
    if (type === 'suit') {
      setPlayerHand(DeckManager.sortBySuit(playerHand));
    } else if (type === 'value') {
      setPlayerHand(DeckManager.sortByValue(playerHand));
    } else if (type === 'combo') {
      setPlayerHand(DeckManager.autoGroupCombos(playerHand));
    }
  };

  // Reorder Player Hand manually (via drag & drop or shift buttons)
  const handleReorderPlayerHand = useCallback((newHand: Card[]) => {
    setPlayerHand(newHand);
  }, []);

  const handleReorderMultiplayerHand = useCallback((newHand: Card[]) => {
    setMyMultiplayerHand(newHand);
  }, []);

  // Player Melds Objective combinations
  const handleConfirmMelds = (combinations: { type: CombinationType; cards: Card[] }[]) => {
    if (roundEndedRef.current || latestRoundResult !== null) return;
    AudioManager.playMeld();
    const usedCardIds = new Set<string>();
    const newTableCombos: TableCombination[] = combinations.map((c, idx) => {
      c.cards.forEach((card) => usedCardIds.add(card.id));
      const sortedCards = CombinationValidator.sortCardsForDisplay(c.cards, c.type);
      return {
        id: `table_meld_${Date.now()}_${idx}`,
        type: c.type,
        cards: sortedCards,
        owner: 'player',
        roundCreated: roundNumber,
        representedValues: CombinationValidator.buildRepresentedValues(sortedCards, c.type),
      };
    });

    const updatedHand = playerHand.filter((c) => !usedCardIds.has(c.id));
    setPlayerHand(updatedHand);
    setTableCombinations([...tableCombinations, ...newTableCombos]);
    setPlayerHasMelded(true);
    setSelectedCardIds([]);

    // Celebrate completed combination with sparkling particle burst
    const currentObj = getRoundObjective(roundNumber);
    triggerSparkles({
      type: 'combination',
      title: `Bajaste ${currentObj.code}`,
      subtitle: currentObj.title,
      originX: 0.5,
      originY: 0.38,
    });

    // Persist completed Juegos / Escaleras counts so lifetime stats & achievements unlock properly
    const gamesAdded = combinations.filter((c) => c.type === 'game').length;
    const sequencesAdded = combinations.filter((c) => c.type === 'sequence').length;
    if (gamesAdded > 0 || sequencesAdded > 0) {
      const updatedStats: GameStats = {
        ...stats,
        gamesCompleted: (stats.gamesCompleted || 0) + gamesAdded,
        sequencesCompleted: (stats.sequencesCompleted || 0) + sequencesAdded,
      };
      setStats(updatedStats);
      SaveManager.saveStats(updatedStats);
    }

    // Check achievements for melding
    const newlyUnlocked = AchievementManager.checkAndUnlock('meld', {
      combinations,
      playerHandLength: updatedHand.length,
      turnCount: roundNumber,
      reason: updatedHand.length === 0 ? 'player_out' : undefined,
    });
    if (newlyUnlocked) {
      setActiveAchievement(newlyUnlocked);
      setStats(SaveManager.loadStats());
    }

    // Check if player went out on initial meld
    if (updatedHand.length === 0) {
      handleEndRound('player_out', updatedHand);
    }
  };

  // Add individual card to existing table combination
  const handleAddCardToCombination = (
    combinationId: string,
    card: Card,
    position?: 'start' | 'end'
  ) => {
    if (roundEndedRef.current || latestRoundResult !== null || !playerHasMelded || currentTurn !== 'player' || !hasDrawnThisTurn) return;
    const targetCombo = tableCombinations.find((c) => c.id === combinationId);
    if (!targetCombo) return;

    const applied = CombinationValidator.applyCardToCombination(
      targetCombo,
      card,
      playerCount > 2,
      position
    );
    if (!applied) {
      AudioManager.playError();
      return;
    }

    AudioManager.playAddToMeld();
    const updatedCombos = tableCombinations.map((c) =>
      c.id === combinationId
        ? { ...c, cards: applied.cards, representedValues: applied.representedValues }
        : c
    );

    const updatedHand = playerHand.filter((c) => c.id !== card.id);
    setPlayerHand(updatedHand);
    setTableCombinations(updatedCombos);
    setSelectedCardIds([]);

    // Celebrate adding a card to combination
    triggerSparkles({
      type: 'peg_card',
      title: '¡A la mesa!',
      subtitle: `${formatCardName(card)} · +1`,
      originX: 0.5,
      originY: 0.35,
    });

    if (updatedHand.length === 0) {
      handleEndRound('player_out', updatedHand);
    }
  };

  // End of Round Calculations
  const handleEndRound = useCallback(
    (
      reason: 'player_out' | 'ai_out' | 'deck_exhausted',
      explicitPlayerHand?: Card[],
      explicitAiHand?: Card[],
      explicitWinningAiId?: string
    ) => {
      // Prevent multiple executions or re-triggers for an already concluded round
      if (roundEndedRef.current) return;
      roundEndedRef.current = true;
      setIsAIThinking(false);

      const winningAiId = explicitWinningAiId || (currentTurn.startsWith('ai_') ? currentTurn : 'ai_1');

      const finalPlayerHand =
        explicitPlayerHand !== undefined
          ? explicitPlayerHand
          : reason === 'player_out'
          ? []
          : playerHand;
      const finalAiHand =
        playerCount <= 2
          ? explicitAiHand !== undefined
            ? explicitAiHand
            : reason === 'ai_out'
            ? []
            : aiHand
          : aiHand;

      const pPenalty = reason === 'player_out' ? 0 : DeckManager.calculateHandScore(finalPlayerHand);
      const aPenalty =
        playerCount <= 2 && reason === 'ai_out'
          ? 0
          : DeckManager.calculateHandScore(
              winningAiId === 'ai_1' && explicitAiHand !== undefined ? explicitAiHand : finalAiHand
            );

      const objective = getRoundObjective(roundNumber);
      const newPlayerTotal = playerScore + pPenalty;
      const newAiTotal = aiScore + aPenalty;

      // Build player details for 2, 3, or 4 players
      const playerDetail: PlayerRoundDetail = {
        id: 'player',
        name: settings.playerName || 'TÚ',
        avatar: settings.playerAvatar || '🧉',
        isAI: false,
        roundScore: pPenalty,
        totalScore: newPlayerTotal,
        remainingCards: finalPlayerHand,
        theme: 'cyan',
      };

      const oppThemes: ('emerald' | 'amber' | 'purple')[] = ['emerald', 'amber', 'purple'];
      const updatedOpponents = opponents.map((opp) => {
        const isThisOppWinner = reason === 'ai_out' && opp.id === winningAiId;
        const oppHand =
          explicitAiHand !== undefined && opp.id === winningAiId
            ? explicitAiHand
            : opp.hand || [];
        const oppPenalty = isThisOppWinner ? 0 : DeckManager.calculateHandScore(oppHand);
        const newTotal = opp.score + oppPenalty;
        return {
          ...opp,
          score: newTotal,
          hand: isThisOppWinner ? [] : oppHand,
          roundScore: oppPenalty,
        };
      });

      let playersDetails: PlayerRoundDetail[] = [];
      if (playerCount > 2 && updatedOpponents.length > 0) {
        const oppDetails: PlayerRoundDetail[] = updatedOpponents.map((opp, idx) => ({
          id: opp.id,
          name: opp.name,
          avatar: opp.avatar || (opp.isAI ? '👑' : '👤'),
          isAI: opp.isAI,
          roundScore: opp.roundScore ?? 0,
          totalScore: opp.score,
          remainingCards: opp.hand,
          theme: oppThemes[idx % oppThemes.length],
        }));

        if (playerCount === 4) {
          // 4 players in standard quadrant display:
          // [RIVAL 1 (Top-Left), JUGADOR 2 (Top-Right), JUGADOR 3 (Bottom-Left), TÚ (Bottom-Right)]
          playersDetails = [
            oppDetails[0],
            oppDetails[1] || oppDetails[0],
            oppDetails[2] || oppDetails[0],
            playerDetail,
          ];
        } else {
          // 3 players:
          // [TÚ, RIVAL (IA), JUGADOR 2]
          playersDetails = [
            playerDetail,
            oppDetails[0],
            oppDetails[1] || oppDetails[0],
          ];
        }
        setOpponents(updatedOpponents);
      } else {
        const aiDetail: PlayerRoundDetail = {
          id: 'ai',
          name: 'RIVAL (IA)',
          avatar: '👑',
          isAI: true,
          roundScore: aPenalty,
          totalScore: newAiTotal,
          remainingCards: finalAiHand,
          theme: 'emerald',
        };
        playersDetails = [playerDetail, aiDetail];
      }

      const result: RoundResult = {
        roundNumber,
        roundCode: objective.code,
        playerCount,
        playerRoundScore: pPenalty,
        aiRoundScore: aPenalty,
        playerTotalScore: newPlayerTotal,
        aiTotalScore: newAiTotal,
        playerRemainingCards: finalPlayerHand,
        aiRemainingCards: finalAiHand,
        playersDetails,
        reason,
      };

      setPlayerScore(newPlayerTotal);
      setAiScore(newAiTotal);
      setRoundScoresHistory((prev) => [...prev, result]);
      setLatestRoundResult(result);
      setShowRoundEnd(true);

      // Play clean round victory chord (gold coin shower is reserved for full 9-round match win)
      if (pPenalty < aPenalty || (reason === 'player_out' && pPenalty === 0)) {
        AudioManager.playRoundComplete();
      } else {
        AudioManager.playError();
      }

      // Update persistent stats (check all opponents for Muerte Súbita in 3-4P mode)
      const anyOpponentOver100 =
        playerCount > 2
          ? updatedOpponents.some((opp) => opp.score > 100)
          : newAiTotal > 100;
      const isSuddenDeathElimination =
        gameMode === 'muerte_subita' && (newPlayerTotal > 100 || anyOpponentOver100);
      const isFinalRound = roundNumber >= GameRulesConfig.TOTAL_ROUNDS || isSuddenDeathElimination;
      let newStats = { ...stats };
      if (isFinalRound) {
        newStats.gamesPlayed += 1;
        newStats.totalPlayerScore += newPlayerTotal;
        newStats.totalAIScore += newAiTotal;
        if (isSuddenDeathElimination) {
          if (newPlayerTotal <= 100 && newAiTotal > 100) {
            newStats.wins += 1;
          } else if (newPlayerTotal > 100 && newAiTotal <= 100) {
            newStats.losses += 1;
          } else {
            if (newPlayerTotal < newAiTotal) newStats.wins += 1;
            else if (newPlayerTotal > newAiTotal) newStats.losses += 1;
            else newStats.ties += 1;
          }
        } else {
          if (newPlayerTotal < newAiTotal) {
            newStats.wins += 1;
          } else if (newPlayerTotal > newAiTotal) {
            newStats.losses += 1;
          } else {
            newStats.ties += 1;
          }
        }
        if (newStats.bestScore === null || newPlayerTotal < newStats.bestScore) {
          newStats.bestScore = newPlayerTotal;
        }
        const outcome: 'win' | 'loss' | 'tie' =
          newStats.wins > stats.wins
            ? 'win'
            : newStats.ties > stats.ties
            ? 'tie'
            : 'loss';
        const reward = calculateMatchReward(outcome, gameMode);
        newStats.coins = (newStats.coins ?? 0) + reward;
        if (gameMode === 'desafio_tiempo') {
          newStats.tournamentGamesPlayed = (newStats.tournamentGamesPlayed ?? 0) + 1;
          if (outcome === 'win') {
            newStats.tournamentWins = (newStats.tournamentWins ?? 0) + 1;
          }
          incrementDailyMetric('tournament_matches');
        }
        setLastMatchCoinsEarned(reward);
      }
      incrementDailyMetric('rounds_played');
      if (reason === 'player_out') {
        incrementDailyMetric('rounds_cut');
      }
      setStats(newStats);
      SaveManager.saveStats(newStats);
      if (isFinalRound && auth.currentUser) {
        void publishTournamentScore(newStats, settings).catch(() => {});
        void saveStatsToCloud(newStats).catch(() => {});
      }

      // Check Round End & Match End Achievements
      const updatedHistory = [...roundScoresHistory, result];
      let newlyUnlocked = AchievementManager.checkAndUnlock('round_end', {
        roundNumber,
        reason,
        playerRoundScore: pPenalty,
        aiRoundScore: aPenalty,
        roundHistory: updatedHistory,
      });

      if (isFinalRound) {
        const matchUnlocked = AchievementManager.checkAndUnlock('match_end', {
          playerTotalScore: newPlayerTotal,
          aiTotalScore: newAiTotal,
        });
        if (matchUnlocked && !newlyUnlocked) {
          newlyUnlocked = matchUnlocked;
        }
      }

      if (newlyUnlocked) {
        setActiveAchievement(newlyUnlocked);
        setStats(SaveManager.loadStats());
      }
    },
    [
      playerHand,
      aiHand,
      roundNumber,
      playerScore,
      aiScore,
      stats,
      gameMode,
      playerCount,
      opponents,
      currentTurn,
      settings,
      roundScoresHistory,
    ]
  );

  // Advance to next round or trigger game end
  const handleNextRound = () => {
    roundEndedRef.current = false;
    setShowRoundEnd(false);
    const anyOpponentOver100 =
      playerCount > 2 ? opponents.some((opp) => opp.score > 100) : aiScore > 100;
    const isSuddenDeathOver = gameMode === 'muerte_subita' && (playerScore > 100 || anyOpponentOver100);
    if (roundNumber >= GameRulesConfig.TOTAL_ROUNDS || isSuddenDeathOver) {
      setShowGameEnd(true);
      SaveManager.clearActiveGame();
      setActiveGame(null);
      latestGameStateRef.current = null;
      return;
    }

    // Deal next round with full shuffle, 1-by-1 deal, and Pozo flip animation
    setDealAnimKey((k) => k + 1);
    const nextR = roundNumber + 1;
    const isMulti = playerCount > 2;
    const deal = isMulti ? DeckManager.dealNewRoundMulti(playerCount) : null;
    const standardDeal = !isMulti ? DeckManager.dealNewRound() : null;

    setRoundNumber(nextR);
    setPlayerHand(deal ? deal.hands[0] : standardDeal!.playerHand);
    setAiHand(deal ? deal.hands[1] : standardDeal!.aiHand);
    setDeck(deal ? deal.deck : standardDeal!.deck);
    setDiscardPile(deal ? deal.discardPile : standardDeal!.discardPile);
    if (isMulti && deal && opponents.length > 0) {
      setOpponents((prev) =>
        prev.map((opp, idx) => ({
          ...opp,
          hand: deal.hands[idx + 1] || [],
          hasMelded: false,
        }))
      );
    }
    setTableCombinations([]);
    setPlayerHasMelded(false);
    setAiHasMelded(false);
    // Alternate starting player each round
    if (nextR % 2 === 1) {
      setCurrentTurn('player');
    } else {
      setCurrentTurn(playerCount > 2 ? 'ai_1' : 'ai');
    }
    setTurnStep('draw');
    setHasDrawnThisTurn(false);
    setSelectedCardIds([]);
    setLatestRoundResult(null);
  };

  // AI Turn Autonomous Controller (supports 2, 3, and 4 players)
  useEffect(() => {
    const isAiTurn = currentTurn === 'ai' || currentTurn.startsWith('ai_');
    if (
      !isAiTurn ||
      view !== 'game' ||
      showRoundEnd ||
      showGameEnd ||
      latestRoundResult !== null ||
      roundEndedRef.current
    ) {
      return;
    }

    setIsAIThinking(true);
    const delay = settings.fastAnimations ? 260 : 480;

    const aiTimeout = setTimeout(() => {
      // Re-verify round has not concluded before executing AI logic
      if (roundEndedRef.current || latestRoundResult !== null) {
        setIsAIThinking(false);
        return;
      }

      let currentDeck = [...deck];
      let currentDiscard = [...discardPile];
      let currentTable = [...tableCombinations];
      const objective = getRoundObjective(roundNumber);

      // Determine active AI player context
      let activeOpponentIndex = -1;
      let currentAiHand: Card[] = [];
      let hasMelded = false;
      let ownerTag = 'ai';
      let nextTurn: TurnPlayer = 'player';

      if (currentTurn === 'ai') {
        activeOpponentIndex = -1;
        currentAiHand = [...aiHand];
        hasMelded = aiHasMelded;
        ownerTag = 'ai';
        nextTurn = 'player';
      } else if (currentTurn === 'ai_1') {
        activeOpponentIndex = 0;
        currentAiHand = opponents[0]?.hand ? [...opponents[0].hand] : [...aiHand];
        hasMelded = opponents[0]?.hasMelded ?? aiHasMelded;
        ownerTag = 'ai_1';
        nextTurn = playerCount > 2 ? 'ai_2' : 'player';
      } else if (currentTurn === 'ai_2') {
        activeOpponentIndex = 1;
        currentAiHand = opponents[1]?.hand ? [...opponents[1].hand] : [];
        hasMelded = opponents[1]?.hasMelded ?? false;
        ownerTag = 'ai_2';
        nextTurn = playerCount === 4 ? 'ai_3' : 'player';
      } else if (currentTurn === 'ai_3') {
        activeOpponentIndex = 2;
        currentAiHand = opponents[2]?.hand ? [...opponents[2].hand] : [];
        hasMelded = opponents[2]?.hasMelded ?? false;
        ownerTag = 'ai_3';
        nextTurn = 'player';
      }

      // 1. AI Decision: Draw
      const drawChoice = AIPlayer.decideDraw(
        currentAiHand,
        currentDiscard.length > 0 ? currentDiscard[currentDiscard.length - 1] : null,
        roundNumber,
        currentTable,
        settings.aiDifficulty,
        hasMelded,
        settings.allowAddToOpponent,
        ownerTag,
        playerCount > 2
      );

      if (drawChoice === 'discard' && currentDiscard.length > 0) {
        const drawn = currentDiscard.pop()!;
        currentAiHand.push(drawn);
        AudioManager.playCardDraw();
      } else if (currentDeck.length > 0) {
        const drawn = currentDeck.pop()!;
        currentAiHand.push(drawn);
        AudioManager.playCardDraw();
      } else {
        // Deck exhausted
        setIsAIThinking(false);
        handleEndRound('deck_exhausted');
        return;
      }

      // 2. AI Decision: Meld combinations if not yet melded
      if (!hasMelded) {
        const possibleMelds = AIPlayer.findBestObjectiveCombinations(
          currentAiHand,
          objective,
          playerCount > 2
        );
        if (possibleMelds) {
          const usedCardIds = new Set<string>();
          possibleMelds.forEach((m, idx) => {
            m.cards.forEach((c) => usedCardIds.add(c.id));
            const sortedCards = CombinationValidator.sortCardsForDisplay(m.cards, m.type);
            currentTable.push({
              id: `${ownerTag}_meld_${Date.now()}_${idx}`,
              type: m.type,
              cards: sortedCards,
              owner: ownerTag,
              roundCreated: roundNumber,
              representedValues: CombinationValidator.buildRepresentedValues(sortedCards, m.type),
            });
          });
          currentAiHand = currentAiHand.filter((c) => !usedCardIds.has(c.id));
          hasMelded = true;
          if (activeOpponentIndex >= 0) {
            setOpponents((prev) =>
              prev.map((o, idx) =>
                idx === activeOpponentIndex ? { ...o, hasMelded: true } : o
              )
            );
            if (activeOpponentIndex === 0) setAiHasMelded(true);
          } else {
            setAiHasMelded(true);
          }
          AudioManager.playMeld();
        }
      }

      // 3. AI Decision: Add cards to table combinations if already melded
      if (hasMelded) {
        const validCombos = currentTable.filter(
          (c) => c.owner === ownerTag || settings.allowAddToOpponent
        );
        for (const combo of validCombos) {
          for (const card of [...currentAiHand]) {
            const tIdx = currentTable.findIndex((c) => c.id === combo.id);
            if (tIdx === -1) continue;
            const applied = CombinationValidator.applyCardToCombination(
              currentTable[tIdx],
              card,
              playerCount > 2
            );
            if (applied) {
              currentTable[tIdx] = {
                ...currentTable[tIdx],
                cards: applied.cards,
                representedValues: applied.representedValues,
              };
              currentAiHand = currentAiHand.filter((c) => c.id !== card.id);
              AudioManager.playAddToMeld();
            }
          }
        }
      }

      // 4. AI Decision: Discard card
      const discardCard = AIPlayer.chooseDiscard(
        currentAiHand,
        currentTable,
        settings.aiDifficulty,
        hasMelded
      );
      if (discardCard) {
        currentAiHand = currentAiHand.filter((c) => c.id !== discardCard.id);
        currentDiscard.push(discardCard);
        AudioManager.playCardDiscard();
      }

      // Update states
      if (activeOpponentIndex >= 0) {
        setOpponents((prev) =>
          prev.map((o, idx) =>
            idx === activeOpponentIndex ? { ...o, hand: currentAiHand } : o
          )
        );
        if (activeOpponentIndex === 0) setAiHand(currentAiHand);
      } else {
        setAiHand(currentAiHand);
      }
      setDeck(currentDeck);
      setDiscardPile(currentDiscard);
      setTableCombinations(currentTable);
      setIsAIThinking(false);

      if (currentAiHand.length === 0) {
        handleEndRound('ai_out', undefined, currentAiHand, ownerTag);
        return;
      }

      // Close round immediately if the deck is exhausted so the player never faces Mazo 0
      if (currentDeck.length === 0) {
        handleEndRound('deck_exhausted', undefined, currentAiHand, ownerTag);
        return;
      }

      // Turn switches to next
      setCurrentTurn(nextTurn);
      if (nextTurn === 'player') {
        setTurnStep('draw');
        setHasDrawnThisTurn(false);
      }
    }, delay);

    return () => clearTimeout(aiTimeout);
  }, [
    currentTurn,
    playerCount,
    opponents,
    view,
    showRoundEnd,
    showGameEnd,
    latestRoundResult,
    aiHand,
    deck,
    discardPile,
    tableCombinations,
    roundNumber,
    settings.fastAnimations,
    settings.aiDifficulty,
    settings.allowAddToOpponent,
    aiHasMelded,
    handleEndRound,
  ]);

  // Android hardware Back button / browser Back navigation support
  const handleBackNavigationRef = useRef<() => boolean>(() => false);
  handleBackNavigationRef.current = () => {
    if (showCloudSyncModal) {
      setShowCloudSyncModal(false);
      return true;
    }
    if (showTournamentModal) {
      setShowTournamentModal(false);
      return true;
    }
    if (showShopModal) {
      setShowShopModal(false);
      return true;
    }
    if (showSettings) {
      setShowSettings(false);
      return true;
    }
    if (showStats) {
      setShowStats(false);
      return true;
    }
    if (showRules) {
      setShowRules(false);
      return true;
    }
    if (showTutorial) {
      setShowTutorial(false);
      return true;
    }
    if (showDeckPoster) {
      setShowDeckPoster(false);
      return true;
    }
    if (showMultiplayerModal) {
      setShowMultiplayerModal(false);
      return true;
    }
    if (showTable34PlayersModal) {
      setShowTable34PlayersModal(false);
      return true;
    }
    if (showNewGameModeModal) {
      setShowNewGameModeModal(false);
      return true;
    }
    if (showRoundEnd) {
      setShowRoundEnd(false);
      return true;
    }
    if (showGameEnd) {
      setShowGameEnd(false);
      return true;
    }
    if (view === 'game') {
      if (latestGameStateRef.current) {
        SaveManager.saveActiveGame(latestGameStateRef.current);
        setActiveGame(latestGameStateRef.current);
      }
      setView('menu');
      return true;
    }
    if (view === 'multiplayer_lobby' || view === 'multiplayer_game') {
      handleLeaveMultiplayerRoom();
      return true;
    }
    return false;
  };

  const hasOpenOverlay =
    view !== 'menu' ||
    showCloudSyncModal ||
    showTournamentModal ||
    showShopModal ||
    showSettings ||
    showStats ||
    showRules ||
    showTutorial ||
    showDeckPoster ||
    showMultiplayerModal ||
    showTable34PlayersModal ||
    showNewGameModeModal ||
    showRoundEnd ||
    showGameEnd;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (hasOpenOverlay && !window.history.state?.escaleraOverlay) {
      window.history.pushState({ escaleraOverlay: true }, '');
    }
  }, [hasOpenOverlay]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const onPopState = () => {
      const handled = handleBackNavigationRef.current();
      if (handled) {
        // Keep user inside the SPA cleanly when closing overlays
        window.history.pushState({ escaleraOverlay: false }, '');
      }
    };
    window.addEventListener('popstate', onPopState);

    // Check startup URL query param for room invite (?sala=ABCDE)
    const initialCode = extractRoomCodeFromUrl(window.location.href);
    if (initialCode) {
      setDeepLinkRoomCode(initialCode);
      setShowMultiplayerModal(true);
      try {
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete('sala');
        cleanUrl.searchParams.delete('room');
        window.history.replaceState(window.history.state, '', cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
      } catch {
        // ignore URL cleanup errors
      }
    }

    // Native Capacitor Android hardware back button & deep-link listeners
    let backListener: { remove: () => Promise<void> } | undefined;
    let urlListener: { remove: () => Promise<void> } | undefined;

    if (Capacitor.isNativePlatform()) {
      void CapacitorApp.addListener('backButton', () => {
        const handled = handleBackNavigationRef.current();
        if (!handled) {
          void CapacitorApp.exitApp();
        }
      })
        .then((handle) => {
          backListener = handle;
        })
        .catch(() => {});

      void CapacitorApp.addListener('appUrlOpen', ({ url }) => {
        const code = extractRoomCodeFromUrl(url);
        if (code) {
          setDeepLinkRoomCode(code);
          setShowMultiplayerModal(true);
        }
      })
        .then((handle) => {
          urlListener = handle;
        })
        .catch(() => {});
    }

    return () => {
      window.removeEventListener('popstate', onPopState);
      void backListener?.remove?.().catch(() => {});
      void urlListener?.remove?.().catch(() => {});
    };
  }, []);

  return (
    <div className="w-full h-screen h-[100dvh] max-h-[100dvh] overflow-hidden bg-stone-950 font-sans text-stone-100 select-none">
      <OfflineIndicator />
      {/* 1. Main Menu View */}
      {view === 'menu' && (
        <MainMenu
          hasActiveGame={!!activeGame}
          activeGame={activeGame}
          onResumeGame={resumeActiveGame}
          onNewGame={() => setShowNewGameModeModal(true)}
          onOpenTable34Players={() => setShowTable34PlayersModal(true)}
          onOpenMultiplayer={() => setShowMultiplayerModal(true)}
          savedRoomCode={savedRoomBanner?.roomCode || null}
          onOpenTournament={() => setShowTournamentModal(true)}
          onOpenShop={() => setShowShopModal(true)}
          coins={stats.coins ?? 0}
          onOpenTutorial={() => setShowTutorial(true)}
          onOpenRules={() => setShowRules(true)}
          onOpenStats={() => setShowStats(true)}
          onOpenSettings={() => setShowSettings(true)}
          onOpenDeckPoster={() => setShowDeckPoster(true)}
          onOpenCloudSync={() => setShowCloudSyncModal(true)}
        />
      )}

      {/* 2. Single Player Game Board View (vs AI) */}
      {view === 'game' && (
        <GameBoard
          roundNumber={roundNumber}
          objective={getRoundObjective(roundNumber)}
          playerHand={playerHand}
          aiHand={aiHand}
          deck={deck}
          discardPile={discardPile}
          tableCombinations={tableCombinations}
          playerScore={playerScore}
          aiScore={aiScore}
          gameMode={gameMode}
          dealAnimKey={dealAnimKey}
          playerCount={playerCount}
          opponents={opponents}
          currentTurn={currentTurn}
          turnStep={turnStep}
          hasDrawnThisTurn={hasDrawnThisTurn}
          playerHasMelded={playerHasMelded}
          aiHasMelded={aiHasMelded}
          selectedCardIds={selectedCardIds}
          settings={settings}
          isAIThinking={isAIThinking}
          isRoundOver={Boolean(
            latestRoundResult ||
              playerHand.length === 0 ||
              (playerCount > 2
                ? opponents.some((o) => o.hand && o.hand.length === 0)
                : aiHand.length === 0)
          )}
          latestRoundResult={latestRoundResult}
          roundHistory={roundScoresHistory}
          onNextRound={handleNextRound}
          onShowRoundEnd={() => setShowRoundEnd(true)}
          onSelectCard={handleSelectCard}
          onReorderHand={handleReorderPlayerHand}
          onDrawDeck={handlePlayerDrawDeck}
          onDrawDiscard={handlePlayerDrawDiscard}
          onMeldObjective={handleConfirmMelds}
          onClearSelection={() => setSelectedCardIds([])}
          onDiscardSelected={handlePlayerDiscardSelected}
          onDiscardCardById={handlePlayerDiscardCardById}
          onAddCardToCombination={handleAddCardToCombination}
          onSortHand={handleSortHand}
          onOpenRules={() => setShowRules(true)}
          onOpenTutorial={() => setShowTutorial(true)}
          onOpenSettings={() => setShowSettings(true)}
          onOpenDeckPoster={() => setShowDeckPoster(true)}
          onRestartRound={restartCurrentRound}
          onToggleSound={handleToggleSound}
          onExitToMenu={() => {
            if (latestGameStateRef.current) {
              SaveManager.saveActiveGame(latestGameStateRef.current);
              setActiveGame(latestGameStateRef.current);
            }
            setView('menu');
          }}
        />
      )}

      {/* 3. Multiplayer Online Lobby View */}
      {view === 'multiplayer_lobby' && multiplayerRoom && (
        <Suspense fallback={<div className="w-full h-full bg-[#121417]" />}>
          <MultiplayerLobby
            roomState={multiplayerRoom}
            myPlayerId={myPlayerId}
            onStartGame={handleMultiplayerStartGame}
            onLeaveRoom={handleLeaveMultiplayerRoom}
          />
        </Suspense>
      )}

      {/* 4. Multiplayer Online Active Game View */}
      {view === 'multiplayer_game' && multiplayerRoom && (
        <Suspense fallback={<div className="w-full h-full bg-[#121417]" />}>
          <MultiplayerGameBoard
            roomState={multiplayerRoom}
            myPlayerId={myPlayerId}
            myHand={myMultiplayerHand}
            settings={settings}
            onReorderHand={handleReorderMultiplayerHand}
            onDrawCard={handleMultiplayerDraw}
            onPlayMeld={handleMultiplayerPlayMeld}
            onAddToMeld={handleMultiplayerAddToMeld}
            onDiscardCard={handleMultiplayerDiscard}
            onNextRound={handleMultiplayerNextRound}
            onRematch={handleMultiplayerRematch}
            onSendReaction={handleMultiplayerSendReaction}
            onOpenSettings={() => setShowSettings(true)}
            onLeaveRoom={handleLeaveMultiplayerRoom}
            error={multiplayerError}
          />
        </Suspense>
      )}

      {/* Modals & Dialogs (lazy-loaded on demand to keep initial bundle lean) */}
      {showMultiplayerModal && (
        <Suspense fallback={null}>
          <MultiplayerModal
            isOpen={showMultiplayerModal}
            onClose={() => {
              setShowMultiplayerModal(false);
              setDeepLinkRoomCode(null);
            }}
            onCreateRoom={handleCreateMultiplayerRoom}
            onJoinRoom={handleJoinMultiplayerRoom}
            onQuickMatch={handleQuickMatch}
            savedRoom={savedRoomBanner}
            onResumeSavedRoom={handleResumeSavedRoom}
            onDiscardSavedRoom={handleDiscardSavedRoom}
            isLoading={multiplayerLoading}
            error={multiplayerError}
            initialRoomCode={deepLinkRoomCode}
          />
        </Suspense>
      )}

      {showDeckPoster && (
        <Suspense fallback={null}>
          <DeckPosterModal isOpen={showDeckPoster} onClose={() => setShowDeckPoster(false)} />
        </Suspense>
      )}

      {showRules && (
        <Suspense fallback={null}>
          <RulesModal isOpen={showRules} onClose={() => setShowRules(false)} />
        </Suspense>
      )}

      {showTutorial && (
        <Suspense fallback={null}>
          <TutorialModal isOpen={showTutorial} onClose={() => setShowTutorial(false)} />
        </Suspense>
      )}

      {showStats && (
        <Suspense fallback={null}>
          <StatsModal
            isOpen={showStats}
            onClose={() => setShowStats(false)}
            roundHistory={roundScoresHistory}
            onStatsUpdated={(updated) => setStats(updated)}
          />
        </Suspense>
      )}

      {showSettings && (
        <Suspense fallback={null}>
          <SettingsModal
            isOpen={showSettings}
            onClose={() => setShowSettings(false)}
            settings={settings}
            onSettingsChange={(newSettings) => setSettings(newSettings)}
            onOpenCloudSync={() => {
              setShowSettings(false);
              setShowCloudSyncModal(true);
            }}
            currentStats={stats}
          />
        </Suspense>
      )}

      {showNewGameModeModal && (
        <Suspense fallback={null}>
          <NewGameModeModal
            isOpen={showNewGameModeModal}
            onClose={() => setShowNewGameModeModal(false)}
            onSelectMode={(mode, selectedCount) => {
              setShowNewGameModeModal(false);
              startNewGame(mode, selectedCount);
            }}
          />
        </Suspense>
      )}

      {showTable34PlayersModal && (
        <Suspense fallback={null}>
          <Table34PlayersModal
            isOpen={showTable34PlayersModal}
            onClose={() => setShowTable34PlayersModal(false)}
            onStartGame={(selectedCount, selectedMode, selectedDifficulty) => {
              setShowTable34PlayersModal(false);
              startNewGame(selectedMode, selectedCount, selectedDifficulty);
            }}
          />
        </Suspense>
      )}

      {showCloudSyncModal && (
        <Suspense fallback={null}>
          <CloudSyncModal
            isOpen={showCloudSyncModal}
            onClose={() => setShowCloudSyncModal(false)}
            currentStats={stats}
            currentSettings={settings}
            activeGame={activeGame}
            onStatsLoaded={(loadedStats) => {
              const mergedItems = Array.from(
                new Set([
                  ...(stats.purchasedItems || []),
                  ...(loadedStats.purchasedItems || []),
                ])
              );
              const mergedStats: GameStats = {
                ...loadedStats,
                coins: Math.max(stats.coins ?? 0, loadedStats.coins ?? 0),
                purchasedItems: mergedItems,
              };
              setStats(mergedStats);
              SaveManager.saveStats(mergedStats);
            }}
            onSettingsLoaded={(loadedSettings) => {
              const merged = { ...settings, ...loadedSettings };
              setSettings(merged);
              SaveManager.saveSettings(merged);
            }}
            onActiveGameLoaded={(loadedGame) => {
              setActiveGame(loadedGame);
              SaveManager.saveActiveGame(loadedGame);
            }}
          />
        </Suspense>
      )}

      {showTournamentModal && (
        <Suspense fallback={null}>
          <TournamentModal
            isOpen={showTournamentModal}
            onClose={() => setShowTournamentModal(false)}
            stats={stats}
            settings={settings}
            onStartTournamentMatch={() => {
              setShowTournamentModal(false);
              startNewGame('desafio_tiempo', 2, 'hard');
            }}
          />
        </Suspense>
      )}

      {showShopModal && (
        <Suspense fallback={null}>
          <ShopModal
            isOpen={showShopModal}
            onClose={() => setShowShopModal(false)}
            stats={stats}
            settings={settings}
            onStatsUpdated={(nextStats) => {
              setStats(nextStats);
              if (auth.currentUser) {
                void saveStatsToCloud(nextStats).catch(() => {});
              }
            }}
            onSettingsUpdated={(nextSettings) => setSettings(nextSettings)}
          />
        </Suspense>
      )}

      {latestRoundResult && showRoundEnd && (
        <Suspense fallback={null}>
          <RoundEndModal
            isOpen={showRoundEnd}
            roundResult={latestRoundResult}
            onNextRound={handleNextRound}
            onInspectTable={() => setShowRoundEnd(false)}
          />
        </Suspense>
      )}

      {showGameEnd && (
        <Suspense fallback={null}>
          <GameEndModal
            isOpen={showGameEnd}
            playerTotalScore={playerScore}
            aiTotalScore={aiScore}
            roundHistory={roundScoresHistory}
            aiDifficulty={settings.aiDifficulty}
            roundNumber={roundNumber}
            coinsEarned={lastMatchCoinsEarned}
            onNewGame={() => {
              setShowGameEnd(false);
              setShowNewGameModeModal(true);
            }}
            onGoToMenu={() => {
              setShowGameEnd(false);
              setView('menu');
            }}
            onOpenStats={() => {
              setShowGameEnd(false);
              setShowStats(true);
            }}
          />
        </Suspense>
      )}

      {/* Sparkling Particle Celebration Overlay */}
      <SparkleCelebration />

      {/* Achievement Unlocked Toast Notification */}
      <AchievementNotification
        achievement={activeAchievement}
        onDismiss={() => setActiveAchievement(null)}
      />
    </div>
  );
}
