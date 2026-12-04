// Case study motion (CCL-DEC-47 item 6, mockup approved 4 Dec). Two small things:
// 1. Sections fade in and rise 12 px once as they enter. The class that hides
//    them is only added here, and only when motion is allowed, so nothing is
//    ever hidden without JavaScript or for people who turn motion off.
// 2. "On this page" highlights the section being read.
// IntersectionObserver only (no scroll listeners); transform and opacity only.

const root = document.documentElement;
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

if (!reduce.matches && 'IntersectionObserver' in window) {
  const pending = [...document.querySelectorAll<HTMLElement>('.reveal')].filter(
    (el) => el.getBoundingClientRect().top > window.innerHeight,
  );
  if (pending.length) {
    root.classList.add('js-reveal');
    pending.forEach((el) => el.classList.add('is-pending'));
    const reveal = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.remove('is-pending');
          reveal.unobserve(entry.target);
        }
      },
      { rootMargin: '0px 0px -10% 0px' },
    );
    pending.forEach((el) => reveal.observe(el));
  }
}

const links = [...document.querySelectorAll<HTMLAnchorElement>('.toc a')];
if (links.length && 'IntersectionObserver' in window) {
  const spy = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        for (const a of links) {
          if (a.getAttribute('href') === `#${entry.target.id}`) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        }
      }
    },
    { rootMargin: '-30% 0px -60% 0px' },
  );
  document.querySelectorAll('.cs-sec').forEach((sec) => spy.observe(sec));
}
