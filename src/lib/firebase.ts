import { initializeApp } from 'firebase/app';
import { Capacitor } from '@capacitor/core';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithCredential,
  signInWithPopup,
  signOut as fbSignOut,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  doc,
  getDoc,
  getDocs,
  setDoc,
  collection,
  query,
  orderBy,
  limit,
  getDocFromServer,
  Firestore,
} from 'firebase/firestore';
import defaultFirebaseConfig from '../../firebase-applet-config.json';
import { GameStats, GameSettings, ActiveGameState } from '../types';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || defaultFirebaseConfig.apiKey,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || defaultFirebaseConfig.authDomain,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || defaultFirebaseConfig.projectId,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || defaultFirebaseConfig.storageBucket,
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || defaultFirebaseConfig.messagingSenderId,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || defaultFirebaseConfig.appId,
  firestoreDatabaseId:
    import.meta.env.VITE_FIREBASE_DATABASE_ID || defaultFirebaseConfig.firestoreDatabaseId,
};

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export const app = initializeApp(firebaseConfig);

function createPersistentDb(): Firestore {
  try {
    return initializeFirestore(
      app,
      {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = createPersistentDb();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
    },
    operationType,
    path,
  };
  console.error(
    'Cloud sync error:',
    JSON.stringify({ operationType, path: path || 'unknown', error: errInfo.error })
  );
  throw new Error(JSON.stringify(errInfo));
}

// Test initial connection as required by skill
export async function testFirestoreConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    // Expected to fail permission or offline if not logged in, but tests reachability
    return false;
  }
}

// Cloud Auth Actions
export async function loginWithGoogle(): Promise<User | null> {
  try {
    if (Capacitor.isNativePlatform()) {
      const nativeResult = await FirebaseAuthentication.signInWithGoogle();
      const idToken = nativeResult.credential?.idToken;
      if (!idToken) {
        throw new Error(
          'No se recibió el token de Google. Verifica google-services.json y la huella SHA-1 en Firebase Console.'
        );
      }
      const credential = GoogleAuthProvider.credential(idToken);
      const userCredential = await signInWithCredential(auth, credential);
      return userCredential.user;
    }

    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error) {
    console.error('Google Login Error:', error);
    throw error;
  }
}

export async function logoutFirebase(): Promise<void> {
  try {
    if (Capacitor.isNativePlatform()) {
      await FirebaseAuthentication.signOut().catch(() => {});
    }
    await fbSignOut(auth);
  } catch (error) {
    console.error('Logout Error:', error);
    throw error;
  }
}

let lastSavedStatsSig = '';
let lastSavedProfileSig = '';
let lastSavedGameSig = '';

