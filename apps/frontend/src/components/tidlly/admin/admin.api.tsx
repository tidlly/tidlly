'use client';

// Data hooks for the super-admin console (GET /admin/console/*): one TanStack
// Query hook per resource. The provider is in admin.layout.tsx; the rest of
// the app stays on SWR.
import { useCallback } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { emptyQuery, tableQueryString } from './ui';
import type { PricingInterface } from '@gitroom/nestjs-libraries/database/prisma/subscriptions/pricing';

export type Tier = 'STANDARD' | 'PRO' | 'TEAM' | 'ULTIMATE';
export type RegistrationMode = 'open' | 'invite' | 'closed';

export interface AdminOverview {
  users: number;
  inactiveUsers: number;
  organizations: number;
  channels: number;
  disabledChannels: number;
  refreshNeeded: number;
  scheduled: number;
  failed24h: number;
  published24h: number;
  subscriptions: { tier: Tier; count: number }[];
}

export interface FeatureDefinition {
  key: string;
  label: string;
  description: string;
  group: string;
  hides: string;
  applied: boolean;
}

export interface Branding {
  instanceName: string;
  supportEmail: string;
  defaultLanguage: string;
  defaultTimezone: string;
  websiteUrl: string;
  termsUrl: string;
  privacyUrl: string;
  docsUrl: string;
  supportUrl: string;
  tutorialVideoUrl: string;
}

export type SalesAlertEvent =
  | 'signup'
  | 'trial'
  | 'payment'
  | 'paymentFailed'
  | 'cancelRequested'
  | 'subscriptionEnded'
  | 'checkoutAbandoned'
  | 'onboardingStalled'
  | 'dailySummary';

// Telegram sales alerts (admin only, not in the public settings)
export interface SalesAlerts {
  // -100… or @channelname; empty: nothing is sent
  chatId: string;
  events: Record<SalesAlertEvent, boolean>;
  onboardingStalledHours: number;
  checkoutAbandonedHours: number;
}

// A social sign-in button the admin can switch off. configured: the server
// has its keys (without them the button never shows, whatever the switch)
export interface AdminSignInMethod {
  key: 'google' | 'apple' | 'claude' | 'chatgpt';
  enabled: boolean;
  configured: boolean;
}

export interface AdminSettings {
  registration: { mode: RegistrationMode };
  features: Record<string, boolean>;
  branding: Branding;
  alerts: SalesAlerts;
  signIn: AdminSignInMethod[];
  featureDefinitions: FeatureDefinition[];
  env: {
    DISABLE_REGISTRATION: boolean;
    INVITE_ONLY_REGISTRATION: boolean;
    TIDLLY_DISABLED_FEATURES: string;
  };
}

export interface AdminProvider {
  identifier: string;
  name: string;
  enabled: boolean;
  position: number;
  saved: boolean;
  // In the focus list (FOCUS_PROVIDERS or TIDLLY_ENABLED_PROVIDERS)
  focus: boolean;
  // Position when no order is saved: the focus networks first, then upstream's order
  defaultPosition: number;
  hiddenByEnv: boolean;
  credentials: {
    needsCredentials: boolean;
    configured: boolean;
    env: { name: string; set: boolean }[];
    note?: string;
    fields: CredentialField[];
  };
}

// One provider app credential as the console sees it: never the value.
export interface CredentialField {
  name: string;
  set: boolean;
  source: 'console' | 'env' | null;
  unreadable: boolean;
  secret: boolean;
  last4: string | null;
  updatedAt: string | null;
  editable: boolean;
  envOnlyReason: string | null;
  usedBy: string[];
}

