// Tidlly super-admin console: registries and defaults.
//
// Everything here describes what the instance does when the admin has not saved
// anything yet. Most defaults equal current upstream behaviour (all features on,
// registration driven by env vars, the focus networks first in upstream's
// provider order).
// The exception is the channel list: only the focus networks (FOCUS_PROVIDERS)
// can be added until the admin chooses otherwise. Channels a workspace already
// connected are never affected by it.
import { SubscriptionTier } from '@prisma/client';

// ── Environment ───────────────────────────────────────────────────────────────
// Instance settings read TIDLLY_<NAME> first, then the old TADWEEN_<NAME>, so a
// server that still sets the old names keeps working.
export const tidllyEnv = (name: string): string =>
  process.env[`TIDLLY_${name}`] || process.env[`TADWEEN_${name}`] || '';

// ── Registration ──────────────────────────────────────────────────────────────
export type RegistrationMode = 'open' | 'invite' | 'closed';
export const REGISTRATION_MODES: RegistrationMode[] = ['open', 'invite', 'closed'];

// Env fallback, in the same order the deployment patch applied it.
export const registrationModeFromEnv = (): RegistrationMode => {
  if (process.env.DISABLE_REGISTRATION === 'true') {
    return 'closed';
  }
  if (process.env.INVITE_ONLY_REGISTRATION === 'true') {
    return 'invite';
  }
  return 'open';
};

// ── Sign-in methods ──────────────────────────────────────────────────────────
// The social sign-in buttons the admin can switch off (/admin → Features).
// Lowercase, as in the public `login` map. Each one is on until switched off,
// so an instance that never saved this keeps every configured button.
// Email and password has no switch: it is how everyone can always get back in.
export const SIGN_IN_PROVIDERS = ['google', 'apple', 'claude', 'chatgpt'] as const;
export type SignInProvider = (typeof SIGN_IN_PROVIDERS)[number];

// ── Features ─────────────────────────────────────────────────────────────────
export const FEATURE_KEYS = [
  'ai',
  'agent',
  'autopost',
  'plugs',
  'analytics',
  'publicApi',
  'webhooks',
  'shortLinks',
  'signatures',
  'sets',
  'thirdParty',
  'media',
  'ugc',
  'affiliate',
] as const;
export type FeatureKey = (typeof FEATURE_KEYS)[number];

export interface FeatureDefinition {
  key: FeatureKey;
  label: string;
  description: string;
  group: 'Publishing' | 'Smart' | 'Developers' | 'Workspace' | 'Growth';
  // What the switch hides today (Phase A hides UI; see docs/tidlly/super-admin.md)
  hides: string;
  // false = the value is saved and exposed, but nothing reads it yet (Phase B)
  applied: boolean;
}

export const FEATURES: FeatureDefinition[] = [
  { key: 'ai', group: 'Smart', label: 'AI writing and images', description: 'AI assistant in the editor, generator and image tools.', hides: 'AI buttons in the post editor (Phase B)', applied: false },
  { key: 'agent', group: 'Smart', label: 'Agent', description: 'The chat agent that drafts and schedules posts.', hides: 'Agent in the sidebar', applied: true },
  { key: 'autopost', group: 'Publishing', label: 'RSS auto-post', description: 'Turn new feed items into drafts or posts.', hides: 'Settings → Auto post', applied: true },
  { key: 'plugs', group: 'Publishing', label: 'Plugs', description: 'Auto repost and auto plug when a post reaches a like threshold.', hides: 'Plugs in the sidebar', applied: true },
  { key: 'analytics', group: 'Workspace', label: 'Analytics', description: 'Channel and post analytics.', hides: 'Analytics in the sidebar', applied: true },
  { key: 'media', group: 'Workspace', label: 'Media library', description: 'The standalone media page. Uploading from the editor stays on.', hides: 'Media in the sidebar', applied: true },
  { key: 'thirdParty', group: 'Workspace', label: 'Integrations', description: 'Third-party tools such as HeyGen. Off unless you switch it on.', hides: 'Integrations in the sidebar', applied: true },
  { key: 'signatures', group: 'Workspace', label: 'Signatures', description: 'Saved sign-offs added to posts.', hides: 'Settings → Signatures', applied: true },
  { key: 'sets', group: 'Workspace', label: 'Sets', description: 'Saved channel groups with a message template.', hides: 'Settings → Sets', applied: true },
  { key: 'shortLinks', group: 'Workspace', label: 'Short links', description: 'Shorten and track links in posts.', hides: 'Settings → Short links preference', applied: true },
  { key: 'publicApi', group: 'Developers', label: 'Public API, MCP and CLI', description: 'API key, OAuth apps and the MCP server for each workspace.', hides: 'Settings → API & MCP, and the agent step of onboarding', applied: true },
  { key: 'webhooks', group: 'Developers', label: 'Webhooks', description: 'HTTP callbacks when posts publish or fail.', hides: 'Settings → Webhooks', applied: true },
  { key: 'affiliate', group: 'Growth', label: 'Invite & earn and partners', description: 'Referral links and rewards for every workspace, and the affiliate program (docs/tidlly/partners.md). Off unless you switch it on. Switching it off hides the program and stops new referrals; referrals already made keep earning (and can be rejected in Admin → Referrals).', hides: 'Invite & earn in the sidebar and settings, /partners, new referrals', applied: true },
  { key: 'ugc', group: 'Growth', label: 'UGC videos', description: 'The AgentMedia UGC video shortcut, a partner offer that came with the upstream app. Off unless you switch it on.', hides: 'Make UGC in the sidebar', applied: true },
];

