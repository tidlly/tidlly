import { PrismaRepository } from '@gitroom/nestjs-libraries/database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  AdminOrganizationsQueryDto,
  AdminUsersQueryDto,
} from '@gitroom/nestjs-libraries/dtos/tidlly/admin.list.dto';
import { PAYMENT_FAILED_STATUSES } from '@gitroom/nestjs-libraries/database/prisma/subscriptions/subscription.service';

// What the console shows of a user: no password, tokens or API keys.
const USER_SELECT = {
  id: true,
  email: true,
  name: true,
  lastName: true,
  providerName: true,
  activated: true,
  isSuperAdmin: true,
  createdAt: true,
  lastOnline: true,
  // The "About you" onboarding answers (null when skipped or not asked yet)
  onboarding: {
    select: {
      source: true,
      sourceOther: true,
      role: true,
      roleOther: true,
      goal: true,
      goalOther: true,
      company: true,
      website: true,
      createdAt: true,
    },
  },
  organizations: {
    where: { organization: { deletedAt: null as Date | null } },
    select: {
      id: true,
      role: true,
      disabled: true,
      organization: {
        select: {
          id: true,
          name: true,
          subscription: {
            select: {
              subscriptionTier: true,
              period: true,
              isLifetime: true,
              provider: true,
              cancelAt: true,
              deletedAt: true,
            },
          },
          _count: {
            select: {
              Integration: { where: { deletedAt: null as Date | null } },
            },
          },
        },
      },
    },
  },
} satisfies Prisma.UserSelect;

// Read models for the super-admin console. Every query selects only the fields
// the console shows: no passwords, tokens or API keys.
@Injectable()
export class AdminConsoleRepository {
  constructor(
    private _user: PrismaRepository<'user'>,
    private _organization: PrismaRepository<'organization'>,
    private _integration: PrismaRepository<'integration'>,
    private _post: PrismaRepository<'post'>,
    private _subscription: PrismaRepository<'subscription'>,
    private _userOnboarding: PrismaRepository<'userOnboarding'>,
    private _credits: PrismaRepository<'credits'>,
    private _aiCreditPurchase: PrismaRepository<'aiCreditPurchase'>,
    private _oauthAuth: PrismaRepository<'oAuthAuthorization'>
  ) {}

  async overview(now: Date) {
    const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const [
      users,
      inactiveUsers,
      organizations,
      channels,
      disabledChannels,
      refreshNeeded,
      scheduled,
      failed24h,
      published24h,
      tiers,
    ] = await Promise.all([
      this._user.model.user.count({ where: { deletedAt: null } }),
      this._user.model.user.count({
        where: { deletedAt: null, activated: false },
      }),
      this._organization.model.organization.count({
        where: { deletedAt: null },
      }),
      this._integration.model.integration.count({
        where: { deletedAt: null },
      }),
      this._integration.model.integration.count({
        where: { deletedAt: null, disabled: true },
      }),
      this._integration.model.integration.count({
        where: { deletedAt: null, refreshNeeded: true },
      }),
      this._post.model.post.count({
        where: {
          deletedAt: null,
          parentPostId: null,
          state: 'QUEUE',
          publishDate: { gte: now },
        },
      }),
      this._post.model.post.count({
        where: {
          deletedAt: null,
          parentPostId: null,
          state: 'ERROR',
          updatedAt: { gte: dayAgo },
        },
      }),
      this._post.model.post.count({
        where: {
          deletedAt: null,
          parentPostId: null,
          state: 'PUBLISHED',
          publishDate: { gte: dayAgo, lte: now },
        },
      }),
      this._subscription.model.subscription.groupBy({
        by: ['subscriptionTier'],
        where: { deletedAt: null },
        _count: { _all: true },
      }),
    ]);

    return {
      users,
      inactiveUsers,
      organizations,
      channels,
      disabledChannels,
      refreshNeeded,
      scheduled,
      failed24h,
      published24h,
      subscriptions: tiers.map((t) => ({
        tier: t.subscriptionTier,
        count: t._count._all,
      })),
    };
  }

