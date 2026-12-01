// Projects page filter: chips are real toggle buttons (aria-pressed); the
// result count is announced through a polite status region.

const chips = [...document.querySelectorAll<HTMLButtonElement>('.filters .chip')];
const cards = [...document.querySelectorAll<HTMLElement>('#results > li')];
const status = document.getElementById('result-count');
const filters = document.querySelector<HTMLElement>('.filters');

function apply(key: string, label: string) {
  let shown = 0;
  for (const card of cards) {
    const match = key === 'all' || (card.dataset.services ?? '').split(' ').includes(key);
    card.hidden = !match;
    if (match) shown += 1;
  }
  for (const chip of chips) chip.setAttribute('aria-pressed', String(chip.dataset.f === key));
  if (status) {
    const noun = shown === 1 ? 'project' : 'projects';
    status.textContent = key === 'all' ? `Showing ${shown} ${noun}` : `Showing ${shown} ${noun} using ${label}`;
  }
}

if (filters && chips.length) {
  filters.hidden = false;
  document.getElementById('filter-label')?.removeAttribute('hidden');
  for (const chip of chips) {
    chip.addEventListener('click', () => apply(chip.dataset.f ?? 'all', chip.dataset.label ?? ''));
  }
}
