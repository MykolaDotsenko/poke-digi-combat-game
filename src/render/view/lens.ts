import * as THREE from 'three/webgpu';
import { fxaa } from 'three/examples/jsm/tsl/display/FXAANode.js';
import {
  Break,
  Fn,
  If,
  Loop,
  float,
  fract,
  getScreenPosition,
  getViewPosition,
  int,
  length,
  luminance,
  mix,
  perspectiveDepthToViewZ,
  screenCoordinate,
  sin,
  smoothstep,
  uniform,
  uv,
  vec2,
  vec3,
  vec4,
  renderOutput,
} from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import type { N } from '../skin/parts';

/** The way of one striking limb across the picture during the latest tick. */
export interface Smear {
  /** where its tip is, in shares of the picture */ tip: THREE.Vector2;
  /** how far it has moved */ way: THREE.Vector2;
  /** thickness of the limb, in shares of the height */ wide: number;
}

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
  /** Thickness of the drawn line, in points of the picture. */
  readonly ink = uniform(1.6);
  private shape = uniform(16 / 9);
  private smears = [0, 1].map(() => ({ tip: uniform(new THREE.Vector2()), way: uniform(new THREE.Vector2()), wide: uniform(0.05) }));
  private outputs: { rich: N; plain: N };
  private shadows: ReturnType<typeof ao>;
  constructor(
    private post: THREE.RenderPipeline,
    scene: N,
    cam: THREE.PerspectiveCamera,
    private time: N,
  ) {
    const color: N = scene.getTextureNode(),
      depth: N = scene.getTextureNode('depth'),
      glow: N = (bloom(color, 0.32, 0.5, 1) as N).rgb,
      near: N = uniform(cam.near),
      far: N = uniform(cam.far),
      away = (at: N): N => perspectiveDepthToViewZ(depth.sample(at).r, near, far).negate();
    this.shadows = ao(depth, null as N, cam);
    this.shadows.resolutionScale = 0.5;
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
        high: N = world.mul(vec4(eye, 1)).y.abs(),
        floor: N = smoothstep(0.05, 0.015, high).mul(this.wet);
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
    /** How far out of focus a point is, 0..1. */
    const blur = (z: N): N => smoothstep(this.focus.add(3.2), this.focus.add(15), z).mul(this.soft);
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
            r: N = f.div(10).sqrt().mul(coc).mul(0.0062),
            a: N = f.mul(2.39996).add(turn.mul(6.283)),
            q: N = at.add(vec2(a.cos(), a.sin()).mul(r).div(aspect)).add(drag.mul(f.div(10).sub(0.5))),
            // whatever is sharp itself must not bleed into the soft distance
            w: N = blur(away(q))
              .add(smoothstep(0, 0.002, length(drag)))
              .min(1);
          sum.addAssign(vec4(color.sample(q).rgb.min(vec3(1.6, 1.6, 1.6)), 1).mul(w));
        });
      });
      return sum.div(sum.a).rgb;
    })();
    /** A drawn line where a body ends: only around what stands between the camera and the far side of the ring. */
    const inked: N = Fn(([picture]: [N]) => {
      const px: N = vec2(1, 1)
          .div(vec2(depth.size(0)))
          .mul(this.ink),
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
      plain: N = vec3(color.sample(uv().add(fringe)).r, color.sample(uv()).g, color.sample(uv().sub(fringe)).b);
    // The contour is drawn on finished pixels, so the picture is smoothed once more as the eye will see it.
    const smooth = (picture: N): N => fxaa(renderOutput(vec4(this.grade(picture.add(glow)), 1)));
    this.post.outputColorTransform = false;
    this.outputs = { rich: smooth(inked(rich)), plain: smooth(inked(plain)) };
    this.use(true);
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
    return mix(sum.mul(vec3(0.93, 0.92, 1.1)), sum.mul(vec3(1.05, 1, 0.93)), smoothstep(0.02, 0.5, lum))
      .mul(grain.add(1))
      .add(grain.mul(0.12));
  }
  use(rich: boolean) {
    const out = rich ? this.outputs.rich : this.outputs.plain;
    if (this.post.outputNode === out) return;
    this.post.outputNode = out;
    this.post.needsUpdate = true;
  }
  frame(aspect: number, focus: number, soft: number, wet: number) {
    this.wet.value = wet;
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
