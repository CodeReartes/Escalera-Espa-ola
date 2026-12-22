/**
 * Card Asset Identifier Definition and Mapping
 * 
 * Strict separation:
 * 1. GAME LOGIC: Card models, validation, score calculation, rounds
 * 2. VISUAL ASSETS: 50 independent image assets identified as:
 *    - oros_1 ... oros_12
 *    - bastos_1 ... bastos_12
 *    - espadas_1 ... espadas_12
 *    - copas_1 ... copas_12
 *    - comodin_1, comodin_2
 *    - card_back (card reverse)
 * 3. INTERFACE: Renders the exact corresponding asset based on the ID.
 */

import { Card, Suit } from '../types';
import oros1Asset from './images/oros_1_royal_v6_1797174400000.webp';
import oros2Asset from './images/oros_2_royal_final_1797175400000.webp';
import oros3Asset from './images/oros_3_royal_final_1797175400000.webp';
import oros4Asset from './images/oros_4_royal_final_1797175400000.webp';
import oros5Asset from './images/oros_5_royal_final_1797175400000.webp';
import oros6Asset from './images/oros_6_royal_final_1797175400000.webp';
import oros7Asset from './images/oros_7_royal_final_1797175400000.webp';
import oros8Asset from './images/oros_8_royal_final_1797175400000.webp';
import oros9Asset from './images/oros_9_royal_final_1797175400000.webp';
import oros10Asset from './images/oros_10_royal_gold_1797179200000.webp';
import oros11Asset from './images/oros_11_royal_gold_1797179200000.webp';
import oros12Asset from './images/oros_12_royal_gold_1797179200000.webp';
import bastos1Asset from './images/bastos_1_as_1789055307216.webp';
import bastos2Asset from './images/bastos_2_fiel_1789055871771.webp';
import bastos3Asset from './images/bastos_3_marco2v3_1797180300000.webp';
import bastos4Asset from './images/bastos_4_marco2v3_1797180300000.webp';
import bastos5Asset from './images/bastos_5_marco2v2_1797180200000.webp';
import bastos6Asset from './images/bastos_6_marco2v2_1797180200000.webp';
import bastos7Asset from './images/bastos_7_marco2v5_1797180500000.webp';
import bastos8Asset from './images/bastos_8_marco2v2_1797180200000.webp';
import bastos9Asset from './images/bastos_9_marco2v2_1797180200000.webp';
import bastos10Asset from './images/bastos_10_marco2v2_1797180200000.webp';
import bastos11Asset from './images/bastos_11_marco2v2_1797180200000.webp';
import bastos12Asset from './images/bastos_12_marco2v2_1797180200000.webp';
import copas1Asset from './images/copas_1_marco8_1797182000000.webp';
import copas2Asset from './images/copas_2_marco8_1797182000000.webp';
import copas3Asset from './images/copas_3_marco8_1797182000000.webp';
import copas4Asset from './images/copas_4_marco8_1797182000000.webp';
import copas5Asset from './images/copas_5_marco8_1797182000000.webp';
import copas6Asset from './images/copas_6_marco8_1797182000000.webp';
import copas7Asset from './images/copas_7_royal_v2.webp';
import copas8Asset from './images/copas_8_royal_v2.webp';
import copas9Asset from './images/copas_9_royal_v2.webp';
import copas10Asset from './images/copas_10_marco8_1797182000000.webp';
import copas11Asset from './images/copas_11_marco8_1797182000000.webp';
import copas12Asset from './images/copas_12_rey_1789001020153.webp';
import espadas1Asset from './images/espadas_1_as_1789002485685.webp';
import espadas2Asset from './images/espadas_2_marco1v2_1797181200000.webp';
import espadas3Asset from './images/espadas_3_marco1_1797181100000.webp';
import espadas4Asset from './images/espadas_4_marco1v2_1797181200000.webp';
import espadas5Asset from './images/espadas_5_marco1v2_1797181200000.webp';
import espadas6Asset from './images/espadas_6_marco1v2_1797181200000.webp';
import espadas7Asset from './images/espadas_7_marco1v2_1797181200000.webp';
import espadas8Asset from './images/espadas_8_marco1_1797181100000.webp';
import espadas9Asset from './images/espadas_9_marco1_1797181100000.webp';
import espadas10Asset from './images/espadas_10_marco1_1797181100000.webp';
import espadas11Asset from './images/espadas_11_marco1v3_1797181300000.webp';
import espadas12Asset from './images/espadas_12_rey_1789055131469.webp';
import comodinAsset from './images/comodin_joker_master_1789089629070.webp';
import royalCardBackAsset from './images/card_back_sol_de_mayo_1797351316895.webp';

