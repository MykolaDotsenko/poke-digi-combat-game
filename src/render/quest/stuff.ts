import * as THREE from 'three/webgpu';
import {
  abs,
  atan,
  attribute,
  bumpMap,
  float,
  mix,
  fract,
  mx_fractal_noise_float,
  mx_noise_float,
  normalView,
  normalWorld,
  positionLocal,
  positionWorld,
  sin,
  smoothstep,
  step,
  uniform,
  vec2,
  vec3,
} from 'three/tsl';
import { load } from '../unpack';

/** What the inhabitants of the meadows and their things are made of. The models come from tools/build_steppe.py. */
type N = any;
export type Parts = Map<string, THREE.BufferGeometry>;

/** Reads a set of loose parts, each with its joint at zero. */
export async function parts(file: 'steppe' | 'lady' | 'forest' | 'bridge' | 'nava' | 'vyrii' | 'lukomore'): Promise<Parts> {
  const { scene } = await load(`arena/${file}.glb.gz`),
    all: Parts = new Map();
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) all.set(m.name, m.geometry);
  });
  return all;
}

/** The numbers one thing changes while it lives. */
export interface Mood {
  /** struck a moment ago */ flash: { value: number };
  /** eyes, carvings and everything else that burns */ glow: { value: number };
  /** 0 = whole, 1 = gone into sparks */ gone: { value: number };
  /** colour of its light */ hue: { value: THREE.Color };
  /** which way loose cloth is blown, metres at the hem */ blow: { value: THREE.Vector3 };
}
export const mood = (hue = '#ffb347'): Mood => ({
  flash: uniform(0),
  glow: uniform(1),
  gone: uniform(0),
  hue: uniform(new THREE.Color(hue)),
  blow: uniform(new THREE.Vector3()),
});

/**
 * Painted in three tones like the fighters: a clear shadow, a clear light, a bright edge.
 * uv.y tells the kind: 0 cloth and skin, 1 polished, 2 metal, 3 light, 4 straw, 5 stone, 6 earth, 7 a root that stands, 8 one that lies;
 * uv.x how loosely it hangs, on stone and on roots how much it glows.
 */
