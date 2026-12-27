import { API_URL } from './config';

/** One line of a plan's feature list, generated from the plan's limits like the app's
    PlansService.getPublicPlans `featureItems`: `key` is translated by the page
    (pricing.featureText), `value` is the number it shows (-1 = unlimited). */
export interface FeatureItem {
  key: FeatureKey;
  value?: number;
}

/** The order the app lists them in, so the plans compare line by line. */
export const FEATURE_KEYS = ['channels', 'posts', 'team', 'workspaces', 'ai_writing', 'ai_images', 'autopost', 'public_api', 'webhooks'] as const;
export type FeatureKey = (typeof FEATURE_KEYS)[number];
/** The lines every card shows, in this order, so the plans compare row by row; the other
    lines every plan has move to the "Every plan includes" strip. */
export const CARD_ROWS: readonly FeatureKey[] = ['channels', 'team', 'workspaces', 'ai_images', 'posts', 'webhooks', 'public_api'];

/** The smallest AI credit pack, in US dollars (the app's aiCreditPacks in ai.config.ts). */
export const CREDIT_PACK_FROM_USD = 5;

/** How many founder spots must be taken before the pricing chip shows the count left (half
    the spots when the cap is small): "300 founder spots left" of 300 says nobody has bought. */
export const FOUNDER_COUNT_AFTER = 25;

const isFeatureKey = (k: unknown): k is FeatureKey => typeof k === 'string' && (FEATURE_KEYS as readonly string[]).includes(k);

/** A plan as the pricing cards show it. Prices are US dollars (Stripe bills in USD);
    `yearly` is the total for a year, billed once. `usd` is what checkout charges today (the
    founder price while the founder offer is open), `list` the regular price. */
export interface PlanView {
  key: string;
  name: string;
  description: string | null;
  popular: boolean;
  trialDays: number;
  usd: { monthly: number; yearly: number };
  list: { monthly: number; yearly: number };
  /** `usd` is this plan's founder price, kept while the workspace stays subscribed. */
  founderPrice: boolean;
  featureItems: FeatureItem[];
  /** Lines the admin typed in Admin → Plans, shown as written. */
  extraFeatures: string[];
}

/** The founder offer: the founder prices are charged to the first `cap` paying workspaces.
    `spotsLeft` is null when it isn't known (the built-in plans). */
export interface FounderOffer {
  open: boolean;
  cap: number;
  spotsLeft: number | null;
}

export interface Pricing {
  plans: PlanView[];
  /** The yearly saving, in percent (0 = yearly isn't cheaper). */
  yearlyDiscountPercent: number;
  founder: FounderOffer;
  /** The free plan (Admin → Access) as a card before the paid plans; null: no free plan. */
  free: PlanView | null;
}

const DEFAULT_DISCOUNT = 20;
/** The app's rule (PlansService yearlyCentsFrom): 12 discounted months, each to the cent, so
    $9.99 at 20% off is $95.88 a year, exactly $7.99 a month. */
const yearlyFrom = (monthly: number, pct: number) => (12 * Math.round(Math.round(monthly * 100) * (1 - pct / 100))) / 100;
const NO_FOUNDER_OFFER: FounderOffer = { open: false, cap: 0, spotsLeft: null };

/* Used only when the API isn't configured or can't be reached: the three plans the app seeds
   (tidlly.defaults.ts DEFAULT_PLANS) at their founder prices, with the spots left unknown.
   The live prices are whatever Admin → Plans says. */
const defaultPlan = (
  key: string,
  name: string,
  description: string,
  founder: [number, number],
  list: [number, number],
  limits: { channels: number; team: number; aiCredits: number; webhooks?: number; workspaces?: number },
  popular = false
): PlanView => ({
  key,
  name,
  description,
  popular,
  trialDays: 7,
  usd: { monthly: founder[0], yearly: founder[1] },
  list: { monthly: list[0], yearly: list[1] },
  founderPrice: true,
  featureItems: [
    { key: 'channels', value: limits.channels },
    { key: 'posts', value: -1 },
    { key: 'team', value: limits.team },
    // only plans that cover more than one workspace list it (the app's rule)
    ...(limits.workspaces && limits.workspaces !== 1 ? [{ key: 'workspaces' as const, value: limits.workspaces }] : []),
    { key: 'ai_writing' },
    { key: 'ai_images', value: limits.aiCredits },
    { key: 'autopost' },
    { key: 'public_api' },
    ...(limits.webhooks ? [{ key: 'webhooks' as const, value: limits.webhooks }] : []),
  ],
  extraFeatures: [],
});

/* The free plan as a card: the admin's limits, RSS auto-post and the public API (MCP); AI only
   with AI credits; no webhooks. The same lines as the app's freePlanValues. */