export interface AdminPlan {
  id: string;
  key: string;
  name: string;
  description: string | null;
  tier: Tier;
  // The list price, in dollars to the cent (19.99)
  monthlyPriceUsd: number;
  // Derived on the server from the monthly price and the yearly discount
  yearlyPriceUsd: number;
  // Charged instead while the founder window is open (null: no offer)
  founderMonthlyPriceUsd: number | null;
  // -1 unlimited, 0 none, null = the tier's static value
  webhooks: number | null;
  trialDays: number;
  mostPopular: boolean;
  // -1 unlimited, shared by all of the plan's workspaces
  channels: number;
  teamMembers: number;
  // workspaces one subscription covers, counting the first (-1 unlimited)
  workspaces: number;
  postsPerMonth: number;
  aiCredits: number;
  features: string[];
  providerPriceIdMonthly: string | null;
  providerPriceIdYearly: string | null;
  active: boolean;
  position: number;
}

export interface AdminOnboardingAnswers {
  source: string;
  sourceOther: string | null;
  role: string;
  roleOther: string | null;
  goal: string;
  goalOther: string | null;
  company: string | null;
  website: string | null;
  createdAt: string;
}

// GET /admin/console/onboarding: users per answer, and the latest ones with
// free text or a company
export interface AdminOnboarding {
  answered: number;
  sources: { value: string; count: number }[];
  roles: { value: string; count: number }[];
  goals: { value: string; count: number }[];
  recent: {
    id: string;
    sourceOther: string | null;
    roleOther: string | null;
    goalOther: string | null;
    company: string | null;
    website: string | null;
    role: string;
    createdAt: string;
    user: { id: string; email: string; name: string | null };
  }[];
}

export interface AdminUser {
  id: string;
  email: string;
  name: string | null;
  lastName: string | null;
  providerName: string;
  activated: boolean;
  isSuperAdmin: boolean;
  createdAt: string;
  lastOnline: string;
  // "About you" answers; null when skipped or never asked
  onboarding: AdminOnboardingAnswers | null;
  organizations: {
    id: string; // UserOrganization id — what impersonation takes
    role: 'USER' | 'ADMIN' | 'SUPERADMIN';
    disabled: boolean;
    organization: {
      id: string;
      name: string;
      subscription: {
        subscriptionTier: Tier;
        period: 'MONTHLY' | 'YEARLY';
        isLifetime: boolean;
        provider: string;
        cancelAt: string | null;
        deletedAt: string | null;
      } | null;
      _count: { Integration: number };
    };
  }[];
}

// GET /admin/console/users/:id/analytics. Posts, channels and AI credits are
// stored per workspace, not per user: every active member of a workspace sees
// the same workspace numbers.
export interface AdminUserAnalytics {
  totals: {
    posts: number;
    published: number;
    scheduled: number;
    drafts: number;
    failed: number;
    channels: number;
    aiCreditsUsed: number;
    aiCreditsPurchased: number;
  };
  // newest published post across the workspaces
  lastPostAt: string | null;
  workspaces: {
    id: string;
    name: string;
    role: 'USER' | 'ADMIN' | 'SUPERADMIN';
    // null = no live subscription (free)
    plan: {
      tier: Tier;
      period: 'MONTHLY' | 'YEARLY';
      isLifetime: boolean;
      provider: string;
      cancelAt: string | null;
    } | null;
    posts: {
      // every post that isn't deleted; also holds queued posts whose time passed
      total: number;
      published: number;
      // queued for a time still ahead
      scheduled: number;
      drafts: number;
      failed: number;
      // where the posts were created (web app, MCP, public API, CLI…)
      byMethod: {
        method: 'UNKNOWN' | 'WEB' | 'MCP' | 'API' | 'AUTOPOST' | 'CLI';
        count: number;
      }[];
    };
    lastPostAt: string | null;
    channels: {
      id: string;
      name: string;
      picture: string | null;
      providerIdentifier: string;
      disabled: boolean;
      refreshNeeded: boolean;
      createdAt: string;
    }[];
    aiCredits: {
      // credits charged, all time (monthly allowance + top-ups)
      used: number;
      // the part of `used` paid from bought top-ups
      purchasedUsed: number;
      // top-up credits bought
      purchased: number;
      // null action = charged before actions were recorded
      byAction: { action: string | null; credits: number }[];
    };
    // a key exists (every workspace gets one when created), not that it is used
    apiKeySet: boolean;
  }[];
  // apps (MCP clients) the user authorized
  connections: {
    id: string;
    app: {
      name: string;
      pictureUrl: string | null;
      // the known client it is (Claude, ChatGPT…), null when unrecognised
      client: string | null;
    };
    workspaceId: string;
    createdAt: string;
    revoked: boolean;
    revokedAt: string | null;
  }[];
}

