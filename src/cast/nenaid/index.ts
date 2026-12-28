import { m, type Beast } from '../beast';
import type { Kid } from '../kid';
import type { CharDef, Move } from '../../sim/types';

/** `quiet` = nothing in it strikes by itself: he draws breath, comes, goes, or cannot get away. */
const quiet = (startup: number, recovery = 1, more: Partial<Move> = {}) => ({
  startup,
  active: 0,
  recovery,
  damage: 0,
  hitstun: 0,
  blockstun: 0,
  push: 0,
  level: 'mid' as const,
  box: [0, 0, 0, 0] as const,
  hitstop: 0,
  ...more,
});
const bite = {
  startup: 40,
  active: 8,
  recovery: 46,
  damage: 78,
  hitstun: 26,
  blockstun: 18,
  push: 88,
  level: 'mid' as const,
  box: [-900, 0, 1250, 1150] as const,
  hitstop: 12,
  heavy: true,
};
const pound = { startup: 60, active: 4, recovery: 40, damage: 92, box: [-880, 0, 880, 1250] as const, hitstop: 14, knockdown: true };
const never = { invuln: [0, 999] as const };
/** What the three heads do. Each blow has a sign long enough to be answered; whose turn it is, and why, is in src/sim/hunger.ts. */
const def: CharDef = {
  id: 'nenaid',
  kin: 'wyrm',
  element: 'void',
  hp: 1500,
  walk: 0,
  back: 0,
  dash: 0,
  jump: 0,
  jumpX: 0,
  gravity: 0,
  width: 1700,
  height: 1600,
  moves: Object.fromEntries([
    m('come', quiet(40, 1, never)),
    m('leave', quiet(38, 1, never)),
    m('lunge', bite),
    m('slam', { ...bite, ...pound }),
    m('stuck', quiet(112, 10)),
    m('sweep', {
      startup: 46,
      active: 62,
      recovery: 52,
      damage: 64,
      hitstun: 26,
      blockstun: 18,
      push: 70,
      level: 'mid',
      box: [-900, 0, 900, 640],
      hitstop: 11,
      knockdown: true,
      heavy: true,
    }),
    // Hush draws everything in that sounds, and gives it back as one scream along the floor.
    m('gasp', { ...bite, startup: 96, active: 3, recovery: 86, damage: 64, box: [-700, -400, 1500, 1500], knockdown: true }),
    // Blank has a long tongue, at the height of a mouth that is about to say its name.
    m('lick', { ...bite, startup: 38, active: 7, recovery: 36, damage: 52, box: [300, 940, 3900, 1340], push: 60, hitstop: 9 }),
    m('gobs', { ...bite, startup: 40, active: 3, recovery: 44, damage: 44, box: [0, 0, 0, 0], push: 40, hitstop: 7 }),
    // Gloom goes for the light; what it has swallowed comes out again, thin as a needle.
    m('dusk', quiet(84, 34)),
    m('ray', {
      startup: 50,
      active: 24,
      recovery: 40,
      damage: 74,
      hitstun: 26,
      blockstun: 18,
      push: 70,
      level: 'mid',
      box: [300, 640, 13000, 1040],
      hitstop: 11,
      heavy: true,
    }),
    // In one harness: two at once, three in a row, and the sea itself.
    m('twin', bite),
    m('triple', quiet(82)),
    m('pound', { ...bite, ...pound, damage: 76 }),
    m('tide', { ...bite, ...never, startup: 44, active: 3, recovery: 96, damage: 66, box: [0, 0, 0, 0], knockdown: true }),
    m('flee', quiet(92, 1, never)),
    m('yank', quiet(150, 12)),
    m('bound', quiet(124, 1, never)),
    m('yield', quiet(120, 1, never)),
  ]),
};
/** What he is when he has nothing left to bite: as large as before, and quiet. */
const calm: CharDef = { ...def, width: 2100, moves: Object.fromEntries([m('unname', quiet(170, 1, never))]) };
const none = { path: [], score: [] } as unknown as Beast['grab'];

/** The serpent of the first sea. He has eaten the sun, the songs and the names, and none of it was what he wanted. */
export const nenaid: Beast = {
  name: 'Ненаїд',
  whom: 'Ненаїда',
  title: 'Змій, що з’їв власне ім’я',
  color: '#9fd8e6',
  home: 'mezha',
  stats: [6, 9, 10],
  emblem:
    '<path fill="none" stroke="currentColor" stroke-width="3.200" stroke-linecap="round" d="M24 44V26M24 36C12 36 9 28 11 17M24 36c12 0 15-8 13-19"/><path fill="currentColor" d="M24 4l5 9-2 13h-6l-2-13zM8 7l7 5-1 9-6-1-3-7zM40 7l-7 5 1 9 6-1 3-7z"/>',
  hint: 'Лускою удар ковзає. Бий, коли шия вже простягнулась, а зуби застрягли в камені.',
  sculpt: { body: 'nenaid', nano: 'nenaid', divine: 'nenaid', cub: 'nenaid' },
  def,
  cub: {
    whom: 'Наїда',
    title: 'Той, хто нарешті наївся',
    stats: [1, 1, 10],
    strings: [],
    great: { super: '', comet: '' },
    def: calm,
    grab: none,
  } as unknown as Kid,
  strings: [],
  great: { super: '', comet: '' },
  last: '',
  grab: none,
  finale: [] as unknown as Beast['finale'],
  dex: {
    home: 'Перше море, під самим Дубом. Звідси до берега не пливуть, а згадують.',
    mind: 'Голодний так давно, що вже не пам’ятає смаку. Три голови сперечаються, чия черга.',
    habit: 'Питає в кожного, хто підійде: «А ти смачний?» І щоразу забуває відповідь.',
    stages: [
      { name: 'Наїд', when: 'Коли відкусив від свого імені два зайві звуки' },
      { name: 'Тиша', when: 'Перша голова. Їсть пісні, тому сама не вміє жодної' },
      { name: 'Безім’я', when: 'Середня голова. Їсть імена й плутає, хто вона' },
      { name: 'Пітьма', when: 'Третя голова. Їла сонце й досі облизується' },
    ],
  },
  banter: {
    meet: {},
    play: {},
    small: ['', ''],
    big: ['', ''],
    past: ['', ''],
    again: { lost: [], won: [], youngLost: '', youngWon: '' },
    between: { behind: [], ahead: [], even: [] },
    young: { behind: [], ahead: [], even: [] },
    win: { over: {}, any: '', small: '', clean: '', close: '', young: [] },
  },
  vow: '«Ще. Ще. Ще»',
  chapters: [],
};
