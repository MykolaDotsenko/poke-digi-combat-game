import { cfg, save } from './app/settings';
import { $, coach, go, input, live, opt, view, sound } from './app/desk';
import { begin, halt, picture, show, watchFiles } from './app/match';
import { home, listen, toHome } from './app/home';
import { finishLessons, react, train } from './app/react';
import { binding } from './app/help';
import { pause } from './app/pause';
import { hurried } from './app/speech';
import { parted } from './app/parting';
import { gates, hinges } from './app/gates';
import { calm, door, knock, parade, title } from './app/title';
import { aim, exit, play, press, legend, reelDoor, roll, screen, seek } from './app/film';
import { step } from './sim/world';
import { note } from './app/speed';
import { padMenu } from './app/pad';
import { drawHud } from './app/hud';
import { display, quest, setOut, walk } from './app/outing';
import type { CharId, World } from './sim/types';
import type { HeroId } from './quest';
import { elsewhere } from './app/arenas';
import { statue } from './render/sculpt';
import { MM } from './render/units';
import { CHARS } from './sim/chars';
import { chapterOf, early } from './tale';

let seen = 0,
  clock = 0;
function wire() {
  Object.assign(go, {
    home,
    menu: toHome,
    arenas: elsewhere,
    doors: async () => {
      gates();
      await begin(true);
    },
  });
  hinges();
  if (cfg.keys) input.keys = cfg.keys;
  input.shake = cfg.shake;
  view.onslow = (l) => {
    cfg.slow = l;
    save();
  };
  view.onhabit = (who, what, x) => sound.habit(who, what, x / MM, opt.dex || !opt.menu ? 0.9 : 0.4);
  view.onsign = (what, x, k) => sound.sign(what, x / MM, k);
  watchFiles();
  reelDoor();
  exit(toHome);
  door();
  listen();
  $('#skip').onclick = () => {
    const l = coach.lesson;
    coach.skip();
    if (l && !coach.lesson) finishLessons();
  };
  addEventListener('keydown', (e) => {
    if (binding) return;
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (live.screen === 'play') pause();
      else if (live.screen === 'pause') {
        input.clear();
        show('play');
      }
    }
  });
  $('#pause').onclick = pause;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && live.screen === 'play') pause();
  });
  addEventListener('resize', () => view.resize());
}
function tick() {
  if (roll() || walk()) return;
  const a = live.ai[0] ? live.ai[0].think(live.world) : hurried(input.read(0)),
    b = live.ai[1] ? live.ai[1].think(live.world) : cfg.mode === 'duo' ? input.read(1) : 0;
  step(live.world, a, b);
  train();
  if (live.screen === 'menu') live.world.clock = 3600;
  parade();
  react();
  parted();
}
function frame(now: number) {
  requestAnimationFrame(frame);
  const whole = now - seen,
    dt = Math.min(0.05, whole / 1000 || 0),
    begun = performance.now();
  seen = now;
  if (live.loading || manual || !live.awake) return;
  padMenu((all) => press(all) || knock());
  calm();
  let n = 0;
  if (live.screen !== 'pause') {
    live.slowmo = Math.max(0, live.slowmo - dt);
    clock += dt;
    live.acc += dt * 60 * (live.slowmo > 0 ? 0.3 : 1);
    while (live.acc >= 1 && n < 4) {
      live.acc--;
      n++;
      tick();
      if (live.loading) return;
    }
    if (n === 4) live.acc = 0;
  }
  aim();
  view.frame(live.world, n, live.screen === 'pause' ? 0 : dt, clock);
  if (!display(dt) && live.screen !== 'menu') drawHud(dt);
  if (live.screen === 'play') note(whole, performance.now() - begun);
}
/** Hooks for the automated browser check: `run` plays exact inputs tick by tick, `draw` paints the result. */
let manual = location.hash === '#manual';
/** A link straight to the one under the bottom, for those who have not walked all four roads yet. */
if (location.hash === '#core') {
  const deep = ['below', 'root'];
  for (const id of deep) early.add(id);
  cfg.mode = 'road';
  if (!deep.includes(cfg.chapter[cfg.me] ?? '')) cfg.chapter[cfg.me] = 'below';
  if (!deep.includes(cfg.trip?.chapter ?? '')) cfg.trip = null;
}
/** A link straight to the hill behind the temple. */
if (location.hash === '#shrine') {
  early.add('shrine');
  cfg.mode = 'road';
  cfg.chapter[cfg.me] = 'shrine';
  if (cfg.trip?.chapter !== 'shrine') cfg.trip = null;
}
/** A link straight to the one who ate his own name. */
if (location.hash === '#serpent') {
  early.add('nenaid');
  cfg.mode = 'road';
  cfg.chapter[cfg.me] = 'nenaid';
  if (cfg.trip?.chapter !== 'nenaid') cfg.trip = null;
}
/** A link that opens all the last scenes in the story. */
if (location.hash === '#finals') early.add('finals');
const run = (seq: [number, number, number?][], until?: (w: World) => boolean) => {
  manual = true;
  for (const [a, n, b = 0] of seq)
    for (let i = 0; i < n; i++) {
      if (walk(a)) {
        clock += 1 / 60;
        view.frame(live.world, 1, 1 / 60, clock, false);
        display(1 / 60);
        continue;
      }
      step(live.world, a, live.ai[1] ? live.ai[1].think(live.world) : b);
      train();
      react();
      parted();
      clock += 1 / 60;
      view.frame(live.world, 1, 1 / 60, clock, false);
      drawHud(1 / 60);
      if (until?.(live.world)) return true;
    }
  return !until;
};
Object.assign(window, {
  riftfang: {
    view,
    statue,
    run,
    draw: () => view.frame(live.world, 0, 0, clock),
    moves: (i: number) => CHARS[live.world.f[i].char].moves,
    auto: () => {
      manual = false;
    },
    /** The other one stops thinking, so that it can be looked at. */
    still: () => {
      live.ai[1] = undefined;
    },
    film: (c?: CharId, id?: string) => (c ? play(chapterOf(c, id).film!, true, () => {}) : screen(() => void toHome())),
    seek,
    saga: (i = 0) => legend(() => void toHome(), i),
    /** The adventure: sets out, walks with exact presses, answers with the state of things. */
    trek: (fresh = true, n = 0, who: HeroId = 'siroman') => setOut(n, who, fresh),
    heroes: go.heroes,
    doors: gates,
    get quest() {
      return quest();
    },
    get world() {
      return live.world;
    },
    set: (fn: (w: World) => void) => fn(live.world),
    get screen() {
      return live.screen;
    },
  },
});

/** The menu is there at once; the arena opens behind it when it is ready. Without the network the first screen offers to try again. */
async function start() {
  $('#again').hidden = true;
  $('#load').className = 'behind';
  // a link straight into the story leads past the doors
  if (manual || early.size) home();
  else gates();
  if (!manual) title();
  try {
    await Promise.all([view.ready.then(picture), begin(true)]);
  } catch (e) {
    console.error(e);
    halt('Не вдалося запустити 3D-графіку. Відкрий гру в свіжому Chrome, Edge, Firefox або Safari.');
  }
}
$('#again').onclick = () => void start();
wire();
requestAnimationFrame(frame);
void start();
