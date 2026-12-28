import { gunzipSync } from 'node:zlib';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/** The shape of the code itself: what keeps it easy to grow by dozens of beasts and arenas. */

const SRC = resolve(__dirname, '../src');
const files = (readdirSync(SRC, { recursive: true }) as string[]).filter((f) => f.endsWith('.ts')).map((f) => resolve(SRC, f)),
  text = new Map(files.map((f) => [f, readFileSync(f, 'utf8')]));
const name = (f: string) => relative(SRC, f);

/** Files whose code a file runs; types alone do not count. */
function needs(f: string) {
  const out = new Set<string>(),
    s = text.get(f)!;
  for (const [, what, from] of s.matchAll(/^(?:import|export)\s+([^;'"]*?)\s*(?:from\s+)?'(\.[^']+)'/gm)) {
    if (what.startsWith('type ')) continue;
    const names = what.match(/^\{([^}]*)\}$/)?.[1];
    if (names?.trim() && names.split(',').every((n) => !n.trim() || n.trim().startsWith('type '))) continue;
    const at = resolve(dirname(f), from);
    for (const x of [`${at}.ts`, `${at}/index.ts`]) if (text.has(x)) out.add(x);
  }
  for (const [, glob] of s.matchAll(/import\.meta\.glob\(\s*'([^']+)'/g)) {
    const like = new RegExp(`^${resolve(dirname(f), glob).replace(/[.]/g, '\\.').replace(/\*/g, '[^/]*')}$`);
    for (const x of files) if (x !== f && like.test(x)) out.add(x);
  }
  return [...out];
}

describe('Shape of the code', () => {
  it('has no files that import each other in a circle', () => {
    const state = new Map<string, 'open' | 'done'>(),
      path: string[] = [],
      circles: string[] = [];
    const visit = (f: string) => {
      if (state.get(f) === 'done') return;
      if (state.get(f) === 'open') {
        circles.push([...path.slice(path.indexOf(f)), f].map(name).join(' → '));
        return;
      }
      state.set(f, 'open');
      path.push(f);
      needs(f).forEach(visit);
      path.pop();
      state.set(f, 'done');
    };
    files.forEach(visit);
    expect(circles).toEqual([]);
    expect(files.flatMap(needs).length).toBeGreaterThan(200); // the search itself still sees the imports
  });
  it('keeps the rules apart from the picture, the sound and the page', () => {
    const bad = files
      .filter((f) => name(f).startsWith('sim/'))
      .flatMap((f) => needs(f).filter((x) => /^(render|audio|ui|app)\//.test(name(x))));
    expect(bad.map(name)).toEqual([]);
    for (const f of files)
      if (name(f).startsWith('sim/')) expect(text.get(f), name(f)).not.toMatch(/\b(document|window|performance|Math\.random)\b/);
  });
  it('lets no file grow beyond what one can read in one go', () => {
    // tables of poses are data and may be longer
    const long = files.filter((f) => !name(f).endsWith('poses.ts') && text.get(f)!.split('\n').length > 520);
    expect(long.map(name)).toEqual([]);
  });
  it('has a portrait of every beast and a picture of every arena for the menus', () => {
    const seen = (dir: string) => readdirSync(resolve(SRC, 'assets', dir)).map((f) => f.replace('.webp', '')),
      folders = readdirSync(resolve(SRC, 'cast'), { withFileTypes: true }).filter((d) => d.isDirectory());
    expect(seen('faces').sort()).toEqual(folders.map((d) => d.name).sort()); // tools/faces.mjs
    expect(seen('moods')).toEqual(seen('faces'));
    // the large ones of the pages before and after a fight, one sheet per stage
    expect(seen('busts').sort()).toEqual(folders.flatMap((d) => [0, 1, 2, 3].map((n) => `${d.name}-${n}`)).sort());
    const lands = readdirSync(resolve(SRC, 'render/lands')).filter((f) => !/^(index|kit)\.ts$/.test(f));
    expect(seen('places').sort()).toEqual(lands.map((f) => f.replace('.ts', '')).sort());
  });
  it('has a lighter version of every body for weak devices (tools/lighten.mjs)', () => {
    const dir = 'src/assets/models';
    for (const f of readdirSync(dir).filter((n) => n.endsWith('.glb.gz'))) {
      const glb = gunzipSync(readFileSync(`${dir}/${f}`)),
        json = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
      const lists = json.meshes.some((m: { primitives: { extras?: { lods?: unknown } }[] }) => m.primitives.some((p) => p.extras?.lods));
      expect(lists, f).toBe(true);
    }
  });
});
