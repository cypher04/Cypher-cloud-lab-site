// Reference-style architecture diagram (option D + A, 7 Dec). Draws the flow
// lines between components, puts a numbered marker on each, and wires the
// inspector. Without this script the numbered list and every component's
// details are still on the page; only the lines and markers are missing.

const SVG_NS = 'http://www.w3.org/2000/svg';
type Pt = [number, number];

interface Box {
  l: number;
  r: number;
  t: number;
  b: number;
  cx: number;
  cy: number;
}

/** Elbow path between two boxes: side to side when they don't overlap across, else top to bottom. */
function route(a: Box, b: Box): Pt[] {
  if (b.l >= a.r + 4 || a.l >= b.r + 4) {
    const right = b.l >= a.r;
    const x1 = right ? a.r : a.l;
    const x2 = right ? b.l : b.r;
    const mx = (x1 + x2) / 2;
    return a.cy === b.cy ? [[x1, a.cy], [x2, b.cy]] : [[x1, a.cy], [mx, a.cy], [mx, b.cy], [x2, b.cy]];
  }
  // Same column, far apart: go round the right-hand side so the line doesn't
  // run through the components in between.
  if (Math.abs(a.cx - b.cx) < 4 && Math.min(Math.abs(b.t - a.b), Math.abs(a.t - b.b)) > (a.b - a.t)) {
    const x = Math.max(a.r, b.r) + 28;
    return [[a.r, a.cy], [x, a.cy], [x, b.cy], [b.r, b.cy]];
  }
  const down = b.t >= a.b;
  const y1 = down ? a.b : a.t;
  const y2 = down ? b.t : b.b;
  const my = (y1 + y2) / 2;
  return a.cx === b.cx ? [[a.cx, y1], [b.cx, y2]] : [[a.cx, y1], [a.cx, my], [b.cx, my], [b.cx, y2]];
}

/** Total length of a leg. */
function span(pts: Pt[]): number {
  let l = 0;
  for (let i = 1; i < pts.length; i++) l += Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]);
  return l;
}

/** Midpoint of the longest segment: where the marker sits. */
function markerAt(pts: Pt[]): Pt {
  let best: Pt = pts[0];
  let len = -1;
  for (let i = 1; i < pts.length; i++) {
    const [x1, y1] = pts[i - 1];
    const [x2, y2] = pts[i];
    const l = Math.abs(x2 - x1) + Math.abs(y2 - y1);
    if (l > len) {
      len = l;
      best = [(x1 + x2) / 2, (y1 + y2) / 2];
    }
  }
  return best;
}

