# Astro inlines small scripts, which the CSP blocks

- **Area:** Build, security
- **Tags:** `astro`, `csp`, `fonts`
- **Last checked:** 2026-12-01

## The gotcha
Astro inlines a processed `<script>` as `<script type="module">…</script>` when it's small (under Vite's `assetsInlineLimit`). Our CSP meta tag allows `script-src 'self'` only, so the browser silently blocks inline scripts: the theme toggle, mobile menu and project filter would do nothing.

## Do this
- Keep `vite: { build: { assetsInlineLimit: 0 } }` in `astro.config.mjs`. After a build, `grep -o '<script[^>]*>' dist/index.html` must show only `src=` scripts.
- Code that must run before first paint (the saved theme) lives in `public/theme.js`, loaded with `<script is:inline src=…>` in `<head>`.
- Fonts are self-hosted in `public/fonts` (Inter Variable and JetBrains Mono, Latin subset, OFL). In CSS, reference them as `/fonts/…`: Vite adds the `base` path at build time. Inter is preloaded in `Base.astro`.
- Interactive controls that need JavaScript ship with `hidden` and the script un-hides them, so nothing shows that can't work. `[hidden] { display: none !important; }` in `global.css` stops component `display` rules overriding it.

## Why
Found while building Home and Projects (CCL-TASK-13, 1 Dec). Lighthouse doesn't flag a CSP-blocked script, so the only signal is a console error.
