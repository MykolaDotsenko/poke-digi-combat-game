import { coach, flash, input, live, opt, sound, tip, view } from './desk';
import { rite } from '../sim/scene';
import { BREAK, METER } from '../sim/constants';
import { again, banner, note, proclaim, say } from './calls';
import { hush, speak, rest } from './speech';
import { DEX, ECHO, VOW } from '../story';
import { KIND, NAME, stageName } from './words';
import { maxHp } from '../sim/fighter';
import { isBoss, type World } from '../sim/types';
import { tame, type Deed } from '../sim/giant';
import { cfg, save } from './settings';
import { warn } from './hazards';
import { DEEDS as HUNGERS } from './names';
import { wyrmOf } from '../sim/wyrm';
import { BEASTS } from '../cast';
import { judging } from '../sim/doom';
import { over } from './result';
import { stringsOf } from '../sim/strings';
import { LESSONS } from '../ui/coach';
import { CHARS } from '../sim/chars';

/** What the page does about the events of a fight. */

/** The bestiary: the beast on show stands in the middle of the ring, the other body waits far off to its right. */
function page() {
  const { f } = live.world,
    on = opt.focus > 1 ? 1 : 0;
  if (!isBoss(f[1].char)) f[1].surge = 300;
  f[1].form = 1;
  if (f[on].state === 'idle') f[on].x = Math.abs(f[on].x) > 900 ? 0 : Math.round(f[on].x * 0.88);
  f[1 - on].x = f[on].x + 7000;
  for (const q of f) q.hp = CHARS[q.char].hp;
  live.world.shots = live.world.shots.filter((s) => Math.abs(s.x) < 5200);
  sound.events(live.world);
}
/** After the fall the winner is named, and one without a scratch gets a word more. */
function acclaim(w: World, late = 2100) {
  const f = w.f[w.winner],
    { round } = w;
  setTimeout(() => {
    if (live.screen !== 'play' || live.world !== w || w.round !== round || w.phase === 'fight') return;
    const name = (w.winner && live.guest) || stageName(f.char, f.form + 1);
    say(`${name} перемагає`, true);
    sound.hail('winner', name, { good: !w.winner || cfg.mode === 'duo', clean: f.hp >= maxHp(f) });
    if (f.hp >= maxHp(f) && !tame(w)) note(w.winner, 'Ані подряпини!', true, true);
  }, late);
}
/** What the giant from under the bottom does, in a word: praise for the player on the left, a warning on the right. */
const DEEDS: Partial<Record<Deed, readonly [by: 0 | 1, text: string]>> = {
  glut: [0, 'Переїв! Бий!'],
  crash: [0, 'Застряг! Бий!'],
  grow: [1, 'Стає сильнішим'],
  shrug: [1, 'Заважкий'],
  drain: [1, 'Випив силу'],
  sink: [1, 'Під землею'],
  loose: [0, 'Вільний від дротів!'],
  tear: [0, 'Дріт луснув'],
  plug: [1, 'Знову на дротах'],
  bonk: [0, 'По власній голові!'],
  sated: [1, 'Напився світла'],
  fed: [0, 'Наївся'],
};
function deed(what: Deed) {
  const d = (wyrmOf(live.world) ? HUNGERS : DEEDS)[what];
  if (what === 'come') banner(1, DEX.nenaid.stages[live.world.f[1].form + 1].name, 'Голова Ненаїда');
  if (what === 'yield') banner(1, 'Ненаїд', 'Йому більше нічого кусати');
  if (what === 'unname') {
    banner(1, 'Наїд', 'Відкусив від свого імені «не»');
    if (opt.flash) flash.animate([{ opacity: 0.8 }, { opacity: 0 }], 1200);
  }
  if (what === 'shed') {
    banner(1, DEX[live.world.f[1].char].stages[0].name, 'Ось хто стукав');
    if (opt.flash) flash.animate([{ opacity: 0.85 }, { opacity: 0 }], 900);
  }
  if (d) note(d[0], d[1], true, d[0] === 0);
  if (/^(surface|belch|stone|loose|shed|land|pound|held|bound)$/.test(what)) input.buzz(60, 0.8);
  else if (what === 'rap') input.buzz(20, 0.5);
}
export function react() {
  if (live.screen === 'menu' && opt.dex) page();
  view.events(live.world);
  if (live.screen !== 'play') return;
  if (live.world.phase === 'fight') live.tally.ticks++;
  sound.events(live.world);
  if (rite(live.world) === BREAK) {
    const by = live.world.freezeBy,
      f = live.world.f[by];
    banner(by, DEX[f.char].stages[3].name, `${KIND[3]} стадія`);
    sound.hail('grown', DEX[f.char].stages[3].name, { good: true });
    if (opt.flash) flash.animate([{ opacity: 0.6 }, { opacity: 0 }], 420);
    if (cfg.mode !== 'duo' && !by) input.buzz(120, 1);
  }
  for (const e of live.world.events) {
    if (e.type === 'rest') rest(e.by);
    else if (e.type === 'round') {
      hush();
      say(
        live.world.wins > 1 && live.world.f.every((f) => f.rounds === live.world.wins - 1)
          ? 'Вирішальний раунд'
          : live.world.wins > 1
            ? `Раунд ${live.world.round}`
            : live.trip?.kind === 'waves'
              ? `Хвиля ${live.trip.at + 1}`
              : 'До бою',
        true,
      );
    } else if (e.type === 'fight') {
      say('Бій!');
      if (live.world.hazard?.ground === 'mere') warn('mere', 260);
    } else if (e.type === 'omen') warn(e.ground, 100);
    else if (e.type === 'scald') {
      if (e.on) {
        /* the foe's trouble */
      } else {
        live.tally.taken += e.damage;
        if (cfg.mode !== 'duo') input.buzz(e.blocked ? 25 : 60, e.blocked ? 0.4 : 0.9);
      }
      if (!e.blocked) {
        live.comboT[e.on] = 55;
        note(1 - e.on, e.ground === 'forge' ? 'У лаву' : 'Під розряд', true);
      }
    } else if (e.type === 'ko') {
      // nobody has knocked the little one out: he is asleep
      const asleep = tame(live.world);
      say(asleep ? (wyrmOf(live.world) ? 'Наївся' : 'Заснув') : live.world.winner < 0 ? 'Нічия!' : 'Нокаут!', true);
      // whoever may still pass a sentence is praised afterwards
      if (live.world.winner >= 0 && !judging(live.world)) acclaim(live.world);
      live.slowmo = live.world.f.some((f) => f.rounds >= live.world.wins) ? 1.9 : 0.9;
      if (opt.flash && !asleep) flash.animate([{ opacity: 0.75 }, { opacity: 0 }], 260);
    } else if (e.type === 'judge') {
      say(e.by && cfg.mode !== 'duo' ? 'Чекає на присуд' : 'Твій присуд', true);
      if (!e.by && cfg.mode !== 'duo') input.buzz(40, 0.6);
    } else if (e.type === 'doom') banner(e.by, BEASTS[live.world.f[e.by].char].doom!.name, 'Присуд');
    else if (e.type === 'toll') {
      if (e.id === 'burst' || e.id === 'strike') {
        if (opt.flash) flash.animate([{ opacity: 0.4 }, { opacity: 0 }], 260);
        if (cfg.mode !== 'duo') input.buzz(80, 0.9);
      }
    } else if (e.type === 'doomed') acclaim(live.world, 250);
    else if (e.type === 'spare') {
      note(e.by, 'Милість', true);
      acclaim(live.world, 1000);
    } else if (e.type === 'timeup') say('Час!', true);
    else if (e.type === 'super' && e.move === 'epic') {
      proclaim(e.by, BEASTS[live.world.f[e.by].char].great.epic!);
      if (cfg.mode !== 'duo') input.buzz(160, 1);
    } else if (e.type === 'super') {
      banner(
        e.by,
        (live.world.f[e.by].form < 0 ? BEASTS[live.world.f[e.by].char].cub : BEASTS[live.world.f[e.by].char]).great[
          e.move as 'super' | 'comet'
        ],
      );
      if (cfg.mode !== 'duo' && !e.by) input.buzz(70, 0.8);
    } else if (e.type === 'finale') {
      const c = live.world.f[e.by].char;
      banner(e.by, BEASTS[c].last);
    } else if (e.type === 'beat') {
      if (e.id === 'crash') {
        if (opt.flash) flash.animate([{ opacity: 0.5 }, { opacity: 0 }], 300);
        if (cfg.mode !== 'duo') input.buzz(130, 1);
      }
    } else if (e.type === 'surge' && live.world.f[e.by].form === 2) {
      /* named when the new body breaks out, see below */
    } else if (e.type === 'surge') {
      const f = live.world.f[e.by],
        n = f.form + 1;
      sound.hail('grown', DEX[f.char].stages[n].name);
      banner(e.by, DEX[f.char].stages[n].name, n > 1 ? `${KIND[n]} стадія` : 'Подорослішання!');
    } else if (e.type === 'roar') {
      const c = live.world.f[e.by].char;
      if (!speak(e.by))
        banner(e.by, (e.by && live.guest) || NAME[c], live.world.f[0].char === live.world.f[1].char && e.by ? ECHO : VOW[c]);
    } else if (e.type === 'matchEnd') over();
    else if (e.type === 'hit') {
      live.comboT[1 - e.by] = 55;
      if (e.by) {
        live.tally.taken += e.damage;
        live.tally.theirs.best = Math.max(live.tally.theirs.best, live.world.f[0].combo);
      } else {
        live.tally.dealt += e.damage;
        live.tally.best = Math.max(live.tally.best, live.world.f[1].combo);
      }
      if (cfg.mode === 'duo') {
        /* one phone, two players: no trembling */
      } else if (e.by) input.buzz(e.heavy ? 45 : 25, e.heavy ? 0.9 : 0.5);
      else if (e.heavy) input.buzz(14, 0.35);
      if (e.counter) note(e.by, 'Контрудар', true);
    } else if (e.type === 'parry') {
      note(e.by, 'Відбито');
      if (e.by) live.tally.theirs.parries++;
      else live.tally.parries++;
    } else if (e.type === 'boss') deed(e.what);
    else if (e.type === 'breath') note(e.by, 'Другий подих', true);
    else if (e.type === 'break') note(e.by, 'Блок пробито', true);
    else if (e.type === 'string') {
      note(e.by, stringsOf(live.world.f[e.by])[e.n].name, true, true);
      if (cfg.mode !== 'duo') input.buzz(e.by ? 60 : 90, 1);
    } else if (e.type === 'burst') note(e.by, 'Зрив');
    else if (e.type === 'wall') note(1 - e.by, 'Об край', true);
  }
}
/** Endless clock, refilled health and, for newcomers, the lessons. */
export function train() {
  if (live.screen === 'play' && cfg.mode === 'train' && live.world.phase === 'fight') {
    live.world.clock = 3599;
    if (!coach.lesson) live.world.f[0].meter = METER;
    else if (coach.tick(live.world)) {
      sound.ui(true);
      again(tip, 'ok');
      setTimeout(() => tip.classList.remove('ok'), 950);
      if (coach.i === LESSONS.length - 1) finishLessons();
    }
    for (const f of live.world.f) if (f.state === 'idle' && f.t > 40) f.hp = CHARS[f.char].hp;
    if (coach.drill(live.world)) {
      sound.ui(true);
      again(tip, 'ok');
      setTimeout(() => tip.classList.remove('ok'), 1100);
      if (coach.s === stringsOf(live.world.f[0]).length - 1) live.hint = 60 * 7;
    }
    if (live.world.f[1].hp < 90 && !live.world.f[1].combo) live.world.f[1].hp = CHARS[live.world.f[1].char].hp;
  }
}
export function finishLessons() {
  cfg.taught = true;
  live.hint = 60 * 6;
  save();
}
