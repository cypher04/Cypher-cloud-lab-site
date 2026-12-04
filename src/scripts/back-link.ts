// Back link (BackLink.astro). The link points at Home; when the previous page
// was on this site, a click goes back in history instead, so the visitor
// returns to where they were (and their scroll position).

const link = document.querySelector<HTMLAnchorElement>('a[data-back]');

function cameFromThisSite(): boolean {
  if (!document.referrer || window.history.length < 2) return false;
  try {
    const from = new URL(document.referrer);
    // Same origin is not enough on GitHub Pages: other sites share it, so the
    // previous page must also sit under this site's base path.
    const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
    return from.origin === window.location.origin && (from.pathname + '/').startsWith(base);
  } catch {
    return false;
  }
}

if (link && cameFromThisSite()) {
  link.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    // history.length also counts forward entries, so there may be nothing to
    // go back to. If the page is still here shortly after, use the link.
    let left = false;
    window.addEventListener('pagehide', () => { left = true; }, { once: true });
    window.history.back();
    window.setTimeout(() => {
      if (!left) window.location.assign(link.href);
    }, 400);
  });
}
