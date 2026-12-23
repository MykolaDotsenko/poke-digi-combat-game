import { HIP, SPECIALS, m, type Beast } from '../beast';

/** Fast storm lynx: short reach, long strings, slippery. */
export const zivra: Beast = {
  name: 'Зівра', whom: 'Зівру', title: 'Грозова рись', color: '#3fe8b8', home: 'meadow', splinter: true,
  /** speed, strength, toughness out of ten */
  stats: [9, 6, 6],
  emblem: '<path fill="currentColor" d="M5 4l12 11h14L43 4l-3 21-9 7 3 3-10 11-10-11 3-3-9-7zM15 21l2 5 6 1zM33 21l-2 5-6 1z" fill-rule="evenodd"/>',
  hint: '',
  sculpt: { body: 'zivra', nano: 'zivra3', cub: 'ivryk' },

  // ---- how it fights ----
  def: {
    id: 'zivra', kin: 'lynx', element: 'storm', hp: 1020, walk: 64, back: 48, dash: 150, jump: 178, jumpX: 62, gravity: 9, width: 620, height: 2150,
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
  strings: [
    { name: 'Розряд', keys: ['H', 'H', 'H'], moves: ['heavy', 'knee', 'fang'] },
    { name: 'До хмар', keys: ['L', 'H', 'H'], moves: ['light', 'knee', 'lift'] },
    { name: 'Злива', keys: ['L', 'L', 'H', 'H'], moves: ['light', 'light2', 'knee', 'hook'] },
    { name: 'Обман', keys: ['H', 'L', 'H'], moves: ['heavy', 'flick', 'crown'] },
    { name: 'Тінь трави', keys: ['dL', 'L', 'H'], moves: ['low', 'flick', 'hook'] },
  ],
  great: { super: 'Сім іскор!', comet: 'Грозовий град!' }, last: 'Небо в іклах!', habits: { super: 2300, far: true },
  /** Yank, roll on the back, feet in the belly, and over the head. */
  grab: {
    path: [{ t: 0, d: 0, y: HIP, a: 0, own: HIP }, { t: 9, d: 900, y: 1080, a: -14, own: 980 }, { t: 17, d: 640, y: 1240, a: -56, own: 420 }, { t: 24, d: 40, y: 1760, a: -112, own: 300 }, { t: 32, d: -900, y: 1560, a: -186, own: 330 }, { t: 40, d: -1750, y: 340, a: -270, own: 420 }],
    score: { end: 40, blows: [{ t: 40, damage: 116, heavy: true, at: 300 }] },
  },
  /** Five cuts, faster and faster, a kick into the clouds, and one bolt back down. */
  finale: { end: 118, blows: [{ t: 7, damage: 13, at: 1500 }, { t: 18, damage: 13, at: 900 }, { t: 27, damage: 13, at: 1500 }, { t: 35, damage: 13, at: 900 }, { t: 42, damage: 13, at: 1500 }, { t: 58, damage: 24, heavy: true, at: 1300 }, { t: 111, damage: 18, heavy: true, at: 700 }, { t: 118, damage: 82, heavy: true, at: 300 }] },

  // ---- who it is ----
  dex: {
    home: 'Грозові луки. Високі трави там накопичують заряд, тож рись полює перед самою зливою.',
    mind: 'Швидка, горда, небагатослівна. Першою біжить на допомогу й останньою просить про неї.',
    habit: 'Китицями на вухах ловить сигнали за кілометри. Досі здригається від грому й удає, що це не так.',
    stages: [
      { name: 'Іврик', when: 'Кошеня. Грається з іскрами й ховається від грому.' },
      { name: 'Зівра', when: 'Дорослішає, коли вперше лишається в грозу, щоб захистити іншого.' },
      { name: 'Громівра', when: 'Ядро прокидається: рій наномашин старої погодної мережі сплітає живий панцир. Тримається десять секунд.' },
      { name: 'Зорівра', when: 'Ядро сяє на повну: рись стає вартовою неба й більше не боїться грому, бо сама ним керує.' },
    ],
  },
  vow: '«Віддай половину. Я піду сама»',
  road: [
    { title: 'Відлуння в траві', say: 'Трава пам’ятає кожен твій крок. Цієї ночі вона склала з них тебе саму.', foe: 'echo', level: 0, place: 'meadow', wins: 1 },
    { title: 'Друг на межі', say: 'Кордрак чекає там, де луки переходять у камінь. «Спершу доведи, що дійдеш», каже він.', foe: 'kordrak', level: 0, place: 'meadow' },
    { title: 'Тихий свідок', say: 'Журавель на льоду не сходить із місця. «Ти рахуєш до двох, а треба до трьох», каже він і більше нічого не пояснює.', foe: 'tykhovii', level: 1, place: 'mere', rule: 'Шкала обох росте вдвічі швидше', both: { charge: 100 }, wins: 1 },
    { title: 'Панцир мережі', say: 'Стара погодна мережа зібрала вартового зі свого заліза. Він не знімає броні.', foe: 'echo', level: 1, place: 'temple', name: 'Вартова мережі', rule: 'Суперниця весь бій у нанотехнологічній формі', mods: { fixed: 1, hp: -12 } },
    { title: 'Обіцянка', say: '«Шарф розірвали ми обоє. Піде лише один», каже Кордрак, і цього разу він не жартує.', foe: 'kordrak', level: 2, place: 'forge', rule: 'Кордрак б’ється на повну силу', mods: { hp: -28, power: -28 } },
    { title: 'Серце Розлому', say: 'З тріщини виходить те, чим ти стала б без друга: світло, яке нікого не гріє.', foe: 'echo', level: 2, place: 'rift', name: 'Порожнє Сяйво', rule: 'Божественна форма до кінця бою', mods: { fixed: 2, hp: -5, power: -26 } },
  ],
  ending: 'Зівра складає Ядро і ступає в Розлом. Відтоді над терасами щоночі гримить без дощу, і Кордрак відповідає вогнем.',
};
