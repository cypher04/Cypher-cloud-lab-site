// Clickable architecture diagram (approved case study mockup, 4 Dec 13:03).
// Without this script every component's text is listed under the diagram.
// With it: selecting a component shows only its text, and the zoom buttons
// scale the diagram (CSS zoom, so the stage scrolls when it gets bigger).

const STEPS = [0.75, 0.9, 1, 1.15, 1.3, 1.5];

for (const fig of document.querySelectorAll<HTMLElement>('[data-arch]')) {
  const nodes = [...fig.querySelectorAll<HTMLButtonElement>('.node[data-n]')];
  const items = [...fig.querySelectorAll<HTMLElement>('.explain-item')];
  const arch = fig.querySelector<HTMLElement>('.arch');
  if (!nodes.length || !arch) continue;

  fig.classList.add('arch-js');

  const select = (id: string) => {
    for (const n of nodes) n.setAttribute('aria-pressed', String(n.dataset.n === id));
    for (const it of items) it.classList.toggle('is-on', it.dataset.for === id);
  };
  for (const n of nodes) n.addEventListener('click', () => select(n.dataset.n ?? ''));

  const zoom = fig.querySelector<HTMLElement>('.zoom');
  const hint = fig.nextElementSibling;
  if (zoom && 'zoom' in arch.style) {
    let step = STEPS.indexOf(1);
    const apply = () => {
      arch.style.zoom = String(STEPS[step]);
      zoom.querySelector<HTMLButtonElement>('[data-zoom="-1"]')!.disabled = step === 0;
      zoom.querySelector<HTMLButtonElement>('[data-zoom="1"]')!.disabled = step === STEPS.length - 1;
    };
    zoom.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-zoom]');
      if (!btn) return;
      const d = Number(btn.dataset.zoom);
      step = d === 0 ? STEPS.indexOf(1) : Math.min(STEPS.length - 1, Math.max(0, step + d));
      apply();
    });
    zoom.hidden = false;
    apply();
  }
  if (hint?.classList.contains('hint')) (hint as HTMLElement).hidden = false;
}
