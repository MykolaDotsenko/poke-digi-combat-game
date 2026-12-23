import { CAST, type CharId, type Mods } from './sim/types';
import type { Level } from './sim/ai';
import { PLAIN } from './sim/world';

/** Gifts of the Core: one is chosen after every victory on the road and in survival. */
export interface Boon { id: string; name: string; text: string; add: Partial<Mods>; max: number }
export const BOONS: Boon[] = [
  { id: 'fang', name: 'Гостре ікло', text: 'Удари сильніші на 10%', add: { power: 10 }, max: 4 },
  { id: 'hide', name: 'Товста шкура', text: 'Здоров’я більше на 12%', add: { hp: 12 }, max: 4 },
  { id: 'core', name: 'Живе Ядро', text: 'Шкала росте швидше на 30%', add: { charge: 30 }, max: 3 },
  { id: 'ember', name: 'Довге світло', text: 'Еволюція триває на 40% довше', add: { form: 40 }, max: 3 },
  { id: 'thirst', name: 'Жага грози', text: 'Удари повертають 8% завданої шкоди', add: { leech: 8 }, max: 3 },
  { id: 'wall', name: 'Кам’яна стійка', text: 'Блок міцніший на 60%', add: { guard: 60 }, max: 2 },
  { id: 'answer', name: 'Відплата', text: 'Відбиття завдає 60 шкоди', add: { riposte: 60 }, max: 2 },
  { id: 'paws', name: 'Легкі лапи', text: 'Рух і ривок швидші на 12%', add: { speed: 12 }, max: 2 },
  { id: 'breath', name: 'Другий подих', text: 'Раз за бій переживаєш смертельний удар', add: { breath: 1 }, max: 2 },
];
export const gather = (picks: string[]): Mods => {
  const m: Mods = { ...PLAIN };
  for (const p of picks) for (const [k, v] of Object.entries(BOONS.find((b) => b.id === p)?.add ?? {})) (m as unknown as Record<string, number>)[k] += v as number;
  return m;
};
/** Three different gifts that are not used up yet. */
export function offer(picks: string[], random = Math.random): Boon[] {
  const left = BOONS.filter((b) => picks.filter((p) => p === b.id).length < b.max), out: Boon[] = [];
  while (out.length < 3 && left.length) out.push(left.splice(Math.floor(random() * left.length), 1)[0]);
  return out;
}

export const PLACES = ['temple', 'meadow', 'forge', 'mere', 'rift'] as const;
export type Place = (typeof PLACES)[number];
export interface Trial { title: string; say: string; /** a shadow of yourself or one of the others */ foe: 'echo' | CharId; level: Level; place: Place; name?: string; rule?: string; mods?: Partial<Mods>; both?: Partial<Mods>; wins?: number }
export const foeOf = (me: CharId, t: Trial): CharId => (t.foe === 'echo' ? me : t.foe);

