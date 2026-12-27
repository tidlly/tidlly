import {
  Body,
  Controller,
  Delete,
  Get,
  HttpException,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import { GetUserFromRequest } from '@gitroom/nestjs-libraries/user/user.from.request';
import { sign } from 'jsonwebtoken';
import { Organization, User } from '@prisma/client';
import { SubscriptionService } from '@gitroom/nestjs-libraries/database/prisma/subscriptions/subscription.service';
import { GetOrgFromRequest } from '@gitroom/nestjs-libraries/user/org.from.request';
import { PaymentService } from '@gitroom/nestjs-libraries/services/payment/payment.service';
import { Response, Request } from 'express';
import { isBillingExempt } from '@gitroom/backend/services/auth/permissions/permissions.service';
import { AuthService } from '@gitroom/backend/services/auth/auth.service';
import { AuthService as AuthChecker } from '@gitroom/helpers/auth/auth.service';
import { OrganizationService } from '@gitroom/nestjs-libraries/database/prisma/organizations/organization.service';
import { CheckPolicies } from '@gitroom/backend/services/auth/permissions/permissions.ability';
import {
  getCookieUrlFromDomain,
  sessionCookieName,
} from '@gitroom/helpers/subdomain/subdomain.management';
import { pricing } from '@gitroom/nestjs-libraries/database/prisma/subscriptions/pricing';
import { ApiTags } from '@nestjs/swagger';
import { UsersService } from '@gitroom/nestjs-libraries/database/prisma/users/users.service';
import { UserDetailDto } from '@gitroom/nestjs-libraries/dtos/users/user.details.dto';
import { UserLanguageDto } from '@gitroom/nestjs-libraries/dtos/users/user.language.dto';
import { OnboardingAnswersDto } from '@gitroom/nestjs-libraries/dtos/users/onboarding.answers.dto';
import { EmailNotificationsDto } from '@gitroom/nestjs-libraries/dtos/users/email-notifications.dto';
import {
  DeviceDto,
  DeviceTokenDto,
} from '@gitroom/nestjs-libraries/dtos/users/device.dto';
import { TimezoneDto } from '@gitroom/nestjs-libraries/dtos/users/timezone.dto';
import { ReviewAskDto } from '@gitroom/nestjs-libraries/dtos/users/review-ask.dto';
import { DeletionLinkDto } from '@gitroom/nestjs-libraries/dtos/users/deletion-link.dto';
import { CreateWorkspaceDto } from '@gitroom/nestjs-libraries/dtos/users/create.workspace.dto';
import { HttpForbiddenException } from '@gitroom/nestjs-libraries/services/exception.filter';
import { RealIP } from 'nestjs-real-ip';
import { UserAgent } from '@gitroom/nestjs-libraries/user/user.agent';
import { TrackEnum } from '@gitroom/nestjs-libraries/user/track.enum';
import { TrackService } from '@gitroom/nestjs-libraries/track/track.service';
import { makeId } from '@gitroom/nestjs-libraries/services/make.is';
import { AccessService } from '@gitroom/nestjs-libraries/database/prisma/tidlly/access.service';
import {
  adTrackingAllowed,
  applyTrackCookies,
} from '@gitroom/nestjs-libraries/track/track.cookies';
import {
  AuthorizationActions,
  Sections,
} from '@gitroom/backend/services/auth/permissions/permission.exception.class';

@ApiTags('User')
@Controller('/user')
export class UsersController {
  constructor(
    private _subscriptionService: SubscriptionService,
    private _paymentService: PaymentService,
    private _authService: AuthService,
    private _orgService: OrganizationService,
    private _userService: UsersService,
    private _trackService: TrackService,
    private _access: AccessService
  ) {}

  @Get('/chatbase-token')
  async getChatbaseToken(
    @GetUserFromRequest() user: User,
    @GetOrgFromRequest() organization: Organization
  ) {
    if (!process.env.CHATBASE_TOKEN) {
      throw new HttpException('Chatbase SSO is not configured', 400);
    }

    // @ts-ignore
    const role = organization?.users?.[0]?.role;
    const canSeeBilling =
      !!user.isSuperAdmin || role === 'ADMIN' || role === 'SUPERADMIN';

    const token = sign(
      {
        user_id: organization.id,
        email: user.email,
        // only a real Stripe customer (granted plans once stored a user id),
        // and only for admins (upstream: billing data is admin only)
        ...(canSeeBilling && organization.paymentId?.startsWith('cus_')
          ? {
              stripe_accounts: [
                {
                  label: organization.name,
                  stripe_id: organization.paymentId,
                },
              ],
            }
          : {}),
      },
      process.env.CHATBASE_TOKEN,
      { expiresIn: '1h' }
    );

    return { token };
  }

  @Get('/agent-media-sso')
  async getAgentMediaSsoUrl(
    @GetUserFromRequest() user: User,
    @GetOrgFromRequest() organization: Organization
  ) {
    if (!process.env.AGENT_MEDIA_SSO_KEY) {
      throw new HttpException('Agent Media SSO is not configured', 400);
    }

    const token = sign(
      { id: organization.id, displayName: organization.name },
      process.env.AGENT_MEDIA_SSO_KEY
    );

    return { url: `https://app.agent-media.ai/sso/${token}` };
  }

  @Get('/self')
  async getSelf(
    @GetUserFromRequest() user: User,
    @GetOrgFromRequest() organization: Organization,
    @Req() req: Request
  ) {
    if (!organization) {
      throw new HttpForbiddenException();
    }

    const impersonate =
      req.cookies[sessionCookieName('impersonate')] || req.headers.impersonate;
    const billingExempt = isBillingExempt(user, req);
    // Tidlly: which limits apply (early access, free plan, a plan) and
    // whether payments are on (AccessService)
    const [access, paymentsEnabled] = await Promise.all([
      this._access.forOrganization(organization as any),
      this._access.paymentsEnabled(),
    ]);
    // no trial countdown on the free plan or early access
    const trialApplies = await this._access.trialApplies(access);
    // @ts-ignore
    return {
      ...user,
      orgId: organization.id,
      orgName: organization.name,
      // The real tier stays in `tier` (Billing shows it); the app is not gated
      billingExempt,
      // Tidlly: what this workspace may still have active, the plan's channels
      // being shared by all of its workspaces (AccessService)
      totalChannels:
        billingExempt || access.mode === 'early'
          ? 10000
          : access.freePlan
          ? access.freePlan.channels
          : await this._access.workspaceChannelLimit(organization as any),
      tier: access.paused
        ? access.tier
        : // @ts-ignore
          organization?.subscription?.subscriptionTier || access.tier,
      // Tidlly: the workspace whose plan this one runs on (null = its own),
      // and whether that plan no longer covers it
      parentWorkspaceId: organization.parentId,
      workspacePaused: !!access.paused,
      // @ts-ignore
      role: organization?.users[0]?.role,
      // @ts-ignore
      isLifetime: !!organization?.subscription?.isLifetime,
      admin: !!user.isSuperAdmin,
      impersonate: !!impersonate,
      isTrailing: trialApplies ? organization?.isTrailing : false,
      // Tidlly: the payment provider's status (past_due = the last renewal
      // failed, not a trial) and the real trial end, for the app's banner
      subscriptionStatus: !paymentsEnabled
        ? null
        : // @ts-ignore
          organization?.subscription?.status || null,
      trialEndsAt: !trialApplies
        ? null
        : // @ts-ignore
          organization?.subscription?.trialEndsAt || null,
      // Tidlly free launch (additive, also read by the mobile app)
      paymentsEnabled,
      earlyAccess: access.mode === 'early',
      freePlan: access.freePlan,
      // in-app AI: the server has a model and the plan includes AI
      aiAvailable:
        !!process.env.OPENAI_API_KEY &&
        (billingExempt || !access.freePlan || access.freePlan.aiCredits !== 0),
      waitlisted: access.waitlisted,
      waitlistPosition: await this._access.waitlistPosition(organization),
      allowTrial: organization?.allowTrial,
      streakSince: organization?.streakSince || null,
      publicApi: (await this._orgService.canSeeApiKey(
        organization.id,
        !!user.isSuperAdmin,
        // @ts-ignore
        organization?.users[0]?.role
      ))
        ? organization?.apiKey
        : '',
    };
  }

  @Get('/personal')
  async getPersonalInformation(@GetUserFromRequest() user: User) {
    return this._userService.getPersonal(user.id);
  }

  @Get('/impersonate')
  async getImpersonate(
    @GetUserFromRequest() user: User,
    @Query('name') name: string
  ) {
    if (!user.isSuperAdmin) {
      throw new HttpException('Unauthorized', 400);
    }

    return this._userService.getImpersonateUser(name);
  }

  @Post('/impersonate')
  async setImpersonate(
    @GetUserFromRequest() user: User,
    @Body('id') id: string,
    @Res({ passthrough: true }) response: Response
  ) {
    if (!user.isSuperAdmin) {
      throw new HttpException('Unauthorized', 400);
    }

    response.cookie(sessionCookieName('impersonate'), id, {
      domain: getCookieUrlFromDomain(process.env.FRONTEND_URL!),
      ...(!process.env.NOT_SECURED
        ? {
            secure: true,
            httpOnly: true,
            sameSite: 'none',
          }
        : {}),
      expires: new Date(Date.now() + 1000 * 60 * 60 * 24 * 365),
    });

    if (process.env.NOT_SECURED) {
      response.header('impersonate', id);
    }
  }

  @Post('/switch')
  async switchUser(
    @GetUserFromRequest() user: User,
    @Body('id') id: string,
    @Req() req: Request
  ) {
    if (!user.isSuperAdmin) {
      throw new HttpException('Unauthorized', 400);
    }

    // `user` is the impersonated account, so the admin id comes from the token.
    // Require an active impersonation session and never allow the admin's own
    // account in the swap — either would trade away the admin's login.
    const adminId = this.getRequestUserId(req);
    if (
      !id ||
      !adminId ||
      id === user.id ||
      adminId === user.id ||
      adminId === id
    ) {
      throw new HttpException('Invalid user to switch to', 400);
    }

    const { kept, switched } = await this._userService.switchUser(
      user.id,
      id,
      adminId
    );

    await this._paymentService.syncCustomerEmailsAfterSwitch([kept, switched]);

    return { success: true };
  }

  private getRequestUserId(req: Request): string | null {
    try {
      // the same token the auth middleware signed the request in with
      const auth =
        req.cookies?.[sessionCookieName('auth')] ||
        (req.headers.auth as string);
      const payload = AuthChecker.verifyJWT(auth) as { id?: string } | null;
      return payload?.id || null;
    } catch {
      return null;
    }
  }

  @Post('/personal')
  async changePersonal(
    @GetUserFromRequest() user: User,
    @Body() body: UserDetailDto
  ) {
    return this._userService.changePersonal(user.id, body);
  }

  @Get('/email-notifications')
  async getEmailNotifications(@GetUserFromRequest() user: User) {
    return this._userService.getEmailNotifications(user.id);
  }

  @Post('/email-notifications')
  async updateEmailNotifications(
    @GetUserFromRequest() user: User,
    @Body() body: EmailNotificationsDto
  ) {
    return this._userService.updateEmailNotifications(user.id, body);
  }

  // Tidlly: the app language, so emails are sent in it
  @Post('/language')
  async setLanguage(
    @GetUserFromRequest() user: User,
    @Body() body: UserLanguageDto,
    @Req() req: Request
  ) {
    // a super admin browsing as someone keeps that person's language
    if (
      !(
        req.cookies[sessionCookieName('impersonate')] || req.headers.impersonate
      )
    ) {
      await this._userService.setLanguage(user.id, body.language);
    }
    return { ok: true };
  }

  // Tidlly: the "About you" onboarding questions, asked once
  @Get('/onboarding-answers')
  async getOnboardingAnswers(@GetUserFromRequest() user: User) {
    return { answered: await this._userService.onboardingAnswered(user.id) };
  }

  @Post('/onboarding-answers')
  async saveOnboardingAnswers(
    @GetUserFromRequest() user: User,
    @Body() body: OnboardingAnswersDto,
    @Req() req: Request
  ) {
    // a super admin browsing as someone doesn't answer for them
    if (
      !(
        req.cookies[sessionCookieName('impersonate')] || req.headers.impersonate
      )
    ) {
      await this._userService.saveOnboardingAnswers(user.id, body);
    }
    return { ok: true };
  }

  // Tidlly: the mobile app registers its push token after notifications are
  // allowed, and forgets it on sign-out
  @Post('/devices')
  async saveDevice(
    @GetUserFromRequest() user: User,
    @Body() body: DeviceDto,
    @Req() req: Request
  ) {
    // a super admin browsing as someone doesn't get their pushes
    if (
      !(
        req.cookies[sessionCookieName('impersonate')] || req.headers.impersonate
      )
    ) {
      await this._userService.saveDevice(user.id, body);
    }
    return { ok: true };
  }

  @Delete('/devices')
  async deleteDevice(
    @GetUserFromRequest() user: User,
    @Body() body: DeviceTokenDto
  ) {
    await this._userService.deleteDevice(user.id, body.token);
    return { ok: true };
  }

  @Get('/review-ask')
  async getReviewAsk(@GetUserFromRequest() user: User) {
    return this._userService.getReviewAsk(user.id);
  }

  @Post('/review-ask')
  async setReviewAsk(
    @GetUserFromRequest() user: User,
    @Body() body: ReviewAskDto
  ) {
    return this._userService.setReviewAsk(user.id, body);
  }

  @Post('/timezone')
  async updateTimezone(
    @GetUserFromRequest() user: User,
    @Body() body: TimezoneDto
  ) {
    return this._userService.updateTimezone(user.id, body);
  }

  @Post('/api-key/rotate')
  @CheckPolicies([AuthorizationActions.Create, Sections.ADMIN])
  async rotateApiKey(@GetOrgFromRequest() organization: Organization) {
    return this._orgService.updateApiKey(organization.id);
  }

  @Get('/subscription')
  @CheckPolicies([AuthorizationActions.Create, Sections.ADMIN])
  async getSubscription(@GetOrgFromRequest() organization: Organization) {
    const subscription = await this._paymentService.getSubscription(
      organization.id
    );

    return subscription ? { subscription } : { subscription: undefined };
  }

  @Get('/subscription/tiers')
  @CheckPolicies([AuthorizationActions.Create, Sections.ADMIN])
  async tiers() {
    return this._paymentService.getDefaultProvider('web').getPackages();
  }

  @Post('/join-org')
  async joinOrg(
    @GetUserFromRequest() user: User,
    @Body('org') org: string,
    @Res({ passthrough: true }) response: Response
  ) {
    const getOrgFromCookie = this._authService.getOrgFromCookie(org);

    if (!getOrgFromCookie) {
      return response.status(200).json({ id: null });
    }

    const addedOrg = await this._orgService.addUserToOrg(
      user.id,
      getOrgFromCookie.id,
      getOrgFromCookie.orgId,
      getOrgFromCookie.role
    );

    response.status(200).json({
      id: typeof addedOrg !== 'boolean' ? addedOrg.organizationId : null,
    });
  }

  @Get('/organizations')
  async getOrgs(@GetUserFromRequest() user: User) {
    return (await this._orgService.getOrgsByUserId(user.id))
      .filter((f) => !f.users[0].disabled)
      .map((p) => ({
        id: p.id,
        name: p.name,
        users: p.users,
        subscription: p.subscription,
        // Tidlly: the workspace whose plan it runs on (null = its own)
        parentId: p.parentId,
      }));
  }

  // Tidlly: how many workspaces the current workspace's plan covers, and
  // whether this person may add one
  @Get('/workspaces')
  getWorkspaces(
    @GetUserFromRequest() user: User,
    @GetOrgFromRequest() org: Organization
  ) {
    return this._orgService.workspaceAllowance(user.id, org.id);
  }

  // Tidlly: a new workspace on the current workspace's plan (Business: up to
  // the plan's number, Agency: no limit). The caller switches to it with
  // POST /user/change-org.
  @Post('/workspaces')
  createWorkspace(
    @GetUserFromRequest() user: User,
    @GetOrgFromRequest() org: Organization,
    @Body() body: CreateWorkspaceDto
  ) {
    return this._orgService.createWorkspace(user.id, org.id, body.name);
  }

  @Post('/change-org')
  changeOrg(
    @Body('id') id: string,
    @Res({ passthrough: true }) response: Response
  ) {
    response.cookie(sessionCookieName('showorg'), id, {
      domain: getCookieUrlFromDomain(process.env.FRONTEND_URL!),
      ...(!process.env.NOT_SECURED
        ? {
            secure: true,
            httpOnly: true,
            sameSite: 'none',
          }
        : {}),
      expires: new Date(Date.now() + 1000 * 60 * 60 * 24 * 365),
    });

    if (process.env.NOT_SECURED) {
      response.header('showorg', id);
    }

    response.status(200).send();
  }

  @Get('/delete-account-info')
  getDeleteAccountInfo(@GetUserFromRequest() user: User) {
    return this._userService.getDeleteAccountInfo(user.id);
  }

  @Post('/delete-account')
  async deleteAccount(
    @GetUserFromRequest() user: User,
    @Req() req: Request,
    @Res({ passthrough: true }) response: Response
  ) {
    const impersonate =
      req.cookies[sessionCookieName('impersonate')] || req.headers.impersonate;
    if (impersonate) {
      throw new HttpException(
        'Account cannot be deleted while impersonating',
        400
      );
    }

    await this.cancelBillingAndDeleteAccount(user.id);

    return this.logout(response);
  }

  // The page a deletion link opens (sent from the admin console), for the
  // signed-in account the link belongs to
  @Post('/delete-account-link/check')
  checkDeletionLink(
    @GetUserFromRequest() user: User,
    @Body() body: DeletionLinkDto
  ) {
    return this._authService.verifyDeletionLink(body.token, user.id);
  }

  @Post('/delete-account-link')
  async deleteAccountFromLink(
    @GetUserFromRequest() user: User,
    @Body() body: DeletionLinkDto,
    @Req() req: Request,
    @Res({ passthrough: true }) response: Response
  ) {
    const impersonate =
      req.cookies[sessionCookieName('impersonate')] || req.headers.impersonate;
    if (impersonate) {
      throw new HttpException(
        'Account cannot be deleted while impersonating',
        400
      );
    }

    // used up before anything is deleted: a second click finds it gone
    const link = await this._authService.consumeDeletionLink(
      body.token,
      user.id
    );
    if (!link.valid) {
      throw new HttpException(
        'This deletion link has expired. You can delete your account yourself from Settings in the app, or contact support for a new deletion link.',
        400
      );
    }

    try {
      await this.cancelBillingAndDeleteAccount(user.id);
    } catch (err) {
      await this._authService
        .restoreDeletionLink(user.id, link.jti, link.expires)
        .catch(() => {});
      throw err;
    }

    return this.logout(response);
  }

  private async cancelBillingAndDeleteAccount(userId: string) {
    // Cancel billing before scrubbing the account — once the account is
    // deleted there is no way to retry a failed cancellation
    const ownedOrgs = await this._userService.getOrgsToDeleteForAccount(userId);

    for (const org of ownedOrgs) {
      try {
        await this._paymentService.cancelAllSubscriptions(org.id);
      } catch (err) {
        console.log(err);
        throw new HttpException(
          'Could not cancel your subscription, please try again or contact support',
          400
        );
      }
    }

    await this._userService.deleteAccount(userId);
  }

  @Post('/logout')
  logout(@Res({ passthrough: true }) response: Response) {
    response.header('logout', 'true');
    response.cookie(sessionCookieName('auth'), '', {
      domain: getCookieUrlFromDomain(process.env.FRONTEND_URL!),
      ...(!process.env.NOT_SECURED
        ? {
            secure: true,
            httpOnly: true,
            sameSite: 'none',
          }
        : {}),
      maxAge: -1,
      expires: new Date(0),
    });

    response.cookie(sessionCookieName('showorg'), '', {
      domain: getCookieUrlFromDomain(process.env.FRONTEND_URL!),
      ...(!process.env.NOT_SECURED
        ? {
            secure: true,
            httpOnly: true,
            sameSite: 'none',
          }
        : {}),
      maxAge: -1,
      expires: new Date(0),
    });

    response.cookie(sessionCookieName('impersonate'), '', {
      domain: getCookieUrlFromDomain(process.env.FRONTEND_URL!),
      ...(!process.env.NOT_SECURED
        ? {
            secure: true,
            httpOnly: true,
            sameSite: 'none',
          }
        : {}),
      maxAge: -1,
      expires: new Date(0),
    });

    response.status(200).send();
  }

  @Post('/t')
  async trackEvent(
    @Res({ passthrough: true }) res: Response,
    @Req() req: Request,
    @GetUserFromRequest() user: User,
    @RealIP() ip: string,
    @UserAgent() userAgent: string,
    @Body()
    body: { tt: TrackEnum; fbclid: string; additional: Record<string, any> }
  ) {
    // ads measurement refused, or not accepted yet in the consent region: no
    // cookies and no Conversions API event
    if (!adTrackingAllowed(req)) {
      res.status(200).json({
        track: null,
      });
      return;
    }

    const { uniqueId, fbc, fbp } = applyTrackCookies(req, res, body.fbclid);
    this._trackService
      .track(
        uniqueId,
        ip,
        userAgent,
        body.tt,
        body.additional,
        fbc,
        user,
        fbp
      )
      .catch((err) => {});

    res.status(200).json({
      track: uniqueId,
    });
  }
}
