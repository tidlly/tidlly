import { parse } from 'tldts';

export function getCookieUrlFromDomain(domain: string) {
  const url = parse(domain);
  return url.domain! ? '.' + url.domain! : url.hostname!;
}

// The session cookies live on the parent domain (above), so two instances
// under one domain (app.example.com and demo.example.com) would read, replace
// and delete each other's. COOKIE_PREFIX gives an instance its own cookie
// names. With NOT_SECURED the browser code reads these cookies by their plain
// names, so the prefix only applies to secured instances.
export function sessionCookieName(
  name: 'auth' | 'showorg' | 'impersonate' | 'org' | 'oauth_state' | 'connect'
) {
  return process.env.NOT_SECURED
    ? name
    : `${process.env.COOKIE_PREFIX || ''}${name}`;
}
