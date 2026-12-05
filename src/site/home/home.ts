/**
 * Home: draws the dotted threads between works in neighbouring rooms. A thread leaves the end
 * of the first work's title as a leader, crosses its room's border, runs down the gap between
 * the rooms and enters the next room at the partner's title. Coordinates snap to the 2px bit
 * grid. It is redrawn whenever either end or the wall changes size (fonts arriving, a room
 * widening under the pointer). Lighting an end is CSS (:has); this only measures and draws.
 */
const rooms = document.querySelector<HTMLElement>('.tp-rooms');
const svg = rooms?.querySelector<SVGSVGElement>('.tp-threads');

if (rooms && svg) {
  const NS = 'http://www.w3.org/2000/svg';
  const ids = (svg.dataset.threads ?? '').split(' ').filter(Boolean);
  const ends = ids.map((id) => [...rooms.querySelectorAll<HTMLElement>(`[data-end="${id}"]`)] as const);
  const snap = (v: number) => Math.round(v / 2) * 2;
  const el = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
    return n;
  };

  /** the middle of a title's first line, and where its text ends on that line */
  const firstLine = (item: HTMLElement) => {
    const text = item.querySelector<HTMLElement>('.tp-t-text') ?? item.querySelector<HTMLElement>('.tp-t')!;
    const r = text.getClientRects()[0] ?? text.getBoundingClientRect();
    return { mid: (r.top + r.bottom) / 2, right: r.right };
  };

  const draw = () => {
    if (getComputedStyle(svg).display === 'none') return;
    const box = rooms.getBoundingClientRect();
    const g: SVGGElement[] = [];
    ids.forEach((id, k) => {
      const [a, b] = ends[k];
      if (!a || !b) return;
      const roomA = a.closest('.tp-room')!.getBoundingClientRect();
      const roomB = b.closest('.tp-room')!.getBoundingClientRect();
      // left to right, whichever end comes first in the DOM
      const [l, r, rl, rr] = roomA.left < roomB.left ? [a, b, roomA, roomB] : [b, a, roomB, roomA];
      const L = firstLine(l);
      const R = firstLine(r);
      const x0 = snap(L.right - box.left + 10);
      const y0 = snap(L.mid - box.top);
      const xg = snap((rl.right + rr.left) / 2 - box.left);
      const y1 = snap(R.mid - box.top);
      const x1 = snap(r.getBoundingClientRect().left - box.left - 10);
      const group = el('g', { 'data-t': id });
      group.append(
        el('path', { class: 'tp-thread', d: `M${x0} ${y0}H${xg}V${y1}H${x1}` }),
        el('rect', { class: 'tp-thread-end', x: x0 - 2, y: y0 - 2, width: 4, height: 4 }),
        el('rect', { class: 'tp-thread-end', x: x1 - 2, y: y1 - 2, width: 4, height: 4 }),
      );
      g.push(group);
    });
    svg.replaceChildren(...g);
  };

  let queued = 0;
  const later = () => {
    if (queued) return;
    queued = requestAnimationFrame(() => {
      queued = 0;
      draw();
    });
  };
  const watch = new ResizeObserver(draw);
  watch.observe(rooms);
  ends.flat().forEach((e) => watch.observe(e));
  rooms.addEventListener('transitionend', later);
  document.fonts?.ready.then(later);
  draw();
}
