import * as THREE from 'three/webgpu';
import { float, mix, smoothstep, step, uniform, vec2, vec3 } from 'three/tsl';
import type { Eye } from '../face/muscles';
import type { Face } from '../face';
import { rgb, type N } from './parts';

/** Where the eye of this body is, and what the face does with its lids. */
export interface Lids {
  at: N;
  way: N;
  size: N;
  skin: N;
  set: N;
  each: N;
  bulge: N;
}
export function lidsOf(eye: Eye, face: Face, how: { alt?: boolean; divine?: N } = {}): Lids {
  const a = (eye.aside * Math.PI) / 180,
    s = ((eye.slant ?? 0) * Math.PI) / 180,
    skin = rgb((how.alt && eye.twin) || eye.lid);
  return {
    at: rgb(eye.at),
    way: uniform(new THREE.Vector4(Math.cos(a), Math.sin(a), Math.cos(s), Math.sin(s))),
    size: uniform(new THREE.Vector2(...eye.size)),
    skin: eye.holy && how.divine ? mix(skin, rgb(eye.holy), how.divine) : skin,
    set: face.set,
    each: face.each,
    bulge: uniform(eye.bulge ?? 9),
  };
}
/**
 * Lids are drawn, not modelled: everything inside the eye that lies above the edge of the upper lid, or below that of the lower
 * one, is skin. So a painted eye and one made of balls shut in the same way. `p` = place on the resting body.
 * Answers with how much of the eye is covered, the dark line of lashes along the edge, the shade they throw, and which glints lie under a closed lid.
 */
export function lids(p: N, l: Lids): { cover: N; lash: N; stray: N; shadow: N } {
  const q: N = vec3(p.x, p.y, p.z.abs()).sub(l.at),
    out: N = q.x.mul(l.way.x).add(q.z.mul(l.way.y)),
    // across the eye, towards the nose
    a: N = q.x.mul(l.way.y).sub(q.z.mul(l.way.x)),
    u: N = a.mul(l.way.z).sub(q.y.mul(l.way.w)).div(l.size.x).toVar(),
    v: N = q.y.mul(l.way.z).add(a.mul(l.way.w)).div(l.size.y).toVar();
  const own: N = mix(l.each.x, l.each.y, step(0, p.z)),
    up: N = l.set.x.max(own.mul(0.62)),
    low: N = l.set.y.max(own.mul(0.5)),
    arch: N = u.mul(u);
  // From 1.25 above the middle to as much below it. Anger pulls the inner end down, sorrow lifts it; joy bends both edges up.
  const top: N = mix(1.25, -1.25, up).sub(l.set.z.mul(u).mul(0.52)).sub(l.set.z.abs().mul(0.22)).sub(arch.mul(0.28)),
    bottom: N = mix(-1.25, 1.25, low)
      .add(l.set.w.mul(arch.mul(-0.75).add(0.35)))
      .sub(l.set.z.max(0).mul(u).mul(0.12))
      .add(arch.mul(0.12)),
    seam: N = top.add(bottom).mul(0.5),
    shut: N = smoothstep(0.02, -0.12, top.sub(bottom)),
    edge: N = mix(top, seam, shut);
  const eye: N = smoothstep(1.12, 1.02, vec2(u, v).length()).mul(step(out.abs(), l.size.x.mul(1.7))),
    cover: N = smoothstep(-0.05, 0.05, v.sub(top))
      .max(smoothstep(0.05, -0.05, v.sub(bottom)))
      .mul(eye),
    // the line is thin at the corners
    lash: N = smoothstep(shut.mul(0.08).add(0.17), 0.07, v.sub(edge).abs().add(arch.mul(0.05)))
      .mul(smoothstep(-1.2, -0.9, edge.mul(-1)))
      .mul(eye);
  // what the upper lid and its lashes throw on the eye
  const shadow: N = smoothstep(-0.62, 0.02, v.sub(edge)).mul(eye).mul(cover.oneMinus());
  return { cover, lash, shadow, stray: cover.greaterThan(0.5).and(out.greaterThan(l.bulge)) };
}
/** The lid itself: rounder where the eye bulges, darker in the fold. */
export const lidded = (l: Lids, p: N): N => l.skin.mul(smoothstep(-1.1, 0.6, p.y.sub(l.at.y).div(l.size.y)).mul(0.3).add(float(0.78)));
