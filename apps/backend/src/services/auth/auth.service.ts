import { HttpException, Injectable } from '@nestjs/common';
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
import {
  FreeAccessVia,
  SIGN_IN_PROVIDERS,
} from '@gitroom/nestjs-libraries/database/prisma/tidlly/tidlly.defaults';
import { TrackService } from '@gitroom/nestjs-libraries/track/track.service';
import { AdTrackingIds } from '@gitroom/nestjs-libraries/track/track.cookies';
import { ioRedis } from '@gitroom/nestjs-libraries/redis/redis.service';
import { makeSecureId } from '@gitroom/nestjs-libraries/services/make.secure.id';
import { SignInMethodsException } from '@gitroom/backend/services/auth/sign.in.methods.exception';
import { SalesAlertService } from '@gitroom/nestjs-libraries/track/sales.alert.service';
import { isDisposableEmailDomain } from 'disposable-email-domains-js';
import { isFakeDomain } from 'fakefilter';

// the id of the latest deletion link sent to an account (sendDeletionLink)
const deletionLinkKey = (userId: string) => `delete-account-link:${userId}`;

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
    private _trackService: TrackService,
    private _salesAlerts: SalesAlertService
  ) {}

  // both packages ship their list and match subdomains of a listed domain
  private isDisposableEmail(email: string) {
    const domain = email.split('@').pop();
    return isDisposableEmailDomain(domain) || !!isFakeDomain(domain);
  }

  // Tidlly: the mode comes from the super-admin console, falling back to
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
        if (
          process.env.DISALLOW_DISPOSABLE_EMAILS === 'true' &&
          this.isDisposableEmail(body.email)
        ) {
          throw new Error('This email domain is not allowed');
        }
      }
      // one email is one account: every account with this email, whatever
      // it signs in with
      const users = await this._userService.getUsersByEmail(body.email);
      if (body instanceof CreateOrgUserDto) {
        if (users.length) {
          throw this.signInMethods('exists', users);
        }

        if (
          !(await this.canRegister(
            provider,
            !!addToOrg && typeof addToOrg !== 'boolean'
          ))
        ) {
          throw new Error('Registration is disabled');
        }

        const company = this.workspaceName(body.company, body.email);
        const signup = await this.freeSignup(
          body.ref,
          !!addToOrg && typeof addToOrg !== 'boolean'
        );
        const create = await this._organizationService.createOrgAndUser(
          { ...body, company },
          ip,
          userAgent,
          signup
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
        this.signupAlert(create.users[0].user, create.id, {
          workspace: company,
          provider: 'Email',
          referral: body.ref,
          invited: !!addToOrg && typeof addToOrg !== 'boolean',
          waitlisted: signup.waitlisted,
        });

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

      const user = this.passwordAccount(users);
      if (!user && users.length) {
        throw this.signInMethods('no_password', users);
      }

      if (!user || !AuthChecker.comparePassword(body.password, user.password)) {
        throw new Error('Invalid user name or password');
      }

      // Existing user logging in with a valid team invite: join the inviting
      // org. Tidlly: only an activated account joins here. A password alone
      // doesn't prove the email, and a provider sign-in by the email's owner
      // can claim a never-activated account at any moment
      // (claimUnactivatedUser), so a seat its password added (even in a
      // login racing that claim) could outlive it. Once activated, opening
      // the invite link again joins the team (/user/join-org). A sign-up
      // with an invite still adds its seat right away: that account is new,
      // and the claim removes the seat too.
      const addedOrg =
        user.activated && addToOrg && typeof addToOrg !== 'boolean'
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

  // Tidlly: the same email can exist twice, once with a password and once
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

  // Tidlly: how the accounts with an email sign in, as a refusal that sends
  // the person to the right button (SignInMethodsException). The same words
  // as the web app's copy (AuthSignInMethods).
  private signInMethods(
    reason: 'exists' | 'no_password',
    users: Pick<User, 'password' | 'providerName'>[]
  ) {
    const password = users.some((user) => !!user.password);
    const providers = [
      ...new Set(
        users
          .filter((user) => user.providerName !== Provider.LOCAL)
          .map(
            (user) =>
              this._providerManager.getProvider(user.providerName).displayName
          )
      ),
    ];
    const via = providers.join(' / ');

    if (reason === 'no_password') {
      return new SignInMethodsException(
        via
          ? `This account signs in with ${via}. Use that button, or choose “Forgot password?” to set a password.`
          : 'This account doesn’t have a password yet. Choose “Forgot password?” to set one.',
        { password, providers }
      );
    }

    const how =
      via && password
        ? `Sign in with ${via} or with your password.`
        : via
        ? `You signed up with ${via}. Sign in with ${via}, or choose “Forgot password?” to set a password.`
        : password
        ? 'Sign in with your email and password. If you forgot your password, you can reset it.'
        : 'Choose “Forgot password?” to set a password, then sign in.';
    return new SignInMethodsException(
      `Hi, you already have an account. ${how}`,
      { password, providers }
    );
  }

  // Tidlly: among the accounts with one email (the few made before one
  // email was one account), the one a password sign-in takes: an activated
  // one with a password, else any with a password
  private passwordAccount<T extends Pick<User, 'password' | 'activated'>>(
    users: T[]
  ) {
    return (
      users.find((u) => !!u.password && u.activated) ||
      users.find((u) => !!u.password)
    );
  }

  // Tidlly: the account a provider sign-in opens. The one made with this
  // provider identity first (of two with the same email, that one). Else,
  // since one email is one account, the account that already has the email,
  // only when the provider confirmed the person owns it. Nothing is stored
  // for the link: the next sign-in finds the account the same way.
  private async providerAccount(
    provider: Provider,
    providerUser: { id: string; email: string; emailVerified?: boolean }
  ) {
    const user = await this._userService.getUserByProvider(
      providerUser.id,
      provider
    );
    if (user || !providerUser.email || providerUser.emailVerified !== true) {
      return user;
    }

    // a sign-in method the admin switched off still opens the accounts made
    // with it (the mobile apps' own Google and Apple sign-in), but no other
    // account through its email, and claims none
    if (!(await this.signInSwitchedOn(provider))) {
      return null;
    }

    // Without an email provider a password account is activated at sign-up,
    // so it never proved the email: not one to open this way
    const users = (
      await this._userService.getUsersByEmail(providerUser.email)
    ).filter(
      (u) =>
        u.providerName !== Provider.LOCAL || this._emailService.hasProvider()
    );
    // of two accounts with the email (a password one and a Google one), the
    // one with a workspace, as a password sign-in does (linkedUser): the
    // provider confirmed the email, as a correct password does
    const activated = users.find((u) => u.activated);
    if (activated) {
      return this.linkedUser(activated);
    }

    // A password account whose email was never confirmed may have been made
    // by someone else with this address: it is claimed first
    // (claimUnactivatedUser). Any other account that isn't activated was
    // switched off by an admin and isn't opened here.
    const unconfirmed = users.find((u) => u.providerName === Provider.LOCAL);
    if (!unconfirmed) {
      return null;
    }
    await this._userService.claimUnactivatedUser(unconfirmed.id);
    // read again: a token made from the old row says "not activated"
    const claimed = await this._userService.getUserById(unconfirmed.id);
    if (!claimed?.activated) {
      return null;
    }

    // activated now, as through its activation link
    await NewsletterService.register(claimed.email).catch((err) => {});
    await this.sendWelcome(claimed);
    return claimed;
  }

  // Tidlly: how a new workspace gets in. A team invite (the teammate's own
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

  // Tidlly: the team's sales channel (Telegram alerts) hears about the new
  // account, and a new workspace gets its "stuck after sign-up" check. An
  // internal alert, not ad tracking: not behind the consent gate. Runs in the
  // background and never throws.
  private signupAlert(
    user: { id: string; email: string; activated: boolean },
    organizationId: string,
    data: {
      name?: string;
      workspace: string;
      provider: string;
      referral?: string;
      invited: boolean;
      waitlisted: boolean;
    }
  ) {
    this._salesAlerts
      .notify(
        'signup',
        {
          ...data,
          userId: user.id,
          organizationId,
          email: user.email,
          unconfirmed: !user.activated,
        },
        user.id
      )
      .catch((err) => {});
    // an invited teammate works in the team's workspace, not this one
    if (!data.invited) {
      this._salesAlerts
        .followSignup(user.id, organizationId)
        .catch((err) => {});
    }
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

  // Tidlly: sign-up asks only for the account, so the first workspace takes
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

  // Tidlly: the app language at sign-up (the i18next cookie), for emails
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

    // before the registration mode: opening an existing account isn't a
    // sign-up, also when sign-ups are invite-only or closed
    const user = await this.providerAccount(provider, providerUser);
    if (user) {
      this.fillProfile(user, providerUser);
      return user;
    }

    // an email the provider didn't confirm never opens the account that has
    // it, and never makes a second account with it either
    const sameEmail = providerUser.email
      ? await this._userService.getUsersByEmail(providerUser.email)
      : [];
    if (sameEmail.length) {
      throw this.signInMethods('exists', sameEmail);
    }

    if (
      process.env.DISALLOW_DISPOSABLE_EMAILS === 'true' &&
      this.isDisposableEmail((providerUser.email || '').toLowerCase())
    ) {
      throw new Error('This email domain is not allowed');
    }

    if (!(await this.canRegister(provider, hasInvite))) {
      throw new Error('Registration is disabled');
    }

    // a sign-in method the admin switched off makes no new accounts (the
    // mobile apps' own Google and Apple sign-in come here too)
    if (!(await this.signInSwitchedOn(provider))) {
      throw new Error('This sign-in method is turned off');
    }

    // nor a new account with an email the provider says isn't verified: a
    // later sign-in that does prove the email would open it
    if (providerUser.emailVerified === false) {
      throw new Error(
        'The email on that account isn’t verified yet. Verify it there, then sign in again.'
      );
    }

    const company = this.workspaceName(
      body.company,
      providerUser.email,
      providerUser.name
    );
    const signup = await this.freeSignup(body.ref, hasInvite);
    const create = await this._organizationService.createOrgAndUser(
      {
        company,
        email: providerUser.email,
        password: '',
        provider,
        providerId: providerUser.id,
        datafast_visitor_id: body.datafast_visitor_id,
      },
      ip,
      userAgent,
      signup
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
    this.signupAlert(create.users[0].user, create.id, {
      name: providerUser.name,
      workspace: company,
      provider: providerInstance.displayName || provider,
      referral: body.ref,
      invited: hasInvite,
      waitlisted: signup.waitlisted,
    });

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
    // Any account can set a password through its email, also one made with
    // Google or Apple (the reset sets its first one). When two accounts
    // share the email (made before one email was one account), an
    // activated one first, the one with a password among them, so the
    // password sign-in (passwordAccount) takes the account reset here.
    const users = await this._userService.getUsersByEmail(email);
    const user =
      users.find((u) => !!u.password && u.activated) ||
      users.find((u) => u.activated) ||
      this.passwordAccount(users) ||
      users[0];
    if (!user) {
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

  // Tidlly: sent from the admin console (AdminConsoleService checks who may
  // get one). Upstream's token: signed like the password reset one, refused
  // as a session by the auth middleware, valid for 30 minutes. Its id is kept
  // under the account until the account is deleted, so only the latest link
  // works and none works twice
  async sendDeletionLink(
    user: Pick<User, 'id' | 'email' | 'timezoneName' | 'language'>
  ) {
    const expires = dayjs().add(30, 'minutes');
    const jti = makeSecureId(24);
    const token = AuthChecker.signJWT(
      {
        id: user.id,
        type: 'delete-account',
        expires: expires.toISOString(),
        jti,
      },
      { expiresIn: '30m' }
    );
    await ioRedis.set(deletionLinkKey(user.id), jti, 'EX', 30 * 60);

    await this._emailService.sendTemplate(
      { email: user.email, language: user.language },
      'deleteAccountLink',
      {
        url: `${process.env.FRONTEND_URL}/delete-account/${token}`,
        email: user.email,
        expires: expires.toDate(),
        timeZone: user.timezoneName,
      },
      { sync: true }
    );
  }

  async isDeletionLinkAccountDeleted(token: string) {
    let payload: { id?: string; type?: string };
    try {
      // still answered after the link expired
      payload = AuthChecker.verifyJWT(token, {
        ignoreExpiration: true,
      }) as typeof payload;
    } catch {
      return false;
    }

    if (payload?.type !== 'delete-account' || typeof payload.id !== 'string') {
      return false;
    }

    return this._userService.isAccountDeleted(payload.id);
  }

  // The token itself: signed, a deletion link, not expired, this account's
  private parseDeletionLink(token: string, userId: string) {
    let payload: { id?: string; type?: string; expires?: string; jti?: string };
    try {
      payload = AuthChecker.verifyJWT(token) as typeof payload;
    } catch {
      return { valid: false as const, reason: 'expired' as const };
    }

    if (
      payload?.type !== 'delete-account' ||
      !payload.expires ||
      !payload.jti ||
      dayjs(payload.expires).isBefore(dayjs())
    ) {
      return { valid: false as const, reason: 'expired' as const };
    }

    if (payload.id !== userId) {
      return { valid: false as const, reason: 'other_account' as const };
    }

    return { valid: true as const, expires: payload.expires, jti: payload.jti };
  }

  // A newer link replaced it, or the account was already deleted with it
  async verifyDeletionLink(token: string, userId: string) {
    const link = this.parseDeletionLink(token, userId);
    if (!link.valid) {
      return link;
    }
    if ((await ioRedis.get(deletionLinkKey(userId))) !== link.jti) {
      return { valid: false as const, reason: 'expired' as const };
    }
    return { valid: true as const, expires: link.expires };
  }

  // Uses the link up in one step (GETDEL) before the account is deleted, so
  // two quick clicks can't both pass
  async consumeDeletionLink(token: string, userId: string) {
    const link = this.parseDeletionLink(token, userId);
    if (!link.valid) {
      return link;
    }
    if ((await ioRedis.getdel(deletionLinkKey(userId))) !== link.jti) {
      return { valid: false as const, reason: 'expired' as const };
    }
    return link;
  }

  // The deletion failed after the link was used up (a subscription that
  // could not be cancelled): the same link works again until it expires
  async restoreDeletionLink(userId: string, jti: string, expires: string) {
    const seconds = dayjs(expires).diff(dayjs(), 'second');
    if (seconds > 0) {
      await ioRedis.set(deletionLinkKey(userId), jti, 'EX', seconds);
    }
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
    let user: { id: string; activated: boolean; email: string };
    try {
      user = AuthChecker.verifyJWT(code) as typeof user;
    } catch {
      // a missing, expired or forged code: "cannot activate", not a 500
      return false;
    }

    if (
      user &&
      typeof user === 'object' &&
      typeof user.id === 'string' &&
      typeof user.email === 'string' &&
      !user.activated
    ) {
      const getUserAgain = await this._userService.getUserByEmail(user.email);
      if (!getUserAgain || getUserAgain.activated) {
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

  async oauthLink(provider: string, query?: any) {
    if (!(await this.signInSwitchedOn(provider))) {
      throw new HttpException('This sign-in method is turned off', 400);
    }
    const providerInstance = this._providerManager.getProvider(provider);
    return providerInstance.generateLink(query);
  }

  // Tidlly: whether the admin left this social sign-in on (/admin →
  // Features). Only the buttons in SIGN_IN_PROVIDERS have a switch.
  private async signInSwitchedOn(provider: string) {
    const switches: Record<string, boolean> =
      await this._platformSettings.getSignIn();
    return switches[provider.toLowerCase()] !== false;
  }

  // For /admin → Features: each switchable sign-in, whether the admin left
  // it on and whether the server has its keys (without them it never shows)
  async signInSettings() {
    const configured = this._providerManager.getConfigured();
    const switches = await this._platformSettings.getSignIn();
    return SIGN_IN_PROVIDERS.map((key) => ({
      key,
      enabled: switches[key],
      configured: configured[key] === true,
    }));
  }

  // The social sign-ins people can use, { google: true, claude: false… }:
  // the server has the provider's keys and the admin didn't switch it off.
  // Read by the public /instance/settings, which the web and mobile sign-in
  // pages show their buttons from. Booleans only, never a key.
  async loginProviders(): Promise<Record<string, boolean>> {
    const configured = this._providerManager.getConfigured();
    const switches: Record<string, boolean> =
      await this._platformSettings.getSignIn();
    return Object.keys(configured).reduce(
      (all, key) => ({
        ...all,
        [key]: configured[key] && switches[key] !== false,
      }),
      {} as Record<string, boolean>
    );
  }

  // RFC 9207: a provider that names itself in the redirect's `iss` must name
  // itself, so a code from another server is never sent on to it
  validRedirectIssuer(provider: string, iss?: string) {
    try {
      const { issuer } = this._providerManager.getProvider(
        provider.toUpperCase()
      );
      return !issuer || iss === issuer;
    } catch (e) {
      return false;
    }
  }

  async checkExists(
    provider: string,
    code: string,
    redirectUri?: string,
    state?: string,
    stateCookie?: string,
    addToOrg?: boolean | { orgId: string; role: 'USER' | 'ADMIN'; id: string }
  ) {
    // the mobile app keeps no cookies and passes the backend's mobile callback
    // as redirect_uri (or "native" for a code from the phone's own sign-in
    // sheet, see GoogleProvider.getToken), the web flow never passes one, so
    // the state nonce is enforced for everything but those two
    if (
      !process.env.NOT_SECURED &&
      redirectUri !== 'native' &&
      !redirectUri?.endsWith('/auth/oauth-mobile-callback') &&
      (!state || state !== stateCookie)
    ) {
      throw new Error('Invalid state');
    }

    const providerInstance = this._providerManager.getProvider(provider);
    const token = await providerInstance.getToken(code, redirectUri, state);
    const user = await providerInstance.getUser(token);
    if (!user) {
      throw new Error('Invalid user');
    }
    // the account this identity made, or the one with its confirmed email
    const checkExists = await this.providerAccount(provider as Provider, user);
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
