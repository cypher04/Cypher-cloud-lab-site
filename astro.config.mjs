// @ts-check
import { defineConfig } from 'astro/config';

// Served from GitHub Pages as a project site until the custom domain is live.
// When the domain is connected: set `site` to it and remove `base`.
export default defineConfig({
  site: 'https://cypher04.github.io',
  base: '/Cypher-cloud-lab-site',
  trailingSlash: 'ignore',
  // Never inline scripts or assets: the CSP allows script-src 'self' only,
  // so an inline <script type="module"> would be blocked.
  vite: { build: { assetsInlineLimit: 0 } },
});
