import { Injectable } from '@nestjs/common';
import { Provider, User } from '@prisma/client';
import { CreateOrgUserDto } from '@gitroom/nestjs-libraries/dtos/auth/create.org.user.dto';
import { LoginUserDto } from '@gitroom/nestjs-libraries/dtos/auth/login.user.dto';
import { UsersService } from '@gitroom/nestjs-libraries/database/prisma/users/users.service';
import { OrganizationService } from '@gitroom/nestjs-libraries/database/prisma/organizations/organization.service';
import { AuthService as AuthChecker } from '@gitroom/helpers/auth/auth.service';
import { AuthProviderManager } from '@gitroom/backend/services/auth/providers/providers.manager';
import dayjs from 'dayjs';
import { ForgotReturnPasswordDto } from '@gitroom/nestjs-libraries/dtos/auth/forgot-return.password.dto';
import { EmailService } from '@gitroom/nestjs-libraries/services/email.service';
import { NewsletterService } from '@gitroom/nestjs-libraries/newsletter/newsletter.service';
import { PlatformSettingsService } from '@gitroom/nestjs-libraries/database/prisma/tidlly/platform-settings.service';
import { PartnersService } from '@gitroom/nestjs-libraries/database/prisma/partners/partners.service';
import { PaymentService } from '@gitroom/nestjs-libraries/services/payment/payment.service';
import { MediaService } from '@gitroom/nestjs-libraries/database/prisma/media/media.service';
import { AccessService } from '@gitroom/nestjs-libraries/database/prisma/tidlly/access.service';
import { FreeAccessVia } from '@gitroom/nestjs-libraries/database/prisma/tidlly/tidlly.defaults';
import { TrackService } from '@gitroom/nestjs-libraries/track/track.service';
import { AdTrackingIds } from '@gitroom/nestjs-libraries/track/track.cookies';
import { ioRedis } from '@gitroom/nestjs-libraries/redis/redis.service';
import { makeSecureId } from '@gitroom/nestjs-libraries/services/make.secure.id';

@Injectable()
export class AuthService {
  constructor(
    private _userService: UsersService,
    private _organizationService: OrganizationService,
    private _emailService: EmailService,
    private _providerManager: AuthProviderManager,
    private _platformSettings: PlatformSettingsService,
    private _partners: PartnersService,
    private _paymentService: PaymentService,
    private _mediaService: MediaService,
    private _access: AccessService,
    private _trackService: TrackService
  ) {}

  // Tadween: the mode comes from the super-admin console, falling back to
  // DISABLE_REGISTRATION (closed) and INVITE_ONLY_REGISTRATION (invite).
  // Invite-only lets a valid signed invite through; closed still allows the
  // very first account so a fresh instance can be bootstrapped.
  getRegistrationMode() {
    return this._platformSettings.getRegistrationMode();
  }

  async canRegister(provider: string, hasInvite = false) {
    const mode = await this.getRegistrationMode();
    if (mode === 'open' || provider === Provider.GENERIC) {
      return true;
    }

    if (mode === 'invite' && hasInvite) {
      return true;
    }

    return (await this._organizationService.getCount()) === 0;
  }

