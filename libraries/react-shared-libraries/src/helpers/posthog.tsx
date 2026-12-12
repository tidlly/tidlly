'use client';

import posthog from 'posthog-js';
import { PostHogProvider } from 'posthog-js/react';
import { FC, ReactNode, useEffect } from 'react';
import i18next from '@gitroom/react/translation/i18next';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import {
  defaultNS,
  fallbackLng,
} from '@gitroom/react/translation/i18n.config';

// The same id the backend sends its events with (sign-up, scheduled posts,
// trial and payment), so they join the browser's pageviews. The person gets
// the account's email and name, and the workspace's name, plan and the
// user's role in it, so recordings and events show which customer they are
// (posthog-js sends them again only when they change). A super admin
// impersonating a customer is never identified as them: PostHog keeps the
// identity it had before.
export const setPostHogUser = (
  user?: {
    id: string;
    orgId: string;
    email?: string;
    name?: string | null;
    lastName?: string | null;
    tier?: string;
    role?: string;
    impersonate?: boolean;
  } | null,
  workspace?: string
) => {
  try {
    if (!posthog.__loaded || !user?.id || user.impersonate) {
      return;
    }
    posthog.identify(user.id, {
      email: user.email,
      name: [user.name, user.lastName].filter(Boolean).join(' ') || undefined,
      workspace,
      plan: user.tier,
      role: user.role,
    });
    posthog.register({ organization_id: user.orgId });
  } catch (err) {
    /* never let analytics break the app */
  }
};

export const capturePostHog = (
  event: string,
  properties?: Record<string, any>
) => {
  try {
    if (posthog.__loaded) {
      posthog.capture(event, properties);
    }
  } catch (err) {
    /* never let analytics break the app */
  }
};

// on logout, so the next person on this browser starts anonymous
export const resetPostHog = () => {
  try {
    if (posthog.__loaded) {
      posthog.reset();
    }
  } catch (err) {
    /* never let analytics break the app */
  }
};

// The PostHog Cloud region of an ingestion host (https://us.i.posthog.com),
// none for a self-hosted instance
const posthogRegion = (host: string) =>
  /^https:\/\/(us|eu)\.i\.posthog\.com\/?$/.exec(host)?.[1];

// The app's own labels come from the translations, users' posts, names and
// files never do: a recorded text stays readable only when it is exactly one
// of the loaded translations (without {{placeholders}}) or a short number,
// everything else is masked. Rebuilt when a language loads or changes.
let interfaceTexts: Set<string> | undefined;
i18next.on('loaded', () => (interfaceTexts = undefined));
i18next.on('languageChanged', () => (interfaceTexts = undefined));
const normalizeText = (text: string) => text.replace(/\s+/g, ' ').trim();
const maskRecordedText = (text: string) => {
  const value = normalizeText(text);
  if (!interfaceTexts) {
    interfaceTexts = new Set();
    for (const lng of [i18next.language, fallbackLng]) {
      const bundle = i18next.getResourceBundle(lng, defaultNS) || {};
      for (const label of Object.values(bundle)) {
        if (typeof label === 'string' && !label.includes('{{')) {
          interfaceTexts.add(normalizeText(label));
        }
      }
    }
  }
  return !value ||
    /^[\d\s.,:%+\-–]{1,5}$/.test(value) ||
    interfaceTexts.has(value)
    ? text
    : text.replace(/\S/g, '*');
};

// The same rule for attributes that carry readable text (an account menu's
// aria-label and tooltip hold the user's email), and links out of the app
// (profile URLs hold usernames) are replaced
const textAttributes = new Set([
  'aria-label',
  'aria-description',
  'aria-valuetext',
  'aria-placeholder',
  'title',
  'alt',
  'placeholder',
  'label',
  'data-tooltip-content',
]);
const maskRecordedAttribute = (
  name: string,
  value: string,
  element?: Element
) => {
  if (textAttributes.has(name)) {
    return maskRecordedText(value);
  }
  if (
    name === 'href' &&
    element?.tagName === 'A' &&
    /^(https?:|mailto:|tel:)/i.test(value) &&
    !value.startsWith(window.location.origin)
  ) {
    return '#';
  }
  return value;
};

export const PHProvider: FC<{
  children: ReactNode;
  phkey?: string;
  host?: string;
  proxy?: boolean;
}> = ({ children, phkey, host, proxy }) => {
  const { trackingAllowed } = useVariables();
  useEffect(() => {
    // analytics refused, or not accepted yet in the consent region: PostHog
    // never loads, and the helpers above do nothing
    if (!phkey || !host || !trackingAllowed) {
      return;
    }
    const region = posthogRegion(host);
    posthog.init(phkey, {
      // with the proxy on, the browser sends to /ingest/<region> on the app's
      // own domain (var/docker/nginx.conf), so ad blockers don't drop it; the
      // backend keeps sending to the host directly
      api_host: proxy && region ? `/ingest/${region}` : host,
      ...(region ? { ui_host: `https://${region}.posthog.com` } : {}),
      person_profiles: 'identified_only',
      // the app is a single page app, a pageview per route change
      capture_pageview: 'history_change',
      // pages show users' posts and files: recordings mask every input, every
      // text and text attribute but the app's own labels (maskRecordedText,
      // maskRecordedAttribute) and block media, so
      // they show where people click and get stuck, never what they wrote.
      // Console logs and network requests are not recorded, and no clicked
      // element texts (autocapture and dead clicks stay off whatever the
      // project says)
      session_recording: {
        maskAllInputs: true,
        maskTextSelector: '*',
        maskTextFn: maskRecordedText,
        maskAttributeFn: maskRecordedAttribute,
        blockSelector:
          'img, picture, video, audio, canvas, iframe, object, embed, svg image',
        recordHeaders: false,
        recordBody: false,
      },
      enable_recording_console_log: false,
      autocapture: false,
      capture_dead_clicks: false,
    });
  }, []);
  if (!phkey || !host) {
    return <>{children}</>;
  }
  return <PostHogProvider client={posthog}>{children}</PostHogProvider>;
};
