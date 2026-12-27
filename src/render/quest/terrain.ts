import * as THREE from 'three/webgpu';
import {
  abs,
  float,
  mix,
  mx_fractal_noise_float,
  mx_noise_float,
  mx_worley_noise_float,
  normalGeometry,
  positionGeometry,
  sin,
  smoothstep,
  texture,
  vec2,
  vec3,
} from 'three/tsl';
import { toView } from '../lands/kit';
import { strokes } from '../lands/strokes';
import { gust, type Climate } from './climate';

/** The ground of the open country: the line one walks on, carried away into the distance as hills and ravines. */
type N = any;
/** Corners of the ground in metres, from left to right; two with the same x are a wall. */
export type Line = readonly (readonly [x: number, y: number])[];
/** Deeper than this nobody looks. */
const DEEP = -9.5;
/** The ground ends this near to the camera and this far from it, metres. */
const NEAR = 11.5,
  FAR = -34;
const ROWS = [NEAR, 8, 5, 3.4, 2.2, 1.3, 0.6, 0, -0.6, -1.2, -2, -3, -4.4, -5.6, -6.5, -7.3, -9, -11.6, -15, -19.5, -25.5, FAR];

/** A ravine crosses the way, not the world: behind this line the ground closes again. */
const BACK = -6.8;

const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Hills on both sides of the way; on the way itself there are none. */
export const relief = (x: number, z: number) => {
  const k = smooth(1.1, 7, Math.abs(z)),
    far = smooth(9, 30, -z);
  return (
    k * (0.3 * Math.sin(x * 0.31 + z * 0.42) + 0.42 * Math.sin(x * 0.117 - z * 0.21 + 2)) +
    far * 1.5 * Math.sin(x * 0.083 + 1) * Math.sin(z * 0.11 + 1.3) -
    smooth(1.4, NEAR, z) * 0.75
  );
};
/** Edges wander to and fro the farther they are from the way. */
export const wander = (x: number, z: number) =>
  Math.min(1, Math.abs(z) / 5) * (0.42 * Math.sin(x * 1.1 + z * 0.62) + 0.62 * Math.sin(x * 0.37 + z * 1.27 + 1)) * (z > 0 ? 0.6 : 1);
/** The same two for the graphics card. */
export const reliefOf = (x: N, z: N): N => {
  const k: N = smoothstep(1.1, 7, abs(z)),
    far: N = smoothstep(9, 30, z.negate());
  return k
    .mul(
      sin(x.mul(0.31).add(z.mul(0.42)))
        .mul(0.3)
        .add(sin(x.mul(0.117).sub(z.mul(0.21)).add(2)).mul(0.42)),
    )
    .add(
      far
        .mul(1.5)
        .mul(sin(x.mul(0.083).add(1)))
        .mul(sin(z.mul(0.11).add(1.3))),
    )
    .sub(smoothstep(1.4, NEAR, z).mul(0.75));
};
export const wanderOf = (x: N, z: N): N =>
  abs(z)
    .div(5)
    .min(1)
    .mul(
      sin(x.mul(1.1).add(z.mul(0.62)))
        .mul(0.42)
        .add(sin(x.mul(0.37).add(z.mul(1.27)).add(1)).mul(0.62)),
    )
    .mul(mix(float(1), float(0.6), z.greaterThan(0).select(float(1), float(0))));

/** Height of the line at `x`; inside of a ravine it is its bottom. */
export function lineAt(line: Line, x: number) {
  if (x <= line[0][0]) return line[0][1];
  for (let i = 1; i < line.length; i++) {
    const [a, h] = line[i - 1],
      [b, k] = line[i];
    if (x <= b && b > a) return h + ((k - h) * (x - a)) / (b - a);
  }
  return line.at(-1)![1];
}
/** Where a thing beside the way stands, or null if there is nothing to stand on. */
export function spot(line: Line, x: number, z: number, room = 1.2): THREE.Vector3 | null {
  const y = lineAt(line, x);
  for (const d of [-room, room]) if (Math.abs(lineAt(line, x + d) - y) > 0.8 + room * 0.3) return null;
  return y < -5 ? null : new THREE.Vector3(x + wander(x, z), y + relief(x, z), z);
}

