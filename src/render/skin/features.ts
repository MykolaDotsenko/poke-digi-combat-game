import * as THREE from 'three/webgpu';
import { lidded, lids } from './lids';
import { painted, scatter, SUN, type N, type Power } from './parts';
import {
  atan,
  attribute,
  cameraViewMatrix,
  dot,
  float,
  mix,
  normalViewGeometry,
  positionGeometry,
  sin,
  smoothstep,
  step,
  vec2,
  vec3,
  vec4,
} from 'three/tsl';

/** What the small parts of a body are made of. */
const FEATURES = ['line', 'dark', 'nose', 'mouth', 'tongue', 'teeth', 'cloth', 'iris', 'white', 'gem'];
export const isFeature = (name: string) => FEATURES.includes(name);
/** The numbers that tell one small part from another; `fuse` writes them into its points. */
export function featured(name: string, box: THREE.Box3) {
  const wet = /^(iris|gem|nose|teeth|tongue|mouth)$/.test(name),
    [tight, k] =
      name === 'nose' || name === 'dark'
        ? [0.9, 0.5]
        : name === 'tongue' || name === 'mouth'
          ? [0.93, 0.2]
          : name === 'teeth'
            ? [0.93, 0.3]
            : name === 'gem'
              ? [0.9, 0.8]
              : [0.9, 0];
  // The iris is painted around its middle, so it must know where that is, how high it reaches and how wide.
  const mid = box.getCenter(new THREE.Vector3()),
    half = box.getSize(new THREE.Vector3()).multiplyScalar(0.5);
  return {
    kind: [Math.max(0, FEATURES.indexOf(name) - 4), wet ? 0.22 : 0.78, name === 'iris' ? Math.hypot(half.x, half.z) : tight, k],
    span: [mid.x, mid.y, mid.z, half.y],
  };
}
/** Eyes, mouth, claws of cloth and stones of every beast: one mesh and one program, whatever they are. */
export function features(pw: Power): THREE.Material {
  const m = new THREE.MeshStandardNodeMaterial(),
    p: N = positionGeometry,
    kind: N = attribute('kind', 'vec4'),
    span: N = attribute('span', 'vec4'),
    n: N = normalViewGeometry,
    rim: N = float(1).sub(n.z.abs()).clamp(0, 1);
  // A lid slides over everything the eye is made of.
  const lid = pw.lids && lids(p, pw.lids),
    c: N = lid ? mix(attribute('dye', 'vec3'), lidded(pw.lids!, p), lid.cover).mul(lid.lash.mul(-0.88).add(1)) : attribute('dye', 'vec3'),
    seen: N = lid ? lid.cover.max(lid.lash).oneMinus() : float(1);
  const is = (name: string): N => step(0.5, kind.x.sub(FEATURES.indexOf(name) - 4).abs()).oneMinus(),
    teeth = is('teeth'),
    cloth = is('cloth'),
    iris = is('iris').mul(seen),
    white = is('white').mul(seen),
    gem = is('gem');
  // Lit from above, richer towards the ground.
  const body: N = c.mul(mix(0.84, 1.1, smoothstep(0.1, 2.3, p.y)));
  // ---- the iris: a dark rim, threads that run from the pupil outwards, shade under the lid and light gathered at the bottom ----
  const off: N = p.sub(span.xyz),
    way: N = pw.lids ? pw.lids.way : vec4(0.8, 0.6, 1, 0),
    across: N = off.x.mul(way.y).sub(off.z.mul(p.z.sign()).mul(way.x)),
    disc: N = vec2(across.div(kind.z.max(0.001)), off.y.div(span.w.max(0.001))).toVar(),
    far: N = disc.length(),
    turn: N = atan(disc.x, disc.y),
    threads: N = sin(turn.mul(23).add(sin(turn.mul(9)).mul(2.1)))
      .mul(0.5)
      .add(0.5)
      .mul(smoothstep(0.3, 0.55, far))
      .mul(smoothstep(0.95, 0.7, far)),
    ring: N = smoothstep(0.76, 0.93, far),
    glowing: N = smoothstep(0.92, 0.2, disc.sub(vec2(0, -0.62)).mul(vec2(0.86, 1.25)).length()),
    // a flat bright eye of a forged body has no pupil to be drawn around
    round: N = smoothstep(0.42, 0.62, span.w.div(kind.z.max(0.001)));
  const iris_: N = c
      .mul(mix(0.3, 1.02, smoothstep(0.75, -0.55, disc.y)))
      .mul(threads.mul(0.42).add(0.84))
      .add(
        c
          .mul(0.6)
          .add(vec3(0.16, 0.15, 0.12))
          .mul(glowing)
          .mul(0.62),
      ),
    drawnIris: N = mix(iris_, c.mul(0.07).add(vec3(0.006, 0.004, 0.012)), ring.mul(0.94)),
    plainIris: N = c.mul(mix(1.5, 0.22, smoothstep(-1, 1, disc.y)));
  // Facets catch light in turn; the stone beats like a heart and burns when awake.
  const f: N = n.x.mul(3).add(n.y.mul(4)).add(p.y.mul(5)),
    beat: N = sin(pw.time.mul(3)).mul(0.5).add(0.5).pow(4);
  let paint: N = mix(body, c.mul(mix(0.82, 1, smoothstep(-0.6, 0.5, n.y))), teeth);
  paint = mix(
    paint,
    c.mul(
      sin(p.x.mul(34).add(p.y.mul(8)))
        .mul(0.06)
        .add(0.98),
    ),
    cloth,
  );
  paint = mix(paint, c.mul(0.25), iris);
  paint = mix(paint, vec3(0.4, 0.4, 0.4), white);
  paint = mix(paint, c.mul(mix(0.35, 0.8, smoothstep(-0.5, 0.8, sin(f)))), gem);
  const under: N = lid ? lid.shadow : float(0);
  paint = paint.mul(
    under
      .mul(teeth.max(iris))
      .mul(vec3(0.46, 0.5, 0.4))
      .oneMinus(),
  );
  const emit: N = mix(plainIris, drawnIris, round)
    .mul(under.mul(-0.5).add(1))
    .mul(pw.glow.mul(0.8).add(0.85))
    .mul(iris)
    .add(vec3(0.432, 0.444, 0.48).mul(white))
    .add(
      c
        .mul(
          smoothstep(0.2, 0.95, sin(f.mul(1.3)))
            .mul(0.7)
            .add(0.3),
        )
        .mul(beat.mul(0.25).add(0.6).add(pw.glow.mul(0.5)))
        .mul(gem),
    );
  const spec: N = smoothstep(kind.z, kind.z.add(0.025), dot(n, vec3(-0.32, 0.62, 0.72).normalize()))
    .mul(kind.w)
    .mul(seen);
  m.colorNode = paint.mul(0.82);
  m.roughnessNode = kind.y;
  // The skin of a face keeps a warm light on its dark side, so a lid must do the same.
  const away: N = smoothstep(0.5, -0.3, n.dot(cameraViewMatrix.mul(vec4(SUN, 0)).xyz)),
    warm: N = lid
      ? paint
          .mul(vec3(0.46, 0.29, 0.21))
          .mul(lid.cover)
          .mul(away)
      : vec3(0, 0, 0);
  m.emissiveNode = emit.add(warm).add(painted(paint, spec, n, rim, pw));
  scatter(m, p, pw);
  if (lid) {
    const there: N = lid.stray.not();
    m.maskNode = m.maskNode ? (m.maskNode as N).and(there) : there;
  }
  return m;
}
