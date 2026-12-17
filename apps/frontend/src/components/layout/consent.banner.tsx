'use client';

import { FC, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { getCookie } from 'react-use-cookie';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { Button, Icon, TadweenScope } from '@gitroom/frontend/components/tadween/ui';
import { CONSENT_COOKIE } from '@gitroom/helpers/utils/tracking.consent';
import clsx from 'clsx';

type Consent = 'granted' | 'denied';
// The banner on its way out (shell.scss, "Cookie banner"): open; bitten
// (Accept: a bite comes out of the cookie); toast (the card folds into
// "Cookies accepted"); gone (the toast fades); declined (Reject: the card
// settles away)
type Phase = 'open' | 'bitten' | 'toast' | 'gone' | 'declined';
// when each step starts, in ms from the click; the CSS plays each step
const FOLD_AT = 750;
const FADE_AT = 3000;
const CLOSED_AT = 3500;
const DECLINED_AT = 500;
// the toast: its text plus 18px on each side, one 40px line
const TOAST_PAD = 36;
const TOAST_HEIGHT = 40;

// Google Consent Mode: the tags of the container (gtm.component.tsx) follow
// the answer; there is no gtag without a GTM id
const updateGoogleConsent = (value: Consent) =>
  (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag?.(
    'consent',
    'update',
    {
      ad_storage: value,
      ad_user_data: value,
      ad_personalization: value,
      analytics_storage: value,
    }
  );

// The landing site's cookie, in its own illustration colours. Accepting grows
// three circles in its mask into a bite and throws two crumbs off it.
const CookieMark: FC = () => (
  <svg
    className="tdw-cookie-mark"
    viewBox="0 0 48 48"
    width="40"
    height="40"
    aria-hidden="true"
  >
    <defs>
      <mask
        id="tdw-cookie-bite"
        maskUnits="userSpaceOnUse"
        x="0"
        y="0"
        width="48"
        height="48"
      >
        <rect width="48" height="48" fill="#fff" />
        <circle className="tdw-cookie-bite" cx="38" cy="10" r="9.5" />
        <circle className="tdw-cookie-bite" cx="44" cy="20" r="6" />
        <circle className="tdw-cookie-bite" cx="29" cy="4" r="5" />
      </mask>
    </defs>
    <g mask="url(#tdw-cookie-bite)">
      <circle className="tdw-cookie-dough" cx="24" cy="24" r="20" />
      <circle
        className="tdw-cookie-edge"
        cx="24"
        cy="24"
        r="19"
        fill="none"
        strokeWidth="2"
      />
      <g className="tdw-cookie-chips">
        <circle cx="16" cy="18" r="3" />
        <circle cx="28" cy="31" r="3.2" />
        <circle cx="15" cy="31" r="2.4" />
        <circle cx="29" cy="19" r="2.2" />
        <circle cx="22" cy="25" r="1.8" />
        <circle cx="35" cy="27" r="1.9" />
      </g>
    </g>
    <g className="tdw-cookie-crumb is-1">
      <circle cx="37" cy="12" r="1.8" />
    </g>
    <g className="tdw-cookie-crumb is-2">
      <circle cx="41" cy="18" r="1.3" />
    </g>
  </svg>
);

// The cookie banner, the landing site's (apps/landing ConsentBanner). In the
// EEA, the UK and Switzerland, ads measurement (Google tags, the Meta pixel
// and Conversions API) and analytics (PostHog) wait for an answer, kept for
// 180 days in tdw_consent on the root domain: an answer given on the landing
// site counts here, and this one there, so the banner shows once. It opens
// only while there's no answer; the choice is changed from the landing
// site's "Cookie settings".
// The answer is saved on the click; only the banner's exit takes its time.
// Accept takes a bite out of the cookie, the card folds into a "Cookies
// accepted" toast that fades, then the page reloads so the Meta pixel and
// PostHog start with it. Reject settles the card away; nothing ran before it.
export const ConsentBanner: FC = () => {
  const t = useT();
  const { consentRegion, cookieDomain, privacyUrl } = useVariables();
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>('open');
  const banner = useRef<HTMLElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const toast = useRef<HTMLSpanElement>(null);
  const timers = useRef<number[]>([]);

  // in the region, until the visitor answers here or on the landing site
  useEffect(() => {
    if (
      consentRegion &&
      !['granted', 'denied'].includes(getCookie(CONSENT_COOKIE))
    ) {
      setOpen(true);
    }
    const pending = timers.current;
    return () => pending.forEach((id) => window.clearTimeout(id));
  }, [consentRegion]);

  // The fold: from the size the card had (set as the step started) to the
  // toast's
  useLayoutEffect(() => {
    const element = banner.current;
    if (
      phase !== 'toast' ||
      !element ||
      !toast.current ||
      !element.style.height
    ) {
      return;
    }
    element.style.width = `${toast.current.offsetWidth + TOAST_PAD}px`;
    element.style.height = `${TOAST_HEIGHT}px`;
  }, [phase]);

  // while it shows, the page keeps a focused element clear of it (WCAG 2.4.11)
  useEffect(() => {
    const element = banner.current;
    if (!open || !element) {
      return;
    }
    const root = document.documentElement;
    const pad = () => {
      root.style.scrollPaddingBottom = `${
        window.innerHeight - element.getBoundingClientRect().top
      }px`;
    };
    pad();
    const observer = new ResizeObserver(pad);
    observer.observe(element);
    window.addEventListener('resize', pad);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', pad);
      root.style.scrollPaddingBottom = '';
    };
  }, [open]);

  const later = (ms: number, step: () => void) => {
    timers.current.push(window.setTimeout(step, ms));
  };

  // The card keeps its size and its copy its lines while it folds: both are
  // set in pixels here, before the fold's transition starts. Under reduced
  // motion it doesn't fold.
  const fold = () => {
    const element = banner.current;
    if (
      element &&
      content.current &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      content.current.style.width = `${content.current.offsetWidth}px`;
      element.style.width = `${element.offsetWidth}px`;
      element.style.height = `${element.offsetHeight}px`;
      void element.offsetWidth;
    }
    setPhase('toast');
  };

  const answer = (value: Consent) => {
    // on the root domain only when the app is served on it (not localhost)
    const domain = (cookieDomain || '').replace(/^\./, '');
    const onDomain =
      !!domain &&
      (location.hostname === domain ||
        location.hostname.endsWith(`.${domain}`));
    const cookie = (name: string, content: string, maxAge: number) => {
      document.cookie = [
        `${name}=${content}`,
        'Path=/',
        `Max-Age=${maxAge}`,
        'SameSite=Lax',
        ...(onDomain ? [`Domain=${cookieDomain}`] : []),
        ...(location.protocol === 'https:' ? ['Secure'] : []),
      ].join('; ');
    };
    cookie(CONSENT_COOKIE, value, 180 * 24 * 60 * 60);
    updateGoogleConsent(value);
    // the buttons go inert: the focus goes back to the page
    if (banner.current?.contains(document.activeElement)) {
      (document.activeElement as HTMLElement).blur();
    }
    if (value === 'denied') {
      // a refusal also drops the Meta ids the server and the pixel may have
      // set on the root domain (the track id is httpOnly, out of reach here)
      cookie('_fbc', '', 0);
      cookie('_fbp', '', 0);
      setPhase('declined');
      later(DECLINED_AT, () => setOpen(false));
      return;
    }
    setPhase('bitten');
    later(FOLD_AT, fold);
    later(FADE_AT, () => setPhase('gone'));
    // the Meta pixel and PostHog start with the page
    later(CLOSED_AT, () => window.location.reload());
  };

  if (!open) {
    return null;
  }

  const accepted =
    phase === 'bitten' || phase === 'toast' || phase === 'gone';
  return (
    <TadweenScope>
      <section
        ref={banner}
        className={clsx(
          'tdw-cookie-banner',
          accepted && 'is-bitten',
          (phase === 'toast' || phase === 'gone') && 'is-toast',
          phase === 'gone' && 'is-gone',
          phase === 'declined' && 'is-declined'
        )}
        aria-label={t('tdw_cookie_settings', 'Cookie settings')}
      >
        <div
          ref={content}
          className="tdw-cookie-banner-main"
          inert={phase !== 'open'}
        >
          <div className="tdw-cookie-banner-copy">
            <CookieMark />
            <p className="tdw-cookie-banner-text">
              {t(
                'tdw_consent_text',
                'We use cookies to measure our ads and see how tidlly is used. You can accept or reject them.'
              )}{' '}
              <a
                href={privacyUrl || 'https://tadween.app/privacy'}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t('tdw_consent_privacy', 'Privacy policy')}
              </a>
            </p>
          </div>
          {/* the same look for both: rejecting is as easy as accepting */}
          <div className="tdw-cookie-banner-actions">
            <Button variant="secondary" onClick={() => answer('granted')}>
              {t('tdw_consent_accept', 'Accept')}
            </Button>
            <Button variant="secondary" onClick={() => answer('denied')}>
              {t('tdw_consent_reject', 'Reject')}
            </Button>
          </div>
        </div>
        <p className="tdw-cookie-banner-toast" role="status">
          {accepted ? (
            <span ref={toast}>
              {t('tdw_consent_accepted', 'Cookies accepted')}
              <Icon name="check" size={14} />
            </span>
          ) : null}
        </p>
      </section>
    </TadweenScope>
  );
};
