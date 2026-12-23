import { cfg, save } from './app/settings';
import { $, coach, go, input, live, view } from './app/desk';
import { begin, picture, show, watchFiles } from './app/match';
import { home, listen, toHome } from './app/home';
import { finishLessons, react, train } from './app/react';
import { binding } from './app/help';
import { pause } from './app/pause';
import { step } from './sim/world';
import { padMenu } from './app/pad';
import { drawHud } from './app/hud';
import type { World } from './sim/types';
import { statue } from './render/sculpt';
import { CHARS } from './sim/chars';

let seen = 0,
  clock = 0;
function wire() {
  Object.assign(go, { home, menu: toHome });
  if (cfg.keys) input.keys = cfg.keys;
  input.shake = cfg.shake;
  view.onslow = (l) => {
    cfg.slow = l;
    save();
  };
  watchFiles();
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
  const a = live.ai[0] ? live.ai[0].think(live.world) : input.read(0),
    b = live.ai[1] ? live.ai[1].think(live.world) : cfg.mode === 'duo' ? input.read(1) : 0;
  step(live.world, a, b);
  train();
  if (live.screen === 'menu') live.world.clock = 3600;
  react();
}
function frame(now: number) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - seen) / 1000 || 0);
  seen = now;
  if (live.loading || manual) return;
  padMenu();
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
  view.frame(live.world, n, live.screen === 'pause' ? 0 : dt, clock);
  if (live.screen !== 'menu') drawHud(dt);
}
/** Hooks for the automated browser check: `run` plays exact inputs tick by tick, `draw` paints the result. */
let manual = location.hash === '#manual';
const run = (seq: [number, number, number?][], until?: (w: World) => boolean) => {
  manual = true;
  for (const [a, n, b = 0] of seq)
    for (let i = 0; i < n; i++) {
      step(live.world, a, live.ai[1] ? live.ai[1].think(live.world) : b);
      train();
      react();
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
    get world() {
      return live.world;
    },
    set: (fn: (w: World) => void) => fn(live.world),
    get screen() {
      return live.screen;
    },
  },
});

/** The first picture. Without the network the loading screen stays and offers to try again. */
async function start() {
  const p = $('#load p'),
    again = $('#again');
  again.hidden = true;
  p.textContent = 'Готую арену…';
  try {
    await view.ready;
    picture();
    if (!(await begin(true))) {
      $('#lost').classList.remove('on');
      p.textContent = 'Не вдалося завантажити гру. Перевір з’єднання.';
      again.hidden = false;
      again.focus();
      return;
    }
    home();
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
    // the first picture compiles every shader, so it is drawn while the loading screen is still up
    view.frame(live.world, 0, 0, 0);
    requestAnimationFrame(frame);
    $('#load').classList.add('off');
  } catch (e) {
    console.error(e);
    p.textContent = 'Не вдалося запустити 3D-графіку. Відкрий гру в свіжому Chrome, Edge, Firefox або Safari.';
  }
}
$('#again').onclick = () => void start();
wire();
void start();
