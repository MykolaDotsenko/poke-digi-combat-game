import * as THREE from 'three/webgpu';
import { Fn, If, mix, smoothstep, texture, uniform, vec2, vec4 } from 'three/tsl';

/**
 * What grows on stone by itself. Moss, lichen and cooling crust follow reaction-diffusion, the law behind the stripes of a fish:
 * two substances feed on each other and settle into a labyrinth or into spots. Hoarfrost follows the growth of a crystal.
 * Both were grown once and for all by tools/bake_patterns.py; here they are only laid on.
 */
type N = any;
let tiles: { growth: THREE.Texture; frost: THREE.Texture };
export const sow = (growth: THREE.Texture, frost: THREE.Texture) => {
  tiles = { growth, frost };
};
/** 1 = every curl and rosette; 0 = one even film, for the weakest devices. */
export const fine = uniform(1);
/** What settles on the stones of an arena: `lichen` = colour of its spots, `frost` = crystals instead of moss. */
export interface Coat {
  lichen?: N;
  frost?: boolean;
}

/** The side of a thing one looks at, flattened: metres on the plane it faces most. */
export const facing = (p: N, n: N): N => {
  const a: N = n.abs(),
    top: N = a.y.greaterThan(a.x.max(a.z).mul(0.9)),
    side: N = a.x.greaterThan(a.z);
  return top.select(p.xz, side.select(p.zy, p.xy));
};
/** `ridge` = 1 on a ridge of the labyrinth, 0 between; `lit` = its slope towards the sun, about -1..1; `spot` = 1 in the middle of a spot. */
export function maze(at: N, metres: number): { ridge: N; lit: N; spot: N } {
  // nothing grows evenly: the pattern is pulled out of shape by itself, seen from afar
  const pull: N = (texture(tiles.growth, at.div(9.7)) as N).xy.sub(0.5).mul(0.3),
    q: N = at.add(pull).div(metres),
    s: N = texture(tiles.growth, q),
    t: N = texture(tiles.growth, q.add(vec2(-0.011, 0.011)));
  return { ridge: s.x, lit: s.x.sub(t.x), spot: s.y };
}
/** Needles of hoarfrost: 0 = bare, 1 = the thickest ice. `cover` = how much of the place is frozen; it grows from the hearts of the stars outwards. */
export function rime(at: N, metres: number, cover: N): { ice: N; spine: N } {
  const h: N = (texture(tiles.frost, at.div(metres)) as N).x,
    edge: N = cover.oneMinus().mul(0.95).add(0.06);
  return { ice: smoothstep(edge, edge.add(0.14), h), spine: smoothstep(0.72, 1, h) };
}

/**
 * Dresses a stone: `paint` before and after. `cover` = where anything settles at all, 0..1; `broad` = a slow noise 0..1;
 * `soft` = the colour of moss, ash or snow of this place.
 */
export function overgrown(paint: N, p: N, n: N, cover: N, broad: N, soft: N, coat: Coat, scale: N | number = 1): { paint: N; rough: N } {
  const made: N = Fn(() => {
    // whatever other parts of a material read as well must be reckoned before the paths part
    const there: N = cover.toVar(),
      slow: N = broad.toVar(),
      out: N = vec4((paint as N).xyz, 0).toVar();
    If(fine.greaterThan(0.5), () => {
      const at: N = facing(p, n).mul(scale);
      out.assign(coat.frost ? iced(out.xyz, at, there, slow, soft) : mossy(out.xyz, at, there, slow, soft, coat.lichen));
    }).Else(() => {
      const film: N = mix(out.xyz, soft, there.mul(0.6));
      out.assign(vec4(film, 0));
    });
    return out;
  })();
  return { paint: made.xyz, rough: made.w };
}
/** The new colour, and in the last place how much rougher it is. */
function iced(paint: N, at: N, cover: N, broad: N, soft: N): N {
  const { ice, spine } = rime(
    at,
    1.7,
    cover
      .mul(0.85)
      .add(smoothstep(0.35, 0.75, broad).mul(0.5))
      .clamp(0, 1),
  );
  const cased: N = mix(
    paint,
    soft.mul(ice.mul(0.35).add(0.62)).add(spine.mul(ice).mul(0.16)),
    ice.mul(0.78).max(cover.mul(cover).mul(0.8)),
  );
  return vec4(cased, ice.mul(-0.35));
}
function mossy(paint: N, at: N, cover: N, broad: N, soft: N, lichen?: N): N {
  const { ridge, lit, spot } = maze(at, 1.15),
    // the edge of a cushion is eaten into curls, its middle is closed
    in_: N = smoothstep(0.3, 0.62, cover.mul(1.1).add(ridge.sub(0.5).mul(0.62))),
    cushion: N = soft.mul(ridge.mul(0.7).add(0.68)).mul(lit.mul(0.5).add(1));
  let c: N = mix(paint, cushion, in_.mul(0.9));
  if (lichen) {
    // rosettes keep to themselves, where no moss is
    const big: N = (texture(tiles.growth, at.add(0.37).div(2.1)) as N).y,
      disc: N = smoothstep(0.26, 0.36, big),
      ring: N = smoothstep(0.16, 0.02, big.sub(0.4).abs()),
      here: N = smoothstep(0.52, 0.66, broad.oneMinus().add(spot.mul(0.1)))
        .mul(in_.oneMinus())
        .mul(disc);
    c = mix(c, lichen.mul(ring.mul(0.75).add(0.6)), here.mul(0.72));
  }
  return vec4(c, in_.mul(0.12));
}
