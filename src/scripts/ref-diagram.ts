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

/** Midpoint of the longest segment: where the marker sits. Also says which way that segment runs. */
function markerAt(pts: Pt[]): { at: Pt; vertical: boolean; room: number } {
  let best: Pt = pts[0];
  let len = -1;
  let vertical = true;
  for (let i = 1; i < pts.length; i++) {
    const [x1, y1] = pts[i - 1];
    const [x2, y2] = pts[i];
    const l = Math.abs(x2 - x1) + Math.abs(y2 - y1);
    if (l > len) {
      len = l;
      best = [(x1 + x2) / 2, (y1 + y2) / 2];
      vertical = x1 === x2;
    }
  }
  return { at: best, vertical, room: len / 2 - 18 };
}

let figIndex = 0;
for (const fig of document.querySelectorAll<HTMLElement>('[data-ref]')) {
  const figId = ++figIndex;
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
    fig.querySelectorAll<HTMLButtonElement>('.ref-mark, .flow-btn, .cpop-step').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.f === current)));
  };

  // Component pop-up (CCL-TASK-63): selecting a component opens a small box
  // beside it with its role (a sheet from the bottom on phones). Not a modal:
  // focus stays on the component; Esc, the close button or a click elsewhere
  // closes it. The inspector keeps the build details.
  const wrap = fig.querySelector<HTMLElement>('.ref-wrap');
  const stage = fig.querySelector<HTMLElement>('.ref-stage');
  const pop = fig.querySelector<HTMLElement>('.cpop');
  // The pop-up announces the component, so the inspector stops announcing too.
  fig.querySelector('.inspector')?.removeAttribute('aria-live');
  let openFor: HTMLButtonElement | null = null;
  const phone = () => !matchMedia('(min-width: 720px)').matches;
  const close = (refocus = false) => {
    if (!pop || !openFor) return;
    pop.classList.remove('is-open');
    pop.hidden = true;
    if (refocus) openFor.focus();
    openFor = null;
  };
  const place = (btn: HTMLButtonElement) => {
    if (!pop || !wrap || !stage) return;
    if (phone()) {
      pop.dataset.side = 'sheet';
      pop.style.left = pop.style.top = '';
      return;
    }
    const w = wrap.getBoundingClientRect();
    const b = btn.getBoundingClientRect();
    const gap = 14;
    const pw = pop.offsetWidth;
    const ph = pop.offsetHeight;
    const right = b.right - w.left + gap;
    const side = right + pw <= w.width - 8 ? 'right' : 'left';
    pop.dataset.side = side;
    pop.style.left = `${side === 'right' ? right : Math.max(8, b.left - w.left - gap - pw)}px`;
    const top = Math.max(8, Math.min(b.top - w.top - 8, stage.offsetHeight - ph - 8));
    pop.style.top = `${top}px`;
    pop.style.setProperty('--tip-y', `${Math.max(14, Math.min(b.top - w.top + 24 - top, ph - 20))}px`);
  };
  const open = (btn: HTMLButtonElement) => {
    const tpl = fig.querySelector<HTMLTemplateElement>(`template[data-pop="${btn.dataset.n}"]`);
    if (!pop || !tpl) return;
    pop.replaceChildren(tpl.content.cloneNode(true));
    pop.setAttribute('aria-label', btn.querySelector('b')?.textContent ?? '');
    for (const s of pop.querySelectorAll<HTMLButtonElement>('.cpop-step')) {
      s.setAttribute('aria-pressed', String(s.dataset.f === current));
      s.addEventListener('click', () => pick(s.dataset.f ?? ''));
    }
    pop.querySelector('.cpop-x')?.addEventListener('click', () => close(true));
    openFor = btn;
    pop.classList.remove('is-open');
    pop.hidden = false;
    place(btn);
    requestAnimationFrame(() => pop.classList.add('is-open'));
  };
  if (pop) {
    for (const n of nodes) n.addEventListener('click', () => (openFor === n ? close() : open(n)));
    fig.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && openFor) close(true);
    });
    document.addEventListener('pointerdown', (e) => {
      const t = e.target as Element;
      if (openFor && !pop.contains(t) && !t.closest('.rnode, .ref-mark, .flow-btn')) close();
    });
    addEventListener('resize', () => openFor && place(openFor));
    stage?.addEventListener('scroll', () => openFor && place(openFor), { passive: true });
  }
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
    // Lines pass behind text: a mask cuts a gap in every line where it would
    // cross a component name, its detail line or a zone label.
    const pad = 3;
    const rect = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { l: r.left - c.left, t: r.top - c.top, r: r.right - c.left, b: r.bottom - c.top };
    };
    // Measure the text itself, line by line: label elements can be stretched
    // by the grid, so their own boxes are far bigger than the words in them.
    const range = document.createRange();
    const textRects = [...canvas.querySelectorAll('.rnode b, .rnode small, .zl, .ref-note')].flatMap((el) => {
      range.selectNodeContents(el);
      return [...range.getClientRects()].map((r) => ({ l: r.left - c.left, t: r.top - c.top, r: r.right - c.left, b: r.bottom - c.top }));
    }).filter((r) => r.r > r.l && r.b > r.t);
    const maskId = `ref-mask-${figId}`;
    svg.innerHTML += `<defs><mask id="${maskId}" maskUnits="userSpaceOnUse" x="0" y="0" width="${c.width}" height="${c.height}"><rect x="0" y="0" width="${c.width}" height="${c.height}" fill="#fff"/>${textRects
      .map((r) => `<rect x="${r.l - pad}" y="${r.t - pad}" width="${r.r - r.l + 2 * pad}" height="${r.b - r.t + 2 * pad}" rx="3" fill="#000"/>`)
      .join('')}</mask></defs>`;

    // First pass: lines and markers. Markers that would land on top of one
    // another (e.g. a request and its reply between the same two components)
    // are nudged apart.
    const placed: Pt[] = [];
    const drawn: { li: HTMLLIElement; g: SVGGElement; at: Pt }[] = [];
    for (const li of steps) {
      const stops = [li.dataset.from, li.dataset.via, li.dataset.to].filter(Boolean).map(box);
      if (stops.some((s) => !s) || stops.length < 2) continue;
      const legs = stops.slice(1).map((s, i) => route(stops[i]!, s!));
      const g = document.createElementNS(SVG_NS, 'g');
      g.setAttribute('class', 'ref-flow');
      g.dataset.f = li.dataset.f;
      const lines = document.createElementNS(SVG_NS, 'g');
      lines.setAttribute('mask', `url(#${maskId})`);
      legs.forEach((pts, i) => {
        const p = document.createElementNS(SVG_NS, 'path');
        p.setAttribute('d', 'M' + pts.map((q) => q.join(' ')).join(' L'));
        if (i === legs.length - 1) p.setAttribute('marker-end', 'url(#ref-ah)');
        lines.append(p);
      });
      g.append(lines);
      const m = markerAt(legs.reduce((a, b) => (span(b) > span(a) ? b : a)));
      // Slide the marker along its line until it covers no text and no other
      // marker. Try the longest segment first (midpoint outwards, ends
      // included), then every other segment of the route.
      const hitsMarker = (x: number, y: number) => placed.some(([px, py]) => Math.abs(px - x) < 28 && Math.abs(py - y) < 28);
      const hitsText = (x: number, y: number) => textRects.some((r) => x + 16 > r.l && x - 16 < r.r && y + 16 > r.t && y - 16 < r.b);
      const spots: Pt[] = [];
      const along = (mid: Pt, vertical: boolean, room: number) => {
        // Too short to hold a marker clear of the icons at its ends: skip it.
        if (room < 0) return;
        const ds = [0];
        for (let d = 10; d < room; d += 10) ds.push(d, -d);
        if (room > 0) ds.push(room, -room);
        for (const d of ds) spots.push(vertical ? [mid[0], mid[1] + d] : [mid[0] + d, mid[1]]);
      };
      along(m.at, m.vertical, m.room);
      for (const pts of legs) {
        for (let i = 1; i < pts.length; i++) {
          const [x1, y1] = pts[i - 1];
          const [x2, y2] = pts[i];
          along([(x1 + x2) / 2, (y1 + y2) / 2], x1 === x2, (Math.abs(x2 - x1) + Math.abs(y2 - y1)) / 2 - 18);
        }
      }
      let [mx, my] =
        spots.find(([x, y]) => !hitsMarker(x, y) && !hitsText(x, y)) ??
        spots.find(([x, y]) => !hitsMarker(x, y)) ??
        m.at;
      // Last resort: a placed marker can block at most two 30px steps, so
      // 2 * placed.length + 1 steps always reach a spot clear of markers.
      for (let tries = 0; tries <= 2 * placed.length && hitsMarker(mx, my); tries++) my += 30;
      placed.push([mx, my]);
      svg.append(g);
      drawn.push({ li, g, at: [mx, my] });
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

    // Second pass: line labels go beside their marker, on the first side that
    // touches no component, zone label, marker or earlier label.
    const blocked = [
      ...[...canvas.querySelectorAll('.rni')].map(rect),
      ...textRects,
      ...placed.map(([x, y]) => ({ l: x - 17, t: y - 17, r: x + 17, b: y + 17 })),
      // Zone and component borders, so a label never sits across a box edge
      // (a component shows its border when it is selected).
      ...[...canvas.querySelectorAll('.ref-rg, .ref-vnet, .ref-sub, .ref-svc, .rnode')].flatMap((el) => {
        const z = rect(el);
        return [
          { l: z.l - 1, t: z.t, r: z.l + 2, b: z.b },
          { l: z.r - 2, t: z.t, r: z.r + 1, b: z.b },
          { l: z.l, t: z.t - 1, r: z.r, b: z.t + 2 },
          { l: z.l, t: z.b - 2, r: z.r, b: z.b + 1 },
        ];
      }),
      // The lines themselves, so a label never sits across one.
      ...[...svg.querySelectorAll<SVGPathElement>('.ref-flow path')].flatMap((p) => {
        const pts = (p.getAttribute('d') ?? '').replace(/^M/, '').split(' L').map((q) => q.split(' ').map(Number));
        return pts.slice(1).map((q, i) => {
          const [x1, y1] = pts[i];
          const [x2, y2] = q;
          return { l: Math.min(x1, x2) - 1, t: Math.min(y1, y2) - 1, r: Math.max(x1, x2) + 1, b: Math.max(y1, y2) + 1 };
        });
      }),
    ];
    const hits = (a: { l: number; t: number; r: number; b: number }) =>
      a.l < 0 || a.t < -16 || a.r > c.width || a.b > c.height + 16 || blocked.some((o) => a.l < o.r && a.r > o.l && a.t < o.b && a.b > o.t);
    for (const { li, g, at } of drawn) {
      const label = li.dataset.label;
      if (!label) continue;
      const t = document.createElementNS(SVG_NS, 'text');
      t.textContent = label;
      g.append(t);
      const w = t.getComputedTextLength() || label.length * 6.6;
      const h = 13;
      const [mx, my] = at;
      const spots: [number, number, 'start' | 'middle' | 'end'][] = [
        [mx + 20, my + 4, 'start'],
        [mx - 20, my + 4, 'end'],
        [mx, my - 22, 'middle'],
        [mx, my + 30, 'middle'],
        [mx - 20, my - 12, 'end'],
        [mx - 20, my + 20, 'end'],
        [mx + 20, my - 12, 'start'],
        [mx + 20, my + 20, 'start'],
        [mx - 6, my - 22, 'end'],
        [mx + 6, my - 22, 'start'],
        [mx - 6, my + 30, 'end'],
        [mx + 6, my + 30, 'start'],
        [mx - 12, my + 46, 'end'],
        [mx - 12, my - 34, 'end'],
        [mx + 12, my + 46, 'start'],
        [mx + 12, my - 34, 'start'],
        [mx - 12, my + 60, 'end'],
        [mx - 12, my - 48, 'end'],
      ];
      const box = ([x, y, a]: (typeof spots)[number]) => {
        const l = a === 'start' ? x : a === 'end' ? x - w : x - w / 2;
        return { l: l - 2, t: y - h + 2, r: l + w + 2, b: y + 4 };
      };
      // No free side: take the one that covers the least.
      const overlap = (a: { l: number; t: number; r: number; b: number }) =>
        (a.l < 0 || a.r > c.width ? 1e6 : 0) +
        blocked.reduce((sum, o) => sum + Math.max(0, Math.min(a.r, o.r) - Math.max(a.l, o.l)) * Math.max(0, Math.min(a.b, o.b) - Math.max(a.t, o.t)), 0);
      const spot =
        spots.find((s) => !hits(box(s))) ?? spots.reduce((a, b) => (overlap(box(b)) < overlap(box(a)) ? b : a));
      t.setAttribute('x', String(spot[0]));
      t.setAttribute('y', String(spot[1]));
      t.setAttribute('text-anchor', spot[2]);
      blocked.push(box(spot));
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
