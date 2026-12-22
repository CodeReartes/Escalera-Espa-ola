export interface PlayerAvatarConfig {
  id: string;
  name: string;
  emoji: string;
  description: string;
  gradient: string;
  borderColor: string;
}

export const PLAYER_AVATARS: PlayerAvatarConfig[] = [
  {
    id: 'gaucho',
    name: 'El Gaucho',
    emoji: '🤠',
    description: 'Tradición y destreza criolla',
    gradient: 'from-[#854d0e] via-[#b45309] to-[#78350f]',
    borderColor: 'border-amber-300',
  },
  {
    id: 'king',
    name: 'El Rey',
    emoji: '👑',
    description: 'Soberano de las Copas',
    gradient: 'from-[#b45309] via-[#f59e0b] to-[#78350f]',
    borderColor: 'border-yellow-200',
  },
  {
    id: 'caballero',
    name: 'El Caballero',
    emoji: '🎩',
    description: 'Elegancia y estrategia refinada',
    gradient: 'from-[#1e293b] via-[#334155] to-[#0f172a]',
    borderColor: 'border-slate-300',
  },
  {
    id: 'campeon',
    name: 'El León',
    emoji: '🦁',
    description: 'Espíritu indomable de victoria',
    gradient: 'from-[#c2410c] via-[#ea580c] to-[#9a3412]',
    borderColor: 'border-orange-300',
  },
  {
    id: 'aguila',
    name: 'El Águila',
    emoji: '🦅',
    description: 'Visión táctica y rapidez',
    gradient: 'from-[#0369a1] via-[#0284c7] to-[#075985]',
    borderColor: 'border-cyan-300',
  },
  {
    id: 'trasgu',
    name: 'El Comodín',
    emoji: '🃏',
    description: 'Astucia y giros inesperados',
    gradient: 'from-[#7e22ce] via-[#9333ea] to-[#581c87]',
    borderColor: 'border-fuchsia-300',
  },
  {
    id: 'espadachin',
    name: 'Espadachín',
    emoji: '⚔️',
    description: 'Maestro de las Espadas',
    gradient: 'from-[#047857] via-[#10b981] to-[#064e3b]',
    borderColor: 'border-emerald-300',
  },
  {
    id: 'reina',
    name: 'La Reina',
    emoji: '🌸',
    description: 'Majestad de las barajas',
    gradient: 'from-[#be185d] via-[#db2777] to-[#831843]',
    borderColor: 'border-pink-300',
  },
  {
    id: 'guardian',
    name: 'El Guardián',
    emoji: '🛡️',
    description: 'Defensa inquebrantable',
    gradient: 'from-[#854d0e] via-[#ca8a04] to-[#54380e]',
    borderColor: 'border-amber-200',
  },
  {
    id: 'astro',
    name: 'El Astro',
    emoji: '🌟',
    description: 'Resplandor del Sol de Mayo',
    gradient: 'from-[#ca8a04] via-[#eab308] to-[#854d0e]',
    borderColor: 'border-yellow-100',
  },
];

export function getAvatarById(id: string): PlayerAvatarConfig {
  return PLAYER_AVATARS.find((a) => a.id === id) || PLAYER_AVATARS[0];
}
