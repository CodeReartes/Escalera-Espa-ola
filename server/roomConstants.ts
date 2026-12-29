import type { Card } from '../src/types';

export const MIN_ROOM_PLAYERS = 2;
export const MAX_ROOM_PLAYERS = 4;
export const ROOM_TTL_MS = 6 * 60 * 60 * 1000;
export const TURN_TIME_LIMIT_SECONDS = 60;
export const TURN_TIME_LIMIT_MS = TURN_TIME_LIMIT_SECONDS * 1000;

export const QUICK_REACTIONS: Record<string, { emoji: string; label: string; imageUrl?: string }> = {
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

/** Helper to create full 50-card Spanish deck (or multiples for 3-4 players). */
export function createDeck(deckCount = 1): Card[] {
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

export function getCardLabel(card: Card): string {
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

export function generateRoomCode(): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += letters.charAt(Math.floor(Math.random() * letters.length));
  }
  return code;
}
