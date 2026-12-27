import { Injectable, OnModuleInit } from '@nestjs/common';
import { AccessRepository } from '@gitroom/nestjs-libraries/database/prisma/tidlly/access.repository';
import { PlatformSettingsService } from '@gitroom/nestjs-libraries/database/prisma/tidlly/platform-settings.service';
import { EmailService } from '@gitroom/nestjs-libraries/services/email.service';
import {
  PlansService,
  UNLIMITED,
} from '@gitroom/nestjs-libraries/database/prisma/tidlly/plans.service';
import {
  AccessSettings,
  FreePlanLimits,
  stripeConfigured,
} from '@gitroom/nestjs-libraries/database/prisma/tidlly/tidlly.defaults';

// How a workspace's limits are decided:
// - early: full access, like an install without billing (no plan, created
//   before the early-access cutoff, or nothing is enforced on this server)
// - free:  the free plan's limits (no plan, created after the cutoff)
// - plan:  its subscription tier's limits (paid or granted from /admin)
// - none:  no plan and no free plan: upstream's FREE tier (the paywall)
export type AccessMode = 'early' | 'free' | 'plan' | 'none';

export interface AccessOrganization {
  // with parentId: a workspace created from another one (its access is that
  // workspace's plan, while the plan covers it)
  id?: string;
  parentId?: string | null;
  createdAt: Date | string;
  waitlistedAt?: Date | string | null;
  subscription?: {
    subscriptionTier: string;
    deletedAt?: Date | string | null;
  } | null;
}

export interface OrganizationAccess {
  mode: AccessMode;
  // The pricing tier its limits come from (early: ULTIMATE, free/none: FREE)
  tier: string;
  waitlisted: boolean;
  // Set when the free plan applies
  freePlan: FreePlanLimits | null;
  // A workspace created from another one that the plan no longer covers
  // (cancelled, or fewer workspaces than exist): no plan until it does again
  paused?: boolean;
}

const PAUSED: OrganizationAccess = {
  mode: 'none',
  tier: 'FREE',
  waitlisted: false,
  freePlan: null,
  paused: true,
};

// The one place that answers "are payments on" and "which limits apply to
// this workspace". Replaces the STRIPE_PUBLISHABLE_KEY checks that used to be
// spread over the app.
@Injectable()
export class AccessService implements OnModuleInit {
  constructor(
    private _settings: PlatformSettingsService,
    private _repository: AccessRepository,
    private _emailService: EmailService,
    private _plans: PlansService
  ) {}