  async routeAuth(
    provider: Provider,
    body: CreateOrgUserDto | LoginUserDto,
    ip: string,
    userAgent: string,
    addToOrg?: boolean | { orgId: string; role: 'USER' | 'ADMIN'; id: string },
    language?: string,
    // the browser's Meta ids, or adsDenied when ads measurement and analytics
    // aren't allowed (adTrackingIds); a caller that can't tell opts out
    ads: AdTrackingIds = { adsDenied: '1' }
  ) {
    if (provider === Provider.LOCAL) {
      if (process.env.DISALLOW_PLUS && body.email.includes('+')) {
        throw new Error('Email with plus sign is not allowed');
      }
      if (body instanceof CreateOrgUserDto) {
        body.email = body.email.toLowerCase();
      }
      const user = await this._userService.getUserByEmail(body.email);
      if (body instanceof CreateOrgUserDto) {
        if (user) {
          throw new Error('Email already exists');
        }

        if (
          !(await this.canRegister(
            provider,
            !!addToOrg && typeof addToOrg !== 'boolean'
          ))
        ) {
          throw new Error('Registration is disabled');
        }

        const create = await this._organizationService.createOrgAndUser(
          { ...body, company: this.workspaceName(body.company, body.email) },
          ip,
          userAgent,
          await this.freeSignup(
            body.ref,
            !!addToOrg && typeof addToOrg !== 'boolean'
          )
        );
        // never fails the sign-up
        await this._partners.attributeSignup(
          create.id,
          create.users[0].user.id,
          body.ref
        );

        if (!ads.adsDenied) {
          this._trackService
            .capture(create.users[0].user.id, 'user_signed_up', {
              provider,
              invited: !!addToOrg && typeof addToOrg !== 'boolean',
              organization_id: create.id,
            })
            .catch((err) => {});
        }

        // an invited teammate joins a workspace that has its own plan
        if (!addToOrg || typeof addToOrg === 'boolean') {
          await this.startSignupTrial(
            create.id,
            create.users[0].user.id,
            body.email,
            ads
          );
        }

        const addedOrg =
          addToOrg && typeof addToOrg !== 'boolean'
            ? await this._organizationService.addUserToOrg(
                create.users[0].user.id,
                addToOrg.id,
                addToOrg.orgId,
                addToOrg.role
              )
            : false;

        await this.saveLanguage(create.users[0].user.id, language);
        const obj = { addedOrg, jwt: await this.jwt(create.users[0].user) };
        await this._emailService.sendTemplate(
          { email: body.email, language: language || null },
          'activateAccount',
          { url: `${process.env.FRONTEND_URL}/auth/activate/${obj.jwt}` },
          { sync: true }
        );
        return obj;
      }

      if (!user || !AuthChecker.comparePassword(body.password, user.password)) {
        throw new Error('Invalid user name or password');
      }

      // Existing user logging in with a valid team invite: join the inviting
      // org. Done BEFORE the activation gate on purpose, so a not-yet-activated
      // user still gets the membership recorded -- the same model as a brand-new
      // signup via invite, which is also added to the org while still
      // unactivated. Activation remains required to actually use it: the throw
      // below (and the auth middleware) keep an unactivated user out until they
      // verify their email.
      const addedOrg =
        addToOrg && typeof addToOrg !== 'boolean'
          ? await this._organizationService.addUserToOrg(
              user.id,
              addToOrg.id,
              addToOrg.orgId,
              addToOrg.role
            )
          : false;

      if (!user.activated) {
        throw new Error('User is not activated');
      }

      return { addedOrg, jwt: await this.jwt(await this.linkedUser(user)) };
    }

    const user = await this.loginOrRegisterProvider(
      provider,
      body as CreateOrgUserDto,
      ip,
      userAgent,
      !!addToOrg && typeof addToOrg !== 'boolean',
      language,
      ads
    );

    const addedOrg =
      addToOrg && typeof addToOrg !== 'boolean'
        ? await this._organizationService.addUserToOrg(
            user.id,
            addToOrg.id,
            addToOrg.orgId,
            addToOrg.role
          )
        : false;
    return { addedOrg, jwt: await this.jwt(user) };
  }

  // Tadween: the same email can exist twice, once with a password and once
  // through Google. A correct password proves the email, so when this account
  // has no workspace of its own the sign-in continues in the one that does,
  // instead of logging in and being refused on the first request.
  private async linkedUser(user: User) {
    const orgs = await this._organizationService.getOrgsByUserId(user.id);
    if (orgs.some((org) => !org.users[0]?.disabled)) {
      return user;
    }
    return (
      (await this._userService.getOtherProviderUserByEmail(
        user.email,
        user.id,
        user.createdAt
      )) || user
    );
  }

  // Tadween: how a new workspace gets in. A team invite (the teammate's own
  // workspace) or a partner's referral code skips the line and doesn't
  // count toward the free plan's cap; a normal sign-up counts and waits on
  // the waitlist when the free plan is full. Never throws.
  private async freeSignup(
    ref: string | undefined,
    invited: boolean
  ): Promise<{ waitlisted: boolean; via: FreeAccessVia }> {
    if (invited) {
      return { waitlisted: false, via: 'invite' };
    }
    if (await this._partners.isActiveCode(ref)) {
      return { waitlisted: false, via: 'referral' };
    }
    return { waitlisted: await this._access.shouldWaitlist(), via: 'signup' };
  }