for (const fig of document.querySelectorAll<HTMLElement>('[data-ref]')) {
  const canvas = fig.querySelector<HTMLElement>('.ref-canvas');
  const svg = fig.querySelector<SVGSVGElement>('.ref-lines');
  const marks = fig.querySelector<HTMLElement>('.ref-marks');
  const nodes = [...fig.querySelectorAll<HTMLButtonElement>('.rnode[data-n]')];
  const items = [...fig.querySelectorAll<HTMLElement>('.insp-item')];
  const steps = [...fig.querySelectorAll<HTMLLIElement>('.flows li')];
  if (!canvas || !svg || !marks) continue;
  fig.classList.add('ref-js');

  // Inspector: one component at a time.
  const select = (id: string) => {
    for (const n of nodes) n.setAttribute('aria-pressed', String(n.dataset.n === id));
    for (const it of items) it.classList.toggle('is-on', it.dataset.for === id);
  };
  for (const n of nodes) n.addEventListener('click', () => select(n.dataset.n ?? ''));

  // Flows: select a number to light up that flow; select it again to clear.
  let current: string | null = null;
  const pick = (f: string) => {
    current = current === f ? null : f;
    fig.classList.toggle('has-flow', current !== null);
    fig.querySelectorAll<HTMLElement | SVGElement>('[data-f]').forEach((el) => el.classList.toggle('is-on', el.dataset.f === current));
    fig.querySelectorAll<HTMLButtonElement>('.ref-mark, .flow-btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.f === current)));
  };
  // Each list entry becomes a native toggle button, kept in step with its marker.
  for (const li of steps) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'flow-btn';
    btn.dataset.f = li.dataset.f;
    btn.setAttribute('aria-pressed', 'false');
    btn.append(...li.childNodes);
    li.append(btn);
    btn.addEventListener('click', () => pick(li.dataset.f ?? ''));
  }

  const byId = new Map(nodes.map((n) => [n.dataset.n, n]));
  const draw = () => {
    const c = canvas.getBoundingClientRect();
    const box = (id: string | undefined): Box | null => {
      const icon = id ? byId.get(id)?.querySelector('.rni') : null;
      if (!icon) return null;
      const r = icon.getBoundingClientRect();
      const l = r.left - c.left - 6;
      const t = r.top - c.top - 6;
      return { l, r: l + r.width + 12, t, b: t + r.height + 12, cx: l + r.width / 2 + 6, cy: t + r.height / 2 + 6 };
    };
    svg.setAttribute('viewBox', `0 0 ${c.width} ${c.height}`);
    svg.setAttribute('width', String(c.width));
    svg.setAttribute('height', String(c.height));
    svg.innerHTML =
      '<defs><marker id="ref-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z"/></marker></defs>';
    marks.textContent = '';
    // Markers that would land on top of one another (e.g. a request and its
    // reply between the same two components) are nudged apart.
    const placed: Pt[] = [];
    for (const li of steps) {
      const stops = [li.dataset.from, li.dataset.via, li.dataset.to].filter(Boolean).map(box);
      if (stops.some((s) => !s) || stops.length < 2) continue;
      const legs = stops.slice(1).map((s, i) => route(stops[i]!, s!));
      const g = document.createElementNS(SVG_NS, 'g');
      g.setAttribute('class', 'ref-flow');
      g.dataset.f = li.dataset.f;
      legs.forEach((pts, i) => {
        const p = document.createElementNS(SVG_NS, 'path');
        p.setAttribute('d', 'M' + pts.map((q) => q.join(' ')).join(' L'));
        if (i === legs.length - 1) p.setAttribute('marker-end', 'url(#ref-ah)');
        g.append(p);
      });
      let [mx, my] = markerAt(legs.reduce((a, b) => (span(b) > span(a) ? b : a)));
      // A placed marker can block at most two 30px steps, so 2 * placed.length + 1 steps always reach a free spot.
      for (let tries = 0; tries <= 2 * placed.length && placed.some(([x, y]) => Math.abs(x - mx) < 28 && Math.abs(y - my) < 28); tries++) {
        my += 30;
      }
      placed.push([mx, my]);
      if (li.dataset.label) {
        const t = document.createElementNS(SVG_NS, 'text');
        t.setAttribute('x', String(mx));
        t.setAttribute('y', String(my - 20));
        t.setAttribute('text-anchor', 'middle');
        t.textContent = li.dataset.label;
        g.append(t);
      }
      svg.append(g);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ref-mark';
      b.dataset.f = li.dataset.f;
      b.textContent = li.dataset.f ?? '';
      b.setAttribute('aria-label', `Flow ${li.dataset.f}: ${li.querySelector('p')?.textContent?.replace(/^Step \d+: /, '') ?? ''}`);
      b.setAttribute('aria-pressed', String(li.dataset.f === current));
      b.style.left = `${mx}px`;
      b.style.top = `${my}px`;
      b.addEventListener('click', () => pick(li.dataset.f ?? ''));
      marks.append(b);
    }
    if (current) {
      const f = current;
      current = null;
      pick(f);
    }
  };

  draw();
  if ('ResizeObserver' in window) new ResizeObserver(() => draw()).observe(canvas);
  document.fonts?.ready.then(draw);
}
