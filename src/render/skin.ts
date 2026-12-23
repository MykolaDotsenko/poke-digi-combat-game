import * as THREE from 'three/webgpu';
import {
  attribute, cross, dFdx, dFdy, dot, float, mix, hue, mx_noise_float, mx_worley_noise_float, normalLocal, normalMap, normalViewGeometry, texture,
  positionGeometry, positionLocal, step, positionView, sin, smoothstep, uniform, uv, vec3,
} from 'three/tsl';
import type { CharId } from '../sim/types';
import { lookOf, type Look, type RGB } from './look';

/* TSL node types are loose, so the shader code below works on `any`. */
type N = any;
const TWO = Math.PI * 2;

export interface Power { flash: N; tint: N; glow: N; time: N; line: N; veil?: N; divine?: N; /** 1 = an echo from the Rift */ ghost?: N; /** everything below this height has turned to sparks */ gone?: N }
/** Echoes fall apart cell by cell from the ground up. */
function scatter(m: THREE.MeshStandardNodeMaterial, p: N, pw: Power) { if (!pw.gone) return; const h: N = p.y.add(mx_worley_noise_float(p.mul(8)).mul(.55)); m.maskNode = h.greaterThan(pw.gone); m.emissiveNode = (m.emissiveNode as N).add(pw.tint.mul(smoothstep(.2, 0, h.sub(pw.gone)).mul(smoothstep(0, .05, pw.gone))).mul(2.2)); }

/** Bends the surface normal by the slope of a height function, no textures needed. */
export function bump(h: N, strength: number | N): N {
  const px: N = dFdx(positionView), py: N = dFdy(positionView), n: N = normalViewGeometry;
  const r1: N = cross(py, n), r2: N = cross(n, px), det: N = dot(px, r1);
  const g: N = r1.mul(dFdx(h)).add(r2.mul(dFdy(h))).mul(det.sign()).mul(strength);
  return n.mul(det.abs()).sub(g).normalize();
}
/** Colours of a beast are numbers handed to the shader, not part of it: beasts of one make share one program. */
const rgb = (c: RGB): N => uniform(new THREE.Vector3(...c));

/** Living hide with physical light: fur, scale or nanotech plate. Mint (storm) or orange (ember) paint is what glows.
 *  `map` holds R = shadow in the folds, G = roughness. */
