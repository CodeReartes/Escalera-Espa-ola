export type AmbientType =
  | 'playlist'
  | 'the_last_deal'
  | 'the_velvet_table'
  | 'tradicional'
  | 'tango_salon'
  | 'bossa_club'
  | 'piano_clasico'
  | 'folklore_pena'
  | 'cafe'
  | 'biblioteca'
  | 'viento'
  | 'lluvia';

export interface AmbientSoundscapeConfig {
  id: AmbientType;
  category: 'song' | 'ambient';
  title: string;
  icon: string;
  tag: string;
  description: string;
  gradient: string;
  borderColor: string;
  audioSrc?: string;
}

export const AMBIENT_SOUNDSCAPES: AmbientSoundscapeConfig[] = [
  {
    id: 'playlist',
    category: 'song',
    title: 'Alternar ambas',
    icon: '♪',
    tag: 'Fija',
    description: 'Reproduce The Last Deal y The Velvet Table en bucle continuo.',
    gradient: 'from-amber-700 via-yellow-600 to-stone-900',
    borderColor: 'border-amber-300',
  },
  {
    id: 'the_last_deal',
    category: 'song',
    title: 'The Last Deal',
    icon: '🎺',
    tag: 'Jazz',
    description: 'Trompeta suave, piano eléctrico y escobillas de salón nocturno.',
    gradient: 'from-amber-800 via-stone-900 to-stone-950',
    borderColor: 'border-amber-300',
    audioSrc: '/audio/the-last-deal.mp3',
  },
  {
    id: 'the_velvet_table',
    category: 'song',
    title: 'The Velvet Table',
    icon: '🎻',
    tag: 'Piano',
    description: 'Piano cálido y cuerdas cinematográficas para jugar relajado.',
    gradient: 'from-slate-800 via-stone-900 to-amber-950',
    borderColor: 'border-amber-200',
    audioSrc: '/audio/the-velvet-table.mp3',
  },
  {
    id: 'tradicional',
    category: 'song',
    title: 'Salón de Cartas',
    icon: '♫',
    tag: 'Lounge',
    description: 'Acordes cálidos de salón con piano suave y escobillas sutiles.',
    gradient: 'from-amber-700 via-yellow-600 to-amber-900',
    borderColor: 'border-amber-300',
  },
  {
    id: 'tango_salon',
    category: 'song',
    title: 'Milonga Nocturna',
    icon: '🎻',
    tag: 'Milonga',
    description: 'Ritmo porteño con bordonas marcadas, arpegios y melodía nocturna.',
    gradient: 'from-rose-900 via-amber-900 to-stone-950',
    borderColor: 'border-rose-300',
  },
  {
    id: 'bossa_club',
    category: 'song',
    title: 'Noche de Bossa',
    icon: '🎹',
    tag: 'Bossa',
    description: 'Groove relajado de club con acordes sincopados y bajo acústico.',
    gradient: 'from-teal-800 via-emerald-950 to-slate-900',
    borderColor: 'border-teal-300',
  },
  {
    id: 'piano_clasico',
    category: 'song',
    title: 'Piano del Club',
    icon: '🎼',
    tag: 'Vals',
    description: 'Vals sereno en piano cálido con arpegios suaves para concentrarse.',
    gradient: 'from-indigo-800 via-slate-900 to-stone-950',
    borderColor: 'border-indigo-300',
  },
  {
    id: 'folklore_pena',
    category: 'song',
    title: 'Guitarra de Peña',
    icon: '🎸',
    tag: 'Zamba',
    description: 'Punteo criollo acústico en compás de zamba tranquila.',
    gradient: 'from-amber-800 via-stone-900 to-emerald-950',
    borderColor: 'border-amber-400',
  },
  {
    id: 'cafe',
    category: 'ambient',
    title: 'Café de Bodegón',
    icon: '☕',
    tag: 'Porteño',
    description: 'Bruma cálida de fondo con suaves tintineos de tazas y murmullo lejano.',
    gradient: 'from-amber-900 via-orange-950 to-stone-900',
    borderColor: 'border-amber-400',
  },
  {
    id: 'biblioteca',
    category: 'ambient',
    title: 'Biblioteca y Papel',
    icon: '📚',
    tag: 'Silencio',
    description: 'Atmósfera serena con crujido sutil de hojas de papel y ambiente calmo.',
    gradient: 'from-slate-800 via-emerald-950 to-slate-900',
    borderColor: 'border-emerald-300',
  },
  {
    id: 'viento',
    category: 'ambient',
    title: 'Viento Pampero',
    icon: '🌬️',
    tag: 'Naturaleza',
    description: 'Brisa envolvente de la pampa argentina modulada suavemente.',
    gradient: 'from-cyan-900 via-blue-950 to-slate-900',
    borderColor: 'border-cyan-300',
  },
  {
    id: 'lluvia',
    category: 'ambient',
    title: 'Lluvia en la Galería',
    icon: '🌧️',
    tag: 'Acogedor',
    description: 'Gotas rítmicas de lluvia sobre techos de chapa y ambiente relajante.',
    gradient: 'from-indigo-900 via-slate-900 to-blue-950',
    borderColor: 'border-indigo-300',
  },
];

export function getAmbientConfigById(id?: string): AmbientSoundscapeConfig {
  return AMBIENT_SOUNDSCAPES.find((a) => a.id === id) || AMBIENT_SOUNDSCAPES[0];
}
