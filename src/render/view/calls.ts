import * as THREE from 'three/webgpu';
import type { HeroId } from '../../quest';
import type { Fx } from '../fx';

/** What a call looks like: the ring that goes over the country, what comes out of the one who calls, and a step made on air. `y` = the height of the chest. */
type Show = (fx: Fx, x: number, y: number, dir: number) => void;
interface Call {
  ring: string;
  out?: Show;
  stair?: Show;
}
const at = (x: number, y: number, z = 0.1) => new THREE.Vector3(x, y, z);
/** A beat of nothing but air. */
export const beat: Show = (fx, x, y) => {
  fx.shock(x, y, '#e8f4ff', 1.6, 0.36, true);
  fx.wisp({ x, y }, 5, '#e8f4ff', 0, -1.2, 0.16);
};
export const CALLS: Record<HeroId, Call> = {
  siroman: { ring: '#9db8ff' },
  mys: {
    ring: '#ffd27a',
    out: (fx, x, y, dir) => {
      fx.howl(x + dir * 0.35, y, dir, 5, 0.8);
      fx.needles(x + dir * 0.4, y, 9, 3.4, dir);
    },
  },
  zivra: {
    ring: '#8fe6ff',
    out: (fx, x, y, dir) => {
      fx.shock(x, y - 0.4, '#8fe6ff', 2.9, 0.4);
      fx.howl(x + dir * 0.4, y, dir, 3, 1.1);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.4;
        fx.bolt(at(x, y - 0.5), at(x + Math.cos(a) * 2.3, y - 0.5 + Math.sin(a) * 1.5, 0.2), 0.05, '#bff4ff', 0.2, 2);
      }
    },
  },
  perun: {
    ring: '#ffd873',
    // a step of thunder, right under his boots
    stair: (fx, x, y) => {
      fx.shock(x, y, '#ffe08a', 2.1, 0.42, true);
      for (const k of [-0.5, 0, 0.5])
        fx.bolt(at(x + k * 0.5, y + 0.1, 0.4), at(x + k * 2.4, y - 1.1 - Math.random() * 0.5, 0.5), 0.05, '#ffe9a0', 0.2, 2);
      fx.fleck({ x, y }, 16, '#ffe9a8', 3.4, 4, 0.04);
    },
  },
  // heat before the voice, and the voice shakes the ground
  kordrak: {
    ring: '#ff9a4a',
    out: (fx, x, y, dir) => {
      fx.howl(x + dir * 0.5, y + 0.1, dir, 4, 1.3);
      fx.embers(x + dir * 0.7, y, 26, 1.1);
      fx.shock(x, y - 1.3, '#ff7a22', 2.6, 0.5, true);
    },
  },
  // one ring, thin as ice on a bucket, and feathers of frost
  tykhovii: {
    ring: '#c8efff',
    out: (fx, x, y, dir) => {
      fx.howl(x + dir * 0.3, y + 0.5, dir, 2, 1.7);
      fx.breathe(x + dir * 0.4, y + 0.4, 9, dir);
      fx.down(x, y + 0.6, 7, 1.4);
    },
    stair: (fx, x, y) => {
      fx.shock(x, y + 0.5, '#c8efff', 1.7, 0.34, true);
      fx.down(x, y + 0.7, 6, 1.6);
      fx.wisp({ x, y: y + 0.4 }, 6, '#e4f7ff', 0, -1.6, 0.2);
    },
  },
  // the knock goes into the ground, and circles come up from it as from water
  vykhluna: {
    ring: '#ffb3da',
    out: (fx, x, y) => {
      fx.knock(x, 1);
      fx.toll(x, y - 1.4, 2.4, 4, true, 0.1);
      fx.bubbles(x, y - 1.2, 14, 1.4, 1.6);
    },
  },
  // whoever stands about in the grass turns round
  veles: {
    ring: '#b6ee5c',
    out: (fx, x, y, dir) => {
      fx.howl(x + dir * 0.4, y + 0.2, dir, 4, 1.2);
      fx.leaves(x + dir * 0.3, y, 16, 2.4);
      fx.stir(x, 1);
    },
  },
  // laughter one can see
  dazhboh: {
    ring: '#ffd75a',
    out: (fx, x, y) => {
      fx.dawn(x, y + 0.6, 2.4, 0.5, -0.8);
      fx.glints(x, y + 0.3, 18, 3.2);
    },
  },
  // a loop thrown over the hills
  mokosha: {
    ring: '#ff9db0',
    out: (fx, x, y, dir) => {
      fx.stitch(x + dir * 0.3, y, 1.5, 0.6);
      fx.fluff(x + dir * 0.4, y, 14, 1.8);
      fx.howl(x + dir * 0.35, y + 0.2, dir, 3, 0.9);
    },
  },
  // the whole hive hums with him, and comes out to see what it is about
  medobir: {
    ring: '#ffc24a',
    out: (fx, x, y, dir) => {
      fx.toll(x, y - 0.3, 2.2, 3, false, 0.14);
      fx.swarm(x, y - 0.5, 26, 1.5, 2.6);
      fx.howl(x + dir * 0.35, y + 0.4, dir, 3, 0.9);
    },
  },
  // iron on stone; everything that was made well answers
  svaroh: {
    ring: '#ffb070',
    out: (fx, x, y, dir) => {
      fx.clang(x + dir * 0.8, y - 1.3, 1.3);
      fx.sparks(x + dir * 0.8, y - 1.3, 26, 5, 0);
      fx.toll(x + dir * 0.8, y - 1.3, 2.6, 3, true, 0.12);
    },
  },
};
