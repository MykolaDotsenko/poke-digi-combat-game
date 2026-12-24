import { $, input, live, menu, opt, sound, view } from './desk';
import { cfg, save } from './settings';
import { awake, claim, fight, halt, mods, show } from './match';
import { COLOR, NAME, TITLE, EMBLEM } from './words';
import { face } from './faces';
import { MM } from '../render/units';
import { createWorld, step } from '../sim/world';
import { start } from '../sim/control';
import { set } from '../sim/state';
import { CAST, L, R, type CharId } from '../sim/types';
import { chapterOf, early } from '../tale';
import { REEL, due, glide, line, type Order, type Shot } from '../tale/reel';
import '../ui/film.css';

/** The opening: six shots played by the beasts themselves, then the player says who goes first and stands in the first fight. */

const box = $('#film'),
  words = $('#film p'),
  plate = $('#film .plate'),
  skip = $('#film button');
/** What plays now; null = nothing. */
let reel: {
  i: number;
  /** seconds of this shot */ t: number;
  /** the curtain is down, time stands */ dark: boolean;
  mine: () => boolean;
  /** what to do afterwards */ then: () => void;
  /** where each of the two is walking to */ goal: (number | undefined)[];
  born: number;
  /** metres: where the only one in the picture is, as the camera has it */ where: number;
} | null = null;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** The scene is drawn only once for every picture of the screen. */
const picture = () => new Promise((r) => requestAnimationFrame(r));
export const filming = () => !!reel;
/** Whoever has never fought here sees the opening once, without asking; a link to the boss goes straight there. */
export const newcomer = () => !cfg.told && !cfg.fights && !cfg.done.length && !cfg.trip && !early.size;