export function hide(char: CharId, src: THREE.MeshStandardMaterial, map: THREE.Texture, pw: Power, alt: boolean, form = 0): THREE.Material {
  const m = new THREE.MeshStandardNodeMaterial(), { coat, echo } = lookOf(char), storm = coat === 'fur', p: N = positionGeometry;
  for (const t of [src.map, src.normalMap, map]) if (t) t.anisotropy = 8;
  const raw: N = texture(src.map!).rgb, surf: N = texture(map), fold: N = surf.r, shade: N = smoothstep(.12, .95, fold).mul(.82).add(.18);
  const lit: N = storm
    ? smoothstep(.1, .3, raw.g.sub(raw.r.max(raw.b.mul(.82))))
    : smoothstep(.16, .42, raw.r.sub(raw.b.mul(1.3))).mul(smoothstep(.1, .3, raw.r.sub(raw.g.mul(1.45)))).mul(smoothstep(.02, .1, raw.g.sub(raw.b.mul(1.1))));
  const g: N = normalViewGeometry; let relief: N = normalMap(texture(src.normalMap!), uniform(new THREE.Vector2(1, 1).multiplyScalar(form ? .7 : storm ? 1 : 1.15)));
  let paint: N = alt ? mix(hue(raw, float(storm ? 2.35 : 2.8)), raw, lit) : raw, rough: N, metal: N = float(0), charge: N = float(0), plate: N = float(0);
  // strands lie along the body; scales carry a fine grain
  const strand: N = mx_noise_float(p.mul(storm ? vec3(150, 34, 150) : vec3(64, 64, 64))), clump: N = mx_noise_float(p.mul(storm ? vec3(34, 11, 34) : vec3(17, 17, 17)));
  if (storm) { rough = clump.mul(.08).add(.70); relief = relief.add(vec3(strand.mul(.20).add(clump.mul(.12)), strand.mul(.07), 0)).normalize(); paint = paint.mul(strand.mul(.22).add(clump.mul(.13)).add(1.02)); }
  else { rough = surf.g.mul(.42).add(.14).add(strand.mul(.07)); relief = relief.add(vec3(strand, clump, 0).mul(.045)).normalize(); paint = paint.mul(clump.mul(.12).add(1)); }
  if (form) {
    // Nanotech plate: whatever is neither hide nor glow is metal.
    const hi: N = raw.r.max(raw.g).max(raw.b), lo: N = raw.r.min(raw.g).min(raw.b), sat: N = hi.sub(lo).div(hi.add(.02)), copper: N = smoothstep(.1, .2, raw.r.sub(raw.b)).mul(smoothstep(.45, .3, raw.g)).mul(storm ? 0 : 1);
    plate = (storm ? smoothstep(.66, .52, sat) : smoothstep(.42, .24, sat)).max(copper).mul(float(1).sub(lit));
    // data pulses run along the glow lines from the Core
    charge = smoothstep(.86, 1, sin(p.y.sub(1.6).abs().mul(9).sub(pw.time.mul(5.5)))).mul(1.1);
    let steel: N = raw.mul(1.5).add(mix(vec3(.05, .055, .10), vec3(.24, .10, .05), copper));
    metal = plate.mul(.92);
    paint = mix(paint, steel, plate); rough = mix(rough, surf.g.mul(.2).add(.30), plate); relief = mix(relief, normalMap(texture(src.normalMap!), uniform(new THREE.Vector2(.55, .55))), plate).normalize();
  }
  if (!form && pw.divine) {
    // Divine stage: the living beast again, washed white or lined with gold.
    const l: N = raw.dot(vec3(.3, .59, .11)), D: N = pw.divine;
    if (storm) {
      const violet: N = smoothstep(.02, .1, raw.b.sub(raw.g.max(raw.r.mul(.72)))).mul(lit.oneMinus()), mark: N = smoothstep(.115, .06, l.div(shade.mul(.6).add(.4))).mul(violet), paw: N = smoothstep(.2, .7, attribute('paw', 'float')).max(smoothstep(2.42, 2.5, p.y));
      const snow: N = mix(vec3(.44, .44, .78), vec3(.84, .92, 1.08), smoothstep(.03, .2, l)).mul(strand.mul(.12).add(1)), sun: N = vec3(1, .68, .24);
      paint = mix(paint, mix(mix(snow, sun, mark), raw.mul(1.15), paw), D.mul(violet)); metal = mark.mul(D).mul(paw.oneMinus()).mul(.85); rough = mix(rough, float(.34), metal);
    } else {
      const seam: N = smoothstep(.62, .3, fold), horn: N = smoothstep(2.56, 2.62, p.y).mul(smoothstep(.1, .0, raw.b.sub(raw.r))).mul(smoothstep(.35, .1, l)), teal: N = smoothstep(.02, .1, raw.b.sub(raw.r));
      const g2: N = seam.mul(teal).max(horn).mul(D); paint = mix(mix(paint, paint.mul(vec3(.75, .95, 1.1)), D.mul(teal)), vec3(1, .62, .18), g2); metal = g2.mul(.95); rough = mix(rough, float(.3), g2); charge = g2.mul(.0);
    }
  }
  const lustre: N = metal; m.normalNode = relief; m.roughnessNode = rough.mul(lit.mul(-.6).add(1)).clamp(.12, 1); m.metalnessNode = metal; m.envMapIntensity = 1.3;
  paint = paint.mul(mix(shade, float(1), form ? float(0) : lustre.mul(.8)));
  const facing: N = relief.z.abs().clamp(0, 1), rim: N = float(1).sub(g.z.abs()).clamp(0, 1), top: N = smoothstep(-.35, .65, g.y);
  const beat: N = sin(pw.time.mul(3).sub(p.y.mul(4))).mul(.5).add(.5);
  // Light caught in the outer hairs, or passing along the edge of wet scale.
  const halo: N = (storm ? facing.oneMinus().pow(2.2).mul(plate.oneMinus()) : facing.oneMinus().pow(4).mul(.55)).mul(top).mul(shade);
  (m as any).colorNode = paint;
  m.emissiveNode = paint.mul(vec3(.055, .05, .085)).add(paint.mul(.9).add(vec3(.10, .07, .09)).mul(halo).mul(storm ? .85 : .7))
    .add(raw.mul(lit).mul(beat.mul(.35).add(.75).add(charge).add(pw.glow.mul(form ? 1.5 : 2.4))))
    .add(pw.tint.mul(pw.glow).mul(smoothstep(.45, .85, rim)).mul(form ? .3 : .6)).add(vec3(1, .97, .9).mul(pw.flash).mul(rim.mul(.6).add(.25)));
  if (pw.ghost) {
    // An echo is a memory of a body: drained of colour, lit from inside, with scan lines running over it.
    const l: N = paint.dot(vec3(.3, .55, .15)), cold: N = mix(rgb(echo.dark), rgb(echo.pale), smoothstep(.02, .6, l)), glowing: N = rgb(echo.glow);
    const scan: N = smoothstep(.82, 1, sin(p.y.mul(70).add(pw.time.mul(9)))).mul(.10).add(smoothstep(.985, 1, sin(p.y.mul(2.2).sub(pw.time.mul(1.7)))).mul(.55));
    paint = mix(paint, cold.mul(shade), pw.ghost.mul(.86)); m.emissiveNode = mix(m.emissiveNode as N, paint.mul(.10).add(raw.mul(lit).mul(.5)), pw.ghost.mul(.6)).add(glowing.mul(rim.pow(1.8).mul(uniform(echo.rim)).add(scan)).mul(pw.ghost)); (m as any).colorNode = paint;
  }
  if (pw.veil) {
    // Evolution: hexagon-sized cells flip to light and back as the front climbs the body.
    const h: N = p.y.add(mx_worley_noise_float(p.mul(9)).mul(.5)), on: N = smoothstep(0, .02, h.sub(pw.veil.x)).mul(smoothstep(0, .02, pw.veil.y.sub(h))), seam: N = smoothstep(.16, 0, h.sub(pw.veil.x).abs()).mul(smoothstep(0, .05, pw.veil.x));
    const light: N = mix(pw.tint, vec3(1, 1, 1), rim.oneMinus().mul(.35).add(.35)).mul(1.25);
    (m as any).colorNode = paint.mul(on.oneMinus()); m.emissiveNode = mix(m.emissiveNode as N, light, on).add(pw.tint.mul(seam).mul(1.4));
  }
  scatter(m, p, pw);
  return m;
}

