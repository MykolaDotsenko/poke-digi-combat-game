import type { CharDef, Move } from './types';

const m = (id: string, o: Omit<Move, 'id'>): [string, Move] => [id, { id, ...o }];
const SPECIALS = ['shot', 'rush', 'rise', 'finale'] as const;

export const CHARS: Record<string, CharDef> = {
  /** Fast storm lynx: short reach, long strings, slippery. */
  zivra: {
    id: 'zivra', element: 'storm', hp: 1020, walk: 64, back: 48, dash: 150, jump: 178, jumpX: 62, gravity: 9, width: 620, height: 2150,
    moves: Object.fromEntries([
      m('light', { startup: 4, active: 3, recovery: 7, damage: 35, hitstun: 15, blockstun: 10, push: 30, level: 'mid', box: [200, 1150, 1400, 1750], hitstop: 5, cancel: ['light2', 'heavy', 'low', 'lift', ...SPECIALS] }),
      m('light2', { startup: 4, active: 3, recovery: 10, damage: 42, hitstun: 16, blockstun: 11, push: 34, level: 'mid', box: [200, 1100, 1500, 1750], hitstop: 6, drive: [30, 0], cancel: ['heavy', 'lift', ...SPECIALS] }),
      m('heavy', { startup: 9, active: 4, recovery: 16, damage: 88, hitstun: 21, blockstun: 14, push: 62, level: 'mid', box: [200, 1000, 1800, 1950], hitstop: 10, drive: [34, 0], heavy: true, cancel: SPECIALS }),
      m('low', { startup: 5, active: 3, recovery: 9, damage: 29, hitstun: 14, blockstun: 10, push: 30, level: 'low', box: [200, 0, 1480, 480], hitstop: 5, cancel: ['sweep', 'lift', ...SPECIALS] }),
      m('sweep', { startup: 9, active: 4, recovery: 18, damage: 68, hitstun: 20, blockstun: 13, push: 40, level: 'low', box: [200, 0, 1840, 420], hitstop: 8, knockdown: true, heavy: true, cancel: ['shot'] }),
      m('lift', { startup: 8, active: 4, recovery: 21, damage: 73, hitstun: 30, blockstun: 14, push: 20, level: 'mid', box: [100, 1000, 1350, 2600], hitstop: 11, launch: [34, 196], heavy: true, jumpCancel: true, cancel: ['finale'] }),
      m('airLight', { startup: 4, active: 5, recovery: 9, damage: 37, hitstun: 18, blockstun: 10, push: 30, level: 'high', box: [100, 500, 1380, 1500], hitstop: 6, cancel: ['airHeavy', 'dive'] }),
      m('airHeavy', { startup: 7, active: 5, recovery: 14, damage: 68, hitstun: 22, blockstun: 13, push: 60, level: 'high', box: [100, 300, 1580, 1600], hitstop: 9, heavy: true, cancel: ['dive'] }),
      m('shot', { startup: 12, active: 2, recovery: 20, damage: 64, hitstun: 20, blockstun: 14, push: 46, level: 'mid', box: [0, 0, 0, 0], hitstop: 7, projectile: { speed: 150, y: 1350, r: 260, life: 90 } }),
      m('rush', { startup: 10, active: 10, recovery: 17, damage: 90, hitstun: 24, blockstun: 15, push: 90, level: 'mid', box: [0, 500, 1400, 1800], hitstop: 10, drive: [60, 215], knockdown: true, heavy: true, cancel: ['finale'] }),
      m('rise', { startup: 5, active: 12, recovery: 26, damage: 101, hitstun: 30, blockstun: 16, push: 30, level: 'mid', box: [-200, 600, 1300, 2700], hitstop: 11, launch: [50, 150], rise: 165, drive: [14, 34], invuln: [0, 8], heavy: true, cancel: ['finale'] }),
      m('dive', { startup: 8, active: 40, recovery: 12, damage: 77, hitstun: 24, blockstun: 14, push: 50, level: 'high', box: [-100, -100, 1150, 900], hitstop: 9, drive: [0, 140], rise: -150, heavy: true }),
      m('throw', { startup: 5, active: 2, recovery: 24, damage: 116, hitstun: 30, blockstun: 0, push: 95, level: 'mid', box: [0, 600, 1150, 1700], hitstop: 12, unblockable: true, launch: [95, 105] }),
      m('finale', { startup: 6, active: 48, recovery: 34, damage: 25, hitstun: 26, blockstun: 12, push: 14, level: 'mid', box: [0, 0, 3400, 2700], hitstop: 1, rehit: 5, invuln: [0, 54], heavy: true, launch: [30, 40] }),
    ]),
  },
  /** Heavy ember drake: long arms, armour, few but painful hits. */
  kordrak: {
    id: 'kordrak', element: 'ember', hp: 1020, walk: 44, back: 36, dash: 118, jump: 164, jumpX: 50, gravity: 9, width: 840, height: 2500,
    moves: Object.fromEntries([
      m('light', { startup: 6, active: 3, recovery: 10, damage: 40, hitstun: 17, blockstun: 11, push: 38, level: 'mid', box: [200, 1200, 1740, 1850], hitstop: 6, cancel: ['light2', 'heavy', 'low', 'lift', ...SPECIALS] }),
      m('light2', { startup: 6, active: 3, recovery: 12, damage: 44, hitstun: 18, blockstun: 12, push: 40, level: 'mid', box: [200, 1100, 1800, 1850], hitstop: 7, drive: [26, 0], cancel: ['heavy', 'lift', ...SPECIALS] }),
      m('heavy', { startup: 13, active: 4, recovery: 20, damage: 104, hitstun: 24, blockstun: 16, push: 84, level: 'mid', box: [200, 800, 2140, 2200], hitstop: 13, drive: [28, 0], heavy: true, cancel: SPECIALS }),
      m('low', { startup: 7, active: 3, recovery: 11, damage: 36, hitstun: 16, blockstun: 11, push: 34, level: 'low', box: [200, 0, 1690, 600], hitstop: 6, cancel: ['sweep', 'lift', ...SPECIALS] }),
      m('sweep', { startup: 13, active: 5, recovery: 21, damage: 84, hitstun: 22, blockstun: 15, push: 50, level: 'low', box: [200, 0, 2280, 520], hitstop: 10, knockdown: true, heavy: true, cancel: ['shot'] }),
      m('lift', { startup: 11, active: 5, recovery: 23, damage: 88, hitstun: 30, blockstun: 15, push: 20, level: 'mid', box: [100, 1000, 1650, 2900], hitstop: 13, launch: [32, 184], heavy: true, jumpCancel: true, cancel: ['finale'] }),
      m('airLight', { startup: 6, active: 5, recovery: 10, damage: 44, hitstun: 19, blockstun: 11, push: 34, level: 'high', box: [100, 500, 1580, 1600], hitstop: 7, cancel: ['airHeavy', 'dive'] }),
      m('airHeavy', { startup: 9, active: 6, recovery: 15, damage: 80, hitstun: 24, blockstun: 14, push: 66, level: 'high', box: [0, 200, 1780, 1700], hitstop: 11, heavy: true, cancel: ['dive'] }),
      m('shot', { startup: 17, active: 2, recovery: 23, damage: 82, hitstun: 24, blockstun: 17, push: 64, level: 'mid', box: [0, 0, 0, 0], hitstop: 9, projectile: { speed: 96, y: 1450, r: 380, life: 120 } }),
      m('rush', { startup: 15, active: 14, recovery: 20, damage: 112, hitstun: 26, blockstun: 17, push: 110, level: 'mid', box: [0, 500, 1550, 2200], hitstop: 13, drive: [10, 176], brace: true, launch: [112, 148], heavy: true, armor: true, cancel: ['finale'] }),
      m('rise', { startup: 14, active: 6, recovery: 27, damage: 108, hitstun: 30, blockstun: 16, push: 30, level: 'low', box: [0, 0, 2900, 1100], hitstop: 13, launch: [34, 158], heavy: true, cancel: ['finale'] }),
      m('dive', { startup: 12, active: 50, recovery: 18, damage: 98, hitstun: 26, blockstun: 16, push: 60, level: 'high', box: [-500, -100, 1150, 1100], hitstop: 12, drive: [0, 40], rise: -190, heavy: true }),
      m('throw', { startup: 6, active: 2, recovery: 26, damage: 125, hitstun: 30, blockstun: 0, push: 100, level: 'mid', box: [0, 600, 1330, 1900], hitstop: 14, unblockable: true, launch: [100, 110] }),
      m('finale', { startup: 8, active: 54, recovery: 38, damage: 25, hitstun: 26, blockstun: 12, push: 16, level: 'mid', box: [300, 200, 5200, 2400], hitstop: 1, rehit: 5, invuln: [0, 62], heavy: true, launch: [34, 40] }),
    ]),
  },
};
