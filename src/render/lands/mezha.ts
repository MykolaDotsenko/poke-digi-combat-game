import * as THREE from 'three/webgpu';
import { abs, atan, float, fract, length, mix, mx_fractal_noise_float, mx_noise_float, sin, smoothstep, vec3 } from 'three/tsl';
import { HALF, floorOf, lamp, lay, toView, type Air, type Kit, type Land, type N } from './kit';
import { border } from '../saga/border';
import { dial, setDials } from '../saga/dials';
import { sea, sky, stone } from '../saga/sea';
import { fangs } from '../saga/serpent';
import { oak, shine } from '../saga/tree';

/**
 * The Border: a flat white stone in the first sea, before the Oak, where the serpent was ploughed in. Sea, sky and tree are those
 * of the legend; what is new is the place to stand on, wet, carved, and lit by the furrow behind it.
 */
function slab(k: Kit) {
  const m = new THREE.MeshStandardNodeMaterial(),
    { p, r, k: grain, grey } = floorOf(k),
    d: N = length(p.xz),
    a: N = atan(p.z, p.x),
    line = (at: number, w: number): N => smoothstep(w, w * 0.4, abs(d.sub(at))),
    vein: N = smoothstep(0.07, 0, abs(mx_fractal_noise_float(p.xz.mul(0.62).add(7), 3))),
    pool: N = smoothstep(
      0.02,
      0.34,
      mx_noise_float(vec3(p.x.mul(0.5), p.z.mul(0.9), 4))
        .sub(d.mul(-0.03))
        .sub(0.16),
    ),
    tooth: N = smoothstep(0.42, 0.5, abs(fract(a.mul(24 / 6.2832)).sub(0.5)).add(0.2)),
    // waves, a furrow, and small suns: the oldest embroidery there is
    wave: N = line(5.62, 0.055).add(smoothstep(0.05, 0.02, abs(d.sub(6.25).sub(sin(a.mul(36)).mul(0.13))))),
    sign: N = wave
      .add(line(7.0, 0.05))
      .add(line(3.1, 0.04))
      .add(
        smoothstep(0.26, 0.2, abs(d.sub(3.55)))
          .mul(tooth)
          .mul(0.55),
      )
      .clamp(0, 1),
    lap: N = smoothstep(
      0.8,
      0,
      abs(
        d
          .sub(8.9)
          .sub(sin(k.t.mul(0.7).add(a.mul(3))).mul(0.24))
          .sub(mx_noise_float(vec3(p.x, p.z, k.t.mul(0.4))).mul(0.5)),
      ),
    ),
    wet: N = pool.max(smoothstep(6.8, 9, d));
  let c: N = mix(vec3(0.2, 0.22, 0.27), vec3(0.62, 0.62, 0.64), grey.mul(2.2).add(grain.z.sub(0.5).mul(0.5)).clamp(0, 1));
  c = mix(c, vec3(0.3, 0.42, 0.5), wet.mul(0.5));
  c = mix(c, vec3(0.86, 0.66, 0.34), sign.mul(0.72));
  c = mix(c, vec3(0.92, 0.97, 1), lap.mul(0.62));
  m.colorNode = c;
  m.roughnessNode = mix(float(0.78), float(0.1), wet).sub(sign.mul(0.25)).clamp(0.08, 1);
  m.metalnessNode = sign.mul(0.55);
  m.normalNode = toView(
    vec3(r.x.sub(0.5).mul(1.1).add(grain.x.sub(0.5).mul(0.6)), 1, r.y.sub(0.5).mul(-1.1).add(grain.y.sub(0.5).mul(0.6))).normalize(),
  );
  m.emissiveNode = vec3(1, 0.62, 0.22)
    .mul(sign.mul(0.26).add(vein.mul(0.3)))
    .mul(
      sin(k.t.mul(1.3).sub(d.mul(0.8)))
        .mul(0.25)
        .add(0.75),
    )
    .mul(dial.furrow.mul(0.9).add(0.35));
  lay(k, m);
  // the edge of the stone, worn round by the sea
  const rim = new THREE.CylinderGeometry(9.32, 9.8, 1.5, 96, 6, true).translate(0, -0.76, 0),
    at = rim.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)],
      q = Math.atan2(z, x),
      b = 1 + (y < -0.05 ? 0.012 * Math.sin(q * 17 + y * 5) + 0.01 * Math.sin(q * 41) : 0);
    at.setXYZ(i, x * b, y, z * b);
  }
  rim.computeVertexNormals();
  const e = new THREE.Mesh(rim, new THREE.MeshStandardMaterial({ color: '#5c6674', roughness: 0.4 }));
  e.receiveShadow = true;
  k.g.add(e);
}
/** Two broken posts of the old harness, one at each side, with rings the chains once ran through. */
function posts(k: Kit) {
  const iron = new THREE.MeshStandardNodeMaterial({ roughness: 0.55, metalness: 0.6 });
  iron.colorNode = vec3(0.2, 0.17, 0.17);
  const rock = new THREE.MeshStandardMaterial({ color: '#7d8593', roughness: 0.75, flatShading: true });
  for (const side of [-1, 1]) {
    const o = new THREE.Group(),
      body = new THREE.CylinderGeometry(0.36, 0.62, 3.1, 7, 5).translate(0, 1.45, 0),
      at = body.attributes.position;
    for (let i = 0; i < at.count; i++) {
      const y = at.getY(i);
      at.setXYZ(
        i,
        at.getX(i) * (1 + 0.1 * Math.sin(y * 5 + i)),
        y + (y > 2.9 ? 0.25 * Math.sin(i * 2.3) : 0),
        at.getZ(i) * (1 + 0.1 * Math.cos(y * 4 + i)),
      );
    }
    body.computeVertexNormals();
    const post = new THREE.Mesh(body, rock),
      ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.085, 8, 24), iron);
    ring.position.set(-side * 0.28, 2.05, 0.42);
    ring.rotation.y = side * 0.5;
    for (const h of [1.1, 2.45]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.52 - h * 0.05, 0.05, 6, 22), iron);
      band.rotation.x = Math.PI / 2;
      band.position.y = h;
      o.add(band);
    }
    o.add(post, ring);
    o.position.set(side * 8.3, -0.1, -2.9);
    o.rotation.z = side * -0.09;
    o.traverse((q) => {
      q.castShadow = q.receiveShadow = true;
    });
    k.g.add(o);
  }
}

