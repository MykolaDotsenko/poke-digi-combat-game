import { quietBorder } from '../render/saga/border';
import { CUB } from '../sim/constants';
import { $, call, coach, cut, game, go, hud, idle, input, live, menu, opt, sound, tip, touch, view } from './desk';
import { cfg, save, type Stage } from './settings';
import { chapterOf, foeOf, open } from '../tale';
import { ARENAS, COMMON, PLACES, type Arena, type Place } from '../lands';
import { BOSSES, VILLAINS, isBoss, type CharId, type Form, type Mods } from '../sim/types';
import { BEASTS } from '../cast';
import { createWorld } from '../sim/world';
import { ground } from './hazards';
import { Ai, type Level } from '../sim/ai';
import { COLOR, NAME } from './words';
import { onload } from '../depot';
import { gather, sum, tally, wave } from '../journey';
import { versus } from './versus';
import { between } from './score';
import { rehearse } from './speech';
import { hail } from '../banter';

/** How a fight begins: who meets whom, where, and what has to be fetched first. */

/** Automatic quality remembers what this device could manage. */
export const QUALITY = { auto: 'Графіка: авто', peak: 'Графіка: максимальна', high: 'Графіка: висока', low: 'Графіка: економна' };
export const picture = () =>
  view.quality(cfg.gfx === 'peak' ? -1 : cfg.gfx === 'high' ? 0 : cfg.gfx === 'low' ? 3 : cfg.slow, cfg.gfx === 'auto');
