import * as THREE from 'three/webgpu';
import { Fn, Loop, float, int, mix, smoothstep, uniform, uniformArray } from 'three/tsl';

/* Long shadows that a flash throws over the floor. A true shadow map would draw both beasts once more for every light, just when the
   screen has most to do. Here a body is a handful of thick lines, taken from its bones as they stand at this moment, and every point
   of the floor asks whether one of them is in the way of the light. While nothing flashes nobody asks. */
type N = any;
export type Spot = Pick<THREE.Vector3, 'x' | 'y' | 'z'>;
/** A part of a body between two places, so thick at each end; metres. */
export type Limb = (a: Spot, ra: number, b: Spot, rb: number) => void;
const MOST = 40;

/** How much of the light a thick line takes away, 0..1; the same sum as in the shader, for one point. `light` and `p` are the ends of the ray. */
export function shut(light: Spot, p: Spot, a: Spot, ra: number, b: Spot, rb: number) {
  const d1 = [light.x - p.x, light.y - p.y, light.z - p.z],
    d2 = [b.x - a.x, b.y - a.y, b.z - a.z],
    r = [p.x - a.x, p.y - a.y, p.z - a.z],
    dot = (u: number[], v: number[]) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2],
    cl = (v: number) => Math.max(0, Math.min(1, v)),
    A = dot(d1, d1),
    E = Math.max(dot(d2, d2), 1e-5),
    F = dot(d2, r),
    C = dot(d1, r),
    B = dot(d1, d2),
    s0 = cl((B * F - C * E) / Math.max(A * E - B * B, 1e-5)),
    t = cl((B * s0 + F) / E),
    s = cl((B * t - C) / A),
    off = Math.hypot(...d1.map((v, i) => r[i] + v * s - d2[i] * t)),
    thick = ra + (rb - ra) * t,
    soft = 0.016 + 0.034 * s * Math.sqrt(A),
    step = (lo: number, hi: number, v: number) => {
      const u = cl((v - lo) / (hi - lo));
      return u * u * (3 - 2 * u);
    };
  return step(thick + soft, thick - soft * 0.6, off) * step(1, 0.86, s);
}

/** 1 for two who touch each other, 0 for two with room between them; metres. */
export const near = (gap: number) => {
  const k = Math.max(0, Math.min(1, (2.9 - gap) / 1.7));
  return k * k * (3 - 2 * k);
};
export class Shades {
  private from = Array.from({ length: MOST }, () => new THREE.Vector4());
  private to = Array.from({ length: MOST }, () => new THREE.Vector4());
  private a: N = uniformArray(this.from as never, 'vec4' as never);
  private b: N = uniformArray(this.to as never, 'vec4' as never);
  private count: N = uniform(0, 'int');
  /** Where the two in the ring have their middle, how much they are in each other's shadow, 0..1, and how high the light is at least: over a giant's back, or his shadow would never end. */
  readonly pair: N = uniform(new THREE.Vector3(0, 0, 1.55));
  private n = 0;
  get size() {
    return this.count.value as number;
  }
  begin() {
    this.n = 0;
  }
  /** Two who stand breast to breast would throw one blot: then the light comes from between them, and the shadows part. */
  part(a: number, b: number, giant = false) {
    this.pair.value.set((a + b) / 2, giant ? 0 : near(Math.abs(a - b)), giant ? 3.5 : 1.55);
  }
  readonly add: Limb = (a, ra, b, rb) => {
    if (this.n >= MOST) return;
    this.from[this.n].set(a.x, a.y, a.z, ra);
    this.to[this.n++].set(b.x, b.y, b.z, rb);
  };
  end() {
    this.count.value = this.n;
  }
  /** How much of the light at `light` is kept from the point `p` of the floor, 0..1. */
  dark(light: N, p: N): N {
    return Fn(() => {
      const dark: N = float(0).toVar(),
        d1: N = light.sub(p).toVar(),
        A: N = d1.dot(d1).toVar();
      Loop({ start: int(0), end: this.count, type: 'int', condition: '<' }, ({ i }: N) => {
        const a: N = this.a.element(i).toVar(),
          b: N = this.b.element(i).toVar(),
          d2: N = b.xyz.sub(a.xyz).toVar(),
          r: N = p.sub(a.xyz).toVar(),
          E: N = d2.dot(d2).max(0.00001).toVar(),
          F: N = d2.dot(r).toVar(),
          C: N = d1.dot(r).toVar(),
          B: N = d1.dot(d2).toVar(),
          s0: N = B.mul(F)
            .sub(C.mul(E))
            .div(A.mul(E).sub(B.mul(B)).max(0.00001))
            .clamp(0, 1),
          t: N = B.mul(s0).add(F).div(E).clamp(0, 1).toVar(),
          s: N = B.mul(t).sub(C).div(A).clamp(0, 1).toVar(),
          off: N = r.add(d1.mul(s)).sub(d2.mul(t)).length(),
          thick: N = mix(a.w, b.w, t),
          // the farther from the ground, the softer
          soft: N = s.mul(A.sqrt()).mul(0.034).add(0.016);
        // whatever the light touches itself cannot hide it
        dark.assign(dark.max(smoothstep(thick.add(soft), thick.sub(soft.mul(0.6)), off).mul(smoothstep(1, 0.86, s))));
      });
      return dark;
    })();
  }
}
export const shades = new Shades();