function freePlanView(limits: { channels: number; members: number; aiCredits: number; postsPerMonth: number }, on: (k: string) => boolean = () => true): PlanView {
  const items: FeatureItem[] = [
    { key: 'channels', value: limits.channels },
    { key: 'posts', value: limits.postsPerMonth },
    { key: 'team', value: Math.max(0, limits.members - 1) },
  ];
  if (limits.aiCredits !== 0 && on('ai')) items.push({ key: 'ai_writing' }, { key: 'ai_images', value: limits.aiCredits });
  if (on('autopost')) items.push({ key: 'autopost' });
  if (on('publicApi')) items.push({ key: 'public_api' });
  return {
    // Not a key an admin plan can have (a-z, 0-9 and dashes), so the cards never mix them up
    key: '_free',
    name: 'Free',
    description: null,
    popular: false,
    trialDays: 0,
    usd: { monthly: 0, yearly: 0 },
    list: { monthly: 0, yearly: 0 },
    founderPrice: false,
    featureItems: items,
    extraFeatures: [],
  };
}

export const DEFAULT_PRICING: Pricing = {
  yearlyDiscountPercent: DEFAULT_DISCOUNT,
  founder: { open: true, cap: 300, spotsLeft: null },
  // The app's default free plan (tidlly.defaults.ts DEFAULT_ACCESS).
  free: freePlanView({ channels: 3, members: 1, aiCredits: 20, postsPerMonth: 30 }),
  plans: [
    defaultPlan('creator', 'Creator', 'For creators and solo founders', [9.99, 95.88], [19.99, 191.88], { channels: 5, team: 0, aiCredits: 250 }),
    defaultPlan('business', 'Business', 'For brands and small teams', [19.99, 191.88], [39.99, 383.88], { channels: 40, team: 5, aiCredits: 750, webhooks: 10, workspaces: 5 }, true),
    defaultPlan('agency', 'Agency', 'For agencies running many brands', [39.99, 383.88], [79.99, 767.88], { channels: -1, team: -1, aiCredits: 2000, webhooks: 30, workspaces: -1 }),
  ],
};

/** The public plan shape of GET /instance/settings (PlansService.getPublicPlans).
    `featureItems`, `extraFeatures` and `yearlyDiscountPercent` arrive with the USD billing
    change; from an older API, which sends only the limits, the list is built here the same
    way. */
interface ApiPlan {
  key: string;
  name: string;
  description: string | null;
  tier?: string;
  monthlyPriceUsd: number;
  yearlyPriceUsd?: number;
  listMonthlyPriceUsd?: number;
  listYearlyPriceUsd?: number;
  founderPrice?: boolean;
  trialDays?: number;
  mostPopular?: boolean;
  channels?: number;
  teamMembers?: number;
  postsPerMonth?: number;
  aiCredits?: number;
  features?: unknown;
  featureItems?: unknown;
  extraFeatures?: unknown;
  yearlyDiscountPercent?: number;
}

/** The parts of the settings body an older API needs to build the list: the instance's
    feature switches and the tier entitlements (upstream's pricing map with plans overlaid). */
interface TierValues {
  ai?: boolean;
  image_generator?: boolean;
  autoPost?: boolean;
  public_api?: boolean;
  webhooks?: number;
}
interface Settings {
  features?: Record<string, boolean>;
  pricing?: Record<string, TierValues>;
  founder?: { open?: unknown; cap?: unknown; spotsLeft?: unknown };
  freePlan?: { channels?: unknown; members?: unknown; aiCredits?: unknown; postsPerMonth?: unknown } | null;
}

const isApiPlan = (p: unknown): p is ApiPlan =>
  !!p && typeof p === 'object' && typeof (p as ApiPlan).key === 'string' && typeof (p as ApiPlan).monthlyPriceUsd === 'number';

const strings = (v: unknown) => (Array.isArray(v) ? v.filter((s): s is string => typeof s === 'string' && !!s.trim()) : []);

/* The same rules as featureItemsFor in the app's plans.service.ts: only what the app enforces
   for the plan's tier and what the instance has switched on in /admin. */
function itemsFromLimits(p: ApiPlan, s: Settings): FeatureItem[] {
  const on = (k: string) => s.features?.[k] !== false;
  const v: TierValues = (p.tier && s.pricing?.[p.tier]) || {};
  const items: FeatureItem[] = [
    { key: 'channels', value: p.channels ?? 0 },
    { key: 'posts', value: p.postsPerMonth ?? -1 },
  ];
  if (typeof p.teamMembers === 'number') items.push({ key: 'team', value: p.teamMembers });
  if (v.ai && on('ai')) {
    items.push({ key: 'ai_writing' });
    if (v.image_generator) items.push({ key: 'ai_images', value: p.aiCredits ?? 0 });
  }
  if (v.autoPost && on('autopost')) items.push({ key: 'autopost' });
  if (v.public_api && on('publicApi')) items.push({ key: 'public_api' });
  if (v.webhooks && on('webhooks')) items.push({ key: 'webhooks', value: v.webhooks >= 10000 ? -1 : v.webhooks });
  return items;
}