// Cloud Persistence Helpers
export async function saveStatsToCloud(stats: GameStats, settings?: GameSettings): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;

  const statsPayload = {
    userId: user.uid,
    gamesPlayed: stats.gamesPlayed,
    wins: stats.wins,
    losses: stats.losses,
    ties: stats.ties,
    bestScore: stats.bestScore,
    totalPlayerScore: stats.totalPlayerScore,
    totalAIScore: stats.totalAIScore,
    gamesCompleted: stats.gamesCompleted,
    sequencesCompleted: stats.sequencesCompleted,
    unlockedAchievements: stats.unlockedAchievements || [],
    coins: Math.max(0, Math.min(10000000, Math.floor(stats.coins ?? 0))),
    purchasedItems: Array.isArray(stats.purchasedItems)
      ? Array.from(new Set(stats.purchasedItems)).slice(0, 300)
      : [],
  };
  const statsSig = JSON.stringify(statsPayload);

  const path = `users/${user.uid}/stats/main`;
  try {
    if (statsSig !== lastSavedStatsSig) {
      await setDoc(doc(db, 'users', user.uid, 'stats', 'main'), {
        ...statsPayload,
        updatedAt: new Date().toISOString(),
      });
      lastSavedStatsSig = statsSig;
    }

    if (settings) {
      const profilePayload = {
        userId: user.uid,
        displayName: settings.playerName || user.displayName || 'Jugador',
        avatarId: settings.playerAvatar || 'gaucho',
        cardBackSkin: settings.cardBackSkin || 'sol_de_mayo',
        tableFeltTheme: settings.tableFeltTheme || 'verde_esmeralda',
      };
      const profileSig = JSON.stringify(profilePayload);
      if (profileSig !== lastSavedProfileSig) {
        await setDoc(doc(db, 'users', user.uid, 'profile', 'main'), {
          ...profilePayload,
          updatedAt: new Date().toISOString(),
        });
        lastSavedProfileSig = profileSig;
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadStatsFromCloud(): Promise<{ stats: GameStats | null; profile: Partial<GameSettings> | null }> {
  const user = auth.currentUser;
  if (!user) return { stats: null, profile: null };

  const statsPath = `users/${user.uid}/stats/main`;
  let stats: GameStats | null = null;
  let profile: Partial<GameSettings> | null = null;

  try {
    const statsSnap = await getDoc(doc(db, 'users', user.uid, 'stats', 'main'));
    if (statsSnap.exists()) {
      const data = statsSnap.data();
      stats = {
        gamesPlayed: data.gamesPlayed ?? 0,
        wins: data.wins ?? 0,
        losses: data.losses ?? 0,
        ties: data.ties ?? 0,
        bestScore: data.bestScore ?? null,
        totalPlayerScore: data.totalPlayerScore ?? 0,
        totalAIScore: data.totalAIScore ?? 0,
        gamesCompleted: data.gamesCompleted ?? 0,
        sequencesCompleted: data.sequencesCompleted ?? 0,
        unlockedAchievements: data.unlockedAchievements ?? [],
        coins: typeof data.coins === 'number' ? Math.max(0, Math.floor(data.coins)) : 0,
        purchasedItems: Array.isArray(data.purchasedItems) ? data.purchasedItems : [],
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, statsPath);
  }

  const profilePath = `users/${user.uid}/profile/main`;
  try {
    const profileSnap = await getDoc(doc(db, 'users', user.uid, 'profile', 'main'));
    if (profileSnap.exists()) {
      const pData = profileSnap.data();
      profile = {
        playerName: pData.displayName,
        playerAvatar: pData.avatarId,
        cardBackSkin: pData.cardBackSkin,
        tableFeltTheme: pData.tableFeltTheme,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  return { stats, profile };
}

export async function saveActiveGameToCloud(gameState: ActiveGameState | null): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;

  const path = `users/${user.uid}/cloudSave/active`;
  try {
    if (!gameState) {
      if (lastSavedGameSig === '__EMPTY__') return;
      await setDoc(doc(db, 'users', user.uid, 'cloudSave', 'active'), {
        userId: user.uid,
        gameStateJson: '',
        roundNumber: 0,
        updatedAt: new Date().toISOString(),
      });
      lastSavedGameSig = '__EMPTY__';
      return;
    }

    const payload = JSON.stringify(gameState);
    if (payload === lastSavedGameSig) return;
    await setDoc(doc(db, 'users', user.uid, 'cloudSave', 'active'), {
      userId: user.uid,
      gameStateJson: payload,
      roundNumber: gameState.roundNumber,
      gameMode: gameState.gameMode || 'clasico',
      updatedAt: new Date().toISOString(),
    });
    lastSavedGameSig = payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadActiveGameFromCloud(): Promise<ActiveGameState | null> {
  const user = auth.currentUser;
  if (!user) return null;

  const path = `users/${user.uid}/cloudSave/active`;
  try {
    const snap = await getDoc(doc(db, 'users', user.uid, 'cloudSave', 'active'));
    if (snap.exists()) {
      const data = snap.data();
      if (data.gameStateJson && data.gameStateJson.length > 5) {
        return JSON.parse(data.gameStateJson) as ActiveGameState;
      }
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export interface TournamentEntry {
  userId: string;
  displayName: string;
  avatarId: string;
  wins: number;
  gamesPlayed: number;
  bestScore: number;
  ratingPoints: number;
  seasonId?: string;
  updatedAt: string;
}

export function getCurrentSeasonId(now = new Date()): string {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getDaysUntilSeasonReset(now = new Date()): number {
  const day = now.getUTCDay(); // 0 = Sun, 1 = Mon ...
  const daysLeft = day === 0 ? 1 : 8 - day;
  return daysLeft;
}

export function computeTournamentRating(stats: GameStats): number {
  const wins = Math.max(0, Math.floor(stats.wins || 0));
  const played = Math.max(wins, Math.floor(stats.gamesPlayed || 0));
  const bestBonus =
    stats.bestScore !== null && Number.isFinite(stats.bestScore)
      ? Math.max(0, 200 - Math.max(0, Math.round(stats.bestScore)))
      : 0;
  return Math.min(1000000, wins * 120 + played * 15 + bestBonus);
}

export async function loadTournamentLeaderboard(maxEntries = 50): Promise<TournamentEntry[]> {
  const safeLimit = Math.max(1, Math.min(50, Math.floor(maxEntries)));
  const path = 'tournament';
  try {
    const q = query(
      collection(db, path),
      orderBy('ratingPoints', 'desc'),
      limit(safeLimit)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        userId: String(data.userId || d.id),
        displayName: String(data.displayName || 'Jugador').slice(0, 40),
        avatarId: String(data.avatarId || 'gaucho').slice(0, 30),
        wins: Number(data.wins ?? 0),
        gamesPlayed: Number(data.gamesPlayed ?? 0),
        bestScore: Number(data.bestScore ?? 0),
        ratingPoints: Number(data.ratingPoints ?? 0),
        seasonId: typeof data.seasonId === 'string' ? data.seasonId.slice(0, 16) : undefined,
        updatedAt: String(data.updatedAt || ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function publishTournamentScore(
  stats: GameStats,
  settings?: GameSettings
): Promise<TournamentEntry | null> {
  const user = auth.currentUser;
  if (!user) return null;

  const wins = Math.max(0, Math.min(100000, Math.floor(stats.wins || 0)));
  const gamesPlayed = Math.max(wins, Math.min(100000, Math.floor(stats.gamesPlayed || 0)));
  const bestScore =
    stats.bestScore !== null && Number.isFinite(stats.bestScore)
      ? Math.max(0, Math.min(5000, Math.round(stats.bestScore)))
      : 0;
  const rawName = (settings?.playerName || user.displayName || 'Jugador').trim();
  const displayName = (rawName.length > 0 ? rawName : 'Jugador').slice(0, 40);
  const avatarId = (settings?.playerAvatar || 'gaucho').trim().slice(0, 30) || 'gaucho';

  const entry: TournamentEntry = {
    userId: user.uid,
    displayName,
    avatarId,
    wins,
    gamesPlayed,
    bestScore,
    ratingPoints: computeTournamentRating({ ...stats, wins, gamesPlayed, bestScore }),
    seasonId: getCurrentSeasonId(),
    updatedAt: new Date().toISOString(),
  };

  const path = `tournament/${user.uid}`;
  try {
    await setDoc(doc(db, 'tournament', user.uid), entry);
    return entry;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
