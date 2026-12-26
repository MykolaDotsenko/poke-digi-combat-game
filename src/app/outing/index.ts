import { create, resume, save as keep, settle, step, type Quest, type QuestEvent } from '../../quest';
import { MM } from '../../render/units';
import { season } from '../../render/quest/season';
import { script as meadows } from '../../tale/quest/meadows';
import { script as forest } from '../../tale/quest/forest';
import { script as bridge } from '../../tale/quest/bridge';
import { script as nava } from '../../tale/quest/nava';
import type { Script, Words } from '../../tale/quest';
import type { Place } from '../../lands';
import { VILLAINS } from '../../sim/types';
import { talk } from '../../ui/talk';
import type { Talk } from '../../tale';
import { $, flash, game, go, idle, input, live, menu, opt, sound, view } from '../desk';
import { awake, claim, fight, show } from '../match';
import { borrow, cfg, giveBack, save } from '../settings';
import { COLOR, NAME } from '../words';
import { face } from '../faces';
import { say } from '../calls';
import { arrive, lower, mutter, raise, refresh, riddle, veil } from './panel';
import { RULERS } from './she';
import '../../ui/outing.css';

/** The adventure on the screen: it begins, somebody talks, somebody fights, somebody falls and gets up, and it ends. */

export const SCRIPTS: readonly Script[] = [meadows, forest, bridge, nava];
let q: Quest | null = null,
  script: Script = meadows;
/** Grains taken one right after another sound like steps of a scale. */
let run = 0,
  runT = 0;
/** Something else than walking goes on: words, a curtain. */
let busy = false;
export const away = () => !!q;
export const afoot = () => !!q && !go.duel;
export const quest = () => q;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const store = () => {
  if (!q) return;
  const was = cfg.quest[script.level.id],
    now = keep(q);
  cfg.quest = { ...cfg.quest, [script.level.id]: { ...now, whole: was?.whole || q.phase === 'done' } };
  save();
};
/** Puts the hero into his country; `false` = somebody else has taken the picture meanwhile. */
async function enter(at: Quest) {
  const mine = claim(),
    { hero, place } = at.level;
  live.loading = true;
  const [set] = await Promise.all([
    view.fighters(hero, hero, { alt: false, echo: false, dex: false, full: true, forms: [0, 0], seats: [] }),
    view.fetch(place),
  ]);
  if (!mine() || !(await view.go(place)) || !mine()) return false;
  opt.dex = opt.film = opt.third = null;
  opt.menu = false;
  set();
  live.world = at.w;
  live.ai = [idle, idle];
  live.guest = '';
  live.place = place;
  await view.roam(at);
  if (!mine()) return false;
  view.rouse(true);
  view.frame(at.w, 0, 0, 0, false);
  await view.warm();
  view.rouse(false);
  if (!mine()) return false;
  input.clear();
  live.acc = 0;
  live.loading = false;
  awake();
  return true;
}
/** The road begins, or goes on from the last stone woman. */
export async function setOut(s: Script, fresh: boolean) {
  if (busy) return;
  busy = true;
  script = s;
  const old = cfg.quest[s.level.id];
  if (fresh && old) cfg.quest = { ...cfg.quest, [s.level.id]: { ...blank(), whole: old.whole } };
  borrow({
    mode: 'cpu',
    me: s.level.hero,
    foe: s.level.triggers.find((t) => t.duel)?.duel ?? 'zivra',
    stage: { me: 1, foe: 1 },
    place: s.level.place,
  });
  live.trip = null;
  live.row = [0, 0];
  menu.inert = true;
  curtain(true);
  await wait(live.awake ? 420 : 0);
  q = create(s.level, fresh ? undefined : old);
  go.quest = { again, leave, from: s.shelter ? `Від останнього ${s.shelter}` : 'Від останньої баби' };
  try {
    if (!(await enter(q))) throw new Error('taken');
  } catch (e) {
    if ((e as Error).message !== 'taken') console.error(e);
    menu.inert = busy = false;
    curtain(false);
    return void leave();
  }
  menu.inert = false;
  game.dataset.quest = '1';
  input.open = true;
  input.solo = true;
  raise(s);
  show('play');
  await wait(60);
  curtain(false);
  busy = false;
  if (fresh || !old || old.baba < 0) arrive(s.name, `Розділ ${s.n}`);
}
const blank = () => ({ baba: -1, grains: [], feathers: [], done: [], purse: 0, falls: 0, ticks: 0 });
const curtain = (on: boolean) => $('#dusk').classList.toggle('on', on);
/** Out of the pause: once more from the last stone woman. */
function again() {
  if (!q) return;
  q = create(script.level, keep(q));
  busy = true;
  curtain(true);
  void wait(320).then(async () => {
    if (!q) return;
    live.world = q.w;
    await view.roam(q);
    riddle(null);
    show('play');
    input.clear();
    curtain(false);
    busy = false;
  });
}
/** Home, wherever he is now. */
export async function leave(home: () => Promise<void> | void = go.doors) {
  if (q && !go.duel) store();
  q = null;
  busy = false;
  go.quest = null;
  go.duel = null;
  lower();
  delete game.dataset.quest;
  input.open = false;
  sound.ear = 0;
  view.abandon();
  season(script.level.place, null);
  giveBack();
  save();
  await home();
}

