// The tools the /compare pages set tidlly against. Every number here was read on the tool's
// own pricing page on `source.checked`; re-read the page and update the date before changing
// one. Only what the page states goes in: a fact we couldn't confirm stays out of the copy too.

export interface CompetitorPlan {
  name: string;
  /** US dollars per channel a month, billed monthly, at the standard rate (up to `discountAbove`),
      for a tool that charges per channel; left out for one that charges per user, brand or plan. */
  perChannelMonthly?: number;
  /** US dollars per channel a month, billed yearly, at the standard rate (up to `discountAbove`). */
  perChannelYearly?: number;
  /** US dollars per user (seat) a month, billed monthly and billed yearly, for a tool that
      charges per user. */
  perUserMonthly?: number;
  perUserYearly?: number;
  /** US dollars a month, billed monthly, for each channel above what the plan includes, for a
      tool that sells extra channels as an add-on. */
  perExtraChannelMonthly?: number;
  /** US dollars a month, billed monthly, for the plan as a whole (or for each workspace), for a
      tool that prices whole plans. */
  perPlanMonthly?: number;
  /** People who can use it, counting the extra users the plan sells; -1 = no limit stated
      (unlimited, or extra users at a price with no cap). */
  users: number;
  /** The monthly total, billed monthly, for this plan at each channel count the price table
      compares. Where the page shows a total (Buffer's channel selector), it's read off the page,
      since a price per channel can drop as channels are added. Where the page prices per user or
      per add-on, it's that unit price times what the size needs, written out (`5 * 299`) so the
      arithmetic shows. A size the plan can't cover (or that needs a sales quote) is left out,
      and the table takes the next plan that has it. */
  monthlyTotals: Partial<Record<CompareChannels, number>>;
}

export interface CompetitorFacts {
  slug: string;
  name: string;
  /** The tool's own icon, from the icon its website links (Buffer: its Simple Icons mark, CC0,
      in Buffer's colour), in public/logos. Shown on a white tile to name the tool in the
      /compare table and cards. */
  logo: string;
  source: { url: string; checked: string };
  /** Days of free trial its pages state; null when they don't say. */
  trialDays: number | null;
  /** A free plan counted in channels, as the pricing page states it; null when there is none or
      it counts something else (Metricool's brands, Agorapulse's posts at a time), which the
      copy's `glance.free` and rows then describe. */
  free: { channels: number; scheduledPerChannel: number } | null;
  /** Channels above this count cost less per channel, as the pricing page says; null if it says
      nothing of the kind. */
  discountAbove: number | null;
  /** Cheapest first. */
  plans: CompetitorPlan[];
}