  // A new workspace starts its free trial without a card at sign-up (the
  // trial "Maybe later" starts), unless another account with this email
  // already pays: the same rule that blocks its checkout. Never throws.
  private async startSignupTrial(
    organizationId: string,
    userId: string,
    email: string,
    ads: AdTrackingIds
  ) {
    try {
      if (
        await this._userService.getUserWithActiveSubscriptionByEmail(
          email,
          userId
        )
      ) {
        return;
      }
      await this._paymentService.startSignupTrial(organizationId, userId, ads);
    } catch (err) {
      console.error('signup_trial_not_started', {
        organization_id: organizationId,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  // Tadween: sign-up asks only for the account, so the first workspace takes
  // the name the client sent (older clients still ask for it), else the
  // person's name from the sign-in provider, else the email's local part
  // ("sara.ali@…" → "Sara.ali"; the whole address when that is under 3
  // characters). It can be renamed in onboarding or settings.
  private workspaceName(
    company: string | undefined,
    email: string,
    name?: string
  ) {
    const local = email.split('@')[0];
    const fallback = name?.trim() || (local.length >= 3 ? local : email);
    return (
      company || fallback.charAt(0).toUpperCase() + fallback.slice(1)
    ).slice(0, 128);
  }

  // Tadween: the app language at sign-up (the i18next cookie), for emails
  private async saveLanguage(userId: string, language?: string) {
    // a cookie or header: only a language code ("ar", "en-US") is kept
    if (!language || !/^[a-z]{2}([-_][A-Za-z]{2,4})?$/.test(language)) {
      return;
    }
    try {
      await this._userService.setLanguage(userId, language);
    } catch (err) {
      // never fails the sign-up
    }
  }

  // Takes the name and photo the sign-in provider shares, for an account whose
  // profile was never saved (new, or created before providers shared them).
  // The photo is copied into the user's own workspace media so it doesn't
  // depend on the provider URL. Runs in the background (a slow photo host
  // must not hold the sign-in) and never throws.
  private async fillProfile(
    user: { id: string; name?: string | null; pictureId?: string | null },
    providerUser: { name?: string; picture?: string },
    organizationId?: string
  ) {
    try {
      if (user.name) {
        return;
      }

      let pictureId: string | undefined;
      if (!user.pictureId && providerUser.picture) {
        // never a team the user was invited to
        const orgId =
          organizationId ||
          (await this._organizationService.getOrgsByUserId(user.id)).find(
            (org) => org.users[0]?.role === 'SUPERADMIN'
          )?.id;
        if (orgId) {
          pictureId = (
            await this._mediaService.uploadFromUrl(orgId, providerUser.picture)
          ).id;
        }
      }

      if (providerUser.name || pictureId) {
        await this._userService.fillProfile(user.id, {
          name: providerUser.name,
          pictureId,
        });
      }
    } catch (err) {
      console.error('provider_profile_not_saved', {
        user_id: user.id,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  // After activation, or right after a provider sign-up. A workspace that
  // joined with an invite hears about its bonus; a waitlisted one hears its
  // place in line instead (the welcome comes with "You're in"). Never throws.
  private async sendWelcome(
    user: { id: string; email: string; name?: string | null; language?: string | null },
    organizationId?: string
  ) {
    try {
      const orgId =
        organizationId ||
        (await this._organizationService.getOrgsByUserId(user.id))[0]?.id;
      const position = orgId
        ? await this._access.waitlistPositionOf(orgId)
        : null;
      if (position) {
        await this._emailService.sendTemplate(
          { email: user.email, language: user.language },
          'waitlisted',
          { name: user.name || '', position },
          { dedupeKey: `waitlisted_${user.id}` }
        );
        return;
      }
      const referral = orgId ? await this._partners.welcomeOffer(orgId) : null;
      await this._emailService.sendTemplate(
        { email: user.email, language: user.language },
        'welcome',
        { name: user.name || '', ...(referral ? { referral } : {}) },
        { dedupeKey: `welcome_${user.id}` }
      );
    } catch (err) {
      console.error('welcome_email_not_sent', {
        user_id: user.id,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  public getOrgFromCookie(cookie?: string) {
    if (!cookie) {
      return false;
    }

    try {
      const getOrg: any = AuthChecker.verifyJWT(cookie);
      if (
        typeof getOrg.orgId !== 'string' ||
        typeof getOrg.id !== 'string' ||
        !['USER', 'ADMIN'].includes(getOrg.role) ||
        !getOrg.timeLimit ||
        dayjs(getOrg.timeLimit).isBefore(dayjs())
      ) {
        return false;
      }

      return getOrg as {
        email: string;
        role: 'USER' | 'ADMIN';
        orgId: string;
        id: string;
      };
    } catch (err) {
      return false;
    }
  }

  private async loginOrRegisterProvider(
    provider: Provider,
    body: CreateOrgUserDto,
    ip: string,
    userAgent: string,
    hasInvite = false,
    language?: string,
    ads: AdTrackingIds = { adsDenied: '1' }
  ) {
    const providerInstance = this._providerManager.getProvider(provider);
    const providerToken = await this.loadProviderToken(
      provider,
      body.providerToken
    );
    const providerUser = await providerInstance.getUser(providerToken);

    if (!providerUser) {
      throw new Error('Invalid provider token');
    }

    const user = await this._userService.getUserByProvider(
      providerUser.id,
      provider
    );
    if (user) {
      this.fillProfile(user, providerUser);
      return user;
    }

    if (!(await this.canRegister(provider, hasInvite))) {
      throw new Error('Registration is disabled');
    }

    const create = await this._organizationService.createOrgAndUser(
      {
        company: this.workspaceName(
          body.company,
          providerUser.email,
          providerUser.name
        ),
        email: providerUser.email,
        password: '',
        provider,
        providerId: providerUser.id,
        datafast_visitor_id: body.datafast_visitor_id,
      },
      ip,
      userAgent,
      await this.freeSignup(body.ref, hasInvite)
    );

    // never fails the sign-up
    await this._partners.attributeSignup(
      create.id,
      create.users[0].user.id,
      body.ref
    );

    // an invited teammate joins a workspace that has its own plan
    if (!hasInvite) {
      await this.startSignupTrial(
        create.id,
        create.users[0].user.id,
        providerUser.email,
        ads
      );
    }

    this._track('register', providerUser.email, body.datafast_visitor_id).catch(
      (err) => {}
    );

    if (!ads.adsDenied) {
      this._trackService
        .capture(create.users[0].user.id, 'user_signed_up', {
          provider,
          invited: hasInvite,
          organization_id: create.id,
        })
        .catch((err) => {});
    }

    await NewsletterService.register(providerUser.email);

    try {
      if (providerInstance?.postRegistration) {
        await providerInstance.postRegistration(providerToken, create.id);
      }
    } catch (err) {
      // Don't fail registration if postRegistration fails
    }

    this.fillProfile(create.users[0].user, providerUser, create.id);

    // a provider account is active right away: welcome now
    await this.saveLanguage(create.users[0].user.id, language);
    await this.sendWelcome(
      { ...create.users[0].user, language: language || null },
      create.id
    );

    return create.users[0].user;
  }

  private async _track(
    name: string,
    email: string,
    datafast_visitor_id: string
  ) {
    if (email && datafast_visitor_id && process.env.DATAFAST_API_KEY) {
      try {
        await fetch('https://datafa.st/api/v1/goals', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${process.env.DATAFAST_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            datafast_visitor_id: datafast_visitor_id,
            name: name,
            metadata: {
              email,
            },
          }),
        });
      } catch (err) {}
    }
  }

  async forgot(email: string) {
    const user = await this._userService.getUserByEmail(email);
    if (!user || user.providerName !== Provider.LOCAL) {
      return false;
    }

    const resetValues = AuthChecker.signJWT(
      {
        id: user.id,
        type: 'forgot',
        expires: dayjs().add(20, 'minutes').format('YYYY-MM-DD HH:mm:ss'),
      },
      // it carries the user id, so it is only good for as long as the link
      { expiresIn: '20m' }
    );

    await this._emailService.sendTemplate(
      { email: user.email, language: user.language },
      'resetPassword',
      { url: `${process.env.FRONTEND_URL}/auth/forgot/${resetValues}` },
      { sync: true }
    );
  }

  async forgotReturn(body: ForgotReturnPasswordDto) {
    let user: { id: string; type: string; expires: string };
    try {
      user = AuthChecker.verifyJWT(body.token) as typeof user;
    } catch {
      // an expired (or forged) link
      return false;
    }

    // a session or an activation link is signed with the same secret
    if (
      user.type !== 'forgot' ||
      typeof user.id !== 'string' ||
      dayjs(user.expires).isBefore(dayjs())
    ) {
      return false;
    }

    // a link is used once: the reset it makes ends the links sent before it
    const getUser = await this._userService.getUserById(user.id);
    if (
      !getUser ||
      AuthChecker.issuedBefore(user, getUser.sessionsValidAfter)
    ) {
      return false;
    }

    // A password sign-in of an account without a workspace continues in the
    // same person's Google/GitHub/Apple account (linkedUser), so a session
    // opened with this password can belong to any of them: the reset ends
    // the sessions of every one newer than this account, whatever their
    // workspaces are now. Ended first, so a failure never leaves the new
    // password with those sessions still open.
    const linked = await this._userService.getProviderUsersByEmail(
      getUser.email,
      getUser.createdAt
    );
    if (linked.length) {
      await this._userService.endSessions(linked.map((u) => u.id));
    }

    return this._userService.updatePassword(user.id, body.password);
  }

  async activate(code: string, tracking: string) {
    const user = AuthChecker.verifyJWT(code) as {
      id: string;
      activated: boolean;
      email: string;
    };
    if (user.id && !user.activated) {
      const getUserAgain = await this._userService.getUserByEmail(user.email);
      if (getUserAgain.activated) {
        return false;
      }
      await this._userService.activateUser(user.id);
      user.activated = true;
      this._track('register', user.email, tracking).catch((err) => {});
      await NewsletterService.register(user.email);
      await this.sendWelcome(getUserAgain);
      return this.jwt(user as any);
    }

    return false;
  }

  async resendActivationEmail(email: string) {
    const user = await this._userService.getUserByEmail(email);

    if (!user) {
      throw new Error('User not found');
    }

    if (user.activated) {
      throw new Error('Account is already activated');
    }

    const jwt = await this.jwt(user);

    await this._emailService.sendTemplate(
      { email: user.email, language: user.language },
      'activateAccount',
      { url: `${process.env.FRONTEND_URL}/auth/activate/${jwt}` },
      { sync: true }
    );

    return true;
  }

  oauthLink(provider: string, query?: any) {
    const providerInstance = this._providerManager.getProvider(provider);
    return providerInstance.generateLink(query);
  }

  async checkExists(
    provider: string,
    code: string,
    redirectUri?: string,
    state?: string,
    stateCookie?: string,
    addToOrg?: boolean | { orgId: string; role: 'USER' | 'ADMIN'; id: string }
  ) {
    // the mobile app passes redirect_uri and keeps no cookies, the web flow
    // never passes it, so the state nonce is only enforced for the web flow
    if (
      !process.env.NOT_SECURED &&
      !redirectUri &&
      (!state || state !== stateCookie)
    ) {
      throw new Error('Invalid state');
    }

    const providerInstance = this._providerManager.getProvider(provider);
    const token = await providerInstance.getToken(code, redirectUri);
    const user = await providerInstance.getUser(token);
    if (!user) {
      throw new Error('Invalid user');
    }
    const checkExists = await this._userService.getUserByProvider(
      user.id,
      provider as Provider
    );
    if (checkExists) {
      this.fillProfile(checkExists, user);
      // Existing user signing in via OAuth while holding a valid team invite.
      // This path bypasses routeAuth, so join the inviting org here too (OAuth
      // accounts are always activated, so there is no activation gate to clear).
      const addedOrg =
        addToOrg && typeof addToOrg !== 'boolean'
          ? await this._organizationService.addUserToOrg(
              checkExists.id,
              addToOrg.id,
              addToOrg.orgId,
              addToOrg.role
            )
          : false;
      return { jwt: await this.jwt(checkExists), addedOrg };
    }

    return { token: await this.storeProviderToken(provider, token) };
  }

  // Sign-up after a social sign-in only accepts a handle this server handed
  // out (checkExists), never a provider token sent by the client: a token
  // issued to any other app for the same Google or GitHub account would
  // otherwise sign in as its owner (upstream eabeaed6).
  private async storeProviderToken(provider: string, token: string) {
    const id = makeSecureId(64);
    await ioRedis.set(`providerToken:${provider}:${id}`, token, 'EX', 3600);
    return id;
  }

  private async loadProviderToken(provider: string, id: string) {
    const token = id
      ? await ioRedis.get(`providerToken:${provider}:${id}`)
      : null;
    if (!token) {
      throw new Error('Invalid provider token');
    }

    return token;
  }

  private async jwt(user: User) {
    if (user.password) {
      delete user.password;
    }

    // a user read back from a token (activation) still has its times, the
    // new token gets its own
    const { iat, exp, ...payload } = user as User & {
      iat?: number;
      exp?: number;
    };

    // as long as the auth cookie lives
    return AuthChecker.signJWT(payload, { expiresIn: '365d' });
  }
}