const alone = (s: Shot) => !!s.at && s.at[1] === undefined;
/** Fetches everybody and everything of a shot; answers with the act of putting them on the set. */
function build(s: Shot) {
  const [a, b = a] = s.cast!,
    form = s.young ? -1 : 0;
  return Promise.all([
    view.fighters(a, b, { alt: false, echo: false, dex: false, full: false, forms: [form, form], seats: [] }),
    view.fetch(s.place!),
  ]).then(([enter]) => enter);
}
const ahead = new Map<Shot, ReturnType<typeof build>>();
function prepare(s: Shot) {
  let q = ahead.get(s);
  if (!q) {
    ahead.set(s, (q = build(s)));
    q.catch(() => ahead.delete(s));
  }
  return q;
}
/** Behind the curtain: the next set, its light, its programs. */
async function cut(i: number) {
  const r = reel!,
    s = REEL[i];
  r.dark = true;
  box.classList.add('dark');
  box.classList.remove('low');
  say('');
  plate.classList.remove('on');
  await wait(live.awake ? 330 : 0);
  const files = s.cast && prepare(s);
  if (files) {
    const enter = await files;
    if (reel !== r || !r.mine()) return;
    if (!(await view.go(s.place!)) || reel !== r || !r.mine()) return;
    live.loading = true;
    enter();
    live.place = s.place!;
    sound.settle(live.place);
    const [a, b = a] = s.cast!,
      young = mods(s.young ? 0 : 1),
      w = (live.world = createWorld(a, b, { mods: [young, young], seed: 7 }));
    w.phase = 'fight';
    w.f[0].x = s.at![0];
    w.f[1].x = s.at![1] ?? s.at![0] + 9000 * (s.look ?? 1);
    w.f[0].facing = w.f[1].x > w.f[0].x ? 1 : -1;
    w.f[1].facing = -w.f[0].facing as 1 | -1;
    live.ai = [];
  }
  r.i = i;
  r.t = 0;
  r.goal = [];
  r.where = alone(s) ? s.at![0] * MM : 0;
  live.acc = 0;
  aim();
  if (files) {
    view.leap();
    await view.warm();
    if (reel !== r || !r.mine()) return;
    awake();
    // the picture that made the programs shows every body at once; nobody must see it
    await picture();
    if (reel !== r || !r.mine()) return;
    view.leap();
    view.frame(live.world, 0, 0, 0);
    live.loading = false;
  }
  if (s.bar !== undefined) sound.film('heart', s.bar, !!s.soft);
  r.dark = false;
  box.classList.toggle('deep', !s.cast);
  box.classList.remove('dark');
  const next = REEL[i + 1];
  if (next?.cast) void prepare(next).catch(() => {});
}
/** Puts the camera where this moment wants it, on every picture, so that it glides on fast screens too. */
export function aim() {
  if (!reel) return;
  const s = REEL[reel.i],
    at = opt.shake ? (reel.t + live.acc / 60) / s.long : 0.72,
    p = glide(s, at, innerWidth / innerHeight);
  opt.film = { ...p, x: p.x + reel.where };
}
function say(text: string) {
  if (words.dataset.now === text) return;
  words.dataset.now = text;
  words.classList.toggle('on', !!text);
  if (text) words.textContent = text;
}
function obey(what: Order, by: 0 | 1) {
  const w = live.world,
    f = w.f[by];
  if ('move' in what) start(w, by, what.move, '');
  else if ('roar' in what) {
    set(f, 'taunt');
    w.events.push({ type: 'roar', by });
  } else if ('walk' in what) reel!.goal[by] = what.walk;
  else view.mood(what.mood, by);
}
function split() {
  sound.rend();
  view.jolt(1);
  if (opt.flash) box.classList.add('torn');
  setTimeout(() => box.classList.remove('torn'), 3400);
}
/** One tick of the opening. Answers whether there was one: then nobody else has to do anything. */
export function roll(): boolean {
  if (!reel) return false;
  if (reel.dark) return true;
  const s = REEL[reel.i],
    was = reel.t,
    now = (reel.t += 1 / 60);
  say(line(s, now));
  if (s.named !== undefined && was <= s.named && now > s.named) {
    const c = s.cast![0];
    plate.style.setProperty('--c', COLOR[c]);
    plate.innerHTML = `${EMBLEM[c]}<b>${NAME[c]}</b><span>${TITLE[c]}</span>`;
    plate.classList.add('on');
    sound.hail('grown', NAME[c], { good: true });
  }
  if (s.cast) {
    const w = live.world,
      way = ([0, 1] as const).map((i) => {
        const g = reel!.goal[i],
          d = g === undefined ? 0 : g - w.f[i].x;
        return Math.abs(d) < 40 ? 0 : d > 0 ? R : L;
      });
    for (const f of w.f) if (f.state === 'taunt' && f.t > 58) set(f, 'idle');
    step(w, way[0], way[1]);
    w.clock = 3600;
    // whoever has no part in the shot stays far away
    if (alone(s)) {
      w.f[1].x = w.f[0].x + 9000 * (s.look ?? 1);
      reel.where += (w.f[0].x * MM - reel.where) * 0.09;
    }
  }
  for (const [, what, by = 0] of due(s, was, now))
    if (what === 'crack') split();
    else if (what === 'rap') {
      sound.below();
      input.buzz(60, 0.8);
      const e = document.createElement('i');
      box.querySelector('.den')!.append(e);
      setTimeout(() => e.remove(), 2600);
    } else obey(what, by);
  if (s.cast) {
    view.events(live.world);
    sound.events(live.world);
  }
  if (now >= s.long) onward();
  return true;
}
function onward() {
  const r = reel;
  if (!r) return;
  if (r.i + 1 >= REEL.length) return finish();
  cut(r.i + 1).catch((e) => {
    console.error(e);
    if (reel === r) finish(!live.awake);
  });
}
/** Begins the opening; `then` = what follows it. */
export function screen(then: () => void) {
  if (reel) return;
  show('over');
  menu.hidden = true;
  live.trip = null;
  opt.dex = null;
  reel = { i: 0, t: 0, dark: true, mine: claim(), then, goal: [], where: 0, born: performance.now() };
  box.hidden = false;
  box.className = 'dark';
  $('#game').dataset.film = '1';
  sound.unlock();
  sound.film('heart', null, true);
  $('#load').className = 'off';
  const r = reel;
  cut(0).catch((e) => {
    console.error(e);
    if (reel === r) finish(true);
  });
}
function finish(lost = false) {
  const r = reel!;
  reel = null;
  opt.film = null;
  live.loading = false;
  delete $('#game').dataset.film;
  view.mood(null);
  sound.hush();
  box.classList.add('dark');
  setTimeout(() => {
    if (reel) return;
    box.hidden = true;
    box.className = '';
  }, 420);
  say('');
  plate.classList.remove('on');
  if (lost && !live.awake) return halt('Не вдалося завантажити гру. Перевір з’єднання.', true);
  cfg.told = true;
  save();
  r.then();
}
/** A press goes on to the next shot; `all` = the whole opening is over. */
export function press(all = false): boolean {
  if (!reel) return false;
  if (performance.now() - reel.born < 350) return true;
  if (all) finish();
  else if (!reel.dark) onward();
  return true;
}

