import * as THREE from 'three/webgpu';
import { dice } from '../lands/kit';

/**
 * The Oak on which all worlds have room, grown on the spot from a handful of numbers: roots, a twisted trunk, boughs, twigs.
 * Every point knows the middle of its branch (`core`) and when its turn comes (`born`, 0..1), so the whole tree can grow in front of the camera.
 */
export interface Oak {
  wood: THREE.BufferGeometry;
  /** where the leaves are: place, size and hour of every tuft */ tufts: {
    x: number;
    y: number;
    z: number;
    size: number;
    born: number;
    hue: number;
  }[];
  /** the middle of the trunk at a height, for whatever is wound round it */ trunk: (y: number) => { x: number; z: number; r: number };
}
type V = THREE.Vector3;
/** Metres: how high the trunk parts, and how high the crown reaches. */
export const FORK = 10.5;

export function grow(seed = 7): Oak {
  const rnd = dice(seed),
    any = (a: number, b: number) => a + (b - a) * rnd();
  const at: number[] = [],
    core: number[] = [],
    born: number[] = [],
    grain: number[] = [],
    index: number[] = [],
    tufts: Oak['tufts'] = [];
  const up = new THREE.Vector3(0, 1, 0);
  /** A tube along `line`; `flute` = how deep the strands of an old trunk are twisted into it. */
  const tube = (line: V[], radius: (u: number) => number, sides: number, t0: number, t1: number, flute = 0) => {
    const base = at.length / 3,
      n = line.length,
      side = new THREE.Vector3(),
      nor = new THREE.Vector3(),
      way = new THREE.Vector3(),
      p = new THREE.Vector3();
    let run = 0;
    way.subVectors(line[1], line[0]).normalize();
    nor.crossVectors(way, Math.abs(way.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : up).normalize();
    for (let i = 0; i < n; i++) {
      way.subVectors(line[Math.min(n - 1, i + 1)], line[Math.max(0, i - 1)]).normalize();
      nor.addScaledVector(way, -nor.dot(way)).normalize();
      side.crossVectors(way, nor);
      if (i) run += line[i].distanceTo(line[i - 1]);
      const u = i / (n - 1),
        r = radius(u),
        t = t0 + (t1 - t0) * u;
      for (let j = 0; j <= sides; j++) {
        const a = (j / sides) * Math.PI * 2,
          twist = a + run * 0.16,
          deep = flute * (0.5 * Math.cos(twist * 5) + 0.32 * Math.cos(twist * 9 + 1.7) + 0.18 * Math.cos(twist * 17 + run * 0.4)),
          k = r * (1 + deep);
        p.copy(line[i])
          .addScaledVector(nor, Math.cos(a) * k)
          .addScaledVector(side, Math.sin(a) * k);
        at.push(p.x, p.y, p.z);
        core.push(line[i].x, line[i].y, line[i].z);
        born.push(t);
        grain.push((j / sides) * Math.max(1, Math.round(r * 5)), run);
      }
      if (i)
        for (let j = 0; j < sides; j++) {
          const q = base + i * (sides + 1) + j,
            o = q - sides - 1;
          index.push(o, q, o + 1, q, q + 1, o + 1);
        }
    }
  };
  /** A line that wanders: `rise` pulls it to the light, `wild` bends it. */
  const wander = (from: V, dir: V, long: number, n: number, rise: number, wild: number) => {
    const line = [from.clone()],
      d = dir.clone().normalize(),
      bend = new THREE.Vector3();
    for (let i = 1; i <= n; i++) {
      bend.set(any(-1, 1), any(-0.8, 0.8), any(-1, 1)).multiplyScalar(wild);
      d.add(bend)
        .addScaledVector(up, rise * (i / n - 0.35))
        .normalize();
      line.push(line[i - 1].clone().addScaledVector(d, long / n));
    }
    return line;
  };
  const leaf = (p: V, size: number, t: number) =>
    tufts.push({
      x: p.x + any(-0.5, 0.5),
      y: p.y + any(-0.3, 0.6),
      z: p.z + any(-0.5, 0.5),
      size: size * any(0.75, 1.3),
      born: t,
      hue: rnd(),
    });
  const limb = (from: V, dir: V, long: number, r: number, depth: number, t0: number) => {
    const n = [11, 8, 6, 5][depth],
      line = wander(from, dir, long, n, [0.16, 0.12, 0.06, 0][depth], [0.24, 0.3, 0.36, 0.4][depth]),
      t1 = Math.min(0.94, t0 + [0.2, 0.13, 0.1, 0.07][depth]);
    tube(line, (u) => r * (1 - 0.68 * u) * (1 + 0.1 * Math.sin(u * 19 + r * 40)), [12, 8, 6, 4][depth], t0, t1, depth ? 0.05 : 0.12);
    if (depth > 1) for (let i = 2; i <= n; i++) leaf(line[i], depth > 2 ? 1.5 : 1.7, t0 + ((t1 - t0) * i) / n + 0.03);
    if (depth === 3) return;
    const kids = [6, 5, 4][depth],
      way = new THREE.Vector3(),
      out = new THREE.Vector3();
    for (let k = 0; k < kids; k++) {
      const u = 0.3 + (0.7 * (k + any(0.3, 0.9))) / kids,
        i = Math.min(n - 1, Math.floor(u * n)),
        p = line[i].clone().lerp(line[i + 1], u * n - i);
      way.subVectors(line[i + 1], line[i]).normalize();
      out.set(any(-1, 1), any(-0.35, 0.8), any(-1, 1)).normalize();
      out.addScaledVector(way, -out.dot(way)).normalize();
      limb(
        p,
        way.multiplyScalar(0.75).add(out),
        long * any(0.5, 0.68) * (1.12 - 0.4 * u),
        r * (1 - 0.6 * u) * any(0.5, 0.68),
        depth + 1,
        t0 + (t1 - t0) * u,
      );
    }
  };

  // ---- the trunk: it leans, thinks better of it, and parts ----
  const lean = (y: number) => ({ x: 0.55 * Math.sin(y * 0.3) - 0.2 * Math.sin(y * 0.71 + 1), z: 0.35 * Math.sin(y * 0.24 + 2) }),
    thick = (y: number) => 1.75 + 2.3 * Math.exp(-Math.max(0, y + 0.6) * 0.62) + 0.5 * Math.exp(-((y - FORK) ** 2) * 0.12) - 0.045 * y,
    trunk = Array.from({ length: 34 }, (_, i) => {
      const y = -1.6 + ((FORK + 2.1) * i) / 33,
        l = lean(y);
      return new THREE.Vector3(l.x, y, l.z);
    });
  tube(trunk, (u) => thick(-1.6 + (FORK + 2.1) * u) * (u > 0.94 ? 1 - (u - 0.94) * 9 : 1), 72, 0.06, 0.36, 0.13);
  const top = trunk[30];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + any(-0.2, 0.2),
      flat = i % 2 ? 0.55 : 0.95,
      low = top.clone().add(new THREE.Vector3(Math.cos(a) * 0.9, any(-2.4, 0.2), Math.sin(a) * 0.7));
    // wide to both sides, shallow towards the camera
    limb(low, new THREE.Vector3(Math.cos(a) * 1.35, flat, Math.sin(a) * 0.8), any(9.5, 12.5), any(0.8, 1.05), 0, 0.33 + i * 0.012);
  }
  limb(top.clone(), new THREE.Vector3(0.1, 1, 0), 11, 1.15, 0, 0.36);
  limb(top.clone(), new THREE.Vector3(-0.35, 1, 0.2), 10, 0.95, 0, 0.37);
  // ---- roots: over the stone and down into the water ----
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * Math.PI * 2 + any(-0.16, 0.16),
      long = any(7, 12.5),
      n = 12,
      line = Array.from({ length: n + 1 }, (_, k) => {
        const u = k / n,
          sway = 0.5 * Math.sin(u * 7 + i * 2.1) * u,
          r = 1.7 + long * u;
        return new THREE.Vector3(
          Math.cos(a + sway * 0.32) * r,
          2.5 * (1 - u) ** 2.4 + 0.75 * Math.sin(u * 8 + i) * u * (1 - u) * 2 - 1.5 * u ** 1.6 + 0.32,
          Math.sin(a + sway * 0.32) * r * 0.85,
        );
      });
    tube(line, (u) => 1.02 * (1 - u) ** 0.8 + 0.12, 11, 0.02, 0.24, 0.12);
    for (let k = 0; k < 2; k++) {
      const j = 3 + k * 3,
        p = line[j],
        d = line[j + 1].clone().sub(p).normalize(),
        o = new THREE.Vector3(-d.z, 0, d.x).multiplyScalar(k % 2 ? -0.9 : 0.9).add(d);
      tube(wander(p, o, any(3, 5), 7, -0.42, 0.22), (u) => 0.42 * (1 - u) + 0.05, 7, 0.1, 0.26, 0.06);
    }
  }
  const wood = new THREE.BufferGeometry();
  wood.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  wood.setAttribute('core', new THREE.Float32BufferAttribute(core, 3));
  wood.setAttribute('born', new THREE.Float32BufferAttribute(born, 1));
  wood.setAttribute('uv', new THREE.Float32BufferAttribute(grain, 2));
  wood.setIndex(index);
  wood.computeVertexNormals();
  // shuffled, so that a weak device can leave out the end of the list and still have a whole crown
  for (let i = tufts.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [tufts[i], tufts[j]] = [tufts[j], tufts[i]];
  }
  return { wood, tufts, trunk: (y) => ({ ...lean(y), r: thick(y) }) };
}