/** Words that stop everything: the menu lends its place to them. */
async function speak(lines: Words, near?: { x: number; z: number; y?: number }) {
  const mine = q,
    hero = script.level.hero,
    other = VILLAINS[0],
    she = RULERS[script.level.boss];
  input.clear();
  busy = true;
  view.close = near ?? { x: q!.w.f[0].x * MM + 1.6 * q!.look, z: 7.6 };
  game.dataset.words = '1';
  show('over');
  menu.className = 'panel talk out';
  menu.style.setProperty('--c', COLOR[hero]);
  const whole = await talk(
    menu,
    lines.map(([w, t]) => [w === 'she' ? 'foe' : w, t]) as unknown as Talk,
    {
      me: hero,
      foe: other,
      guest: she.name,
      name: NAME,
      color: { ...COLOR, [other]: she.color },
      face: (c, stage, tint) => (c === other ? she.face() : face(c, stage, tint)),
    },
    () => sound.ui(),
  );
  delete game.dataset.words;
  view.close = null;
  busy = false;
  return whole && q === mine && !!q;
}
async function converse(id: string) {
  if (!(await speak(script.talks[id], script.near?.[id]))) return;
  input.clear();
  resume(q!);
  show('play');
}
/** Somebody bars the way: a fight by the rules of the ring, on the very meadow where they have met. */
async function duel(id: string) {
  const here = q!;
  if (!(await speak(script.talks[id]))) return;
  store();
  go.duel = (won) => void back(here, won);
  delete game.dataset.quest;
  $('#trek').hidden = true;
  input.open = false;
  sound.ear = 0;
  season(here.level.place, here.w.f[0].x * MM);
  view.leave();
  live.fell = undefined;
  await fight();
  if (live.world === here.w && q === here) await back(here, false); // it could not be fetched
}
async function back(here: Quest, won: boolean) {
  if (q !== here) return;
  go.duel = null;
  curtain(true);
  busy = true;
  await wait(420);
  settle(here, won);
  if (!(await enter(here).catch(() => false))) return void leave();
  game.dataset.quest = '1';
  $('#trek').hidden = false;
  input.open = true;
  input.clear();
  show('play');
  curtain(false);
  busy = false;
  if (!won) mutter(script.beaten);
  store();
}
/** Who sings first when it is over. */
const SONGS: Partial<Record<Place, string>> = { forest: 'cuckoo', bridge: 'water', nava: 'pack' };
/** Whoever ruled here has found peace, and the country with him. */
async function finale() {
  const here = q!;
  store();
  riddle(null);
  const her = here.foes.find((e) => e.kind === here.level.boss)!,
    x = ((her.x + here.w.f[0].x) / 2) * MM;
  if (!(await speak(script.peace, { x, z: 7.4 }))) return;
  input.clear();
  show('play');
  busy = true;
  $('#trek').classList.add('still');
  view.spring();
  view.close = { x, z: 17 };
  sound.radiance(1.6);
  if (opt.flash) flash.animate([{ opacity: 0.5 }, { opacity: 0 }], 1400);
  await wait(3200);
  if (q !== here) return;
  sound.way(SONGS[script.level.place] ?? 'lark');
  await wait(3400);
  if (q !== here) return;
  if (!(await speak(script.spring, { x, z: 9 }))) return;
  $('#trek').classList.remove('still');
  summary(here);
}
function summary(here: Quest) {
  const { level } = script,
    m = Math.floor(here.ticks / 3600),
    s = String(Math.floor(here.ticks / 60) % 60).padStart(2, '0');
  const follows = SCRIPTS[SCRIPTS.indexOf(script) + 1];
  view.close = { x: here.w.f[0].x * MM, z: 12 };
  $('#trek').hidden = true;
  show('over');
  menu.className = 'panel over outing-end';
  const quills =
    script.feathers.map((t, i) => (here.feathers.has(i) ? `<li class="on">${t}</li>` : '')).join('') +
    (here.feathers.size < script.feathers.length ? `<li>${script.lost}</li>` : '');
  menu.innerHTML = `<p class="step">Розділ ${script.n}</p><h1>${script.name}</h1><p>${script.ending}</p><div class="sheet"><dl><div><dt>Зерна</dt><dd>${here.grains.size} з ${level.grains.length}</dd></div><div><dt>Пера</dt><dd>${here.feathers.size} з ${level.feathers.length}</dd></div><div><dt>Падінь</dt><dd>${here.falls}</dd></div><div><dt>Час</dt><dd>${m}:${s}</dd></div></dl></div><ul class="visions">${quills}</ul><p class="next">${script.next}</p>${follows ? `<button class="btn go" id="on">Далі: ${follows.name}</button><button class="btn" id="home">До головної</button>` : '<button class="btn go" id="on">До головної</button>'}<button class="btn" id="re">Пройти ще раз</button>`;
  const walk = async (s: Script) => {
    await leave(() => {});
    await setOut(s, true);
  };
  $('#on').onclick = () => void (follows ? walk(follows) : leave());
  if (follows) $('#home').onclick = () => void leave();
  $('#re').onclick = () => void walk(script);
  $('#on').focus({ preventScroll: true });
  sound.hail('winner', NAME[level.hero], { good: true });
}

