import { HIP, SPECIALS, m, type Beast } from '../beast';

/** Heavy ember drake: long arms, armour, few but painful hits. */
export const kordrak: Beast = {
  name: 'Кордрак', whom: 'Кордрака', title: 'Жаровий ящер', color: '#ff7a22', home: 'forge', splinter: true,
  /** speed, strength, toughness out of ten */
  stats: [5, 9, 8],
  emblem: '<path fill="currentColor" d="M3 8c1 9 6 12 12 12l4-12 5 7 5-7 4 12c6 0 11-3 12-12 2 12-2 18-9 20l-4 12-8 6-8-6-4-12C5 26 1 20 3 8zM15 25l3 5 5 0zM33 25l-3 5-5 0z" fill-rule="evenodd"/>',
  hint: '',
  sculpt: { body: 'kordrak', nano: 'kordrak3', cub: 'zharyk' },

  // ---- how it fights ----
  def: {
    id: 'kordrak', kin: 'drake', element: 'ember', hp: 1020, walk: 44, back: 36, dash: 118, jump: 164, jumpX: 50, gravity: 9, width: 840, height: 2500,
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
  strings: [
    { name: 'Горно', keys: ['H', 'H', 'H'], moves: ['heavy', 'butt', 'blast'] },
    { name: 'Виверження', keys: ['L', 'H', 'H'], moves: ['light', 'elbow', 'lift'] },
    { name: 'Молоти', keys: ['L', 'L', 'H', 'H'], moves: ['light', 'light2', 'elbow', 'butt'] },
    { name: 'Обвал', keys: ['H', 'L', 'H'], moves: ['heavy', 'stamp', 'crown'] },
    { name: 'Корінь гори', keys: ['dL', 'L', 'H'], moves: ['low', 'stamp', 'tail'] },
  ],
  great: { super: 'Мале сонце!', comet: 'Камінь із неба!' }, last: 'Горно світанку!', habits: { super: 3300, far: true, near: true },
  /** Scoop, press overhead, hold for a breath, and down. */
  grab: {
    path: [{ t: 0, d: 0, y: HIP, a: 0, own: HIP }, { t: 9, d: 860, y: 1000, a: 14, own: 860 }, { t: 19, d: 420, y: 2050, a: 64, own: 1080 }, { t: 25, d: -200, y: 2600, a: 92, own: 1130 }, { t: 37, d: -240, y: 2680, a: 90, own: 1150 }, { t: 40, d: 300, y: 2560, a: 88, own: 1080 }, { t: 45, d: 1300, y: 330, a: 90, own: 760 }],
    score: { end: 45, blows: [{ t: 45, damage: 125, heavy: true, at: 300 }] },
  },
  /** Hammered out of the air, pounded into the stone, then the furnace opens. */
  finale: { end: 134, blows: [{ t: 40, damage: 34, heavy: true, at: 900 }, { t: 58, damage: 20, heavy: true, at: 300 }, { t: 104, damage: 9, at: 1100 }, { t: 109, damage: 9, at: 1100 }, { t: 114, damage: 9, at: 1100 }, { t: 119, damage: 9, at: 1100 }, { t: 124, damage: 9, at: 1100 }, { t: 134, damage: 88, heavy: true, at: 400 }] },

  // ---- who it is ----
  dex: {
    home: 'Лавові тераси. Ящір спить на теплому камені й розносить жар туди, де холоне земля.',
    mind: 'Терплячий, добрий, упертий. Довго думає, зате ніколи не відступає.',
    habit: 'Гребінь на спині випускає зайвий жар. Коли соромиться, з ніздрів іде дим.',
    stages: [
      { name: 'Жарик', when: 'Дитинча. Гріється жариною на кінчику хвоста.' },
      { name: 'Кордрак', when: 'Дорослішає після першої линьки в лаві: луска твердне, росте гребінь.' },
      { name: 'Вулкордрак', when: 'Ядро прокидається: наномашини кують із лави броню, а жар тече її швами. Тримається десять секунд.' },
      { name: 'Свардрак', when: 'Ядро сяє на повну: ящір стає ковалем світанку, і від його подиху тане навіть Розлом.' },
    ],
  },
  vow: '«Ти ще маєш побачити світанок»',
  road: [
    { title: 'Відлуння в попелі', say: 'Попіл із твоїх терас долетів аж сюди й устав навпроти, важкий і мовчазний.', foe: 'echo', level: 0, place: 'temple', wins: 1 },
    { title: 'Подруга на межі', say: 'Зівра зустрічає тебе в траві. «Не наздоженеш, то й не ходи», каже вона.', foe: 'zivra', level: 0, place: 'meadow' },
    { title: 'Тихий свідок', say: 'Лід під тобою співає. «Обережно, він пам’ятає вагу кожного», каже журавель. «І ту ніч теж».', foe: 'tykhovii', level: 1, place: 'mere', rule: 'Шкала обох росте вдвічі швидше', both: { charge: 100 }, wins: 1 },
    { title: 'Панцир мережі', say: 'Стара погодна мережа викувала вартового зі свого заліза. Він не знімає броні.', foe: 'echo', level: 1, place: 'temple', name: 'Вартовий мережі', rule: 'Суперник весь бій у нанотехнологічній формі', mods: { fixed: 1, hp: -12 } },
    { title: 'Обіцянка', say: '«Я боюся грому, але не тебе», каже Зівра. Уперше вона зізналася в цьому вголос.', foe: 'zivra', level: 2, place: 'forge', rule: 'Зівра б’ється на повну силу', mods: { hp: -10, power: -8 } },
    { title: 'Серце Розлому', say: 'З тріщини виходить те, чим ти став би без подруги: жар, який лише спалює.', foe: 'echo', level: 2, place: 'rift', name: 'Порожнє Горно', rule: 'Божественна форма до кінця бою', mods: { fixed: 2, hp: 0, power: -22 } },
  ],
  ending: 'Кордрак складає Ядро і ступає в Розлом. Відтоді луки зранку теплі, і Зівра приходить туди зустрічати світанок.',
};
