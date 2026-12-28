import { HttpException, Injectable } from '@nestjs/common';
import { AdminConsoleRepository } from '@gitroom/nestjs-libraries/database/prisma/tidlly/admin-console.repository';
import {
  PAYMENT_FAILED_STATUSES,
  SubscriptionService,
} from '@gitroom/nestjs-libraries/database/prisma/subscriptions/subscription.service';
import { PaymentService } from '@gitroom/nestjs-libraries/services/payment/payment.service';
import { PlansService } from '@gitroom/nestjs-libraries/database/prisma/tidlly/plans.service';
import {
  AdminListQueryDto,
  AdminOrganizationsQueryDto,
  AdminUsersQueryDto,
  OrganizationStatus,
} from '@gitroom/nestjs-libraries/dtos/tidlly/admin.list.dto';
import { AdminGrowthQueryDto } from '@gitroom/nestjs-libraries/dtos/tidlly/admin.console.dto';
import { Prisma } from '@prisma/client';
import dayjs from 'dayjs';
import { isEmail } from 'class-validator';
import { mcpClientFromRequest } from '@gitroom/helpers/utils/mcp.client.match';

const PAGE_SIZE = 20;
// The most days the Overview lists one by one
const GROWTH_MAX_DAYS = 365;

// Sortable columns per list. Anything else falls back to the first entry.
const USER_SORT: Record<
  string,
  (order: Prisma.SortOrder) => Prisma.UserOrderByWithRelationInput
> = {
  createdAt: (order) => ({ createdAt: order }),
  lastOnline: (order) => ({ lastOnline: order }),
  email: (order) => ({ email: order }),
  name: (order) => ({ name: order }),
};

const ORGANIZATION_SORT: Record<
  string,
  (order: Prisma.SortOrder) => Prisma.OrganizationOrderByWithRelationInput
> = {
  createdAt: (order) => ({ createdAt: order }),
  name: (order) => ({ name: order }),
  tier: (order) => ({ subscription: { subscriptionTier: order } }),
  cancelAt: (order) => ({ subscription: { cancelAt: order } }),
  channels: (order) => ({ Integration: { _count: order } }),
  members: (order) => ({ users: { _count: order } }),
};

export const paging = (query: AdminListQueryDto) => {
  const page = Math.max(0, query.page || 0);
  const pageSize = Math.min(100, Math.max(1, query.pageSize || PAGE_SIZE));
  return { page, pageSize, skip: page * pageSize };
};

// Whitelisted sort + a stable tie-breaker on id so pages never overlap.
export const sorting = <T>(
  map: Record<string, (order: Prisma.SortOrder) => T>,
  query: AdminListQueryDto
): T[] => {
  const known =
    !!query.sort && Object.prototype.hasOwnProperty.call(map, query.sort);
  const key = known ? query.sort! : Object.keys(map)[0];
  const order: Prisma.SortOrder = query.order || (known ? 'asc' : 'desc');
  return [map[key](order), { id: 'asc' } as T];
};

const subscriptionStatus = (org: {
  isTrailing: boolean;
  subscription: {
    isLifetime: boolean;
    cancelAt: Date | null;
    deletedAt: Date | null;
    status: string | null;
  } | null;
}): OrganizationStatus => {
  const sub = org.subscription;
  if (!sub || sub.deletedAt) {
    return 'none';
  }
  if (sub.isLifetime) {
    return 'lifetime';
  }
  // Stripe's own status wins: a failed renewal also sets isTrailing
  if (PAYMENT_FAILED_STATUSES.includes(sub.status || '')) {
    return 'past_due';
  }
  if (sub.cancelAt) {
    return 'cancelled';
  }
  return org.isTrailing ? 'trialing' : 'active';
};

@Injectable()
export class AdminConsoleService {
  constructor(
    private _repository: AdminConsoleRepository,
    private _subscriptionService: SubscriptionService,
    private _paymentService: PaymentService,
    private _plans: PlansService
  ) {}

  overview() {
    return this._repository.overview(new Date());
  }

  onboarding() {
    return this._repository.onboarding(20);
  }