/**
 * Plumage: every feather is a real blade of the model, so nothing is painted on. The colour comes with each point; `uv` runs across and along a feather.
 * Bare parts carry x = 2 and their kind in y: 0 down, 1 horn, 2 nanotech plate, 3 crystal.
 */
export function plume(pw: Power, alt: boolean, form = 0): THREE.Material {
  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide }), p: N = positionGeometry, U: N = uv(), raw: N = attribute('color', 'vec3');
  const bare: N = step(1.5, U.x), is = (k: number): N => bare.mul(step(k - .5, U.y)).mul(step(U.y, k + .5)), horn: N = is(1), metal: N = is(2), ice: N = is(3), vane: N = bare.oneMinus();
  const across: N = U.x.sub(.5).abs().mul(2), along: N = U.y, cold: N = smoothstep(.10, .34, raw.b.sub(raw.r)), pale: N = smoothstep(.25, .6, raw.dot(vec3(.3, .55, .15)));
  // Barbs leave the shaft at an angle; the shaft itself is a fine bright line.
  const barb: N = sin(along.mul(95).sub(across.mul(26))).mul(.5).add(.5), shaft: N = smoothstep(.13, .03, across).mul(vane), root: N = mix(float(1), smoothstep(-.12, .42, along).mul(.52).add(.48), vane);
  const n: N = normalViewGeometry, rim: N = n.z.abs().oneMinus().clamp(0, 1), top: N = smoothstep(-.4, .7, n.y), grain: N = mx_noise_float(p.mul(70));
  let paint: N = raw; if (alt) paint = mix(raw.mul(vec3(.20, .21, .36)).add(vec3(.012, .008, .03)), vec3(1, .46, .34).mul(raw.b.add(.1)), cold);
  paint = paint.mul(mix(float(1), barb.mul(.20).add(.86), vane)).mul(root).mul(grain.mul(.07).add(1)).add(paint.mul(shaft).mul(.25));
  let rough: N = mix(float(.60), float(.36), horn), shine: N = float(0), emit: N = vec3(0, 0, 0);
  // Mother-of-pearl: the pale feathers turn from rose to ice with the angle.
  const sheen: N = mix(vec3(1, .62, .60), vec3(.50, .82, 1), smoothstep(.15, .75, rim.add(n.y.mul(.25)))), lamp: N = alt ? vec3(1, .42, .30) : vec3(.32, .80, 1);
  emit = paint.mul(vec3(.06, .065, .09)).add(sheen.mul(paint).mul(rim.pow(1.8)).mul(top.mul(.8).add(.2)).mul(pale.mul(.55).add(.12)));
  const beat: N = sin(pw.time.mul(2.2).sub(p.y.mul(3))).mul(.5).add(.5), core: N = ice.max(cold.mul(vane).mul(.55));
  if (form === 1) {
    // Nanotech: dark steel vanes with an edge of living ice; a pulse runs from root to tip.
    const edge: N = smoothstep(.62, .95, across).mul(vane).max(smoothstep(.82, .98, along).mul(vane)), run: N = smoothstep(.88, 1, sin(along.mul(4).add(p.y.mul(5)).sub(pw.time.mul(5)))).mul(vane);
    const plate: N = metal.max(vane.mul(cold.oneMinus())); shine = plate.mul(.9); rough = mix(rough, float(.30), plate); paint = mix(paint, paint.mul(1.3).add(vec3(.02, .028, .05)), plate);
    emit = emit.add(lamp.mul(edge.mul(cold.mul(.6).add(.25)).mul(beat.mul(.3).add(.7)).add(run.mul(cold.mul(.5).add(.12)))).mul(.85)).add(pw.tint.mul(edge).mul(pw.glow).mul(.35));
  } else if (pw.divine) {
    // Divine: the dawn over the lake has soaked into every feather; what was graphite is rose gold.
    const D: N = pw.divine, dark: N = smoothstep(.32, .10, raw.dot(vec3(.3, .55, .15))), h: N = smoothstep(.2, 2.6, p.y), dawn: N = mix(mix(vec3(1, .60, .50), vec3(1, .86, .74), smoothstep(0, .55, h)), vec3(.94, .97, 1.06), smoothstep(.45, .9, h));
    paint = mix(paint, mix(dawn.mul(barb.mul(.16).add(.88)).mul(root), vec3(1, .60, .40), dark), D.mul(mix(vane, float(1), dark).max(horn)).mul(ice.oneMinus()));
    shine = dark.max(horn).mul(D).mul(.92); rough = mix(rough, float(.30), shine); emit = emit.add(mix(vec3(1, .55, .40), vec3(.55, .85, 1), h).mul(smoothstep(.55, 1, along)).mul(vane).mul(D).mul(beat.mul(.12).add(.16)));
  }
  emit = emit.add(paint.mul(core).mul(beat.mul(.22).add(ice.mul(.5)).add(.16).add(pw.glow.mul(.9)))).add(pw.tint.mul(pw.glow).mul(smoothstep(.45, .85, rim)).mul(.42)).add(vec3(1, .97, .9).mul(pw.flash).mul(rim.mul(.6).add(.25)));
  (m as any).colorNode = paint; m.roughnessNode = mix(rough, float(.14), ice); m.metalnessNode = shine; m.envMapIntensity = 1.15;
  if (pw.ghost) {
    const l: N = paint.dot(vec3(.3, .55, .15)), scan: N = smoothstep(.82, 1, sin(p.y.mul(70).add(pw.time.mul(9)))).mul(.10).add(smoothstep(.985, 1, sin(p.y.mul(2.2).sub(pw.time.mul(1.7)))).mul(.55));
    paint = mix(paint, mix(vec3(.02, .03, .07), vec3(.34, .46, .70), smoothstep(.02, .7, l)), pw.ghost.mul(.86)); (m as any).colorNode = paint; m.emissiveNode = mix(emit, paint.mul(.12), pw.ghost.mul(.7)).add(vec3(.30, .62, 1).mul(rim.pow(1.8).mul(.8).add(scan)).mul(pw.ghost));
  } else m.emissiveNode = emit;
  if (pw.veil) {
    const h: N = p.y.add(mx_worley_noise_float(p.mul(9)).mul(.5)), on: N = smoothstep(0, .02, h.sub(pw.veil.x)).mul(smoothstep(0, .02, pw.veil.y.sub(h))), seam: N = smoothstep(.16, 0, h.sub(pw.veil.x).abs()).mul(smoothstep(0, .05, pw.veil.x));
    (m as any).colorNode = paint.mul(on.oneMinus()); m.emissiveNode = mix(m.emissiveNode as N, mix(pw.tint, vec3(1, 1, 1), rim.oneMinus().mul(.35).add(.35)).mul(1.25), on).add(pw.tint.mul(seam).mul(1.4));
  }
  scatter(m, p, pw); return m;
}