  // What was created between two moments: users, workspaces and
  // subscriptions (a cancelled subscription's row is gone, so only the ones
  // still there count)
  async growth(from: Date, to: Date) {
    const createdAt = { gte: from, lte: to };
    const [users, organizations, subscriptions] = await Promise.all([
      this._user.model.user.count({ where: { deletedAt: null, createdAt } }),
      this._organization.model.organization.count({
        where: { deletedAt: null, createdAt },
      }),
      this._subscription.model.subscription.count({
        where: { deletedAt: null, createdAt },
      }),
    ]);

    return { users, organizations, subscriptions };
  }

  // When each user of a range signed up (the service counts them per day)
  signups(from: Date, to: Date) {
    return this._user.model.user.findMany({
      where: { deletedAt: null, createdAt: { gte: from, lte: to } },
      select: { createdAt: true },
    });
  }

  // "About you" answers: users per source, role and goal, and the latest
  // answers that carry free text or a company
  async onboarding(latest: number) {
    const where = { user: { deletedAt: null as Date | null } };
    const [answered, sources, roles, goals, recent] = await Promise.all([
      this._userOnboarding.model.userOnboarding.count({ where }),
      this._userOnboarding.model.userOnboarding.groupBy({
        by: ['source'],
        where,
        _count: { _all: true },
      }),
      this._userOnboarding.model.userOnboarding.groupBy({
        by: ['role'],
        where,
        _count: { _all: true },
      }),
      this._userOnboarding.model.userOnboarding.groupBy({
        by: ['goal'],
        where,
        _count: { _all: true },
      }),
      this._userOnboarding.model.userOnboarding.findMany({
        where: {
          ...where,
          OR: [
            { sourceOther: { not: null } },
            { roleOther: { not: null } },
            { goalOther: { not: null } },
            { company: { not: null } },
            { website: { not: null } },
          ],
        },
        orderBy: { createdAt: 'desc' },
        take: latest,
        select: {
          id: true,
          sourceOther: true,
          roleOther: true,
          goalOther: true,
          company: true,
          website: true,
          role: true,
          createdAt: true,
          user: { select: { id: true, email: true, name: true } },
        },
      }),
    ]);

    return {
      answered,
      sources: sources.map((r) => ({ value: r.source, count: r._count._all })),
      roles: roles.map((r) => ({ value: r.role, count: r._count._all })),
      goals: goals.map((r) => ({ value: r.goal, count: r._count._all })),
      recent,
    };
  }

  private userWhere(query: AdminUsersQueryDto): Prisma.UserWhereInput {
    const q = (query.search || '').trim();
    return {
      deletedAt: null,
      ...(query.status ? { activated: query.status === 'active' } : {}),
      ...(query.role ? { isSuperAdmin: query.role === 'superadmin' } : {}),
      ...(q
        ? {
            OR: [
              { email: { contains: q, mode: 'insensitive' } },
              { name: { contains: q, mode: 'insensitive' } },
              { lastName: { contains: q, mode: 'insensitive' } },
              { id: q },
              {
                organizations: {
                  some: {
                    organization: { name: { contains: q, mode: 'insensitive' } },
                  },
                },
              },
            ],
          }
        : {}),
    };
  }

  async listUsers(
    query: AdminUsersQueryDto,
    orderBy: Prisma.UserOrderByWithRelationInput[],
    skip: number,
    take: number
  ) {
    const where = this.userWhere(query);
    const [total, users] = await Promise.all([
      this._user.model.user.count({ where }),
      this._user.model.user.findMany({
        where,
        orderBy,
        skip,
        take,
        select: USER_SELECT,
      }),
    ]);
    return { total, users };
  }

