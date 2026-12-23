// Makes packed models smaller without losing a bit of them: node tools/pack.mjs src/assets/models/*.glb.gz src/assets/arena/*.glb.gz
// 1. Triangles and points are put in the order in which the graphics card meets them, so neighbours in the file are neighbours on the body.
// 2. Every list is written as differences between neighbours, high and low bytes apart, the way PNG does it; gzip then finds far more to save.
// src/render/unpack.ts turns the differences back. Running it twice changes nothing. Run it after tools/lighten.mjs.
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync, deflateSync } from 'node:zlib';
import { MeshoptEncoder } from 'meshoptimizer';

await MeshoptEncoder.ready;
const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 },
  WIDTH = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 },
  WHOLE = { 1: Uint8Array, 2: Uint16Array, 4: Uint32Array };

/** Differences between neighbours, signs folded in, bytes of the same weight together. */
function differences(raw, width, parts) {
  const T = WHOLE[width],
    a = new T(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)),
    n = a.length / parts,
    out = Buffer.alloc(raw.length),
    bits = width * 8,
    one = new T(1);
  for (let c = 0, k = 0; c < parts; c++) {
    let was = 0;
    for (let i = 0; i < n; i++, k++) {
      one[0] = a[i * parts + c] - was;
      was = a[i * parts + c];
      const v = one[0],
        high = Math.floor(v / 2 ** (bits - 1));
      one[0] = high ? ~(v << 1) : v << 1;
      for (let b = 0; b < width; b++) out[b * a.length + k] = Math.floor(one[0] / 256 ** b) % 256;
    }
  }
  return out;
}
/** Triangles that mostly bring in the next new point: how far each index lies below the first unused one. */
function newest(raw, width) {
  const a = new WHOLE[width](raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)),
    out = Buffer.alloc(raw.length);
  let next = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] > next) return null;
    const v = next - a[i];
    if (!v) next++;
    for (let b = 0; b < width; b++) out[b * a.length + i] = Math.floor(v / 256 ** b) % 256;
  }
  return out;
}

for (const file of process.argv.slice(2)) {
  const glb = gunzipSync(readFileSync(file)),
    jl = glb.readUInt32LE(12),
    json = JSON.parse(glb.toString('utf8', 20, 20 + jl)),
    bin = Buffer.from(glb.subarray(28 + jl));
  if (json.bufferViews.some((v) => v.extras?.f)) {
    console.log(file, 'has been here already');
    continue;
  }
  const users = new Map(),
    slice = (i) => {
      const a = json.accessors[i],
        v = json.bufferViews[a.bufferView],
        w = v.byteStride ?? WIDTH[a.componentType] * SIZE[a.type];
      if (a.byteOffset || v.byteLength > a.count * w + 3) throw new Error('interleaved lists are not supported');
      return { a, w, raw: bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + a.count * w) };
    };
  const prims = json.meshes.flatMap((m) => m.primitives);
  // Twins (feathers, eyes) share one list of triangles, so their points must move together.
  const twins = new Map();
  for (const p of prims) {
    if (p.indices !== undefined) twins.set(p.indices, [...(twins.get(p.indices) ?? []), p]);
    for (const i of new Set(Object.values(p.attributes))) users.set(i, (users.get(i) ?? new Set()).add(p.indices));
  }
  for (const [indices, group] of twins) {
    const attributes = [...new Set(group.flatMap((p) => Object.values(p.attributes)))],
      count = json.accessors[attributes[0]].count,
      lods = [...new Set(group.flatMap((p) => p.extras?.lods ?? []))];
    if (group.some((p) => p.targets) || attributes.some((i) => users.get(i).size > 1 || json.accessors[i].count !== count)) continue;
    const lists = [indices, ...lods].map((i) => {
      const { a, raw } = slice(i),
        T = WHOLE[WIDTH[a.componentType]];
      return { raw, T, idx: Uint32Array.from(new T(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))) };
    });
    const [remap] = MeshoptEncoder.reorderMesh(lists[0].idx, true, false),
      to = new Uint32Array(count);
    let last = 0;
    for (let i = 0; i < count; i++) if (i < remap.length && remap[i] !== 0xffffffff) last = Math.max(last, remap[i] + 1);
    for (let i = 0; i < count; i++) to[i] = i < remap.length && remap[i] !== 0xffffffff ? remap[i] : last++;
    for (const i of attributes) {
      const { w, raw } = slice(i),
        was = Buffer.from(raw);
      for (let k = 0; k < count; k++) was.copy(raw, to[k] * w, k * w, k * w + w);
    }
    lists.forEach((l, n) => {
      if (n) {
        // A lighter list keeps the points where they are; only its triangles change places.
        const own = Uint32Array.from(l.idx, (i) => to[i]),
          copy = own.slice(),
          [re] = MeshoptEncoder.reorderMesh(copy, true, false),
          back = new Uint32Array(count);
        for (let i = 0; i < re.length; i++) if (re[i] !== 0xffffffff) back[re[i]] = i;
        l.idx = copy.map((i) => back[i]);
      }
      Buffer.from(l.T.from(l.idx).buffer).copy(l.raw);
    });
  }
  const seen = new Set();
  json.accessors.forEach((a, i) => {
    if (a.bufferView === undefined || seen.has(a.bufferView)) return;
    seen.add(a.bufferView);
    const { raw, w } = slice(i),
      width = WIDTH[a.componentType],
      parts = w / width,
      size = (b) => deflateSync(b, { level: 9 }).length;
    const ways = [
      [null, raw],
      ['d', differences(raw, width, parts)],
      ['n', parts === 1 && width > 1 ? newest(raw, width) : null],
    ].filter((w) => w[1]);
    const [f, best] = ways.map((w) => [...w, size(w[1])]).sort((x, y) => x[2] - y[2])[0];
    if (!f) return;
    best.copy(raw);
    json.bufferViews[a.bufferView].extras = { f, w: width, n: parts, l: raw.length };
  });
  let text = Buffer.from(JSON.stringify(json));
  text = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 32)]);
  const head = Buffer.from(glb.subarray(0, 20)),
    mid = Buffer.alloc(8);
  head.writeUInt32LE(28 + text.length + bin.length, 8);
  head.writeUInt32LE(text.length, 12);
  mid.writeUInt32LE(bin.length, 0);
  mid.write('BIN\0', 4);
  const out = gzipSync(Buffer.concat([head, text, mid, bin]), { level: 9 });
  console.log(file.split('/').pop(), readFileSync(file).length, '->', out.length);
  if (!process.env.DRY) writeFileSync(file, out);
}
