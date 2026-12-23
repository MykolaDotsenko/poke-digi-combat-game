// Carves the stone guardians of the temple out of the living beasts: node tools/carve.mjs http://localhost:5199/index.html#manual zivra kordrak
// Needs a running copy of the game. The arena then stands on its own and does not have to load two fighters.
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { MeshoptSimplifier } from 'meshoptimizer';
const { chromium } = createRequire(import.meta.url)('playwright'),
  [url, ...beasts] = process.argv.slice(2);
/** Triangles left of each part. They stand seven metres behind the fight. */
const SHARE = { body: 0.2, gold: 0.22, wing: 0.5 };

await MeshoptSimplifier.ready;
const b = await chromium.launch(),
  p = await b.newPage();
await p.goto(url);
await p.waitForFunction(() => window.riftfang && document.querySelector('#go'), null, { timeout: 80000 });
const json = {
    asset: { version: '2.0' },
    scene: 0,
    scenes: [{ nodes: [] }],
    nodes: [],
    meshes: [],
    accessors: [],
    bufferViews: [],
    buffers: [{}],
  },
  bin = [];
let size = 0;
const put = (a, type, componentType, count, more) => {
  const pad = (4 - (size % 4)) % 4;
  bin.push(Buffer.alloc(pad), Buffer.from(a.buffer, a.byteOffset, a.byteLength));
  size += pad;
  json.bufferViews.push({
    buffer: 0,
    byteOffset: size,
    byteLength: a.byteLength,
    ...(type === 'VEC3' ? { byteStride: componentType === 5120 ? 4 : 8 } : {}),
  });
  size += a.byteLength;
  return json.accessors.push({ bufferView: json.bufferViews.length - 1, componentType, count, type, ...more }) - 1;
};
for (const c of beasts) {
  const parts = await p.evaluate(
    async (c) =>
      (await riftfang.statue(c)).map(({ geometry: g, matrix, part }) => {
        const q = g.clone().applyMatrix4(matrix);
        return {
          part,
          pos: Array.from(q.attributes.position.array),
          nor: Array.from(q.attributes.normal.array),
          idx: q.index ? Array.from(q.index.array) : null,
        };
      }),
    c,
  );
  for (const part of ['body', 'gold', 'wing']) {
    // Points that agree in place and direction become one.
    const map = new Map(),
      pos = [],
      nor = [],
      idx = [];
    for (const g of parts.filter((q) => q.part === part))
      for (const i of g.idx ?? g.pos.keys().filter((k) => k < g.pos.length / 3)) {
        const a = g.pos.slice(i * 3, i * 3 + 3),
          n = g.nor.slice(i * 3, i * 3 + 3),
          k = [...a.map((x) => Math.round(x * 4e3)), ...n.map((x) => Math.round(x * 8))].join();
        let at = map.get(k);
        if (at === undefined) {
          at = map.size;
          map.set(k, at);
          pos.push(...a);
          nor.push(...n);
        }
        idx.push(at);
      }
    const P = new Float32Array(pos),
      A = new Float32Array(nor),
      I = new Uint32Array(idx),
      [low] = MeshoptSimplifier.simplifyWithAttributes(
        I,
        P,
        3,
        A,
        3,
        [0.4, 0.4, 0.4],
        null,
        Math.floor((I.length * SHARE[part]) / 3) * 3,
        0.03,
        part === 'body' ? ['Prune'] : [],
      ),
      [remap, n] = MeshoptSimplifier.compactMesh(low);
    const SPAN = 5,
      Q = new Int16Array(n * 4),
      N = new Int8Array(n * 4),
      lo = [32767, 32767, 32767],
      hi = [-32767, -32767, -32767];
    remap.forEach((to, from) => {
      if (to === 0xffffffff) return;
      for (let j = 0; j < 3; j++) {
        const v = Math.round((P[from * 3 + j] / SPAN) * 32767);
        Q[to * 4 + j] = v;
        lo[j] = Math.min(lo[j], v);
        hi[j] = Math.max(hi[j], v);
        N[to * 4 + j] = Math.round(A[from * 3 + j] * 127);
      }
    });
    if (n > 65535) throw new Error('too many points');
    const name = `${c}-${part}`;
    console.log(name, I.length / 3, '->', low.length / 3);
    json.meshes.push({
      name,
      primitives: [
        {
          attributes: {
            POSITION: put(Q, 'VEC3', 5122, n, { normalized: true, min: lo, max: hi }),
            NORMAL: put(N, 'VEC3', 5120, n, { normalized: true }),
          },
          indices: put(new Uint16Array(low), 'SCALAR', 5123, low.length),
        },
      ],
    });
    json.scenes[0].nodes.push(json.nodes.push({ name, mesh: json.meshes.length - 1, scale: [SPAN, SPAN, SPAN] }) - 1);
  }
}
await b.close();
const body = Buffer.concat([...bin, Buffer.alloc((4 - (size % 4)) % 4)]);
json.buffers[0].byteLength = body.length;
json.extensionsUsed = ['KHR_mesh_quantization'];
json.extensionsRequired = ['KHR_mesh_quantization'];
let text = Buffer.from(JSON.stringify(json));
text = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 32)]);
const h = Buffer.alloc(20),
  m = Buffer.alloc(8);
h.write('glTF');
h.writeUInt32LE(2, 4);
h.writeUInt32LE(28 + text.length + body.length, 8);
h.writeUInt32LE(text.length, 12);
h.write('JSON', 16);
m.writeUInt32LE(body.length, 0);
m.write('BIN\0', 4);
const out = gzipSync(Buffer.concat([h, text, m, body]), { level: 9 });
writeFileSync(new URL('../src/assets/arena/guardians.glb.gz', import.meta.url), out);
console.log(out.length, 'bytes');
