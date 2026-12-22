import { GameMode, GameStats } from '../types';

export type ShopCategory = 'skins' | 'felts' | 'avatars' | 'stickers';

export interface ShopItem {
  id: string; // e.g. 'skin:madera_noble', 'felt:azul_imperial', 'avatar:king'
  category: Exclude<ShopCategory, 'stickers'>;
  refId: string;
  name: string;
  description: string;
  price: number;
  icon: string;
  previewColor?: string;
}

export const MATCH_POINT_REWARDS = {
  clasicoWin: 150,
  timedWin: 200,
  suddenDeathWin: 120,
  tie: 60,
  participation: 30,
};

export function calculateMatchReward(
  outcome: 'win' | 'loss' | 'tie',
  gameMode: GameMode
): number {
  if (outcome === 'tie') return MATCH_POINT_REWARDS.tie;
  if (outcome === 'loss') return MATCH_POINT_REWARDS.participation;
  if (gameMode === 'desafio_tiempo') return MATCH_POINT_REWARDS.timedWin;
  if (gameMode === 'muerte_subita') return MATCH_POINT_REWARDS.suddenDeathWin;
  return MATCH_POINT_REWARDS.clasicoWin;
}

export const SHOP_ITEMS: ShopItem[] = [
  // Card back skins
  {
    id: 'skin:madera_noble',
    category: 'skins',
    refId: 'madera_noble',
    name: 'Madera Noble',
    description: 'Vetas de caoba lustrada con fileteado porteño.',
    price: 200,
    icon: '🪵',
    previewColor: '#3a2214',
  },
  {
    id: 'skin:tapete_azul',
    category: 'skins',
    refId: 'tapete_azul',
    name: 'Azul Imperial',
    description: 'Brocado azul noche con laureles plateados.',
    price: 400,
    icon: '🔷',
    previewColor: '#0e2852',
  },
  {
    id: 'skin:rubi_real',
    category: 'skins',
    refId: 'rubi_real',
    name: 'Rubí Real',
    description: 'Terciopelo borgoña con filigranas doradas.',
    price: 700,
    icon: '👑',
    previewColor: '#4c0d1b',
  },

  // Table felt themes
  {
    id: 'felt:azul_imperial',
    category: 'felts',
    refId: 'azul_imperial',
    name: 'Azul Nocturno',
    description: 'Mesa azul profundo estilo salón clásico.',
    price: 250,
    icon: '🔵',
    previewColor: '#161b22',
  },
  {
    id: 'felt:caoba_noble',
    category: 'felts',
    refId: 'caoba_noble',
    name: 'Caoba Porteña',
    description: 'Madera noble estacionada y cálida.',
    price: 350,
    icon: '🟤',
    previewColor: '#1f1a17',
  },
  {
    id: 'felt:borgona_real',
    category: 'felts',
    refId: 'borgona_real',
    name: 'Borgoña Salón',
    description: 'Terciopelo vino tinto elegante.',
    price: 500,
    icon: '🔴',
    previewColor: '#20171a',
  },

  // Avatars
  {
    id: 'avatar:king',
    category: 'avatars',
    refId: 'king',
    name: 'El Rey',
    description: 'Soberano de las Copas.',
    price: 150,
    icon: '👑',
  },
  {
    id: 'avatar:caballero',
    category: 'avatars',
    refId: 'caballero',
    name: 'El Caballero',
    description: 'Elegancia y estrategia refinada.',
    price: 150,
    icon: '🎩',
  },
  {
    id: 'avatar:campeon',
    category: 'avatars',
    refId: 'campeon',
    name: 'El León',
    description: 'Espíritu de victoria en cada ronda.',
    price: 250,
    icon: '🦁',
  },
  {
    id: 'avatar:aguila',
    category: 'avatars',
    refId: 'aguila',
    name: 'El Águila',
    description: 'Visión táctica y rapidez.',
    price: 250,
    icon: '🦅',
  },
  {
    id: 'avatar:trasgu',
    category: 'avatars',
    refId: 'trasgu',
    name: 'El Comodín',
    description: 'Astucia y giros inesperados.',
    price: 300,
    icon: '🃏',
  },
  {
    id: 'avatar:espadachin',
    category: 'avatars',
    refId: 'espadachin',
    name: 'Espadachín',
    description: 'Maestro de las Espadas.',
    price: 300,
    icon: '⚔️',
  },
  {
    id: 'avatar:reina',
    category: 'avatars',
    refId: 'reina',
    name: 'La Reina',
    description: 'Majestad de la baraja.',
    price: 300,
    icon: '🌸',
  },
  {
    id: 'avatar:guardian',
    category: 'avatars',
    refId: 'guardian',
    name: 'El Guardián',
    description: 'Defensa firme hasta el corte.',
    price: 350,
    icon: '🛡️',
  },
  {
    id: 'avatar:astro',
    category: 'avatars',
    refId: 'astro',
    name: 'El Astro',
    description: 'Resplandor del Sol de Mayo.',
    price: 450,
    icon: '🌟',
  },
];

export function isShopItemOwned(stats: GameStats | undefined, itemId: string): boolean {
  if (!stats) return false;
  if (stats.purchasedItems?.includes(itemId)) return true;
  // Preserve legacy win-unlocked card backs automatically
  if (itemId === 'skin:madera_noble' && stats.wins >= 1) return true;
  if (itemId === 'skin:tapete_azul' && stats.wins >= 3) return true;
  if (itemId === 'skin:rubi_real' && stats.wins >= 5) return true;
  return false;
}