/** For checks: the film at an exact moment, played up to it tick by tick and then held there. */
export async function seek(i: number, t: number) {
  await cut(i);
  const r = reel;
  while (reel === r && r && r.i === i && r.t < t) {
    roll();
    aim();
    view.frame(live.world, 1, 1 / 60, r.t, false);
  }
  if (r) r.dark = true;
  await picture();
  view.frame(live.world, 0, 0, t);
}

/** After the opening: four portraits, one press, and the first fight of that beast begins. */
export function first() {
  show('over');
  menu.className = 'panel rise';
  menu.style.setProperty('--c', '#ffd884');
  menu.innerHTML = `<h1>Ікла Розлому</h1><h2>Хто вийде першим?</h2><div class="four">${CAST.map((c) => `<button type="button" class="btn who" data-c="${c}" style="--c:${COLOR[c]}">${face(c)}<b>${NAME[c]}</b><span>${TITLE[c]}</span></button>`).join('')}</div><button class="btn" id="quit">До меню</button>`;
  sound.film('heart', 24, false);
  sound.hail('winner', 'ікла розлому', { good: true });
  const all = [...menu.querySelectorAll<HTMLButtonElement>('.who')];
  for (const b of all) b.onclick = () => void go(b.dataset.c as CharId);
  menu.querySelector<HTMLElement>('.four')!.onkeydown = (e) => {
    const way = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0,
      to = all[all.indexOf(document.activeElement as HTMLButtonElement) + way];
    if (!way || !to) return;
    e.preventDefault();
    to.focus();
  };
  $('#quit').onclick = () => void back();
  (all.find((b) => b.dataset.c === cfg.me) ?? all[0]).focus({ preventScroll: true });
}
let back = async () => {};
/** The way to the main menu, given by main.ts. */
export const exit = (f: () => Promise<void>) => (back = f);
async function go(c: CharId) {
  sound.unlock();
  sound.ui(true);
  cfg.me = c;
  cfg.mode = 'road';
  if (cfg.foe === c) cfg.foe = CAST.find((x) => x !== c)!;
  save();
  live.trip = { kind: 'road', chapter: chapterOf(c).id, at: 0, picks: [] };
  live.cold = true;
  await fight();
}
export function reelDoor() {
  addEventListener(
    'keydown',
    (e) => {
      if (!reel || e.ctrlKey || e.metaKey || e.altKey || e.key === 'Tab') return;
      e.stopImmediatePropagation();
      if ((e.key === 'Enter' || e.key === ' ') && document.activeElement === skip && e.isTrusted) return;
      e.preventDefault();
      if (!e.repeat) press(e.key === 'Escape');
    },
    true,
  );
  box.onclick = (e) => void press(skip.contains(e.target as Node));
}
