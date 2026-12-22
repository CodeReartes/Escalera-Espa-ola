import { CardBackSkin, TableFeltTheme, GameStats } from '../types';

export interface CardSkinConfig {
  id: CardBackSkin;
  name: string;
  tag: string;
  description: string;
  icon: string;
  unlockRequirementText: string;
  requiredWins: number;
  previewGradient: string;
  patternClass: string;
  borderAccent: string;
}

export const CARD_BACK_SKINS: CardSkinConfig[] = [
  {
    id: 'sol_de_mayo',
    name: 'Sol de Mayo',
    tag: 'Clásico',
    description: 'Elegancia patricia con el glorioso Sol de Mayo e hilos de oro.',
    icon: '☀️',
    unlockRequirementText: 'Disponible desde el inicio',
    requiredWins: 0,
    previewGradient: 'from-amber-700 via-yellow-600 to-amber-950',
    patternClass: 'bg-[#521313]',
    borderAccent: 'border-amber-300',
  },
  {
    id: 'madera_noble',
    name: 'Madera Noble',
    tag: 'Porteño',
    description: 'Vetas de caoba lustrada con fileteado porteño tradicional.',
    icon: '🪵',
    unlockRequirementText: 'Gana 1 partida completa',
    requiredWins: 1,
    previewGradient: 'from-amber-900 via-stone-800 to-amber-950',
    patternClass: 'bg-[#2a170d]',
    borderAccent: 'border-amber-400',
  },
  {
    id: 'tapete_azul',
    name: 'Azul Imperial',
    tag: 'Club Social',
    description: 'Brocado azul noche con arabescos de plata y laureles de victoria.',
    icon: '🔷',
    unlockRequirementText: 'Gana 3 partidas completas',
    requiredWins: 3,
    previewGradient: 'from-blue-900 via-indigo-900 to-slate-950',
    patternClass: 'bg-[#081b3b]',
    borderAccent: 'border-cyan-300',
  },
  {
    id: 'rubi_real',
    name: 'Rubí Real',
    tag: 'Gran Maestro',
    description: 'Terciopelo borgoña carmesí con filigranas de oro de 24 quilates.',
    icon: '👑',
    unlockRequirementText: 'Gana 5 partidas completas',
    requiredWins: 5,
    previewGradient: 'from-rose-950 via-red-900 to-stone-950',
    patternClass: 'bg-[#3b0812]',
    borderAccent: 'border-amber-200',
  },
];

export interface TableThemeConfig {
  id: TableFeltTheme;
  name: string;
  tag: string;
  description: string;
  icon: string;
  feltColor: string;
  feltGradient: string;
  borderColor: string;
  ambientGlow: string;
}

export const TABLE_FELT_THEMES: TableThemeConfig[] = [
  {
    id: 'verde_esmeralda',
    name: 'Verde Criollo',
    tag: 'Tradicional',
    description: 'Paño verde esmeralda de los clubes clásicos de cartas.',
    icon: '🟢',
    feltColor: '#0a331c',
    feltGradient: 'bg-radial from-[#0c4023] via-[#072916] to-[#03140a]',
    borderColor: 'border-amber-500/70',
    ambientGlow: 'rgba(16, 185, 129, 0.15)',
  },
  {
    id: 'azul_imperial',
    name: 'Azul Nocturno',
    tag: 'Casino Royale',
    description: 'Tapete azul marino profundo con destellos de zafiro.',
    icon: '🔵',
    feltColor: '#0c2340',
    feltGradient: 'bg-radial from-[#0f3159] via-[#091f38] to-[#040e1a]',
    borderColor: 'border-cyan-400/70',
    ambientGlow: 'rgba(6, 182, 212, 0.15)',
  },
  {
    id: 'caoba_noble',
    name: 'Caoba Porteña',
    tag: 'Bodegón',
    description: 'Mesa de bar y pulpería de madera noble estacionada.',
    icon: '🟤',
    feltColor: '#2b1408',
    feltGradient: 'bg-radial from-[#381b0a] via-[#241106] to-[#120803]',
    borderColor: 'border-amber-400/80',
    ambientGlow: 'rgba(217, 119, 6, 0.15)',
  },
  {
    id: 'borgona_real',
    name: 'Borgoña Salón',
    tag: 'Palacio',
    description: 'Terciopelo rojo vino tinto de alta distinción aristocrática.',
    icon: '🔴',
    feltColor: '#300a12',
    feltGradient: 'bg-radial from-[#450e1a] via-[#2d0911] to-[#140407]',
    borderColor: 'border-rose-400/70',
    ambientGlow: 'rgba(244, 63, 94, 0.15)',
  },
];

export function isSkinUnlocked(skinId: CardBackSkin, stats?: GameStats): boolean {
  const skin = CARD_BACK_SKINS.find((s) => s.id === skinId);
  if (!skin) return true;
  if (skin.requiredWins === 0) return true;
  if (stats?.purchasedItems?.includes(`skin:${skinId}`)) return true;
  return (stats?.wins ?? 0) >= skin.requiredWins;
}

export function getCardSkinConfig(id?: string): CardSkinConfig {
  return CARD_BACK_SKINS.find((s) => s.id === id) || CARD_BACK_SKINS[0];
}

export function getTableThemeConfig(id?: string): TableThemeConfig {
  return TABLE_FELT_THEMES.find((t) => t.id === id) || TABLE_FELT_THEMES[0];
}
