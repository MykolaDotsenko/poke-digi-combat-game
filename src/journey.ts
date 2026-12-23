import { each } from './cast';
import { PLACES, type Place } from './lands';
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

export interface Trial { title: string; say: string; /** a shadow of yourself or one of the others */ foe: 'echo' | CharId; level: Level; place: Place; name?: string; rule?: string; mods?: Partial<Mods>; both?: Partial<Mods>; wins?: number }
export const foeOf = (me: CharId, t: Trial): CharId => (t.foe === 'echo' ? me : t.foe);

/** The road to the Rift: six trials, told by each of the three. */
export const ROAD = each((b) => b.road);
/** Survival: every wave is a little harder, every fifth one wears a form. */
export function wave(n: number, me: CharId, level: Level): { foe: CharId; level: Level; place: Place; mods: Partial<Mods>; name?: string } {
  const armed = n % 5 === 4, grow = Math.min(60, n * 4);
  const all = CAST.filter((c) => c !== me);   // every third wave is an echo of yourself, the rest take turns
  return { foe: n % 3 === 2 ? me : all[(n - Math.floor(n / 3)) % all.length], level: Math.min(2, Math.floor((n + level * 3) / 4)) as Level, place: PLACES[(Math.floor(n / 2) + 1) % PLACES.length], mods: { hp: -45 + grow, power: -15 + Math.floor(grow / 2), ...(armed ? { fixed: n % 10 === 9 ? 2 : 1 } : {}) }, name: armed ? 'Вартовий хвилі' : undefined };
}
export const sum = (a: Partial<Mods>, b: Partial<Mods> = {}): Mods => { const m = { ...PLAIN, ...a } as unknown as Record<string, number>; for (const [k, v] of Object.entries(b)) m[k] += v as number; return m as unknown as Mods; };

/** Marks for a won match, from how much was lost, how long the strings were and how clean the defence. */
export interface Tally { ticks: number; best: number; parries: number; dealt: number; taken: number }
export function grade(t: Tally, rounds: number): 'S' | 'A' | 'B' | 'C' {
  const p = Math.max(0, 40 - (t.taken / Math.max(1, rounds)) / 18) + Math.min(30, t.best * 4) + Math.min(15, t.parries * 5) + Math.max(0, 15 - (t.ticks / 60 / Math.max(1, rounds) - 18) * .5);
  return p >= 72 ? 'S' : p >= 54 ? 'A' : p >= 34 ? 'B' : 'C';
}
