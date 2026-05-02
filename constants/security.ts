/**
 * constants/security.ts
 *
 * App-wide security constants and URL validation helpers.
 */

/** Hostnames that PropDeal is permitted to fetch exchange-rate data from. */
export const TRUSTED_EXCHANGE_DOMAINS = new Set([
  'cdn.jsdelivr.net',
  'latest.currency-api.pages.dev',
]);

/**
 * Validates that `url` is a well-formed HTTPS URL whose hostname is in the
 * provided allowlist.  Throws with a descriptive message on any violation so
 * callers can surface the error without accidentally swallowing it.
 */
export function assertTrustedUrl(url: string, allowlist: Set<string>): void {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`SSRF guard: malformed URL "${url}"`);
  }

  if (parsed.protocol !== 'https:') {
    throw new Error(`SSRF guard: only HTTPS is allowed, got "${parsed.protocol}"`);
  }

  if (!allowlist.has(parsed.hostname)) {
    throw new Error(`SSRF guard: untrusted hostname "${parsed.hostname}"`);
  }
}
