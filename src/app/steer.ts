/** The nearest of these in the direction of the arrow: menus are walked by what the eye sees, not by the order on the page. */
export function nearest(all: readonly HTMLElement[], from: HTMLElement, dx: number, dy: number) {
  const mid = (e: HTMLElement) => {
      const q = (e.closest('label') ?? e).getBoundingClientRect();
      return [q.left + q.width / 2, q.top + q.height / 2];
    },
    [x, y] = mid(from);
  let best: HTMLElement | undefined,
    cost = 1e9;
  for (const e of all) {
    if (e === from) continue;
    const [ex, ey] = mid(e),
      along = (ex - x) * dx + (ey - y) * dy,
      off = Math.abs((ex - x) * dy) + Math.abs((ey - y) * dx);
    if (along > 4 && along + off * 2.2 < cost) {
      cost = along + off * 2.2;
      best = e;
    }
  }
  return best;
}
/** Which way an arrow key points; nothing for any other key. */
export const arrow = (key: string) =>
  ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] })[key] as [number, number] | undefined;