/** The same change of body and the same echo as the hide, for whatever is worn on it. */
function worn(m: THREE.MeshStandardNodeMaterial, paint: N, emit: N, pw: Power, echo: Look['echo']) {
  const p: N = positionGeometry, rim: N = float(1).sub(normalViewGeometry.z.abs()).clamp(0, 1);
  if (pw.ghost) { const l: N = paint.dot(vec3(.3, .55, .15)); paint = mix(paint, mix(rgb(echo.dark), rgb(echo.pale), smoothstep(.02, .7, l)), pw.ghost.mul(.86)); emit = mix(emit, rgb(echo.glow).mul(rim.pow(1.8)), pw.ghost.mul(.7)); }
  if (pw.veil) {
    const h: N = p.y.add(mx_worley_noise_float(p.mul(9)).mul(.5)), on: N = smoothstep(0, .02, h.sub(pw.veil.x)).mul(smoothstep(0, .02, pw.veil.y.sub(h)));
    emit = mix(emit, mix(pw.tint, vec3(1, 1, 1), .6).mul(1.25), on); paint = paint.mul(on.oneMinus());
  }
  (m as any).colorNode = paint; m.emissiveNode = emit.add(vec3(1, .97, .9).mul(pw.flash).mul(rim.mul(.6).add(.25))); scatter(m, p, pw);
}
/** Hammered gold with an engraved border; `uv` runs around and along each plate. */
export function gilded(char: CharId, pw: Power): THREE.Material {
  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide }), { gold: look, echo } = lookOf(char), storm = look.engraving === 'wave', p: N = positionGeometry, u: N = uv(), n: N = normalViewGeometry;
  const dent: N = mx_noise_float(p.mul(26)), grain: N = mx_noise_float(p.mul(vec3(90, 160, 90)));
  const wave: N = storm ? sin(u.x.mul(TWO * 9).add(sin(u.y.mul(TWO * 1.5)).mul(2.2))) : sin(u.x.mul(TWO * 8)).mul(.55).add(sin(u.y.mul(TWO * 5)).mul(.55)), cut: N = smoothstep(storm ? .7 : .8, storm ? .95 : 1, wave.abs()).mul(smoothstep(.16, .26, u.y)).mul(smoothstep(.84, .74, u.y));
  const gold: N = mix(rgb(look.deep), rgb(look.bright), smoothstep(-.7, .5, dent).mul(.35).add(.65).mul(cut.mul(storm ? -.4 : -.34).add(1)));
  m.metalnessNode = float(1); m.roughnessNode = dent.mul(.07).add(grain.mul(.05)).add(cut.mul(.2)).add(.34).clamp(.24, 1); m.envMapIntensity = 1.75;
  m.normalNode = n.add(vec3(dent.mul(.09).add(grain.mul(.04)), dent.mul(.07), 0)).normalize();
  const rim: N = float(1).sub(n.z.abs()).clamp(0, 1), sky: N = smoothstep(-.2, .8, n.y);
  worn(m, gold, gold.mul(sky.mul(.10).add(.05)).add(gold.mul(rim.pow(3)).mul(sky).mul(.45)).add(pw.tint.mul(cut).mul(pw.glow).mul(.35)), pw, echo); return m;
}
/** Stones hold a light of their own that beats with the Core. */
export function jewel(char: CharId, pw: Power): THREE.Material {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: .1, metalness: .1 }), { jewel: look, echo } = lookOf(char), p: N = positionGeometry, n: N = normalViewGeometry, rim: N = float(1).sub(n.z.abs()).clamp(0, 1), v: N = uv().y;
  const beat: N = sin(pw.time.mul(3).sub(p.y.mul(3))).mul(.5).add(.5), facet: N = sin(n.x.mul(5).add(n.y.mul(7)).add(p.y.mul(6))).mul(.5).add(.5);
  const low = rgb(look.low), high = rgb(look.high), c: N = mix(low, high, facet.mul(.55).add(v.mul(.45)));
  m.envMapIntensity = 1.6; worn(m, c.mul(.55), c.mul(beat.mul(.3).add(.55)).add(high.mul(rim.pow(2.5)).mul(.7)).add(c.mul(pw.glow).mul(.5)), pw, echo); return m;
}

