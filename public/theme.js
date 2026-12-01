// Runs before first paint (blocking, in <head>) so a saved theme never flashes.
// A file, not inline, because the CSP allows script-src 'self' only.
try {
  var t = localStorage.getItem('theme');
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
} catch (e) {}
