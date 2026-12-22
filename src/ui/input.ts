import { DASH, D, GUARD, HEAVY, L, LIGHT, R, SPECIAL, SURGE, U } from '../sim/types';

export const KEYS: [Record<string, number>, Record<string, number>] = [
  { KeyA: L, KeyD: R, KeyW: U, KeyS: D, KeyF: LIGHT, KeyG: HEAVY, KeyH: SPECIAL, KeyR: GUARD, KeyT: SURGE, ShiftLeft: DASH },
  { ArrowLeft: L, ArrowRight: R, ArrowUp: U, ArrowDown: D, KeyJ: LIGHT, KeyK: HEAVY, KeyL: SPECIAL, KeyU: GUARD, KeyI: SURGE, KeyO: DASH },
];
const PAD: Record<number, number> = { 0: LIGHT, 1: HEAVY, 2: SPECIAL, 3: SURGE, 4: DASH, 5: GUARD, 7: GUARD, 12: U, 13: D, 14: L, 15: R };

export class Input {
  private held = new Set<string>(); private touch = 0; private stick = 0; private latch = [0, 0];
  solo = true;
  constructor(root: HTMLElement) {
    addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey) return;
      KEYS.forEach((k, i) => { if (k[e.code]) { if (!e.repeat) this.latch[i] |= k[e.code]; if (root.dataset.playing) e.preventDefault(); } });
      this.held.add(e.code);
    });
    addEventListener('keyup', (e) => this.held.delete(e.code));
    addEventListener('blur', () => this.clear());
    const pad = root.querySelector<HTMLElement>('#stick')!, knob = pad.firstElementChild as HTMLElement; let id = -1;
    const move = (e: PointerEvent) => {
      const r = pad.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, l = Math.hypot(x, y), m = Math.min(1, l) / (l || 1);
      knob.style.transform = `translate(${x * m * 34}px,${y * m * 34}px)`;
      this.stick = l < .28 ? 0 : (x > .34 * l + .06 ? R : x < -.34 * l - .06 ? L : 0) | (y < -.52 ? U : y > .48 ? D : 0);
    };
    const end = (e: PointerEvent) => { if (e.pointerId === id) { id = -1; this.stick = 0; knob.style.transform = ''; } };
    pad.addEventListener('pointerdown', (e) => { id = e.pointerId; pad.setPointerCapture(id); move(e); });
    pad.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); });
    pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
    const bits: Record<string, number> = { light: LIGHT, heavy: HEAVY, special: SPECIAL, guard: GUARD, surge: SURGE, dash: DASH };
    root.querySelectorAll<HTMLElement>('#pad [data-b]').forEach((b) => {
      const bit = bits[b.dataset.b!], up = () => { this.touch &= ~bit; b.classList.remove('on'); };
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); this.touch |= bit; this.latch[0] |= bit; b.classList.add('on'); });
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    });
  }
  clear() { this.held.clear(); this.touch = 0; this.stick = 0; this.latch = [0, 0]; }
  /** Quick taps between two ticks are kept through the latch. */
  read(i: 0 | 1): number {
    let v = this.latch[i]; this.latch[i] = 0;
    for (const c of this.held) v |= KEYS[i][c] ?? 0;
    // Alone at the keyboard, the arrow side works for player one as well.
    if (this.solo && i === 0) { v |= this.latch[1]; this.latch[1] = 0; for (const c of this.held) v |= KEYS[1][c] ?? 0; }
    if (i === 0) v |= this.touch | this.stick;
    const p = navigator.getGamepads?.()[i];
    if (p) {
      for (const [k, b] of Object.entries(PAD)) if (p.buttons[+k]?.pressed) v |= b;
      if (p.axes[0] < -.45) v |= L; if (p.axes[0] > .45) v |= R; if (p.axes[1] < -.6) v |= U; if (p.axes[1] > .5) v |= D;
    }
    if ((v & (L | R)) === (L | R)) v &= ~(L | R);
    return v;
  }
}