  // ── Organizations (subscribers) ────────────────────────────────────────────
  // Subscription status is derived from what upstream stores, in this order:
  // no live row → none, isLifetime → lifetime, Stripe status past_due/unpaid
  // → past_due, cancelAt → cancelled, Organization.isTrailing → trialing,
  // otherwise active.  Keep in sync with subscriptionStatus() in the service.
  private organizationWhere(
    query: AdminOrganizationsQueryDto
  ): Prisma.OrganizationWhereInput {
    const q = (query.search || '').trim();
    const live = { deletedAt: null as Date | null, isLifetime: false };
    // NOT IN drops NULL rows in SQL: a null status is "not failed"
    const notFailed: Prisma.SubscriptionWhereInput = {
      OR: [
        { status: null },
        { status: { notIn: PAYMENT_FAILED_STATUSES } },
      ],
    };
    const and: Prisma.OrganizationWhereInput[] = [{ deletedAt: null }];
    const none: Prisma.OrganizationWhereInput = {
      OR: [
        { subscription: { is: null } },
        { subscription: { is: { deletedAt: { not: null } } } },
      ],
    };

    switch (query.status) {
      case 'none':
        and.push(none);
        break;
      case 'lifetime':
        and.push({ subscription: { is: { deletedAt: null, isLifetime: true } } });
        break;
      case 'past_due':
        and.push({
          subscription: {
            is: { ...live, status: { in: PAYMENT_FAILED_STATUSES } },
          },
        });
        break;
      case 'cancelled':
        and.push({
          subscription: {
            is: { ...live, ...notFailed, cancelAt: { not: null } },
          },
        });
        break;
      case 'trialing':
        and.push({
          isTrailing: true,
          subscription: { is: { ...live, ...notFailed, cancelAt: null } },
        });
        break;
      case 'active':
        and.push({
          isTrailing: false,
          subscription: { is: { ...live, ...notFailed, cancelAt: null } },
        });
        break;
    }

    if (query.tier === 'NONE') {
      and.push(none);
    } else if (query.tier) {
      and.push({
        subscription: {
          is: { deletedAt: null, subscriptionTier: query.tier },
        },
      });
    }

    if (q) {
      and.push({
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { id: q },
          { paymentId: q },
          {
            users: {
              some: { user: { email: { contains: q, mode: 'insensitive' } } },
            },
          },
        ],
      });
    }
    return { AND: and };
  }

  async listOrganizations(
    query: AdminOrganizationsQueryDto,
    orderBy: Prisma.OrganizationOrderByWithRelationInput[],
    skip: number,
    take: number
  ) {
    const where = this.organizationWhere(query);
    const [total, organizations] = await Promise.all([
      this._organization.model.organization.count({ where }),
      this._organization.model.organization.findMany({
        where,
        orderBy,
        skip,
        take,
        select: {
          id: true,
          name: true,
          createdAt: true,
          paymentId: true,
          isTrailing: true,
          allowTrial: true,
          subscription: {
            select: {
              subscriptionTier: true,
              period: true,
              isLifetime: true,
              provider: true,
              identifier: true,
              cancelAt: true,
              totalChannels: true,
              status: true,
              priceCents: true,
              createdAt: true,
              deletedAt: true,
            },
          },
          users: {
            where: { role: 'SUPERADMIN' },
            orderBy: { createdAt: 'asc' },
            take: 1,
            select: {
              id: true,
              user: { select: { id: true, email: true, name: true } },
            },
          },
          _count: {
            select: {
              Integration: { where: { deletedAt: null } },
              users: { where: { disabled: false } },
            },
          },
        },
      }),
    ]);
    return { total, organizations };
  }

  // Detail drawer: members, channels (no tokens) and post counts.
  async getOrganizationDetail(id: string, now: Date) {
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const organization = await this._organization.model.organization.findFirst({
      where: { id, deletedAt: null },
      select: {
        id: true,
        name: true,
        createdAt: true,
        paymentId: true,
        isTrailing: true,
        allowTrial: true,
        subscription: {
          select: {
            subscriptionTier: true,
            period: true,
            isLifetime: true,
            provider: true,
            identifier: true,
            cancelAt: true,
            totalChannels: true,
            status: true,
            priceCents: true,
            createdAt: true,
            updatedAt: true,
            deletedAt: true,
          },
        },
        users: {
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            role: true,
            disabled: true,
            createdAt: true,
            user: {
              select: {
                id: true,
                email: true,
                name: true,
                lastName: true,
                activated: true,
                isSuperAdmin: true,
                lastOnline: true,
              },
            },
          },
        },
        Integration: {
          where: { deletedAt: null },
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            name: true,
            providerIdentifier: true,
            picture: true,
            disabled: true,
            refreshNeeded: true,
            inBetweenSteps: true,
            createdAt: true,
          },
        },
      },
    });
    if (!organization) {
      return null;
    }

    const posts = (where: Prisma.PostWhereInput) =>
      this._post.model.post.count({
        where: {
          organizationId: id,
          deletedAt: null,
          parentPostId: null,
          ...where,
        },
      });
    const [publishedMonth, publishedTotal, scheduled, failed30d] =
      await Promise.all([
        posts({ state: 'PUBLISHED', publishDate: { gte: monthStart } }),
        posts({ state: 'PUBLISHED' }),
        posts({ state: 'QUEUE', publishDate: { gte: now } }),
        posts({ state: 'ERROR', updatedAt: { gte: monthAgo } }),
      ]);

    return {
      ...organization,
      usage: { publishedMonth, publishedTotal, scheduled, failed30d },
    };
  }

  getUser(id: string) {
    return this._user.model.user.findFirst({
      where: { id, deletedAt: null },
      select: USER_SELECT,
    });
  }

  // User detail panel: what the user's workspaces hold. Posts, channels and
  // credits belong to the workspace (they carry no user id), so the numbers
  // are per workspace the user is an active member of. A fixed number of
  // queries whatever the workspace count; no tokens, codes or API keys.
  async getUserAnalytics(id: string, now: Date) {
    const user = await this._user.model.user.findFirst({
      where: { id, deletedAt: null },
      select: {
        id: true,
        organizations: {
          where: { disabled: false, organization: { deletedAt: null } },
          orderBy: { createdAt: 'asc' },
          select: {
            role: true,
            organization: {
              select: {
                id: true,
                name: true,
                subscription: {
                  select: {
                    subscriptionTier: true,
                    period: true,
                    isLifetime: true,
                    provider: true,
                    cancelAt: true,
                    deletedAt: true,
                  },
                },
              },
            },
          },
        },
      },
    });
    if (!user) {
      return null;
    }

    const organizationId = {
      in: user.organizations.map((m) => m.organization.id),
    };
    const posts: Prisma.PostWhereInput = {
      organizationId,
      deletedAt: null,
      parentPostId: null,
    };

    const [
      states,
      scheduled,
      methods,
      lastPublished,
      channels,
      credits,
      purchases,
      withApiKey,
      connections,
    ] = await Promise.all([
      this._post.model.post.groupBy({
        by: ['organizationId', 'state'],
        where: posts,
        _count: { _all: true },
      }),
      this._post.model.post.groupBy({
        by: ['organizationId'],
        where: { ...posts, state: 'QUEUE', publishDate: { gte: now } },
        _count: { _all: true },
      }),
      this._post.model.post.groupBy({
        by: ['organizationId', 'creationMethod'],
        where: posts,
        _count: { _all: true },
      }),
      this._post.model.post.groupBy({
        by: ['organizationId'],
        where: { ...posts, state: 'PUBLISHED', publishDate: { lte: now } },
        _max: { publishDate: true },
      }),
      this._integration.model.integration.findMany({
        where: { organizationId, deletedAt: null },
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          organizationId: true,
          name: true,
          picture: true,
          providerIdentifier: true,
          disabled: true,
          refreshNeeded: true,
          createdAt: true,
        },
      }),
      this._credits.model.credits.groupBy({
        by: ['organizationId', 'action'],
        where: { organizationId, type: 'ai_credits' },
        _sum: { credits: true, purchased: true },
      }),
      this._aiCreditPurchase.model.aiCreditPurchase.groupBy({
        by: ['organizationId'],
        where: { organizationId },
        _sum: { credits: true },
      }),
      // which workspaces have an API key: the id only, never the key
      this._organization.model.organization.findMany({
        where: { id: organizationId, apiKey: { not: null } },
        select: { id: true },
      }),
      // apps the user finished authorizing (a row without a token is a
      // sign-in that was never completed), revoked ones included.
      // redirectUrl only feeds AdminConsoleService.userAnalytics, which turns
      // it into a known client and drops it.
      this._oauthAuth.model.oAuthAuthorization.findMany({
        where: { userId: id, accessToken: { not: null } },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          organizationId: true,
          createdAt: true,
          revokedAt: true,
          oauthApp: {
            select: {
              name: true,
              redirectUrl: true,
              picture: { select: { path: true } },
            },
          },
        },
      }),
    ]);

    return {
      memberships: user.organizations,
      states,
      scheduled,
      methods,
      lastPublished,
      channels,
      credits,
      purchases,
      withApiKey,
      connections,
    };
  }

  getUserForAdmin(id: string) {
    return this._user.model.user.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, isSuperAdmin: true, activated: true },
    });
  }

  // what an account deletion link needs: where it goes and how it reads
  getUserForDeletionLink(id: string) {
    return this._user.model.user.findFirst({
      where: { id, deletedAt: null },
      select: {
        id: true,
        email: true,
        isSuperAdmin: true,
        timezoneName: true,
        language: true,
      },
    });
  }

  setActivated(id: string, activated: boolean) {
    return this._user.model.user.update({
      where: { id },
      data: { activated },
      select: { id: true, activated: true },
    });
  }

  // ── Sales alerts (SalesAlertService) ──────────────────────────────────────
  // Who a sales alert is about: the user who acted, else the workspace owner.
  // Contact fields only.
  async salesAlertContact(organizationId?: string, userId?: string) {
    const [organization, user] = await Promise.all([
      organizationId
        ? this._organization.model.organization.findFirst({
            where: { id: organizationId },
            select: {
              id: true,
              name: true,
              subscription: {
                select: { subscriptionTier: true, period: true },
              },
              users: {
                where: { role: 'SUPERADMIN' },
                orderBy: { createdAt: 'asc' },
                take: 1,
                select: { userId: true },
              },
            },
          })
        : null,
      userId
        ? this._user.model.user.findFirst({
            where: { id: userId },
            select: { id: true, email: true, name: true, lastName: true },
          })
        : null,
    ]);
    const ownerId = !user ? organization?.users[0]?.userId : undefined;
    const owner = ownerId
      ? await this._user.model.user.findFirst({
          where: { id: ownerId },
          select: { id: true, email: true, name: true, lastName: true },
        })
      : null;
    return {
      organization: organization
        ? { id: organization.id, name: organization.name }
        : null,
      subscription: organization?.subscription || null,
      user: user || owner,
    };
  }

  // What a new account did since signing up (the "stuck after sign-up" check)
  async signupProgress(userId: string, organizationId: string) {
    const [user, organization, channels, posts] = await Promise.all([
      this._user.model.user.findFirst({
        where: { id: userId, deletedAt: null },
        select: {
          id: true,
          email: true,
          name: true,
          lastName: true,
          activated: true,
          createdAt: true,
          onboarding: { select: { id: true } },
        },
      }),
      this._organization.model.organization.findFirst({
        where: { id: organizationId, deletedAt: null },
        select: { id: true, name: true, waitlistedAt: true },
      }),
      this._integration.model.integration.count({
        where: { organizationId },
      }),
      this._post.model.post.count({
        where: { organizationId },
      }),
    ]);
    return { user, organization, channels, posts };
  }

  // The plan the workspace has now (the "checkout not finished" check): a
  // paid or trialing subscription, or one without a provider status
  // (admin-granted and lifetime plans). null: no plan.
  liveSubscription(organizationId: string) {
    return this._subscription.model.subscription.findFirst({
      where: {
        organizationId,
        deletedAt: null,
        OR: [{ status: null }, { status: { in: ['active', 'trialing'] } }],
      },
      select: { status: true, provider: true },
    });
  }

  // Daily summary: sign-ups in the window and the plans running now
  async salesSummary(from: Date, to: Date) {
    const [signups, workspaces, paying, trialing] = await Promise.all([
      this._user.model.user.count({
        where: { deletedAt: null, createdAt: { gte: from, lt: to } },
      }),
      this._organization.model.organization.count({
        where: { deletedAt: null, createdAt: { gte: from, lt: to } },
      }),
      // the Subscribers page's Active and Trialing filters
      this._organization.model.organization.count({
        where: this.organizationWhere({ status: 'active' }),
      }),
      this._organization.model.organization.count({
        where: this.organizationWhere({ status: 'trialing' }),
      }),
    ]);
    return { signups, workspaces, paying, trialing };
  }

  getOrgForAdmin(id: string) {
    return this._organization.model.organization.findFirst({
      where: { id, deletedAt: null },
      select: {
        id: true,
        paymentId: true,
        subscription: {
          select: { subscriptionTier: true, provider: true, isLifetime: true },
        },
        users: {
          where: { role: 'SUPERADMIN' },
          select: { userId: true },
          take: 1,
        },
      },
    });
  }
}
