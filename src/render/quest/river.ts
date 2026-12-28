import * as THREE from 'three/webgpu';
import {
  abs,
  float,
  mix,
  mx_fractal_noise_float,
  mx_noise_float,
  positionLocal,
  positionWorld,
  smoothstep,
  uniform,
  uv,
  vec2,
  vec3,
} from 'three/tsl';
import { toView } from '../lands/kit';
import type { Climate } from './climate';

// Flames leave their depth behind, or the haze and the drawn contours of what stands behind them would lie over them.

/** The river that flows with fire until its throat is free, and every kind of flame that comes out of it. */

type N = any;
/** Height of the river, metres from the zero of the level. */
export const LEVEL = -4.2;

/** Fire or water as far as one sees. It lies still under whoever goes over it: the picture is made from the place, not from the sheet. */
export function river(t: N, clime: Climate, crust = 0) {
  const m = new THREE.MeshStandardNodeMaterial({ transparent: true }),
    w: N = positionWorld,
    x: N = w.x.add(clime.origin),
    z: N = w.z,
    { last } = clime.mask(x),
    flow: N = t.mul(0.32),
    at: N = vec2(x.mul(0.2).sub(flow), z.mul(0.34)),
    // the skin is torn into floes; between them the fire is white
    fold: N = mx_fractal_noise_float(vec3(at.x.mul(0.8), at.y.mul(0.8), t.mul(0.05)), 3),
    skin: N = mx_fractal_noise_float(vec3(at.x.add(fold.mul(0.9)), at.y.add(fold.mul(1.4)), t.mul(0.07)), 4),
    seam: N = smoothstep(0.17 - crust * 0.09, 0, abs(skin)),
    // `crust` = how much more of it has cooled: the floes are larger and darker
    floe: N = smoothstep(0.06 - crust * 0.05, 0.34 - crust * 0.2, abs(skin)),
    breath: N = mx_noise_float(vec3(x.mul(0.12), z.mul(0.12), t.mul(0.35)))
      .mul(0.35)
      .add(0.85),
    crumb: N = mx_noise_float(vec3(x.mul(2.2).sub(flow.mul(9)), z.mul(3.2), 2))
      .mul(0.5)
      .add(0.5),
    hot: N = mix(vec3(1.05, 0.15, 0.018), vec3(1.9, 0.72, 0.1), seam)
      .add(vec3(0.7, 0.6, 0.25).mul(seam.pow(3)))
      .mul(breath)
      .mul(mix(float(1), crumb.mul(0.16).add(0.02), floe)),
    wave: N = mx_noise_float(vec3(x.mul(0.9).sub(t.mul(0.5)), z.mul(2.2), t.mul(0.4))),
    wide: N = mx_noise_float(vec3(x.mul(0.3).add(t.mul(0.2)), z.mul(0.8), 5)),
    glint: N = smoothstep(0.42, 0.66, wave.add(wide.mul(0.5)));
  m.colorNode = mix(vec3(0.05, 0.028, 0.03), vec3(0.055, 0.17, 0.26), last);
  m.emissiveNode = mix(hot, vec3(0.03, 0.085, 0.12).add(vec3(0.95, 0.9, 0.75).mul(glint.mul(0.42))), last);
  m.roughnessNode = mix(float(0.8), float(0.16), last);
  m.normalNode = toView(vec3(wave.mul(0.12).add(skin.mul(floe).mul(0.4).mul(last.oneMinus())), 1, wide.mul(0.12)).normalize());
  // far away it runs into the painted one
  m.opacityNode = smoothstep(-44, -24, z);
  m.envMapIntensity = 0.7;
  // the painted river behind it knows no haze either
  m.fog = false;
  // it ends before the camera, and in small pieces: one huge sheet that passes under the lens is cut imprecisely
  const o = new THREE.Mesh(new THREE.PlaneGeometry(130, 57, 26, 12).rotateX(-Math.PI / 2).translate(0, 0, -20), m);
  o.position.y = LEVEL;
  o.renderOrder = -1;
  return o;
}

/**
 * A tongue of fire on an upright sheet, 0..1 high. `k` = how strong it is, `wild` = how fast it climbs, `cold` = how far it has turned to steam.
 * `column` keeps it narrow all the way up, as if something pushed it.
 */
