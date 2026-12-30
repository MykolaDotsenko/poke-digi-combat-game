import { $, idle, input, live, menu, opt, sound, view } from './desk';
import { cfg, save } from './settings';
import { awake, claim, fight, halt, mods, show } from './match';
import { begin as wonder, go as wonders, still } from './wonders';
import { COLOR, NAME, TITLE, EMBLEM } from './words';
import { face } from './faces';
import { MM } from '../render/units';
import { createWorld, step } from '../sim/world';
import { start } from '../sim/control';
import { set } from '../sim/state';
import { CAST, L, R, type CharId, type Fighter, type Form, type World } from '../sim/types';
import { chapterOf, early } from '../tale';
import { REEL } from '../tale/reel';
import { SAGA } from '../tale/saga';
import { knock, setDials, tickDials, turnDial, blow } from '../render/saga/dials';
import { reveal, summon } from '../render/saga';
import { tempo } from '../telling';
import { hush, recount } from './speech';
import { due, glide, line, type Change, type Order, type Shot, type Who } from '../tale/shot';
import '../ui/film.css';

/**
 * Plays the films: the opening, after which the player says who goes first and stands in the first fight,
 * and the last scene of a road, which stays behind the page that follows it.
 */

const box = $('#film'),
  words = $('#film p'),
  plate = $('#film .plate'),
  skip = $('#film button');
/** What plays now; null = nothing. */
let reel: {
  shots: readonly Shot[];
  /** the last picture stays when it is over */ stays: boolean;
  i: number;
  /** seconds of this shot */ t: number;
  /** 1 = as it is written; less, if the teller needs more time for his lines */ rate: number;
  /** the curtain is down, time stands */ dark: boolean;
  mine: () => boolean;
  /** what to do afterwards; `cut` = somebody had had enough */ then: (cut: boolean) => void;
  /** where each of them is walking to */ goal: (number | undefined)[];
  born: number;
  /** metres: where the only one in the picture is, as the camera has it */ where: number;
} | null = null;
/** The last picture of a film that is over: it stays alive until somebody else takes the set. */
let left: { s: Shot; w: World } | null = null;
/** The third one lives in a small world of his own, a few steps behind the others. */
let aside: World | null = null;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** The scene is drawn only once for every picture of the screen. */
const picture = () => new Promise((r) => requestAnimationFrame(r));
/** A new telling of the legend is shown once more to those who know the old one. */
const TELLING = 2;
export const filming = () => !!reel;
/** Whoever has never fought here sees the opening once, without asking; a link to the boss goes straight there. */
export const newcomer = () => !cfg.told && !cfg.fights && !cfg.done.length && !cfg.trip && !early.size;

