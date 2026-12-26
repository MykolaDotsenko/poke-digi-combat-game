/** Remembers what has been worked out, so that a long count can be done one beast at a time. */
export function once<K, V>(make: (k: K) => V) {
  const known = new Map<K, V>();
  return (k: K) => {
    if (!known.has(k)) known.set(k, make(k));
    return known.get(k)!;
  };
}
