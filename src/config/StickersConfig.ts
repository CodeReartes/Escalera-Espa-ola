import { GameStats } from '../types';

export interface GameSticker {
  id: string;
  label: string;
  emoji: string;
  imageUrl: string;
  description: string;
  /** undefined or 0 = gratis incluido; > 0 = canjeable en la Tienda */
  price?: number;
}

export function getStickerShopItemId(stickerId: string): string {
  return `sticker:${stickerId}`;
}

/**
 * 10 stickers gratis incluidos (5 originales + 5 nuevos) + 21 stickers canjeables en la Tienda.
 * Si más adelante querés reemplazar alguno por tu propia foto, basta cambiar imageUrl.
 */
export const GAME_STICKERS: GameSticker[] = [
  // ── 10 GRATIS INCLUIDOS ──
  {
    id: 'mate',
    label: '¡Bien ahí!',
    emoji: '🧉',
    imageUrl: '/stickers/sticker_mate.webp',
    description: 'Mate aprobando una buena jugada',
  },
  {
    id: 'fuego',
    label: '¡Qué jugada!',
    emoji: '🔥',
    imageUrl: '/stickers/sticker_fuego.webp',
    description: 'Oro encendido para celebrar',
  },
  {
    id: 'risa',
    label: '¡Ja ja!',
    emoji: '😂',
    imageUrl: '/stickers/sticker_risa.webp',
    description: 'Comodín pícaro riéndose',
  },
  {
    id: 'uf',
    label: '¡Uf, qué cerca!',
    emoji: '😅',
    imageUrl: '/stickers/sticker_uf.webp',
    description: 'Gaucho sorprendido con las cartas',
  },
  {
    id: 'corona',
    label: '¡Campeón!',
    emoji: '👑',
    imageUrl: '/stickers/sticker_corona.webp',
    description: 'Corona dorada de victoria',
  },
  {
    id: 'as_oros',
    label: '¡As de Oros!',
    emoji: '🪙',
    imageUrl: '/stickers/sticker_as_oros.webp',
    description: 'Medalla dorada brillante de triunfo',
  },
  {
    id: 'bravo',
    label: '¡Bravo!',
    emoji: '👏',
    imageUrl: '/stickers/sticker_bravo.webp',
    description: 'Aplausos para una gran bajada',
  },
  {
    id: 'pensando',
    label: 'Hmm...',
    emoji: '🤔',
    imageUrl: '/stickers/sticker_pensando.webp',
    description: 'Búho gaucho analizando la jugada',
  },
  {
    id: 'suerte',
    label: '¡Suerte!',
    emoji: '🍀',
    imageUrl: '/stickers/sticker_suerte.webp',
    description: 'Trébol de cuatro hojas con lazo dorado',
  },
  {
    id: 'choca',
    label: '¡Chócala!',
    emoji: '🤜',
    imageUrl: '/stickers/sticker_choca.webp',
    description: 'Saludo de puños entre rivales',
  },

  // ── 21 CANJEABLES EN LA TIENDA ──
  {
    id: 'copa_real',
    label: '¡Salud!',
    emoji: '🏆',
    imageUrl: '/stickers/sticker_copa_real.webp',
    description: 'Cáliz dorado de Copas rebosante',
    price: 80,
  },
  {
    id: 'termo_mate',
    label: '¿Un mate?',
    emoji: '🧉',
    imageUrl: '/stickers/sticker_termo_mate.webp',
    description: 'Termo cebando un buen mate caliente',
    price: 90,
  },
  {
    id: 'empanada',
    label: '¡Qué rico!',
    emoji: '🥟',
    imageUrl: '/stickers/sticker_empanada.webp',
    description: 'Empanada feliz con repulgue criollo',
    price: 90,
  },
  {
    id: 'bombo',
    label: '¡Dale ritmo!',
    emoji: '🥁',
    imageUrl: '/stickers/sticker_bombo.webp',
    description: 'Bombo legüero marcando el paso',
    price: 110,
  },
  {
    id: 'bandera_sol',
    label: '¡Vamos!',
    emoji: '🇦🇷',
    imageUrl: '/stickers/sticker_bandera_sol.webp',
    description: 'Cinta celeste y blanca con el Sol de Mayo',
    price: 120,
  },
  {
    id: 'espada_epica',
    label: '¡Zas!',
    emoji: '⚔️',
    imageUrl: '/stickers/sticker_espada_epica.webp',
    description: 'Tajo brillante del palo de Espadas',
    price: 120,
  },
  {
    id: 'basto_poder',
    label: '¡Toma!',
    emoji: '🌿',
    imageUrl: '/stickers/sticker_basto_poder.webp',
    description: 'Basto con aura dorada y hojas verdes',
    price: 120,
  },
  {
    id: 'sota_guino',
    label: '¡Ojo!',
    emoji: '😉',
    imageUrl: '/stickers/sticker_sota_guino.webp',
    description: 'Guiño cómplice en medio de la mano',
    price: 130,
  },
  {
    id: 'reloj_corre',
    label: '¡Dale que se va!',
    emoji: '⏰',
    imageUrl: '/stickers/sticker_reloj_corre.webp',
    description: 'Despertador sonando a todo vapor',
    price: 130,
  },
  {
    id: 'ojos_abiertos',
    label: '¡No te creo!',
    emoji: '😱',
    imageUrl: '/stickers/sticker_ojos_abiertos.webp',
    description: 'Sorpresa total al ver sus cartas',
    price: 140,
  },
  {
    id: 'dormido',
    label: 'Zzz...',
    emoji: '😴',
    imageUrl: '/stickers/sticker_dormido.webp',
    description: 'Carpincho tranquilo con boina esperando',
    price: 150,
  },
  {
    id: 'aprobado',
    label: '¡Impecable!',
    emoji: '👍',
    imageUrl: '/stickers/sticker_aprobado.webp',
    description: 'Copa dorada con pulgar arriba',
    price: 150,
  },
  {
    id: 'corazon_rojo',
    label: '¡Grande!',
    emoji: '❤️',
    imageUrl: '/stickers/sticker_corazon_rojo.webp',
    description: 'Corazón rubí con filigrana dorada',
    price: 160,
  },
  {
    id: 'cohete',
    label: '¡A volar!',
    emoji: '🚀',
    imageUrl: '/stickers/sticker_cohete.webp',
    description: 'Despegue hacia la victoria',
    price: 170,
  },
  {
    id: 'rayo_dorado',
    label: '¡Relámpago!',
    emoji: '⚡',
    imageUrl: '/stickers/sticker_rayo_dorado.webp',
    description: 'Jugada rápida como un rayo',
    price: 180,
  },
  {
    id: 'rey_lentes',
    label: '¡Crack!',
    emoji: '😎',
    imageUrl: '/stickers/sticker_rey_lentes.webp',
    description: 'Rey con lentes oscuros y estilo',
    price: 190,
  },
  {
    id: 'sol_guino',
    label: '¡Buen día!',
    emoji: '🌞',
    imageUrl: '/stickers/sticker_sol_guino.webp',
    description: 'Sol de Mayo guiñando con buena onda',
    price: 200,
  },
  {
    id: 'llave_oro',
    label: '¡Cerré!',
    emoji: '🔒',
    imageUrl: '/stickers/sticker_llave_oro.webp',
    description: 'Candado de oro al cerrar la ronda',
    price: 210,
  },
  {
    id: 'diamante',
    label: '¡Joya!',
    emoji: '💎',
    imageUrl: '/stickers/sticker_diamante.webp',
    description: 'Diamante turquesa de lujo',
    price: 220,
  },
  {
    id: 'diablito',
    label: '¡Pícaro!',
    emoji: '😈',
    imageUrl: '/stickers/sticker_diablito.webp',
    description: 'Bufón travieso guardando un comodín',
    price: 230,
  },
  {
    id: 'trofeo_oro',
    label: '¡Invencible!',
    emoji: '🏅',
    imageUrl: '/stickers/sticker_trofeo_oro.webp',
    description: 'Trofeo rebosante de monedas y fiesta',
    price: 250,
  },
];

export const FREE_STICKERS: GameSticker[] = GAME_STICKERS.filter((s) => !s.price);
export const SHOP_STICKERS: GameSticker[] = GAME_STICKERS.filter((s) => (s.price ?? 0) > 0);

export function getStickerById(id?: string): GameSticker | undefined {
  if (!id) return undefined;
  return GAME_STICKERS.find((s) => s.id === id);
}

export function isStickerUnlocked(
  stats: Pick<GameStats, 'purchasedItems'> | undefined,
  sticker: GameSticker
): boolean {
  if (!sticker.price) return true;
  return Boolean(stats?.purchasedItems?.includes(getStickerShopItemId(sticker.id)));
}

export function getUnlockedStickers(
  stats: Pick<GameStats, 'purchasedItems'> | undefined
): GameSticker[] {
  return GAME_STICKERS.filter((s) => isStickerUnlocked(stats, s));
}
