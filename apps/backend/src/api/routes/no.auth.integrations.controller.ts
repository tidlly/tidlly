import {
  Body,
  Controller,
  Get,
  HttpException,
  Param,
  Post,
  Query,
  Req,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ThrottlerRealIpGuard } from '@gitroom/nestjs-libraries/throttler/throttler.provider';
import { Request } from 'express';
import { sessionCookieName } from '@gitroom/helpers/subdomain/subdomain.management';
import { ioRedis } from '@gitroom/nestjs-libraries/redis/redis.service';
import { ConnectIntegrationDto } from '@gitroom/nestjs-libraries/dtos/integrations/connect.integration.dto';
import { IntegrationManager } from '@gitroom/nestjs-libraries/integrations/integration.manager';
import { IntegrationService } from '@gitroom/nestjs-libraries/database/prisma/integrations/integration.service';
import { CheckPolicies } from '@gitroom/backend/services/auth/permissions/permissions.ability';
import { ApiTags } from '@nestjs/swagger';
import { NotEnoughScopesFilter } from '@gitroom/nestjs-libraries/integrations/integration.missing.scopes';
import { AuthService } from '@gitroom/helpers/auth/auth.service';
import { AuthTokenDetails } from '@gitroom/nestjs-libraries/integrations/social/social.integrations.interface';
import { NotEnoughScopes } from '@gitroom/nestjs-libraries/integrations/social.abstract';
import {
  AuthorizationActions,
  Sections,
} from '@gitroom/backend/services/auth/permissions/permission.exception.class';
import { RefreshIntegrationService } from '@gitroom/nestjs-libraries/integrations/refresh.integration.service';
import { OrganizationService } from '@gitroom/nestjs-libraries/database/prisma/organizations/organization.service';
import { getSsrfSafeDispatcher } from '@gitroom/nestjs-libraries/dtos/webhooks/ssrf.safe.dispatcher';
import {
  PROVIDER_NOT_AVAILABLE,
  ProviderSettingsService,
} from '@gitroom/nestjs-libraries/database/prisma/tidlly/provider-settings.service';
import { AccessService } from '@gitroom/nestjs-libraries/database/prisma/tidlly/access.service';

// Callbacks of connects that came back without our state, looked up on the
// platform in a minute (statelessCallback)
const STATELESS_LOOKUPS_PER_MINUTE = 20;

@ApiTags('Integrations')
@Controller('/integrations')
export class NoAuthIntegrationsController {
  constructor(
    private _integrationManager: IntegrationManager,
    private _integrationService: IntegrationService,
    private _refreshIntegrationService: RefreshIntegrationService,
    private _organizationService: OrganizationService,
    private _providerSettings: ProviderSettingsService,
    private _access: AccessService
  ) {}

  @Get('/')
  async getIntegrations() {
    const all = await this._integrationManager.getAllIntegrations();
    // Tidlly: only list providers customers can add (on, with app keys) and
    // apply the admin's order
    return { ...all, social: await this._providerSettings.apply(all.social) };
  }