/** The road to the Rift: six trials, told by each of the three. */
export const ROAD: Record<CharId, Trial[]> = {
  zivra: [
    { title: 'Відлуння в траві', say: 'Трава пам’ятає кожен твій крок. Цієї ночі вона склала з них тебе саму.', foe: 'echo', level: 0, place: 'meadow', wins: 1 },
    { title: 'Друг на межі', say: 'Кордрак чекає там, де луки переходять у камінь. «Спершу доведи, що дійдеш», каже він.', foe: 'kordrak', level: 0, place: 'meadow' },
    { title: 'Тихий свідок', say: 'Журавель на льоду не сходить із місця. «Ти рахуєш до двох, а треба до трьох», каже він і більше нічого не пояснює.', foe: 'tykhovii', level: 1, place: 'mere', rule: 'Шкала обох росте вдвічі швидше', both: { charge: 100 }, wins: 1 },
    { title: 'Панцир мережі', say: 'Стара погодна мережа зібрала вартового зі свого заліза. Він не знімає броні.', foe: 'echo', level: 1, place: 'temple', name: 'Вартова мережі', rule: 'Суперниця весь бій у нанотехнологічній формі', mods: { fixed: 1, hp: -12 } },
    { title: 'Обіцянка', say: '«Шарф розірвали ми обоє. Піде лише один», каже Кордрак, і цього разу він не жартує.', foe: 'kordrak', level: 2, place: 'forge', rule: 'Кордрак б’ється на повну силу', mods: { hp: -28, power: -28 } },
    { title: 'Серце Розлому', say: 'З тріщини виходить те, чим ти стала б без друга: світло, яке нікого не гріє.', foe: 'echo', level: 2, place: 'rift', name: 'Порожнє Сяйво', rule: 'Божественна форма до кінця бою', mods: { fixed: 2, hp: -5, power: -26 } },
  ],
  kordrak: [
    { title: 'Відлуння в попелі', say: 'Попіл із твоїх терас долетів аж сюди й устав навпроти, важкий і мовчазний.', foe: 'echo', level: 0, place: 'temple', wins: 1 },
    { title: 'Подруга на межі', say: 'Зівра зустрічає тебе в траві. «Не наздоженеш, то й не ходи», каже вона.', foe: 'zivra', level: 0, place: 'meadow' },
    { title: 'Тихий свідок', say: 'Лід під тобою співає. «Обережно, він пам’ятає вагу кожного», каже журавель. «І ту ніч теж».', foe: 'tykhovii', level: 1, place: 'mere', rule: 'Шкала обох росте вдвічі швидше', both: { charge: 100 }, wins: 1 },
    { title: 'Панцир мережі', say: 'Стара погодна мережа викувала вартового зі свого заліза. Він не знімає броні.', foe: 'echo', level: 1, place: 'temple', name: 'Вартовий мережі', rule: 'Суперник весь бій у нанотехнологічній формі', mods: { fixed: 1, hp: -12 } },
    { title: 'Обіцянка', say: '«Я боюся грому, але не тебе», каже Зівра. Уперше вона зізналася в цьому вголос.', foe: 'zivra', level: 2, place: 'forge', rule: 'Зівра б’ється на повну силу', mods: { hp: -10, power: -8 } },
    { title: 'Серце Розлому', say: 'З тріщини виходить те, чим ти став би без подруги: жар, який лише спалює.', foe: 'echo', level: 2, place: 'rift', name: 'Порожнє Горно', rule: 'Божественна форма до кінця бою', mods: { fixed: 2, hp: 0, power: -22 } },
  ],
  tykhovii: [
    { title: 'Відбиток на льоду', say: 'Озеро показує тобі ту ніч знову. Цього разу відбиток виходить назовні й стає в стійку.', foe: 'echo', level: 0, place: 'mere', wins: 1 },
    { title: 'Та, що боїться грому', say: 'Зівра не чекає, доки ти договориш. Вона ніколи не чекає.', foe: 'zivra', level: 0, place: 'meadow' },
    { title: 'Той, що нікуди не квапиться', say: 'Кордрак дихає на лід, і лід темніє. «Ти щось знаєш», каже він. «Кажи або бийся».', foe: 'kordrak', level: 1, place: 'temple', rule: 'Шкала обох росте вдвічі швидше', both: { charge: 100 }, wins: 1 },
    { title: 'Панцир мережі', say: 'Стара погодна мережа викувала вартового, щоб ніхто не дійшов до третього уламка. Він не знімає броні.', foe: 'echo', level: 1, place: 'temple', name: 'Вартовий мережі', rule: 'Суперник весь бій у нанотехнологічній формі', mods: { fixed: 1, hp: -12 } },
    { title: 'Правда', say: '«То весь цей час їх було три?» Зівра питає тихо, і це страшніше за грім.', foe: 'zivra', level: 2, place: 'forge', rule: 'Зівра б’ється на повну силу', mods: { hp: -18, power: -16 } },
    { title: 'Серце Розлому', say: 'З тріщини виходить те, чим ти став би, якби промовчав і далі: лід, у якому вже нічого не лишилося.', foe: 'echo', level: 2, place: 'rift', name: 'Порожнє Дзеркало', rule: 'Божественна форма до кінця бою', mods: { fixed: 2, hp: 0, power: -22 } },
  ],
};
/** Survival: every wave is a little harder, every fifth one wears a form. */
export function wave(n: number, me: CharId, level: Level): { foe: CharId; level: Level; place: Place; mods: Partial<Mods>; name?: string } {
  const armed = n % 5 === 4, grow = Math.min(60, n * 4);
  const [a, b] = CAST.filter((c) => c !== me);
  return { foe: [a, b, me][n % 3], level: Math.min(2, Math.floor((n + level * 3) / 4)) as Level, place: (['meadow', 'temple', 'mere', 'forge', 'rift'] as const)[Math.floor(n / 2) % 5], mods: { hp: -45 + grow, power: -15 + Math.floor(grow / 2), ...(armed ? { fixed: n % 10 === 9 ? 2 : 1 } : {}) }, name: armed ? 'Вартовий хвилі' : undefined };
}
export const sum = (a: Partial<Mods>, b: Partial<Mods> = {}): Mods => { const m = { ...PLAIN, ...a } as unknown as Record<string, number>; for (const [k, v] of Object.entries(b)) m[k] += v as number; return m as unknown as Mods; };

/** Marks for a won match, from how much was lost, how long the strings were and how clean the defence. */
export interface Tally { ticks: number; best: number; parries: number; dealt: number; taken: number }
export function grade(t: Tally, rounds: number): 'S' | 'A' | 'B' | 'C' {
  const p = Math.max(0, 40 - (t.taken / Math.max(1, rounds)) / 18) + Math.min(30, t.best * 4) + Math.min(15, t.parries * 5) + Math.max(0, 15 - (t.ticks / 60 / Math.max(1, rounds) - 18) * .5);
  return p >= 72 ? 'S' : p >= 54 ? 'A' : p >= 34 ? 'B' : 'C';
}