// Env fallback: TIDLLY_DISABLED_FEATURES="plugs,ugc" turns features off until
// the admin saves a value (same shape as upstream's HIDDEN_PROVIDERS).
export const featureDefaultsFromEnv = (): Record<FeatureKey, boolean> => {
  const off = tidllyEnv('DISABLED_FEATURES')
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  // Partner shortcuts that point at upstream's own deals (AgentMedia UGC videos)
  // start off; a super admin can switch them on, or list them in
  // TIDLLY_ENABLED_FEATURES. Keep in sync with FEATURES_OFF_BY_DEFAULT in
  // the frontend's instance.settings.tsx.
  const on = tidllyEnv('ENABLED_FEATURES')
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  // off until the admin switches them on: UGC (an upstream partner deal),
  // Integrations (hidden for now) and the partners program
  const offByDefault: FeatureKey[] = ['ugc', 'thirdParty', 'affiliate'];
  return FEATURE_KEYS.reduce(
    (all, key) => ({
      ...all,
      [key]:
        !off.includes(key) && (!offByDefault.includes(key) || on.includes(key)),
    }),
    {} as Record<FeatureKey, boolean>
  );
};

// ── Branding ─────────────────────────────────────────────────────────────────
// Public links shown in the product (terms, docs, support…). Empty hides the
// link; nothing falls back to upstream's own sites.
export const BRAND_LINK_KEYS = [
  'websiteUrl',
  'termsUrl',
  'privacyUrl',
  'docsUrl',
  'supportUrl',
  'tutorialVideoUrl',
] as const;
export type BrandLinkKey = (typeof BRAND_LINK_KEYS)[number];
export type BrandLinks = Record<BrandLinkKey, string>;

export interface Branding extends BrandLinks {
  instanceName: string;
  supportEmail: string;
  defaultLanguage: string;
  defaultTimezone: string;
}

// Env fallbacks until the admin saves Branding: TIDLLY_WEBSITE_URL,
// TIDLLY_TERMS_URL, TIDLLY_PRIVACY_URL, TIDLLY_DOCS_URL, TIDLLY_SUPPORT_URL,
// TIDLLY_TUTORIAL_VIDEO_URL.
export const brandLinksFromEnv = (): BrandLinks => ({
  websiteUrl: tidllyEnv('WEBSITE_URL'),
  termsUrl: tidllyEnv('TERMS_URL'),
  privacyUrl: tidllyEnv('PRIVACY_URL'),
  docsUrl: tidllyEnv('DOCS_URL'),
  supportUrl: tidllyEnv('SUPPORT_URL'),
  tutorialVideoUrl: tidllyEnv('TUTORIAL_VIDEO_URL'),
});

export const brandingDefaults = (): Branding => ({
  instanceName: tidllyEnv('INSTANCE_NAME') || 'Tidlly',
  supportEmail: process.env.EMAIL_FROM_ADDRESS || '',
  defaultLanguage: 'en',
  // Empty means "use the browser's time zone", which is what upstream does today.
  defaultTimezone: '',
  ...brandLinksFromEnv(),
});

