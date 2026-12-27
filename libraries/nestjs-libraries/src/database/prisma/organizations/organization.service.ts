import { CreateOrgUserDto } from '@gitroom/nestjs-libraries/dtos/auth/create.org.user.dto';
import { HttpException, Injectable } from '@nestjs/common';
import { OrganizationRepository } from '@gitroom/nestjs-libraries/database/prisma/organizations/organization.repository';
import { NotificationService } from '@gitroom/nestjs-libraries/database/prisma/notifications/notification.service';
import { AddTeamMemberDto } from '@gitroom/nestjs-libraries/dtos/settings/add.team.member.dto';
import { AdminAddTeamMemberDto } from '@gitroom/nestjs-libraries/dtos/settings/admin.add.team.member.dto';
import {
  PlansService,
  teamSeats,
  UNLIMITED,
} from '@gitroom/nestjs-libraries/database/prisma/tidlly/plans.service';
import { AuthService } from '@gitroom/helpers/auth/auth.service';
import dayjs from 'dayjs';
import { makeId } from '@gitroom/nestjs-libraries/services/make.is';
import { Organization, ShortLinkPreference, User } from '@prisma/client';
import { AccessService } from '@gitroom/nestjs-libraries/database/prisma/tidlly/access.service';
import {
  FreeAccessVia,
  stripeConfigured,
} from '@gitroom/nestjs-libraries/database/prisma/tidlly/tidlly.defaults';
import { AutopostService } from '@gitroom/nestjs-libraries/database/prisma/autopost/autopost.service';

@Injectable()
export class OrganizationService {
  constructor(
    private _organizationRepository: OrganizationRepository,
    private _notificationsService: NotificationService,
    private _plans: PlansService,
    private _access: AccessService
  ) {}
  // Tidlly: the workspaces the current workspace's plan covers (counting the
  // workspace that pays), and whether this person may add one: an active
  // admin of the workspace that pays. Business and Agency plans cover more
  // than one (Plan.workspaces); without Stripe nothing is limited.
  async workspaceAllowance(userId: string, orgId: string) {
    const { billingId } = await this._access.workspaceFamily(orgId);
    const [access, children, orgs, channelsUsed] = await Promise.all([
      this._access.forOrganizationId(billingId),
      this._organizationRepository.countChildWorkspaces(billingId),
      this._organizationRepository.getOrgsByUserId(userId),
      this._access.sharedChannelsUsed(billingId),
    ]);
    const membership = orgs.find((o) => o.id === billingId)?.users[0];
    const admin =
      !!membership &&
      !membership.disabled &&
      (membership.role === 'ADMIN' || membership.role === 'SUPERADMIN');
    const limit =
      !access || access.waitlisted
        ? 1
        : !stripeConfigured()
        ? UNLIMITED
        : access.mode === 'plan'
        ? (await this._plans.getPricing())[access.tier]?.workspaces ?? 1
        : 1;
    const used = children + 1;
    const unlimited = limit >= UNLIMITED;
    return {
      billingWorkspaceId: billingId,
      used,
      // -1: no limit
      limit: unlimited ? -1 : limit,
      admin,
      canCreate: admin && (unlimited || used < limit),
      // active channels across all of them (the plan's channel limit)
      channelsUsed,
    };
  }

  // Tidlly: a new workspace on the current workspace's plan, owned by the
  // person creating it
  async createWorkspace(userId: string, orgId: string, name: string) {
    const allowance = await this.workspaceAllowance(userId, orgId);
    if (!allowance.admin) {
      throw new HttpException(
        'Only an admin of the workspace that pays for the plan can add workspaces.',
        403
      );
    }
    if (!allowance.canCreate) {
      throw new HttpException(
        'Your plan has no room for another workspace. Upgrade to add more.',
        400
      );
    }
    return this._organizationRepository.createWorkspace(
      allowance.billingWorkspaceId,
      name.trim(),
      userId
    );
  }

  // `signup`: whether the free plan is full (the workspace waits to be let
  // in) and how it got in (AuthService.freeSignup)
  async createOrgAndUser(
    body: Omit<CreateOrgUserDto, 'providerToken' | 'company'> & {
      company: string;
      providerId?: string;
    },
    ip: string,
    userAgent: string,
    signup?: { waitlisted: boolean; via: FreeAccessVia }
  ) {
    return this._organizationRepository.createOrgAndUser(
      body,
      this._notificationsService.hasEmailProvider(),
      ip,
      userAgent,
      signup
    );
  }

  async getCount() {
    return this._organizationRepository.getCount();
  }

