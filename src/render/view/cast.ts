import * as THREE from 'three/webgpu';
import { exp, float, int, luminance, mix, smoothstep, texture, uniform, vec3 } from 'three/tsl';
import { fetched } from '../../depot';
import type { Cast, Glint } from '../lands/kit';
import type { N } from '../skin/parts';

/**
 * Light that is never even: the shade of leaves and clouds, the net that water, crystals and molten stone throw at whatever stands
 * near them. It is laid over the finished scene by the place every point has in the world, so that it runs from the ground
 * up a leg, over a shoulder and on along the stones without a seam. The patterns come from tools/bake_patterns.py.
 */
const SIDE = 256,
  /** moments of the net in one loop */ LOOP = 16,
  LEAVES = LOOP,
  CROWN = LOOP + 1,
  CLOUD = LOOP + 2,
  LAYERS = LOOP + 3;

/** From where a pattern comes: metres it moves along the ground for each metre of height. The sun of every arena stands in one place. */
const SUN = [-0.438, 0.874] as const,
  BELOW = [0.3, -0.8] as const;

const pixels = async (name: string) => {
  const { image } = await fetched(`arena/${name}.webp`, (u) => new THREE.TextureLoader().loadAsync(u)),
    c = document.createElement('canvas');
  c.width = image.width;
  c.height = image.height;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(image, 0, 0);
  return (x: number, y: number) => g.getImageData(x * SIDE, y * SIDE, SIDE, SIDE).data;
};

export class Patterns {
  private map: THREE.DataArrayTexture;
  /** which two pictures, how much of the second, and whether they shade one another (1) or follow one another (0) */
  private pair = uniform(new THREE.Vector4(0, 1, 0, 0));
  private at = uniform(new THREE.Vector4());
  private size = uniform(new THREE.Vector2(3, 3));
  private from = uniform(new THREE.Vector2(...SUN));
  private power = uniform(0);
  private tint = uniform(new THREE.Color());
  private shade = uniform(new THREE.Color());
  /** how much of it lies on the ground, and how high above it reaches: 1 / metres */
  private reach = uniform(new THREE.Vector2(1, 0));
  private kind: Glint | null = null;
  private pace = 1;

  constructor() {
    const t = (this.map = new THREE.DataArrayTexture(new Uint8Array(SIDE * SIDE * LAYERS * 4).fill(104), SIDE, SIDE, LAYERS));
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.needsUpdate = true;
  }
  private loaded?: Promise<void>;
  load() {
    return (this.loaded ??= this.fill().catch((e) => {
      this.loaded = undefined;
      throw e;
    }));
  }
  private async fill() {
    const [net, crowns] = await Promise.all([pixels('caustic'), pixels('crowns')]),
      to = this.map.image.data as unknown as Uint8Array;
    for (let i = 0; i < LAYERS; i++) to.set(i < LOOP ? net(i % 4, i >> 2) : crowns(i - LOOP, 0), SIDE * SIDE * 4 * i);
    this.map.needsUpdate = true;
  }
  dress(c: Cast | undefined) {
    this.kind = c?.kind ?? null;
    this.power.value = c?.power ?? 0;
    if (!c) return;
    const net = c.kind === 'net';
    this.size.value.set(c.size, c.kind === 'leaves' ? c.size * 1.7 : c.kind === 'clouds' ? c.size * 1.45 : c.size);
    const [x, z] = c.below ? BELOW : SUN;
    this.from.value.set(x, z);
    this.tint.value.set(c.tint);
    this.shade.value.set(c.shade ?? '#ffffff');
    this.reach.value.set(c.floor ?? 1, c.below ? 0.22 : 0);
    this.pair.value.set(net ? 0 : c.kind === 'leaves' ? LEAVES : CLOUD, net ? 1 : c.kind === 'leaves' ? CROWN : CLOUD, 0, net ? 0 : 1);
    this.pace = c.pace ?? 1;
  }
  turn(time: number) {
    const t = time * this.pace,
      { at, pair } = this;
    if (this.kind === 'net') {
      const f = (t * 2.6) % LOOP;
      pair.value.set(Math.floor(f), (Math.floor(f) + 1) % LOOP, f % 1, 0);
      at.value.set(t * 0.016, t * 0.011, t * 0.016, t * 0.011);
    } else if (this.kind === 'leaves') {
      // twigs close by tremble, the crown above them swings slowly
      const gust = 0.6 + 0.4 * Math.sin(t * 0.37);
      at.value.set(
        (Math.sin(t * 1.7) * 0.022 + Math.sin(t * 2.9 + 1) * 0.009) * gust,
        Math.sin(t * 1.3 + 2) * 0.014 * gust,
        Math.sin(t * 0.7) * 0.03,
        Math.sin(t * 0.53 + 1) * 0.02,
      );
    } else at.value.set(t * 0.021, t * 0.006, 0.4 + t * 0.012, 0.3 - t * 0.004);
  }
  /** What the pattern does to a point of the picture. `p` = its place in the world, `here` = metres from the eye, `body` = metres from the eye to the fighters, `level` = 1 on whatever lies level. */
  on(picture: N, p: N, here: N, body: N, level: N): N {
    const { pair, at, size, power, tint, shade, reach } = this,
      flat: N = p.xz.sub((this.from as N).mul(p.y)),
      seen = (metres: N, off: N, layer: N): N =>
        (texture(this.map, flat.div(metres).add(off)) as N).depth(int(layer)).level(here.mul(0.42).div(metres).max(1).log2()).rgb,
      a: N = seen((size as N).x, (at as N).xy, (pair as N).x),
      b: N = seen((size as N).y, (at as N).zw, (pair as N).y),
      // the net is stored as a root; a hole between leaves is open or not
      net: N = mix(a.mul(a), b.mul(b), (pair as N).z).mul(6),
      open: N = a.mul(b.mul(0.72).add(0.28)).mul(2.7).min(1.6),
      light: N = mix(net, open, (pair as N).w).sub(1),
      where: N = mix(float(1), (reach as N).x, level)
        .mul(
          exp(
            p.y
              .max(0)
              .mul((reach as N).y)
              .negate(),
          ),
        )
        .mul(smoothstep(34, 18, here))
        // what shines by itself takes no shade
        .mul(smoothstep(1.5, 0.75, luminance(picture)))
        .mul(power),
      // a fighter must stay readable, whatever shade falls on it
      free: N = mix(float(0.5), float(1), smoothstep(body.add(1.4), body.add(2.6), here).max(level)),
      lit: N = light.max(0).mul(tint as N),
      dark: N = light
        .min(0)
        .mul(vec3(1, 1, 1).sub((shade as N).mul(0.35)))
        .mul(free);
    return picture.mul(lit.add(dark).mul(where).add(1).max(0.05)).add(lit.mul(where).mul(0.018));
  }
  get strength(): N {
    return this.power;
  }
}

/**
 * The air between the eye and a thing. The colour the air scatters is the very colour it takes away from the light that passes:
 * behind blue air dark things turn blue and bright ones golden, in the glow of a volcano it is the other way round.
 */
export function through(picture: N, here: N, near: N, mist: N, thick: N): N {
  const own: N = mist.div(mist.x.max(mist.y).max(mist.z).max(0.05)),
    long: N = here.sub(near).max(0).min(24),
    // the painted world has its own air
    left: N = exp(
      own
        .add(0.12)
        .mul(long)
        .mul(thick)
        .mul(-0.052)
        .mul(smoothstep(62, 34, here)),
    );
  return picture.mul(left).add(mist.mul(vec3(1, 1, 1).sub(left)).mul(0.62));
}