/** Where the ground is not what it usually is, metres from left to right. */
export interface Waters {
  /** islands: here the ground lies in a river, so it ends a few steps behind the way and before it, and no ravine closes */ isles?: readonly (readonly [
    from: number,
    to: number,
  ])[];
  /** nothing but clouds under everything: the islands end this far behind the way (from, to), and no bottom is drawn */ open?: readonly [
    number,
    number,
  ];
  /** bridges: here is no ground at all, only a river; the bridge is built by the country */ decks?: readonly (readonly [
    from: number,
    to: number,
  ])[];
}
/** The line of the ground without its bridges. */
export function dry(line: Line, decks: Waters['decks'] = []): Line {
  let all = line;
  for (const [a, b] of decks)
    all = [
      ...all.filter(([x], i) => x < a || (x === a && i <= all.findIndex(([q]) => q === a))),
      [a, DEEP - 0.5] as const,
      [b, DEEP - 0.5] as const,
      [b, lineAt(line, b + 0.001)] as const,
      ...all.filter(([x]) => x > b),
    ];
  return all;
}

/** Steps of the way itself, without the ravines: where, and which side is the higher one. */
export const steps = (line: Line): [x: number, up: 1 | -1][] =>
  line.flatMap(([x, y], i): [number, 1 | -1][] => {
    const was = line[i - 1];
    return was && was[0] === x && Math.min(y, was[1]) > DEEP && Math.abs(y - was[1]) > 1 ? [[x, y > was[1] ? 1 : -1]] : [];
  });
/** In front of the way the high side of a step draws back, so that it never hides whoever stands below it. */
const back = (all: readonly [number, 1 | -1][], x: number, z: number) => {
  if (z <= 0) return x;
  z = Math.min(z, 6);
  for (const [w, up] of all) if ((x - w) * up >= 0 && (x - w) * up < z * 1.25) return w + up * z * 1.25;
  return x;
};

/** Height and cover of the ground every quarter of a metre, for everything that grows on it. */
const CELL = 0.25;
export interface Relief {
  map: THREE.DataTexture;
  from: number;
  long: number;
}
export function survey(line: Line, isles: Waters['isles'] = []): Relief {
  const from = line[0][0],
    n = Math.ceil((line.at(-1)![0] - from) / CELL) + 1,
    data = new Uint16Array(n * 4),
    half = THREE.DataUtils.toHalfFloat,
    walls = steps(line);
  for (let i = 0; i < n; i++) {
    const x = from + i * CELL,
      y = lineAt(line, x),
      cliff = Math.max(Math.abs(lineAt(line, x + 0.3) - y), Math.abs(lineAt(line, x - 0.3) - y));
    data.set(
      [
        half(Math.max(DEEP, y)),
        half(y < -5 || cliff > 0.5 ? 0 : 1),
        half(walls.some(([w, up]) => (x - w) * up > -0.5 && (x - w) * up < 6) ? 0 : 1),
        half(isles.some(([a, b]) => x >= a && x <= b) ? 0 : 1),
      ],
      i * 4,
    );
  }
  const map = new THREE.DataTexture(data, n, 1, THREE.RGBAFormat, THREE.HalfFloatType);
  map.minFilter = map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return { map, from, long: n * CELL };
}
/** Height (x) of the ground at `x`, its cover (y), the cover in front of the way (z), and whether it reaches far (w: 1) or is an island (0); read on the graphics card. */
export const groundAt = ({ map, from, long }: Relief, x: N): N =>
  (
    texture(
      map,
      vec2(
        x
          .sub(from)
          .add(CELL / 2)
          .div(long),
        0.5,
      ),
    ) as N
  ).level(0);