/** What the small parts of a body are made of. */
const FEATURES = ['line', 'dark', 'nose', 'mouth', 'tongue', 'teeth', 'cloth', 'iris', 'white', 'gem'];
export const isFeature = (name: string) => FEATURES.includes(name);
/** The numbers that tell one small part from another; `fuse` writes them into its points. */
export function featured(name: string, box: THREE.Box3) {
  const wet = /^(iris|gem|nose|teeth|tongue|mouth)$/.test(name), [tight, k] = name === 'nose' || name === 'dark' ? [.9, .5] : name === 'tongue' || name === 'mouth' ? [.93, .2] : name === 'teeth' ? [.93, .3] : name === 'gem' ? [.9, .8] : [.9, 0];
  return { kind: [Math.max(0, FEATURES.indexOf(name) - 4), wet ? .22 : .78, tight, k], span: [box.min.y, box.max.y] };
}
/** Eyes, mouth, claws of cloth and stones of every beast: one mesh and one program, whatever they are. */
export function features(pw: Power): THREE.Material {
  const m = new THREE.MeshStandardNodeMaterial(), p: N = positionGeometry, c: N = attribute('dye', 'vec3'), kind: N = attribute('kind', 'vec4'), span: N = attribute('span', 'vec2'), n: N = normalViewGeometry, rim: N = float(1).sub(n.z.abs()).clamp(0, 1);
  const is = (name: string): N => step(.5, kind.x.sub(FEATURES.indexOf(name) - 4).abs()).oneMinus(), teeth = is('teeth'), cloth = is('cloth'), iris = is('iris'), white = is('white'), gem = is('gem');
  // Lit from above, richer towards the ground.
  const body: N = c.mul(mix(.84, 1.1, smoothstep(.1, 2.3, p.y))), k: N = smoothstep(span.x, span.y, p.y);
  // Facets catch light in turn; the stone beats like a heart and burns when awake.
  const f: N = n.x.mul(3).add(n.y.mul(4)).add(p.y.mul(5)), beat: N = sin(pw.time.mul(3)).mul(.5).add(.5).pow(4);
  let paint: N = mix(body, c.mul(mix(.82, 1, smoothstep(-.6, .5, n.y))), teeth); paint = mix(paint, c.mul(sin(p.x.mul(34).add(p.y.mul(8))).mul(.06).add(.98)), cloth);
  paint = mix(paint, c.mul(.25), iris); paint = mix(paint, vec3(.4, .4, .4), white); paint = mix(paint, c.mul(mix(.35, .8, smoothstep(-.5, .8, sin(f)))), gem);
  const emit: N = c.mul(mix(1.5, .22, k)).add(vec3(1, 1, .8).mul(smoothstep(.3, .05, k)).mul(.25)).mul(pw.glow.mul(.8).add(.85)).mul(iris).add(vec3(.432, .444, .48).mul(white))
    .add(c.mul(smoothstep(.2, .95, sin(f.mul(1.3))).mul(.7).add(.3)).mul(beat.mul(.25).add(.6).add(pw.glow.mul(.5))).mul(gem));
  const spec: N = smoothstep(kind.z, kind.z.add(.025), dot(n, vec3(-.32, .62, .72).normalize())).mul(kind.w);
  m.colorNode = paint.mul(.82); m.roughnessNode = kind.y; m.emissiveNode = emit.add(painted(paint, spec, n, rim, pw)); scatter(m, p, pw); return m;
}
/** What every hand-painted part shares: a crisp highlight, a rim from the sky, the glow of power and the flash of a blow. */
const painted = (paint: N, spec: N, n: N, rim: N, pw: Power): N => paint.mul(vec3(.05, .045, .08)).add(vec3(1, 1, 1).mul(spec).mul(.4)).add(paint.add(.06).mul(smoothstep(.58, .74, rim)).mul(smoothstep(-.1, .6, n.y)).mul(.4))
  .add(pw.tint.mul(pw.glow).mul(smoothstep(.45, .7, rim)).mul(.8)).add(vec3(1, .97, .9).mul(pw.flash).mul(rim.mul(.6).add(.3)));

