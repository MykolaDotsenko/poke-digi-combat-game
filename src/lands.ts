import type { TuneId } from './audio/tunes';
import type { Ground } from './sim/hazard';

/** Every arena by name. A new one is a line here and a file in render/lands that draws it. */
export interface Arena {
  name: string;
  /** danger at the edges */ ground?: Ground;
  /** theme from audio/score.ts */ tune: TuneId;
  /** how much the place echoes */ echo: number;
}
export const ARENAS = {
  temple: { name: 'Храм', tune: 'temple', echo: 0.3 },
  meadow: { name: 'Луки', tune: 'meadow', echo: 0.13 },
  underice: { name: 'Спідлід', tune: 'underice', echo: 0.5 },
  forge: { name: 'Тераси', tune: 'forge', echo: 0.22, ground: 'forge' },
  mere: { name: 'Плесо', tune: 'mere', echo: 0.34, ground: 'mere' },
  rift: { name: 'Розлом', tune: 'rift', echo: 0.42, ground: 'rift' },
} as const satisfies Record<string, Arena>;
export type Place = keyof typeof ARENAS;
export const PLACES = Object.keys(ARENAS) as Place[];
export const groundOf = (p: Place): Ground | undefined => (ARENAS[p] as Arena).ground;
