/**
 * Everything heavy lives beside the page and is fetched only when it is needed: a fight loads two beasts and one arena,
 * no matter how many of them the game knows. The browser keeps what it has already seen.
 */
const FILES = import.meta.glob('./assets/**/*.{gz,webp}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const has = (path: string) => `./assets/${path}` in FILES;
const urlOf = (path: string) => {
  const u = FILES[`./assets/${path}`];
  if (!u) throw new Error(`No such file: ${path}`);
  return u;
};

/** How many files the current wave of loading asked for and how many have arrived. */
let asked = 0,
  done = 0;
let tell = (_done: number, _asked: number) => {};
export const onload = (f: typeof tell) => {
  tell = f;
};
async function counted<T>(job: () => Promise<T>): Promise<T> {
  asked++;
  tell(done, asked);
  // A phone loses its network for a moment now and then: two more tries before giving up.
  try {
    for (let n = 0; ; n++)
      try {
        return await job();
      } catch (e) {
        if (n > 1) throw e;
        await new Promise((r) => setTimeout(r, 500 * (n + 1) ** 2));
      }
  } finally {
    done++;
    if (done === asked) {
      tell(done, asked);
      done = asked = 0;
    } else tell(done, asked);
  }
}
export const bytes = (path: string) =>
  counted(async () => {
    const r = await fetch(urlOf(path));
    if (!r.ok) throw new Error(`${r.status} ${path}`);
    return new Uint8Array(await r.arrayBuffer());
  });
/** Runs a loader of its own kind, for pictures, with the same patience. */
export const fetched = <T>(path: string, load: (url: string) => Promise<T>) => counted(() => load(urlOf(path)));
