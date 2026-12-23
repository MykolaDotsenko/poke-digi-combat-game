import * as THREE from 'three/webgpu';
import {
  cross,
  dFdx,
  dFdy,
  dot,
  float,
  mix,
  mx_worley_noise_float,
  normalViewGeometry,
  positionGeometry,
  positionView,
  smoothstep,
  uniform,
  uv,
  vec2,
  vec3,
} from 'three/tsl';
import type { Look, RGB } from '../look';

/* TSL node types are loose, so the shader code below works on `any`. */
export type N = any;
export const TWO = Math.PI * 2;

/** Where the sun of every arena stands, as seen from the fighters. */
export const SUN: N = vec3(-0.313, 0.715, 0.625);

export interface Power {
  flash: N;
  tint: N;
  glow: N;
  time: N;
  line: N;
  veil?: N;
  divine?: N;
  /** 1 = an echo from the Rift */ ghost?: N;
  /** everything below this height has turned to sparks */ gone?: N;
}
/** Echoes fall apart cell by cell from the ground up. */
export function scatter(m: THREE.MeshStandardNodeMaterial, p: N, pw: Power) {
  if (!pw.gone) return;
  const h: N = p.y.add(mx_worley_noise_float(p.mul(8)).mul(0.55));
  m.maskNode = h.greaterThan(pw.gone);
  m.emissiveNode = (m.emissiveNode as N).add(pw.tint.mul(smoothstep(0.2, 0, h.sub(pw.gone)).mul(smoothstep(0, 0.05, pw.gone))).mul(2.2));
}

/** Bends the surface normal by the slope of a height function, no textures needed. */
export function bump(h: N, strength: number | N): N {
  const px: N = dFdx(positionView),
    py: N = dFdy(positionView),
    n: N = normalViewGeometry;
  const r1: N = cross(py, n),
    r2: N = cross(n, px),
    det: N = dot(px, r1);
  const g: N = r1
    .mul(dFdx(h))
    .add(r2.mul(dFdy(h)))
    .mul(det.sign())
    .mul(strength);
  return n.mul(det.abs()).sub(g).normalize();
}
/** Colours of a beast are numbers handed to the shader, not part of it: beasts of one make share one program. */
export const rgb = (c: RGB): N => uniform(new THREE.Vector3(...c));

/** The same change of body and the same echo as the hide, for whatever is worn on it. */
export function worn(m: THREE.MeshStandardNodeMaterial, paint: N, emit: N, pw: Power, echo: Look['echo']) {
  const p: N = positionGeometry,
    rim: N = float(1).sub(normalViewGeometry.z.abs()).clamp(0, 1);
  if (pw.ghost) {
    const l: N = paint.dot(vec3(0.3, 0.55, 0.15));
    paint = mix(paint, mix(rgb(echo.dark), rgb(echo.pale), smoothstep(0.02, 0.7, l)), pw.ghost.mul(0.86));
    emit = mix(emit, rgb(echo.glow).mul(rim.pow(1.8)), pw.ghost.mul(0.7));
  }
  if (pw.veil) {
    const h: N = p.y.add(mx_worley_noise_float(p.mul(9)).mul(0.5)),
      on: N = smoothstep(0, 0.02, h.sub(pw.veil.x)).mul(smoothstep(0, 0.02, pw.veil.y.sub(h)));
    emit = mix(emit, mix(pw.tint, vec3(1, 1, 1), 0.6).mul(1.25), on);
    paint = paint.mul(on.oneMinus());
  }
  (m as any).colorNode = paint;
  m.emissiveNode = emit.add(vec3(1, 0.97, 0.9).mul(pw.flash).mul(rim.mul(0.6).add(0.25)));
  scatter(m, p, pw);
}
/** What every hand-painted part shares: a crisp highlight, a rim from the sky, the glow of power and the flash of a blow. */
export const painted = (paint: N, spec: N, n: N, rim: N, pw: Power): N =>
  paint
    .mul(vec3(0.05, 0.045, 0.08))
    .add(vec3(1, 1, 1).mul(spec).mul(0.4))
    .add(
      paint
        .add(0.06)
        .mul(smoothstep(0.58, 0.74, rim))
        .mul(smoothstep(-0.1, 0.6, n.y))
        .mul(0.4),
    )
    .add(
      pw.tint
        .mul(pw.glow)
        .mul(smoothstep(0.45, 0.7, rim))
        .mul(0.8),
    )
    .add(vec3(1, 0.97, 0.9).mul(pw.flash).mul(rim.mul(0.6).add(0.3)));
/** Where a point lies on its feather: x across, y from root to tip (the sculpting tool saves y upside down). */
export const quill = (): N => vec2(uv().x, uv().y.oneMinus());