  // A callback without our state (statelessCallback) in a browser that
  // didn't keep the connect it answers: the phone app opens the connect in
  // the default browser. The platform says which workspace the returned
  // account was connected for, and that workspace's last connect of the
  // provider is the one it answers. Returns what the starting browser would
  // have kept (connect.callback.ts on the frontend); `stateless` alone when
  // none is found. Public, so the platform (whose quota also publishes
  // posts) is asked only while one of its connects is waiting, once per
  // provider without a retry, at most STATELESS_LOOKUPS_PER_MINUTE times a
  // minute in all, and each IP is capped too.
  @UseGuards(ThrottlerRealIpGuard)
  @Throttle({ default: { limit: 30, ttl: 3600000 } })
  @Get('/social-callback/:integration')
  async statelessCallback(
    @Param('integration') integration: string,
    @Query() query: Record<string, string>
  ) {
    if (
      !this._integrationManager.getSocialIntegration(integration)
        ?.statelessCallback
    ) {
      return {};
    }

    const lookups = await ioRedis.incr('stateless-lookups');
    if (lookups === 1) {
      await ioRedis.expire('stateless-lookups', 60);
    }
    if (lookups > STATELESS_LOOKUPS_PER_MINUTE) {
      return { stateless: true };
    }

    for (const provider of this._integrationManager.getStatelessProviders()) {
      const { codeParam, markerParams } = provider.statelessCallback!;
      const code = query?.[codeParam];
      if (
        !code ||
        !(await ioRedis.get(`stateless-pending:${provider.identifier}`))
      ) {
        continue;
      }

      const organization = await provider
        .statelessOrganization!(String(code))
        .catch((err) => {
          console.log(
            `Could not read the ${provider.identifier} callback's workspace:`,
            err
          );
          return undefined;
        });
      const state = organization
        ? await ioRedis.get(`stateless:${provider.identifier}:${organization}`)
        : null;

      // the connect is still open: not expired, not used yet
      if (state && (await ioRedis.get(`login:${state}`))) {
        return {
          callback: {
            identifier: provider.identifier,
            state,
            codeParam,
            markerParams,
          },
        };
      }
    }

    return { stateless: true };
  }

