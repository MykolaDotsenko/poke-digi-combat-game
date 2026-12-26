import { perun } from '../perun';
import type { Beast } from '../beast';
import type { Kid } from '../kid';
import type { Move } from '../../sim/types';

/** A god moves like a god: her blows are Perun's in their bones, and something else in what they leave behind. */
const like = (id: string, o: Partial<Move>): [string, Move] => {
  const { thunder: _, march: __, armor: ___, ...base } = perun.def.moves[id];
  return [id, { ...base, ...o }];
};

/**
 * Morana, who has sat up with all the sleepers since the first of them lay down. Nothing she does hurts much.
 * Every blow of hers is a line of a lullaby (`lull`): the one who hears enough of them falls asleep on his feet.
 */
export const morana: Beast = {
  name: 'Морана',
  whom: 'Морану',
  title: 'Та, що не спить',
  color: '#c3bcff',
  home: 'kapyshche',
  stats: [6, 6, 8],
  emblem:
    '<path fill="currentColor" d="M30 5a19 19 0 1 0 0 38 15 15 0 1 1 0-38z"/><circle cx="33" cy="17" r="2.500" fill="currentColor"/><circle cx="38" cy="26" r="1.800" fill="currentColor"/><circle cx="33" cy="33" r="1.300" fill="currentColor"/>',
  hint: 'Кожен удар Морани заколисує. Хто стоїть на місці чи ховається за блоком, той засинає. Рухайся і бий сам: це струшує сон.',
  sculpt: { body: 'morana', nano: 'morana3', cub: 'spliushka' },

  def: {
    ...perun.def,
    id: 'morana',
    element: 'hush',
    hp: 1150,
    walk: 40,
    back: 36,
    dash: 112,
    jump: 168,
    jumpX: 46,
    gravity: 8,
    glide: 26,
    width: 720,
    height: 2300,
    moves: Object.fromEntries([
      // The back of the sickle, twice: not to hurt, to hush.
      like('light', { damage: 30, lull: 7 }),
      like('light2', { damage: 34, lull: 7 }),
      // The reap: the whole moon of it, level with the chest.
      like('heavy', { startup: 15, damage: 74, lull: 15, box: [200, 500, 2250, 2300] }),
      like('low', { damage: 26, lull: 6 }),
      like('sweep', { damage: 62, lull: 11 }),
      like('lift', { damage: 70 }),
      like('airLight', { damage: 32, lull: 7 }),
      like('airHeavy', { damage: 64, lull: 11 }),
      // A feather that is in no hurry. It hardly hurts, and whoever it touches yawns.
      like('shot', {
        startup: 19,
        recovery: 22,
        damage: 26,
        hitstun: 16,
        blockstun: 12,
        push: 20,
        lull: 26,
        projectile: { speed: 62, y: 1250, r: 300, life: 130 },
      }),
      // She does not run: she is carried, a hand above the floor.
      like('rush', { damage: 76, lull: 13, drive: [14, 158] }),
      like('rise', { damage: 80, lull: 9 }),
      like('dive', { damage: 76, lull: 11 }),
      like('throw', { damage: 118 }),
      like('crown', { damage: 80, lull: 16 }),
      // The lullaby itself: a dry poppy head, shaken once. Whoever stands within its ring hears it, guard or no guard.
      like('trick', {
        startup: 26,
        active: 4,
        recovery: 26,
        damage: 14,
        hitstun: 13,
        blockstun: 11,
        push: 10,
        hitstop: 6,
        lull: 42,
        box: [-2500, 0, 2500, 2600],
      }),
      like('lunge', { damage: 72, lull: 12 }),
      like('elbow', { damage: 44, lull: 7 }),
      like('hook', { damage: 48, lull: 8 }),
      like('stamp', { damage: 36, lull: 6 }),
      like('whirl', { damage: 84, lull: 14 }),
      // The woman is gone; an owl goes up without a sound and comes down the same way.
      like('super', { damage: 36, lull: 16, last: { damage: 52, launch: [22, 64], hitstop: 14, heavy: true } }),
      like('aerie', { damage: 92, lull: 22 }),
      // The horned moon, thrown point down.
      like('comet', { damage: 66, lull: 14 }),
      like('crater', { damage: 78, lull: 20 }),
      like('finale', {}),
    ]),
  },
  strings: [
    { name: 'Перший сон', keys: ['H', 'H', 'H'], moves: ['heavy', 'elbow', 'whirl'] },
    { name: 'Коси, коса', keys: ['L', 'H', 'H'], moves: ['light', 'hook', 'lift'] },
    { name: 'Довга зима', keys: ['L', 'L', 'H', 'H'], moves: ['light', 'light2', 'elbow', 'whirl'] },
    { name: 'Під сніг', keys: ['H', 'L', 'H'], moves: ['heavy', 'stamp', 'crown'] },
    { name: 'Мак-самосій', keys: ['dL', 'L', 'H'], moves: ['low', 'stamp', 'whirl'] },
  ],
  great: { super: 'Біла сова!', comet: 'Місяць-серп!' },
  last: 'Найдовша ніч!',
  grab: perun.grab,
  finale: perun.finale,

  dex: {
    home: 'Капище за старим храмом. Серед ідолів під дубом є порожнє місце: воно її, і вона на ньому ще не стояла.',
    mind: 'Тиха, уважна, втомлена так давно, що вже не пам’ятає, як це, коли не втомлена. Ні на кого не сердиться.',
    habit: 'Поправляє ковдри, яких ніхто не бачить. Рахує тих, хто спить, і щоразу збивається на одному.',
    stages: [
      { name: 'Сплюшка', when: 'Осикова совка із заплющеними очима. Такою вона ще не була жодного разу.' },
      { name: 'Морана', when: 'Сіла при сплячих у першу ж ніч і не лягла, бо хтось мусив не спати.' },
      { name: 'Морана Безсонна', when: 'Ядро прокидається: срібло лягає на неї, як паморозь на шибку. Сова теж стає срібною.' },
      { name: 'Морана Опівнічна', when: 'Ядро сяє на повну: за плечима рогатий місяць, і колискову чути в усій Кодрії.' },
    ],
  },
  cub: {
    ...perun.cub,
    whom: 'Сплюшку',
    title: 'Та, що нарешті спить',
    def: { ...perun.cub.def, id: 'morana', element: 'hush' },
  } as Kid,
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
  vow: '«Спіть. Я посиджу»',
  chapters: [],
};
