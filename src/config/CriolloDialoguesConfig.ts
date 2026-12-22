export type DialogueTrigger =
  | 'match_start'
  | 'draw_discard'
  | 'player_discard_high'
  | 'player_meld'
  | 'near_end'
  | 'ai_win'
  | 'ai_lose'
  | 'time_warning'
  | 'sudden_death_danger';

export const CRIOLLO_DIALOGUES: Record<DialogueTrigger, string[]> = {
  match_start: [
    '¡Que sean buenas cartas y mejor juego!',
    'Barajá con fe, que la suerte es loca.',
    'A ver qué flor de juego nos toca en esta mano...',
    '¡Atento al palo que manda en la mesa!',
    'Mano a mano y sin ventaja, ¡vamos a ver!',
  ],
  draw_discard: [
    '¡Me vino como anillo al dedo!',
    '¡Mire lo que tiró, mi amigo! Muchas gracias.',
    '¡De acá no se escapa nadie, me llevo esto!',
    'Usted descartó justo la que estaba esperando...',
    '¡Apa! Esta carta me calza justo en la bajada.',
  ],
  player_discard_high: [
    '¡Upa, tiraste pesado! As o Rey peligroso...',
    'Veo que te querés sacar los puntos gordos de encima.',
    '¡Tirando las figuras! Te veo apurado, che.',
    'Un Rey al tacho... se ve que no te servía.',
  ],
  player_meld: [
    '¡Buena bajada! Se te armó lindo el juego.',
    '¡Qué combinación metiste! Ahora se puso seria la cosa.',
    '¡Linda escalera! Me voy a tener que apurar.',
    '¡Esa bajada dolió! Ya casi estás listo.',
  ],
  near_end: [
    '¡Atención que esto se corta!',
    '¡A cortar se ha dicho! Quedan poquitas.',
    '¡No te descuides que en la próxima me voy!',
    '¡Ojo al piojo que ya tengo una sola carta!',
  ],
  ai_win: [
    '¡A cortar se ha dicho! ¡Mano mía!',
    '¡Puntos para la casa! Qué linda mano ligué.',
    '¡A anotarse los porotos, mi amigo!',
    '¡Juego cerrado! Esta vuelta no se te dio.',
  ],
  ai_lose: [
    '¡Uff, me comí una barbaridad de puntos!',
    '¡Me dejaste colgado con las figuras en la mano!',
    '¡Qué bien jugaste! Revancha te voy a pedir.',
    '¡Maldición de los comodines, no me salió una!',
  ],
  time_warning: [
    '¡Se te va el reloj, che! ¡Apurá el descarte!',
    '¡Tic-tac, tic-tac! ¡No te duermas en los laureles!',
    '¡Se te acaba el tiempo, decidite!',
  ],
  sudden_death_danger: [
    '¡Cuidado que estás raspando los 100 puntos!',
    '¡Muerte súbita al acecho, un mal descarte y chau!',
    '¡La soga al cuello! No te podés comer ni un punto más.',
  ],
};

export function getRandomDialogue(trigger: DialogueTrigger): string {
  const list = CRIOLLO_DIALOGUES[trigger];
  if (!list || list.length === 0) return '¡A jugar!';
  const index = Math.floor(Math.random() * list.length);
  return list[index];
}
