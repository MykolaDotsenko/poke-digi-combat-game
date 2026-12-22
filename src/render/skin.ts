import * as THREE from 'three/webgpu';
import {
  cross, dFdx, dFdy, dot, float, mix, hue, mx_noise_float, mx_worley_noise_float, normalLocal, normalMap, normalViewGeometry, texture,
  positionGeometry, positionLocal, positionView, sin, smoothstep, uniform, vec3,
} from 'three/tsl';
import type { CharId } from '../sim/types';

/* TSL node types are loose, so the shader code below works on `any`. */
type N = any;

export interface Power { flash: N; tint: N; glow: N; time: N; line: N; veil?: N; divine?: N }

/** Bends the surface normal by the slope of a height function, no textures needed. */
export function bump(h: N, strength: number): N {
  const px: N = dFdx(positionView), py: N = dFdy(positionView), n: N = normalViewGeometry;
  const r1: N = cross(py, n), r2: N = cross(n, px), det: N = dot(px, r1);
  const g: N = r1.mul(dFdx(h)).add(r2.mul(dFdy(h))).mul(det.sign()).mul(strength);
  return n.mul(det.abs()).sub(g).normalize();
}
const col = (c: THREE.Color): N => uniform(c);

/** Three painted tones with soft, brush-like borders between them. */
const ramp = (() => {
  const n = 128, d = new Uint8Array(n), s = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < n; i++) { const x = i / (n - 1); d[i] = Math.round(255 * (.62 * s(.47, .52, x) + .38 * s(.7, .78, x))); }
  const t = new THREE.DataTexture(d, n, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
})();

/** Sculpted hide with a painted texture. Mint (storm) or orange (ember) paint is what glows. */
export function hide(char: CharId, src: THREE.MeshStandardMaterial, pw: Power, alt: boolean, form = 0): THREE.Material {
  const m = new THREE.MeshToonNodeMaterial({ gradientMap: ramp }), storm = char === 'zivra', p: N = positionGeometry;
  for (const t of [src.map, src.normalMap]) if (t) t.anisotropy = 4;
  const raw: N = texture(src.map!).rgb, relief: N = normalMap(texture(src.normalMap!), uniform(new THREE.Vector2(1, 1).multiplyScalar(form ? .32 : storm ? .55 : .85)));
  m.normalNode = relief;
  const n: N = relief, lit: N = storm
    ? smoothstep(.1, .3, raw.g.sub(raw.r.max(raw.b.mul(.82))))
    : smoothstep(.16, .42, raw.r.sub(raw.b.mul(1.3))).mul(smoothstep(.1, .3, raw.r.sub(raw.g.mul(1.45)))).mul(smoothstep(.02, .1, raw.g.sub(raw.b.mul(1.1))));
  let paint: N = alt ? mix(hue(raw, float(storm ? 2.35 : 2.8)), raw, lit) : raw;
  paint = paint.mul(mix(.82, 1.12, smoothstep(.05, 2.2, p.y)));
  const rim: N = float(1).sub(n.z.abs()).clamp(0, 1), top: N = smoothstep(-.1, .6, n.y), edge: N = smoothstep(.5, .78, rim);
  const shine: N = smoothstep(.93, .97, dot(n, vec3(-.32, .62, .72).normalize())).mul(storm ? .05 : .16);
  let plate: N = float(0), sheen: N = float(0), charge: N = float(0);
  if (form) {
    // Nanotech plate: whatever is neither hide nor glow is metal, with sky and ember streaks sliding over it.
    const hi: N = raw.r.max(raw.g).max(raw.b), lo: N = raw.r.min(raw.g).min(raw.b), sat: N = hi.sub(lo).div(hi.add(.02)), copper: N = smoothstep(.1, .2, raw.r.sub(raw.b)).mul(smoothstep(.45, .3, raw.g)).mul(storm ? 0 : 1);
    plate = (storm ? smoothstep(.66, .52, sat) : smoothstep(.42, .24, sat)).max(copper).mul(float(1).sub(lit));
    const g: N = normalViewGeometry, sweep: N = g.y.mul(.8).add(g.x.mul(.45));   // broad shapes only: relief would turn it into camouflage
    sheen = plate.mul(smoothstep(.52, .6, sweep).mul(smoothstep(.8, .7, sweep)).mul(.16).add(smoothstep(-.3, -.5, sweep).mul(.1)));
    // data pulses run along the glow lines from the Core
    charge = smoothstep(.86, 1, sin(p.y.sub(1.6).abs().mul(9).sub(pw.time.mul(5.5)))).mul(1.1);
    if (pw.divine) {
      // Divine stage: ivory and gold take over the plate.
      const l: N = raw.dot(vec3(.3, .59, .11)), gold: N = mix(vec3(.42, .2, .03), vec3(1, .66, .17), storm ? smoothstep(0, .075, l) : smoothstep(0, .16, l)), ivory: N = mix(vec3(.5, .42, .5), vec3(1, .97, .9), smoothstep(.02, .4, l));
      paint = mix(paint, mix(gold, ivory, storm ? smoothstep(.3, .45, l) : float(0)), pw.divine.mul(plate).mul(.95));
      if (storm) paint = mix(paint, mix(vec3(.6, .55, .78), vec3(1, .97, 1), smoothstep(.08, .4, l)), pw.divine.mul(smoothstep(.03, .14, raw.b.sub(raw.r.max(raw.g)))).mul(smoothstep(.1, .22, l)));
      sheen = sheen.mul(pw.divine.mul(1.6).add(1));
    }
  }
  const beat: N = sin(pw.time.mul(3).sub(p.y.mul(4))).mul(.5).add(.5);
  (m as any).colorNode = paint;
  m.emissiveNode = paint.mul(vec3(.3, .26, .4)).add(shine).add(paint.add(.1).mul(edge).mul(top).mul(.5))
    .add(raw.mul(lit).mul(beat.mul(.3).add(.45).add(charge).add(pw.glow.mul(form ? 1.1 : 2.1)))).add(mix(vec3(.75, .9, 1), vec3(1, .85, .55), pw.divine ?? float(0)).mul(sheen))
    .add(pw.tint.mul(pw.glow).mul(smoothstep(.45, .75, rim)).mul(form ? .3 : .7)).add(vec3(1, .97, .9).mul(pw.flash).mul(rim.mul(.6).add(.3)));
  if (pw.veil) {
    // Evolution: hexagon-sized cells flip to light and back as the front climbs the body.
    const h: N = p.y.add(mx_worley_noise_float(p.mul(9)).mul(.5)), on: N = smoothstep(0, .02, h.sub(pw.veil.x)).mul(smoothstep(0, .02, pw.veil.y.sub(h))), seam: N = smoothstep(.16, 0, h.sub(pw.veil.x).abs()).mul(smoothstep(0, .05, pw.veil.x));
    const light: N = mix(pw.tint, vec3(1, 1, 1), rim.oneMinus().mul(.35).add(.35)).mul(1.25);
    (m as any).colorNode = paint.mul(on.oneMinus()); m.emissiveNode = mix(m.emissiveNode as N, light, on).add(pw.tint.mul(seam).mul(1.4));
  }
  return m;
}