export function stuff(t: N, k: Mood, frost: N = float(0) as N, sewn?: (at: N, cloth: N) => N): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide }),
    way: N = attribute('uv', 'vec2'),
    at: N = vec2(way.x, way.y.oneMinus()), // the exporter turns this one upside down
    is = (n: number): N => step(at.y.sub(n).abs(), 0.45),
    [wet, metal, light, straw, stone, soil, up, along] = [is(1), is(2), is(3), is(4), is(5), is(6), is(7), is(8)],
    root: N = up.add(along),
    hard: N = stone.add(root),
    raw: N = attribute('color', 'vec3'),
    q: N = positionLocal,
    w: N = positionWorld,
    n: N = normalView,
    rim: N = n.z.abs().oneMinus().clamp(0, 1),
    hue: N = k.hue,
    glow: N = k.glow,
    flash: N = k.flash,
    gone: N = k.gone,
    loose: N = at.x.mul(hard.oneMinus());
  // Cloth and hair: slow waves run from where they are fastened to the hem.
  const wave: N = sin(t.mul(2.3).sub(loose.mul(4.2)).add(q.x.mul(3)).add(q.z.mul(2.4))),
    small: N = sin(t.mul(5.1).sub(loose.mul(8)).add(q.z.mul(9)).add(q.x.mul(7)));
  m.positionNode = q
    .add(vec3(wave.mul(0.055).add(small.mul(0.016)), wave.mul(0.012), small.mul(0.03).add(wave.mul(0.03))).mul(loose))
    .add((k.blow as N).mul(loose.mul(loose)));
  const tone: N = mx_noise_float(q.mul(3.2)).mul(0.08).add(1),
    grain: N = mx_noise_float(q.mul(vec3(46, 9, 46)))
      .mul(straw)
      .mul(0.16)
      .add(1);
  let paint: N = raw.mul(tone).mul(grain);
  if (sewn) paint = sewn(q, paint);
  // stone is chipped, earth is clods: both are read from the same rough noise
  const rough: N = stone.add(soil).clamp(0, 1),
    chips: N = mx_fractal_noise_float(q.mul(mix(float(7), float(4.4), soil)), 4),
    // furrows run with the root
    furrow: N = mx_fractal_noise_float(q.mul(mix(vec3(15, 1.9, 15), vec3(1.9, 15, 15), along)), 3).mul(root),
    crack: N = smoothstep(0.05, 0, abs(mx_noise_float(q.mul(2.6).add(11))).sub(0.012)).mul(stone);
  paint = paint
    .mul(
      mix(
        float(1),
        chips
          .mul(mix(float(0.75), float(1.3), soil))
          .add(0.95)
          .clamp(0.3, 1.5),
        rough,
      ),
    )
    .mul(crack.mul(0.32).oneMinus())
    .mul(furrow.mul(0.62).add(1).clamp(0.35, 1.45));
  m.normalNode = bumpMap(chips.mul(0.045).sub(crack.mul(0.02)).mul(rough).add(furrow.mul(0.04)) as N);
  // hoarfrost lies on whatever looks up
  const rime: N = smoothstep(0.25, 0.75, (normalWorld as N).y.add(mx_noise_float(w.mul(5)).mul(0.35)))
    .mul(frost)
    .mul(light.oneMinus());
  paint = mix(paint, vec3(0.72, 0.84, 1), rime.mul(0.72));
  // it falls apart into sparks from the feet up
  const torn: N = mx_noise_float(q.mul(9)).mul(0.5).add(0.5),
    edge: N = smoothstep(gone.add(0.09), gone, torn).mul(step(0.001, gone));
  m.maskNode = torn.greaterThanEqual(gone.mul(1.12).sub(0.02));
  // on a root the light comes out of the furrows, on stone out of what is carved
  const carved: N = hard.mul(at.x).mul(mix(float(1), smoothstep(0.06, -0.2, furrow).mul(0.85).add(0.06), root));
  m.colorNode = mix(paint, vec3(0, 0, 0), light.mul(0.6).max(carved.mul(0.5)));
  m.roughnessNode = mix(mix(float(0.86), float(0.34), wet), float(0.32), metal);
  m.metalnessNode = metal.mul(0.78);
  m.emissiveNode = raw
    .mul(light)
    .mul(glow.mul(1.25).add(0.25))
    .add(hue.mul(carved).mul(glow).mul(1.7))
    .add(paint.mul(0.55).add(hue.mul(0.1)).mul(rim.pow(2.6)).mul(0.9))
    .add(hue.mul(edge).mul(3))
    .add(vec3(1, 0.95, 0.9).mul(flash).mul(rim.mul(0.5).add(0.6)));
  m.envMapIntensity = 0.55;
  return m;
}

/** Red and gold cross-stitch round a hem: `v` runs 0..1 across the band, `u` counts the stars along it. */
const row = (u: N, v: N): N => {
  const s: N = abs(fract(u).sub(0.5)).mul(2),
    d: N = abs(v.sub(0.5)).mul(2),
    // threads cross in squares, so every edge goes in small steps
    sum: N = s.add(d),
    line = (a: number, w: number): N => smoothstep(w, w * 0.6, abs(sum.sub(a)));
  return line(0.85, 0.14)
    .add(smoothstep(0.42, 0.34, sum))
    .add(line(1.35, 0.09).mul(step(d, 0.8)))
    .add(smoothstep(0.86, 0.9, d))
    .clamp(0, 1)
    .mul(step(d, 1));
};
/** The gown of the lady: three bands of embroidery low on the skirt. */
export const gown = (q: N, cloth: N): N => {
  const a: N = atan(q.z, q.x).div(Math.PI * 2),
    low: N = q.y.sub(q.x.negate().max(0).mul(0.12)),
    r: N = step(0.16, vec2(q.x, q.z).length()),
    wide: N = row(a.mul(18), low.sub(0.2).div(0.17)),
    thin: N = row(a.mul(54), low.sub(0.405).div(0.045)).max(row(a.mul(54), low.sub(0.125).div(0.045))),
    c: N = mix(cloth, vec3(0.62, 0.015, 0.03), wide.mul(r));
  return mix(c, vec3(0.86, 0.36, 0.05), thin.mul(r));
};
