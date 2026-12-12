'use client';

import { useEffect } from 'react';
import { API_URL, APP_URL, REFERRAL_COOKIE_DAYS, REFERRAL_COOKIE_DOMAIN } from '@/lib/config';

const CODE = /^[A-Za-z0-9_-]{3,32}$/;
const COOKIE = 'tdw_ref';
/** Added to the links into the app next to `ref`, so the app's sign-up page doesn't count
    the same visit as a second click. */
const FROM_SITE = ['ref_src', 'site'] as const;

/** Counts a visit through a partner's link, once per browser session and code: a beacon to
    the API's POST /public/r/CODE/click (no body, the answer is ignored; the API keeps only a
    daily count per partner). Nothing is sent when NEXT_PUBLIC_API_URL isn't set. */
const countClick = (code: string) => {
  if (!API_URL || typeof navigator.sendBeacon !== 'function') return;
  const key = `tdw_ref_click_${code}`;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
  } catch {
    // storage blocked: count this visit anyway
  }
  navigator.sendBeacon(`${API_URL}/public/r/${encodeURIComponent(code)}/click`);
};

/** A link into the app (sign-up, sign-in, a plan), not one that only starts with the same
    characters (http://localhost:4403 vs http://localhost:44030). */
const isAppLink = (href: string) => href === APP_URL || href.startsWith(`${APP_URL}/`) || href.startsWith(`${APP_URL}?`);

/** Hands a referral code to the app. On `?ref=CODE` it counts the click (countClick) and
    stores the code (upper case) in the tdw_ref cookie, on NEXT_PUBLIC_REFERRAL_COOKIE_DOMAIN
    when this host is on it, and the latest code wins. Then every link into the app carries
    `ref=CODE` (and `ref_src=site`), from the URL or else the cookie, so the app can read it
    at sign-up. Runs after hydration; renders nothing. */
export function ReferralCapture() {
  useEffect(() => {
    const fromUrl = new URLSearchParams(location.search).get('ref') ?? '';
    let code = CODE.test(fromUrl) ? fromUrl.toUpperCase() : '';
    if (code) {
      countClick(code);
      const domain = REFERRAL_COOKIE_DOMAIN.replace(/^\./, '');
      const onDomain = domain && (location.hostname === domain || location.hostname.endsWith(`.${domain}`));
      // A host-only tdw_ref from before the shared domain was set would be read first next
      // time and win over this newer code, so expire it.
      if (onDomain) document.cookie = `${COOKIE}=; Path=/; Max-Age=0`;
      document.cookie = [
        `${COOKIE}=${code}`,
        'Path=/',
        `Max-Age=${REFERRAL_COOKIE_DAYS * 86400}`,
        'SameSite=Lax',
        ...(onDomain ? [`Domain=${REFERRAL_COOKIE_DOMAIN}`] : []),
        ...(location.protocol === 'https:' ? ['Secure'] : []),
      ].join('; ');
    } else {
      const saved = document.cookie.match(/(?:^|;\s*)tdw_ref=([^;]*)/)?.[1] ?? '';
      code = CODE.test(saved) ? saved.toUpperCase() : '';
    }
    if (!code) return;

    const tag = (a: HTMLAnchorElement) => {
      if (!isAppLink(a.href)) return;
      const url = new URL(a.href);
      if (url.searchParams.get('ref') === code && url.searchParams.get(FROM_SITE[0]) === FROM_SITE[1]) return;
      url.searchParams.set('ref', code);
      url.searchParams.set(...FROM_SITE);
      a.href = url.toString();
    };
    document.querySelectorAll<HTMLAnchorElement>('a[href]').forEach(tag);
    // Links React draws again later (the pricing period toggle) get it on the way out.
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href]');
      if (a instanceof HTMLAnchorElement) tag(a);
    };
    document.addEventListener('click', onClick, true);
    document.addEventListener('auxclick', onClick, true);
    return () => {
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('auxclick', onClick, true);
    };
  }, []);
  return null;
}
