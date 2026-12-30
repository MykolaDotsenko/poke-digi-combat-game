import type { HeroId, Quest } from '../../quest';
import { rings } from '../../quest';
import type { Aside, Script } from '../../tale/quest';
import { METER, SUPER } from '../../sim/constants';
import { maxHp } from '../../sim/fighter';
import { DASH, GUARD, HEAVY, LIGHT, SPECIAL, SURGE, U } from '../../sim/types';
import { face, heated, kindle } from '../faces';
import { $, input, view } from '../desk';
import { again } from '../calls';
import { COLOR, NAME } from '../words';
import { feel } from '../../render/face/mood';
import { BEASTS } from '../../cast';
import { TONGUE } from '../../tale/quest/tell';
import { aloud, decree, hush, recount } from '../speech';
import { RULERS } from './she';

/** What one reads while walking: strength, finds, the scent, the one who rules the field, and words on the way. */

const box = $('#trek');
const KEYS = { jump: U, light: LIGHT, heavy: HEAVY, special: SPECIAL, guard: GUARD, dash: DASH, surge: SURGE } as const;
let she = RULERS.lady,
  lord: Script['level']['boss'] = 'lady',
  lag = 1,
  hers = 1,
  now = '',
  hero: HeroId = 'siroman',
  till = 0;