export type CardAssetId =
  | 'oros_1' | 'oros_2' | 'oros_3' | 'oros_4' | 'oros_5' | 'oros_6'
  | 'oros_7' | 'oros_8' | 'oros_9' | 'oros_10' | 'oros_11' | 'oros_12'
  | 'bastos_1' | 'bastos_2' | 'bastos_3' | 'bastos_4' | 'bastos_5' | 'bastos_6'
  | 'bastos_7' | 'bastos_8' | 'bastos_9' | 'bastos_10' | 'bastos_11' | 'bastos_12'
  | 'espadas_1' | 'espadas_2' | 'espadas_3' | 'espadas_4' | 'espadas_5' | 'espadas_6'
  | 'espadas_7' | 'espadas_8' | 'espadas_9' | 'espadas_10' | 'espadas_11' | 'espadas_12'
  | 'copas_1' | 'copas_2' | 'copas_3' | 'copas_4' | 'copas_5' | 'copas_6'
  | 'copas_7' | 'copas_8' | 'copas_9' | 'copas_10' | 'copas_11' | 'copas_12'
  | 'comodin_1' | 'comodin_2'
  | 'card_back';

/**
 * Maps any Card object or suit/value combo to its exact unique asset ID.
 * Example: suit='oros', value=8 -> 'oros_8'
 */
export function getCardAssetId(card: Card | { suit: Suit; value: number; isJoker?: boolean; jokerIndex?: number }): CardAssetId {
  if (card.isJoker || card.suit === 'comodin') {
    const jokerIdx = card.jokerIndex === 2 ? 2 : 1;
    return `comodin_${jokerIdx}` as CardAssetId;
  }
  return `${card.suit}_${card.value}` as CardAssetId;
}

/**
 * Registry of external/custom image URLs for the 50 card assets.
 * When individual image files (.png, .webp, .jpg, .svg) are provided,
 * their paths or URLs are mapped directly here.
 */
export const CARD_IMAGE_REGISTRY: Record<CardAssetId, string | null> = {
  // OROS (1 al 12)
  oros_1: oros1Asset,
  oros_2: oros2Asset,
  oros_3: oros3Asset,
  oros_4: oros4Asset,
  oros_5: oros5Asset,
  oros_6: oros6Asset,
  oros_7: oros7Asset,
  oros_8: oros8Asset,
  oros_9: oros9Asset,
  oros_10: oros10Asset,
  oros_11: oros11Asset,
  oros_12: oros12Asset,

  // BASTOS (1 al 12)
  bastos_1: bastos1Asset,
  bastos_2: bastos2Asset,
  bastos_3: bastos3Asset,
  bastos_4: bastos4Asset,
  bastos_5: bastos5Asset,
  bastos_6: bastos6Asset,
  bastos_7: bastos7Asset,
  bastos_8: bastos8Asset,
  bastos_9: bastos9Asset,
  bastos_10: bastos10Asset,
  bastos_11: bastos11Asset,
  bastos_12: bastos12Asset,

  // ESPADAS (1 al 12)
  espadas_1: espadas1Asset,
  espadas_2: espadas2Asset,
  espadas_3: espadas3Asset,
  espadas_4: espadas4Asset,
  espadas_5: espadas5Asset,
  espadas_6: espadas6Asset,
  espadas_7: espadas7Asset,
  espadas_8: espadas8Asset,
  espadas_9: espadas9Asset,
  espadas_10: espadas10Asset,
  espadas_11: espadas11Asset,
  espadas_12: espadas12Asset,

  // COPAS (1 al 12)
  copas_1: copas1Asset,
  copas_2: copas2Asset,
  copas_3: copas3Asset,
  copas_4: copas4Asset,
  copas_5: copas5Asset,
  copas_6: copas6Asset,
  copas_7: copas7Asset,
  copas_8: copas8Asset,
  copas_9: copas9Asset,
  copas_10: copas10Asset,
  copas_11: copas11Asset,
  copas_12: copas12Asset,

  // COMODINES (1 y 2)
  comodin_1: comodinAsset,
  comodin_2: comodinAsset,

  // REVERSO
  card_back: royalCardBackAsset,
};

