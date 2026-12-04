// Back link (BackLink.astro). The link points at Home; when the previous page
// was on this site, a click goes back in history instead, so the visitor
// returns to where they were (and their scroll position).

const link = document.querySelector<HTMLAnchorElement>('a[data-back]');

function cameFromThisSite(): boolean {
  if (!document.referrer || window.history.length < 2) return false;
  try {
    return new URL(document.referrer).origin === window.location.origin;
  } catch {
    return false;
  }
}

if (link && cameFromThisSite()) {
  link.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    window.history.back();
  });
}