/** Every place on the ground and what it is made of. */
function earth(t: N, rock: THREE.Texture, clime: Climate): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial(),
    p: N = positionGeometry,
    n: N = normalGeometry,
    x: N = p.x.add(clime.origin),
    w = clime.mask(x),
    { soil } = clime.plan,
    cold: N = soil.cold ? w.first : float(0),
    k: N = texture(rock, vec2(x, p.z).mul(0.62)),
    k2: N = texture(rock, vec2(x, p.z).mul(0.17).add(0.3)),
    side: N = texture(rock, vec2(x.add(p.z.mul(0.8)), p.y).mul(0.45)),
    broad: N = mx_fractal_noise_float(vec3(x.mul(0.32), p.z.mul(0.5), 3), 3)
      .mul(0.5)
      .add(0.5),
    fine: N = mx_noise_float(vec3(x.mul(6), p.z.mul(6), 1))
      .mul(0.5)
      .add(0.5),
    wind: N = gust(t, x, p.z),
    wall: N = smoothstep(0.72, 0.42, n.y);
  const path: N = smoothstep(1.35, 0.35, abs(p.z.add(sin(x.mul(0.5)).mul(0.25))).add(k2.z.sub(0.5).mul(1.1))),
    grass: N = soil.turf(w, wind),
    dirt: N = soil.bare(w);
  // In the frost only the ribs of the ground are bare; everywhere else the way is trodden.
  const snow: N = cold.mul(smoothstep(0.24, 0.5, broad.add(fine.mul(0.2)).add(wall.mul(-1)).sub(path.mul(0.16)))),
    bare: N = path.mul(0.9).max(smoothstep(0.62, 0.78, broad.add(fine.mul(0.12))).mul(0.55));
  const { turf, stone, pebble } = strokes(vec2(x, p.z)),
    lying: N = stone.mul(bare.mul(0.85).add(0.1)).mul(wall.oneMinus()).mul(snow.oneMinus());
  let c: N = mix(grass.mul(fine.mul(0.24).add(0.86)).mul(turf), dirt.mul(k.z.mul(1.1).add(0.45)), bare);
  // pebbles are as grey as the dust they lie in, only paler
  c = mix(
    c,
    mix(dirt, vec3(dirt.dot(vec3(0.3, 0.55, 0.15))), 0.45)
      .mul(1.45)
      .mul(pebble),
    lying,
  );
  if (soil.litter) {
    // last year's leaves: each cell is one of them, lying its own way
    const at: N = vec2(x.add(p.z.mul(0.3)), p.z.mul(1.35)).mul(5.2),
      leaf: N = mx_worley_noise_float(at),
      own: N = mx_noise_float(at.floor().mul(3.7).add(0.5)).mul(0.5).add(0.5),
      there: N = smoothstep(0.42, 0.3, leaf).mul(
        smoothstep(
          0.36,
          0.6,
          mx_noise_float(vec3(x.mul(0.8), p.z, 6))
            .mul(0.5)
            .add(0.5)
            .add(own.mul(0.25)),
        ),
      );
    c = mix(
      c,
      grass
        .dot(vec3(0.4, 0.5, 0.2))
        .mul(1.5)
        .add(0.03)
        .mul(mix(vec3(1.5, 0.62, 0.22), vec3(1.35, 1.05, 0.4), own)),
      there.mul(0.75).mul(soil.litter),
    );
  }
  c = mix(c, vec3(0.62, 0.71, 0.93).mul(k.z.mul(0.25).add(0.82)).mul(wind.mul(0.16).add(0.92)), snow);
  // Cut open it shows its layers: turf, black earth, clay with stones, and ice between them where it is cold.
  const depth: N = p.y.add(mx_noise_float(vec3(x.mul(0.6), p.z.mul(0.6), 5)).mul(0.5)),
    layer: N = smoothstep(-0.42, 0.42, mx_fractal_noise_float(vec3(x.mul(0.3), depth.mul(2.6), p.z.mul(0.17)), 3)),
    clay: N = mix(vec3(0.15, 0.1, 0.085), vec3(0.31, 0.2, 0.13), layer).mul(side.z.mul(1.3).add(0.35)),
    ice: N = smoothstep(
      0.62,
      0.8,
      mx_noise_float(vec3(x.mul(2.2), p.y.mul(0.35), p.z.mul(2.2)))
        .mul(0.5)
        .add(0.62),
    ).mul(cold);
  c = mix(c, mix(clay, vec3(0.5, 0.68, 0.95), ice.mul(0.8)), wall);
  const abyss: N = smoothstep(0.6, -6.4, p.y);
  c = c.mul(abyss.mul(0.9).oneMinus());
  m.colorNode = c;
  m.emissiveNode = soil.deep(w).mul(abyss.pow(2.4)).mul(side.z.mul(0.9).add(0.25)).mul(0.6);
  const s: N = k.xy.sub(0.5).mul(0.9).add(k2.xy.sub(0.5).mul(0.7)).mul(snow.mul(-0.6).add(1)),
    e: N = side.xy.sub(0.5).mul(1.5);
  m.normalNode = toView(n.add(mix(vec3(s.x.negate(), 0, s.y.negate()), vec3(e.x.negate(), e.y.negate(), 0), wall)).normalize());
  m.roughnessNode = mix(float(0.95), float(0.6), snow.max(ice.mul(wall)));
  m.envMapIntensity = 0.5;
  return m;
}