/** Coloured contour: a darker version of the part it surrounds. */
export function contour(pw: Power): THREE.Material {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide }); m.colorNode = mix((attribute('dye', 'vec3') as N).mul(.1), uniform(new THREE.Color('#0e0620')) as N, .5);
  m.positionNode = positionLocal.add((normalLocal as N).mul(pw.line)); return m;
}

/** Fur of the young. `layer` (0..1) is the height of a layer of hair, 0 being the skin; `dye` = colour, `kind` = length of the hair, spots, inner light. */
export function furry(face: THREE.Box3): THREE.Material {
  const m = new THREE.MeshStandardNodeMaterial(), p: N = positionGeometry, n: N = normalViewGeometry, rim: N = float(1).sub(n.z.abs()).clamp(0, 1), top: N = smoothstep(-.5, .7, n.y);
  const c: N = attribute('dye', 'vec3'), kind: N = attribute('kind', 'vec3'), K: N = attribute('layer', 'float'), len: N = kind.x, spots: N = kind.y, lamp: N = kind.z, cut: N = mix(float(-1), K.mul(.32).add(.30), step(.01, K));
  // short velvet around the eyes and muzzle, so the face stays readable
  const mid = face.getCenter(new THREE.Vector3()), size = face.getSize(new THREE.Vector3());
  const open: N = smoothstep(.55, 1.15, p.sub(vec3(mid.x, mid.y - size.y * .35, mid.z)).div(vec3(size.x + .14, size.y * 1.1, size.z * .62)).length());
  const tuft: N = mx_noise_float(p.mul(13)).mul(.35).add(.85).mul(open.mul(.88).add(.12));
  m.positionNode = positionLocal.add((normalLocal as N).mul(tuft.mul(len).mul(K))).add(vec3(0, -.45, 0).mul(len).mul(K).mul(K));
  const strand: N = mx_noise_float(p.mul(vec3(150, 95, 150))).mul(.5).add(.5);
  m.maskNode = strand.greaterThan(cut);
  const spot: N = smoothstep(.34, .27, mx_worley_noise_float(p.mul(vec3(7.2, 6.2, 7.2)))).mul(smoothstep(-.35, .2, n.y.add(p.y.mul(.6))));
  const paint: N = mix(mix(c, vec3(.36, .20, .78), smoothstep(.62, .15, p.y).mul(.35).mul(spots)), vec3(.075, .03, .22), spot.mul(.85).mul(spots));
  m.colorNode = paint.mul(K.mul(.55).add(.5)).mul(strand.mul(.35).add(.82)); m.roughness = .82;
  m.emissiveNode = paint.mul(rim.pow(2.2).mul(top).mul(K.mul(.55).add(.05))).add(mix(paint.mul(.05), c.mul(K.mul(.5).add(.3)), lamp));
  m.envMapIntensity = .9; return m;
}
/** The hatchling wears wet little scales. `kind` = back, glowing crest, claw. */
export function scaly(): THREE.Material {
  const m = new THREE.MeshStandardNodeMaterial(), p: N = positionGeometry, c: N = attribute('dye', 'vec3'), kind: N = attribute('kind', 'vec3'), main: N = kind.x, crest: N = kind.y, claw: N = kind.z, n: N = normalViewGeometry, rim: N = float(1).sub(n.z.abs()).clamp(0, 1), top: N = smoothstep(-.5, .7, n.y);
  const w: N = mx_worley_noise_float(p.mul(mix(11, 15, main))), broad: N = mx_noise_float(p.mul(4.5)).mul(.5).add(.5); m.normalNode = bump(w.mul(-1), mix(mix(float(.0096), float(.016), main), float(.004), claw));
  const paint: N = mix(c, mix(mix(c, vec3(.02, .16, .17), smoothstep(.45, .7, broad).mul(.75)), c.mul(1.5), smoothstep(.28, .05, w).mul(.5)), main), crack: N = smoothstep(.5, .66, w).mul(smoothstep(.58, .74, broad)).mul(smoothstep(-.5, .35, n.y));
  m.emissiveNode = mix(mix(paint.mul(rim.pow(3).mul(.4).add(.05)), vec3(1, .25, .02).mul(crack).mul(1.1).add(paint.mul(rim.pow(3).mul(top).mul(.5).add(.05))), main), c.mul(.55), crest);
  m.colorNode = paint.mul(smoothstep(.75, .3, w).mul(.35).add(.72)); m.roughnessNode = mix(float(.38), float(.4), claw); m.envMapIntensity = .9; return m;
}
