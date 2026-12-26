import { DASH, D, GUARD, HEAVY, L, LIGHT, R, SPECIAL, SURGE, U } from '../sim/types';

export type Keys = [Record<string, number>, Record<string, number>];
export const DEFAULTS: Keys = [
  { KeyA: L, KeyD: R, KeyW: U, KeyS: D, KeyF: LIGHT, KeyG: HEAVY, KeyH: SPECIAL, KeyR: GUARD, KeyT: SURGE, ShiftLeft: DASH },
  { ArrowLeft: L, ArrowRight: R, ArrowUp: U, ArrowDown: D, KeyJ: LIGHT, KeyK: HEAVY, KeyL: SPECIAL, KeyU: GUARD, KeyI: SURGE, KeyO: DASH },
];
const PAD: Record<number, number> = {
  0: LIGHT,
  1: HEAVY,
  2: SPECIAL,
  3: SURGE,
  4: DASH,
  5: GUARD,
  6: SURGE,
  7: GUARD,
  12: U,
  13: D,
  14: L,
  15: R,
};
/** In the adventure: A jumps, X and Y strike, B howls. */
const OPEN: Record<number, number> = { ...PAD, 0: U, 1: SPECIAL, 2: LIGHT, 3: HEAVY };
const OPEN_NAME: Record<number, string> = { [U]: 'A', [SPECIAL]: 'B', [LIGHT]: 'X', [HEAVY]: 'Y', [SURGE]: 'LT' };
const PAD_NAME: Record<number, string> = {
  [L]: '←',
  [R]: '→',
  [U]: '↑',
  [D]: '↓',
  [LIGHT]: 'A',
  [HEAVY]: 'B',
  [SPECIAL]: 'X',
  [SURGE]: 'Y',
  [GUARD]: 'RB',
  [DASH]: 'LB',
};
const TOUCH_NAME: Record<number, string> = {
  [L]: '←',
  [R]: '→',
  [U]: '↑',
  [D]: '↓',
  [LIGHT]: 'Удар',
  [HEAVY]: 'Сила',
  [SPECIAL]: 'Стихія',
  [SURGE]: 'Сплеск',
  [GUARD]: 'Блок',
  [DASH]: 'Ривок',
};
const SIDE = L | R,
  MOVES = L | R | U | D;

/** Short name of a key, by its place on the keyboard: layouts do not matter. */
export const keyName = (code: string) =>
  (
    ({
      ArrowLeft: '←',
      ArrowRight: '→',
      ArrowUp: '↑',
      ArrowDown: '↓',
      Space: 'Пробіл',
      ShiftLeft: 'Shift',
      ShiftRight: 'Shift →',
      ControlLeft: 'Ctrl',
      ControlRight: 'Ctrl →',
      AltLeft: 'Alt',
      AltRight: 'Alt →',
      Enter: 'Enter',
      Semicolon: ';',
      Quote: '’',
      Comma: ',',
      Period: '.',
      Slash: '/',
      BracketLeft: '[',
      BracketRight: ']',
      Backslash: '\\',
      Minus: '-',
      Equal: '=',
      Backquote: '`',
    }) as Record<string, string>
  )[code] ?? code.replace(/^Key|^Digit/, '').replace('Numpad', 'Num ');

export class Input {
  keys: Keys = structuredClone(DEFAULTS);
  solo = true;
  /** What the player touched last: hints speak in its terms. */
  device: 'key' | 'touch' | 'pad' = matchMedia('(pointer: coarse)').matches ? 'touch' : 'key';
  private held = new Set<string>();
  private touch = 0;
  private stick = 0;
  private latch = [0, 0];
  /** out in the open the first button of a gamepad jumps, as everywhere else */ open = false;
  private half = 1;
  private taps = new Map<number, HTMLElement>();
  private padWas = 0;