// Every server-side admin list answers in this shape.
export interface AdminListPage<T> {
  total: number;
  page: number;
  pageSize: number;
  pages: number;
  items: T[];
}

export type AdminUsersPage = AdminListPage<AdminUser>;

export type SubscriptionStatus =
  | 'active'
  | 'trialing'
  | 'past_due'
  | 'cancelled'
  | 'lifetime'
  | 'none';

interface AdminSubscription {
  subscriptionTier: Tier;
  period: 'MONTHLY' | 'YEARLY';
  isLifetime: boolean;
  provider: string;
  identifier: string | null;
  cancelAt: string | null;
  totalChannels: number;
  // Stripe's status (null before it reported one) and the price it charges
  status: string | null;
  priceCents: number | null;
  createdAt: string;
  updatedAt?: string;
  deletedAt: string | null;
}

interface AdminLimits {
  planName: string | null;
  channels: number | null;
  members: number | null; // seats including the owner, -1 unlimited
}

export interface AdminOrganization {
  id: string;
  name: string;
  createdAt: string;
  paymentId: string | null;
  isTrailing: boolean;
  allowTrial: boolean;
  subscription: AdminSubscription | null;
  status: SubscriptionStatus;
  tier: Tier | null;
  owner: {
    membershipId: string;
    id: string;
    email: string;
    name: string | null;
  } | null;
  usage: { channels: number; members: number };
  limits: AdminLimits;
}

export interface AdminOrganizationDetail
  extends Omit<AdminOrganization, 'owner' | 'usage'> {
  users: {
    id: string; // UserOrganization id — what impersonation takes
    role: 'USER' | 'ADMIN' | 'SUPERADMIN';
    disabled: boolean;
    createdAt: string;
    user: {
      id: string;
      email: string;
      name: string | null;
      lastName: string | null;
      activated: boolean;
      isSuperAdmin: boolean;
      lastOnline: string;
    };
  }[];
  Integration: {
    id: string;
    name: string;
    providerIdentifier: string;
    picture: string | null;
    disabled: boolean;
    refreshNeeded: boolean;
    inBetweenSteps: boolean;
    createdAt: string;
  }[];
  usage: {
    publishedMonth: number;
    publishedTotal: number;
    scheduled: number;
    failed30d: number;
  };
}

// Upstream's own GET /admin/errors (already server-side paged and filtered).
export interface AdminErrorRow {
  id: string;
  message: string;
  body: string;
  platform: string;
  postId: string;
  createdAt: string;
  organization: {
    id: string;
    name: string;
    users: { user: { id: string; email: string; name: string | null } }[];
  };
  post: { id: string; content: string | null };
}

