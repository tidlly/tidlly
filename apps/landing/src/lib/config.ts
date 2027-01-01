// Public URLs, read at build time. NEXT_PUBLIC_* values are inlined into the bundle.
import type { LegalValueKey, RefundMode } from '@/content/types';

const trim = (u: string) => u.replace(/\/+$/, '');
const env = (v: string | undefined) => (v || '').trim();

/** The Tidlly app (sign-up and sign-in live there). */
export const APP_URL = trim(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:4200');
/** The Tidlly API; when set, pricing reads plans from GET /instance/settings. */
export const API_URL = process.env.NEXT_PUBLIC_API_URL ? trim(process.env.NEXT_PUBLIC_API_URL) : '';
/** Where this marketing site is served from (canonical URLs, sitemap, Open Graph). */
export const SITE_URL = trim(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:4300');
/** The day this build was made (next.config.ts). The landing image is rebuilt only when the site
    or its install files change, so it's the last day the site's description of the app changed. */
export const BUILT_ON = process.env.LANDING_BUILT_ON ?? '';

/** The base of the MCP addresses the agent and AI client pages show ({api}/mcp,
    {api}/mcp-oauth-dynamic). Like the app's MCP_URL, NEXT_PUBLIC_MCP_URL wins when MCP is
    served from its own host; otherwise it's the API, or a placeholder the reader replaces. */
export const DOCS_API_URL = trim(process.env.NEXT_PUBLIC_MCP_URL || '') || API_URL || 'https://api.your-tidlly-domain';

/** The base of the public API address the home page's request panel shows
    ({base}/public/v1/posts): the API, or a placeholder the reader replaces. Not the MCP base
    above, which can be another host. */
export const DOCS_PUBLIC_API_URL = API_URL || 'https://api.your-tidlly-domain';

/** Show the social-proof section with its clearly marked placeholder slots. Off by default,
    so the live site never shows invented customers; set NEXT_PUBLIC_SHOW_PROOF_PLACEHOLDERS=1
    on a preview build to see where real logos and a quote will go. */
export const SHOW_PROOF = process.env.NEXT_PUBLIC_SHOW_PROOF_PLACEHOLDERS === '1';

/** The developer docs (apps/docs): a site of its own, in English only. */
export const DOCS_URL = 'https://docs.tidlly.com';
export const SIGN_UP_URL = `${APP_URL}/auth`;
export const SIGN_IN_URL = `${APP_URL}/auth/login`;

// ── Tidlly Partners (Invite & earn in the app) ─────────────────────────────────────────
/** Show the program's home section, the /partners page, its footer and pricing links and its
    sitemap entry. Off by default; set NEXT_PUBLIC_REFERRAL_PROGRAM=1 when the app's program
    is live. The ?ref= handoff below is always on. */
export const REFERRAL_PROGRAM = process.env.NEXT_PUBLIC_REFERRAL_PROGRAM === '1';
/** Google Tag Manager container (NEXT_PUBLIC_GTM_ID), the same one the app loads. It carries the
    Google Ads conversion linker, so an ad click that lands here is still credited when the visitor
    signs up in the app. Unset: no tag is loaded. */
export const GTM_ID = env(process.env.NEXT_PUBLIC_GTM_ID);
// It is written into an inline script, so anything but a container id fails the build.
if (GTM_ID && !/^GTM-[A-Z0-9]+$/.test(GTM_ID)) throw new Error(`NEXT_PUBLIC_GTM_ID must look like GTM-XXXXXXX, got "${GTM_ID}".`);
/** Where the app shows the visitor's own link and their progress. */
export const INVITE_URL = `${APP_URL}/invite`;
/** The partners page's buttons: Invite & earn for a signed-in visitor. Anyone else is sent to
    sign-up with the query kept, and the app's returnUrl brings them back to Invite & earn once
    their account exists. */
export const PARTNER_START_URL = `${INVITE_URL}?returnUrl=${encodeURIComponent(INVITE_URL)}`;
/** Commission taken as Tidlly balance is worth this many times its amount (the app's
    PARTNERS.balanceMultiplier). */
export const REFERRAL_BALANCE_TIMES = 1.5;
/** The home section's example: this many paying customers on the popular plan. */
export const REFERRAL_EXAMPLE_CUSTOMERS = 10;
/** The domain of the tdw_ref cookie that hands a ?ref= code to the app at sign-up, such as
    .tidlly.com so the app's subdomain can read it. Unset: a cookie for this host only. */
export const REFERRAL_COOKIE_DOMAIN = env(process.env.NEXT_PUBLIC_REFERRAL_COOKIE_DOMAIN);
/** How many days the tdw_ref cookie lasts (NEXT_PUBLIC_REFERRAL_COOKIE_DAYS, default 60). */
export const REFERRAL_COOKIE_DAYS = Number(env(process.env.NEXT_PUBLIC_REFERRAL_COOKIE_DAYS) || 60);
// A typo would set a cookie that expires at once; fail the build instead.
if (!Number.isInteger(REFERRAL_COOKIE_DAYS) || REFERRAL_COOKIE_DAYS < 1) throw new Error(`NEXT_PUBLIC_REFERRAL_COOKIE_DAYS must be a whole number of days, got "${process.env.NEXT_PUBLIC_REFERRAL_COOKIE_DAYS}".`);

// ── Cookie consent ─────────────────────────────────────────────────────────────────────
/** Where ads measurement and analytics wait for the cookie banner's answer: the EEA (EU,
    Iceland, Liechtenstein, Norway), the UK and Switzerland. The app and the API keep the same
    list in libraries/helpers/src/utils/tracking.consent.ts; change both together. */
export const CONSENT_REGION = [
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT',
  'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO', 'GB', 'CH',
];
/** The cookie that holds the answer (granted or denied), shared with the app. */
export const CONSENT_COOKIE = 'tdw_consent';
/** The domain of the tdw_consent cookie, such as .tidlly.com so the app on its own subdomain
    reads the same answer. Unset: a cookie for this host only. */
export const CONSENT_COOKIE_DOMAIN = env(process.env.NEXT_PUBLIC_CONSENT_COOKIE_DOMAIN);
/** The footer's "Cookie settings" link, which reopens the banner (ConsentBanner). */
export const COOKIE_SETTINGS_HREF = '#cookie-settings';

/** Tidlly's own source (AGPL-3.0 asks that users of the hosted app can get the source). The
    Terms (section 8) link it with the {source} token; since the footer link was dropped, that
    is the only place the site or the app offers it, so keep it. */
export const SOURCE_URL = 'https://github.com/tidlly/tidlly';

/** The brand's own profiles on other networks (a network slug from lib/channels.ts, whose
    name and icon the footer shows, and the public URL), in the order the footer lists them.
    They are the Organization's sameAs, which ties them to tidlly.com for search engines and
    AI assistants; add each one as it goes live. */
export const BRAND_PROFILES: { network: string; url: string }[] = [
  { network: 'linkedin', url: 'https://www.linkedin.com/company/tidlly/' },
  { network: 'instagram', url: 'https://www.instagram.com/tidlly.app/' },
  { network: 'facebook', url: 'https://www.facebook.com/tidllyapp/' },
  { network: 'youtube', url: 'https://www.youtube.com/@tidlly-app' },
  { network: 'tiktok', url: 'https://www.tiktok.com/@tidlly.app' },
  { network: 'x', url: 'https://x.com/tidllyapp' },
];

// ── Legal pages (/terms, /privacy, /refund, /contact) ──────────────────────────────────
// The company details the legal pages name. One left unset shows as a marked placeholder
// ("[Company legal name]") on the page, so nothing is invented; set them all before the site
// goes live. docs/tidlly/legal.md lists them.
export const LEGAL: Record<LegalValueKey, string> = {
  company: env(process.env.NEXT_PUBLIC_LEGAL_COMPANY),
  state: env(process.env.NEXT_PUBLIC_LEGAL_STATE),
  address: env(process.env.NEXT_PUBLIC_LEGAL_ADDRESS),
  email: env(process.env.NEXT_PUBLIC_SUPPORT_EMAIL),
  // The state whose law governs the Terms: the state of formation unless set.
  law: env(process.env.NEXT_PUBLIC_LEGAL_GOVERNING_LAW) || env(process.env.NEXT_PUBLIC_LEGAL_STATE),
  venue: env(process.env.NEXT_PUBLIC_LEGAL_VENUE),
  refundDays: env(process.env.NEXT_PUBLIC_REFUND_DAYS),
  aiProviders: env(process.env.NEXT_PUBLIC_LEGAL_AI_PROVIDERS),
  emailProvider: env(process.env.NEXT_PUBLIC_LEGAL_EMAIL_PROVIDER),
  hostingProvider: env(process.env.NEXT_PUBLIC_LEGAL_HOSTING_PROVIDER),
  analytics: env(process.env.NEXT_PUBLIC_LEGAL_ANALYTICS),
};

/** Who founded Tidlly and when, as /about says; also in the Organization data. */
export const FOUNDER = 'Ahmed Mamdouh';
export const FOUNDED = '2026';

/** Business phone shown in the footer next to the address and support email; left out when unset. */
export const LEGAL_PHONE = env(process.env.NEXT_PUBLIC_LEGAL_PHONE);

/** NEXT_PUBLIC_REFUND_DAYS=0 switches the Refund Policy to "no refunds except where the law
    requires"; any other value (or none, shown as a placeholder) keeps the refund window on
    the first payment. */
export const REFUND_MODE: RefundMode = LEGAL.refundDays && Number(LEGAL.refundDays) === 0 ? 'none' : 'window';
// A typo here would publish "within NaN days" in the Refund Policy; fail the build instead.
if (LEGAL.refundDays && !/^\d+$/.test(LEGAL.refundDays)) throw new Error(`NEXT_PUBLIC_REFUND_DAYS must be a whole number of days, got "${LEGAL.refundDays}".`);

/** The "Last updated" date of the legal pages. Change it whenever their text changes. */
export const LEGAL_UPDATED = '2026-12-25';

/** Third-party policies the legal pages link to. */
export const POLICY_URLS = {
  youtubeTerms: 'https://www.youtube.com/t/terms',
  googlePrivacy: 'https://policies.google.com/privacy',
  googleUserData: 'https://developers.google.com/terms/api-services-user-data-policy',
  googlePermissions: 'https://myaccount.google.com/permissions',
  linkedinTerms: 'https://www.linkedin.com/legal/user-agreement',
  metaTerms: 'https://developers.facebook.com/terms/',
  stripePrivacy: 'https://stripe.com/privacy',
} as const;
