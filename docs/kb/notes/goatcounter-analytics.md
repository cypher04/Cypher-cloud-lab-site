# GoatCounter analytics and the CSP

- **Area:** Build, security, analytics
- **Tags:** `analytics`, `csp`, `ci`, `performance`
- **Last checked:** 2026-12-07

## The gotcha
The CSP meta tag only allows `'self'`, so the GoatCounter script (`gc.zgo.at`) and its count endpoint (`<code>.goatcounter.com`) are blocked unless the CSP names them. Opening the CSP to every page view for an analytics account that doesn't exist yet would be a wider policy for nothing.

## Do this
- The deploy and CI builds pass `PUBLIC_GOATCOUNTER_CODE` = the repo variable `GOATCOUNTER_CODE` if set, else the site's code `cypherlabs` (Abiodun's account, 7 Dec). The code isn't a secret: it shows in the page source. A local build with no code has no analytics script.
- Agent sessions can't set repo variables (the proxy blocks the Actions API), which is why the code is a default in the workflow.
- `src/lib/site/analytics.ts` builds the CSP. With a code it adds only `https://gc.zgo.at` to `script-src` and `https://<code>.goatcounter.com` to `connect-src` and `img-src`, as GoatCounter's CSP page says. A code that isn't a plain subdomain label is ignored.
- The script is the pinned `count.v5.js` with its SRI hash from GoatCounter's versions page. If GoatCounter ever changes that file, the browser refuses it and nothing breaks on the page; update the version and hash together.
- Check after a build: `grep -o '<script[^>]*>' dist/index.html` shows the GoatCounter tag only when the variable is set.
- count.js doesn't count `localhost`, so Lighthouse CI loads the script (its cost is measured) but sends no hits.

## Why
CCL-TASK-15 asks for free analytics live. GoatCounter is the approved analytics in `docs/DEV_GUIDE.md`. Sources: goatcounter.com/help/csp and goatcounter.com/help/countjs-versions (read 7 Dec 2026). The sandbox proxy blocks gc.zgo.at, so the SRI hash was taken from GoatCounter's page, not recomputed here.
