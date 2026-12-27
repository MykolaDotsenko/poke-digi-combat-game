import * as THREE from 'three/webgpu';
import {
  cameraViewMatrix,
  cross,
  dFdx,
  dFdy,
  dot,
  float,
  mix,
  mx_worley_noise_float,
  normalViewGeometry,
  output,
  positionGeometry,
  positionView,
  smoothstep,
  uniform,
  uv,
  vec2,
  vec3,
  vec4,
  fwidth,
} from 'three/tsl';
import type { Look, RGB } from '../look';
import type { Lids } from './lids';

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
  /** the lids of its eyes */ lids?: Lids;
  /** how full a belly of light is, 0..1 */ belly?: N;
}
/** Echoes fall apart cell by cell from the ground up. */
export function scatter(m: THREE.MeshStandardNodeMaterial, p: N, pw: Power) {
  if (!pw.gone) return;
  const h: N = p.y.add(mx_worley_noise_float(p.mul(8)).mul(0.55));
  m.maskNode = h.greaterThan(pw.gone);
  m.emissiveNode = (m.emissiveNode as N).add(pw.tint.mul(smoothstep(0.2, 0, h.sub(pw.gone)).mul(smoothstep(0, 0.05, pw.gone))).mul(2.2));
}

/** 1 where a coat is seen from the side: only there do single hairs show, elsewhere a drawn coat is one clean surface. */
export const fringe = (): N => smoothstep(0.52, 0.86, normalViewGeometry.z.abs().oneMinus());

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
/**
 * Light laid on in steps, the way an animator paints it: what the sun gives is measured against the paint underneath and
 * gathered into a few flat tones with soft edges. `real` (0..1) keeps the true light where a thing must shine: metal, ice.
 * `flesh` (0..1) is the skin of a face: its light turns slowly, its shadow is shallow and warm, as if some of it came through.
 */
export function drawn(m: THREE.MeshStandardNodeMaterial, paint: N, real: N = float(0), flesh?: N) {
  const W = vec3(0.3, 0.55, 0.15),
    out: N = output,
    light: N = out.rgb.dot(W).div(paint.dot(W).add(0.035)).clamp(0.02, 6),
    // steps grow with the light, so that dim arenas get as many as bright ones
    s: N = light.log2().mul(1.15),
    f: N = s.fract(),
    steps: N = s
      .floor()
      .add(smoothstep(0.36, 0.64, f))
      .add(0.02)
      .div(1.15)
      .exp2(),
    tone: N = flesh ? mix(steps, mix(steps, light, 0.6).pow(0.62).mul(1.06), flesh) : steps,
    lit: N = out.rgb.mul(tone.div(light)),
    // An arena may be all teal or all amber; a beast still keeps a good part of its own colour, as a drawn one does.
    flat: N = mix(lit, paint.mul(tone.min(1.7)), real.oneMinus().mul(0.36));
  // Shadow is a colour, not the absence of one: it leans to violet, the light to amber.
  const deep: N = smoothstep(1.5, 0.35, tone).mul(real.oneMinus()),
    cool: N = flesh ? mix(vec3(0.9, 0.9, 1.22), vec3(1.06, 0.93, 1.0), flesh) : vec3(0.9, 0.9, 1.22),
    // Where light turns into shadow the colour is at its fullest, as if it glowed through the edge.
    brink: N = smoothstep(0.28, 0.5, f)
      .mul(smoothstep(0.74, 0.5, f))
      .mul(smoothstep(1.7, 0.9, tone))
      .mul(smoothstep(0.12, 0.3, tone))
      .mul(real.oneMinus()),
    shaded: N = flat.mul(mix(vec3(1.035, 1.0, 0.95), cool, deep)),
    toned: N = mix(shaded, vivid(shaded, 1.45).mul(vec3(1.14, 0.98, 0.94)), brink.mul(0.6));
  // A crisp line of sky along the upper edge lifts the beast off its background.
  const n: N = normalViewGeometry,
    edge: N = smoothstep(0.66, 0.78, n.z.abs().oneMinus())
      .mul(smoothstep(0.05, 0.45, n.y.add(n.x.abs().mul(0.35))))
      .mul(real.mul(-0.6).add(1));
  // And a thin cold line on the side the sun does not reach.
  const sun: N = cameraViewMatrix.mul(vec4(SUN, 0)).xyz,
    back: N = smoothstep(0.7, 0.8, n.z.abs().oneMinus())
      .mul(smoothstep(0.1, -0.35, n.dot(sun)))
      .mul(real.mul(-0.5).add(1));
  m.outputNode = vec4(
    mix(toned, out.rgb, real.mul(0.8).add(0.2))
      .add(paint.add(0.05).mul(edge).mul(0.62))
      .add(
        paint
          .add(0.07)
          .mul(vec3(0.5, 0.72, 1.15))
          .mul(back)
          .mul(0.55),
      ),
    out.a,
  );
}
/**
 * Edges of hair and feathers cover a part of a pixel instead of all or none of it, so they stay soft without being
 * transparent. `inside` is above zero where the thing is, and grows inwards.
 */
export function soften(m: THREE.MeshStandardNodeMaterial, inside: N) {
  m.alphaToCoverage = true;
  const cover: N = inside.add(0.5).clamp(0, 1).toVar();
  m.opacityNode = cover;
  // three.js grows the edge inwards only; half a step back keeps every hair as thick as it was drawn
  m.alphaTestNode = float(0.5).sub(fwidth(cover).mul(0.5));
}
/** Paint as clean as in a cartoon: fuller colour, no greys. */
export const vivid = (c: N, by = 1.2): N => mix(vec3(c.dot(vec3(0.3, 0.55, 0.15))), c, by).max(0);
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