/**
 * Helper to register or override image assets dynamically.
 */
export function registerCardImage(assetId: CardAssetId, imageUrl: string) {
  CARD_IMAGE_REGISTRY[assetId] = imageUrl;
}

/**
 * Helper to bulk register images.
 */
export function registerCardImages(assets: Partial<Record<CardAssetId, string>>) {
  Object.assign(CARD_IMAGE_REGISTRY, assets);
}

/**
 * Returns the resolved image URL for a given card asset ID, if one has been registered.
 */
export function getCardImageUrl(assetId: CardAssetId): string | null {
  return CARD_IMAGE_REGISTRY[assetId] || null;
}

// In-memory cache of preloaded Image objects to guarantee smooth rendering
const PRELOADED_IMAGE_CACHE = new Map<string, HTMLImageElement>();
let isPreloadStarted = false;

function loadSingleImage(url: string, priority: 'low' | 'high'): Promise<void> {
  if (PRELOADED_IMAGE_CACHE.has(url)) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    if ('fetchPriority' in img) {
      (img as any).fetchPriority = priority;
    }

    const done = () => resolve();
    img.onload = done;
    img.onerror = done;
    img.src = url;
    PRELOADED_IMAGE_CACHE.set(url, img);

    if (img.complete) {
      resolve();
    }
  });
}

/**
 * Prioritizes loading the cards currently visible in hand or on the table.
 */
export function preloadPriorityCards(cards: (Card | { suit: Suit; value: number; isJoker?: boolean; jokerIndex?: number })[]): void {
  if (typeof window === 'undefined' || !cards || cards.length === 0) return;
  const uniqueUrls = new Set<string>();
  for (const card of cards) {
    const url = CARD_IMAGE_REGISTRY[getCardAssetId(card)];
    if (url) uniqueUrls.add(url);
  }
  const backUrl = CARD_IMAGE_REGISTRY.card_back;
  if (backUrl) uniqueUrls.add(backUrl);

  uniqueUrls.forEach((url) => {
    void loadSingleImage(url, 'high');
  });
}

/**
 * Preloads all Spanish card images gently in small batches with low fetch priority
 * so they never starve the menu logo or block UI rendering on mobile networks.
 * Respects Data Saver / 2G connections by loading cards only on demand.
 */
export async function preloadAllCardImages(): Promise<void> {
  if (typeof window === 'undefined') return;
  if (isPreloadStarted) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return;
  }

  const conn = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
  if (conn?.saveData || conn?.effectiveType === '2g' || conn?.effectiveType === 'slow-2g') {
    return;
  }

  isPreloadStarted = true;

  // On Web PWA, wait briefly for the Service Worker precache so images decode straight from Cache Storage (0 duplicate network bytes)
  if ('serviceWorker' in navigator && window.location.protocol.startsWith('http') && window.location.hostname !== 'localhost') {
    await Promise.race([
      navigator.serviceWorker.ready.then(() => undefined).catch(() => undefined),
      new Promise<void>((resolve) => setTimeout(resolve, 1500)),
    ]);
  }

  const urls = Array.from(new Set(Object.values(CARD_IMAGE_REGISTRY).filter(Boolean) as string[]));
  if (urls.length === 0) return;

  const CONCURRENCY = conn?.effectiveType === '3g' ? 2 : 4;
  let index = 0;

  const worker = async () => {
    while (index < urls.length) {
      const currentIdx = index++;
      await loadSingleImage(urls[currentIdx], 'low');
    }
  };

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, urls.length) }, () => worker()));
}

