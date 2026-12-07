// GoatCounter analytics (CCL-TASK-15). Off unless the build sets
// PUBLIC_GOATCOUNTER_CODE (repo variable GOATCOUNTER_CODE). With no code,
// the page has no analytics script and the CSP stays 'self' only.
// Script and hash: https://www.goatcounter.com/help/countjs-versions (v5).

export const GOATCOUNTER_SCRIPT = 'https://gc.zgo.at/count.v5.js';
export const GOATCOUNTER_SRI =
  'sha384-atnOLvQb9t+jTSipvd75X2yginT4PjVbqDdlJAmxMm+wYElFmeR6EmLP5bYeoRVQ';

/** A GoatCounter site code is a lower-case subdomain label. Anything else is ignored. */
export function goatcounterCode(raw: string | undefined): string | null {
  const code = (raw ?? '').trim().toLowerCase();
  return /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(code) ? code : null;
}

export function goatcounterEndpoint(code: string): string {
  return `https://${code}.goatcounter.com/count`;
}

/** The page CSP. Analytics adds only the script host and its own count endpoint. */
export function contentSecurityPolicy(code: string | null): string {
  const origin = code ? ` https://${code}.goatcounter.com` : '';
  return [
    "default-src 'self'",
    `img-src 'self' data:${origin}`,
    "style-src 'self' 'unsafe-inline'",
    `script-src 'self'${code ? ' https://gc.zgo.at' : ''}`,
    `connect-src 'self'${origin}`,
    "font-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
}