  async onModuleInit() {
    try {
      await this._settings.ensureAccessCutoff();
    } catch (err) {
      // Settings table missing (fresh install before `prisma db push`): every
      // workspace keeps full access until a later boot stamps the cutoff
      console.error('access_cutoff_not_set', {
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  getSettings() {
    return this._settings.getAccess();
  }

  // The free plan as the pricing pages show it (null: no free plan).
  // Unlimited posts are sent as -1, like a plan's.
  async publicFreePlan() {
    const { freePlan } = await this._settings.getAccess();
    return freePlan.enabled
      ? {
          channels: freePlan.channels,
          members: freePlan.members,
          aiCredits: freePlan.aiCredits,
          postsPerMonth: freePlan.postsPerMonth,
        }
      : null;
  }

  // Checkout, trials, the paywall and every upgrade button
  async paymentsEnabled() {
    return stripeConfigured() && (await this._settings.getAccess()).payments;
  }

  async forOrganization(org: AccessOrganization): Promise<OrganizationAccess> {
    // a workspace created from another one: its plan, while the plan covers it
    if (org.parentId && org.id) {
      return (await this.forOrganizationId(org.id)) || PAUSED;
    }
    const access = await this._settings.getAccess();
    const waitlisted = !!org.waitlistedAt;
    const tier =
      org.subscription && !org.subscription.deletedAt
        ? org.subscription.subscriptionTier
        : null;
    // Without a cutoff (setting unreadable or not stamped yet) every
    // workspace keeps full access: what the server did before
    const early =
      !access.cutoff ||
      new Date(org.createdAt).getTime() < new Date(access.cutoff).getTime();
    const result = (mode: AccessMode, tierName: string): OrganizationAccess => ({
      mode,
      tier: tierName,
      waitlisted,
      freePlan:
        mode === 'free'
          ? {
              channels: access.freePlan.channels,
              members: access.freePlan.members,
              aiCredits: access.freePlan.aiCredits,
              postsPerMonth: access.freePlan.postsPerMonth,
            }
          : null,
    });

    if (!stripeConfigured() && !access.freePlan.enabled) {
      return result('early', 'ULTIMATE');
    }
    if (tier) {
      // An early workspace's granted plan only limits it once Stripe is set
      // up (as before: without Stripe keys nothing was enforced)
      return early && !stripeConfigured()
        ? result('early', 'ULTIMATE')
        : result('plan', tier);
    }
    if (early) {
      return result('early', 'ULTIMATE');
    }
    return access.freePlan.enabled
      ? result('free', 'FREE')
      : result('none', 'FREE');
  }

  // The workspace whose plan applies to this one (itself, or the workspace it
  // was created from) and the workspaces sharing that plan's channels and
  // allowances: the ones the plan covers (a paused one counts for nothing)
  async workspaceFamily(organizationId: string) {
    const billingId = await this._repository.getBillingWorkspaceId(
      organizationId
    );
    const [children, access] = await Promise.all([
      this._repository.listChildWorkspaces(billingId),
      this.forOrganizationId(billingId),
    ]);
    const covered = access ? await this.coveredChildren(access) : 0;
    return {
      billingId,
      ids: [billingId, ...children.slice(0, covered).map((c) => c.id)],
    };
  }

  // Only the workspace whose plan applies (its subscription and AI credits)
  billingWorkspaceId(organizationId: string) {
    return this._repository.getBillingWorkspaceId(organizationId);
  }

  // Active channels across the workspaces a plan covers
  async sharedChannelsUsed(organizationId: string) {
    const family = await this.workspaceFamily(organizationId);
    return this._repository.countEnabledChannels(family.ids);
  }

  // The workspaces created from a workspace, oldest first
  childWorkspaces(parentId: string) {
    return this._repository.listChildWorkspaces(parentId);
  }

  // How many workspaces a tier covers, counting the paying one (UNLIMITED =
  // no limit)
  async workspacesOf(tier: string) {
    return (await this._plans.getPricing())[tier]?.workspaces ?? 1;
  }

  // How many of the workspaces created from a workspace its plan covers,
  // the oldest first (Infinity = all): its number of workspaces minus the
  // paying one. Without a plan none, unless nothing is limited on this server
  // (no Stripe).
  private async coveredChildren(access: OrganizationAccess) {
    if (access.waitlisted) {
      return 0;
    }
    if (access.mode === 'early') {
      return stripeConfigured() ? 0 : Infinity;
    }
    if (access.mode !== 'plan') {
      return 0;
    }
    const limit = await this.workspacesOf(access.tier);
    return limit >= UNLIMITED ? Infinity : Math.max(0, limit - 1);
  }

  // Whether a workspace's plan covers the workspace created `rank`-th from
  // it (0 = the first)
  private async coversWorkspace(access: OrganizationAccess, rank: number) {
    return rank < (await this.coveredChildren(access));
  }

  async forOrganizationId(id: string): Promise<OrganizationAccess | null> {
    const org = await this._repository.getOrganization(id);
    if (!org) {
      return null;
    }
    if (!('parent' in org)) {
      return this.forOrganization(org);
    }
    const access = await this.forOrganization(org.parent);
    return (await this.coversWorkspace(access, org.rank)) ? access : PAUSED;
  }

  // Whether the workspace may publish: anything but a waitlisted workspace or
  // one without any plan once Stripe is set up (upstream's rule)
  async canPublish(organizationId: string) {
    const access = await this.forOrganizationId(organizationId);
    if (!access) {
      return false;
    }
    return !access.waitlisted && access.mode !== 'none';
  }

  // A trial only exists while payments are on, and only for a workspace with
  // a plan (or upstream's FREE): the free plan and early access never count as
  // a trial, whatever Organization.isTrailing holds
  async trialApplies(access: OrganizationAccess) {
    return (
      (access.mode === 'plan' || access.mode === 'none') &&
      (await this.paymentsEnabled())
    );
  }

  // The channels a workspace's plan allows across all of its workspaces
  // (null = no limit): the subscription's stored limit, or the plan's own when
  // the plan was raised since (the stored one follows at the next renewal)
  async channelLimitFor(
    access: OrganizationAccess,
    totalChannels?: number | null
  ): Promise<number | null> {
    if (access.mode === 'early') {
      return null;
    }
    if (access.freePlan) {
      return access.freePlan.channels;
    }
    if (access.mode !== 'plan') {
      return 0;
    }
    const plan = (await this._plans.getPricing())[access.tier]?.channel ?? 0;
    return Math.max(totalChannels || 0, plan);
  }

  // Channels the workspace's plan allows (null = no limit). A workspace
  // created from another one carries that workspace's subscription.
  async channelLimit(
    org: AccessOrganization & {
      subscription?: { subscriptionTier: string; totalChannels?: number } | null;
    }
  ): Promise<number | null> {
    return this.channelLimitFor(
      await this.forOrganization(org),
      org.subscription?.totalChannels
    );
  }

  // The channel limit as one workspace sees it (the app compares it with the
  // workspace's own active channels): its own plus what the plan has left
  // across all of its workspaces. 10000 = no limit.
  async workspaceChannelLimit(
    org: AccessOrganization & {
      id: string;
      subscription?: { subscriptionTier: string; totalChannels?: number } | null;
    }
  ) {
    const limit = await this.channelLimit(org);
    if (limit === null) {
      return 10000;
    }
    const family = await this.workspaceFamily(org.id);
    if (family.ids.length < 2) {
      return limit;
    }
    const [own, all] = await Promise.all([
      this._repository.countEnabledChannels([org.id]),
      this._repository.countEnabledChannels(family.ids),
    ]);
    return own + Math.max(0, limit - all);
  }

  // ── Waitlist ───────────────────────────────────────────────────────────────

  // A new workspace waits when the free plan is full: free plan on, payments
  // off, and `cap` free workspaces created after the cutoff already have
  // access. Invited teammates and valid referral codes skip it (the caller
  // decides). Two sign-ups at the same moment can both get the last spot.
  async shouldWaitlist() {
    try {
      const access = await this._settings.getAccess();
      if (
        !access.freePlan.enabled ||
        access.cap === null ||
        !access.cutoff ||
        (await this.paymentsEnabled())
      ) {
        return false;
      }
      return (
        (await this._repository.countAdmitted(new Date(access.cutoff))) >=
        access.cap
      );
    } catch (err) {
      // never blocks a sign-up
      console.error('waitlist_check_failed', {
        error: err instanceof Error ? err.message : String(err),
      });
      return false;
    }
  }

  // 1 = next in line, null = not waitlisted
  async waitlistPosition(org: { waitlistedAt?: Date | string | null }) {
    if (!org.waitlistedAt) {
      return null;
    }
    return this._repository.waitlistPosition(new Date(org.waitlistedAt));
  }

  async waitlistPositionOf(organizationId: string) {
    const org = await this._repository.getOrganization(organizationId);
    return org ? this.waitlistPosition(org) : null;
  }

  async counts() {
    const access = await this._settings.getAccess();
    const cutoff = access.cutoff ? new Date(access.cutoff) : null;
    const [used, skipped, waitlisted] = await Promise.all([
      cutoff ? this._repository.countAdmitted(cutoff) : Promise.resolve(0),
      cutoff ? this._repository.countSkipped(cutoff) : Promise.resolve(0),
      this._repository.countWaitlisted(),
    ]);
    // `skipped`: free workspaces that came in with a referral code or a team
    // invite, outside the cap
    return { used, cap: access.cap, skipped, waitlisted };
  }

  async listWaitlist(page: number, pageSize: number) {
    const [total, organizations] = await this._repository.listWaitlisted(
      page * pageSize,
      pageSize
    );
    return {
      total,
      page,
      pageSize,
      pages: Math.max(1, Math.ceil(total / pageSize)),
      items: organizations.map(({ users, ...org }, i) => ({
        ...org,
        position: page * pageSize + i + 1,
        owner: users[0]?.user || null,
      })),
    };
  }

  async saveSettings(next: Omit<AccessSettings, 'cutoff'> & { cutoff?: string | null }, userId: string) {
    const current = await this._settings.getAccess();
    await this._settings.setAccess(
      {
        ...next,
        // keep the stamped cutoff unless the admin sent a new one
        cutoff: next.cutoff === undefined ? current.cutoff : next.cutoff,
      },
      userId
    );
    // A higher cap (or none) lets the oldest waiting workspaces in
    await this.fillOpenSpots();
    return this.adminState();
  }

  async adminState() {
    return {
      settings: await this._settings.getAccess(),
      stripeConfigured: stripeConfigured(),
      paymentsEnabled: await this.paymentsEnabled(),
      counts: await this.counts(),
    };
  }

  // Lets in as many of the oldest waiting workspaces as the cap has room
  // for; everyone once sign-ups no longer wait (free plan off, payments on,
  // no cap or no cutoff)
  private async fillOpenSpots() {
    const access = await this._settings.getAccess();
    const waiting = await this._repository.countWaitlisted();
    if (!waiting) {
      return;
    }
    const room =
      !access.freePlan.enabled ||
      access.cap === null ||
      !access.cutoff ||
      (await this.paymentsEnabled())
        ? waiting
        : access.cap -
          (await this._repository.countAdmitted(new Date(access.cutoff)));
    if (room <= 0) {
      return;
    }
    for (const org of await this._repository.oldestWaitlisted(room)) {
      await this.admit(org.id);
    }
  }

  // Lets one workspace in and tells its owners (once: an already admitted
  // workspace gets no second email). The email never fails the admission.
  async admit(organizationId: string) {
    const admitted = (await this._repository.admit(organizationId)) > 0;
    if (!admitted) {
      return { admitted: false };
    }
    try {
      for (const { user } of await this._repository.owners(organizationId)) {
        await this._emailService.sendTemplate(
          { email: user.email, language: user.language },
          'waitlistAdmitted',
          { name: user.name || '' },
          { dedupeKey: `waitlist_admitted_${organizationId}_${user.id}` }
        );
      }
    } catch (err) {
      console.error('waitlist_admitted_email_not_sent', {
        organization_id: organizationId,
        error: err instanceof Error ? err.message : String(err),
      });
    }
    return { admitted: true };
  }
}
