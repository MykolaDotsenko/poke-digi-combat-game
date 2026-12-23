import type { CharId } from '../../sim/types';
import { TWO, rgb, type N, type Power, worn } from './parts';
import * as THREE from 'three/webgpu';
import { lookOf } from '../look';
import {
  attribute,
  float,
  mix,
  mx_noise_float,
  normalLocal,
  normalViewGeometry,
  positionGeometry,
  positionLocal,
  sin,
  smoothstep,
  uniform,
  uv,
  vec3,
} from 'three/tsl';

/** Hammered gold with an engraved border; `uv` runs around and along each plate. */
export function gilded(char: CharId, pw: Power): THREE.Material {
  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide }),
    { gold: look, echo } = lookOf(char),
    storm = look.engraving === 'wave',
    p: N = positionGeometry,
    u: N = uv(),
    n: N = normalViewGeometry;
  const dent: N = mx_noise_float(p.mul(26)),
    grain: N = mx_noise_float(p.mul(vec3(90, 160, 90)));
  const wave: N = storm
      ? sin(u.x.mul(TWO * 9).add(sin(u.y.mul(TWO * 1.5)).mul(2.2)))
      : sin(u.x.mul(TWO * 8))
          .mul(0.55)
          .add(sin(u.y.mul(TWO * 5)).mul(0.55)),
    cut: N = smoothstep(storm ? 0.7 : 0.8, storm ? 0.95 : 1, wave.abs())
      .mul(smoothstep(0.16, 0.26, u.y))
      .mul(smoothstep(0.84, 0.74, u.y));
  const gold: N = mix(
    rgb(look.deep),
    rgb(look.bright),
    smoothstep(-0.7, 0.5, dent)
      .mul(0.35)
      .add(0.65)
      .mul(cut.mul(storm ? -0.4 : -0.34).add(1)),
  );
  m.metalnessNode = float(1);
  m.roughnessNode = dent.mul(0.07).add(grain.mul(0.05)).add(cut.mul(0.2)).add(0.34).clamp(0.24, 1);
  m.envMapIntensity = 1.75;
  m.normalNode = n.add(vec3(dent.mul(0.09).add(grain.mul(0.04)), dent.mul(0.07), 0)).normalize();
  const rim: N = float(1).sub(n.z.abs()).clamp(0, 1),
    sky: N = smoothstep(-0.2, 0.8, n.y);
  worn(
    m,
    gold,
    gold
      .mul(sky.mul(0.1).add(0.05))
      .add(gold.mul(rim.pow(3)).mul(sky).mul(0.45))
      .add(pw.tint.mul(cut).mul(pw.glow).mul(0.35)),
    pw,
    echo,
  );
  return m;
}
/** Stones hold a light of their own that beats with the Core. */
export function jewel(char: CharId, pw: Power): THREE.Material {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.1, metalness: 0.1 }),
    { jewel: look, echo } = lookOf(char),
    p: N = positionGeometry,
    n: N = normalViewGeometry,
    rim: N = float(1).sub(n.z.abs()).clamp(0, 1),
    v: N = uv().y;
  const beat: N = sin(pw.time.mul(3).sub(p.y.mul(3)))
      .mul(0.5)
      .add(0.5),
    facet: N = sin(n.x.mul(5).add(n.y.mul(7)).add(p.y.mul(6)))
      .mul(0.5)
      .add(0.5);
  const low = rgb(look.low),
    high = rgb(look.high),
    c: N = mix(low, high, facet.mul(0.55).add(v.mul(0.45)));
  m.envMapIntensity = 1.6;
  worn(
    m,
    c.mul(0.55),
    c
      .mul(beat.mul(0.3).add(0.55))
      .add(high.mul(rim.pow(2.5)).mul(0.7))
      .add(c.mul(pw.glow).mul(0.5)),
    pw,
    echo,
  );
  return m;
}

/** Coloured contour: a darker version of the part it surrounds. */
export function contour(pw: Power): THREE.Material {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide });
  m.colorNode = mix((attribute('dye', 'vec3') as N).mul(0.1), uniform(new THREE.Color('#0e0620')) as N, 0.5);
  m.positionNode = positionLocal.add((normalLocal as N).mul(pw.line));
  return m;
}