const grow: Land['grow'] = async (k) => {
  const [night, gold] = await Promise.all([k.paint('saga-night'), k.paint('saga-gold')]),
    at = sky(k, night, gold);
  sea(k, at);
  stone(k);
  slab(k);
  posts(k);
  fangs(k);
  const tree = oak(k.t);
  k.g.add(tree.group);
  k.lush.push(tree.lush);
  const line = shine('#ffb050', dial.furrow.mul(0.5), 44, 0.16);
  line.position.set(0, 0.3, -17);
  k.g.add(line);
  lamp(k, '#ffae58', 16, -7.4, 1.8, -5.4, 13);
  lamp(k, '#ffae58', 16, 7.4, 1.8, -5.4, 13);
  let dawn = 0.22,
    dark = 0,
    cut = 0.62;
  k.live.push(() => {
    const go = (a: number, b: number, s: number) => a + (b - a) * s;
    dawn = go(dawn, 0.22 + 0.78 * border.dawn, 0.02);
    dark = go(dark, border.dark, 0.05);
    cut = go(cut, 0.62 + 0.38 * border.cut, 0.03);
    // the same dials the legend turns: whoever shows the sea sets all of them
    setDials({
      stone: 1,
      oak: 1,
      fangs: 1,
      worlds: 1.4 + 1.6 * dawn,
      day: dawn * (1 - dark),
      furrow: cut,
      storm: 0.35 * (1 - border.dawn) + 0.4 * dark,
    });
  });
  return night;
};
/** The first morning after him. */
export const MORNING: Partial<Air> = {
  sun: ['#ffd9a0', 4.6],
  sky: ['#ffc8a0', 0.6],
  ground: '#5a3a3a',
  rift: ['#ffb0a0', 3],
  kick: ['#ffc070', 5],
  fog: '#a86a58',
  warm: '#ffc070',
  glare: [0, 5, 0.75, '#ffd090'],
  mist: ['#ffc8a0', 0.2],
};
export const mezha: Land = {
  air: {
    sun: ['#d4dcff', 3.7],
    sky: ['#6a7cd0', 0.5],
    ground: '#26304e',
    rift: ['#8fc4ff', 4],
    kick: ['#ffb870', 4.8],
    fog: '#1c2a50',
    shine: 1.4,
    wet: 0.5,
    warm: '#ffb060',
    glare: [0, 5, 0.45, '#b8c8ff'],
    mist: ['#7f9cff', 0.16],
    tone: { dark: '#e2e6ff', light: '#fff4e6', punch: 1.08, rich: 1.1 },
    cast: { kind: 'net', power: 0.85, size: 3.6, tint: '#bcd4ff', below: true, floor: 0.35 },
  },
  ground: { dust: '#c4d0e6', crumbs: ['#8a93a4', '#5c6674'] },
  wound: { dark: '#141c2c', glow: '#ffb860', shine: 0.9, cool: 1, heal: 10 },
  struck: (fx, x, power) => {
    fx.fleck({ x, y: 0.2 }, Math.round(power * 14), '#dff4ff', 3.4, 7, 0.04);
    if (power > 0.7) {
      const side = Math.random() < 0.5 ? -1 : 1;
      fx.spray(side * (HALF - 1.4), 0.2, Math.round(power * 9), '#e8fbff', 3, 6, 0.7);
    }
  },
  weather: (fx, at) => {
    if (Math.random() < 0.12) fx.firefly(at + (Math.random() - 0.5) * 14);
    if (Math.random() < 0.06) fx.spray((Math.random() < 0.5 ? -1 : 1) * 8.6, 0.1, 5, '#e8fbff', 1.4, 3.6, 0.6);
  },
  grow,
};
