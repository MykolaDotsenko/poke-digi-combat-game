import { gleams, hidden, onGround } from '../gleam';
import * as THREE from 'three/webgpu';
import { fxaa } from 'three/examples/jsm/tsl/display/FXAANode.js';
import {
  Break,
  Fn,
  If,
  Loop,
  cross,
  dFdx,
  dFdy,
  exp,
  float,
  fract,
  getScreenPosition,
  getViewPosition,
  int,
  length,
  luminance,
  mix,
  mx_noise_float,
  perspectiveDepthToViewZ,
  screenCoordinate,
  screenSize,
  sin,
  smoothstep,
  uniform,
  uv,
  vec2,
  vec3,
  vec4,
  renderOutput,
  rtt,
} from 'three/tsl';
import { fsr1 } from 'three/addons/tsl/display/FSR1Node.js';
import { sharpen } from 'three/addons/tsl/display/SharpenNode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import type { N } from '../skin/parts';
import type { Air } from '../lands/kit';
import { Patterns, through } from './cast';
import { hollow, pool } from '../growth';

/** The way of one striking limb across the picture during the latest tick. */
export interface Smear {
  /** where its tip is, in shares of the picture */ tip: THREE.Vector2;
  /** how far it has moved */ way: THREE.Vector2;
  /** thickness of the limb, in shares of the height */ wide: number;
}

/** How much is done to a picture: everything and larger than the screen, everything at full size, everything on a smaller one, no shadows of contact, beams and mist, only air and beams, or colour alone. */
export type Finish = 'peak' | 'whole' | 'rich' | 'plain' | 'fair' | 'bare';

/**
 * What a camera adds to a drawn picture: darkness where things touch, softness far behind the fighters, limbs smeared
 * along a fast blow, glow, colour. The rich lens is for devices with power to spare, the plain one leaves out the first three.
 */
