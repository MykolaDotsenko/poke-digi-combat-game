import type { TuneId } from './audio/tunes';
import type { Ground } from './sim/hazard';

/** Every arena by name. A new one is a line here and a file in render/lands that draws it. */
export interface Arena {
  name: string;
  /** danger at the edges */ ground?: Ground;
  /** theme from audio/score.ts */ tune: TuneId;
  /** nobody comes here by chance: it opens once this chapter of the tale has been told */ deep?: string;
  /** how much the place echoes */ echo: number;
}
export const ARENAS = {
  temple: { name: 'Храм', tune: 'temple', echo: 0.3 },
  meadow: { name: 'Луки', tune: 'meadow', echo: 0.13 },
  underice: { name: 'Спідлід', tune: 'underice', echo: 0.5 },
  forge: { name: 'Тераси', tune: 'forge', echo: 0.22, ground: 'forge' },
  mere: { name: 'Плесо', tune: 'mere', echo: 0.34, ground: 'mere' },
  rift: { name: 'Розлом', tune: 'rift', echo: 0.42, ground: 'rift' },
  steppe: { name: 'Степ', tune: 'steppe', echo: 0.1 },
  forest: { name: 'Ліс', tune: 'forest', echo: 0.28 },
  bridge: { name: 'Калинів міст', tune: 'bridge', echo: 0.2 },
  nava: { name: 'Нава', tune: 'nava', echo: 0.46 },
  heart: { name: 'Осердя', tune: 'heart', echo: 0.62, deep: 'below' },
  kapyshche: { name: 'Капище', tune: 'kapyshche', echo: 0.2, deep: 'shrine' },
} as const satisfies Record<string, Arena>;
export type Place = keyof typeof ARENAS;
/** What the story has changed in the arenas for good: the sixth stone of the shrine is no longer empty. */
export const kept = { owl: false };
export const PLACES = Object.keys(ARENAS) as Place[];
/** The arenas a fight may be drawn to at random. */
export const COMMON = PLACES.filter((p) => !(ARENAS[p] as Arena).deep);
export const groundOf = (p: Place): Ground | undefined => (ARENAS[p] as Arena).ground;