  constructor(private root: HTMLElement) {
    addEventListener('keydown', (e) => {
      if ((e.ctrlKey && e.code !== 'ControlLeft' && e.code !== 'ControlRight') || e.metaKey) return;
      let used = false;
      this.keys.forEach((k, i) => {
        const bit = k[e.code];
        if (!bit) return;
        used = true;
        if (!e.repeat) this.latch[i] |= bit;
        if (!(bit & MOVES)) this.half = i;
      });
      if (e.code === 'Space' && this.solo && !used) {
        used = true;
        if (!e.repeat) this.latch[0] |= U;
      }
      if (used && root.dataset.playing) {
        e.preventDefault();
        this.device = 'key';
      }
      this.held.add(e.code);
    });
    addEventListener('keyup', (e) => this.held.delete(e.code));
    addEventListener('blur', () => this.clear());
    this.floatingStick();
    this.buttons();
  }
  /** The stick appears under the thumb, wherever it lands on the left half, and follows when dragged past its edge. */
  private floatingStick() {
    const zone = this.root.querySelector<HTMLElement>('#zone')!,
      base = this.root.querySelector<HTMLElement>('#stick')!,
      knob = base.firstElementChild as HTMLElement;
    let id = -1,
      cx = 0,
      cy = 0,
      rad = 60;
    const place = () => {
      const r = zone.getBoundingClientRect();
      base.style.transform = `translate(${cx - r.left - base.offsetWidth / 2}px,${cy - r.top - base.offsetHeight / 2}px)`;
    };
    const move = (e: PointerEvent) => {
      let x = e.clientX - cx,
        y = e.clientY - cy;
      const l = Math.hypot(x, y);
      if (l > rad * 1.15) {
        const k = 1 - (rad * 1.15) / l;
        cx += x * k;
        cy += y * k;
        place();
        x = e.clientX - cx;
        y = e.clientY - cy;
      }
      const m = Math.min(1, rad / (l || 1));
      knob.style.transform = `translate(${x * m * 0.7}px,${y * m * 0.7}px)`;
      // Eight directions; straight sideways is the widest, so walking never turns into a jump by accident.
      const a = (Math.abs(Math.atan2(y, x)) * 180) / Math.PI,
        side = a < 62 ? R : a > 118 ? L : 0,
        tall = Math.min(a, 180 - a);
      this.stick = l < rad * 0.26 ? 0 : side | (tall > 34 ? (y < 0 ? (l > rad * 0.5 ? U : 0) : D) : 0);
    };
    const end = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = -1;
      this.stick = 0;
      knob.style.transform = '';
      base.style.transform = '';
      base.classList.remove('on');
    };
    zone.addEventListener('pointerdown', (e) => {
      if (id >= 0) return;
      e.preventDefault();
      id = e.pointerId;
      try {
        zone.setPointerCapture(id);
      } catch {
        /* synthetic pointers cannot be captured */
      }
      this.device = 'touch';
      rad = base.offsetWidth / 2;
      const r = zone.getBoundingClientRect();
      cx = Math.max(r.left + rad, e.clientX);
      cy = Math.min(r.bottom - rad, e.clientY);
      // A thumb that lands on the resting stick steers at once.
      const home = base.getBoundingClientRect(),
        hx = home.left + rad,
        hy = home.top + rad;
      if (Math.hypot(e.clientX - hx, e.clientY - hy) < rad) {
        cx = hx;
        cy = hy;
      }
      base.classList.add('on');
      place();
      move(e);
    });
    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId === id) move(e);
    });
    zone.addEventListener('pointerup', end);
    zone.addEventListener('pointercancel', end);
  }
  /** A thumb takes the nearest button, may land between two and may slide from one to the next. */
  private buttons() {
    const pad = this.root.querySelector<HTMLElement>('#pad')!,
      all = [...pad.querySelectorAll<HTMLElement>('[data-b]')];
    const bits: Record<string, number> = { jump: U, light: LIGHT, heavy: HEAVY, special: SPECIAL, guard: GUARD, surge: SURGE, dash: DASH };
    const near = (e: PointerEvent) => {
      let best: HTMLElement | undefined,
        d = 26;
      for (const b of all) {
        const r = b.getBoundingClientRect();
        if (!r.width) continue;
        const g = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) - r.width / 2;
        if (g < d) {
          d = g;
          best = b;
        }
      }
      return best;
    };
    const sync = () => {
      const on = new Set(this.taps.values());
      this.touch = 0;
      for (const b of all) {
        b.classList.toggle('on', on.has(b));
        if (on.has(b)) this.touch |= bits[b.dataset.b!];
      }
    };
    const take = (e: PointerEvent) => {
      const b = near(e),
        was = this.taps.get(e.pointerId);
      if (!b || b === was) return;
      this.taps.set(e.pointerId, b);
      this.latch[0] |= bits[b.dataset.b!];
      this.buzz(8);
      sync();
    };
    pad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try {
        pad.setPointerCapture(e.pointerId);
      } catch {
        /* synthetic pointers cannot be captured */
      }
      this.device = 'touch';
      take(e);
    });
    pad.addEventListener('pointermove', (e) => {
      if (this.taps.has(e.pointerId)) take(e);
    });
    const up = (e: PointerEvent) => {
      this.taps.delete(e.pointerId);
      sync();
    };
    pad.addEventListener('pointerup', up);
    pad.addEventListener('pointercancel', up);
  }
  shake = true;
  /** A short tremble of the phone or the gamepad. */
  buzz(ms: number, force = 0.5, player = 0) {
    if (!this.shake) return;
    if (this.device === 'touch') {
      try {
        navigator.vibrate?.(ms);
      } catch {
        /* not allowed here */
      }
      return;
    }
    const p = navigator.getGamepads?.()[player] as
      (Gamepad & { vibrationActuator?: { playEffect(t: string, o: object): Promise<unknown> } }) | null;
    if (this.device === 'pad')
      p?.vibrationActuator
        ?.playEffect?.('dual-rumble', { duration: ms * 4, strongMagnitude: force, weakMagnitude: force * 0.7 })
        ?.catch(() => {});
  }
  clear() {
    this.held.clear();
    this.taps.clear();
    this.touch = 0;
    this.stick = 0;
    this.latch = [0, 0];
    this.root.querySelectorAll('#pad .on').forEach((b) => b.classList.remove('on'));
  }
  /** How the player reaches a button right now. */
  name(bit: number, player = 0) {
    if (this.device === 'pad') return (this.open && OPEN_NAME[bit]) || PAD_NAME[bit];
    if (this.device === 'touch') return this.open && bit === U ? 'Стрибок' : TOUCH_NAME[bit];
    const half = !this.solo ? player : bit & MOVES ? 0 : this.half;
    return keyName(Object.keys(this.keys[half]).find((c) => this.keys[half][c] === bit) ?? '?');
  }
  bind(player: number, bit: number, code: string) {
    const mine = this.keys[player],
      old = Object.keys(mine).find((c) => mine[c] === bit);
    // A key that was taken trades places, so no action is ever left without one.
    for (const k of this.keys)
      if (k[code]) {
        const lost = k[code];
        delete k[code];
        if (old) k[old] = lost;
      }
    if (old && mine[old] === bit) delete mine[old];
    mine[code] = bit;
  }
  /** Buttons of a gamepad pressed since the last call, for menus: bits plus 1024 for start. */
  padPressed() {
    let v = 0;
    for (const p of navigator.getGamepads?.() ?? [])
      if (p) {
        v |= this.padBits(p, PAD); // in menus and talks A always means yes
        if (p.buttons[9]?.pressed) v |= 1024;
      }
    const fresh = v & ~this.padWas;
    this.padWas = v;
    if (fresh) this.device = 'pad';
    return fresh;
  }
  private padBits(p: Gamepad, map = this.open ? OPEN : PAD) {
    let v = 0;
    for (const [k, b] of Object.entries(map)) if (p.buttons[+k]?.pressed) v |= b;
    const [x = 0, y = 0] = p.axes;
    if (Math.hypot(x, y) > 0.4) {
      if (Math.abs(x) > 0.38 * Math.hypot(x, y)) v |= x < 0 ? L : R;
      if (Math.abs(y) > 0.55 * Math.hypot(x, y)) v |= y < 0 ? U : D;
    }
    return v;
  }
  /** Of two opposite keys the one pressed last wins: turning around needs no pause. */
  private keysOf(half: number) {
    let v = 0;
    for (const c of this.held) {
      const b = this.keys[half][c] ?? 0;
      v = b & SIDE ? (v & ~SIDE) | b : v | b;
    }
    return v;
  }
  /** Quick taps between two ticks are kept through the latch. */
  read(i: 0 | 1): number {
    let v = this.latch[i] | this.keysOf(i);
    this.latch[i] = 0;
    // Alone, both halves of the keyboard belong to player one: any hands, any mix.
    if (this.solo && i === 0) {
      const w = this.latch[1] | this.keysOf(1);
      this.latch[1] = 0;
      v = w & SIDE ? (v & ~SIDE) | w : v | w;
      if (this.held.has('Space') && !this.keys.some((k) => k.Space)) v |= U;
    }
    if (i === 0) v |= this.touch | this.stick;
    const p = navigator.getGamepads?.()[i];
    if (p) v |= this.padBits(p);
    if ((v & SIDE) === SIDE) v &= ~SIDE;
    return v;
  }
}