  async createMaxUser(id: string, name: string, saasName: string, email: string) {
    return this._organizationRepository.createMaxUser(id, name, saasName, email);
  }

  // A plan with a member count (Plan.teamMembers > 0) is full once that many
  // members besides the owner joined. Tiers without team members are left to
  // the TEAM_MEMBERS policy, as before, except the free plan's owner-only
  // seat, which is full.
  private async teamIsFull(orgId: string) {
    const [seats, access] = await Promise.all([
      this._organizationRepository.getTeamSeats(orgId),
      this._access.forOrganizationId(orgId),
    ]);
    const values = (await this._plans.getPricing())[
      seats.tier || access?.tier || 'FREE'
    ];
    if (!values?.team_members) {
      return !!access?.freePlan;
    }
    return seats.members >= teamSeats(values);
  }

  async addUserToOrg(
    userId: string,
    id: string,
    orgId: string,
    role: 'USER' | 'ADMIN'
  ) {
    if (await this.teamIsFull(orgId)) {
      return false;
    }
    return this._organizationRepository.addUserToOrg(userId, id, orgId, role);
  }

  getOrgById(id: string) {
    return this._organizationRepository.getOrgById(id);
  }

  async getOrgByIdWithSubscription(id: string) {
    const org = await this._organizationRepository.getOrgByIdWithSubscription(
      id
    );
    return org ? this.withPlanCoverage(org) : org;
  }

  // Tidlly: a workspace created from another one is loaded with that
  // workspace's subscription (OrganizationRepository), which only counts
  // while the plan covers it: a paused one has none (AccessService)
  async withPlanCoverage<
    T extends { id: string; parentId?: string | null; subscription?: unknown }
  >(org: T): Promise<T> {
    if (!org.parentId || !org.subscription) {
      return org;
    }
    return (await this._access.forOrganizationId(org.id))?.paused
      ? { ...org, subscription: null }
      : org;
  }

  getAccountOverview(orgId: string) {
    return this._organizationRepository.getAccountOverview(orgId);
  }

  getOrgByApiKey(api: string) {
    return this._organizationRepository.getOrgByApiKey(api);
  }

  async canUseSuperAdminApi(orgId: string) {
    const [superAdmin, privilegedOther] = await Promise.all([
      this._organizationRepository.getSuperAdminUser(orgId),
      this._organizationRepository.getPrivilegedNonSuperAdminUser(orgId),
    ]);

    return !!superAdmin && !privilegedOther;
  }

  // Admins see the API key, except in an organization of a platform super
  // admin: once no other admin is left that key becomes the super-admin API
  // (every organization), and an admin who copied it would keep it after
  // leaving
  async canSeeApiKey(
    orgId: string,
    isSuperAdmin: boolean,
    role: 'USER' | 'ADMIN' | 'SUPERADMIN'
  ) {
    if (role !== 'SUPERADMIN' && role !== 'ADMIN') {
      return false;
    }

    if (isSuperAdmin || role === 'SUPERADMIN') {
      return true;
    }

    return !(await this._organizationRepository.getSuperAdminUser(orgId));
  }

  getUserOrg(id: string) {
    return this._organizationRepository.getUserOrg(id);
  }

  getOrgsByUserId(userId: string) {
    return this._organizationRepository.getOrgsByUserId(userId);
  }

  updateApiKey(orgId: string) {
    return this._organizationRepository.updateApiKey(orgId);
  }

  getTeam(orgId: string) {
    return this._organizationRepository.getTeam(orgId);
  }

  async setStreak(organizationId: string, type: 'start' | 'end') {
    return this._organizationRepository.setStreak(organizationId, type);
  }

  async getLastPublishDate(organizationId: string) {
    return this._organizationRepository.getLastPublishDate(organizationId);
  }

  getOrgByCustomerId(customerId: string) {
    return this._organizationRepository.getOrgByCustomerId(customerId);
  }

  async inviteTeamMember(org: Organization, user: User, body: AddTeamMemberDto) {
    if (await this.teamIsFull(org.id)) {
      // 402 with the section, like PoliciesGuard: the app opens its paywall
      throw new HttpException(
        {
          statusCode: 402,
          message:
            'Your plan has no free team seats. Upgrade to invite more members.',
          section: 'team_members',
        },
        402
      );
    }
    const timeLimit = dayjs().add(2, 'day').format('YYYY-MM-DD HH:mm:ss');
    const id = makeId(5);
    // only the invite fields, the body can carry undeclared properties
    const url =
      process.env.FRONTEND_URL +
      `/?org=${AuthService.signJWT({
        email: body.email,
        role: body.role,
        orgId: org.id,
        timeLimit,
        id,
      })}`;
    // Tidlly: tell the app whether an email went out (none without an email
    // provider, or a send that failed), so it can hand over the link instead
    const emailSent =
      !!body.sendEmail && this._notificationsService.hasEmailProvider();
    if (emailSent) {
      // the invitee has no account yet: the email speaks the inviter's language
      try {
        await this._notificationsService.sendTemplate(
          { email: body.email, language: user.language },
          'teamInvite',
          {
            inviter: user.name ? `${user.name} (${user.email})` : user.email,
            workspace: org.name,
            url,
          }
        );
      } catch (err) {
        console.error('Could not send the team invitation email:', err);
        return { url, emailSent: false };
      }
    }
    return { url, emailSent };
  }

