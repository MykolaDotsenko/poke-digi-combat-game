import type { TuneId } from './audio/tunes';
import type { SagaId } from './audio/sagas';
import type { Ground } from './sim/hazard';

/** Every arena by name. A new one is a line here and a file in render/lands that draws it. */
export interface Arena {
  name: string;
  /** danger at the edges */ ground?: Ground;
  /** theme from audio/score.ts */ tune: TuneId;
  /** long songs that also belong here: fights take turns between them and the theme */ songs: readonly SagaId[];
  /** nobody comes here by chance: it opens once this chapter of the tale has been told */ deep?: string;
  /** how much the place echoes */ echo: number;
}
export const ARENAS = {
  temple: { name: 'Храм', tune: 'temple', songs: ['twelve', 'thunder'], echo: 0.3 },
  meadow: { name: 'Луки', tune: 'meadow', songs: ['thaw', 'solstice'], echo: 0.13 },
  underice: { name: 'Спідлід', tune: 'underice', songs: ['mist', 'stones'], echo: 0.5 },
  forge: { name: 'Тераси', tune: 'forge', songs: ['thunder', 'highland'], echo: 0.22, ground: 'forge' },
  mere: { name: 'Плесо', tune: 'mere', songs: ['solstice', 'mist'], echo: 0.34, ground: 'mere' },
  rift: { name: 'Розлом', tune: 'rift', songs: ['riders', 'stones'], echo: 0.42, ground: 'rift' },
  steppe: { name: 'Степ', tune: 'steppe', songs: ['riders', 'winds'], echo: 0.1 },
  forest: { name: 'Ліс', tune: 'forest', songs: ['highland', 'winds'], echo: 0.28 },
  bridge: { name: 'Калинів міст', tune: 'bridge', songs: ['solstice', 'thunder'], echo: 0.2 },
  nava: { name: 'Нава', tune: 'nava', songs: ['stones', 'twelve'], echo: 0.46 },
  vyrii: { name: 'Вирій', tune: 'vyrii', songs: ['twelve', 'thaw'], echo: 0.18 },
  lukomore: { name: 'Лукомор’я', tune: 'lukomore', songs: ['twelve', 'thaw'], echo: 0.16 },
  heart: { name: 'Осердя', tune: 'heart', songs: ['thunder'], echo: 0.62, deep: 'below' },
  mezha: { name: 'Межа', tune: 'mezha', songs: ['twelve', 'thunder'], echo: 0.38, deep: 'nenaid' },
  kapyshche: { name: 'Капище', tune: 'kapyshche', songs: ['twelve', 'riders'], echo: 0.2, deep: 'shrine' },
} as const satisfies Record<string, Arena>;
export type Place = keyof typeof ARENAS;
/** What the story has changed in the arenas for good: the sixth stone of the shrine is no longer empty. */
export const kept = { owl: false };
/** Where a film may be shot: the arenas, and the first sea with the Oak, where nobody ever fights. */
export type Locale = Place | 'saga';
export const PLACES = Object.keys(ARENAS) as Place[];
/** The arenas a fight may be drawn to at random. */
export const COMMON = PLACES.filter((p) => !(ARENAS[p] as Arena).deep);
export const groundOf = (p: Place): Ground | undefined => (ARENAS[p] as Arena).ground;
