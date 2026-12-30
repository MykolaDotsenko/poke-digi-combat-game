import * as THREE from 'three/webgpu';
import { Fn, If, cameraViewMatrix, float, mix, smoothstep, uniform, vec3, vec4 } from 'three/tsl';

import { shades } from './shades';

/* Light that blows and missiles throw around them. A lamp of three.js would be a part of every program on the set, so each new
   one could stop the picture for a moment, and the floor would not hear of it. These are only numbers: a few places in the air,
   read by the skins (skin/parts.ts) and, for floor, stones and grass, by the lens (view/lens.ts). */
type N = any;
/** For its shadows the light steps back and up by so many metres: from too near a body throws a blot, not a figure. */
const BEHIND = 2.2,
  ABOVE = 0.95,
  /** and so far back for two who stand close */ CLOSE = 1.35;
/** How many of them are seen at once; the weakest give way. */
export const SLOTS = 4;

interface Source {
  x: number;
  y: number;
  z: number;
  c: THREE.Color;
  power: number;
  reach: number;
  /** seconds since it began, and how long it takes to go out */ t: number;
  life: number;
  /** a flame trembles, a flash does not */ alive: boolean;
}
export interface Glow {
  c: THREE.ColorRepresentation;
  /** 1 = a heavy blow */ power: number;
  /** metres */ reach: number;
}

/** The colour alone; how strong it shines is said by its power. */
const pure = (c: THREE.Color) => c.multiplyScalar(1 / Math.max(0.001, c.r, c.g, c.b));
/** A flash is at its brightest at once and goes out ever more slowly. */
export const fade = (t: number, life: number) => (t >= life ? 0 : (1 - t / life) ** 2);

export class Gleams {
  readonly at: N[] = Array.from({ length: SLOTS }, () => uniform(new THREE.Vector4(0, 0, 0, 1)));
  readonly hue: N[] = Array.from({ length: SLOTS }, () => uniform(new THREE.Vector3()));
  /** 0 = nothing shines, and nobody has to count anything */ readonly any: N = uniform(0);
  /** how far the place around steps back into the dark while a strong light is on, 0..1 */ readonly dusk: N = uniform(0);
  /** the player may ask for calmer light */ limit = 1;
  private flashes: Source[] = [];
  private held = new Map<unknown, Source>();
  private clock = 0;
  /** A blow: light that is there at once and goes out. */
  burst(x: number, y: number, { c, power, reach }: Glow, life = 0.3, z = 0.75) {
    // what flares up in the same place strengthens one light instead of taking the room of others
    const near = this.flashes.find((q) => Math.hypot(q.x - x, q.y - y) < 0.6);
    if (near) {
      if (power >= near.power * fade(near.t, near.life)) Object.assign(near, { x, y, z, power, reach, life, t: 0, c: pure(near.c.set(c)) });
      return;
    }
    if (this.flashes.length > 11) this.flashes.shift();
    this.flashes.push({ x, y, z, c: pure(new THREE.Color(c)), power, reach, t: 0, life, alive: false });
  }
  /** Lightning: a hair of a spark lights nothing, a true stroke lights both ends of its way. */
  stroke(a: THREE.Vector3, b: THREE.Vector3, w: number, c: string, life: number) {
    const len = a.distanceTo(b);
    if (w > 0.018)
      for (const u of len > 1.6 ? [0.15, 0.9] : [0.6])
        this.burst(
          a.x + (b.x - a.x) * u,
          a.y + (b.y - a.y) * u,
          { c, power: Math.min(1, 0.3 + w * 9), reach: 2.2 + Math.min(3, len * 0.7) },
          life + 0.08,
          a.z,
        );
  }
  /** Something that shines as long as it is there; to be told again in every frame. */
  hold(key: unknown, x: number, y: number, { c, power, reach }: Glow, z = 0.7) {
    const q = this.held.get(key);
    if (q) Object.assign(q, { x, y, z, power, reach, t: 0, c: pure(q.c.set(c)) });
    else this.held.set(key, { x, y, z, c: pure(new THREE.Color(c)), power, reach, t: 0, life: 0.14, alive: true });
  }
  /** The ground under the hero is always zero: when he climbs, everything in the air goes down. */
  lift(dy: number) {
    for (const q of [...this.flashes, ...this.held.values()]) q.y += dy;
  }
  clear() {
    this.flashes.length = 0;
    this.held.clear();
    this.update(0);
  }
  update(dt: number) {
    this.clock += dt;
    const shown = [...this.flashes, ...this.held.values()]
      .map((q) => ({ q, k: q.power * fade(q.t, q.life) * (q.alive ? 0.9 + 0.1 * Math.sin(this.clock * 31 + q.x * 3) : 1) }))
      .filter(({ k }) => k > 0.004)
      .sort((a, b) => b.k - a.k)
      .slice(0, SLOTS);
    for (let i = 0; i < SLOTS; i++) {
      const s = shown[i];
      if (!s) {
        this.hue[i].value.set(0, 0, 0);
        continue;
      }
      const { q } = s,
        k = Math.min(1.6, s.k) * this.limit;
      this.at[i].value.set(q.x, q.y, q.z, q.reach);
      this.hue[i].value.set(q.c.r * k, q.c.g * k, q.c.b * k);
    }
    this.any.value = shown.length ? 1 : 0;
    this.dusk.value = Math.max(0, Math.min(1, ((shown[0]?.k ?? 0) - 0.55) / 0.9)) * this.limit;
    for (const q of this.flashes) q.t += dt;
    this.flashes = this.flashes.filter((q) => q.t < q.life);
    for (const [key, q] of this.held) if ((q.t += dt) >= q.life) this.held.delete(key);
  }
}
/** There is one set, so there is one of these. */
export const gleams = new Gleams();

