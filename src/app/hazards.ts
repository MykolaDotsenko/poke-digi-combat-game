import { groundOf, type Place } from '../lands';
import { cfg, save } from './settings';
import { live, sound, view } from './desk';
import { hazard, type Ground } from '../sim/hazard';

/** Traps of the arenas: the switch and the first warnings. */

/** The danger of an arena, if it has one and it is wanted. Lessons go undisturbed. */
export const ground = (p: Place) => (cfg.hazards && cfg.mode !== 'train' ? groundOf(p) : undefined);
export const perilLabel = () => (cfg.hazards ? 'Пастки: є' : 'Пастки: нема');
export function togglePeril(e: Event) {
  cfg.hazards = !cfg.hazards;
  save();
  sound.ui();
  (e.target as HTMLElement).textContent = perilLabel();
  if (live.screen !== 'pause') return;
  const g = ground(live.place);
  if (g) live.world.hazard = hazard(g, live.world.tick + 1);
  else delete live.world.hazard;
  live.sign = 0;
  void view.warm(g);
}
/** What to do about it, said the first few times. */
export const SIGN: Record<Ground, [string, string]> = {
  forge: ['Край зараз вибухне!', 'Відійди до середини або тримай блок'],
  rift: ['Краями пройде розряд!', 'Підстрибни або відійди до середини'],
  mere: ['Біля країв чистий лід', 'Лапи ковзають, а удари відкидають далі'],
};
export const warn = (g: Ground, ticks: number) => {
  const n = cfg.met[g] ?? 0;
  if (n >= 3) return;
  cfg.met = { ...cfg.met, [g]: n + 1 };
  save();
  live.sign = ticks;
};
