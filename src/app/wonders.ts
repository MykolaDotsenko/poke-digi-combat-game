import * as THREE from 'three/webgpu';
import { input, live, opt, sound, view } from './desk';
import type { Wonder } from '../tale/shot';
import type { Element } from '../sim/types';
import { MM } from '../render/units';

/** What happens in a film besides the beasts: the Core, lightning, fire, a light that takes somebody away. */

const GLOW = '#ffe2a0';
const TINT: Record<Element, string> = {
  storm: '#4dffc3',
  ember: '#ff8a26',
  frost: '#8fdcff',
  hum: '#ff9fd2',
  amber: '#ffb43c',
  thunder: '#ffe27a',
  root: '#b6ee5c',
  sun: '#ffc83d',
  thread: '#ff6f8a',
  pack: '#9db8ff',
  resin: '#ffb84a',
  honey: '#ffc23a',
  forge: '#ff8a3c',
  hush: '#c3bcff',
  void: '#9fd8e6',
};
/** Seconds of light before the beast in it is gone. */
const TAKEN = 1.15;
interface Going {
  what: Wonder;
  by: 0 | 1;
  t: number;
}
let going: Going[] = [];
const at = new THREE.Vector3();
const each = (t: number, every: number) => Math.floor(t / every) !== Math.floor((t - 1 / 60) / every);

/** `white` = the whole screen is light for a moment. */
export function begin(what: Wonder, by: 0 | 1, white: () => void) {
  const fx = view.fx;
  switch (what.wonder) {
    case 'bolt': {
      const near = !!what.near,
        z = near ? -0.5 : -7,
        top = new THREE.Vector3(what.x + (Math.random() - 0.5) * 3, near ? 9 : 12, z),
        foot = new THREE.Vector3(what.x, near ? 0 : 1, z);
      for (const [w, c, sec] of [
        [near ? 0.13 : 0.2, '#7b5cff', 0.34],
        [near ? 0.07 : 0.1, '#4dffc3', 0.3],
        [near ? 0.035 : 0.05, '#f2fffb', 0.26],
      ] as const)
        fx.bolt(top, foot, w, c, sec, 3);
      view.lightning(near ? 1 : 0.8);
      sound.thunder(near ? 1 : 0.6, near ? 0.05 : 0.5);
      if (near) {
        fx.shock(what.x, 0.05, '#4dffc3', 3.4, 0.6, true);
        fx.spray(what.x, 0.2, 30, '#9affe0', 7, 3, 0.6);
        view.jolt(0.7);
        input.buzz(80, 0.7);
      }
      return;
    }
    case 'knock':
      sound.below();
      fx.toll(what.x, 0.06, 1.4 + 2.6 * what.k, 3, true, 0.12);
      fx.dust(what.x, Math.round(6 * what.k), 2);
      view.jolt(0.35 * what.k);
      input.buzz(50, 0.6 * what.k);
      return;
    case 'splash':
      fx.splash(what.x, 1.3);
      fx.toll(what.x, 0.06, 2.6, 3, true);
      return;
    case 'leave':
      sound.radiance(TAKEN);
      fx.beam(live.world.f[by].x * MM, TAKEN, 1.1, GLOW);
      break;
    case 'core':
      sound.gather(what.sec);
      break;
    case 'blaze':
      view.jolt(0.4);
      break;
  }
  going.push({ what, by, t: 0 });
  whiten = white;
}
let whiten = () => {};
export const still = () => (going = []);

/** One tick of everything that takes time. */
export function go() {
  const fx = view.fx;
  going = going.filter((g) => {
    const { what } = g,
      t = (g.t += 1 / 60);
    switch (what.wonder) {
      case 'core': {
        const k = Math.min(1, t / what.sec),
          z = what.z ?? 0.5,
          // they circle faster and nearer, and the last bit goes at once
          r = 1.25 * (1 - k ** 2.6) * Math.min(1, t * 2.5),
          a = t * 1.5 + k ** 2 * 7,
          n = what.of.length;
        what.of.forEach((el, i) => {
          const b = a + (i / n) * Math.PI * 2;
          fx.orb(
            what.x + Math.cos(b) * r,
            what.y + Math.sin(b) * r * 0.42 + 0.1 * Math.sin(t * 3 + i * 2),
            z + Math.sin(b) * r * 0.5,
            0.17 + 0.05 * k,
            TINT[el],
          );
        });
        if (k > 0.55 && each(t, 0.05)) fx.gather(at.set(what.x, what.y, z), what.of[Math.floor(t * 20) % n], k - 0.4);
        if (k < 1) return true;
        fx.shock(what.x, what.y, GLOW, 3.6, 0.55);
        fx.shock(what.x, 0.05, GLOW, 5, 0.8, true);
        fx.spray(what.x, what.y, 40, GLOW, 7, 2, 0.8);
        view.jolt(0.5);
        input.buzz(90, 0.6);
        return false;
      }
      case 'glow':
        fx.orb(what.x, what.y + 0.05 * Math.sin(t * 2.4), what.z ?? 0.5, 0.3 * Math.min(1, t * 4, (what.sec - t) * 3), GLOW, true);
        if (each(t, 0.12)) fx.plume(what.x, what.y, 'amber', 0.5);
        return t < what.sec;
      case 'leave': {
        const x = live.world.f[g.by].x * MM;
        if (t < TAKEN && each(t, 0.034)) fx.gather(at.set(x, 1.5, 0.2), what.element, t / TAKEN);
        if (t < TAKEN) return true;
        fx.shock(x, 0.05, GLOW, 5.5, 0.8, true);
        for (let i = 0; i < 18; i++) fx.plume(x, 1.5, what.element, 1.8);
        view.vanish(g.by);
        view.jolt(0.6);
        if (opt.flash) whiten();
        return false;
      }
      case 'blaze':
        if (each(t, 0.05)) fx.pillar(what.x, 5, 0.75 * Math.min(1, (what.sec - t) * 2));
        return t < what.sec;
      case 'warm':
        if (each(t, 0.09)) fx.plume((Math.random() - 0.5) * 9, 0.1, 'ember', 0.9);
        return t < what.sec;
      default:
        return false;
    }
  });
}