// For code that has no access to the settings service (provider user agents,
// MCP server metadata): the instance name from env, never "upstream".
export const brandNameFromEnv = () => brandingDefaults().instanceName;

// User-Agent for outgoing provider calls (WordPress, Tumblr): this instance,
// not postiz.com.
export const brandUserAgent = () =>
  `${brandNameFromEnv().replace(/[^A-Za-z0-9._-]/g, '') || 'tidlly'}/1.0 (+${
    process.env.FRONTEND_URL || 'http://localhost'
  })`;

// Domain for generated addresses (accounts without an email, Stripe customers):
// TIDLLY_PLACEHOLDER_EMAIL_DOMAIN, else this instance's host. Used to be
// @postiz.com, which would route Stripe mail to upstream's domain.
export const placeholderEmailDomain = () => {
  const fromEnv = tidllyEnv('PLACEHOLDER_EMAIL_DOMAIN');
  if (fromEnv) {
    return fromEnv;
  }
  try {
    const host = new URL(process.env.FRONTEND_URL || '').hostname;
    return host.includes('.') ? host : 'example.com';
  } catch (e) {
    return 'example.com';
  }
};

// ── Providers ────────────────────────────────────────────────────────────────
// Instance credentials each provider needs. Only the *names* are ever sent to
// the client, with a boolean for whether they are set. `anyOf` lists accepted
// alternatives (Google Business falls back to the YouTube app).
export interface ProviderCredentials {
  required: string[];
  anyOf?: string[][];
  note?: string;
}