const alone = (s: Shot) => !!s.at && s.at[1] === undefined;
const grown = (s: Shot): readonly [Form, Form] => (s.young ? [-1, -1] : (s.forms ?? [0, 0]));
/** Fetches everybody and everything of a shot; answers with the act of putting them on the set. */
function build(s: Shot) {
  const [a, b = a, third] = s.cast!,
    [p, q] = grown(s);
  return Promise.all([
    view.fighters(a, b, { alt: false, echo: false, dex: false, full: p > 0 || q > 0, forms: [p, q], seats: [], third }),
    view
      .fetch(s.place!)
      .then(() =>
        summon([
          ...(s.star === 'both' ? (['eagle', 'bear'] as const) : s.star ? [s.star] : []),
          ...(s.hall ? (['hall'] as const) : []),
          ...(s.snake ? (['serpent'] as const) : []),
        ]),
      ),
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
    s = r.shots[i];
  r.dark = true;
  box.classList.add('dark');
  box.classList.remove('low', 'named');
  say('');
  hush();
  plate.classList.remove('on');
  await wait(live.awake ? 330 : 0);
  const files = s.cast && prepare(s);
  if (files) {
    const enter = await files;
    if (reel !== r || !r.mine()) return;
    if (!(await view.go(s.place!)) || reel !== r || !r.mine()) return;
    live.loading = true;
    still();
    aside = null;
    opt.third = null;
    enter();
    setDials(s.dials);
    reveal(s.star && s.star !== 'both' ? s.star : null);
    if (s.empty) for (const by of [0, 1] as const) view.vanish(by);
    else if (alone(s)) view.vanish(1); // the other one stands nine metres away, and a wide picture would find him
    for (const by of [0, 1, 2] as const) view.repose(!!s.calm, by);
    view.daylight(s.place!, s.air ?? null);
    if (s.place !== 'saga') live.place = s.place!;
    sound.settle(s.place!);
    const [a, b = a, third] = s.cast!,
      [p, q] = grown(s).map((f) => mods((f + 1) as 0 | 1 | 2 | 3)),
      w = (live.world = createWorld(a, b, { mods: [p, q], seed: 7 }));
    w.phase = 'fight';
    w.f[0].x = s.at![0];
    w.f[1].x = s.at![1] ?? s.at![0] + 9000 * (s.look ?? 1);
    w.f[0].facing = w.f[1].x > w.f[0].x ? 1 : -1;
    w.f[1].facing = -w.f[0].facing as 1 | -1;
    live.ai = [];
    if (third) {
      const [x, z, look] = s.third!;
      aside = createWorld(third, third, { mods: [mods(1), mods(1)], seed: 9 });
      aside.phase = 'fight';
      aside.f[0].x = x;
      aside.f[1].x = x + 9000 * look;
      aside.f[0].facing = look;
      opt.third = { f: aside.f[0], z };
    }
  }
  r.i = i;
  r.t = 0;
  r.rate = cfg.teller && cfg.sfx ? tempo(s.lines) : 1;
  r.goal = [];
  r.where = alone(s) && !s.cast![2] ? s.at![0] * MM : 0;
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
  if (s.bar !== undefined) sound.film(s.tune ?? 'heart', s.bar, !!s.soft);
  r.dark = false;
  box.classList.toggle('deep', !s.cast);
  box.classList.remove('dark');
  const next = r.shots[i + 1];
  if (next?.cast) void prepare(next).catch(() => {});
}
/** Puts the camera where this moment wants it, on every picture, so that it glides on fast screens too. */
export function aim() {
  if (!reel) return;
  const s = reel.shots[reel.i],
    at = opt.shake ? (reel.t + (live.acc / 60) * reel.rate) / s.long : 0.72,
    p = glide(s, at, innerWidth / innerHeight);
  opt.film = { ...p, x: p.x + reel.where };
}
function say(text: string, sec = 0) {
  if (words.dataset.now === text) return;
  words.dataset.now = text;
  words.classList.toggle('on', !!text);
  if (!text) return;
  words.textContent = text;
  recount(text, 'teller', sec - 0.1, 0.05);
}
function white() {
  box.classList.remove('burst');
  void box.offsetWidth;
  box.classList.add('burst');
}
function obey(what: Order, by: Who) {
  const w = by > 1 ? aside! : live.world,
    i = by > 1 ? 0 : (by as 0 | 1),
    f = w.f[i];
  if ('wonder' in what) wonder(what, i, white);
  else if ('calm' in what) view.repose(what.calm, by);
  else if ('move' in what) start(w, i, what.move, '');
  else if ('roar' in what) {
    set(f, 'taunt');
    live.world.events.push({ type: 'roar', by: i });
  } else if ('walk' in what) reel!.goal[by] = what.walk;
  else view.mood(what.mood, by);
}
/** The world of the legend changes. */
function change(what: Change) {
  if ('turn' in what) turnDial(what.turn, what.to, what.sec);
  else sound.toll(what.toll);
}
function split() {
  sound.rend();
  view.jolt(1);
  if (opt.flash) box.classList.add('torn');
  setTimeout(() => box.classList.remove('torn'), 3400);
}
/** One tick of the beasts on the set; they go where they have been told to and never fight. */
function act(s: Shot, goal: (number | undefined)[]) {
  const w = live.world;
  const way = (f: Fighter, g?: number) => (g === undefined || Math.abs(g - f.x) < 40 ? 0 : g > f.x ? R : L);
  for (const f of [...w.f, ...(aside?.f ?? [])]) if (f.state === 'taunt' && f.t > 58) set(f, 'idle');
  step(w, way(w.f[0], goal[0]), way(w.f[1], goal[1]));
  w.clock = 3600;
  // whoever has no part in the shot stays far away
  if (alone(s)) w.f[1].x = w.f[0].x + 9000 * (s.look ?? 1);
  if (aside) {
    step(aside, way(aside.f[0], goal[2]), 0);
    aside.clock = 3600;
    aside.f[1].x = aside.f[0].x + 9000 * s.third![2];
  }
}
/** One tick of a film. Answers whether there was one: then nobody else has to do anything. */
export function roll(): boolean {
  if (!reel) {
    if (left?.w !== live.world) return false;
    act(left.s, []);
    wonders();
    view.events(live.world);
    return true;
  }
  if (reel.dark) return true;
  const s = reel.shots[reel.i],
    was = reel.t,
    now = (reel.t += reel.rate / 60),
    read = line(s, now);
  say(read?.[2] ?? '', read && (read[1] - read[0]) / reel.rate);
  if (s.named !== undefined && was <= s.named && now > s.named) {
    const c = s.cast![0];
    plate.style.setProperty('--c', COLOR[c]);
    plate.innerHTML = `${EMBLEM[c]}<b>${NAME[c]}</b><span>${s.note ?? TITLE[c]}</span>`;
    plate.classList.add('on');
    // two do not speak at once: a name the teller is about to say is only shown
    if (!cfg.teller || !line(s, now + 0.8)) sound.hail('grown', NAME[c], { good: true });
  }
  tickDials();
  if (s.cast) {
    act(s, reel.goal);
    if (alone(s) && !s.cast[2]) reel.where += (live.world.f[0].x * MM - reel.where) * 0.09;
    wonders();
  }
  for (const [, what, by = 0] of due(s, was, now))
    if (what === 'crack') split();
    else if (what === 'rap') {
      sound.below();
      input.buzz(60, 0.8);
      const e = document.createElement('i');
      box.querySelector('.den')!.append(e);
      setTimeout(() => e.remove(), 2600);
    } else if (what === 'ring') {
      knock();
      sound.below();
      input.buzz(60, 0.8);
      view.jolt(0.5);
    } else if (what === 'hammer') {
      blow.value = 0;
      sound.toll('strike');
      view.jolt(1);
      if (opt.flash) white();
    } else if (what === 'title') box.classList.add('named');
    else if ('turn' in what || 'toll' in what) change(what);
    else obey(what, by);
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
  if (r.i + 1 >= r.shots.length) return finish();
  cut(r.i + 1).catch((e) => {
    console.error(e);
    if (reel === r) finish(!live.awake);
  });
}
/** Begins the opening; `then` = what follows it. */
export const screen = (then: () => void) =>
  play(REEL, false, () => {
    cfg.told = true;
    save();
    then();
  });
/** The legend of the Oak, before everything else. Whoever cuts it short has had enough of films for now. */
export const legend = (then: (cut: boolean) => void, from = 0) =>
  play(
    SAGA,
    false,
    (cut) => {
      cfg.heard = TELLING;
      save();
      then(cut);
    },
    from,
  );
/** Everybody sees it once, those too who have played for a long time. */
export const unheard = () => cfg.heard < TELLING && !early.size;

/** Plays a film. If `stays`, its last picture lives on behind whatever `then` puts on the screen. */
export function play(shots: readonly Shot[], stays: boolean, then: (cut: boolean) => void, from = 0) {
  if (reel) return;
  show('over');
  menu.hidden = true;
  if (!stays) live.trip = null;
  opt.dex = null;
  left = null;
  reel = { shots, stays, i: 0, t: 0, rate: 1, dark: true, mine: claim(), then, goal: [], where: 0, born: performance.now() };
  box.hidden = false;
  box.className = 'dark';
  $('#game').dataset.film = '1';
  sound.unlock();
  sound.film(shots[0].tune ?? 'heart', null, true);
  $('#load').className = 'off';
  const r = reel;
  cut(from).catch((e) => {
    console.error(e);
    if (reel === r) finish(true);
  });
}
function finish(lost = false, short = false) {
  const r = reel!,
    s = r.shots[r.i];
  reel = null;
  // the last picture stays if it is really there, whole or cut short
  left = r.stays && !lost && !r.dark && s.cast ? { s, w: live.world } : null;
  if (!left) {
    opt.film = opt.third = null;
    still();
  }
  live.ai = [idle, idle];
  live.loading = false;
  delete $('#game').dataset.film;
  view.mood(null);
  hush();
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
  r.then(short);
}
/** A press goes on to the next shot; `all` = the whole opening is over. */
export function press(all = false): boolean {
  if (!reel) return false;
  if (performance.now() - reel.born < 350) return true;
  if (all) finish(false, true);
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