export function raise(s: Script, me: HeroId) {
  hero = me;
  she = RULERS[(lord = s.level.boss)];
  lag = hers = 1;
  now = '';
  box.hidden = false;
  box.innerHTML = `<div class="who"><div class="mug" aria-hidden="true"></div><span class="hp"><i class="lag"></i><i class="now"></i></span><span class="power"><i></i></span><b></b></div>
  <div class="finds"><span class="grain"><i aria-hidden="true"></i><b>0</b><span class="sr">зерен</span></span><span class="quills">${s.level.feathers.map(() => '<i></i>').join('')}<span class="sr">золоті пера</span></span></div>
  <div class="scent" hidden><b>${TONGUE[me].ring}</b><span><i></i></span></div>
  <div class="ruler" hidden><b>${s.boss}</b><span class="hp"><i class="lag"></i><i class="now"></i></span></div>
  <div class="place" aria-live="polite"></div>
  <div class="aside" aria-live="polite" hidden></div>
  <div class="riddle" hidden><p></p></div>
  <div class="answers" hidden><b></b><b></b><b></b></div>
  <div class="veil"></div>`;
  $('.who', box).style.setProperty('--c', COLOR[me]);
}
export const lower = () => {
  box.hidden = true;
  box.replaceChildren();
};
/** The name of the country he has come to. */
export function arrive(name: string, sub = '') {
  const p = $('.place', box);
  p.innerHTML = '';
  const b = document.createElement('b');
  b.textContent = name;
  p.append(b);
  if (sub) {
    const s = document.createElement('span');
    s.textContent = sub;
    p.append(s);
  }
  again(p, 'on');
}
/** Says it in the voice it belongs to; answers how long that takes. Hints about buttons are only read. */
function utter({ who, text, hint, stone, head }: Aside) {
  if (hint) {
    hush();
    return 0;
  }
  if (!who) return recount(text, stone ? 'stone' : 'teller');
  if (who === 'she') return decree(lord, text, head);
  const c = who === 'me' ? hero : who;
  return aloud(c, text, c === hero);
}
/** Words that do not stop him. */
export function mutter(a: Aside, seconds = 5.5) {
  const e = $('.aside', box),
    { who } = a;
  e.hidden = false;
  e.className = `aside${a.hint ? ' hint' : ''}`;
  e.innerHTML = '';
  if (who && who !== 'me') {
    const b = document.createElement('b');
    b.textContent = who === 'she' ? she.name : NAME[who];
    b.style.setProperty('--c', who === 'she' ? she.color : COLOR[who]);
    e.append(b);
  }
  const p = document.createElement('p');
  // names of buttons become little keys
  a.text.split(/\{(\w+)\}/).forEach((t, i) => {
    if (!(i % 2)) return p.append(t);
    const k = document.createElement('kbd');
    k.textContent = input.name(KEYS[t as keyof typeof KEYS]);
    p.append(k);
  });
  e.append(p);
  again(e, 'on');
  // nobody loses the words in the middle of the line
  till = performance.now() + Math.max(seconds, utter(a) + 0.7) * 1000;
}
export function riddle(ask: string | null, answers?: readonly string[]) {
  $('.riddle', box).hidden = $('.answers', box).hidden = !ask;
  if (!ask || !answers) return;
  $('.riddle p', box).textContent = ask;
  decree(lord, ask);
  box.querySelectorAll('.answers b').forEach((b, i) => (b.textContent = answers[i]));
}
export const veil = (on: boolean) => $('.veil', box)?.classList.toggle('on', on);
const text = (e: HTMLElement, t: string) => {
  if (e.textContent !== t) e.textContent = t;
};
export function refresh(q: Quest, dt: number) {
  if (box.hidden) return;
  const f = q.w.f[0],
    v = f.hp / maxHp(f),
    who = $('.who', box);
  lag = Math.max(v, lag - Math.max(0, lag - v) * Math.min(1, dt * 4));
  $('.hp .now', who).style.transform = `scaleX(${v})`;
  $('.hp .lag', who).style.transform = `scaleX(${lag})`;
  who.classList.toggle('low', v < 0.28);
  const power = $('.power', who),
    grown = f.form > 0;
  $('i', power).style.transform = `scaleX(${grown ? Math.max(0, Math.min(1, f.surge / 600)) : f.meter / METER})`;
  who.classList.toggle('full', grown || f.meter >= METER);
  text(
    $('b', who),
    grown
      ? ''
      : f.meter >= METER
        ? `Еволюція: ${input.name(SURGE)}`
        : f.meter >= SUPER
          ? `${BEASTS[hero].great.super.replace('!', '')}: ${input.name(SURGE)}`
          : '',
  );
  $('#pad [data-b=surge]').classList.toggle('ready', f.meter >= SUPER || grown);
  const mood = feel(f, {}),
    heat =
      mood === 'pain' || mood === 'dread' || mood === 'out'
        ? 'pain'
        : mood === 'strike' || mood === 'rage'
          ? 'rage'
          : v < 0.28
            ? 'weary'
            : 'calm',
    look = `${f.form} ${heat} ${kindle(f.char)}`,
    mug = $('.mug', who);
  if (mug.dataset.look !== look) {
    mug.dataset.look = look;
    mug.innerHTML = kindle(f.char) ? heated(f.char, f.form + 1, heat) : face(f.char, f.form + 1);
  }
  const g = $('.grain b', box);
  if (g.textContent !== String(q.purse)) {
    g.textContent = String(q.purse);
    again($('.grain', box), 'on');
  }
  box.querySelectorAll('.quills i').forEach((e, i) => e.classList.toggle('on', i < q.feathers.size));
  const s = $('.scent', box);
  s.hidden = !q.echo;
  if (q.echo) $('i', s).style.transform = `scaleX(${q.echo / rings(q)})`;
  const her = q.foes.find((e) => e.kind === q.level.boss && !e.stray),
    r = $('.ruler', box),
    there = !!her && q.locked && q.phase !== 'done';
  r.hidden = !there;
  if (there) {
    const k = Math.max(0, her!.hp / her!.max);
    hers = Math.max(k, hers - Math.max(0, hers - k) * Math.min(1, dt * 3));
    $('.now', r).style.transform = `scaleX(${k})`;
    $('.lag', r).style.transform = `scaleX(${hers})`;
  } else hers = 1;
  if (till && performance.now() > till) {
    till = 0;
    $('.aside', box).hidden = true;
  }
  // the answers hang over their sheaves; those outside of the picture wait at its edge
  if (q.riddle) {
    const { x } = q.riddle;
    box.querySelectorAll<HTMLElement>('.answers b').forEach((b, i) => {
      const [px, py] = view.point(x[i] / 1000, 1.5);
      const half = b.offsetWidth / 2 + 10;
      b.style.transform = `translate(${Math.max(half, Math.min(innerWidth - half, px))}px,${Math.max(innerHeight * 0.3, py)}px) translate(-50%,-50%)`;
      b.classList.toggle('off', px < 0 || px > innerWidth);
    });
  }
  const mark = `${q.phase}`;
  if (mark !== now) {
    now = mark;
    box.dataset.phase = mark;
  }
}