export const COMPETITORS: CompetitorFacts[] = [
  {
    slug: 'buffer',
    name: 'Buffer',
    logo: '/logos/buffer.svg',
    source: { url: 'https://buffer.com/pricing', checked: '2026-12-08' },
    trialDays: 14,
    free: { channels: 3, scheduledPerChannel: 10 },
    discountAbove: 10,
    // The totals are the ones Buffer's channel selector shows, billed monthly.
    plans: [
      { name: 'Essentials', perChannelMonthly: 6, perChannelYearly: 5, users: 1, monthlyTotals: { 5: 30 } },
      { name: 'Team', perChannelMonthly: 12, perChannelYearly: 10, users: -1, monthlyTotals: { 15: 140, 40: 225 } },
    ],
  },
  // Hootsuite and Sprout Social charge per user (seat). Neither page states a price for extra
  // social accounts, so a size above a plan's accounts moves to the next plan, and a size priced
  // per person for "any size of team" has no total (the table shows a dash; `pricing.note` says why).
  {
    slug: 'hootsuite',
    name: 'Hootsuite',
    logo: '/logos/hootsuite.png',
    // The cards show yearly prices; the billed-monthly ones are the page's own price data
    // ("Per user, billed monthly"). Arabic interface: help.hootsuite.com/s/article/change-language.
    source: { url: 'https://www.hootsuite.com/plans', checked: '2026-12-10' },
    trialDays: 14,
    free: null,
    discountAbove: null,
    plans: [
      // "Essentials is limited to one user seat", 5 social accounts
      { name: 'Essentials', perUserMonthly: 99, perUserYearly: 69, users: 1, monthlyTotals: { 5: 99 } },
      // Standard stops at 10 accounts, so 15 channels need Professional (unlimited accounts)
      { name: 'Professional', perUserMonthly: 299, perUserYearly: 199, users: -1, monthlyTotals: { 15: 5 * 299 } },
    ],
  },
  {
    slug: 'sprout-social',
    name: 'Sprout Social',
    logo: '/logos/sprout-social.svg',
    // Monthly prices from the page's FAQ ("Monthly billing pricing"); the cards are yearly, paid
    // upfront. Interface languages and AI translation: support.sproutsocial.com (Localization,
    // Translate by AI Assist); ChatGPT connection: its ChatGPT Integration FAQs.
    source: { url: 'https://sproutsocial.com/pricing/', checked: '2026-12-10' },
    trialDays: 30,
    free: null,
    discountAbove: null,
    plans: [
      // Essentials and Standard connect up to 5 social profiles
      { name: 'Essentials', perUserMonthly: 99, perUserYearly: 79, users: -1, monthlyTotals: { 5: 99 } },
      { name: 'Professional', perUserMonthly: 399, perUserYearly: 299, users: -1, monthlyTotals: { 15: 5 * 399 } },
    ],
  },
  // Metricool prices tiers of brands; a brand holds one profile per network, so the brands you
  // need are the most accounts on any one network. Team members start on Advanced. The free
  // plan (1 brand, 20 posts a month, no LinkedIn or X) is described in the copy: it counts
  // brands, not channels. Arabic: not among the help center's eleven interface languages.
  {
    slug: 'metricool',
    name: 'Metricool',
    logo: '/logos/metricool.png',
    source: { url: 'https://metricool.com/pricing/', checked: '2026-12-10' },
    trialDays: null,
    free: null,
    discountAbove: null,
    plans: [
      // "Up to 5 brands for $25/month"
      { name: 'Starter', users: 1, monthlyTotals: { 5: 25 } },
      // "Up to 15 brands for $67/month", unlimited team members
      { name: 'Advanced', users: -1, monthlyTotals: { 15: 67 } },
    ],
  },
  // Later sells plans of social sets (one profile on each supported network) and users; Growth
  // and Scale add sets and users at a monthly price each. The totals assume the channels are
  // spread across networks (no more than one, then two, on any network). Interface languages:
  // help.later.com (desktop in English, Spanish, French and German).
  {
    slug: 'later',
    name: 'Later',
    logo: '/logos/later.png',
    source: { url: 'https://later.com/pricing/', checked: '2026-12-10' },
    trialDays: 14,
    free: null,
    discountAbove: null,
    plans: [
      // 1 social set, 1 user
      { name: 'Starter', users: 1, monthlyTotals: { 5: 25 } },
      // $50 with 2 social sets and 2 users, plus 3 extra users at $5 each for a team of 5
      { name: 'Growth', users: -1, monthlyTotals: { 15: 50 + 3 * 5 } },
    ],
  },
  // Agorapulse prices every plan per user, each with 10 social profiles; more profiles are an
  // add-on ("you can add extra profiles for $15 /month each", billed monthly). X is a separate
  // add-on priced on request. Interface languages: support.agorapulse.com (English, French,
  // Spanish and German); MCP: agorapulse.com/mcp-integrations.
  {
    slug: 'agorapulse',
    name: 'Agorapulse',
    logo: '/logos/agorapulse.png',
    source: { url: 'https://www.agorapulse.com/pricing/', checked: '2026-12-10' },
    trialDays: 30,
    free: null,
    discountAbove: null,
    plans: [
      // 5 channels: one user; 15 channels: 5 users and 5 profiles above the 10 included
      { name: 'Standard', perUserMonthly: 99, perUserYearly: 79, perExtraChannelMonthly: 15, users: -1, monthlyTotals: { 5: 99, 15: 5 * 99 + 5 * 15 } },
    ],
  },
  // Publer prices Professional and Business by social accounts and additional members (the owner
  // included, every 10th account and member free); the plans page shows the totals from a
  // calculator, read billed monthly. At 40 channels the total depends on the members added, so
  // it's left out. Trial: 7 days on Professional, 14 on Business (the plans page buttons and
  // help center). Interface languages: help center (English, French, German, Italian, Albanian
  // and Spanish); MCP and API: Business and Enterprise (plans page, publer.com/integrations/mcp).
  {
    slug: 'publer',
    name: 'Publer',
    logo: '/logos/publer.png',
    source: { url: 'https://publer.com/plans', checked: '2026-12-10' },
    trialDays: 7,
    // "3 social accounts (except 𝕏)", "10 scheduled posts per account", 1 user
    free: { channels: 3, scheduledPerChannel: 10 },
    discountAbove: null,
    plans: [
      // 5 accounts and no members; 15 accounts and 4 members, for a team of 5
      { name: 'Professional', users: -1, monthlyTotals: { 5: 20, 15: 64 } },
      // MCP and API; the same sizes cost $35 and $110
      { name: 'Business', users: -1, monthlyTotals: { 5: 35, 15: 110 } },
    ],
  },
  // Planable prices each workspace (Basic holds 4 social pages, Pro 10) with unlimited users, so
  // a size takes as many Pro workspaces as its channels need. Its trial is the first 50 posts,
  // with no time limit (the copy's `glance.trial`). Interface: English only (help center);
  // MCP: planable.io/mcp-ecosystem.
  {
    slug: 'planable',
    name: 'Planable',
    logo: '/logos/planable.png',
    source: { url: 'https://planable.io/pricing/', checked: '2026-12-10' },
    trialDays: null,
    free: null,
    discountAbove: null,
    plans: [
      { name: 'Basic', perPlanMonthly: 39, users: -1, monthlyTotals: {} },
      // one, two and four workspaces of 10 pages
      { name: 'Pro', perPlanMonthly: 59, users: -1, monthlyTotals: { 5: 59, 15: 2 * 59, 40: 4 * 59 } },
    ],
  },
  // Post Araby prices whole plans, in US dollars outside Egypt and pounds inside it. Each plan
  // has set channels and team members besides the owner (BASE 3 and 1, PRO 6 and 2, Enterprise
  // 15 and 3); more are bought in the app at prices its pages don't state, so a team of 5 and
  // 40 channels show a dash. Its pages disagree on a free plan (the copy says so).
  {
    slug: 'post-araby',
    name: 'Post Araby',
    logo: '/logos/postaraby.png',
    source: { url: 'https://www.postaraby.com/en/pricing', checked: '2026-12-10' },
    trialDays: 7,
    free: null,
    discountAbove: null,
    plans: [
      { name: 'BASE', perPlanMonthly: 14, users: 2, monthlyTotals: {} },
      { name: 'PRO', perPlanMonthly: 23, users: 3, monthlyTotals: { 5: 23 } },
      { name: 'Enterprise', perPlanMonthly: 69, users: 4, monthlyTotals: { 15: 69 } },
    ],
  },
  // Postilik prices whole plans and sizes them by networks, "locations" and team members, not
  // accounts, so the table can't say which plan covers a size and shows dashes. A team of 5
  // needs Group (12 team members). No trial "at the moment" (its FAQ). Interface: Arabic, French
  // and English (postilik.com); MCP isn't mentioned on its pages.
  {
    slug: 'postilik',
    name: 'Postilik',
    logo: '/logos/postilik.svg',
    source: { url: 'https://postilik.com/en/pricing', checked: '2026-12-10' },
    trialDays: 0,
    free: null,
    discountAbove: null,
    plans: [
      { name: 'Essential', perPlanMonthly: 15, users: 1, monthlyTotals: {} },
      { name: 'Group', perPlanMonthly: 50, users: 13, monthlyTotals: {} },
    ],
  },
  // SocialPilot prices whole plans with set accounts and users (Essentials 7 and 1, Standard 15
  // and 3, Ultimate 50 and unlimited); extra accounts are "$4 per month" (sold in bundles of 5),
  // extra users "$5 per month" on Standard and Premium. Read on /plans, its canonical pricing
  // page: a live A/B test sends some visitors to a noindex /pricing with other plans. MCP:
  // socialpilot.co/mcp-server ("included on every plan"). Its pages don't list interface languages.
  {
    slug: 'socialpilot',
    name: 'SocialPilot',
    logo: '/logos/socialpilot.svg',
    source: { url: 'https://www.socialpilot.co/plans', checked: '2026-12-10' },
    trialDays: 14,
    free: null,
    discountAbove: null,
    plans: [
      { name: 'Essentials', perPlanMonthly: 30, perExtraChannelMonthly: 4, users: 1, monthlyTotals: { 5: 30 } },
      // 15 accounts and 3 users, plus 2 extra users for a team of 5
      { name: 'Standard', perPlanMonthly: 50, users: -1, monthlyTotals: { 15: 50 + 2 * 5 } },
      // 50 accounts and unlimited users
      { name: 'Ultimate', perPlanMonthly: 200, users: -1, monthlyTotals: { 40: 200 } },
    ],
  },
  // SocialBee prices whole plans (Bootstrap 5 profiles and 1 user, Accelerate 10, Pro 25) with
  // add-ons on every plan: "Profiles (set of 5)" $15 a month and a user $10 a month. 15 channels
  // for a team of 5 is Bootstrap with 2 sets and 4 users; 40 channels for any team depends on the
  // users added, so it's left out. Interface: English only, with right-to-left writing in the
  // post editor (help center). No MCP or public API on its pages.
  {
    slug: 'socialbee',
    name: 'SocialBee',
    logo: '/logos/socialbee.png',
    source: { url: 'https://socialbee.com/pricing/', checked: '2026-12-10' },
    trialDays: 14,
    free: null,
    discountAbove: null,
    plans: [
      { name: 'Bootstrap', perPlanMonthly: 29, users: -1, monthlyTotals: { 5: 29, 15: 29 + 2 * 15 + 4 * 10 } },
      { name: 'Pro', perPlanMonthly: 99, users: -1, monthlyTotals: {} },
    ],
  },
  // Sendible prices whole plans sized by workspaces ("Every Workspace adds 6 social profiles":
  // Core 6, Plus 18, Premium 42), with "Unlimited users on all plans" on its pricing page (older
  // help articles describe a base number of users; the copy follows the pricing page). Dashboard
  // languages: pricing page FAQ; Arabic removed in February 2025 (help center Releases). API and
  // MCP connector "in the works" (pricing FAQ).
  {
    slug: 'sendible',
    name: 'Sendible',
    logo: '/logos/sendible.png',
    source: { url: 'https://www.sendible.com/pricing', checked: '2026-12-11' },
    trialDays: 14,
    free: null,
    discountAbove: null,
    plans: [
      { name: 'Core', perPlanMonthly: 35, users: -1, monthlyTotals: { 5: 35 } },
      { name: 'Plus', perPlanMonthly: 99, users: -1, monthlyTotals: { 15: 99 } },
      { name: 'Premium', perPlanMonthly: 199, users: -1, monthlyTotals: { 40: 199 } },
    ],
  },
  // Vista Social prices whole plans with set profiles and users (Professional 15 and 2, Advanced
  // 30 and 3, Scale 70 and 4). Professional and Advanced can't add users, and Scale adds them
  // through support at no published price, so a team of 5 and 40 channels for any team show a
  // dash. Interface languages (Arabic, right to left): help center; MCP on all plans: help center.
  {
    slug: 'vista-social',
    name: 'Vista Social',
    logo: '/logos/vista-social.png',
    source: { url: 'https://vistasocial.com/pricing/', checked: '2026-12-11' },
    trialDays: 14,
    free: null,
    discountAbove: null,
    plans: [
      { name: 'Professional', perPlanMonthly: 99, users: 2, monthlyTotals: { 5: 99 } },
      { name: 'Advanced', perPlanMonthly: 199, users: 3, monthlyTotals: { 15: 199 } },
      { name: 'Scale', perPlanMonthly: 449, users: 4, monthlyTotals: { 40: 449 } },
    ],
  },
];

export const competitorBySlug = (slug: string) => COMPETITORS.find((c) => c.slug === slug);

/** The sizes the price table compares: channels and people. One row each, labelled by the
    page's `pricing.sizes`; -1 people = as many as the plan allows. */
export const COMPARE_SIZES = [
  { channels: 5, people: 1 },
  { channels: 15, people: 5 },
  { channels: 40, people: -1 },
] as const;
export type CompareSize = (typeof COMPARE_SIZES)[number];
type CompareChannels = CompareSize['channels'];

/** Their cheapest plan for enough people that the pricing page prices at this many channels
    (users -1 = unlimited, people -1 = any size of team). Undefined when no plan has a total at
    this size for enough people, and the table shows a dash. */
export function theirPlan(facts: CompetitorFacts, size: CompareSize) {
  const fits = (plan: CompetitorPlan) => plan.users < 0 || (size.people > 0 && plan.users >= size.people);
  return facts.plans.find((plan) => fits(plan) && plan.monthlyTotals[size.channels] !== undefined);
}