  @Post('/social-connect/:integration')
  @CheckPolicies([AuthorizationActions.Create, Sections.CHANNEL])
  @UseFilters(new NotEnoughScopesFilter())
  async connectSocialMedia(
    @Param('integration') integration: string,
    @Body() body: ConnectIntegrationDto,
    @Req() req: Request
  ) {
    if (
      !this._integrationManager
        .getAllowedSocialsIntegrations()
        .includes(integration)
    ) {
      throw new Error('Integration not allowed');
    }

    const integrationProvider =
      this._integrationManager.getSocialIntegration(integration);

    // Every connect starts from an auth URL, which stored a code verifier and
    // the provider under the state: a state only connects that provider, and
    // credential providers (which don't use the verifier) still need it, so
    // their state can't be reused once it connected a channel
    const storedVerifier = await ioRedis.get(`login:${body.state}`);
    const stateProvider = await ioRedis.get(`provider:${body.state}`);
    const getCodeVerifier = integrationProvider.customFields
      ? 'none'
      : storedVerifier;
    const organization = await ioRedis.get(`organization:${body.state}`);
    if (!storedVerifier || (stateProvider && stateProvider !== integration)) {
      // The state expires after an hour and is deleted once used (page reload)
      console.log(
        `Connect link expired or already used for ${integration} in organization ${organization}`
      );
      throw new HttpException(
        'This connection link expired or was already used, please connect the channel again',
        400
      );
    }

    if (!organization) {
      throw new Error('Organization not found');
    }

    const org = await this._organizationService.getOrgById(organization);
    // Tidlly: no channels for a waitlisted workspace yet
    const access = await this._access.forOrganizationId(organization);
    if (!access || access.waitlisted) {
      throw new HttpException('This workspace is on the waitlist.', 403);
    }

    // The dashboard and the connect link page leave a cookie in the browser
    // that asked for the connection. A browser without it was only sent the
    // platform's link, so its owner is told where the channel goes and asked
    // first. Nothing of the state is used up, the page sends it again.
    // Without HTTPS the frontend and the backend share no cookies
    const browser = await ioRedis.get(`browser:${body.state}`);
    if (
      !process.env.NOT_SECURED &&
      !body.confirmed &&
      (!browser || browser !== req.cookies?.[sessionCookieName('connect')])
    ) {
      throw new HttpException(
        { confirm: { platform: integrationProvider.name, workspace: org?.name } },
        428
      );
    }

    if (!integrationProvider.customFields) {
      await ioRedis.del(`login:${body.state}`);
    }

    const details = integrationProvider.externalUrl
      ? await ioRedis.get(`external:${body.state}`)
      : undefined;

    if (details) {
      await ioRedis.del(`external:${body.state}`);
    }

    const refresh = await ioRedis.get(`refresh:${body.state}`);
    if (refresh) {
      await ioRedis.del(`refresh:${body.state}`);
    }

    const onboarding = await ioRedis.get(`onboarding:${body.state}`);
    if (onboarding) {
      await ioRedis.del(`onboarding:${body.state}`);
    }

    // the fixed reason of a missing-permissions error, for the connect page
    let errorCode: string | undefined;
    const {
      error,
      accessToken,
      expiresIn,
      refreshToken,
      id,
      name,
      picture,
      username,
      additionalSettings,
      scopes,
      // eslint-disable-next-line no-async-promise-executor
    } = await new Promise<AuthTokenDetails>(async (res) => {
      try {
        const auth = await integrationProvider.authenticate(
          {
            code: body.code,
            codeVerifier: getCodeVerifier,
            refresh: body.refresh,
            error: body.error,
          },
          details ? JSON.parse(details) : undefined
        );

        if (typeof auth === 'string') {
          return res({
            error: auth,
            accessToken: '',
            id: '',
            name: '',
            picture: '',
            username: '',
            additionalSettings: [],
          });
        }

        if (refresh && integrationProvider.reConnect) {
          console.log('reconnect');
          try {
            const newAuth = await integrationProvider.reConnect(
              auth.id,
              refresh,
              auth.accessToken
            );
            // keep the fresh refresh token and expiration from the new
            // authentication, otherwise the stored refresh token is wiped and
            // the channel breaks again as soon as the access token expires
            return res({
              ...newAuth,
              refreshToken: auth.refreshToken,
              expiresIn: auth.expiresIn,
              scopes: auth.scopes,
            });
          } catch (err: any) {
            return res({
              error: err.message,
              accessToken: '',
              id: '',
              name: '',
              picture: '',
              username: '',
              additionalSettings: [],
            });
          }
        }

        return res(auth);
      } catch (err) {
        if (err instanceof NotEnoughScopes) {
          errorCode = err.code;
          return res({
            error: err.message,
            accessToken: '',
            id: '',
            name: '',
            picture: '',
            username: '',
            additionalSettings: [],
          });
        }

        console.log(`Authentication failed for ${integration}:`, err);
        return res({
          error: 'Authentication failed',
          accessToken: '',
          id: '',
          name: '',
          picture: '',
          username: '',
          additionalSettings: [],
        });
      }
    });

    if (error) {
      console.log(
        `Connect rejected for ${integration} in organization ${org.id}${
          refresh ? `, reconnect of channel ${refresh}` : ''
        }: ${error}`
      );
      throw new NotEnoughScopes(
        error,
        errorCode,
        errorCode ? { onboarding: !!onboarding } : undefined
      );
    }

    if (!id) {
      throw new NotEnoughScopes('Invalid API key');
    }

    // Tidlly: a channel type customers can't add only accepts a reconnect or
    // the account of a channel this workspace already has.
    if (
      !(await this._providerSettings.canConnect(
        org.id,
        integration,
        refresh || undefined,
        String(id)
      ))
    ) {
      throw new HttpException(PROVIDER_NOT_AVAILABLE, 400);
    }

    let validName = name;
    if (!validName) {
      if (username) {
        validName = username.split('.')[0] ?? username;
      } else {
        validName = `Channel_${String(id).slice(0, 8)}`;
      }
    }

    if (
      org.isTrailing &&
      (await this._access.trialApplies(access)) &&
      (await this._integrationService.checkPreviousConnections(
        org.id,
        String(id)
      ))
    ) {
      throw new HttpException('', 412);
    }

    // The save matches a channel by its id alone, so an id the workspace
    // already has on another provider would take that channel over. Credential
    // and web3 providers get the id from what the person typed or from a
    // server they chose, not from the platform, so they never replace a
    // channel of another provider
    const existing = await this._integrationService.getIntegrationByInternalId(
      org.id,
      String(id)
    );
    if (
      existing &&
      existing.providerIdentifier !== integration &&
      (integrationProvider.customFields ||
        integrationProvider.isWeb3 ||
        integrationProvider.externalUrl)
    ) {
      throw new NotEnoughScopes(
        'This account is already connected to this workspace as another channel'
      );
    }

    if (refresh && String(id) !== String(refresh)) {
      // A reconnect that returns a different id is either the wrong account or
      // a channel migrating to another provider (MIGRATE_PROVIDERS) - the two
      // apps return different app-scoped ids, so the channel is matched by
      // profile and moved in place. Throws for anything else. Runs after every
      // check that can reject the connect, so a rejection can never leave a
      // half-migrated channel behind.
      try {
        await this._integrationService.migrateIntegration(
          org.id,
          refresh,
          integration,
          { id: String(id), username }
        );
      } catch (err) {
        console.log(
          `Reconnect rejected for ${integration} channel ${refresh} in organization ${org.id}, connected account ${id}:`,
          err
        );
        throw err;
      }
    } else if (!refresh) {
      // A fresh connect of a migration target for an account the org already
      // has on the source provider adopts that channel instead of creating a
      // duplicate. No-op for everything else.
      await this._integrationService.migrateIntegrationOnConnect(
        org.id,
        integration,
        { id: String(id), username }
      );
    }

    const createUpdate =
      await this._integrationService.createOrUpdateIntegration(
        additionalSettings,
        !!integrationProvider.oneTimeToken,
        org.id,
        validName.trim(),
        picture,
        'social',
        String(id),
        integration,
        accessToken,
        refreshToken,
        expiresIn,
        username,
        refresh ? false : integrationProvider.isBetweenSteps,
        body.refresh,
        +body.timezone,
        details
          ? AuthService.fixedEncryption(details)
          : integrationProvider.customFields
          ? AuthService.fixedEncryption(
              Buffer.from(body.code, 'base64').toString()
            )
          : integrationProvider.isChromeExtension
          ? AuthService.fixedEncryption(
              Buffer.from(body.code, 'base64').toString()
            )
          : undefined
      );

    // The save keeps the stored name of a channel the workspace already had, so
    // an account renamed on the network kept its old name after every reconnect.
    // Take the name the network just gave. A name typed in Tidlly is customName
    // and stays. A channel picked after login (the login account isn't the
    // channel) or renamed through the platform (changeNickname) keeps its name.
    if (
      name &&
      !integrationProvider.isBetweenSteps &&
      !integrationProvider.changeNickname &&
      createUpdate.name !== validName.trim()
    ) {
      await this._integrationService
        .updateNameAndUrl(createUpdate.id, validName.trim(), '')
        .catch((err) => {
          console.log(err);
        });
    }

    // a credential provider's state stays usable while the typed details are
    // wrong, and is used up by the connect that saved a channel
    if (integrationProvider.customFields) {
      await ioRedis.del(`login:${body.state}`);
    }

    // lets the dashboard ask for a reconnect when a feature needs more
    if (scopes) {
      await this._integrationService
        .saveScopes(org.id, createUpdate.id, scopes)
        .catch(() => {});
    }

    this._refreshIntegrationService
      .startRefreshWorkflow(org.id, createUpdate.id, integrationProvider)
      .catch((err) => {
        console.log(err);
      });

    // Fetch pages if this is a two-step provider and not a refresh
    let pages: any[] = [];
    if (integrationProvider.isBetweenSteps && !refresh) {
      try {
        // Check which method the provider uses (pages or companies)
        const fetchMethod =
          'pages' in integrationProvider
            ? 'pages'
            : 'companies' in integrationProvider
            ? 'companies'
            : null;

        if (fetchMethod) {
          // @ts-ignore - dynamic method call
          pages = await integrationProvider[fetchMethod](accessToken);
        }
      } catch (err) {
        console.log('Failed to fetch pages:', err);
      }
    }

    const webhookUrl = await ioRedis.get(`webhookUrl:${body.state}`);
    if (webhookUrl) {
      try {
        await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            params: AuthService.signJWT({
              apiKey: org.apiKey,
            }),
          }),
          // @ts-ignore — undici option, not in lib.dom fetch types
          dispatcher: getSsrfSafeDispatcher(),
        });
      } catch (err) {}

      await ioRedis.del(`webhookUrl:${body.state}`);
    }

    const returnURL = await ioRedis.get(`redirect:${body.state}`);
    if (returnURL) {
      await ioRedis.del(`redirect:${body.state}`);
    }

    const extensionToken = integrationProvider.isChromeExtension
      ? AuthService.signJWT({
          integrationId: createUpdate.id,
          organizationId: org.id,
          internalId: String(id),
          provider: integration,
        })
      : undefined;

    // Never leak stored credentials (signed/encrypted secrets) back to the
    // caller. These columns hold the integration access token, refresh token
    // and encrypted custom instance details and must stay server-side.
    const {
      token: _token,
      refreshToken: _refreshToken,
      customInstanceDetails: _customInstanceDetails,
      ...safeIntegration
    } = createUpdate as any;

    return {
      ...safeIntegration,
      onboarding: onboarding === 'true',
      pages,
      ...(returnURL ? { returnURL } : {}),
      ...(extensionToken ? { extensionToken } : {}),
    };
  }

  @Post('/public/provider/:id/connect')
  async saveProviderPage(@Param('id') id: string, @Body() body: any) {
    if (!body.state) {
      throw new Error('Invalid state');
    }

    const organization = await ioRedis.get(`organization:${body.state}`);
    if (!organization) {
      throw new Error('Organization not found');
    }

    const org = await this._organizationService.getOrgById(organization);
    if ((await this._access.forOrganizationId(org.id))?.waitlisted !== false) {
      throw new HttpException('This workspace is on the waitlist.', 403);
    }

    return this._integrationService.saveProviderPage(org.id, id, body);
  }

  @Post('/extension-refresh')
  async extensionRefreshCookies(
    @Body() body: { jwt: string; cookies: string }
  ) {
    let payload: any;
    try {
      payload = AuthService.verifyJWT(body.jwt);
    } catch {
      throw new HttpException('Invalid token', 401);
    }

    const { integrationId, organizationId, internalId, provider } = payload;
    if (
      !integrationId ||
      typeof integrationId !== 'string' ||
      !organizationId ||
      typeof organizationId !== 'string' ||
      !internalId ||
      typeof internalId !== 'string' ||
      !provider ||
      typeof provider !== 'string' ||
      'timeLimit' in payload || // team invite token
      'expires' in payload // password reset token
    ) {
      throw new HttpException('Invalid token payload', 400);
    }

    const integration = await this._integrationService.getIntegrationById(
      organizationId,
      integrationId
    );
    if (
      !integration ||
      integration.internalId !== internalId ||
      integration.providerIdentifier !== provider
    ) {
      throw new HttpException('Integration not found', 404);
    }

    const integrationProvider =
      this._integrationManager.getSocialIntegration(provider);
    if (!integrationProvider?.isChromeExtension) {
      throw new HttpException('Not a Chrome extension integration', 400);
    }

    const authResult = await integrationProvider.authenticate({
      code: body.cookies,
      codeVerifier: '',
    });

    if (typeof authResult === 'string') {
      throw new HttpException(authResult, 400);
    }

    if (String(authResult.id) !== String(integration.internalId)) {
      await this._integrationService.refreshNeeded(
        organizationId,
        integrationId
      );
      return { success: false, reason: 'account_mismatch' };
    }

    await this._integrationService.createOrUpdateIntegration(
      undefined,
      false,
      organizationId,
      integration.name,
      undefined,
      'social',
      integration.internalId,
      integration.providerIdentifier,
      authResult.accessToken,
      '',
      authResult.expiresIn,
      undefined,
      false,
      undefined,
      undefined,
      // stored encrypted like connectSocialMedia does, never signed: the
      // cookies JSON comes from the request
      AuthService.fixedEncryption(
        Buffer.from(body.cookies, 'base64').toString()
      )
    );

    return { success: true };
  }
}