  async addTeamMemberByEmail(org: Organization, body: AdminAddTeamMemberDto) {
    const tier =
      // @ts-ignore
      org?.subscription?.subscriptionTier ||
      (await this._access.forOrganization(org)).tier;

    if (!(await this._plans.getPricing())[tier].team_members) {
      throw new HttpException(
        'The organization plan does not include team members',
        400
      );
    }

    const users = await this._organizationRepository.getUsersByEmail(
      body.email
    );
    if (!users.length) {
      throw new HttpException('No account found for this email', 400);
    }

    if (users.length > 1) {
      throw new HttpException(
        'Multiple accounts exist for this email (different login providers)',
        400
      );
    }

    const [user] = users;

    const userOrgs = await this._organizationRepository.getOrgsByUserId(
      user.id
    );
    if (userOrgs.some((current) => current.id === org.id)) {
      throw new HttpException(
        'User is already a member of this organization',
        400
      );
    }

    const added = await this._organizationRepository.addUserToOrg(
      user.id,
      makeId(5),
      org.id,
      body.role as 'USER' | 'ADMIN'
    );

    if (!added) {
      throw new HttpException(
        'Could not add the user to the organization',
        400
      );
    }

    return { added: true };
  }

  async updateTeamMemberRole(
    org: Organization,
    userId: string,
    role: 'USER' | 'ADMIN'
  ) {
    // @ts-ignore
    if (org.users[0].role !== 'SUPERADMIN') {
      throw new HttpException(
        'Only the super admin can change team member roles',
        400
      );
    }

    const team = await this._organizationRepository.getTeam(org.id);
    const member = team?.users?.find((u) => u.user.id === userId);
    if (!member) {
      throw new HttpException('User is not part of this organization', 400);
    }

    if (member.role === 'SUPERADMIN') {
      throw new HttpException('The super admin role cannot be changed', 400);
    }

    if (member.role === role) {
      return { role };
    }

    await this._organizationRepository.updateTeamMemberRole(
      org.id,
      userId,
      role
    );

    try {
      await this._notificationsService.sendEmail(
        member.user.email,
        'Your role has been changed',
        `Your role in the organization "${org.name}" has been changed to ${
          role === 'ADMIN' ? 'Admin' : 'User'
        }.`
      );
    } catch (err) {
      console.error('Could not send the role change email:', err);
      return { role, emailFailed: true };
    }

    return { role };
  }

  async deleteTeamMember(org: Organization, userId: string) {
    const userOrgs = await this._organizationRepository.getOrgsByUserId(userId);
    const findOrgToDelete = userOrgs.find((orgUser) => orgUser.id === org.id);
    if (!findOrgToDelete) {
      throw new Error('User is not part of this organization');
    }

    // @ts-ignore
    const myRole = org.users[0].role;
    const userRole = findOrgToDelete.users[0].role;
    const myLevel = myRole === 'USER' ? 0 : myRole === 'ADMIN' ? 1 : 2;
    const userLevel = userRole === 'USER' ? 0 : userRole === 'ADMIN' ? 1 : 2;

    if (myLevel < userLevel) {
      throw new Error('You do not have permission to delete this user');
    }

    return this._organizationRepository.deleteTeamMember(org.id, userId);
  }

  disableOrEnableNonSuperAdminUsers(orgId: string, disable: boolean) {
    return this._organizationRepository.disableOrEnableNonSuperAdminUsers(
      orgId,
      disable
    );
  }

  getShortlinkPreference(orgId: string) {
    return this._organizationRepository.getShortlinkPreference(orgId);
  }

  updateShortlinkPreference(orgId: string, shortlink: ShortLinkPreference) {
    return this._organizationRepository.updateShortlinkPreference(
      orgId,
      shortlink
    );
  }

  updateName(orgId: string, name: string) {
    return this._organizationRepository.updateName(orgId, name);
  }
}