/** The sum of all lights at a place; `lit` tells how much of a light from that direction (in the world) the place takes. */
function sum(p: N, lit: (way: N) => N): N {
  const all: N = vec3(0, 0, 0).toVar();
  gleams.at.forEach((at, i) => {
    const off: N = at.xyz.sub(p),
      far: N = off.length().max(0.001),
      left: N = far.div(at.w).oneMinus().max(0);
    all.addAssign(gleams.hue[i].mul(left.mul(left)).mul(lit(off.div(far))));
  });
  return all;
}
/** On a body: laid on with a soft edge like all light here, and brightest along the outline that faces the blow. `n` = normal as the camera sees it. */
export const onBody = (p: N, n: N): N =>
  Fn(() => {
    const all: N = vec3(0, 0, 0).toVar();
    If(gleams.any.greaterThan(0), () => {
      const edge: N = n.z.abs().oneMinus().mul(0.9).add(0.7).toVar();
      all.assign(sum(p, (way) => smoothstep(-0.12, 0.62, n.dot((cameraViewMatrix as N).mul(vec4(way, 0)).xyz)).mul(edge)));
    });
    return all;
  })();
/** Heads of those in the ring: place and size. Near them a flash only tints, so that eyes and brows can be read at the brightest of a blow. */
export const heads: N[] = [0, 1, 2].map(() => uniform(new THREE.Vector4(0, -9, 0, 0.01)));
/** How much of the strongest light comes as far as this at all, whichever way one looks, 0..1. */
export const reached = (p: N): N => {
  const { x, y, z } = gleams.hue[0],
    left: N = p.sub(gleams.at[0].xyz).length().div(gleams.at[0].w).oneMinus().max(0);
  return x.max(y).max(z).mul(left).mul(gleams.any).mul(1.4).min(1);
};
/** 1 on a face, 0 away from it. */
export const onFace = (p: N): N =>
  heads.map((h): N => smoothstep(h.w, h.w.mul(0.62), p.sub(h.xyz).length())).reduce((a: N, b: N): N => a.max(b));
/** On everything else, once the picture is there: `n` = normal in the world. Light that comes flat along the floor still counts a little. */
export const onGround = (p: N, n: N): N => sum(p, (way) => n.dot(way).mul(0.75).add(0.25).max(0));
/**
 * Long shadows of the `casts` strongest lights, 0..1. They are thrown as if the light stood a step behind the two: then they run
 * towards the audience and to the sides, where one can see them, and they reach farther than the light itself, as in a drawing.
 */
export const hidden = (p: N, casts: number): N => {
  const all: N = float(0).toVar();
  gleams.at.slice(0, casts).forEach((at, i) => {
    const { x, y, z } = gleams.hue[i],
      tight: N = shades.pair.y,
      from: N = vec3(mix(at.x, shades.pair.x, tight.mul(0.75)), at.y.add(ABOVE).max(shades.pair.z), at.z.sub(mix(BEHIND, CLOSE, tight))),
      strong: N = x
        .max(y)
        .max(z)
        .mul(1.15)
        .min(1)
        .mul(smoothstep(at.w.mul(1.9).add(1.6), at.w.mul(0.6).add(1.4), from.sub(p).length()))
        .toVar();
    If(strong.greaterThan(0.03), () => {
      all.assign(all.max(shades.dark(from, p).mul(strong)));
    });
  });
  return all;
};