  // The range is whole days, as /admin/stats reads them; the range before it
  // has the same number of days and ends the day before `from`.
  async growth(query: AdminGrowthQueryDto) {
    const last = query.to ? dayjs(query.to) : dayjs();
    const first = query.from ? dayjs(query.from) : last.subtract(29, 'day');
    // a range given backwards is read the other way round
    const from = (first.isAfter(last) ? last : first).startOf('day');
    const to = (first.isAfter(last) ? first : last).endOf('day');
    const length = to.diff(from, 'day') + 1;
    const before = from.subtract(length, 'day');

    const [current, previous, signups] = await Promise.all([
      this._repository.growth(from.toDate(), to.toDate()),
      this._repository.growth(
        before.toDate(),
        from.subtract(1, 'millisecond').toDate()
      ),
      this._repository.signups(from.toDate(), to.toDate()),
    ]);

    // the counts cover the whole range; the per-day list its last year at most
    const listed = Math.min(length, GROWTH_MAX_DAYS);
    const days = new Map<string, number>();
    for (let i = listed - 1; i >= 0; i--) {
      days.set(to.subtract(i, 'day').format('YYYY-MM-DD'), 0);
    }
    for (const user of signups) {
      const day = dayjs(user.createdAt).format('YYYY-MM-DD');
      if (days.has(day)) {
        days.set(day, days.get(day)! + 1);
      }
    }

    return {
      from: from.format('YYYY-MM-DD'),
      to: to.format('YYYY-MM-DD'),
      ...current,
      previous,
      days: [...days.entries()].map(([day, users]) => ({ day, users })),
    };
  }

  async listUsers(query: AdminUsersQueryDto) {
    const { page, pageSize, skip } = paging(query);
    const { total, users } = await this._repository.listUsers(
      query,
      sorting(USER_SORT, query),
      skip,
      pageSize
    );
    return {
      total,
      page,
      pageSize,
      pages: Math.max(1, Math.ceil(total / pageSize)),
      items: users,
    };
  }

  async getUser(id: string) {
    const user = await this._repository.getUser(id);
    if (!user) {
      throw new HttpException('User not found', 404);
    }
    return user;
  }

  // Posts, channels and AI credits of the workspaces the user is an active
  // member of, plus the apps (MCP clients) the user authorized. Workspace
  // numbers are shared by all its members: nothing here is stored per user.
  async userAnalytics(id: string) {
    const data = await this._repository.getUserAnalytics(id, new Date());
    if (!data) {
      throw new HttpException('User not found', 404);
    }

    const workspaces = data.memberships.map(({ role, organization }) => {
      const of = <T extends { organizationId: string }>(rows: T[]) =>
        rows.filter((row) => row.organizationId === organization.id);
      const states = of(data.states);
      const state = (name: string) =>
        states.find((s) => s.state === name)?._count._all || 0;
      const credits = of(data.credits);
      const live =
        organization.subscription && !organization.subscription.deletedAt
          ? organization.subscription
          : null;

      return {
        id: organization.id,
        name: organization.name,
        role,
        plan: live
          ? {
              tier: live.subscriptionTier,
              period: live.period,
              isLifetime: live.isLifetime,
              provider: live.provider,
              cancelAt: live.cancelAt,
            }
          : null,
        posts: {
          total: states.reduce((all, s) => all + s._count._all, 0),
          published: state('PUBLISHED'),
          scheduled: of(data.scheduled)[0]?._count._all || 0,
          drafts: state('DRAFT'),
          failed: state('ERROR'),
          byMethod: of(data.methods).map((m) => ({
            method: m.creationMethod,
            count: m._count._all,
          })),
        },
        lastPostAt: of(data.lastPublished)[0]?._max.publishDate || null,
        channels: of(data.channels).map(
          ({ organizationId, ...channel }) => channel
        ),
        aiCredits: {
          used: credits.reduce((all, c) => all + (c._sum.credits || 0), 0),
          purchasedUsed: credits.reduce(
            (all, c) => all + (c._sum.purchased || 0),
            0
          ),
          purchased: of(data.purchases)[0]?._sum.credits || 0,
          byAction: credits.map((c) => ({
            action: c.action,
            credits: c._sum.credits || 0,
          })),
        },
        apiKeySet: data.withApiKey.some((o) => o.id === organization.id),
      };
    });

    const sum = (pick: (workspace: (typeof workspaces)[number]) => number) =>
      workspaces.reduce((all, workspace) => all + pick(workspace), 0);

    return {
      totals: {
        posts: sum((w) => w.posts.total),
        published: sum((w) => w.posts.published),
        scheduled: sum((w) => w.posts.scheduled),
        drafts: sum((w) => w.posts.drafts),
        failed: sum((w) => w.posts.failed),
        channels: sum((w) => w.channels.length),
        aiCreditsUsed: sum((w) => w.aiCredits.used),
        aiCreditsPurchased: sum((w) => w.aiCredits.purchased),
      },
      lastPostAt: workspaces.reduce<Date | null>(
        (last, w) =>
          w.lastPostAt && (!last || w.lastPostAt > last) ? w.lastPostAt : last,
        null
      ),
      workspaces,
      connections: data.connections.map(({ oauthApp, revokedAt, ...row }) => ({
        id: row.id,
        app: {
          name: oauthApp.name,
          pictureUrl: oauthApp.picture?.path || null,
          client:
            mcpClientFromRequest(oauthApp.name, oauthApp.redirectUrl)?.client ||
            null,
        },
        workspaceId: row.organizationId,
        createdAt: row.createdAt,
        revoked: !!revokedAt,
        revokedAt,
      })),
    };
  }