export class Lens {
  /** Colour fringes of a heavy hit. */
  readonly split = uniform(0);
  /** Distance from the camera to the fighters, and how strongly everything behind them melts away. */
  readonly focus = uniform(10.4);
  readonly soft = uniform(1);
  /** How much of a mirror the floor is: wet stone a little, ice a lot. */
  readonly wet = uniform(0);
  /** How much of the floor lies under puddles. */
  private pools = uniform(0);
  /** Thickness of the drawn line, in points of the picture. */
  readonly ink = uniform(1.6);
  private shape = uniform(16 / 9);
  /** The far light: its place in the picture, its colour with the strength in it. */
  private lamp = uniform(new THREE.Vector2(0.5, 0.6));
  private beam = uniform(new THREE.Color(0, 0, 0));
  private mist = uniform(new THREE.Color(0, 0, 0));
  private fog = uniform(0);
  private dark = uniform(new THREE.Color(1, 1, 1));
  private light = uniform(new THREE.Color(1, 1, 1));
  private punch = uniform(1);
  private depthOfColour = uniform(1);
  readonly patterns = new Patterns();
  private glare = new THREE.Vector3();
  private smears = [0, 1].map(() => ({ tip: uniform(new THREE.Vector2()), way: uniform(new THREE.Vector2()), wide: uniform(0.05) }));
  private outputs: Record<Finish, N>;
  /** What is drawn smaller than the screen and enlarged at the very end. */
  private sized: { node: { setResolutionScale(k: number): unknown }; share: number }[] = [];
  private shadows: ReturnType<typeof ao>;
  constructor(
    private post: THREE.RenderPipeline,
    scene: N,
    cam: THREE.PerspectiveCamera,
    private time: N,
  ) {
    const color: N = scene.getTextureNode(),
      depth: N = scene.getTextureNode('depth'),
      halo: N = bloom(color, 0.3, 0.42, 1),
      glow: N = halo.rgb,
      near: N = uniform(cam.near),
      far: N = uniform(cam.far),
      away = (at: N): N => perspectiveDepthToViewZ(depth.sample(at).r, near, far).negate();
    this.shadows = ao(depth, null as N, cam);
    this.sized.push(
      { node: scene, share: 1 },
      { node: halo, share: 0.5 },
      { node: { setResolutionScale: (k) => (this.shadows.resolutionScale = k) }, share: 0.5 },
    );
    this.shadows.radius.value = 0.42;
    this.shadows.samples.value = 8;
    const touch: N = (this.shadows as N).getTextureNode();

    /** The half-size shadow, smoothed over its own grain but never across an edge. */
    const contact: N = Fn(([at, here]: [N, N]) => {
      const sum: N = float(0).toVar(),
        all: N = float(0.0001).toVar(),
        px: N = vec2(1, 1).div(vec2(touch.size(0))) as N;
      Loop({ start: int(-2), end: int(2), type: 'int', condition: '<=' }, ({ i }: N) => {
        Loop({ start: int(-2), end: int(2), type: 'int', condition: '<=', name: 'j' } as N, ({ j }: N) => {
          const q: N = at.add(vec2(float(i), float(j)).mul(px)),
            w: N = float(1).div(away(q).sub(here).abs().mul(9).add(0.05));
          sum.addAssign(touch.sample(q).r.mul(w));
          all.addAssign(w);
        });
      });
      return sum.div(all);
    });
    const lensOf: N = uniform(cam.projectionMatrix),
      back: N = uniform(cam.projectionMatrixInverse),
      world: N = uniform(cam.matrixWorld),
      view: N = uniform(cam.matrixWorldInverse);
    /** What the floor shows of the things standing on it: a ray goes from the floor up and away until it meets something. */
    const mirror: N = Fn(([at, seed]: [N, N]) => {
      const seen: N = vec4(0, 0, 0, 0).toVar(),
        eye: N = getViewPosition(at, depth.sample(at).r, back).toVar(),
        spot: N = world.mul(vec4(eye, 1)).toVar(),
        low: N = smoothstep(0.05, 0.015, spot.y.abs()).toVar(),
        floor: N = low.mul(this.wet).toVar();
      If(this.pools.greaterThan(0).and(low.greaterThan(0.01)), () => {
        floor.assign(low.mul(mix(this.wet, float(0.92), pool(hollow(spot), this.pools))));
      });
      If(floor.greaterThan(0.01), () => {
        const up: N = view.mul(vec4(0, 1, 0, 0)).xyz,
          dir: N = eye.normalize().toVar(),
          ray: N = dir.reflect(up).toVar(),
          grazing: N = dir.dot(up).abs().oneMinus().pow(2);
        Loop({ start: int(0), end: int(12), type: 'int', condition: '<' }, ({ i }: N) => {
          const far: N = float(i).add(seed.mul(0.9).add(0.35)).div(12).pow(1.5).mul(4.6),
            here: N = eye.add(ray.mul(far)).toVar(),
            q: N = getScreenPosition(here, lensOf).toVar(),
            deep: N = here.z.negate().sub(away(q)).toVar();
          If(deep.greaterThan(0.02).and(deep.lessThan(far.mul(0.3).add(0.32))), () => {
            // the step was a long one: halve the way back to where the ray really met it, or the picture falls into grains
            const lo: N = float(i).add(seed.mul(0.9).sub(0.65)).max(0).div(12).pow(1.5).mul(4.6).toVar(),
              hi: N = far.toVar();
            Loop({ start: int(0), end: int(5), type: 'int', condition: '<', name: 'j' } as N, () => {
              const mid: N = lo.add(hi).mul(0.5).toVar(),
                spot: N = eye.add(ray.mul(mid)).toVar(),
                on: N = getScreenPosition(spot, lensOf).toVar(),
                hit: N = spot.z.negate().sub(away(on)).greaterThan(0.01);
              hi.assign(hit.select(mid, hi));
              lo.assign(hit.select(lo, mid));
            });
            q.assign(getScreenPosition(eye.add(ray.mul(hi)), lensOf));
            const edge: N = smoothstep(0, 0.06, q.x.min(q.x.oneMinus()).min(q.y).min(q.y.oneMinus()));
            seen.assign(
              vec4(
                color.sample(q).rgb,
                floor
                  .mul(grazing)
                  .mul(edge)
                  .mul(smoothstep(4.6, 0.4, far)),
              ),
            );
            Break();
          });
        });
      });
      return seen;
    });
    // Beams: every point looks towards the far light and gathers what is bright on the way. Whatever stands between throws a shaft of shade.
    // A sixth of the size is enough, since beams have no small parts.
    const beams: N = rtt(
      Fn(() => {
        const at: N = uv().toVar(),
          step: N = this.lamp.sub(at).div(18).toVar(),
          start: N = fract(sin(screenCoordinate.x.mul(12.9898).add(screenCoordinate.y.mul(78.233))).mul(43758.5453)),
          sum: N = vec3(0, 0, 0).toVar();
        Loop({ start: int(0), end: int(18), type: 'int', condition: '<' }, ({ i }: N) => {
          const k: N = float(i).add(start),
            q: N = at.add(step.mul(k)),
            open: N = smoothstep(24, 40, away(q)),
            c: N = color.sample(q).rgb.min(vec3(1.4, 1.4, 1.4));
          sum.addAssign(
            c
              .mul(smoothstep(0.3, 0.9, luminance(c)))
              .mul(open)
              // the source itself counts most, so that every silhouette in front of it cuts out a shaft
              .mul(smoothstep(0.42, 0.02, length(q.sub(this.lamp).mul(vec2(this.shape, 1)))).add(0.06)),
          );
        });
        const far: N = length(at.sub(this.lamp).mul(vec2(this.shape, 1)));
        return vec4(
          sum
            .div(18)
            .mul(smoothstep(1.35, 0.15, far))
            .mul(2.6),
          1,
        );
      })(),
      null as unknown as number,
      null as unknown as number,
      { resolutionScale: 1 / 6 } as object,
    );
    const shafts = (at: N): N => {
      let sum: N = vec3(0, 0, 0);
      const px: N = vec2(1, 1).div(vec2(beams.size(0)));
      for (const [x, y] of [
        [-0.75, -0.35],
        [0.35, -0.75],
        [0.75, 0.35],
        [-0.35, 0.75],
      ])
        sum = sum.add(beams.sample(at.add(px.mul(vec2(x, y)))).rgb);
      return sum.mul(0.25).mul(this.beam);
    };
    /** Mist on the ground: thick near the floor, thicker with distance, drifting; none between the camera and the fighters. */
    const place = (at: N): N => world.mul(vec4(getViewPosition(at, depth.sample(at).r, back), 1)).xyz;
    const haze = (p: N, here: N): N => {
      const drift: N = mx_noise_float(vec3(p.x.mul(0.22).add(this.time.mul(0.07)), p.y.mul(0.55), p.z.mul(0.16)))
        .add(mx_noise_float(vec3(p.x.mul(0.6).sub(this.time.mul(0.1)), p.y.mul(1.3), p.z.mul(0.4))).mul(0.5))
        .mul(smoothstep(44, 26, here)) // the painted world is too far away for its own drift
        .mul(0.55)
        .add(0.62)
        .clamp(0, 1.2);
      return smoothstep(this.focus.add(1.6), this.focus.add(13), here)
        .mul(exp(p.y.max(0).mul(-0.5)))
        .mul(smoothstep(60, 24, here).mul(0.65).add(0.35))
        .mul(drift)
        .mul(this.fog)
        .mul(0.62)
        .clamp(0, 0.6);
    };
    /** How far out of focus a point is, 0..1. */
    const blur = (z: N): N => smoothstep(this.focus.add(6), this.focus.add(40), z).mul(this.soft);
    const rich: N = Fn(() => {
      const at: N = uv().toVar(),
        aspect: N = vec2(this.shape, 1);
      // A limb in full swing is drawn along its way, everything beside it stays sharp.
      const drag: N = vec2(0, 0).toVar();
      for (const { tip, way, wide } of this.smears) {
        const run: N = way.mul(aspect),
          from: N = at.sub(tip).mul(aspect),
          k: N = from.dot(run.negate()).div(run.dot(run).add(0.00001)).clamp(0, 1),
          off: N = length(from.add(run.mul(k)));
        drag.addAssign(way.mul(smoothstep(wide, wide.mul(0.35), off)).mul(k.mul(0.5).add(0.5)));
      }
      const here: N = away(at).toVar(),
        coc: N = blur(here).toVar();
      const fringe: N = at.sub(0.5).mul(this.split),
        sharp: N = color.sample(at).rgb.toVar();
      sharp.assign(vec3(color.sample(at.add(fringe)).r, sharp.g, color.sample(at.sub(fringe)).b));
      {
        // small things stand out a little from what is around them: fur, seams of armour, carved stone
        const px: N = vec2(1.35, 1.35).div(vec2(color.size(0))),
          soft: N = vec3(0, 0, 0).toVar();
        for (const [x, y] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ])
          soft.addAssign(color.sample(at.add(px.mul(vec2(x, y)))).rgb.min(vec3(1.5, 1.5, 1.5)));
        const gain: N = luminance(sharp)
          .add(0.04)
          .div(luminance(soft.mul(0.25)).add(0.04));
        sharp.mulAssign(mix(float(1), gain.clamp(0.72, 1.34), 0.5));
      }
      If(coc.lessThan(0.95), () => {
        sharp.mulAssign(mix(contact(at, here), float(1), smoothstep(0.55, 1.5, luminance(sharp)).max(coc)));
      });
      const turn: N = fract(sin(screenCoordinate.x.mul(12.9898).add(screenCoordinate.y.mul(78.233))).mul(43758.5453)).toVar();
      const seen: N = mirror(at, turn).toVar();
      sharp.assign(mix(sharp, seen.rgb, seen.a));
      const sum: N = vec4(sharp, 1).toVar(); // a flash is cut down in the soft samples, or its few hits would show as grain
      If(coc.greaterThan(0.01).or(length(drag).greaterThan(0.0005)), () => {
        Loop({ start: int(0), end: int(10), type: 'int', condition: '<' }, ({ i }: N) => {
          const f: N = float(i).add(0.5),
            r: N = f.div(10).sqrt().mul(coc).mul(0.0021),
            a: N = f.mul(2.39996).add(turn.mul(6.283)),
            q: N = at.add(vec2(a.cos(), a.sin()).mul(r).div(aspect)).add(drag.mul(f.div(10).sub(0.5))),
            // whatever is sharp itself must not bleed into the soft distance
            w: N = blur(away(q))
              .add(smoothstep(0, 0.002, length(drag)))
              .min(1);
          sum.addAssign(vec4(color.sample(q).rgb.min(vec3(1.6, 1.6, 1.6)), 1).mul(w));
        });
      });
      const picture: N = sum.div(sum.a).rgb.toVar();
      const p: N = place(at).toVar();
      this.play(picture, p, here);
      picture.assign(mix(picture, this.mist, haze(p, here)));
      // Whatever lies behind the ring steps back a little: paler and quieter, so that the eye goes to the two in front.
      const back: N = smoothstep(this.focus.add(2.2), this.focus.add(7), here).mul(0.08);
      picture.assign(mix(picture, vec3(picture.dot(vec3(0.3, 0.55, 0.15))).mul(0.9), back));
      // the air in front of the fighters is lit as well, only less
      return picture.add(shafts(at).mul(smoothstep(this.focus.sub(1), this.focus.add(9), here).mul(0.58).add(0.08)));
    })();
    /** A drawn line where a body ends: only around what stands between the camera and the far side of the ring. */
    const inked: N = Fn(([picture]: [N]) => {
      const px: N = vec2(1, 1)
          .div(vec2(depth.size(0)))
          .mul(this.ink)
          // on a dense screen the line is as thick as on any other, not half of it
          .mul(float(depth.size(0).y).div(900).clamp(1, 1.8)),
        z: N = away(uv()).toVar(),
        here: N = smoothstep(this.focus.add(2.4), this.focus.add(1.6), z);
      // How many of the points around lie well behind this one: about half at a true edge, few or all at a loose hair.
      let behind: N = float(0);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        behind = behind.add(smoothstep(0.14, 0.34, away(uv().add(px.mul(vec2(Math.cos(a), Math.sin(a))))).sub(z)));
      }
      const line: N = smoothstep(1.2, 2.8, behind)
        .mul(smoothstep(7.4, 5.6, behind))
        .mul(here)
        .mul(0.88);
      return mix(picture, picture.mul(vec3(0.14, 0.1, 0.2)), line);
    });
    const fringe: N = uv().sub(0.5).mul(this.split),
      plain: N = vec3(color.sample(uv().add(fringe)).r, color.sample(uv()).g, color.sample(uv().sub(fringe)).b),
      simple: N = Fn(() => {
        const at: N = uv().toVar(),
          picture: N = plain.toVar();
        this.play(picture, place(at).toVar(), away(at).toVar());
        return picture;
      })();
    /** For telephones: distance and beams cost one look at the depth and four at a very small picture, and they give the most. */
    const airy: N = Fn(() => {
      const at: N = uv().toVar(),
        here: N = away(at).toVar(),
        picture: N = plain.toVar();
      this.flare(picture, place(at).toVar(), vec3(0, 1, 0), 1);
      picture.assign(through(picture, here, this.focus.add(1.6), this.mist, this.fog));
      return picture.add(shafts(at).mul(smoothstep(this.focus.sub(1), this.focus.add(9), here).mul(0.5).add(0.06)));
    })();
    // The contour is drawn on finished pixels, so the picture is smoothed once more as the eye will see it. Smoothing costs
    // sharpness, therefore the last step gives it back; a picture smaller than the screen is enlarged along its own edges.
    const still = (picture: N): N => {
      const t: N = rtt(
        picture,
        null as unknown as number,
        null as unknown as number,
        { type: THREE.UnsignedByteType, depthBuffer: false } as object,
      );
      this.sized.push({ node: t, share: 1 });
      return t;
    };
    const seen = (picture: N): N => still(renderOutput(vec4(this.grade(picture), 1))),
      best: N = still(fxaa(seen(inked(rich).add(glow)))),
      good: N = still(fxaa(seen(inked(simple).add(glow))));
    // A picture larger than the screen is gathered back into it: every point of the screen is the mean of all that lies under it.
    const under: N = vec2(1, 1).div(screenSize).mul(0.25),
      fine: N = rtt(
        best
          .sample(uv().add(under.mul(vec2(-1, -0.4))))
          .add(best.sample(uv().add(under.mul(vec2(0.4, -1)))))
          .add(best.sample(uv().add(under.mul(vec2(1, 0.4)))))
          .add(best.sample(uv().add(under.mul(vec2(-0.4, 1)))))
          .mul(0.25),
        null as unknown as number,
        null as unknown as number,
        { type: THREE.UnsignedByteType, depthBuffer: false } as object,
      );
    this.post.outputColorTransform = false;
    this.outputs = {
      peak: sharpen(fine, 0.9),
      whole: sharpen(best, 0.35),
      rich: fsr1(best, 0.2),
      plain: fsr1(good, 0.2),
      fair: fsr1(seen(airy), 0.35),
      bare: fsr1(seen(plain), 0.35),
    };
    this.use('whole', 1);
  }
  /** The light that plays over everything, and the air in front of it. */
  private play(picture: N, p: N, here: N) {
    const slope: N = cross(dFdx(p) as N, dFdy(p) as N),
      level: N = smoothstep(0.7, 0.93, slope.y.abs().div(length(slope).max(1e-9)));
    If(this.patterns.strength.greaterThan(0.001).and(here.lessThan(34)), () => {
      picture.assign(this.patterns.on(picture, p, here, this.focus, level));
    });
    this.flare(picture, p, slope.normalize());
    picture.assign(through(picture, here, this.focus.add(1.6), this.mist, this.fog));
  }
  /** Light of a blow on the floor and on what stands behind the ring; the fighters take theirs in their own skins. */
  private flare(picture: N, p: N, n: N, casts = 2) {
    If(gleams.any.greaterThan(0), () => {
      const set: N = smoothstep(0.16, 0.05, p.y).max(smoothstep(-1.3, -1.9, p.z)),
        up: N = mix(n, vec3(0, 1, 0), smoothstep(0.2, 0.05, p.y));
      const lum: N = picture.dot(vec3(0.3, 0.55, 0.15)),
        // stone takes the colour of the light, and dark stone is lit almost as well as bright
        taken: N = picture.add(lum).mul(0.5).add(0.04).div(lum.add(0.22));
      picture.mulAssign(gleams.dusk.mul(set).mul(-0.42).add(1));
      const light: N = onGround(p, up).mul(set).toVar(),
        much: N = light.x.max(light.y).max(light.z).toVar();
      // Orange on teal is only grey. As in a drawing, the floor takes over the colour of the blow before it grows brighter.
      picture.assign(mix(picture, light.div(much.max(0.001)).mul(lum.mul(1.35).add(0.03)), much.mul(1.5).min(0.72)));
      const under: N = smoothstep(0.16, 0.05, p.y).toVar(),
        dark: N = float(0).toVar();
      If(under.greaterThan(0.01), () => {
        dark.assign(hidden(p, casts).mul(under));
      });
      // some of its colour is left even in the shadow, otherwise two bodies close together would put the floor out
      picture.mulAssign(mix(vec3(1, 1, 1), vec3(0.2, 0.17, 0.3), dark));
      picture.addAssign(light.mul(taken).mul(dark.mul(-0.62).add(1)).mul(0.9));
    });
  }
  /** Violet shadows, amber highlights, dark edges, a little grain against banding. */
  private grade(picture: N): N {
    const u: N = uv(),
      vig: N = smoothstep(1.02, 0.3, length(u.sub(0.5).mul(vec2(1.25, 1.1)))),
      sum: N = picture.mul(vig.mul(0.75).add(float(0.25))),
      lum: N = sum.dot(vec3(0.25, 0.6, 0.15)),
      grain: N = fract(sin(u.x.mul(1270).add(u.y.mul(3110)).add(this.time.mul(61))).mul(43758.5))
        .sub(0.5)
        .mul(0.014);
    const deep: N = sum.mul(lum.max(0.002).div(0.2).pow(this.punch.sub(1))),
      grey: N = deep.dot(vec3(0.25, 0.6, 0.15)),
      full: N = mix(vec3(grey, grey, grey), deep, this.depthOfColour).max(0);
    return mix(full.mul(this.dark), full.mul(this.light), smoothstep(0.02, 0.5, lum))
      .mul(grain.add(1))
      .add(grain.mul(0.12));
  }
  /** `share` = how large the picture is drawn before it is enlarged to the whole screen. */
  use(finish: Finish, share: number) {
    for (const q of this.sized) q.node.setResolutionScale(q.share * share);
    const out = this.outputs[finish];
    if (this.post.outputNode === out) return;
    this.post.outputNode = out;
    this.post.needsUpdate = true;
  }
  /** Takes over the far light, the mist and the colours of an arena. */
  dress({ glare, mist, tone, cast, pools }: Air) {
    this.patterns.dress(cast);
    this.pools.value = pools ?? 0;
    this.glare.set(glare[0], glare[1], -60);
    this.beam.value.set(glare[3]).multiplyScalar(glare[2]);
    this.mist.value.set(mist[0]);
    this.fog.value = mist[1];
    // written as plain shares, so that white means “leave it”
    this.dark.value.setStyle(tone.dark, THREE.LinearSRGBColorSpace);
    this.light.value.setStyle(tone.light, THREE.LinearSRGBColorSpace);
    this.punch.value = tone.punch;
    this.depthOfColour.value = tone.rich;
  }
  /** `slide` = how far the painted world has moved along with the camera. */
  aim(cam: THREE.Camera, slide: number) {
    const p = this.spot.set(this.glare.x + slide, this.glare.y, this.glare.z).project(cam);
    this.lamp.value.set(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
  }
  private spot = new THREE.Vector3();
  frame(aspect: number, focus: number, soft: number, wet: number) {
    this.wet.value = wet;
    this.patterns.turn(this.time.value);
    this.shape.value = aspect;
    this.focus.value = focus;
    this.soft.value = soft;
  }
  smear(i: 0 | 1, s: Smear | null) {
    const u = this.smears[i];
    if (!s) return void u.way.value.set(0, 0);
    u.tip.value.copy(s.tip);
    u.way.value.copy(s.way);
    u.wide.value = s.wide;
  }
}
