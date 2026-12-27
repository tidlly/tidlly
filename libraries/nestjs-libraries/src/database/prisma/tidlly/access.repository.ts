import { PrismaRepository } from '@gitroom/nestjs-libraries/database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

// A workspace on the free plan: created after the early-access cutoff, not
// deleted, and without a live plan (admin-granted or paid).
const freeWorkspaces = (cutoff: Date): Prisma.OrganizationWhereInput => ({
  createdAt: { gte: cutoff },
  deletedAt: null,
  // a workspace created from another runs on that one's plan
  parentId: null,
  OR: [
    { subscription: { is: null } },
    { subscription: { is: { deletedAt: { not: null } } } },
  ],
});

// Read and write models of the free launch: plan resolution, the free-plan
// count and the waitlist. Selects only what the callers use.
@Injectable()
export class AccessRepository {
  constructor(
    private _organization: PrismaRepository<'organization'>,
    private _userOrganization: PrismaRepository<'userOrganization'>,
    private _integration: PrismaRepository<'integration'>
  ) {}

  // A workspace and, when it was created from another one (parentId), that
  // workspace (its sign-up date, waitlist place and subscription) and how
  // many of its siblings came before it: AccessService decides whether the
  // plan still covers it. A deleted parent leaves it on its own.
  async getOrganization(id: string) {
    const select = {
      id: true,
      createdAt: true,
      waitlistedAt: true,
      subscription: {
        select: {
          subscriptionTier: true,
          totalChannels: true,
          deletedAt: true,
        },
      },
    } as const;
    const org = await this._organization.model.organization.findUnique({
      where: { id },
      select: {
        ...select,
        parentId: true,
        parent: { select: { ...select, deletedAt: true } },
      },
    });
    if (!org) {
      return null;
    }
    const { parent, parentId, ...own } = org;
    if (!parent || parent.deletedAt) {
      return own;
    }
    const rank = await this._organization.model.organization.count({
      where: { parentId, deletedAt: null, createdAt: { lt: own.createdAt } },
    });
    return { ...own, parent, rank };
  }

  // The workspace whose plan applies: itself, or the one it was created from
  async getBillingWorkspaceId(id: string) {
    const org = await this._organization.model.organization.findUnique({
      where: { id },
      select: { parentId: true, parent: { select: { deletedAt: true } } },
    });
    return org?.parentId && !org.parent?.deletedAt ? org.parentId : id;
  }

  // The workspaces created from a workspace, oldest first (the plan covers
  // them in that order)
  listChildWorkspaces(parentId: string) {
    return this._organization.model.organization.findMany({
      where: { parentId, deletedAt: null },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    });
  }

  // That workspace and every workspace sharing its plan's channels and AI
  // credits
  async getWorkspaceFamily(id: string) {
    const billingId = await this.getBillingWorkspaceId(id);
    const children = await this.listChildWorkspaces(billingId);
    return { billingId, ids: [billingId, ...children.map((c) => c.id)] };
  }

  // Active channels across workspaces (one plan's shared channel limit)
  countEnabledChannels(orgIds: string[]) {
    return this._integration.model.integration.count({
      where: {
        organizationId: { in: orgIds },
        deletedAt: null,
        disabled: false,
      },
    });
  }

  // Free workspaces that have access through the normal sign-up (the ones
  // the cap counts; null: created before freeAccessVia existed)
  countAdmitted(cutoff: Date) {
    return this._organization.model.organization.count({
      where: {
        AND: [
          freeWorkspaces(cutoff),
          { waitlistedAt: null },
          {
            OR: [{ freeAccessVia: null }, { freeAccessVia: 'signup' }],
          },
        ],
      },
    });
  }

  // Free workspaces that skipped the line (referral code or team invite):
  // they have access but don't count toward the cap
  countSkipped(cutoff: Date) {
    return this._organization.model.organization.count({
      where: {
        AND: [
          freeWorkspaces(cutoff),
          { waitlistedAt: null },
          { freeAccessVia: { in: ['referral', 'invite'] } },
        ],
      },
    });
  }

  countWaitlisted() {
    return this._organization.model.organization.count({
      where: { deletedAt: null, waitlistedAt: { not: null } },
    });
  }

  // 1 = next in line
  waitlistPosition(waitlistedAt: Date) {
    return this._organization.model.organization.count({
      where: { deletedAt: null, waitlistedAt: { not: null, lte: waitlistedAt } },
    });
  }

  oldestWaitlisted(take: number) {
    return this._organization.model.organization.findMany({
      where: { deletedAt: null, waitlistedAt: { not: null } },
      orderBy: [{ waitlistedAt: 'asc' }, { id: 'asc' }],
      take,
      select: { id: true },
    });
  }

  listWaitlisted(skip: number, take: number) {
    const where: Prisma.OrganizationWhereInput = {
      deletedAt: null,
      waitlistedAt: { not: null },
    };
    return Promise.all([
      this._organization.model.organization.count({ where }),
      this._organization.model.organization.findMany({
        where,
        orderBy: [{ waitlistedAt: 'asc' }, { id: 'asc' }],
        skip,
        take,
        select: {
          id: true,
          name: true,
          createdAt: true,
          waitlistedAt: true,
          users: {
            where: { role: 'SUPERADMIN' },
            orderBy: { createdAt: 'asc' },
            take: 1,
            select: {
              user: { select: { id: true, email: true, name: true } },
            },
          },
        },
      }),
    ]);
  }

  // Clears the flag; 0 when the workspace was not waitlisted (already let in)
  async admit(id: string) {
    return (
      await this._organization.model.organization.updateMany({
        where: { id, waitlistedAt: { not: null } },
        data: { waitlistedAt: null },
      })
    ).count;
  }

  // Who hears that the workspace is in: its owners
  owners(organizationId: string) {
    return this._userOrganization.model.userOrganization.findMany({
      where: {
        organizationId,
        role: 'SUPERADMIN',
        disabled: false,
        // an owner who hasn't activated yet gets the welcome on activation
        user: { deletedAt: null, activated: true },
      },
      select: {
        user: {
          select: { id: true, email: true, name: true, language: true },
        },
      },
    });
  }
}