/** What the master of the forest says to all this. */
let sought = false;
function master(e: Extract<QuestEvent, { type: 'leshy' }>) {
  sound.way(`leshy ${e.what}`, e.x);
  if (e.what === 'rise') {
    sought = false;
    say(script.boss, true);
  } else if (e.what === 'small') {
    if (!sought) mutter({ text: 'Він під одним із трьох горбів. {special} виття покаже, під котрим. Тоді бий', hint: true }, 8);
    else mutter({ who: 'she', text: 'Нема мене. Самий мох.' }, 3);
    sought = true;
  } else if (e.what === 'found' || e.what === 'wrong') mutter({ who: 'she', text: e.what === 'found' ? script.right : script.wrong }, 3);
  else if (e.what === 'kneel') bow();
}
/** The one under the bridge, and which of his heads has the word. */
let warned = false;
const HEADS = ['', 'Жар стомився. Тепер Дим!', 'Що? Де? Я не спала!'];
function worm(e: Extract<QuestEvent, { type: 'serpent' }>) {
  sound.way(`serpent ${e.what}`, e.x);
  if (e.what === 'rise') {
    warned = false;
    say(script.boss, true);
  } else if (e.what === 'inhale' && !warned) {
    warned = true;
    mutter({ text: 'Вдихає! На сковороди, або {special} виття, і він удавиться', hint: true }, 3.4);
  } else if (e.what === 'choke') mutter({ who: 'she', text: 'Кха! Кха-кха! Стукніть хтось по спині!' }, 3);
  else if (e.what === 'head') mutter({ who: 'she', text: HEADS[e.n] }, 3.5);
  else if (e.what === 'kneel') bow();
}
/** The one who has no face of its own, and those who answer. */
let told = 0;
const LIES = ['', 'Не вий! Вони сплять!', 'Лишайся. Будь ласка, лишайся.'];
function gloom(e: Extract<QuestEvent, { type: 'shadow' }>) {
  sound.way(`shadow ${e.what}`, e.x);
  if (e.what === 'rise') {
    told = 0;
    say(script.boss, true);
    mutter({ text: 'У темряві вона міцна. {special} виття дає їй тіло', hint: true }, 6);
  } else if (e.what === 'gather') {
    if (told < 2) mutter({ text: 'Вона втягує світло! {special} виття, зараз', hint: true }, 3);
  } else if (e.what === 'answer') {
    if (!told++) mutter({ who: '', text: 'З темряви відповіли. Семеро. Далеко, але відповіли.' }, 5);
  } else if (e.what === 'choke') mutter({ who: 'she', text: 'Світло! Прибери!' }, 3);
  else if (e.what === 'grow') mutter({ who: 'she', text: LIES[e.n] }, 3.5);
  else if (e.what === 'kneel') bow();
}
/** The fire on the bridge. */
function flee(what: Extract<QuestEvent, { type: 'chase' }>['what'], x: number) {
  sound.way(`chase ${what}`, x);
  if (what === 'start')
    mutter({ text: script.level.dusk ? '{special} виття притримає темряву' : '{special} виття притримає вогонь', hint: true }, 4);
  else if (what === 'over') mutter({ who: 'me', text: 'Відстав. Хвіст цілий.' }, 3.5);
}
/** The last blow of the chapter goes by slowly. */
function bow() {
  riddle(null);
  live.slowmo = 1.6;
  if (opt.flash) flash.animate([{ opacity: 0.7 }, { opacity: 0 }], 700);
}
function react(here: Quest) {
  view.tell(here);
  const hero = here.w.f[0];
  sound.ear = hero.x;
  sound.events(here.w);
  for (const e of here.w.events) {
    if (e.type === 'surge' && hero.form > 0) sound.hail('grown', NAME[hero.char], { good: true });
    else if (e.type === 'super') say('Клич зграї!');
    else if (e.type === 'parry') input.buzz(30, 0.5);
  }
  if (runT && !--runT) run = 0;
  for (const e of here.events) {
    if (e.type === 'warn' || e.type === 'deed' || e.type === 'hurt') sound.way(`${e.type} ${e.kind}`, e.x);
    else if (e.type === 'fell') sound.way(e.kind === 'cinder' ? 'boom' : 'fell', e.x);
    else if (e.type === 'clank') sound.way('clank', e.x);
    else if (e.type === 'answer' || e.type === 'right' || e.type === 'wrong') sound.way(e.type, e.x, e.n);
    else if (e.type === 'grain') {
      sound.way('grain', e.x, run++);
      runT = 42;
    } else if (
      'x' in e &&
      e.type !== 'howl' &&
      e.type !== 'lady' &&
      e.type !== 'leshy' &&
      e.type !== 'serpent' &&
      e.type !== 'shadow' &&
      e.type !== 'chase'
    )
      sound.way(e.type, e.x);
    if (e.type === 'hurt' && e.heavy) input.buzz(16, 0.4);
    if (e.type === 'feather') {
      say('Золоте перо');
      mutter({ text: script.feathers[here.level.feathers.findIndex((f) => f.x === e.x)] }, 7);
      store();
    } else if (e.type === 'baba') {
      mutter({ who: '', text: script.babas[here.baba] });
      store();
    } else if (e.type === 'howl') sound.way('howled');
    else if (e.type === 'sign') {
      sound.way('sign');
      mutter({ who: 'me', text: script.signs[e.id] ?? script.signs[''] });
      store();
    } else if (e.type === 'aside') mutter(script.asides[e.id], script.asides[e.id].hint ? 7 : 5.5);
    else if (e.type === 'region') {
      const r = here.level.regions[e.n];
      if (e.n) arrive(r.name);
    } else if (e.type === 'talk') void converse(e.id);
    else if (e.type === 'duel') void duel(e.id);
    else if (e.type === 'noon') {
      sound.way(`noon ${e.what}`);
      if (e.what === 'warn') mutter({ text: here.locked ? 'Сонце стає в зеніт. Під сніп!' : 'Полудень! У тінь!', hint: true }, 2.4);
      else if (e.what === 'burn' && opt.flash) flash.animate([{ opacity: 0.35 }, { opacity: 0 }], 700);
    } else if (e.type === 'lady') {
      sound.way(`lady ${e.what}`, e.x);
      const r = script.riddles[e.n];
      if (e.what === 'rise') say(script.boss, true);
      else if (e.what === 'ask') {
        riddle(r.ask, r.answers);
        mutter({ text: 'Вдар по снопу з правильною відповіддю', hint: true }, 5);
      } else if (e.what === 'right' || e.what === 'wrong') {
        riddle(null);
        mutter({ who: 'she', text: e.what === 'right' ? script.right : script.wrong }, 3.5);
      } else if (e.what === 'split') mutter({ who: 'she', text: 'Котра з нас справжня? Подивись під ноги.' }, 4);
      else if (e.what === 'kneel') bow();
    } else if (e.type === 'leshy') master(e);
    else if (e.type === 'serpent') worm(e);
    else if (e.type === 'shadow') gloom(e);
    else if (e.type === 'hush') sound.way('hush');
    else if (e.type === 'chase') flee(e.what, e.x);
    else if (e.type === 'fallen') {
      sound.way('fallen');
      riddle(null);
      input.buzz(120, 0.9);
    } else if (e.type === 'back') {
      sound.way('back');
      veil(false);
    } else if (e.type === 'done') void finale();
  }
  if (here.phase === 'dead' && here.phaseT === 74) veil(true);
  // his own hurt is felt in the hands
  if (here.safe === 45) input.buzz(40, 0.8);
}
/** One tick out there. Answers whether there was one: then the ring has nothing to do. */
export function walk(press?: number): boolean {
  if (!q || go.duel) return false;
  if (busy && q.phase === 'play') return true;
  step(q, busy ? 0 : (press ?? input.read(0)));
  react(q);
  return true;
}
export const display = (dt: number) => {
  if (!q || go.duel) return false;
  refresh(q, dt);
  sound.intense = q.locked || !!q.chase || q.w.f[0].hp < 250;
  return true;
};