export const PROVIDER_CREDENTIALS: Record<string, ProviderCredentials> = {
  linkedin: { required: ['LINKEDIN_CLIENT_ID', 'LINKEDIN_CLIENT_SECRET'] },
  'linkedin-page': { required: ['LINKEDIN_CLIENT_ID', 'LINKEDIN_CLIENT_SECRET'] },
  x: {
    required: [],
    anyOf: [
      ['X_CLIENT_ID', 'X_CLIENT_SECRET'],
      ['X_API_KEY', 'X_API_SECRET'],
    ],
    note: 'OAuth 2.0 (client id and secret) is used when set; X gives no OAuth 1.0a keys to apps created from December 2026.',
  },
  reddit: { required: ['REDDIT_CLIENT_ID', 'REDDIT_CLIENT_SECRET'] },
  instagram: { required: ['FACEBOOK_APP_ID', 'FACEBOOK_APP_SECRET'] },
  'instagram-standalone': { required: ['INSTAGRAM_APP_ID', 'INSTAGRAM_APP_SECRET'] },
  facebook: { required: ['FACEBOOK_APP_ID', 'FACEBOOK_APP_SECRET'] },
  threads: { required: ['THREADS_APP_ID', 'THREADS_APP_SECRET'] },
  youtube: { required: ['YOUTUBE_CLIENT_ID', 'YOUTUBE_CLIENT_SECRET'] },
  gmb: {
    required: [],
    anyOf: [
      ['GOOGLE_GMB_CLIENT_ID', 'GOOGLE_GMB_CLIENT_SECRET'],
      ['YOUTUBE_CLIENT_ID', 'YOUTUBE_CLIENT_SECRET'],
    ],
  },
  tiktok: { required: ['TIKTOK_CLIENT_ID', 'TIKTOK_CLIENT_SECRET'] },
  'tiktok-business': { required: ['TIKTOK_BUSINESS_CLIENT_ID', 'TIKTOK_BUSINESS_CLIENT_SECRET'] },
  'tiktok-bundle': { required: ['BUNDLE_SOCIAL_API_KEY'], note: 'Set BUNDLE_SOCIAL_WEBHOOK_SECRET too (optional): the signing secret of the bundle.social webhook pointed at <backend>/public/integrations/tiktok-bundle/webhook. Without it every delivery is refused, so late post links, late failures and disconnected accounts are not picked up.' },
  'tiktok-postforme': { required: ['POSTFORME_API_KEY'], note: 'Set POSTFORME_WEBHOOK_SECRET too (optional): the secret Post for Me returns when the webhook for <backend>/public/integrations/tiktok-postforme/webhook is created. Without it every delivery is refused, so late results and disconnected accounts wait for the status checks. The Post for Me project redirect URL must be <frontend>/integrations/social/tiktok-postforme.' },
  'tiktok-business-postforme': { required: ['POSTFORME_API_KEY'], note: 'Set POSTFORME_WEBHOOK_SECRET too (optional): the secret Post for Me returns when the webhook for <backend>/public/integrations/tiktok-postforme/webhook is created. Without it every delivery is refused, so late results and disconnected accounts wait for the status checks. The Post for Me project redirect URL must be <frontend>/integrations/social/tiktok-postforme.' },
  pinterest: { required: ['PINTEREST_CLIENT_ID', 'PINTEREST_CLIENT_SECRET'] },
  dribbble: { required: ['DRIBBBLE_CLIENT_ID', 'DRIBBBLE_CLIENT_SECRET'] },
  discord: { required: ['DISCORD_CLIENT_ID', 'DISCORD_CLIENT_SECRET', 'DISCORD_BOT_TOKEN_ID'] },
  slack: { required: ['SLACK_ID', 'SLACK_SECRET'] },
  kick: { required: ['KICK_CLIENT_ID', 'KICK_SECRET'] },
  twitch: { required: ['TWITCH_CLIENT_ID', 'TWITCH_CLIENT_SECRET'] },
  mastodon: { required: ['MASTODON_CLIENT_ID', 'MASTODON_CLIENT_SECRET'], note: 'MASTODON_URL is optional (defaults to mastodon.social).' },
  wrapcast: { required: ['NEYNAR_CLIENT_ID', 'NEYNAR_SECRET_KEY'] },
  telegram: { required: ['TELEGRAM_TOKEN'] },
  vk: { required: ['VK_ID'] },
  whop: { required: ['WHOP_CLIENT_ID'] },
  mewe: { required: ['MEWE_APP_ID', 'MEWE_API_KEY'] },
  tumblr: { required: ['TUMBLR_CLIENT_ID', 'TUMBLR_CLIENT_SECRET'] },
  snapchat: { required: ['SNAPCHAT_CLIENT_ID', 'SNAPCHAT_CLIENT_SECRET'] },
  'snapchat-bundle': { required: ['BUNDLE_SOCIAL_API_KEY'], note: 'Set BUNDLE_SOCIAL_WEBHOOK_SECRET too (optional): the signing secret of the bundle.social webhook pointed at <backend>/public/integrations/tiktok-bundle/webhook. Without it every delivery is refused, so late post links, late failures and disconnected accounts are not picked up.' },
};

// The networks Tidlly focuses on, as equals in alphabetical order (Facebook,
// Instagram, LinkedIn, Threads, YouTube). They also sort to the top, in this
// order, until the admin saves an order. Until the super admin saves Admin →
// Channels, only these can be added (and only once their app keys are set). A
// saved choice always wins; a provider without a saved row (e.g. one added
// upstream later) falls back to this list.
export const FOCUS_PROVIDERS = [
  'facebook',
  'instagram',
  'instagram-standalone',
  'linkedin',
  'linkedin-page',
  'threads',
  'youtube',
];

// Env override: TIDLLY_ENABLED_PROVIDERS="facebook,linkedin,x" replaces
// the list of providers that are on (same shape as HIDDEN_PROVIDERS). It does
// not change the order: FOCUS_PROVIDERS still sort first.
export const focusProviders = (): string[] => {
  const fromEnv = tidllyEnv('ENABLED_PROVIDERS')
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  return fromEnv.length ? fromEnv : FOCUS_PROVIDERS;
};

export const credentialStatus = (identifier: string) => {
  const spec = PROVIDER_CREDENTIALS[identifier];
  if (!spec) {
    // The user brings their own server or token (Bluesky, Mastodon custom, WordPress…)
    return { needsCredentials: false, env: [] as { name: string; set: boolean }[], note: undefined as string | undefined };
  }
  const isSet = (name: string) => !!process.env[name];
  const names = [...spec.required, ...(spec.anyOf || []).flat()];
  // Whether they are all set: ProviderCredentialsService.isConfigured
  return {
    needsCredentials: true,
    env: Array.from(new Set(names)).map((name) => ({ name, set: isSet(name) })),
    note: spec.note,
  };
};

