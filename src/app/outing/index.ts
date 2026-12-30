import { GROWN, create, resume, rival, save as keep, settle, stageOf, step, type HeroId, type Quest } from '../../quest';
import { MM } from '../../render/units';
import { season } from '../../render/quest/season';
import { SCRIPTS, script as told } from '../../tale/quest/book';
import { CUBS, small } from '../../tale/quest/cubs';
import { SEEN, greet } from '../../tale/quest/seen';
import type { Script, Way, Words } from '../../tale/quest';
import { BEASTS } from '../../cast';
import type { Place } from '../../lands';
import { VILLAINS } from '../../sim/types';
import { talk } from '../../ui/talk';
import type { Talk } from '../../tale';
import { $, flash, game, go, idle, input, live, menu, opt, sound, view } from '../desk';
import { awake, claim, fight, show } from '../match';
import { borrow, cfg, giveBack, save } from '../settings';
import { COLOR, NAME } from '../words';
import { DEX } from '../../story';
import { face } from '../faces';
import { say } from '../calls';
import { aloud, decree, hush as quiet, recount } from '../speech';
import { calm, grow, open } from './ascent';
import { arrive, lower, mutter, raise, refresh, riddle, veil } from './panel';
import { bow, dusk, flee, gloom, master, night, regard, swell, reign, worm } from './rulers';
import { RULERS } from './she';
import '../../ui/outing.css';

/** The adventure on the screen: it begins, somebody talks, somebody fights, somebody falls and gets up, and it ends. */

let q: Quest | null = null,
  hero: HeroId = 'siroman',
  script: Script = SCRIPTS[0];
/** Grains taken one right after another sound like steps of a scale. */
let run = 0,
  runT = 0;
/** Something else than walking goes on: words, a curtain. */
let busy = false;
export const away = () => !!q;
export const afoot = () => !!q && !go.duel;
export const quest = () => q;