export function blaze(
  t: N,
  k: N,
  { seed = 0, wild = 1, column = false, gold = false }: { seed?: number; wild?: number; column?: boolean; gold?: boolean } = {},
) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, side: THREE.DoubleSide, alphaTest: 0.32 }),
    u: N = uv(),
    v: N = u.y.div(k.max(0.02)),
    climb: N = t.mul(1.5 * wild),
    x: N = u.x.sub(0.5).mul(2),
    // neighbours burn differently, but the sheet itself never slides through its own noise
    slow: N = mx_noise_float(vec3(x.mul(0.9).add(seed * 7.13), u.y.mul(1.7).sub(climb.mul(0.8)), t.mul(0.5))),
    lick: N = mx_noise_float(
      vec3(x.mul(column ? 3.4 : 2.6).add(seed * 3.7), u.y.mul(column ? 2.2 : 2.6).sub(climb.mul(1.5)), t.mul(0.7).add(seed)),
    ),
    fine: N = mx_noise_float(vec3(x.mul(7.5).add(seed), u.y.mul(5.5).sub(climb.mul(2.6)), seed)),
    bent: N = x.add(slow.mul(v.mul(column ? 0.3 : 0.75).add(0.08))),
    // a tongue narrows towards its tip; a column opens a little and falls apart only at the top
    wide: N = column
      ? v.mul(0.12).add(0.42).add(lick.mul(0.12))
      : v
          .oneMinus()
          .max(0)
          .pow(0.62)
          .mul(0.66)
          .add(lick.mul(0.2).mul(v.add(0.15))),
    inner: N = abs(bent).div(wide.max(0.02)).oneMinus(),
    torn: N = lick.mul(0.55).add(fine.mul(0.4)).add(0.42),
    shape: N = inner.sub(torn.max(0).mul(column ? smoothstep(0.35, 1.02, v).mul(1.5).add(0.12) : v.mul(1.35))),
    body: N = smoothstep(0, 0.1, shape)
      .mul(smoothstep(1.02, 0.88, v))
      .mul(smoothstep(1, 0.86, abs(x))),
    warm: N = smoothstep(0.05, 0.42, shape.add(fine.mul(0.14))),
    core: N = smoothstep(0.5, 0.95, shape.sub(v.mul(column ? 0.12 : 0.5)).add(lick.mul(0.3)));
  m.fog = false;
  // red at the edge and at the tip, yellow at the foot, where it is hottest
  const heat: N = shape.add(v.oneMinus().mul(column ? 0.12 : 0.3)).add(fine.mul(0.1));
  m.colorNode = mix(
    // a fire people sit round is gold, and orange only at its edges
    gold
      ? mix(vec3(1.05, 0.2, 0.004), vec3(1.5, 0.56, 0.02), smoothstep(0.12, 0.42, heat))
      : mix(vec3(0.72, 0.035, 0.002), vec3(1.15, 0.2, 0.004), smoothstep(0.12, 0.42, heat)),
    mix(vec3(1.35, 0.55, 0.02), vec3(1.7, 1.2, 0.3), core),
    smoothstep(0.5, 0.95, heat),
  );
  m.opacityNode = body
    .mul(warm.mul(0.3).add(0.68))
    .mul(smoothstep(0, 0.08, k))
    .mul(smoothstep(0, 0.05, u.y).mul(0.7).add(0.3))
    .clamp(0, 1);
  return m;
}
/** One upright flame `w` wide and `h` high; its foot is at zero. */
export function tongue(t: N, w: number, h: number, seed: number, o: { wild?: number; column?: boolean; gold?: boolean } = {}) {
  const k: { value: number } & N = uniform(0),
    mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), blaze(t, k, { seed, ...o }));
  mesh.renderOrder = 3;
  return { mesh, k };
}
/** Breath that has become fire: it lies along the way, `long` is set by the scale. 0 of the sheet is the mouth. */
export function gush(t: N, k: N) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, side: THREE.DoubleSide, alphaTest: 0.32 }),
    u: N = uv(),
    x: N = positionLocal.x,
    run: N = t.mul(5.2),
    big: N = mx_fractal_noise_float(vec3(x.mul(9).sub(run), u.y.mul(2.4), t.mul(0.8)), 3),
    small: N = mx_noise_float(vec3(x.mul(26).sub(run.mul(2.2)), u.y.mul(6), 3)),
    open: N = smoothstep(0, 0.16, u.x).mul(0.72).add(0.2),
    side: N = abs(u.y.sub(0.5).add(big.mul(0.12)))
      .mul(2)
      .div(open),
    shape: N = side
      .oneMinus()
      .add(big.mul(0.75))
      .add(small.mul(0.26))
      .sub(smoothstep(0.86, 1, u.x).mul(1.2)),
    body: N = smoothstep(0.04, 0.16, shape);
  m.colorNode = mix(
    mix(vec3(0.95, 0.1, 0.01), vec3(1.5, 0.42, 0.035), smoothstep(0.14, 0.52, shape.add(small.mul(0.12)))),
    vec3(1.9, 1.2, 0.42),
    smoothstep(0.66, 1.05, shape.add(big.mul(0.25))),
  );
  m.fog = false;
  m.opacityNode = body.mul(k).clamp(0, 1);
  return m;
}
