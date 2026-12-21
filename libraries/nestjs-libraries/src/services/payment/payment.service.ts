import { HttpException, Injectable } from '@nestjs/common';
import { PaymentProviderManager } from '@gitroom/nestjs-libraries/services/payment/payment.provider.manager';
import { SubscriptionService } from '@gitroom/nestjs-libraries/database/prisma/subscriptions/subscription.service';
import { PaymentPlatform } from '@gitroom/nestjs-libraries/services/payment/payment.provider.interface';
import { BillingSubscribeDto } from '@gitroom/nestjs-libraries/dtos/billing/billing.subscribe.dto';
import { PlansService } from '@gitroom/nestjs-libraries/database/prisma/tidlly/plans.service';
import { AccessService } from '@gitroom/nestjs-libraries/database/prisma/tidlly/access.service';
import { AdTrackingIds } from '@gitroom/nestjs-libraries/track/track.cookies';

@Injectable()
export class PaymentService {
  constructor(
    private _paymentProviderManager: PaymentProviderManager,
    private _subscriptionService: SubscriptionService,
    private _plans: PlansService,
    private _access: AccessService
  ) {}

  async webhook(
    provider: string,
    rawBody: Buffer,
    headers: Record<string, string | string[] | undefined>
  ) {
    const paymentProvider = this._paymentProviderManager.getProvider(provider);
    // A bad signature is rejected (the request is not from the provider)
    const event = await paymentProvider.validateWebhook(rawBody, headers);
    // A failure while applying a genuine event must not throw back to the
    // provider: log it and answer 2xx so billing state is never half-applied
    // by a retry storm. Inspect the logs (`payment_webhook_failed`) to replay.
    try {
      return await paymentProvider.processWebhook(event);
    } catch (err) {
      console.error('payment_webhook_failed', {
        provider,
        event_type: event?.type,
        event_id: event?.id,
        error: err instanceof Error ? err.message : String(err),
      });
      return { ok: false };
    }
  }