/** Everybody keeps his own place on every road. */
const key = () => `${hero}/${script.level.id}`;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const store = () => {
  if (!q) return;
  const was = cfg.quest[key()],
    now = keep(q);
  cfg.quest = { ...cfg.quest, [key()]: { ...now, whole: was?.whole || q.phase === 'done', ends: was?.ends } };
  save();
};
/** Puts the hero into his country; `false` = somebody else has taken the picture meanwhile. */
async function enter(at: Quest) {
  const mine = claim(),
    { place } = at.level;
  live.loading = true;
  const [set] = await Promise.all([
    view.fighters(hero, hero, { alt: false, echo: false, dex: false, full: true, forms: [at.w.f[0].form, 0], seats: [] }),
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
export async function setOut(n: number, me: HeroId, fresh: boolean) {
  if (busy) return;
  busy = true;
  cfg.hero = hero = me;
  const s = (script = told(n, me));
  reign(s, me);
  const old = cfg.quest[key()];
  green = fresh || !old || old.baba < 0;
  if (fresh && old) cfg.quest = { ...cfg.quest, [key()]: { ...blank(), whole: old.whole, ends: old.ends } };
  borrow({
    mode: 'cpu',
    me,
    foe: rival(s.level, me)!,
    stage: { me: 1, foe: 1 },
    place: s.level.place,
  });
  live.trip = null;
  live.row = [0, 0];
  menu.inert = true;
  curtain(true);
  await wait(live.awake ? 420 : 0);
  q = create(s.level, fresh ? undefined : old, me);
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
  raise(s, me);
  show('play');
  await wait(60);
  curtain(false);
  busy = false;
  if (fresh || !old || old.baba < 0) arrive(s.name, `Місія ${s.n}`);
}
/** He has not beaten anybody yet. */
let green = false;
const blank = () => ({ baba: -1, grains: [], feathers: [], done: [], purse: 0, falls: 0, ticks: 0 });
const curtain = (on: boolean) => $('#dusk').classList.toggle('on', on);
/** Out of the pause: once more from the last stone woman. */
function again() {
  if (!q) return;
  q = create(script.level, keep(q), hero);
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
  live.anthem = undefined;
  busy = false;
  go.quest = null;
  go.duel = null;
  lower();
  calm();
  quiet();
  delete game.dataset.quest;
  delete game.dataset.done;
  input.open = false;
  sound.ear = 0;
  view.abandon();
  season(script.level.place, null);
  giveBack();
  save();
  await home();
}

/** Which head of the one who rules here is awake. */
const crest = (at: Quest) => at.foes.find((e) => e.kind === at.level.boss)?.head ?? 0;
/** Words that stop everything: the menu lends its place to them. */
async function speak(lines: Words, near?: typeof view.close) {
  const mine = q,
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
      name: stageOf(q!) ? NAME : { ...NAME, [hero]: DEX[hero].stages[0].name },
      color: { ...COLOR, [other]: she.color },
      // whoever rules here is no beast of the ring, and has a voice like nobody else
      voice: (c, text) =>
        void (c === other
          ? decree(script.level.boss, text, crest(mine!))
          : c
            ? aloud(c, text, c === hero, c === hero ? stageOf(mine!) : 1)
            : text
              ? recount(text)
              : quiet()),
      face: (c, stage, tint) => (c === other ? she.face() : face(c, c === hero ? stageOf(mine!) : stage, tint)),
    },
    () => sound.ui(),
  );
  delete game.dataset.words;
  view.close = null;
  busy = false;
  return whole && q === mine && !!q;
}
/** The script in the mouth he has now: as long as he is little, he talks like a little one. */
const spoken = () => (q && !stageOf(q) ? small(script, hero) : script);
async function converse(id: string) {
  if (!(await speak(spoken().talks[id], script.near?.[id]))) return;
  input.clear();
  resume(q!);
  show('play');
}
/** Somebody bars the way: a fight by the rules of the ring, on the very meadow where they have met. */
async function duel(id: string) {
  const here = q!;
  // whoever stands there has seen him grow, just a moment ago
  const words = script.talks[id],
    fresh = here.done.has(GROWN) && 'x' in (here.level.growth ?? {});
  if (!(await speak(fresh ? greet(hero, rival(here.level, hero) as HeroId, words) : words))) return;
  store();
  // whoever bars the way is as far grown as he is
  cfg.stage = { me: stageOf(here), foe: stageOf(here) };
  go.duel = (won) => void back(here, won);
  delete game.dataset.quest;
  delete game.dataset.done;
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
const SONGS: Partial<Record<Place, string>> = { forest: 'cuckoo', bridge: 'water', nava: 'pack', lukomore: 'gulls' };
/** Where one looks from while they talk: with a hearth between them both have to be seen, however narrow the screen is. */
const round = ({ hearth }: Quest, x: number) => (hearth ? { x: hearth.x * MM, z: 8.6, half: 7, words: true } : { x, z: 7.4 });
/** Whoever ruled here has found peace, and the country with him. */
async function finale() {
  const here = q!;
  store();
  riddle(null);
  calm();
  const her = here.foes.find((e) => e.kind === here.level.boss)!,
    x = ((her.x + here.w.f[0].x) / 2) * MM;
  if (!(await speak(script.peace, round(here, x)))) return;
  const way = await fork(here);
  if (q !== here) return;
  if (way && !(await speak(way.first, round(here, x)))) return;
  dawn(here, x, way);
}
/** He has to say himself what is to be done with whoever he has beaten. */
function fork(here: Quest) {
  const { choice } = script;
  if (!choice) return Promise.resolve(undefined);
  const f = here.w.f[0];
  // one looks at whom one speaks of
  f.facing = f.x < (here.foes.find((e) => e.kind === script.level.boss)?.x ?? f.x) ? 1 : -1;
  const seen = cfg.quest[key()]?.ends ?? [];
  input.clear();
  $('#trek').hidden = true;
  show('over');
  menu.className = 'panel over fork';
  menu.innerHTML = `<h1>${choice.ask}</h1><div>${choice.ways
    .map(
      (w, i) =>
        `<button type="button" class="way" id="way${i}"><b>${w.label}</b><span>${w.note}</span>${seen.includes(w.id) ? `<small>Уже було: ${w.name}</small>` : ''}</button>`,
    )
    .join('')}</div>`;
  view.close = here.hearth ? { ...round(here, 0), z: 10.5 } : { x: here.w.f[0].x * MM, z: 10.5 };
  return new Promise<Way>((done) => {
    const all = choice.ways.map((_, i) => $(`#way${i}`));
    all.forEach((b, i) => {
      b.onclick = () => {
        sound.ui(true);
        menu.onkeydown = null;
        $('#trek').hidden = false;
        done(choice.ways[i]);
      };
    });
    menu.onkeydown = (e) => {
      if (!/^Arrow/.test(e.key)) return;
      e.preventDefault();
      all[document.activeElement === all[0] ? 1 : 0].focus();
    };
    // nothing is chosen for him: whoever still hammers a button must not decide by it
    setTimeout(() => all[0].focus({ preventScroll: true }), 700);
  });
}
/** The country changes, somebody sings first, and the last words are said. */
async function dawn(here: Quest, x: number, way?: Way) {
  if (way) {
    const old = cfg.quest[key()];
    cfg.quest = { ...cfg.quest, [key()]: { ...old, ends: [...new Set([...(old.ends ?? []), way.id])] } };
    save();
  }
  input.clear();
  show('play');
  busy = true;
  $('#trek').classList.add('still');
  view.spring(way?.id);
  // where there is a hearth, everything happens round it, and the sky over it
  const { hearth } = here;
  if (hearth) x = hearth.x * MM;
  game.dataset.done = '1';
  view.close = { x, z: hearth ? 15 : 17, y: hearth ? 1.7 : 0, half: hearth ? 7.2 : 0 };
  sound.radiance(1.6);
  if (opt.flash) flash.animate([{ opacity: 0.5 }, { opacity: 0 }], 1400);
  await wait(3200);
  if (q !== here) return;
  sound.way(way?.id ?? SONGS[script.level.place] ?? 'lark');
  if (way) sound.recite((live.anthem = way.song));
  await wait(3400);
  if (q !== here) return;
  if (!(await speak(way?.last ?? script.spring, { x, z: hearth ? 11.5 : 9, y: hearth ? 0.7 : 0, half: hearth ? 7.2 : 0, words: !!hearth })))
    return;
  $('#trek').classList.remove('still');
  delete game.dataset.done;
  summary(here, way);
}
function summary(here: Quest, end?: Way) {
  const { level } = script,
    m = Math.floor(here.ticks / 3600),
    s = String(Math.floor(here.ticks / 60) % 60).padStart(2, '0');
  const follows = SCRIPTS[script.n]; // they are counted from one
  view.close = { x: here.w.f[0].x * MM, z: 12 };
  $('#trek').hidden = true;
  show('over');
  menu.className = 'panel over outing-end';
  const quills =
    script.feathers.map((t, i) => (here.feathers.has(i) ? `<li class="on">${t}</li>` : '')).join('') +
    (here.feathers.size < script.feathers.length ? `<li>${script.lost}</li>` : '');
  const ways = script.choice?.ways ?? [],
    seen = cfg.quest[key()]?.ends ?? [],
    other = ways.find((w) => w !== end);
  menu.innerHTML = `<p class="step">${NAME[hero]}. Місія ${script.n}${end ? `. Фінал: ${end.name}` : ''}</p><h1>${script.name}</h1><p>${end?.ending ?? script.ending}</p><div class="sheet"><dl><div><dt>Зерна</dt><dd>${here.grains.size} з ${level.grains.length}</dd></div><div><dt>Пера</dt><dd>${here.feathers.size} з ${level.feathers.length}</dd></div><div><dt>Падінь</dt><dd>${here.falls}</dd></div><div><dt>Час</dt><dd>${m}:${s}</dd></div>${end ? `<div><dt>Фіналів</dt><dd>${seen.length} з ${ways.length}</dd></div>` : ''}</dl></div><ul class="visions">${quills}</ul><p class="next">${script.next}</p>${follows ? `<button class="btn go" id="on">Далі: ${follows.name}</button><div class="rest"><button class="btn" id="home">До головної</button>` : '<button class="btn go" id="on">До головної</button><div class="rest">'}${other ? `<button class="btn" id="else">Обрати інакше</button>` : ''}<button class="btn" id="re">Пройти ще раз</button><button class="btn" id="other">Інший герой</button></div>`;
  const me = hero,
    n = script.n - 1,
    walk = async (to: number) => {
      await leave(() => {});
      // whoever has already begun the next road goes on from where he stopped
      const old = cfg.quest[`${me}/${SCRIPTS[to].level.id}`];
      await setOut(to, me, to === n || !old || old.done.includes(SCRIPTS[to].level.boss));
    };
  $('#on').onclick = () => void (follows ? walk(n + 1) : leave());
  $('#other').onclick = () => void leave(() => go.heroes(n));
  if (follows) $('#home').onclick = () => void leave();
  $('#re').onclick = () => void walk(n);
  if (other) $('#else').onclick = () => void rethink(here);
  $('#on').focus({ preventScroll: true });
  sound.hail('winner', NAME[hero], { good: true });
}

/** Back to the moment before the last word: the country forgets what has come of it. */
async function rethink(here: Quest) {
  curtain(true);
  await wait(420);
  if (q !== here) return;
  live.anthem = undefined;
  view.wane();
  curtain(false);
  const way = await fork(here),
    x = here.w.f[0].x * MM;
  if (q !== here) return;
  if (way && !(await speak(way.first, round(here, x)))) return;
  await dawn(here, x, way);
}
function react(here: Quest) {
  view.tell(here);
  const f = here.w.f[0];
  sound.ear = f.x;
  sound.events(here.w);
  for (const e of here.w.events) {
    if (e.type === 'super') say((f.form < 0 ? BEASTS[hero].cub : BEASTS[hero]).great.super);
    else if (e.type === 'parry') input.buzz(30, 0.5);
  }
  if (runT && !--runT) run = 0;
  open(here);
  for (const e of here.events) {
    if (e.type === 'growth') {
      grow(e, hero);
      if (e.what === 'done') {
        store();
        const { boss } = here.level;
        if (boss === 'serpent' || boss === 'cloak') regard(SEEN[hero][boss], crest(here));
      }
    } else if (e.type === 'warn' || e.type === 'deed' || e.type === 'hurt') sound.way(`${e.type} ${e.kind}`, e.x);
    else if (e.type === 'fell') {
      sound.way(e.kind === 'cinder' ? 'boom' : 'fell', e.x);
      if (green && !stageOf(here)) mutter({ who: 'me', text: CUBS[hero].first }, 3);
      green = false;
    } else if (e.type === 'clank') sound.way('clank', e.x);
    else if (e.type === 'answer' || e.type === 'right' || e.type === 'wrong' || e.type === 'tinder') sound.way(e.type, e.x, e.n);
    else if (e.type === 'lit') {
      const word = script.asides[e.id];
      sound.way(word ? 'unlock' : 'lit', e.x, e.n);
      if (word) mutter(word);
    } else if (e.type === 'flock') sound.way(`flock ${e.what}`, e.x);
    else if (e.type === 'snuffed') dusk(() => q === here && !here.hearth?.lit);
    else if (e.type === 'grain') {
      sound.way('grain', e.x, run++);
      runT = 42;
    } else if (
      'x' in e &&
      e.type !== 'howl' &&
      e.type !== 'hail' &&
      e.type !== 'stair' &&
      e.type !== 'lady' &&
      e.type !== 'leshy' &&
      e.type !== 'serpent' &&
      e.type !== 'shadow' &&
      e.type !== 'cloak' &&
      e.type !== 'vyr' &&
      e.type !== 'tide' &&
      e.type !== 'beat' &&
      e.type !== 'chase'
    )
      sound.way(e.type, e.x);
    if (e.type === 'hurt' && e.heavy) input.buzz(16, 0.4);
    if (e.type === 'feather') {
      say('Золоте перо');
      mutter({ text: script.feathers[here.level.feathers.findIndex((f) => f.x === e.x)] }, 7);
      store();
    } else if (e.type === 'baba') {
      mutter({ who: '', text: script.babas[here.baba], stone: true });
      store();
    } else if (e.type === 'howl') sound.way('howled');
    else if (e.type === 'hail' || e.type === 'stair') sound.way(`${e.type} ${hero}`, e.x);
    else if (e.type === 'sign') {
      sound.way('sign');
      mutter({ who: 'me', text: spoken().signs[e.id] ?? spoken().signs[''] });
      store();
    } else if (e.type === 'aside') mutter(spoken().asides[e.id], script.asides[e.id].hint ? 7 : 5.5);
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
        mutter({ text: 'Вдар по снопу з правильною відповіддю', hint: true }, 5);
        riddle(r.ask, r.answers);
      } else if (e.what === 'right' || e.what === 'wrong') {
        riddle(null);
        mutter({ who: 'she', text: e.what === 'right' ? script.right : script.wrong }, 3.5);
      } else if (e.what === 'split') mutter({ who: 'she', text: 'Котра з нас справжня? Подивись під ноги.' }, 4);
      else if (e.what === 'kneel') bow();
    } else if (e.type === 'leshy') master(e);
    else if (e.type === 'serpent') worm(e);
    else if (e.type === 'shadow') gloom(e);
    else if (e.type === 'cloak') night(e);
    else if (e.type === 'vyr') swell(e);
    else if (e.type === 'tide') sound.way(`tide ${e.what}`, e.x);
    else if (e.type === 'beat') {
      sound.way('beat', e.x, e.n);
      input.buzz(70, 0.9);
    } else if (e.type === 'hush') sound.way('hush');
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
