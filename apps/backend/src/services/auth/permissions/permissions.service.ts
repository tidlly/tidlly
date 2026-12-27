import { Ability, AbilityBuilder, AbilityClass } from '@casl/ability';
import { Injectable } from '@nestjs/common';
import { PlansService } from '@gitroom/nestjs-libraries/database/prisma/tidlly/plans.service';
import {
  AccessService,
  OrganizationAccess,
} from '@gitroom/nestjs-libraries/database/prisma/tidlly/access.service';
import { SubscriptionService } from '@gitroom/nestjs-libraries/database/prisma/subscriptions/subscription.service';
import { PostsService } from '@gitroom/nestjs-libraries/database/prisma/posts/posts.service';
import { IntegrationService } from '@gitroom/nestjs-libraries/database/prisma/integrations/integration.service';
import { WebhooksService } from '@gitroom/nestjs-libraries/database/prisma/webhooks/webhooks.service';
import { AuthorizationActions, Sections } from './permission.exception.class';
import { sessionCookieName } from '@gitroom/helpers/subdomain/subdomain.management';

export type AppAbility = Ability<[AuthorizationActions, Sections]>;

// A super admin acting as themselves skips the paywall and plan limits; an
// impersonation session shows the impersonated workspace as it really is.
export const isBillingExempt = (
  user: { isSuperAdmin?: boolean } | undefined,
  req: { cookies?: Record<string, string>; headers: Record<string, any> }
) =>
  !!user?.isSuperAdmin &&
  !(req.cookies?.[sessionCookieName('impersonate')] || req.headers.impersonate);

@Injectable()
export class PermissionsService {
  constructor(
    private _subscriptionService: SubscriptionService,
    private _postsService: PostsService,
    private _integrationService: IntegrationService,
    private _webhooksService: WebhooksService,
    private _plans: PlansService,
    private _access: AccessService
  ) {}
  // The limits of the workspace's tier (AccessService decides which: its
  // plan, the free plan, or upstream's FREE)
  async getPackageOptions(orgId: string, access: OrganizationAccess) {
    const subscription =
      await this._subscriptionService.getSubscriptionByOrganizationId(orgId);

    const tier = access.tier;

    const { channel, ...all } = (await this._plans.getPricing())[tier];
    return {
      subscription,
      options: {
        ...all,
        ...{ channel: tier === 'FREE' ? channel : -10 },
      },
    };
  }

  async isFreePlan(orgId: string) {
    return (await this._access.forOrganizationId(orgId))?.mode === 'free';
  }

  async check(
    orgId: string,
    created_at: Date,
    permission: 'USER' | 'ADMIN' | 'SUPERADMIN',
    requestedPermission: Array<[AuthorizationActions, Sections]>,
    refreshChannelId?: string
  ) {
    const { can, build } = new AbilityBuilder<
      Ability<[AuthorizationActions, Sections]>
    >(Ability as AbilityClass<AppAbility>);

    const isAdmin = ['ADMIN', 'SUPERADMIN'].includes(permission);

    const access = await this._access.forOrganizationId(orgId);

    // A waitlisted workspace can do nothing yet (app, API keys and MCP), nor
    // can a workspace created from another one that the plan doesn't cover
    if (!access || access.waitlisted || access.paused) {
      return build({
        detectSubjectType: (item) =>
          // eslint-disable-next-line @typescript-eslint/ban-ts-comment
          // @ts-ignore
          item.constructor,
      });
    }

    // Early access (and servers that enforce no limits): everything except
    // the admin section, which still needs an admin
    if (requestedPermission.length === 0 || access.mode === 'early') {
      for (const [action, section] of requestedPermission) {
        if (section === Sections.ADMIN && !isAdmin) {
          continue;
        }
        can(action, section);
      }
      return build({
        detectSubjectType: (item) =>
          // eslint-disable-next-line @typescript-eslint/ban-ts-comment
          // @ts-ignore
          item.constructor,
      });
    }

    const { subscription, options } = await this.getPackageOptions(
      orgId,
      access
    );
    for (const [action, section] of requestedPermission) {
      // check for the amount of channels
      if (section === Sections.CHANNEL) {
        // Refreshing an existing channel doesn't add a new one, so skip the limit check
        // but only if the channel actually belongs to this org
        if (refreshChannelId) {
          const existingIntegration =
            await this._integrationService.getIntegrationByInternalId(
              orgId,
              refreshChannelId
            );
          if (existingIntegration) {
            can(action, section);
            continue;
          }
        }

        // Tidlly: the workspaces created from one share its plan's channels,
        // counted together against its subscription (AccessService)
        const family = await this._access.workspaceFamily(orgId);
        const [totalChannels, billing] = await Promise.all([
          this._integrationService.countChannels(family.ids, {
            refreshNeeded: false,
          }),
          family.billingId === orgId
            ? subscription
            : this._subscriptionService.getSubscriptionByOrganizationId(
                family.billingId
              ),
        ]);
        const limit = await this._access.channelLimitFor(
          access,
          billing?.totalChannels
        );

        if (limit === null || limit > totalChannels) {
          can(action, section);
          continue;
        }
      }

      if (section === Sections.WEBHOOKS) {
        const totalWebhooks = await this._webhooksService.getTotal(orgId);
        if (totalWebhooks < options.webhooks) {
          can(AuthorizationActions.Create, section);
          continue;
        }
      }

      // check for posts per month (PostsService.assertPostsLeft checks the
      // exact posts of a save)
      if (section === Sections.POSTS_PER_MONTH) {
        if ((await this._postsService.postsLeftThisMonth(orgId)) > 0) {
          can(action, section);
          continue;
        }
      }

      if (section === Sections.TEAM_MEMBERS && options.team_members) {
        can(action, section);
        continue;
      }

      if (section === Sections.ADMIN && isAdmin) {
        can(action, section);
        continue;
      }

      if (
        section === Sections.COMMUNITY_FEATURES &&
        options.community_features
      ) {
        can(action, section);
        continue;
      }

      if (
        section === Sections.FEATURED_BY_GITROOM &&
        options.featured_by_gitroom
      ) {
        can(action, section);
        continue;
      }

      if (section === Sections.AUTO_POST && options.autoPost) {
        can(action, section);
        continue;
      }

      if (section === Sections.AI && options.ai) {
        can(action, section);
        continue;
      }

      if (
        section === Sections.IMPORT_FROM_CHANNELS &&
        options.import_from_channels
      ) {
        can(action, section);
      }
    }

    return build({
      detectSubjectType: (item) =>
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-ignore
        item.constructor,
    });
  }
}