  // Sign-up: the new workspace's free trial without a card starts at once
  // (the same trial as "Maybe later", one per workspace), so onboarding can
  // connect channels before the plan is chosen. Nothing to do with billing
  // off, with the free plan on (the workspace starts on Free; a paid plan's
  // trial is taken at checkout, with a card) or without a plan that has a
  // trial. Never fails the sign-up. `ads` (adTrackingIds) is saved on the
  // trial for the webhook's Meta events.
  async startSignupTrial(
    organizationId: string,
    userId: string,
    ads: AdTrackingIds
  ) {
    if (!process.env.IS_GENERAL) {
      return;
    }
    try {
      if (!(await this._access.paymentsEnabled())) {
        return;
      }
      if ((await this._access.getSettings()).freePlan.enabled) {
        return;
      }
      const billing = await this._plans.getSignupTrialTier();
      if (!billing) {
        return;
      }
      await this._paymentProviderManager
        .getDefaultProvider('web')
        .provider.startTrial(
          '',
          organizationId,
          userId,
          { billing, period: 'MONTHLY', ...ads } as BillingSubscribeDto,
          true
        );
    } catch (err) {
      console.error('signup_trial_not_started', {
        organization_id: organizationId,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  syncSubscription(provider: string, organizationId: string) {
    return this._paymentProviderManager
      .getProvider(provider)
      .syncSubscription(organizationId);
  }

  getDefaultProvider(platform: PaymentPlatform) {
    return this._paymentProviderManager.getDefaultProvider(platform).provider;
  }

  getDefaultProviderName(platform: PaymentPlatform) {
    return this._paymentProviderManager.getDefaultProvider(platform).name;
  }

  // Subscription row + the platform (web / mobile) of the provider that owns it,
  // so clients can tell the user where to manage the subscription.
  async getSubscription(organizationId: string) {
    let subscription =
      await this._subscriptionService.getSubscriptionByOrganizationId(
        organizationId
      );
    if (!subscription) {
      return null;
    }

    // A dangling provider name (provider removed from the build) must not
    // break reading the subscription
    let platform: PaymentPlatform | undefined;
    try {
      const provider = this._paymentProviderManager.getProvider(
        subscription.provider
      );
      platform = provider.platform;
      // Rows from before the provider status was stored: read it once, so
      // the app shows the real state and the price this workspace pays
      if (subscription.status === null && !subscription.isLifetime) {
        await provider.refreshSubscriptionState(organizationId);
        subscription =
          (await this._subscriptionService.getSubscriptionByOrganizationId(
            organizationId
          )) || subscription;
      }
    } catch (err) {
      platform = platform || undefined;
    }

    return {
      ...subscription,
      platform,
    };
  }

  // The provider that handles billing actions for this organization on the
  // given platform: the one owning the current subscription, otherwise the
  // platform default. Throws when the subscription lives on another platform.
  async getProviderForOrganization(
    organizationId: string,
    platform: PaymentPlatform
  ) {
    const subscription =
      await this._subscriptionService.getSubscriptionByOrganizationId(
        organizationId
      );

    if (!subscription) {
      return this._paymentProviderManager.getDefaultProvider(platform).provider;
    }

    const current = this._paymentProviderManager.getProvider(
      subscription.provider
    );
    if (current.platform !== platform) {
      throw new HttpException(
        `Your subscription is managed on ${current.platform}, please use ${current.platform} to manage it`,
        400
      );
    }

    return current;
  }

  // An organization subscribed through one provider cannot checkout, sync or
  // manage the subscription through another one.
  async assertCanUseProvider(organizationId: string, provider: string) {
    const subscription =
      await this._subscriptionService.getSubscriptionByOrganizationId(
        organizationId
      );

    if (!subscription || subscription.provider === provider) {
      return;
    }

    const current = this._paymentProviderManager.getProvider(
      subscription.provider
    );
    const requested = this._paymentProviderManager.getProvider(provider);

    throw new HttpException(
      current.platform !== requested.platform
        ? `Your subscription is managed on ${current.platform}, please use ${current.platform} to manage it`
        : `Your subscription is managed by ${subscription.provider}`,
      400
    );
  }

  // Account deletion: the provider owning the org's subscription, or - when
  // there is no row (missed webhook, cleaned up) - every provider, so nothing
  // keeps charging a deleted account. Providers no-op when they own nothing.
  async cancelAllSubscriptions(organizationId: string) {
    const subscription =
      await this._subscriptionService.getSubscriptionByOrganizationId(
        organizationId
      );

    if (subscription) {
      return this._paymentProviderManager
        .getProvider(subscription.provider)
        .cancelAllSubscriptions(organizationId);
    }

    for (const { provider } of this._paymentProviderManager.getProviders()) {
      await provider.cancelAllSubscriptions(organizationId);
    }
  }

  // The provider that owns the workspace's subscription, else the web default
  private async providerOf(organizationId: string) {
    const subscription =
      await this._subscriptionService.getSubscriptionByOrganizationId(
        organizationId
      );
    return subscription
      ? this._paymentProviderManager.getProvider(subscription.provider)
      : this._paymentProviderManager.getDefaultProvider('web').provider;
  }

  // Partners program: account balance for a reward. Reached from payment
  // webhooks: never throws. reason 'error' = unknown outcome (retry with the
  // same key); any other granted: false = refused, nothing was granted.
  async grantAccountCredit(
    organizationId: string,
    amountCents: number,
    reason: string,
    idempotencyKey: string
  ): Promise<{ granted: boolean; reason?: string }> {
    try {
      return await (
        await this.providerOf(organizationId)
      ).grantAccountCredit(organizationId, amountCents, reason, idempotencyKey);
    } catch (err) {
      console.error('account_credit_not_granted', {
        organization_id: organizationId,
        idempotency_key: idempotencyKey,
        error: err instanceof Error ? err.message : String(err),
      });
      return { granted: false, reason: 'error' };
    }
  }

  async getPaymentFingerprints(organizationId: string): Promise<string[]> {
    try {
      return await (
        await this.providerOf(organizationId)
      ).getPaymentFingerprints(organizationId);
    } catch (err) {
      return [];
    }
  }

  async syncCustomerEmailsAfterSwitch(
    accounts: { id: string; email: string }[]
  ) {
    for (const { provider } of this._paymentProviderManager.getProviders()) {
      await provider.syncCustomerEmailsAfterSwitch(accounts);
    }
  }
}
