import { cfg } from './settings';
import { $, coach, input, live, sound, tip } from './desk';
import { LESSONS } from '../ui/coach';
import { SIGN } from './hazards';
import { GUARD, HEAVY, LIGHT, SPECIAL, SURGE } from '../sim/types';
import { stringsOf } from '../sim/strings';
import { keysOf } from './help';
import { BURST, GUARD_MAX, METER, SUPER, SURGE_TICKS } from '../sim/constants';
import { maxHp } from '../sim/fighter';
import { DEX } from '../story';
import { again } from './calls';
import { heated, kindle, type Heat } from './faces';
import { feel, type Mood } from '../render/face/mood';

/** Bars, clock, strings of blows and the line of advice, drawn every frame. */

const hits = (n: number) => (n % 10 > 1 && n % 10 < 5 && (n < 10 || n > 20) ? 'удари' : n % 10 === 1 && n !== 11 ? 'удар' : 'ударів');
/** The line under the clock: the current lesson, or a reminder of the buttons in the first fights. */
function drawTip() {
  const l = cfg.mode === 'train' ? coach.lesson : undefined,
    n = (b: number) => input.name(b),
    row = cfg.mode === 'train' && live.world.phase === 'fight' && (coach.resting || !live.hint) ? coach.string(live.world) : undefined;
  let head = '',
    text = '';
  if (l && live.world.phase === 'fight') {
    head = coach.resting ? 'Є!' : `${coach.i + 1}/${LESSONS.length}. ${l.task}${coach.progress()}`;
    text = coach.resting ? l.task : l.how(n);
  } else if (live.sign > 0 && live.world.hazard && live.world.phase === 'fight') {
    live.sign--;
    [head, text] = SIGN[live.world.hazard.ground];
  } else if (live.hint > 0 && live.world.phase !== 'end') {
    if (live.world.phase === 'fight') live.hint--;
    if (cfg.mode === 'train') {
      head = 'Готово!';
      text = coach.string(live.world)
        ? 'Тепер серії: тисни кнопки підряд, не чекаючи на удар.'
        : 'Усі серії вивчено. Уроки й серії можна повторити з паузи.';
    } else if (live.world.phase === 'fight') {
      head = `Тисни ${n(LIGHT)} кілька разів: вийде серія`;
      text =
        input.device === 'touch'
          ? 'Сила б’є важче, Стихія пускає снаряд, стик назад блокує'
          : `${n(HEAVY)} б’є важче, ${n(SPECIAL)} пускає снаряд, рух назад або ${n(GUARD)} блокує`;
    }
  }
  if (row) {
    head = coach.resting ? `Є! ${row.name}` : `Серія ${coach.s + 1}/${stringsOf(live.world.f[0]).length}. ${row.name}`;
    text = keysOf(row, coach.done);
  }
  tip.hidden = !head;
  if (!head) return;
  tip.classList.toggle('hint', !l && !row);
  const [b, s] = [$('b', tip), $('span', tip)];
  if (row) {
    if (b.textContent !== head) b.textContent = head;
    if (s.dataset.row !== text) {
      s.dataset.row = text;
      s.innerHTML = text;
    }
    return;
  }
  delete s.dataset.row;
  if (b.textContent !== head) b.textContent = head;
  if (s.textContent !== text) s.textContent = text;
}
/** The frame beside the bar shows one of a few faces, and a blow stays on it long enough to be seen. */
const HEATS: Partial<Record<Mood, Heat>> = {
  pain: 'pain',
  dread: 'pain',
  out: 'pain',
  strike: 'rage',
  rage: 'rage',
  weary: 'weary',
  glad: 'glad',
  proud: 'glad',
};
const shown: { heat: Heat; until: number }[] = [
  { heat: 'calm', until: 0 },
  { heat: 'calm', until: 0 },
];
function heatOf(i: number, now: number) {
  const { f, freeze, freezeBy } = live.world,
    s = shown[i],
    heat = HEATS[freeze > 0 && freezeBy === i ? 'rage' : feel(f[i], { foe: f[1 - i] })] ?? 'calm';
  if (heat === s.heat) s.until = now + (heat === 'pain' ? 420 : 160);
  else if (now > s.until || heat === 'pain') {
    s.heat = heat;
    s.until = now + (heat === 'pain' ? 420 : 160);
  }
  return s.heat;
}
export function drawHud(dt: number) {
  const now = performance.now();
  if (live.screen === 'play') drawTip();
  $('#pad [data-b=surge]').classList.toggle(
    'ready',
    live.world.f[0].meter >= SUPER || live.world.f[0].surge > 0 || (live.world.f[0].combo > 1 && live.world.f[0].meter >= BURST),
  );
  live.world.f.forEach((f, i) => {
    const p = `p${i + 1}`,
      v = f.hp / maxHp(f),
      box = $(`.side.${p} .hp`);
    const nm = (i && live.guest) || DEX[f.char].stages[f.form + 1].name,
      ne = $(`.side.${p} .name`);
    if (ne.textContent !== nm) ne.textContent = nm;
    const mug = $(`.side.${p} .mug`),
      heat = heatOf(i, now),
      look = `${f.char} ${f.form} ${heat} ${kindle(f.char)}`;
    if (mug.dataset.look !== look) {
      mug.dataset.look = look;
      const tint = !i || f.char !== live.world.f[0].char ? '' : cfg.mode === 'duo' ? 'twin' : 'echo';
      mug.innerHTML = heated(f.char, f.form + 1, heat, tint);
    }
    if (!f.combo) live.lag[i] += (v - live.lag[i]) * Math.min(1, dt * 5);
    live.lag[i] = Math.max(v, live.lag[i]);
    $('.now', box).style.transform = `scaleX(${v})`;
    $('.lag', box).style.transform = `scaleX(${live.lag[i]})`;
    box.classList.toggle('low', v < 0.28);
    const ice = $(`.side.${p} .rime`),
      layers = f.rime;
    ice.classList.toggle('on', layers > 0);
    ice.classList.toggle('full', layers > 2);
    if (ice.dataset.n !== String(layers)) ice.dataset.n = String(layers);
    const g = $(`.side.${p} .grd`);
    g.classList.toggle('on', f.guard < GUARD_MAX);
    g.classList.toggle('weak', f.guard < 40);
    $('i', g).style.transform = `scaleX(${f.guard / GUARD_MAX})`;
    const pips = $(`.side.${p} .pips`),
      html = Array.from({ length: live.world.wins }, (_, k) => `<i class="${k < f.rounds ? 'on' : ''}"></i>`).join('');
    if (pips.innerHTML !== html) pips.innerHTML = html;
    const row = $(`.side.${p} .row`),
      won = live.row[i] ? `Перемог: ${live.row[i]}` : '';
    if (row.textContent !== won) row.textContent = won;
    const m = $(`.meter.${p}`),
      full = ((f.form > 0 || (!!f.mods.cub && f.surge > 0)) && !f.mods.fixed) || f.meter >= METER;
    m.classList.toggle('full', full);
    m.classList.toggle('divine', f.form === 2);
    m.classList.toggle('half', !full && f.meter >= SUPER);
    $('i', m).style.transform = `scaleX(${f.form === 2 && !f.mods.fixed ? 1 : f.meter / METER})`;
    $('u', m).style.transform = `scaleX(${f.mods.fixed ? 0 : Math.min(1, f.surge / ((SURGE_TICKS * f.mods.form) / 100))})`;
    const lbl = f.mods.fixed
      ? f.meter >= METER
        ? 'Фінал готовий'
        : f.meter >= SUPER
          ? 'Супер-удар'
          : ''
      : f.state === 'attack' && f.move === 'finale'
        ? ''
        : f.form === 2
          ? innerWidth < 620
            ? 'Фінал готовий'
            : 'Божественний фінал готовий'
          : f.meter >= METER
            ? f.form < 0
              ? 'Час дорослішати'
              : f.form && innerWidth >= 620
                ? 'Божественна форма готова'
                : 'Еволюція готова'
            : f.form > 0 || (f.mods.cub && f.surge)
              ? 'Фінал готовий'
              : f.meter >= SUPER
                ? 'Супер-удар'
                : '';
    const who = !lbl || (i && cfg.mode !== 'duo') ? lbl : `${lbl}: ${input.name(SURGE, i)}`;
    if ($('b', m).textContent !== who) $('b', m).textContent = who;
    const c = $(`.combo.p${2 - i}`);
    live.comboT[i] -= dt * 60;
    if (f.combo > 1) {
      const t = `${f.combo} ${hits(f.combo)}<small>${f.comboDamage} шкоди</small>`;
      if (c.dataset.n !== t) {
        c.dataset.n = t;
        c.innerHTML = t;
        again(c, 'on');
      }
    } else if (live.comboT[i] < 0) {
      c.classList.remove('on');
    }
    if (!f.combo) c.dataset.n = '';
  });
  const s = cfg.mode === 'train' ? '∞' : String(Math.max(0, Math.ceil(live.world.clock / 60)));
  if ($('#clock').textContent !== s) $('#clock').textContent = s;
  sound.intense = live.world.f.some((f) => f.surge > 0 || f.hp < maxHp(f) * 0.28);
}