function fromApi(p: ApiPlan, s: Settings, discount: number): PlanView {
  const sent = Array.isArray(p.featureItems)
    ? p.featureItems.filter((i): i is FeatureItem => !!i && typeof i === 'object' && isFeatureKey((i as FeatureItem).key))
    : null;
  // The API leaves the team line out of a plan for one person: the card says so instead.
  if (sent && typeof p.teamMembers === 'number' && !sent.some((i) => i.key === 'team')) sent.push({ key: 'team', value: p.teamMembers });
  const yearly = p.yearlyPriceUsd ?? yearlyFrom(p.monthlyPriceUsd, discount);
  const founderPrice = !!p.founderPrice;
  return {
    key: p.key,
    name: p.name,
    description: p.description,
    popular: !!p.mostPopular,
    trialDays: p.trialDays ?? 7,
    // The yearly price as saved in Admin → Plans, like the app's own billing.
    usd: { monthly: p.monthlyPriceUsd, yearly },
    // An API without the founder offer sends only the price checkout charges.
    list: founderPrice
      ? { monthly: p.listMonthlyPriceUsd ?? p.monthlyPriceUsd, yearly: p.listYearlyPriceUsd ?? yearly }
      : { monthly: p.monthlyPriceUsd, yearly },
    founderPrice,
    featureItems: sent ?? itemsFromLimits(p, s),
    // The admin's own lines. An older API's `features` are left out: on plans seeded before
    // the list was generated they hold the old marketing bullets, which the rows replace.
    extraFeatures: strings(p.extraFeatures),
  };
}

/** An older API sends no discount: the smallest saving the plans' own prices give, so the
    badge never promises more than a plan saves. */
function discountFromPrices(plans: PlanView[]) {
  const savings = plans.filter((p) => p.usd.monthly > 0 && p.usd.yearly > 0).map((p) => Math.round((1 - p.usd.yearly / (p.usd.monthly * 12)) * 100));
  return savings.length ? Math.max(0, Math.min(...savings)) : 0;
}

const count = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : null);

/** The founder offer from the settings body; closed for an API that doesn't send one. The
    cards still follow each plan's `founderPrice`, which is what checkout charges. */
function founderFrom(s: Settings): FounderOffer {
  if (s.founder?.open !== true) return NO_FOUNDER_OFFER;
  return { open: true, cap: count(s.founder.cap) ?? 0, spotsLeft: count(s.founder.spotsLeft) };
}

/** The free plan from the settings body (`freePlan`); none for an API that doesn't send one. */
function freeFrom(s: Settings): PlanView | null {
  const f = s.freePlan;
  const channels = f ? count(f.channels) : null;
  if (!f || !channels) return null;
  const posts = typeof f.postsPerMonth === 'number' && f.postsPerMonth >= -1 ? Math.floor(f.postsPerMonth) : -1;
  return freePlanView(
    { channels, members: count(f.members) ?? 1, aiCredits: count(f.aiCredits) ?? 0, postsPerMonth: posts },
    (k) => s.features?.[k] !== false
  );
}

/** How often the pages that show prices re-read the plans, in seconds, so a change in
    Admin → Plans is live within a minute. The page files repeat the number (Next needs a
    literal `revalidate` there). */
export const PLANS_REVALIDATE = 60;

/** Plans for the pricing cards, from the app's public GET /instance/settings
    (NEXT_PUBLIC_API_URL), re-read at most every minute (ISR). When the API isn't set, can't
    be reached or has no plans, the cards quietly show the built-in plans and the server
    logs why. */
export async function loadPricing(): Promise<Pricing> {
  if (!API_URL) {
    console.warn('[pricing] NEXT_PUBLIC_API_URL is not set; showing the built-in plans');
    return DEFAULT_PRICING;
  }
  try {
    const res = await fetch(`${API_URL}/instance/settings`, {
      next: { revalidate: PLANS_REVALIDATE },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) throw new Error(`GET /instance/settings returned ${res.status}`);
    const body = ((await res.json()) ?? {}) as Settings & { plans?: unknown };
    const raw = Array.isArray(body.plans) ? body.plans.filter(isApiPlan) : [];
    if (!raw.length) throw new Error('GET /instance/settings has no plans');
    const sent = raw.find((p) => typeof p.yearlyDiscountPercent === 'number')?.yearlyDiscountPercent;
    const plans = raw.map((p) => fromApi(p, body, sent ?? DEFAULT_DISCOUNT));
    return {
      plans,
      yearlyDiscountPercent: sent !== undefined ? Math.max(0, sent) : discountFromPrices(plans),
      founder: founderFrom(body),
      free: freeFrom(body),
    };
  } catch (e) {
    console.warn(`[pricing] showing the built-in plans: ${(e as Error).message}`);
    return DEFAULT_PRICING;
  }
}
