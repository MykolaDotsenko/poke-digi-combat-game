import type { GameEvent, World } from './sim/types';

/** Where an event shakes the floor and how hard: the arena answers to it, the picture and the sound alike. A step is .35, a fall .8, the end of a finale 1.6. */
export function weight(w: World, e: GameEvent): [x: number, power: number] {
  switch (e.type) {
    case 'land': {
      const f = w.f[e.by];
      return [f.x, f.move === 'dive' && f.state === 'attack' ? 1 : 0.35];
    }
    case 'fall':
      return [w.f[e.by].x, 0.8];
    case 'laid':
    case 'rung':
    case 'string':
      return [e.x, 1];
    case 'wall':
      return [e.x, 0.8];
    case 'beat':
      return e.id === 'crash' ? [e.x, 1.6] : e.id === 'slam' ? [e.x, 1] : [0, 0];
    case 'hit':
      return e.heavy ? [e.x, 0.6] : [0, 0];
    default:
      return [0, 0];
  }
}