// ── Plans ────────────────────────────────────────────────────────────────────
// Three plans that differ in limits; every feature is on in all of them except
// webhooks (Business and Agency). Prices are USD; the yearly price is always
// derived from the monthly one with the yearly discount below (editable in
// /admin/plans, stored in platform settings). 17% ≈ two months free.
//
// Each plan sells its own upstream tier (Stripe products, prices and webhooks map
// subscriptions back by tier): Creator → STANDARD, Business → TEAM, Agency →
// PRO. Business and Agency take over the tiers the first two Tidlly plans sold
// (Pro → TEAM, Business → PRO), so those subscribers only gain limits and keep
// the Stripe price they pay.
//
// Founder pricing: while the founder window is open (the first
// DEFAULT_FOUNDER_CAP paying workspaces, optionally until an end date),
// checkout charges `founderMonthlyPriceUsd` instead of the list price.
// Stripe keeps a subscription on the price it started with, so founders keep
// theirs while they stay subscribed.
//
// Paying workspaces must never lose limits: loading the defaults goes through
// PlansService's lower-limits guard, which refuses any default that would lower
// a tier with subscribers and reports it instead.
// 20% keeps .99 prices on .99 a month when paid yearly ($9.99 → $7.99)
export const DEFAULT_YEARLY_DISCOUNT_PERCENT = 20;
export const DEFAULT_FOUNDER_CAP = 300;

// ── Free launch (payments switch, free plan, waitlist) ────────────────────────
// Payments stay off until a super admin switches them on in /admin, even when
// Stripe keys are set. The free plan applies to workspaces without a plan
// created after the early-access cutoff (stamped the first time the instance
// boots with this setting); older workspaces keep full access. Once `cap` free
// workspaces exist, new sign-ups wait on the waitlist (null = no cap).
// Whether this server can talk to Stripe at all (keys set). Payments are only
// on when the admin also switched them on (AccessService.paymentsEnabled).
export const stripeConfigured = () => !!process.env.STRIPE_PUBLISHABLE_KEY;

// How a new workspace got in: the normal free sign-up (counted toward the
// cap), or one that skipped the line (a partner's referral code, or the
// personal workspace of an invited teammate)
export type FreeAccessVia = 'signup' | 'referral' | 'invite';

export interface FreePlanLimits {
  channels: number;
  // Seats including the owner (1 = no team members)
  members: number;
  // Monthly AI credits (0 = no in-app AI)
  aiCredits: number;
  // Posts a month, one per channel (-1 = unlimited)
  postsPerMonth: number;
}

export interface AccessSettings {
  payments: boolean;
  freePlan: FreePlanLimits & { enabled: boolean };
  cap: number | null;
  // ISO date: workspaces created before it have early access (null = unknown,
  // every workspace keeps full access)
  cutoff: string | null;
}

export const DEFAULT_ACCESS: AccessSettings = {
  payments: false,
  freePlan: {
    enabled: true,
    channels: 3,
    members: 1,
    aiCredits: 20,
    postsPerMonth: 30,
  },
  cap: 100,
  cutoff: null,
};

export interface DefaultPlan {
  key: string;
  name: string;
  description: string;
  tier: SubscriptionTier;
  // List ("regular") price, in dollars to the cent
  monthlyPriceUsd: number;
  // Charged instead while the founder window is open (null: no founder offer)
  founderMonthlyPriceUsd: number | null;
  trialDays: number;
  mostPopular: boolean;
  channels: number;
  // Members besides the owner (-1 unlimited, 0 owner only)
  teamMembers: number;
  // Workspaces one subscription covers, counting the first (-1 unlimited)
  workspaces: number;
  postsPerMonth: number;
  aiCredits: number;
  // null = the tier's static value (TEAM 10, PRO 30)
  webhooks: number | null;
  // Extra bullets shown after the ones generated from the limits
  features: string[];
  position: number;
}

