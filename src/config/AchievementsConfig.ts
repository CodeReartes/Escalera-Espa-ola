export interface Achievement {
  id: string;
  title: string;
  description: string;
  badgeIcon: string;
  badgeLabel: string;
  category: 'speed' | 'streak' | 'perfection' | 'mastery';
  accentGradient: string;
}

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'lightning_meld',
    title: 'Cierre Relámpago',
    description: 'Cortar con 0 cartas en el primer turno.',
    badgeIcon: '⚡',
    badgeLabel: 'Relámpago',
    category: 'speed',
    accentGradient: 'from-amber-400 via-yellow-500 to-amber-600',
  },
  {
    id: 'streak_3_rounds',
    title: 'Racha Imperial',
    description: 'Ganar 3 rondas consecutivas en una partida.',
    badgeIcon: '🔥',
    badgeLabel: '3 En Racha',
    category: 'streak',
    accentGradient: 'from-orange-500 via-red-500 to-amber-600',
  },
  {
    id: 'zero_points_round',
    title: 'Mano Perfecta',
    description: 'Terminar una ronda con 0 puntos en contra.',
    badgeIcon: '🎯',
    badgeLabel: 'Puntuación 0',
    category: 'perfection',
    accentGradient: 'from-emerald-400 via-teal-500 to-emerald-700',
  },
  {
    id: 'first_win',
    title: 'Primera Victoria',
    description: 'Ganar tu primera partida de 9 rondas.',
    badgeIcon: '🏆',
    badgeLabel: 'Ganador',
    category: 'mastery',
    accentGradient: 'from-yellow-300 via-amber-400 to-amber-600',
  },
  {
    id: 'master_jokers',
    title: 'Maestro del Comodín',
    description: 'Bajar una combinación usando un Comodín.',
    badgeIcon: '🃏',
    badgeLabel: 'Comodín',
    category: 'mastery',
    accentGradient: 'from-purple-400 via-fuchsia-500 to-purple-700',
  },
  {
    id: 'perfect_match',
    title: 'Campeón Invicto',
    description: 'Ganar la partida con menos de 30 puntos totales.',
    badgeIcon: '👑',
    badgeLabel: 'Invicto',
    category: 'perfection',
    accentGradient: 'from-[#fef08a] via-[#f59e0b] to-[#b45309]',
  },
  {
    id: 'escalera_master',
    title: 'Arquitecto de Escaleras',
    description: 'Acumular 10 Escaleras (E) completadas.',
    badgeIcon: '🪜',
    badgeLabel: '10 Escaleras',
    category: 'mastery',
    accentGradient: 'from-cyan-400 via-blue-500 to-indigo-600',
  },
  {
    id: 'triple_es',
    title: 'Leyenda de la Ronda 9',
    description: 'Completar la Ronda 9 (3 Escaleras EEE) en 1.º lugar.',
    badgeIcon: '🌟',
    badgeLabel: 'Ronda 9',
    category: 'mastery',
    accentGradient: 'from-amber-300 via-rose-500 to-purple-600',
  },
];

export function getAchievementById(id: string): Achievement | undefined {
  return ACHIEVEMENTS.find((a) => a.id === id);
}
