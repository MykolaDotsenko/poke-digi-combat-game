import { HIP, SPECIALS, m, type Beast } from '../beast';

/** Ice crane: the longest reach of all and the patience to use it; nothing quick at close quarters. */
export const tykhovii: Beast = {
  name: 'Тиховій', whom: 'Тиховія', title: 'Крижаний журавель', color: '#8fd8ff', home: 'mere', splinter: true,
  /** speed, strength, toughness out of ten */
  stats: [7, 7, 6],
  emblem: '<path fill="currentColor" d="M8 2c5 1 9 4 11 8 6-3 13 0 15 6l12 6-13 1c-1 5-5 8-8 11-3 4-3 8 0 12H11c-3-7-1-13 4-18 3-3 4-6 3-9C12 19 7 16 4 11l9 2C10 10 8 6 8 2zM26 13a2.600 2.600 0 1 0 .01 0z" fill-rule="evenodd"/>',
  hint: 'Тиховій б’ється інакше: його удари вкривають суперника інеєм, і після третього важкий удар приморожує до підлоги. Таємним прийомом він завмирає і карає того, хто вдарить. А якщо тримати стрибок, він планерує.',
  sculpt: { body: 'tykhovii', nano: 'tykhovii3', cub: 'viiko' },

  // ---- how it fights ----
  def: {
    id: 'tykhovii', kin: 'crane', element: 'frost', hp: 980, walk: 50, back: 50, dash: 132, jump: 182, jumpX: 56, gravity: 9, glide: 46, width: 640, height: 2550,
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
  strings: [
    { name: 'Перший лід', keys: ['H', 'H', 'H'], moves: ['heavy', 'wing', 'pierce'] },
    { name: 'Злет', keys: ['L', 'H', 'H'], moves: ['light', 'step', 'lift'] },
    { name: 'Метелиця', keys: ['L', 'L', 'H', 'H'], moves: ['light', 'light2', 'step', 'whirl'] },
    { name: 'Тонка крига', keys: ['H', 'L', 'H'], moves: ['heavy', 'scrape', 'crown'] },
    { name: 'Коло на воді', keys: ['dL', 'L', 'H'], moves: ['low', 'scrape', 'whirl'] },
  ],
  great: { super: 'Сім подихів!', comet: 'Білий дощ!' }, last: 'Тиша', habits: { super: 2700, keep: 34 },
  /** Claws in the shoulders, three beats of the wings, a turn in the air, and the lake comes up. */
  grab: {
    path: [{ t: 0, d: 0, y: HIP, a: 0, own: HIP + 150 }, { t: 9, d: 800, y: 1120, a: -8, own: 1180 }, { t: 20, d: 560, y: 2100, a: 22, own: 2500 }, { t: 31, d: 420, y: 2900, a: 120, own: 3500 }, { t: 37, d: 520, y: 2300, a: 172, own: 3000 }, { t: 43, d: 700, y: 420, a: 182, own: 1500 }],
    score: { end: 43, blows: [{ t: 43, damage: 118, heavy: true, at: 300 }] },
  },
  /** The lake freezes and nothing moves. One pass, one crack after another, and the ice lets go. */
  finale: { end: 124, blows: [{ t: 66, damage: 44, heavy: true, at: 1400 }, { t: 88, damage: 9, at: 1500 }, { t: 98, damage: 9, at: 900 }, { t: 106, damage: 9, at: 1300 }, { t: 112, damage: 9, at: 600 }, { t: 124, damage: 108, heavy: true, at: 1100 }] },

  // ---- who it is ----
  dex: {
    home: 'Плесо. Озеро там не тане, а в кожному шарі льоду лежить чийсь день.',
    mind: 'Спокійний, уважний, трохи іронічний. Каже правду, але завжди запізно.',
    habit: 'Спить на одній нозі. Перед ударом завмирає на один подих, і чужинці приймають його за статую.',
    stages: [
      { name: 'Війко', when: 'Пташеня. Ковзає, падає і щоразу вдає, що так і хотів.' },
      { name: 'Тиховій', when: 'Дорослішає, коли вперше виходить на тонкий лід заради чужої біди.' },
      { name: 'Криговій', when: 'Ядро прокидається: наномашини складають кожне пір’я в рухоме крижане лезо. Тримається десять секунд.' },
      { name: 'Світовій', when: 'Ядро сяє на повну: крила світанку над ним і дзеркало неба під ногами.' },
    ],
  },
  vow: '«Послухай спершу тишу»',
  road: [
    { title: 'Відбиток на льоду', say: 'Озеро показує тобі ту ніч знову. Цього разу відбиток виходить назовні й стає в стійку.', foe: 'echo', level: 0, place: 'mere', wins: 1 },
    { title: 'Та, що боїться грому', say: 'Зівра не чекає, доки ти договориш. Вона ніколи не чекає.', foe: 'zivra', level: 0, place: 'meadow' },
    { title: 'Той, що нікуди не квапиться', say: 'Кордрак дихає на лід, і лід темніє. «Ти щось знаєш», каже він. «Кажи або бийся».', foe: 'kordrak', level: 1, place: 'temple', rule: 'Шкала обох росте вдвічі швидше', both: { charge: 100 }, wins: 1 },
    { title: 'Панцир мережі', say: 'Стара погодна мережа викувала вартового, щоб ніхто не дійшов до третього уламка. Він не знімає броні.', foe: 'echo', level: 1, place: 'temple', name: 'Вартовий мережі', rule: 'Суперник весь бій у нанотехнологічній формі', mods: { fixed: 1, hp: -12 } },
    { title: 'Правда', say: '«То весь цей час їх було три?» Зівра питає тихо, і це страшніше за грім.', foe: 'zivra', level: 2, place: 'forge', rule: 'Зівра б’ється на повну силу', mods: { hp: -18, power: -16 } },
    { title: 'Серце Розлому', say: 'З тріщини виходить те, чим ти став би, якби промовчав і далі: лід, у якому вже нічого не лишилося.', foe: 'echo', level: 2, place: 'rift', name: 'Порожнє Дзеркало', rule: 'Божественна форма до кінця бою', mods: { fixed: 2, hp: 0, power: -22 } },
  ],
  ending: 'Тиховій кладе свій уламок між двома половинками. Їх завжди було три. «Я мав сказати раніше», зізнається він, і вперше це не запізно.',
};
