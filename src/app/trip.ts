import { cfg, save } from './settings';
import { $, live, menu, sound, go } from './desk';
import { BOONS, offer, wave } from '../journey';
import { chapterOf, chaptersOf, mark, open, read, type Talk } from '../tale';
import { begin, chapter, fight, last, plan, show, wander } from './match';
import { COLOR, KIND, NAME, WHOM } from './words';
import { talk } from '../ui/talk';
import { aloud, hush as quiet, recount } from './speech';
import { advice } from './parts';
import { climb, tower } from './tower';
import { carve } from './busts';
import { face } from './faces';
import { CAST } from '../sim/types';
import { BEASTS } from '../cast';
import { WHOLE } from '../story';
import { maxHp } from '../sim/fighter';
import { play } from './film';

/** The road and survival: a chain of fights with talks before them and a gift after each victory. */

const store = () => {
  cfg.trip = live.trip ? { ...live.trip, me: cfg.me, level: cfg.level } : null;
  save();
};
const gifts = (picks: string[]) => {
  const n = new Map<string, number>();
  for (const p of picks) n.set(p, (n.get(p) ?? 0) + 1);
  return n.size
    ? `<p class="gifts">${[...n].map(([id, k]) => `<span>${BOONS.find((b) => b.id === id)?.name ?? ''}${k > 1 ? ` ×${k}` : ''}</span>`).join('')}</p>`
    : '';
};
/** A talk on the ring: both sides stand there, the arena is already the one of the fight, and everything for it is being fetched. */
export async function hear(lines: Talk | undefined, then: () => void) {
  if (!lines?.length || !live.trip) return then();
  const { foe, name } = plan(),
    mine = live.trip;
  show('over');
  menu.className = 'panel talk';
  menu.style.setProperty('--c', COLOR[cfg.me]);
  if (
    (await talk(
      menu,
      lines,
      {
        me: cfg.me,
        foe,
        guest: name ?? (foe === cfg.me ? 'Відлуння' : undefined),
        name: NAME,
        color: COLOR,
        face,
        voice: (c, text) => void (c ? aloud(c, text, false) : text ? recount(text) : quiet()),
      },
      () => sound.ui(),
    )) &&
    live.trip === mine
  )
    then();
}
/** On the way to the next fight: first the talk, if there is one, then what is known about the trial. After a defeat nobody repeats himself. */
export function onward() {
  const t = live.trip!;
  store();
  if (t.kind !== 'road') return briefing();
  void begin(true, null, true);
  if (t.falls) briefing();
  else void hear(chapter().trials[t.at].before, briefing);
}
function briefing() {
  const t = live.trip!;
  show('over');
  menu.className = 'panel trial';
  void carve(cfg.me, 1);
  void carve(plan().foe, 1 + (plan().setup.mods[1].fixed ?? 0));
  if (t.kind === 'waves') wander(plan().place);
  if (t.kind === 'waves') {
    const v = wave(t.at, cfg.me, cfg.level);
    menu.innerHTML = `<p class="step">Виживання, рекорд ${cfg.record}</p><h2>Хвиля ${t.at + 1}</h2><p>${NAME[v.foe]}${v.mods.fixed ? `, ${KIND[v.mods.fixed + 1].toLowerCase()} форма` : ''}. Здоров’я переходить у наступну хвилю, перемога повертає третину.</p>${gifts(t.picks)}`;
  } else {
    const r = chapter().trials[t.at];
    menu.innerHTML = `<h2>${r.title}</h2><p>${read(r.say, cfg.me)}</p>${r.rule ? `<p class="rule">${r.rule}</p>` : ''}${gifts(t.picks)}`;
  }
  menu.innerHTML = `<div class="brief">${menu.innerHTML}<button class="btn go" id="on">До бою!</button><button class="btn" id="quit">До меню</button></div>${tower()}`;
  climb(menu);
  $('#on').onclick = async () => {
    sound.unlock();
    sound.ui(true);
    await fight();
  };
  $('#on').focus();
  $('#quit').onclick = go.menu;
}
/** `two` = the portraits of both, for the pages that show them. */
export function afterTrial(won: boolean, two: string, sheet: string) {
  const t = live.trip!,
    end = last(),
    told = chapter();
  if (!won && t.kind === 'waves') {
    const best = t.at > cfg.record;
    if (best) cfg.record = t.at;
    live.trip = null;
    store();
    menu.innerHTML = `${two}<h1>${best ? 'Новий рекорд!' : 'Кінець'}</h1><p>Подолано хвиль: ${t.at}.${best ? '' : ` Рекорд: ${cfg.record}.`}</p>${sheet}<button class="btn go" id="re">Ще раз</button><button class="btn" id="quit">До меню</button>`;
    $('#re').onclick = () => {
      live.trip = { kind: 'waves', at: 0, picks: [] };
      briefing();
    };
  } else if (!won) {
    t.falls = (t.falls ?? 0) + 1;
    store();
    menu.innerHTML = `${two}<h1>Ще не час</h1><p>${NAME[cfg.me]} підводиться, і Ядро гріє сильніше: тепер у тебе більше здоров’я та сили. Дари лишаються з тобою.</p>${advice()}${sheet}<button class="btn go" id="re">Спробувати ще</button><button class="btn" id="quit">До меню</button>`;
    $('#re').onclick = async () => {
      sound.ui(true);
      await fight(true);
    };
  } else if (end) {
    live.trip = null;
    const key = mark(cfg.me, told),
      was = [...cfg.done];
    if (!cfg.done.includes(key)) cfg.done.push(key);
    store();
    const rest = CAST.filter((c) => BEASTS[c].splinter && !cfg.done.includes(`${c}/road`)),
      opened = chaptersOf(cfg.me).find((c) => open(cfg.me, c, cfg.done) && !open(cfg.me, c, was));
    const more =
      told !== chapterOf(cfg.me)
        ? ''
        : rest.length
          ? `Це лише частина правди. Пройди шлях за ${new Intl.ListFormat('uk').format(rest.map((c) => WHOM[c]))}, щоб дізнатися все.`
          : WHOLE;
    const page = () => {
      show('over');
      menu.className = 'panel over told';
      menu.innerHTML = `<h1>${told.name}</h1><p>${read(told.ending, cfg.me)}</p>${more ? `<p>${more}</p>` : ''}${opened ? `<p class="rule">Відкрито новий розділ: «${opened.name}»</p>` : ''}${sheet}<button class="btn go" id="re">До меню</button>`;
      $('#re').onclick = go.menu;
      $('#re').focus({ preventScroll: true });
    };
    // everything is saved by now: whoever closes the game in the middle of the film loses nothing
    return told.film ? play(told.film, true, page) : page();
  } else {
    const f = live.world.f[0];
    t.at++;
    t.falls = 0;
    if (t.kind === 'waves') {
      if (t.at > cfg.record) cfg.record = t.at;
      t.hp = Math.min(maxHp(f), f.hp + Math.trunc(maxHp(f) / 3));
    }
    store();
    const cards = offer(t.picks);
    menu.innerHTML = `${two}<h1>Перемога!</h1>${sheet}<p>Ядро дає один дар на вибір.</p><div class="cards">${cards.map((b) => `<button class="btn card" data-id="${b.id}"><b>${b.name}</b><span>${b.text}</span></button>`).join('')}</div>`;
    for (const b of menu.querySelectorAll<HTMLElement>('.card'))
      b.onclick = () => {
        sound.ui(true);
        t.picks.push(b.dataset.id!);
        if (t.hp && b.dataset.id === 'hide') t.hp += 120;
        onward();
      };
    menu.querySelector<HTMLElement>('.card')?.focus();
    return;
  }
  $('#re').focus();
  const q = menu.querySelector<HTMLElement>('#quit');
  if (q) q.onclick = go.menu;
}
