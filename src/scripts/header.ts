// Header behaviour: theme toggle and mobile menu. Both buttons ship `hidden`
// and only appear once this runs, so nothing is shown that can't work.

const root = document.documentElement;
const light = window.matchMedia('(prefers-color-scheme: light)');

function currentTheme(): 'light' | 'dark' {
  const set = root.dataset.theme;
  if (set === 'light' || set === 'dark') return set;
  return light.matches ? 'light' : 'dark';
}

const themeBtn = document.querySelector<HTMLButtonElement>('.theme-btn');
if (themeBtn) {
  const label = () =>
    themeBtn.setAttribute('aria-label', currentTheme() === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  label();
  themeBtn.hidden = false;
  themeBtn.addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try {
      localStorage.setItem('theme', next);
    } catch {
      // Private mode: the choice lasts for this page only.
    }
    label();
  });
  light.addEventListener('change', label);
}

const header = document.querySelector<HTMLElement>('.site-header');
const menuBtn = document.querySelector<HTMLButtonElement>('.menu-btn');
if (header && menuBtn) {
  const setOpen = (open: boolean) => {
    header.toggleAttribute('data-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  menuBtn.hidden = false;
  menuBtn.addEventListener('click', () => setOpen(!header.hasAttribute('data-open')));
  header.querySelectorAll('.nav a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && header.hasAttribute('data-open')) {
      setOpen(false);
      menuBtn.focus();
    }
  });
}
