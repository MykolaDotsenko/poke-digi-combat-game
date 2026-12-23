import type { CharDef, Move } from './types';

const m = (id: string, o: Omit<Move, 'id'>): [string, Move] => [id, { id, ...o }];
const SPECIALS = ['shot', 'rush', 'rise', 'trick', 'finale', 'super'] as const;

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
      m('lift', { startup: 8, active: 4, recovery: 21, damage: 73, hitstun: 30, blockstun: 14, push: 20, level: 'mid', box: [100, 1000, 1350, 2600], hitstop: 11, launch: [34, 196], heavy: true, jumpCancel: true, cancel: ['finale', 'super'] }),
      m('airLight', { startup: 4, active: 5, recovery: 9, damage: 37, hitstun: 18, blockstun: 10, push: 30, level: 'high', box: [100, 500, 1380, 1500], hitstop: 6, cancel: ['airHeavy', 'dive', 'comet'] }),
      m('airHeavy', { startup: 7, active: 5, recovery: 14, damage: 68, hitstun: 22, blockstun: 13, push: 60, level: 'high', box: [100, 300, 1580, 1600], hitstop: 9, heavy: true, cancel: ['dive', 'comet'] }),
      m('shot', { startup: 12, active: 2, recovery: 20, damage: 64, hitstun: 20, blockstun: 14, push: 46, level: 'mid', box: [0, 0, 0, 0], hitstop: 7, projectile: { speed: 150, y: 1350, r: 260, life: 90 } }),
      m('rush', { startup: 10, active: 10, recovery: 17, damage: 90, hitstun: 24, blockstun: 15, push: 90, level: 'mid', box: [0, 500, 1400, 1800], hitstop: 10, drive: [60, 215], knockdown: true, heavy: true, cancel: ['finale', 'super'] }),
      m('rise', { startup: 5, active: 12, recovery: 26, damage: 101, hitstun: 30, blockstun: 16, push: 30, level: 'mid', box: [-200, 600, 1300, 2700], hitstop: 11, launch: [50, 150], rise: 165, drive: [14, 34], invuln: [0, 8], heavy: true, cancel: ['finale', 'super'] }),
      m('dive', { startup: 8, active: 40, recovery: 12, damage: 77, hitstun: 24, blockstun: 14, push: 50, level: 'high', box: [-100, -100, 1150, 900], hitstop: 9, drive: [0, 140], rise: -150, heavy: true }),
      m('throw', { startup: 5, active: 2, recovery: 24, damage: 116, hitstun: 30, blockstun: 0, push: 95, level: 'mid', box: [0, 600, 1150, 1700], hitstop: 12, unblockable: true, launch: [95, 105] }),
      // Moon heel: the only standing blow that a crouching guard does not stop.
      m('crown', { startup: 17, active: 4, recovery: 15, damage: 66, hitstun: 24, blockstun: 12, push: 26, level: 'high', box: [200, 300, 1560, 2300], hitstop: 10, drive: [22, 0], heavy: true, cancel: ['super'] }),
      // Lightning step: she is gone, and then she is behind.
      m('trick', { startup: 11, active: 9, recovery: 19, damage: 54, hitstun: 26, blockstun: 15, push: 12, level: 'mid', box: [-200, 200, 900, 1700], hitstop: 8, drive: [0, 330], pass: true, invuln: [5, 20], heavy: true }),
      // Lynx slide: out of a run, under everything that flies.
      m('lunge', { startup: 7, active: 12, recovery: 15, damage: 62, hitstun: 20, blockstun: 13, push: 46, level: 'low', box: [100, 0, 1350, 480], hitstop: 8, drive: [120, 130], brace: true, flat: true, knockdown: true, heavy: true, cancel: ['super'] }),
      // Blows that live only inside strings (strings.ts): knee, low kick, spinning heel, two claws full of lightning.
      m('knee', { startup: 7, active: 4, recovery: 15, damage: 50, hitstun: 23, blockstun: 12, push: 26, level: 'mid', box: [100, 700, 1420, 1700], hitstop: 7, drive: [78, 30], cancel: SPECIALS }),
      m('flick', { startup: 6, active: 3, recovery: 15, damage: 34, hitstun: 25, blockstun: 11, push: 18, level: 'low', box: [200, 0, 1650, 700], hitstop: 5, drive: [60, 0], cancel: ['sweep', 'super'] }),
      m('hook', { startup: 11, active: 4, recovery: 20, damage: 84, hitstun: 26, blockstun: 14, push: 90, level: 'mid', box: [100, 900, 1850, 2300], hitstop: 13, drive: [62, 20], heavy: true, launch: [96, 118], cancel: ['super'] }),
      m('fang', { startup: 10, active: 4, recovery: 24, damage: 92, hitstun: 28, blockstun: 15, push: 110, level: 'mid', box: [100, 700, 1800, 2000], hitstop: 15, drive: [84, 30], heavy: true, launch: [150, 92] }),
      m('super', { startup: 7, active: 56, recovery: 24, damage: 22, hitstun: 26, blockstun: 13, push: 24, level: 'mid', box: [0, 300, 1750, 2100], hitstop: 3, cost: 500, multi: [7, 7], last: { damage: 104, launch: [64, 172], hitstop: 15, heavy: true }, drive: [190, 24], invuln: [0, 10] }),
      m('comet', { startup: 9, active: 30, recovery: 12, damage: 46, hitstun: 20, blockstun: 12, push: 30, level: 'mid', box: [0, 0, 0, 0], hitstop: 5, cost: 500, volley: [[10, 128, 96], [16, 96, 112], [22, 66, 124], [28, 112, 104], [34, 80, 118]], heavy: true }),
      m('finale', { startup: 6, active: 16, recovery: 38, damage: 14, hitstun: 40, blockstun: 22, push: 60, level: 'mid', box: [0, 200, 1150, 2000], hitstop: 9, drive: [0, 235], brace: true, invuln: [0, 22], heavy: true }),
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
      m('lift', { startup: 11, active: 5, recovery: 23, damage: 88, hitstun: 30, blockstun: 15, push: 20, level: 'mid', box: [100, 1000, 1650, 2900], hitstop: 13, launch: [32, 184], heavy: true, jumpCancel: true, cancel: ['finale', 'super'] }),
      m('airLight', { startup: 6, active: 5, recovery: 10, damage: 44, hitstun: 19, blockstun: 11, push: 34, level: 'high', box: [100, 500, 1580, 1600], hitstop: 7, cancel: ['airHeavy', 'dive', 'comet'] }),
      m('airHeavy', { startup: 9, active: 6, recovery: 15, damage: 80, hitstun: 24, blockstun: 14, push: 66, level: 'high', box: [0, 200, 1780, 1700], hitstop: 11, heavy: true, cancel: ['dive', 'comet'] }),
      m('shot', { startup: 17, active: 2, recovery: 23, damage: 82, hitstun: 24, blockstun: 17, push: 64, level: 'mid', box: [0, 0, 0, 0], hitstop: 9, projectile: { speed: 96, y: 1450, r: 380, life: 120 } }),
      m('rush', { startup: 15, active: 14, recovery: 20, damage: 112, hitstun: 26, blockstun: 17, push: 110, level: 'mid', box: [0, 500, 1550, 2200], hitstop: 13, drive: [10, 176], brace: true, launch: [112, 148], heavy: true, armor: true, cancel: ['finale', 'super'] }),
      m('rise', { startup: 14, active: 6, recovery: 27, damage: 108, hitstun: 30, blockstun: 16, push: 30, level: 'low', box: [0, 0, 2900, 1100], hitstop: 13, launch: [34, 158], heavy: true, cancel: ['finale', 'super'] }),
      m('dive', { startup: 12, active: 50, recovery: 18, damage: 98, hitstun: 26, blockstun: 16, push: 60, level: 'high', box: [-500, -100, 1400, 1100], hitstop: 12, drive: [0, 40], rise: -190, heavy: true }),
      m('throw', { startup: 6, active: 2, recovery: 26, damage: 125, hitstun: 30, blockstun: 0, push: 100, level: 'mid', box: [0, 600, 1330, 1900], hitstop: 14, unblockable: true, launch: [100, 110] }),
      m('crown', { startup: 20, active: 4, recovery: 18, damage: 92, hitstun: 26, blockstun: 14, push: 30, level: 'high', box: [200, 200, 1900, 2700], hitstop: 14, drive: [20, 0], heavy: true, cancel: ['super'] }),
      // Breath of the furnace: a wall of fire at arm's length.
      m('trick', { startup: 12, active: 22, recovery: 18, damage: 31, hitstun: 24, blockstun: 12, push: 22, level: 'mid', box: [500, 500, 2500, 1900], hitstop: 3, multi: [4, 6], last: { damage: 48, knockdown: true, push: 90, hitstop: 9 }, cancel: ['super'] }),
      // Rockfall: the run ends in a shoulder, and the shoulder ends at the wall.
      m('lunge', { startup: 9, active: 9, recovery: 18, damage: 96, hitstun: 26, blockstun: 16, push: 100, level: 'mid', box: [0, 400, 1450, 2100], hitstop: 13, drive: [90, 170], brace: true, launch: [128, 104], heavy: true, cancel: ['super'] }),
      // Blows that live only inside strings: elbow, horns, stamp on the foot, tail at chest height, a palm full of fire.
      m('elbow', { startup: 9, active: 4, recovery: 18, damage: 60, hitstun: 26, blockstun: 14, push: 30, level: 'mid', box: [100, 800, 1600, 2100], hitstop: 9, drive: [74, 24], cancel: SPECIALS }),
      m('butt', { startup: 11, active: 4, recovery: 22, damage: 82, hitstun: 28, blockstun: 15, push: 44, level: 'mid', box: [100, 900, 1650, 2500], hitstop: 13, drive: [70, 20], heavy: true, cancel: ['super'] }),
      m('stamp', { startup: 9, active: 3, recovery: 18, damage: 44, hitstun: 30, blockstun: 13, push: 16, level: 'low', box: [100, 0, 1700, 700], hitstop: 9, drive: [56, 0], cancel: ['sweep', 'super'] }),
      m('tail', { startup: 13, active: 4, recovery: 24, damage: 94, hitstun: 28, blockstun: 16, push: 100, level: 'mid', box: [100, 500, 2300, 1900], hitstop: 15, drive: [30, 0], heavy: true, launch: [118, 104] }),
      m('blast', { startup: 13, active: 4, recovery: 26, damage: 104, hitstun: 30, blockstun: 17, push: 120, level: 'mid', box: [100, 600, 2050, 2200], hitstop: 16, drive: [66, 20], heavy: true, launch: [156, 98] }),
      m('super', { startup: 18, active: 4, recovery: 22, damage: 30, hitstun: 28, blockstun: 14, push: 16, level: 'mid', box: [0, 0, 0, 0], hitstop: 3, cost: 500, projectile: { speed: 104, y: 1350, r: 640, life: 130, hits: 6 }, multi: [6, 7], last: { damage: 118, launch: [74, 160], hitstop: 15 }, invuln: [0, 12], heavy: true }),
      m('comet', { startup: 14, active: 60, recovery: 10, damage: 84, hitstun: 26, blockstun: 16, push: 40, level: 'high', box: [-300, -200, 1300, 1700], hitstop: 10, cost: 500, drive: [0, 62], rise: -250, then: 'crater', invuln: [0, 16], knockdown: true, heavy: true }),
      m('crater', { startup: 1, active: 6, recovery: 30, damage: 92, hitstun: 30, blockstun: 18, push: 60, level: 'low', box: [-2700, 0, 2700, 850], hitstop: 14, launch: [60, 168], heavy: true }),
      m('finale', { startup: 10, active: 20, recovery: 42, damage: 16, hitstun: 40, blockstun: 24, push: 60, level: 'mid', box: [200, 0, 1500, 1500], wave: 190, hitstop: 9, invuln: [0, 30], heavy: true }),
    ]),
  },
  /** Ice crane: the longest reach of all and the patience to use it; nothing quick at close quarters. */
  tykhovii: {
    id: 'tykhovii', element: 'frost', hp: 980, walk: 50, back: 50, dash: 132, jump: 182, jumpX: 56, gravity: 9, glide: 46, width: 640, height: 2550,
    moves: Object.fromEntries([
      m('light', { startup: 6, active: 3, recovery: 10, damage: 34, hitstun: 16, blockstun: 11, push: 40, level: 'mid', box: [200, 1200, 1800, 1850], hitstop: 5, cancel: ['light2', 'heavy', 'low', 'lift', ...SPECIALS] }),
      m('light2', { startup: 6, active: 3, recovery: 12, damage: 40, hitstun: 17, blockstun: 12, push: 42, level: 'mid', box: [200, 1100, 1860, 1850], hitstop: 6, drive: [26, 0], cancel: ['heavy', 'lift', ...SPECIALS] }),
      m('heavy', { startup: 12, active: 4, recovery: 20, damage: 92, hitstun: 23, blockstun: 15, push: 90, level: 'mid', box: [200, 900, 2340, 1950], hitstop: 11, drive: [28, 0], heavy: true, cancel: SPECIALS }),
      m('low', { startup: 7, active: 3, recovery: 11, damage: 31, hitstun: 15, blockstun: 11, push: 36, level: 'low', box: [200, 0, 1800, 520], hitstop: 5, cancel: ['sweep', 'lift', ...SPECIALS] }),
      m('sweep', { startup: 12, active: 4, recovery: 21, damage: 74, hitstun: 22, blockstun: 14, push: 46, level: 'low', box: [200, 0, 2180, 440], hitstop: 9, knockdown: true, heavy: true, cancel: ['shot'] }),
      m('lift', { startup: 10, active: 5, recovery: 23, damage: 78, hitstun: 30, blockstun: 15, push: 20, level: 'mid', box: [100, 1000, 1600, 3000], hitstop: 11, launch: [34, 190], heavy: true, jumpCancel: true, cancel: ['finale', 'super'] }),
      m('airLight', { startup: 5, active: 5, recovery: 10, damage: 38, hitstun: 18, blockstun: 11, push: 34, level: 'high', box: [100, 500, 1620, 1500], hitstop: 6, cancel: ['airHeavy', 'dive', 'comet'] }),
      m('airHeavy', { startup: 8, active: 6, recovery: 15, damage: 72, hitstun: 23, blockstun: 14, push: 64, level: 'high', box: [100, 200, 1880, 1500], hitstop: 10, heavy: true, cancel: ['dive', 'comet'] }),
      // A single feather of ice, flat and fast.
      m('shot', { startup: 14, active: 2, recovery: 22, damage: 58, hitstun: 20, blockstun: 14, push: 52, level: 'mid', box: [0, 0, 0, 0], hitstop: 7, projectile: { speed: 186, y: 1400, r: 200, life: 70 } }),
      // The slide over new ice, the whole neck behind the beak.
      m('rush', { startup: 13, active: 11, recovery: 21, damage: 94, hitstun: 25, blockstun: 16, push: 96, level: 'mid', box: [0, 700, 1750, 1900], hitstop: 12, drive: [24, 206], brace: true, knockdown: true, heavy: true, cancel: ['finale', 'super'] }),
      // A pillar rises where the opponent stood when it was called.
      m('rise', { startup: 21, active: 6, recovery: 23, damage: 86, hitstun: 30, blockstun: 16, push: 24, level: 'mid', box: [-420, 0, 420, 2300], seek: [11, 1100, 4600], hitstop: 11, launch: [12, 178], heavy: true, cancel: ['finale', 'super'] }),
      m('dive', { startup: 9, active: 46, recovery: 14, damage: 80, hitstun: 24, blockstun: 14, push: 54, level: 'high', box: [-100, -100, 1250, 1100], hitstop: 10, drive: [0, 128], rise: -168, heavy: true }),
      m('throw', { startup: 6, active: 2, recovery: 25, damage: 118, hitstun: 30, blockstun: 0, push: 95, level: 'mid', box: [0, 600, 1230, 1800], hitstop: 12, unblockable: true, launch: [95, 105] }),
      // Both wings come down like a closing gate.
      m('crown', { startup: 19, active: 4, recovery: 18, damage: 80, hitstun: 26, blockstun: 13, push: 30, level: 'high', box: [200, 200, 1900, 2700], hitstop: 12, drive: [22, 0], heavy: true, cancel: ['super'] }),
      // Still water: he waits on one leg, and whoever strikes him strikes ice.
      m('trick', { startup: 4, active: 24, recovery: 20, damage: 0, hitstun: 0, blockstun: 0, push: 0, level: 'mid', box: [0, 0, 0, 0], hitstop: 0, mirror: 'reply' }),
      m('reply', { startup: 5, active: 5, recovery: 22, damage: 112, hitstun: 30, blockstun: 16, push: 60, level: 'mid', box: [-300, 300, 2500, 2400], hitstop: 15, launch: [96, 150], invuln: [0, 14], heavy: true, cancel: ['super'] }),
      // Out of the run onto one foot: a long skater's kick.
      m('lunge', { startup: 9, active: 10, recovery: 18, damage: 78, hitstun: 24, blockstun: 15, push: 92, level: 'mid', box: [100, 500, 1900, 1700], hitstop: 11, drive: [100, 150], brace: true, launch: [104, 96], heavy: true, cancel: ['super'] }),
      // Blows that live only inside strings: edge of a wing, a rising step, a scrape along the ice, a full turn with open wings, the beak.
      m('wing', { startup: 10, active: 4, recovery: 21, damage: 68, hitstun: 27, blockstun: 14, push: 34, level: 'mid', box: [100, 900, 2000, 2300], hitstop: 10, drive: [76, 20], heavy: true, cancel: ['super'] }),
      m('step', { startup: 8, active: 4, recovery: 17, damage: 52, hitstun: 25, blockstun: 13, push: 28, level: 'mid', box: [100, 700, 1750, 1900], hitstop: 8, drive: [80, 26], cancel: SPECIALS }),
      m('scrape', { startup: 8, active: 3, recovery: 17, damage: 38, hitstun: 28, blockstun: 12, push: 18, level: 'low', box: [200, 0, 1900, 650], hitstop: 6, drive: [58, 0], cancel: ['sweep', 'super'] }),
      m('whirl', { startup: 12, active: 5, recovery: 23, damage: 86, hitstun: 28, blockstun: 15, push: 100, level: 'mid', box: [-200, 600, 2200, 2100], hitstop: 14, drive: [56, 20], heavy: true, launch: [112, 104] }),
      m('pierce', { startup: 12, active: 4, recovery: 26, damage: 96, hitstun: 30, blockstun: 16, push: 120, level: 'mid', box: [100, 800, 2250, 2100], hitstop: 16, drive: [74, 26], heavy: true, launch: [156, 90] }),
      // Seven breaths, seven stabs, one point.
      m('super', { startup: 9, active: 50, recovery: 24, damage: 20, hitstun: 27, blockstun: 13, push: 22, level: 'mid', box: [0, 700, 2300, 2100], hitstop: 3, cost: 500, multi: [7, 6], last: { damage: 106, launch: [104, 128], hitstop: 16, heavy: true }, drive: [150, 26], invuln: [0, 12] }),
      m('comet', { startup: 10, active: 34, recovery: 12, damage: 36, hitstun: 20, blockstun: 12, push: 26, level: 'mid', box: [0, 0, 0, 0], hitstop: 4, cost: 500, volley: [[11, 52, 122], [16, 124, 108], [21, 82, 122], [26, 146, 98], [31, 102, 116], [36, 66, 124], [41, 118, 110]], heavy: true }),
      m('finale', { startup: 9, active: 18, recovery: 40, damage: 14, hitstun: 40, blockstun: 23, push: 60, level: 'mid', box: [200, 0, 1500, 1500], wave: 200, hitstop: 9, invuln: [0, 27], heavy: true }),
    ]),
  },
};
