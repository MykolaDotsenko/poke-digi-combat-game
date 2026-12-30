import type { CharId } from '../sim/types';
import { read, type Talk } from '../tale';

/** Who stands where while they talk, and how each of them is shown. */
export interface Stagehands {
  me: CharId;
  foe: CharId;
  /** name of the one across the ring, if it is not simply the beast */ guest?: string;
  name: Record<CharId, string>;
  color: Record<CharId, string>;
  /** Lets somebody say a line aloud; nothing = it is over, or it is the teller's. */ voice?(
    c: CharId | null,
    text: string,
    right: boolean,
  ): void;
  /** the portrait of a beast */ face(c: CharId, stage?: number, tint?: '' | 'echo'): string;
}

/** Plays a talk line by line inside `box`: a press anywhere goes on, a button skips the rest. Resolves when it is over; `false` = it was interrupted. */
export function talk(box: HTMLElement, lines: Talk, s: Stagehands, tick: () => void): Promise<boolean> {
  return new Promise((done) => {
    let i = -1;
    const born = performance.now(),
      bubble = document.createElement('div');
    bubble.className = 'say';
    bubble.setAttribute('aria-live', 'polite');
    const on = document.createElement('button'),
      skip = document.createElement('button');
    on.className = 'btn go';
    on.id = 'on';
    skip.className = 'btn';
    on.textContent = 'Далі';
    skip.id = 'back';
    skip.textContent = 'Пропустити';
    const row = document.createElement('div');
    row.className = 'row';
    row.append(on, skip);
    box.replaceChildren(bubble, row);
    const end = (whole: boolean) => {
      box.removeEventListener('click', press);
      gone.disconnect();
      s.voice?.(null, '', false);
      done(whole);
    };
    // Another page of the menu may take the place of the talk at any moment.
    const gone = new MutationObserver(() => {
      if (!box.contains(bubble)) end(false);
    });
    gone.observe(box, { childList: true });
    const next = () => {
      if (++i >= lines.length) return end(true);
      const [who, text] = lines[i],
        c = who === 'me' ? s.me : who === 'foe' ? s.foe : who,
        right = who === 'foe' || (who !== 'me' && c === s.foe && c !== s.me);
      bubble.className = `say${!c ? ' teller' : right ? ' r' : ''}`;
      bubble.style.setProperty('--c', c ? s.color[c] : 'transparent');
      bubble.innerHTML = c ? `${s.face(c, 1, right && s.foe === s.me ? 'echo' : '')}<b></b><p></p>` : '<p></p>';
      if (c) bubble.querySelector('b')!.textContent = right && s.guest ? s.guest : s.name[c];
      const words = (bubble.querySelector('p')!.textContent = read(text, s.me));
      s.voice?.(c || null, words, right);
      skip.hidden = i === lines.length - 1;
      on.focus({ preventScroll: true });
    };
    // The very press that opened the talk is still on its way up through the page.
    const press = (e: Event) => {
      if (e.timeStamp <= born) return;
      tick();
      if (skip.contains(e.target as Node)) end(true);
      else next();
    };
    next();
    box.addEventListener('click', press);
  });
}