  // Limits come from the Tidlly plan selling the tier (Plan.channels /
  // teamMembers, -1 = unlimited); a subscription's own totalChannels wins for
  // channels because that is what upstream enforces.
  private async limits() {
    const plans = await this._plans.getPublicPlans();
    return (tier: string | undefined, totalChannels: number | undefined) => {
      const plan = tier ? plans.find((p) => p.tier === tier) : undefined;
      return {
        planName: plan?.name || null,
        channels: totalChannels ?? plan?.channels ?? null,
        // Seats including the owner, like the member count it is shown
        // against (Plan.teamMembers counts members besides the owner)
        members: !plan
          ? null
          : plan.teamMembers < 0
          ? -1
          : plan.teamMembers + 1,
      };
    };
  }

  async listOrganizations(query: AdminOrganizationsQueryDto) {
    const { page, pageSize, skip } = paging(query);
    const [{ total, organizations }, limitsFor] = await Promise.all([
      this._repository.listOrganizations(
        query,
        sorting(ORGANIZATION_SORT, query),
        skip,
        pageSize
      ),
      this.limits(),
    ]);
    return {
      total,
      page,
      pageSize,
      pages: Math.max(1, Math.ceil(total / pageSize)),
      items: organizations.map(({ users, _count, ...org }) => {
        const live =
          org.subscription && !org.subscription.deletedAt
            ? org.subscription
            : null;
        return {
          ...org,
          status: subscriptionStatus(org),
          tier: live?.subscriptionTier || null,
          owner: users[0]
            ? { membershipId: users[0].id, ...users[0].user }
            : null,
          usage: { channels: _count.Integration, members: _count.users },
          limits: limitsFor(live?.subscriptionTier, live?.totalChannels),
        };
      }),
    };
  }

  async organizationDetail(id: string) {
    const [org, limitsFor] = await Promise.all([
      this._repository.getOrganizationDetail(id, new Date()),
      this.limits(),
    ]);
    if (!org) {
      throw new HttpException('Workspace not found', 404);
    }
    const live =
      org.subscription && !org.subscription.deletedAt ? org.subscription : null;
    return {
      ...org,
      status: subscriptionStatus(org),
      tier: live?.subscriptionTier || null,
      limits: limitsFor(live?.subscriptionTier, live?.totalChannels),
    };
  }

  // Deactivating signs the user out on their next request (the auth middleware
  // re-reads `activated`). Admins can't lock themselves or other super admins out.
  async setActivated(adminId: string, userId: string, activated: boolean) {
    if (adminId === userId) {
      throw new HttpException('You can’t deactivate your own account.', 400);
    }
    const user = await this._repository.getUserForAdmin(userId);
    if (!user) {
      throw new HttpException('User not found', 404);
    }
    if (user.isSuperAdmin) {
      throw new HttpException('Super admins can’t be deactivated here.', 400);
    }
    return this._repository.setActivated(userId, activated);
  }

  // The account an admin may send a deletion link to: someone else's, with
  // an email address, and not a super admin (they delete theirs in Settings)
  async deletionLinkUser(adminId: string, userId: string) {
    if (adminId === userId) {
      throw new HttpException(
        'Delete your own account from Settings instead.',
        400
      );
    }
    const user = await this._repository.getUserForDeletionLink(userId);
    if (!user) {
      throw new HttpException('User not found', 404);
    }
    if (user.isSuperAdmin) {
      throw new HttpException(
        'Super admins delete their own account from Settings.',
        400
      );
    }
    if (!isEmail(user.email)) {
      throw new HttpException('This user has no email address.', 400);
    }
    return user;
  }

  // Grants a plan without a payment, the same way upstream's admin "add
  // subscription" does. Workspaces paying through Stripe are refused: changing
  // only the database would leave Stripe charging the old plan.
  async setOrgTier(
    orgId: string,
    tier: 'FREE' | 'STANDARD' | 'PRO' | 'TEAM' | 'ULTIMATE'
  ) {
    const org = await this._repository.getOrgForAdmin(orgId);
    if (!org) {
      throw new HttpException('Workspace not found', 404);
    }
    if (org.subscription?.isLifetime) {
      throw new HttpException('This workspace has a lifetime deal.', 400);
    }
    if (org.paymentId?.startsWith('cus_')) {
      throw new HttpException(
        'This workspace pays through Stripe. Impersonate it and change the plan from Billing.',
        400
      );
    }

    const provider = this._paymentService.getDefaultProviderName('web');
    if (tier === 'FREE') {
      if (!org.subscription) {
        return { tier: 'FREE' };
      }
      // by workspace: granted plans have no Stripe customer to look up
      await this._subscriptionService.deleteSubscriptionByOrgId(
        org.id,
        org.subscription.provider
      );
      return { tier: 'FREE' };
    }

    await this._subscriptionService.addSubscription(org.id, tier, provider);
    return { tier };
  }
}