export const DEFAULT_PLANS: DefaultPlan[] = [
  {
    key: 'creator',
    name: 'Creator',
    description: 'For creators and solo founders',
    tier: 'STANDARD',
    monthlyPriceUsd: 19.99,
    founderMonthlyPriceUsd: 9.99,
    trialDays: 7,
    mostPopular: false,
    channels: 5,
    teamMembers: 0,
    workspaces: 1,
    postsPerMonth: -1,
    aiCredits: 250,
    webhooks: 0,
    features: [],
    position: 0,
  },
  {
    key: 'business',
    name: 'Business',
    description: 'For brands and small teams',
    tier: 'TEAM',
    monthlyPriceUsd: 39.99,
    founderMonthlyPriceUsd: 19.99,
    trialDays: 7,
    mostPopular: true,
    // shared by all of its workspaces
    channels: 40,
    teamMembers: 5,
    workspaces: 5,
    postsPerMonth: -1,
    aiCredits: 750,
    webhooks: null,
    features: [],
    position: 1,
  },
  {
    key: 'agency',
    name: 'Agency',
    description: 'For agencies running many brands',
    tier: 'PRO',
    monthlyPriceUsd: 79.99,
    founderMonthlyPriceUsd: 39.99,
    trialDays: 7,
    mostPopular: false,
    channels: -1,
    teamMembers: -1,
    workspaces: -1,
    postsPerMonth: -1,
    aiCredits: 2000,
    webhooks: null,
    features: [],
    position: 2,
  },
];

// ── Sales alerts (Telegram) ──────────────────────────────────────────────────
// Sales events posted to the team's private Telegram channel by the instance's
// bot (TELEGRAM_TOKEN). Nothing is sent while chatId is empty.
export const SALES_ALERT_EVENTS = [
  'signup',
  'trial',
  'payment',
  'paymentFailed',
  'cancelRequested',
  'subscriptionEnded',
  'checkoutAbandoned',
  'onboardingStalled',
  'dailySummary',
] as const;
export type SalesAlertEvent = (typeof SALES_ALERT_EVENTS)[number];

export interface SalesAlertSettings {
  // a private chat's numeric id: -100… (channel or supergroup) or a negative
  // group id. Never @channelname: a public channel would show customers'
  // names and emails to anyone. '' = off
  chatId: string;
  events: Record<SalesAlertEvent, boolean>;
  // "Stuck after sign-up" is checked this long after the sign-up
  onboardingStalledHours: number;
  // "Opened checkout, didn't pay" is checked this long after checkout opened
  checkoutAbandonedHours: number;
}

export const SALES_ALERT_CHAT_ID = /^-\d{5,20}$/;
export const SALES_ALERT_MAX_HOURS = 168;

export const DEFAULT_SALES_ALERTS: SalesAlertSettings = {
  chatId: '',
  events: SALES_ALERT_EVENTS.reduce(
    (all, key) => ({ ...all, [key]: true }),
    {} as Record<SalesAlertEvent, boolean>
  ),
  onboardingStalledHours: 24,
  checkoutAbandonedHours: 2,
};

// ── Partners program (one program for every workspace) ───────────────────────
// Owner-approved rules (docs/tidlly/partners.md). Behind the `affiliate`
// feature switch. The credits ladder of the first version ended on 2026-12-12:
// no new ladder rewards are given; the ones already in the ledger stay.
export const PARTNERS = {
  // the referred workspace's own bonus on its first payment
  friendCredits: 300,
  // ... and its free trial is at least this long
  friendTrialDays: 14,
  // commission hold
  holdDays: 30,
  yearlyQualifyDays: 30,
  // the "second payment" must come from a later billing period: an upgrade's
  // proration invoice on day one doesn't make a friend count
  secondPaymentMinDays: 20,
  // "Who invited you?" stays open this long after sign-up
  claimWindowDays: 7,
  maxCreditRewardsPerMonth: 10,
  // cash payouts: monthly, from this much
  payoutMinimumCents: 2000,
  // commission taken as Tidlly balance is worth this much more
  balanceMultiplier: 1.5,
  // commission by paying customers the partner brought
  tierRates: [
    { tier: 1, minPaying: 0, rate: 30 },
    { tier: 2, minPaying: 10, rate: 35 },
    { tier: 3, minPaying: 30, rate: 40 },
  ],
  commissionMonths: 12,
  // every partner earns commission on invoices paid from this moment on;
  // invoices paid before it never earn any (referrers earned none then)
  commissionFrom: '2026-12-12T00:00:00Z',
} as const;