export interface AdminErrorsPage {
  items: AdminErrorRow[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

// One GET per resource, cached by its path under ['admin', path]. `keep`
// shows the previous page of a list while the next one loads. `setData`
// writes what a save returned into the cache, so the page needn't refetch.
const useAdminQuery = <T,>(path: string | null, keep = false) => {
  const fetch = useFetch();
  const client = useQueryClient();
  const query = useQuery<T, Error>({
    queryKey: ['admin', path],
    enabled: !!path,
    queryFn: async () => {
      const res = await fetch(path!);
      if (!res.ok) {
        throw new Error(await readError(res));
      }
      return res.json();
    },
    placeholderData: keep ? keepPreviousData : undefined,
  });
  const setData = useCallback(
    (next: T) => {
      client.setQueryData<T>(['admin', path], next);
    },
    [client, path]
  );
  // A hook without a path (nothing open) has nothing to fetch.
  const refetch = useCallback(async () => {
    if (path) await query.refetch();
  }, [path, query.refetch]);
  return { ...query, refetch, setData };
};

export const useAdminOverview = () =>
  useAdminQuery<AdminOverview>('/admin/console/overview');

// What was created inside a range of days, in the equal range before it, and
// the sign-ups per day
export interface AdminGrowth {
  from: string;
  to: string;
  users: number;
  organizations: number;
  // the ones still there: a cancelled subscription's row is gone
  subscriptions: number;
  previous: { users: number; organizations: number; subscriptions: number };
  days: { day: string; users: number }[];
}

// `from` and `to` are YYYY-MM-DD days.
export const useAdminGrowth = (from: string, to: string) =>
  useAdminQuery<AdminGrowth>(`/admin/console/growth?from=${from}&to=${to}`);

export const useAdminOnboarding = () =>
  useAdminQuery<AdminOnboarding>('/admin/console/onboarding');

export const useAdminSettings = () =>
  useAdminQuery<AdminSettings>('/admin/console/settings');

export const useAdminProviders = () =>
  useAdminQuery<AdminProvider[]>('/admin/console/providers');

export interface AdminPlansData {
  plans: AdminPlan[];
  yearlyDiscountPercent: number;
  // Live subscriptions per tier
  subscribers: Record<string, number>;
  stripePricing: PricingInterface;
  founderWindow: { cap: number; startsAt: string | null; endsAt: string | null };
  founder: { open: boolean; cap: number; spotsLeft: number; endsAt: string | null };
}

export const useAdminPlans = () =>
  useAdminQuery<AdminPlansData>('/admin/console/plans');

// ── Free launch: payments switch, free plan, cap and waitlist ───────────────
export interface AdminAccessSettings {
  payments: boolean;
  freePlan: {
    enabled: boolean;
    channels: number;
    members: number;
    aiCredits: number;
    // -1: unlimited
    postsPerMonth: number;
  };
  // null: no cap
  cap: number | null;
  // workspaces created before it keep full access (early access)
  cutoff: string | null;
}

export interface AdminAccess {
  settings: AdminAccessSettings;
  stripeConfigured: boolean;
  paymentsEnabled: boolean;
  // `skipped`: referral codes and invited teammates, outside the cap
  counts: { used: number; cap: number | null; skipped: number; waitlisted: number };
}

export interface AdminWaitlisted {
  id: string;
  name: string;
  createdAt: string;
  waitlistedAt: string;
  position: number;
  owner: { id: string; email: string; name: string | null } | null;
}

export const useAdminAccess = () =>
  useAdminQuery<AdminAccess>('/admin/console/access');

export const useAdminWaitlist = (query: string) =>
  useAdminQuery<AdminListPage<AdminWaitlisted>>(`/admin/console/access/waitlist?${query}`, true);

// `query` is tableQueryString(...) from the DataTable.
export const useAdminUsers = (query: string) =>
  useAdminQuery<AdminUsersPage>(`/admin/console/users?${query}`, true);

// A user that isn't on the current page (opened from search or a link).
export const useAdminUser = (id: string | null) =>
  useAdminQuery<AdminUser>(id ? `/admin/console/users/${encodeURIComponent(id)}` : null);

export const useAdminUserAnalytics = (id: string | null) =>
  useAdminQuery<AdminUserAnalytics>(id ? `/admin/console/users/${encodeURIComponent(id)}/analytics` : null);

export const useAdminOrganizations = (query: string) =>
  useAdminQuery<AdminListPage<AdminOrganization>>(`/admin/console/organizations?${query}`, true);

export const useAdminOrganization = (id: string | null) =>
  useAdminQuery<AdminOrganizationDetail>(id ? `/admin/console/organizations/${id}` : null);

export const useAdminErrors = (query: string) =>
  useAdminQuery<AdminErrorsPage>(`/admin/errors?${query}`, true);

// Upstream's GET /admin/stats: totals per platform inside a date range.
export interface AdminStatsBlock {
  total: number;
  perSocial: { provider: string; count: number }[];
}

export interface AdminStats {
  from: string;
  to: string;
  errors: AdminStatsBlock;
  posts: AdminStatsBlock;
  connected: AdminStatsBlock;
  // distinct workspaces and channels that published or scheduled in the range
  publishingAccounts?: AdminStatsBlock;
  scheduledAccounts?: AdminStatsBlock;
  publishingChannels?: AdminStatsBlock;
  scheduledChannels?: AdminStatsBlock;
  // keyed by where the post was created (web, API, MCP…) and by client app
  activeOrgsBySource?: AdminStatsBlock;
  connectedClients?: AdminStatsBlock;
}

// `from` and `to` are YYYY-MM-DD days. `unknownOnly` narrows the error counts
// to "Unknown Error" failures.
export const useAdminStats = (from: string, to: string, unknownOnly = false) =>
  useAdminQuery<AdminStats>(`/admin/stats?from=${from}&to=${to}${unknownOnly ? '&unknownOnly=true' : ''}`);

// "linkedin-page" → "Linkedin page"
export const platformName = (id: string) => {
  const text = id.replace(/[-_]/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
};

export const useAdminErrorPlatforms = () =>
  useAdminQuery<string[]>('/admin/errors/platforms');

// Top-bar search: a few organizations and users matching the text.
export const useAdminSearchOrganizations = (search: string) =>
  useAdminQuery<AdminListPage<AdminOrganization>>(search
      ? `/admin/console/organizations?pageSize=5&search=${encodeURIComponent(search)}`
      : null, true);

export const useAdminSearchUsers = (search: string) =>
  useAdminQuery<AdminUsersPage>(search
      ? `/admin/console/users?pageSize=5&search=${encodeURIComponent(search)}`
      : null, true);

// CSV export of a whole server-side query: every page at the maximum size,
// capped so a click can't pull an unbounded table.
const EXPORT_MAX_PAGES = 50;
export const useExportAll = () => {
  const fetch = useFetch();
  return useCallback(
    async <T,>(path: string, query: string, sizeParam = 'pageSize'): Promise<T[]> => {
      const all: T[] = [];
      const params = new URLSearchParams(query);
      params.set(sizeParam, '100');
      for (let page = 0; page < EXPORT_MAX_PAGES; page++) {
        params.set('page', String(page));
        const res = await fetch(`${path}?${params.toString()}`);
        if (!res.ok) {
          throw new Error(await readError(res));
        }
        const body: { items: T[]; total: number } = await res.json();
        all.push(...body.items);
        if (all.length >= body.total || !body.items.length) {
          break;
        }
      }
      return all;
    },
    []
  );
};

// Nest returns { message } (string or validation list) on errors.
export const readError = async (res: Response) => {
  try {
    const body = await res.json();
    const message = Array.isArray(body?.message)
      ? body.message.join(', ')
      : body?.message;
    return message || `Request failed (${res.status})`;
  } catch {
    return `Request failed (${res.status})`;
  }
};

// Mutations: returns the parsed body, or throws with the server's message.
export const useAdminMutation = () => {
  const fetch = useFetch();
  return useCallback(
    async <T = unknown,>(
      path: string,
      method: 'POST' | 'PUT' | 'DELETE',
      body?: unknown
    ): Promise<T> => {
      const res = await fetch(path, {
        method,
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      });
      if (!res.ok) {
        throw new Error(await readError(res));
      }
      const text = await res.text();
      return (text ? JSON.parse(text) : undefined) as T;
    },
    []
  );
};

// ── Growth: partners program (GET /admin/console/partners|referrals|payouts) ──
export type PartnerKind = 'REFERRER' | 'AFFILIATE';
export type PartnerStatus = 'ACTIVE' | 'SUSPENDED';
export type ReferralStatus = 'SIGNED_UP' | 'PAID' | 'QUALIFIED' | 'REJECTED' | 'REFUNDED';

export interface AdminPartner {
  id: string;
  organizationId: string;
  userId: string;
  kind: PartnerKind;
  status: PartnerStatus;
  code: string;
  tier: number;
  // percent set by an admin; null = the tier's rate
  commissionRate: number | null;
  commissionMonths: number;
  ambassador: boolean;
  country: string | null;
  mawthooqNumber: string | null;
  payoutPreference: 'BALANCE' | 'CASH';
  payoutMethod: string | null;
  taxFormAcceptedAt: string | null;
  approvedAt: string | null;
  createdAt: string;
  organization: { id: string; name: string } | null;
  user: { id: string; email: string; name: string | null } | null;
  referrals: number;
  qualified: number;
  paying: number;
  // USD cents
  pendingCents: number;
  availableCents: number;
  paidCents: number;
  // ladder steps applied by hand in Stripe (next_plan_year, founder_for_life)
  manualRewards: { id: string; step: number | null; note: string | null; createdAt: string }[];
}

export interface AdminReferral {
  id: string;
  organizationId: string;
  userId: string | null;
  source: 'LINK' | 'CODE';
  status: ReferralStatus;
  signedUpAt: string;
  firstPaidAt: string | null;
  qualifiedAt: string | null;
  rejectionReason: string | null;
  // shared_ip, shared_agent
  fraudFlags: string[];
  organization: { id: string; name: string | null };
  partner: {
    id: string;
    code: string;
    kind: PartnerKind;
    organizationId: string;
    organizationName: string | null;
  };
  invoices: number;
}

export interface AdminPayoutRow {
  id: string;
  partnerId: string;
  amountCents: number;
  // wise | payoneer | bank | manual | balance
  method: string;
  reference: string | null;
  status: 'PAID' | 'CANCELLED';
  paidAt: string | null;
  createdAt: string;
  partner: { code: string; organizationId: string };
  organization: string | null;
}

// An affiliate due a cash payout this month (details only in the CSV export)
export interface AdminDuePayout {
  partnerId: string;
  code: string;
  organization: string | null;
  email: string | null;
  country: string | null;
  mawthooqNumber: string | null;
  method: string | null;
  ready: boolean;
  amountCents: number;
  rewards: number;
}

export interface AdminPayoutsData extends AdminListPage<AdminPayoutRow> {
  due: AdminDuePayout[];
  minimumCents: number;
}

// The query of a list's total for one filter (page size 1; only `total` is
// read). Feeds the summary strips above the Growth tables.
export const countQuery = (filters: Record<string, string> = {}) =>
  tableQueryString({ ...emptyQuery(1), filters });

export const useAdminPartners = (query: string) =>
  useAdminQuery<AdminListPage<AdminPartner>>(`/admin/console/partners?${query}`, true);

export const useAdminReferrals = (query: string) =>
  useAdminQuery<AdminListPage<AdminReferral>>(`/admin/console/referrals?${query}`, true);

export const useAdminPayouts = (query: string) =>
  useAdminQuery<AdminPayoutsData>(`/admin/console/payouts?${query}`, true);

// A file the API sends as an attachment (CSV exports), saved through the
// browser with the session cookie
export const useAdminDownload = () => {
  const fetch = useFetch();
  return useCallback(async (path: string, filename: string) => {
    const res = await fetch(path);
    if (!res.ok) {
      throw new Error(await readError(res));
    }
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, []);
};

export const date = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    : '—';

export const TIER_LABEL: Record<string, string> = {
  FREE: 'Free',
  STANDARD: 'Standard',
  PRO: 'Pro',
  TEAM: 'Team',
  ULTIMATE: 'Ultimate',
};

// "About you" onboarding answers (OnboardingAnswersDto values)
export const ONBOARDING_LABEL: Record<
  'source' | 'role' | 'goal',
  Record<string, string>
> = {
  source: {
    tiktok: 'TikTok',
    instagram: 'Instagram',
    youtube: 'YouTube',
    linkedin: 'LinkedIn',
    x: 'X',
    facebook: 'Facebook',
    google: 'Google search',
    ai_assistant: 'AI assistant',
    friend: 'Friend or colleague',
    other: 'Other',
  },
  role: {
    creator: 'Creator',
    freelancer: 'Freelancer',
    agency: 'Agency',
    small_business: 'Small business',
    company_team: 'Company team',
    other: 'Other',
  },
  goal: {
    grow_audience: 'Grow an audience',
    save_time: 'Save time',
    manage_clients: 'Manage clients',
    grow_business: 'Grow a business',
    other: 'Other',
  },
};

// An answer with its "other" text, e.g. "Other: a podcast"
export const onboardingAnswer = (
  question: 'source' | 'role' | 'goal',
  value: string,
  other?: string | null
) => {
  const label = ONBOARDING_LABEL[question][value] || value;
  return other ? `${label}: ${other}` : label;
};

// ── Website: blog posts (GET /admin/console/blog) ───────────────────────────
// What the landing site's post page needs (apps/landing lib/posts.ts and
// PostCopy in content/types.ts), with the body as a rich-text document
// written in the editor instead of fixed sections.
export type BlogLang = 'en' | 'ar';
export type BlogKind = 'news' | 'article';
export type BlogCover = 'green' | 'gold' | 'ink';
// SCHEDULED goes live by itself at publishAt: the site lists a post once its
// time has passed
export type BlogStatus = 'DRAFT' | 'SCHEDULED' | 'PUBLISHED';

// The body: a TipTap (ProseMirror) document. Paragraphs, h2/h3 headings,
// lists, quotes, code, dividers and images with alt text and a caption.
export interface BlogNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: BlogNode[];
  text?: string;
  marks?: { type: string; attrs?: Record<string, unknown> }[];
}

export interface BlogImage {
  url: string;
  alt: string;
  width?: number;
  height?: number;
}

export interface BlogPostInput {
  slug: string;
  lang: BlogLang;
  kind: BlogKind;
  h1: string;
  intro: string;
  content: BlogNode;
  takeaways: string[];
  faq: { title: string; content: string }[];
  sources: { label: string; url: string; checked: string }[];
  // The cover: an uploaded image (also the share image), or else the site's
  // drawn cover with a few words on one of three colours
  coverImage: BlogImage | null;
  cover: BlogCover;
  coverText: string;
  // Search
  title: string;
  description: string;
  focusKeyphrase: string;
  canonicalUrl: string;
  // Sharing and the blog page
  excerpt: string;
  ogTitle: string;
  ogDescription: string;
  // The same post in the other language, linked both ways (hreflang)
  translationId: string | null;
}

export interface AdminBlogPost extends BlogPostInput {
  id: string;
  status: BlogStatus;
  // When it goes or went live (ISO), null while a draft
  publishAt: string | null;
  updatedAt: string;
}

// A row of the list: no body
export type AdminBlogPostSummary = Pick<
  AdminBlogPost,
  'id' | 'slug' | 'lang' | 'kind' | 'status' | 'publishAt' | 'h1' | 'coverImage' | 'cover' | 'coverText' | 'translationId' | 'updatedAt'
>;

export const useAdminBlogPosts = () =>
  useAdminQuery<AdminBlogPostSummary[]>('/admin/console/blog');

export const useAdminBlogPost = (id: string | null) =>
  useAdminQuery<AdminBlogPost>(id ? `/admin/console/blog/${id}` : null);