/** Vapour over the bottom of the ravines. */
function vapour(t: N, clime: Climate): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }),
    p: N = positionGeometry,
    w = clime.mask(p.x.add(clime.origin)),
    drift: N = mx_fractal_noise_float(vec3(p.x.mul(0.35).add(t.mul(0.16)), p.z.mul(0.35), t.mul(0.1).add(p.y)), 3)
      .mul(0.6)
      .add(0.5);
  m.colorNode = clime.plan.soil.vapour(w).mul(0.9);
  m.opacityNode = drift
    .clamp(0, 1)
    .mul(0.42)
    .mul(smoothstep(-20, -6, p.z));
  return m;
}

export class Terrain {
  readonly group = new THREE.Group();
  readonly relief: Relief;
  constructor(
    readonly line: Line,
    t: N,
    rock: THREE.Texture,
    clime: Climate,
    chunk = 36,
    private readonly waters: Waters = {},
  ) {
    this.relief = survey(line, waters.isles);
    const mat = earth(t, rock, clime),
      from = line[0][0],
      to = line.at(-1)![0];
    for (let a = from; a < to; a += chunk) {
      const g = this.piece(a, Math.min(to, a + chunk));
      const o = new THREE.Mesh(g, mat);
      o.receiveShadow = o.castShadow = true;
      this.group.add(o);
    }
    const under = new THREE.Mesh(this.skirt(), mat);
    under.receiveShadow = true;
    this.group.add(under);
    const mist = vapour(t, clime);
    for (const [a, b] of this.pits().filter(([a, b]) => !this.isle((a + b) / 2)))
      for (const [i, y] of [-3.4, -4.8, -6.4].entries()) {
        const q = new THREE.Mesh(new THREE.PlaneGeometry(b - a + 3, 26, 8, 1).rotateX(-Math.PI / 2).translate((a + b) / 2, y, -8), mist);
        q.renderOrder = 1 + i;
        this.group.add(q);
      }
  }
  /** The cut of the earth just in front of the way: whoever stands below a terrace sees it instead of nothing. */
  private skirt() {
    const pos: number[] = [],
      idx: number[] = [],
      Z = 1.5,
      T = 8,
      { line } = this,
      walls = steps(line);
    for (let i = 1; i < line.length; i++) {
      const [a, p] = line[i - 1],
        [b, q] = line[i];
      if (b === a || Math.min(p, q) < DEEP) continue;
      const n = Math.max(1, Math.ceil((b - a) / 1.2)),
        from = pos.length / 3;
      for (let k = 0; k <= n; k++) {
        const x = a + ((b - a) * k) / n,
          y = p + ((q - p) * k) / n + relief(x, Z) - 0.03;
        for (let j = 0; j <= T; j++) {
          const d = j * 0.9;
          pos.push(back(walls, x, Z) + wander(x, Z), y - d, Z - 0.05 - d * 0.1 + 0.16 * Math.sin(x * 1.1 + d * 1.9) * Math.min(1, d));
        }
      }
      for (let k = 0; k < n; k++)
        for (let j = 0; j < T; j++) {
          const c = from + k * (T + 1) + j;
          idx.push(c, c + 1, c + T + 1, c + 1, c + T + 2, c + T + 1);
        }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  private isle(x: number) {
    return !!this.waters.isles?.some(([a, b]) => x >= a && x <= b);
  }
  /** Left and right edge of every ravine. */
  pits(): [number, number][] {
    const all: [number, number][] = [];
    let a: number | null = null;
    for (const [x, y] of this.line)
      if (y < -7) a ??= x;
      else if (a !== null) {
        all.push([a, x]);
        a = null;
      }
    return all;
  }
  /** Height of the ground beside a ravine. */
  private rim(x: number, side: 1 | -1) {
    return Math.max(...this.line.filter(([q]) => Math.abs(q - x) < 0.01).map(([, y]) => y), lineAt(this.line, x + side * 0.01));
  }
  /** Columns between two places; the corners of the line are always among them, walls get faces of their own. */
  private piece(a: number, b: number) {
    const pos: number[] = [],
      idx: number[] = [],
      cols: [number, number][] = [];
    const add = (x: number, y: number) => cols.push([x, Math.max(DEEP, y)]);
    add(a, lineAt(this.line, a + 1e-4));
    for (let x = Math.ceil(a / 0.8) * 0.8, i = this.line.findIndex(([q]) => q > a); x < b || (i >= 0 && this.line[i]?.[0] <= b);) {
      const c = i >= 0 ? this.line[i] : undefined;
      if (c && c[0] <= x && c[0] <= b) {
        add(c[0], c[1]);
        i++;
      } else if (x < b) {
        const last = cols.at(-1)!;
        if (x - last[0] > 0.12) add(x, lineAt(this.line, x));
        x += 0.8;
      } else break;
    }
    if (cols.at(-1)![0] < b) add(b, lineAt(this.line, b));
    const walls = steps(this.line),
      rims = this.pits()
        .filter(([p, q]) => !this.isle((p + q) / 2))
        .map(([p, q]) => [p, q, this.rim(p, -1), this.rim(q, 1)]),
      // an island goes under a few steps from the way
      shore = (x: number, z: number) =>
        this.isle(x)
          ? smooth(...(this.waters.open ?? [-3.4, -6.4]), z + 0.8 * Math.sin(x * 0.9)) +
            (this.waters.open ? 0 : smooth(2.3, 4.6, z + 0.4 * Math.sin(x * 1.3)))
          : 0,
      // the bottom rises to the level of both edges once the ravine is behind
      deep = (x: number, y: number, z: number) => {
        if (y > DEEP + 0.1) {
          const s = shore(x, z);
          return (y + relief(x, z)) * (1 - s) + DEEP * s;
        }
        const c = z < BACK && rims.find(([p, q]) => x >= p && x <= q);
        return c ? c[2] + ((c[3] - c[2]) * (x - c[0])) / (c[1] - c[0]) + relief(x, z) : y + 0.4 * Math.sin(x * 1.3 + z);
      };
    const at = (x: number, y: number, z: number) => {
      pos.push(back(walls, x, z) + wander(x, z), deep(x, y, z), z);
      return pos.length / 3 - 1;
    };
    // The strips of one height share their points, so that the light runs smoothly over them; a wall begins a new strip.
    let run: number[][] = [];
    const R = ROWS.length,
      sunk = (...at: number[]) => !!this.waters.open && at.every((i) => pos[i * 3 + 1] < DEEP + 1);
    cols.forEach(([x, y], i) => {
      const was = cols[i - 1];
      if (was && was[0] === x) {
        const N = 7,
          grid = Array.from({ length: N + 1 }, (_, k) => {
            const u = k / N;
            return ROWS.map((z) => {
              const lo = deep(x, was[1], z),
                hi = deep(x, y, z),
                bulge = Math.sin(u * Math.PI) * 0.22 * Math.sin(z * 1.9 + u * 7 + x);
              pos.push(back(walls, x, z) + wander(x, z) + bulge * Math.sign(was[1] - y), lo + (hi - lo) * u, z);
              return pos.length / 3 - 1;
            });
          });
        for (let k = 0; k < N; k++)
          for (let r = 0; r < R - 1; r++)
            if (ROWS[r] > BACK || Math.min(y, was[1]) > DEEP + 0.1)
              idx.push(grid[k][r], grid[k + 1][r], grid[k][r + 1], grid[k + 1][r], grid[k + 1][r + 1], grid[k][r + 1]);
        run = [];
      }
      run.push(ROWS.map((z) => at(x, y, z)));
      const [p, q] = run.slice(-2);
      if (q)
        for (let r = 0; r < R - 1; r++) if (!sunk(p[r], q[r], p[r + 1], q[r + 1])) idx.push(p[r], q[r], p[r + 1], q[r], q[r + 1], p[r + 1]);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
}