/** In a free fight each side comes in the stage it has chosen; on a journey everybody has to grow. */
export const free = () => cfg.mode === 'cpu' || cfg.mode === 'duo';
export const stages = (): [Stage, Stage] => (free() && !live.trip ? [cfg.stage.me, cfg.stage.foe] : [1, 1]);
const form = (s: Stage) => (s - 1) as Form;
export const mods = (s: Stage): Partial<Mods> => (s ? { fixed: (s - 1) as 0 | 1 | 2 } : CUB);
/** The chapter that is being played or is chosen in the menu. */
export const chapter = () => {
  const c = chapterOf(cfg.me, live.trip?.chapter ?? cfg.chapter[cfg.me]);
  return open(cfg.me, c, cfg.done) ? c : chapterOf(cfg.me);
};
export const last = () => live.trip?.kind === 'road' && live.trip.at === chapter().trials.length - 1;
/** What is played in this place now: its own theme and the long songs take turns from fight to fight. */
export function theme(p: Place) {
  const { tune, songs } = ARENAS[p];
  if (live.anthem) return live.anthem;
  // on the way the country sings its own song
  if (cfg.song === 'own' || live.world.boss || (go.quest && !go.duel)) return tune;
  if (cfg.song !== 'mix') return cfg.song;
  return [...songs, tune][cfg.turn % (songs.length + 1)];
}
export const score = () => {
  sound.settle(live.place);
  sound.play(
    live.screen === 'play' && last() && !live.world.boss ? 'boss' : theme(live.place),
    live.screen !== 'play' && live.screen !== 'pause' && !live.anthem,
    ARENAS[live.place].echo,
  );
};
async function travel(p: Place) {
  await view.ready;
  if (await view.go(p)) {
    live.place = p;
    score();
  }
}
export const wander = (p: Place) => void travel(p).catch(lost);
/** What the two say on their way in. Guardians have no words, and whoever has just talked on the road does not start again. */
function parley(a: CharId, b: CharId, grown: [Stage, Stage], guard?: string) {
  const { fell, trip } = live;
  live.fell = undefined;
  if (guard || cfg.mode === 'train') return;
  if (fell === undefined && !live.cold && (retry || (trip?.kind === 'road' && chapter().trials[trip.at].before))) return;
  const armed = trip ? (plan().setup.mods[1].fixed ?? 0) + 1 : grown[1];
  return hail({ c: a, stage: grown[0] }, { c: b, stage: armed }, fell);
}
/** Who used to knock from below, once he has been fed. */
export const guest = () => (cfg.done.some((d) => d.endsWith('/root')) ? BOSSES[0] : undefined);
/** Those met only in the tale, who have a page in the bestiary once their chapter has been told. */
export const guests = (): CharId[] => [
  ...(guest() ? [guest()!] : []),
  ...(cfg.done.some((d) => d.endsWith('/shrine')) ? [VILLAINS[0]] : []),
  ...(cfg.done.some((d) => d.endsWith('/nenaid')) ? [BOSSES[1]] : []),
];
/** The fight begins once more without a look at the two. */
let retry = false;
/** May the winner choose what becomes of the other one? Not in a lesson, not in a duel of the way, and not where the two still have to talk. */
function sentenced() {
  const { trip } = live;
  if (cfg.mode === 'train' || go.quest) return false;
  return trip?.kind !== 'road' || !(last() || chapter().trials[trip.at].after);
}
/** Every wish to see somebody else gets a number: only the last one may change the picture. */
let turn = 0;
/** Somebody else takes the picture over, for a film; answers whether it is still his. */
export const claim = () => {
  const mine = ++turn;
  return () => mine === turn;
};
/** The curtain opens onto a finished picture. */
export function awake() {
  if (live.awake) return;
  view.frame(live.world, 0, 0, 0);
  live.awake = true;
  $('#load').className = 'off';
}
export async function begin(demo: boolean, dex: CharId | null = null, meet = false, at?: Place): Promise<boolean> {
  const mine = ++turn,
    next = (!demo || meet) && live.trip ? plan() : null,
    a = dex ?? cfg.me,
    b = dex ?? next?.foe ?? cfg.foe,
    grown = dex ? ([1, 1] as [Stage, Stage]) : stages(),
    twins = !dex && a === b,
    echo = twins && (!demo || meet) && cfg.mode !== 'duo';
  const where = dex ? BEASTS[dex].home : (next?.place ?? at ?? scene()),
    seed = Math.floor(Math.random() * 1e9);
  let enter: () => void;
  await view.ready;
  try {
    [enter] = await Promise.all([
      view.fighters(a, b, {
        alt: twins,
        echo,
        dex: !!dex,
        full: !demo || meet || grown.some((s) => s > 1),
        // the giant brings his shape with him; everybody else grows on the way
        forms: [form(grown[0]), next && isBoss(b) ? (next.setup.mods[1].fixed as Form) : form(grown[1])],
        guest: guest(),
      }),
      travel(where),
    ]);
  } catch (e) {
    if (mine === turn) lost(e);
    return false;
  }
  if (mine !== turn) return false;
  // From here to the end nothing waits, so the old picture gives way to the new one in a single step.
  opt.dex = dex;
  opt.film = opt.third = null;
  quietBorder();
  view.daylight(where, null);
  enter();
  live.guest = next?.name ?? (echo ? 'Відлуння' : '');
  live.tally = tally();
  live.world = createWorld(a, b, {
    mods: [mods(grown[0]), mods(grown[1])],
    ...next?.setup,
    entry: rehearse(demo ? undefined : parley(a, b, grown, next?.name), !demo && cfg.mode !== 'train' && !isBoss(b)),
    ground: demo ? undefined : ground(where),
    doom: !demo && sentenced(),
    seed,
  });
  live.sign = 0;
  if (demo) {
    live.world.phase = 'fight';
    // on a tall screen they stand closer, so that both can be larger
    const wide = innerWidth < innerHeight ? 1200 : 1550;
    live.world.f[0].x = -wide;
    live.world.f[1].x = wide;
  }
  if (dex) {
    live.world.f[0].x = opt.focus > 1 ? 7000 : 0;
    live.world.f[1].x = opt.focus > 1 ? 0 : 7000;
    // grown from the first picture on, so that the page never opens on a change of form
    live.world.f[1].form = 1;
    live.world.f[1].surge = 300;
  }
  live.ai =
    demo || live.world.boss // the one from under the bottom has a mind of his own
      ? [demo ? idle : undefined, idle]
      : [undefined, next || cfg.mode === 'cpu' ? new Ai(1, next?.level ?? cfg.level, seed) : cfg.mode === 'train' ? coach : undefined];
  coach.start(!demo && cfg.mode === 'train' && !cfg.taught);
  live.hint = 0;
  if (!demo && cfg.mode !== 'train') cfg.turn = (cfg.turn + 1) % 6;
  if (!demo && (next || cfg.mode === 'cpu') && cfg.fights < 3) {
    cfg.fights++;
    live.hint = 60 * 14;
    save();
  }
  input.solo = cfg.mode !== 'duo';
  input.clear();
  live.acc = 0;
  live.lag = [1, 1];
  live.world.f[0].prev = 1023; // the press that chose “fight” must not skip the entrance
  [a, b].forEach((c, i) => {
    $(`.side.p${i + 1} .name`).textContent = NAME[c];
    $(`.meter.p${i + 1}`).style.setProperty('--c', COLOR[c]);
  });
  // Nothing moves until every shader is ready, so that the fight opens without a stutter.
  live.loading = true;
  await view.warm(live.world.hazard?.ground);
  if (mine !== turn) return false;
  live.loading = false;
  if (demo) view.ahead();
  if (!demo) live.cold = false;
  awake();
  return true;
}
/** Starts the next fight behind the picture of the two (`again`: at once), or stays in the menu if its files did not come. */
export const fight = async (again = false) => {
  // the picture of the two is up: a second press must not start a second fight behind it
  if ($('#versus').className === 'on') return;
  retry = again;
  if (!again) live.fell = undefined;
  const next = live.trip ? plan() : null,
    trial = live.trip?.kind === 'road' ? chapter().trials[live.trip.at].title : live.trip ? `Хвиля ${live.trip.at + 1}` : undefined,
    b = next?.foe ?? cfg.foe,
    place = next?.place ?? scene(),
    go = () => begin(false, null, false, place),
    ok = again
      ? await go()
      : await versus(
          {
            a: cfg.me,
            b,
            grown: stages()[0],
            stage: next ? 1 + (next.setup.mods[1].fixed ?? 0) : stages()[1],
            name: next?.name ?? (b === cfg.me && cfg.mode !== 'duo' ? 'Відлуння' : undefined),
            place,
            title: trial,
            score: live.trip ? undefined : between(),
            tint: b !== cfg.me ? '' : cfg.mode === 'duo' ? 'twin' : 'echo',
          },
          go,
        );
  if (ok) show('play');
};
/** A slim line at the top while files are on their way; quick loads never show it. */
const line = $('#wait');
let late = 0;
export function watchFiles() {
  onload((done, asked) => {
    line.style.setProperty('--k', String(done / asked));
    $('#load').style.setProperty('--k', String(done / asked));
    if (done < asked) late ||= window.setTimeout(() => line.classList.add('on'), 250);
    else {
      clearTimeout(late);
      late = 0;
      line.classList.remove('on');
    }
  });
}
/** Nothing to show yet and nothing to show it with: the first screen comes back and says why. */
export function halt(why: string, retry = false) {
  menu.hidden = $('#title').hidden = true;
  menu.inert = false;
  $('#load').className = '';
  $('#load p').textContent = why;
  $('#again').hidden = !retry;
  if (retry) $('#again').focus();
}
let sorry = 0;
function lost(e: unknown) {
  console.error(e);
  if (!live.awake) return halt('Не вдалося завантажити гру. Перевір з’єднання.', true);
  const t = $('#lost');
  t.classList.add('on');
  clearTimeout(sorry);
  sorry = window.setTimeout(() => t.classList.remove('on'), 6000);
}
export function show(s: 'menu' | 'play' | 'pause' | 'over') {
  live.screen = s;
  opt.menu = s === 'menu';
  menu.hidden = s === 'play';
  hud.hidden = s !== 'play';
  touch.hidden = s !== 'play' || !matchMedia('(pointer:coarse)').matches;
  if (s === 'play') game.dataset.playing = '1';
  else delete game.dataset.playing;
  sound.pause(s === 'pause');
  score();
  if (s !== 'play') {
    tip.hidden = true;
    for (const e of [call, cut]) e.classList.remove('on', 'long');
  }
}
/** Arenas one may choose: the cave opens for those who have been there. */
export const shown = () => PLACES.filter((p) => COMMON.includes(p) || cfg.done.some((d) => d.endsWith(`/${(ARENAS[p] as Arena).deep}`)));
/** A random arena, never the one just seen. */
const elsewhere = () => {
  const o = shown().filter((p) => p !== live.place);
  return o[Math.floor(Math.random() * o.length)];
};
/** Where the menu and free fights take place: the road shows its next stop. */
export const scene = (): Place =>
  cfg.mode === 'road'
    ? chapter().trials[saved()?.at ?? 0].place
    : cfg.mode === 'waves'
      ? wave(saved()?.at ?? 0, cfg.me, cfg.level).place
      : cfg.place === 'random'
        ? elsewhere()
        : cfg.place;