/** Hand-painted look: clean colour, drawn markings, crisp highlights and a rim from the sky. */
export function surface(char: CharId, name: string, base: THREE.Color, pw: Power, box: THREE.Box3): THREE.Material {
  const m = new THREE.MeshToonNodeMaterial({ color: base, gradientMap: ramp }), p: N = positionGeometry, c = col(base), storm = char === 'zivra';
  const n: N = normalViewGeometry, rim: N = float(1).sub(n.z.abs()).clamp(0, 1);
  const shine = (tight: number, k: number): N => smoothstep(tight, tight + .025, dot(n, vec3(-.32, .62, .72).normalize())).mul(k);
  // Lit from above, richer towards the ground.
  let paint: N = c.mul(mix(.84, 1.1, smoothstep(.1, 2.3, p.y))), emit: N = vec3(0, 0, 0), spec: N = float(0);
  if (name === 'main' && storm) {
    // a lynx coat: dark rosettes on back and limbs, plain towards the belly
    const back: N = smoothstep(.05, -.03, p.x.sub(p.z.abs().mul(.75))), w: N = mx_worley_noise_float(p.mul(vec3(6.4, 5.2, 6.4)));
    const mark: N = smoothstep(.36, .31, w).mul(back);
    paint = mix(paint, col(new THREE.Color('#4a2bb0')), mark); emit = pw.tint.mul(mark).mul(pw.glow).mul(1.5); spec = shine(.965, .16);
  } else if (name === 'main') {
    const w: N = mx_worley_noise_float(p.mul(vec3(6.5, 8, 6.5))), back: N = smoothstep(.14, -.12, p.x.sub(p.z.abs().mul(.12)));
    const scale: N = smoothstep(.5, .57, w).mul(back), lightSpot: N = smoothstep(.2, .14, w).mul(back);
    paint = mix(mix(paint, col(new THREE.Color('#0b6f78')), scale.mul(.85)), col(new THREE.Color('#4fe0c2')), lightSpot.mul(.6));
    emit = vec3(1, .26, .02).mul(scale).mul(pw.glow).mul(.95); spec = shine(.955, .26);
  } else if (name === 'accent') {
    // tips burn brighter than roots
    const f: N = sin(p.y.mul(storm ? 17 : 12).sub(pw.time.mul(storm ? 6 : 4)).add(p.x.mul(6))).mul(.5).add(.5);
    paint = mix(c, storm ? vec3(.75, 1, .85) : vec3(1, .78, .16), smoothstep(-.2, -.75, p.x).mul(storm ? .55 : .75)); emit = paint.mul(f.mul(.22).add(.3)).mul(pw.glow.mul(1.4).add(1)); spec = shine(.94, .3);
  } else if (name === 'trim') {
    // horn plates: pale worn edge, growth rings
    paint = c.mul(mix(.72, 1.12, smoothstep(-.4, .5, n.y))).mul(sin(p.y.mul(95)).mul(.05).add(1)); spec = shine(.94, .3);
  } else if (name === 'claw' || name === 'teeth') { paint = c.mul(mix(.82, 1, smoothstep(-.6, .5, n.y))); spec = shine(.93, .3); }
  else if (name === 'cloth') paint = c.mul(sin(p.x.mul(34).add(p.y.mul(8))).mul(.06).add(.98));
  else if (name === 'iris') {
    const k: N = smoothstep(box.min.y, box.max.y, p.y); paint = c.mul(.25); emit = c.mul(mix(1.5, .22, k)).add(vec3(1, 1, .8).mul(smoothstep(.3, .05, k)).mul(.25)).mul(pw.glow.mul(.8).add(.85));
  } else if (name === 'white') { paint = vec3(.4, .4, .4); emit = vec3(.72, .74, .8); }
  else if (name === 'gem') {
    // Facets catch light in turn; the stone beats like a heart and burns when awake.
    const f: N = n.x.mul(3).add(n.y.mul(4)).add(p.y.mul(5)), beat: N = sin(pw.time.mul(3)).mul(.5).add(.5).pow(4);
    paint = c.mul(mix(.35, .8, smoothstep(-.5, .8, sin(f)))); emit = c.mul(smoothstep(.2, .95, sin(f.mul(1.3))).mul(.7).add(.3)).mul(beat.mul(.25).add(.6).add(pw.glow.mul(.5))); spec = shine(.9, .8);
  } else if (name === 'light' && !storm) emit = vec3(1, .32, .04).mul(smoothstep(-.15, -.6, n.y)).mul(pw.glow.mul(1.6).add(.25));
  else if (name === 'nose' || name === 'dark') spec = shine(.9, .5);
  else if (name === 'tongue' || name === 'mouth') spec = shine(.93, .2);
  (m as any).colorNode = paint;
  const edge: N = smoothstep(.58, .74, rim), top: N = smoothstep(-.1, .6, n.y);
  m.emissiveNode = emit.add(paint.mul(vec3(.27, .22, .4))).add(vec3(1, 1, 1).mul(spec)).add(paint.add(.12).mul(edge).mul(top).mul(.55))
    .add(pw.tint.mul(pw.glow).mul(smoothstep(.45, .7, rim)).mul(.8)).add(vec3(1, .97, .9).mul(pw.flash).mul(rim.mul(.6).add(.3)));
  return m;
}

/** Coloured contour: a darker version of the part it surrounds. */
export function contour(base: THREE.Color, pw: Power): THREE.Material {
  const m = new THREE.MeshBasicNodeMaterial({ color: base.clone().multiplyScalar(.1).lerp(new THREE.Color('#0e0620'), .5), side: THREE.BackSide });
  m.positionNode = positionLocal.add((normalLocal as N).mul(pw.line)); return m;
}

/** Weathered stone shared by the arena. */
export function stone(tint: string, scale = 1, extra?: (p: N, m: THREE.MeshStandardNodeMaterial) => void): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial(), p: N = positionGeometry.mul(scale), c = col(new THREE.Color(tint));
  const n: N = mx_noise_float(p.mul(2.2)).mul(.55).add(mx_noise_float(p.mul(7)).mul(.3)).add(mx_noise_float(p.mul(21)).mul(.2)).mul(.5).add(.5);
  m.normalNode = bump(n, .05); m.colorNode = c.mul(mix(.35, 1.3, n)); m.roughnessNode = mix(.95, .62, n); m.envMapIntensity = .5;
  extra?.(p, m);
  return m;
}