/** An unfinished journey of this very beast and difficulty can be continued. */
export const saved = () =>
  cfg.trip &&
  cfg.trip.kind === cfg.mode &&
  cfg.trip.me === cfg.me &&
  cfg.trip.level === cfg.level &&
  cfg.trip.at > 0 &&
  (cfg.mode !== 'road' || chapterOf(cfg.me, cfg.trip.chapter) === chapter())
    ? cfg.trip
    : null;
/** What the next fight of the journey looks like. */
export function plan() {
  const t = live.trip!,
    mine = gather(t.picks);
  if (t.kind === 'waves') {
    const v = wave(t.at, cfg.me, cfg.level);
    return {
      foe: v.foe,
      level: v.level,
      place: v.place,
      name: v.name,
      setup: { mods: [mine, sum({}, v.mods)] as [Mods, Mods], wins: 1, hp: t.hp },
    };
  }
  const r = chapter().trials[t.at],
    k = Math.min(5, t.falls ?? 0);
  mine.hp += k * 7;
  mine.power += k * 5;
  return {
    foe: foeOf(cfg.me, r),
    level: Math.max(0, Math.min(2, r.level + cfg.level - 1)) as Level,
    place: r.place,
    name: r.name,
    setup: {
      mods: [sum(mine, r.both), sum(sum({}, r.mods), r.both)] as [Mods, Mods],
      wins: r.wins,
      ...(r.boss ? { boss: cfg.level } : {}),
    },
  };
}
