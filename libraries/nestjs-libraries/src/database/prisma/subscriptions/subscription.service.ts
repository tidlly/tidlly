import { Injectable } from '@nestjs/common';
import {
  pricing,
  PricingInnerInterface,
} from '@gitroom/nestjs-libraries/database/prisma/subscriptions/pricing';
import { SubscriptionRepository } from '@gitroom/nestjs-libraries/database/prisma/subscriptions/subscription.repository';
import { IntegrationService } from '@gitroom/nestjs-libraries/database/prisma/integrations/integration.service';
import { OrganizationService } from '@gitroom/nestjs-libraries/database/prisma/organizations/organization.service';
import { Organization } from '@prisma/client';
import dayjs from 'dayjs';
import { makeId } from '@gitroom/nestjs-libraries/services/make.is';
import {
  PlansService,
  UNLIMITED,
} from '@gitroom/nestjs-libraries/database/prisma/tidlly/plans.service';
import { AccessService } from '@gitroom/nestjs-libraries/database/prisma/tidlly/access.service';
import {
  AiCreditAction,
  aiCreditCost,
  imageCreditAction,
} from '@gitroom/nestjs-libraries/openai/ai.config';
import {
  AuthorizationActions,
  Sections,
  SubscriptionException,
} from '@gitroom/backend/services/auth/permissions/permission.exception.class';

// Stripe statuses of a renewal whose payment failed. Organization.isTrailing
// is also true for them (it stores "not active"), so trial-only limits must
// not apply: the workspace keeps working while Stripe retries the card.
export const PAYMENT_FAILED_STATUSES = ['past_due', 'unpaid'];

@Injectable()
export class SubscriptionService {
  constructor(
    private readonly _subscriptionRepository: SubscriptionRepository,
    private readonly _integrationService: IntegrationService,
    private readonly _organizationService: OrganizationService,
    private readonly _plans: PlansService,
    private readonly _access: AccessService
  ) {}

  getSubscriptionByOrganizationId(organizationId: string) {
    return this._subscriptionRepository.getSubscriptionByOrganizationId(
      organizationId
    );
  }

  useCredit<T>(
    organization: Organization,
    type = 'ai_images',
    func: () => Promise<T>
  ): Promise<T> {
    return this._subscriptionRepository.useCredit(organization, type, func);
  }

  getCode(code: string) {
    return this._subscriptionRepository.getCode(code);
  }

  // On a real free trial: isTrailing, unless the subscription's last payment
  // failed. Organizations loaded without their subscription status (API key
  // requests) read it from the subscription row.
  async isOnTrial(org: {
    id: string;
    isTrailing: boolean;
    subscription?: { status?: string | null } | null;
  }): Promise<boolean> {
    // Tidlly: a workspace created from another one is on a trial while the
    // workspace that pays is (it never has a trial of its own)
    const billingId = await this._access.billingWorkspaceId(org.id);
    if (billingId !== org.id) {
      const payer = await this._organizationService.getOrgById(billingId);
      return payer
        ? this.isOnTrial({ id: payer.id, isTrailing: payer.isTrailing })
        : false;
    }
    if (!org.isTrailing) {
      return false;
    }
    // Tidlly: the free plan and early access are never a trial, whatever
    // the stored flag says (AccessService.trialApplies)
    const access = await this._access.forOrganizationId(org.id);
    if (!access || !(await this._access.trialApplies(access))) {
      return false;
    }
    const status =
      org.subscription?.status !== undefined
        ? org.subscription.status
        : (await this._subscriptionRepository.getSubscription(org.id))?.status;
    return !PAYMENT_FAILED_STATUSES.includes(status || '');
  }

  // Customer-keyed flows must never touch a subscription owned by another provider
  private async isManagedBy(customerId: string, provider: string) {
    const current =
      await this._subscriptionRepository.getSubscriptionByCustomerId(
        customerId
      );
    return !current || current.provider === provider;
  }

  async deleteSubscription(customerId: string, provider: string) {
    // Reached from payment webhooks: log failures instead of throwing
    try {
      if (!(await this.isManagedBy(customerId, provider))) {
        return { count: 0 };
      }
      await this.modifySubscription(
        customerId,
        pricing.FREE.channel || 0,
        'FREE'
      );
    } catch (e) {
      console.error('Error downgrading subscription:', e);
    }
    try {
      return await this._subscriptionRepository.deleteSubscriptionByCustomerId(
        customerId,
        provider
      );
    } catch (e) {
      console.error('Error deleting subscription:', e);
      return { count: 0 };
    }
  }

  // Store-managed subscriptions (RevenueCat etc.) have no Stripe customer, they are keyed by org
  async deleteSubscriptionByOrgId(organizationId: string, provider: string) {
    const current = await this._subscriptionRepository.getSubscriptionByOrgId(
      organizationId
    );
    if (!current || current.provider !== provider || current.isLifetime) {
      return false;
    }

    // Reached from store webhooks (RevenueCat): log failures, never throw
    try {
      await this.modifySubscriptionByOrg(
        organizationId,
        pricing.FREE.channel || 0,
        'FREE'
      );
      return await this._subscriptionRepository.deleteSubscriptionByOrgId(
        organizationId,
        provider
      );
    } catch (e) {
      console.error('Error deleting subscription by organization:', e);
      return false;
    }
  }

  updateCustomerId(organizationId: string, customerId: string) {
    return this._subscriptionRepository.updateCustomerId(
      organizationId,
      customerId
    );
  }

  updateCancelAt(organizationId: string, cancelAt: number | null) {
    return this._subscriptionRepository.updateCancelAt(
      organizationId,
      cancelAt
    );
  }

  // Reached from payment webhooks: log failures instead of throwing
  async updateProviderState(
    customerId: string,
    provider: string,
    state: {
      status: string;
      trialEndsAt: Date | null;
      priceCents: number | null;
    }
  ) {
    try {
      return await this._subscriptionRepository.updateProviderState(
        customerId,
        provider,
        state
      );
    } catch (e) {
      console.error('Error saving subscription status:', e);
      return { count: 0 };
    }
  }

  async checkSubscription(organizationId: string, subscriptionId: string) {
    return await this._subscriptionRepository.checkSubscription(
      organizationId,
      subscriptionId
    );
  }

  async modifySubscriptionByOrg(
    organizationId: string,
    totalChannels: number,
    billing: 'FREE' | 'STANDARD' | 'TEAM' | 'PRO' | 'ULTIMATE'
  ) {
    if (!organizationId) {
      return false;
    }

    const getCurrentSubscription =
      (await this._subscriptionRepository.getSubscriptionByOrgId(
        organizationId
      ))!;

    // The admin's plans decide team members per tier, like every other limit
    const plans = await this._plans.getPricing();
    const from = plans[getCurrentSubscription?.subscriptionTier || 'FREE'];
    const to = plans[billing];

    const allChannels = await this._integrationService.getIntegrationsList(
      organizationId
    );
    const currentTotalChannels = allChannels.filter((f) => !f.disabled);

    if (currentTotalChannels.length > totalChannels) {
      await this._integrationService.disableIntegrations(
        organizationId,
        currentTotalChannels.length - totalChannels
      );
    }

    // channels are auto-disabled when a subscription lapses; once the new plan
    // can hold all of them and the limit grew, enable everything back (partial
    // enabling or same-plan updates would risk enabling channels the user
    // disabled on purpose)
    if (
      billing !== 'FREE' &&
      currentTotalChannels.length < allChannels.length &&
      allChannels.length <= totalChannels &&
      totalChannels > (getCurrentSubscription?.totalChannels || 0)
    ) {
      try {
        await this._integrationService.enableAllIntegrations(organizationId);
      } catch (err) {
        console.error(
          'Error enabling channels after subscription change:',
          err
        );
      }
    }

    if (from.team_members && !to.team_members) {
      await this._organizationService.disableOrEnableNonSuperAdminUsers(
        organizationId,
        true
      );
    }

    if (!from.team_members && to.team_members) {
      await this._organizationService.disableOrEnableNonSuperAdminUsers(
        organizationId,
        false
      );
    }

    if (billing === 'FREE') {
      await this._integrationService.changeActiveCron(organizationId);
    }

    await this.applyPlanToChildWorkspaces(
      organizationId,
      totalChannels,
      from,
      to,
      billing
    );

    return true;
  }

  async modifySubscription(
    customerId: string,
    totalChannels: number,
    billing: 'FREE' | 'STANDARD' | 'TEAM' | 'PRO' | 'ULTIMATE'
  ) {
    if (!customerId) {
      return false;
    }

    const getOrgByCustomerId =
      await this._subscriptionRepository.getOrganizationByCustomerId(
        customerId
      );

    const getCurrentSubscription =
      (await this._subscriptionRepository.getSubscriptionByCustomerId(
        customerId
      ))!;

    if (
      !getOrgByCustomerId ||
      (getCurrentSubscription && getCurrentSubscription?.isLifetime)
    ) {
      return false;
    }

    // The admin's plans decide team members per tier, like every other limit
    const plans = await this._plans.getPricing();
    const from = plans[getCurrentSubscription?.subscriptionTier || 'FREE'];
    const to = plans[billing];

    const allChannels = await this._integrationService.getIntegrationsList(
      getOrgByCustomerId?.id!
    );
    const currentTotalChannels = allChannels.filter((f) => !f.disabled);

    if (currentTotalChannels.length > totalChannels) {
      await this._integrationService.disableIntegrations(
        getOrgByCustomerId?.id!,
        currentTotalChannels.length - totalChannels
      );
    }

    // channels are auto-disabled when a subscription lapses; once the new plan
    // can hold all of them and the limit grew, enable everything back (partial
    // enabling or same-plan updates would risk enabling channels the user
    // disabled on purpose)
    if (
      billing !== 'FREE' &&
      currentTotalChannels.length < allChannels.length &&
      allChannels.length <= totalChannels &&
      totalChannels > (getCurrentSubscription?.totalChannels || 0)
    ) {
      try {
        await this._integrationService.enableAllIntegrations(
          getOrgByCustomerId?.id!
        );
      } catch (err) {
        console.error(
          'Error enabling channels after subscription change:',
          err
        );
      }
    }

    if (from.team_members && !to.team_members) {
      await this._organizationService.disableOrEnableNonSuperAdminUsers(
        getOrgByCustomerId?.id!,
        true
      );
    }

    if (!from.team_members && to.team_members) {
      await this._organizationService.disableOrEnableNonSuperAdminUsers(
        getOrgByCustomerId?.id!,
        false
      );
    }

    if (billing === 'FREE') {
      await this._integrationService.changeActiveCron(getOrgByCustomerId?.id!);
    }

    await this.applyPlanToChildWorkspaces(
      getOrgByCustomerId.id,
      totalChannels,
      from,
      to,
      billing
    );

    return true;
  }

  // Tidlly: the workspaces created from this one run on its plan. After the
  // plan changes, the ones it still covers (the oldest, up to its number of
  // workspaces) keep to its shared channel limit and its team rule; the others
  // pause on their own, with no plan until it covers them again
  // (AccessService). Without a plan (FREE) they all pause. Reached from
  // payment webhooks: logs failures, never throws.
  private async applyPlanToChildWorkspaces(
    parentId: string,
    totalChannels: number,
    from: PricingInnerInterface,
    to: PricingInnerInterface,
    billing: string
  ) {
    try {
      if (billing === 'FREE') {
        return;
      }
      const children = await this._access.childWorkspaces(parentId);
      if (!children.length) {
        return;
      }
      const workspaces = to.workspaces ?? 1;
      const covered =
        workspaces >= UNLIMITED
          ? children
          : children.slice(0, Math.max(0, workspaces - 1));
      // what the plan's channel limit leaves after the paying workspace
      let room = Math.max(
        0,
        totalChannels -
          (await this._integrationService.countChannels([parentId], {
            disabled: false,
          }))
      );
      for (const { id } of covered) {
        const enabled = await this._integrationService.countChannels([id], {
          disabled: false,
        });
        if (enabled > room) {
          await this._integrationService.disableIntegrations(
            id,
            enabled - room
          );
        }
        room -= Math.min(enabled, room);
        if (from.team_members && !to.team_members) {
          await this._organizationService.disableOrEnableNonSuperAdminUsers(
            id,
            true
          );
        }
        if (!from.team_members && to.team_members) {
          await this._organizationService.disableOrEnableNonSuperAdminUsers(
            id,
            false
          );
        }
      }
    } catch (err) {
      console.error('Error applying the plan to its other workspaces:', err);
    }
  }

  async createOrUpdateSubscription(
    provider: string,
    isTrailing: boolean,
    identifier: string,
    customerId: string,
    totalChannels: number,
    billing: 'STANDARD' | 'TEAM' | 'PRO' | 'ULTIMATE',
    period: 'MONTHLY' | 'YEARLY',
    cancelAt: number | null,
    code?: string,
    org?: string
  ) {
    if (!code) {
      try {
        if (!(await this.isManagedBy(customerId, provider))) {
          return {};
        }
        const load = await this.modifySubscription(
          customerId,
          totalChannels,
          billing
        );
        if (!load) {
          return {};
        }
      } catch (e) {
        console.error('Error modifying subscription:', e);
        return {};
      }
    }
    try {
      return await this._subscriptionRepository.createOrUpdateSubscription(
        provider,
        isTrailing,
        identifier,
        customerId,
        totalChannels,
        billing,
        period,
        cancelAt,
        code,
        org ? { id: org } : undefined
      );
    } catch (e) {
      console.error('Error saving subscription:', e);
      return {};
    }
  }

  async createOrUpdateSubscriptionByOrg(
    isTrailing: boolean,
    organizationId: string,
    provider: string,
    identifier: string,
    totalChannels: number,
    billing: 'STANDARD' | 'TEAM' | 'PRO' | 'ULTIMATE',
    period: 'MONTHLY' | 'YEARLY',
    cancelAt: number | null
  ) {
    const current = await this._subscriptionRepository.getSubscriptionByOrgId(
      organizationId
    );
    if (current && (current.isLifetime || current.provider !== provider)) {
      return {};
    }

    try {
      const load = await this.modifySubscriptionByOrg(
        organizationId,
        totalChannels,
        billing
      );
      if (!load) {
        return {};
      }
    } catch (e) {
      console.error('Error modifying subscription:', e);
      return {};
    }

    return this._subscriptionRepository.createOrUpdateSubscription(
      provider,
      isTrailing,
      identifier,
      '',
      totalChannels,
      billing,
      period,
      cancelAt,
      undefined,
      { id: organizationId }
    );
  }

  getSubscriptionByIdentifier(identifier: string) {
    return this._subscriptionRepository.getSubscriptionByIdentifier(identifier);
  }

  // For work that is metered (minutes) and outlives a single call, so it can't
  // be wrapped in useCredit: the caller picks the id, charging twice is one
  // row, and the same id refunds it on failure
  chargeCredits(
    id: string,
    organizationId: string,
    type: string,
    credits: number
  ) {
    return this._subscriptionRepository.chargeCredits(
      id,
      organizationId,
      type,
      credits
    );
  }

  refundCredits(organizationId: string, id: string) {
    return this._subscriptionRepository.refundCredits(organizationId, id);
  }

  async getSubscription(organizationId: string) {
    return this._subscriptionRepository.getSubscription(organizationId);
  }

  // Usage resets every month on the day the subscription started
  private billingPeriodStart(subscriptionCreatedAt: Date | string) {
    let date = dayjs(subscriptionCreatedAt);
    while (date.isBefore(dayjs())) {
      date = date.add(1, 'month');
    }

    return date.subtract(1, 'month');
  }

  async resetCredits(organizationId: string, type: string) {
    const subscription = await this._subscriptionRepository.getSubscription(
      organizationId
    );

    if (!subscription) {
      return null;
    }

    const { count } = await this._subscriptionRepository.deleteCreditsFrom(
      organizationId,
      this.billingPeriodStart(subscription.createdAt),
      type
    );

    return { deleted: count };
  }

  async checkCredits(organization: Organization, checkType = 'ai_images') {
    // Images are paid with AI credits: answer how many images they still buy
    if (checkType === 'ai_images') {
      const balance = await this.getAiCredits(organization.id);
      return {
        credits: Math.floor(
          balance.available / aiCreditCost(imageCreditAction())
        ),
      };
    }

    // @ts-ignore
    const type = organization?.subscription?.subscriptionTier || 'FREE';

    if (type === 'FREE') {
      return { credits: 0 };
    }

    // @ts-ignore
    const checkFromMonth = this.billingPeriodStart(organization.subscription.createdAt);
    const imageGenerationCount =
      checkType === 'clipping_minutes'
        ? pricing[type].clipping_minutes
        : pricing[type].generate_videos;

    // one allowance for all of the plan's workspaces, like AI credits
    const totalUse = await this._subscriptionRepository.getCreditsFrom(
      (await this._access.workspaceFamily(organization.id)).ids,
      checkFromMonth,
      checkType
    );

    return {
      credits: imageGenerationCount - totalUse,
    };
  }

  // Tidlly AI credits: the plan's monthly allowance (Plan.aiCredits, reset
  // every billing month) plus purchased top-ups, which never expire and are
  // spent after the allowance. One balance per plan: a workspace created from
  // another one uses that workspace's credits (AccessService.billingWorkspaceId),
  // so `billingId` here is always the workspace that pays.
  private async aiCreditsWindow(billingId: string) {
    const subscription = await this._subscriptionRepository.getSubscription(
      billingId
    );
    const tier = subscription?.subscriptionTier || 'FREE';
    const from = subscription
      ? this.billingPeriodStart(subscription.createdAt)
      : dayjs().startOf('month');
    // FREE: the free plan's AI credits while it is on, else none
    const limit =
      (await this._plans.getPricing())[tier]?.image_generation_count || 0;
    return { from, limit };
  }

  // The posts a month the workspace may schedule (its tier's posts_per_month,
  // the free plan's while it is on), counted over the same month as AI
  // credits. null: no limit (early access, unlimited plans).
  async postsWindow(organizationId: string) {
    const access = await this._access.forOrganizationId(organizationId);
    if (access?.mode === 'early') {
      return null;
    }
    // A workspace that can't be found or is waitlisted schedules nothing
    const limit =
      !access || access.waitlisted
        ? 0
        : (await this._plans.getPricing())[access.tier]?.posts_per_month ?? 0;
    if (limit >= UNLIMITED) {
      return null;
    }
    const subscription = await this._subscriptionRepository.getSubscription(
      organizationId
    );
    const from = subscription
      ? this.billingPeriodStart(subscription.createdAt)
      : dayjs().startOf('month');
    return { from: from.toDate(), limit };
  }

  private aiCreditsBalance(
    window: { from: dayjs.Dayjs; limit: number },
    usage: {
      monthlyUsed: number;
      legacyImages: number;
      purchasedUsed: number;
      purchasedTotal: number;
    }
  ) {
    // Images charged before credits existed count at today's image price
    const used =
      usage.monthlyUsed + usage.legacyImages * aiCreditCost('image');
    const monthlyLeft = Math.max(0, window.limit - used);
    const purchased = Math.max(0, usage.purchasedTotal - usage.purchasedUsed);

    return {
      limit: window.limit,
      used,
      monthlyLeft,
      purchased,
      available: monthlyLeft + purchased,
      resetsAt: window.from.add(1, 'month').toDate(),
    };
  }

  async getAiCredits(organizationId: string) {
    const billingId = await this._access.billingWorkspaceId(organizationId);
    const window = await this.aiCreditsWindow(billingId);
    return this.aiCreditsBalance(
      window,
      await this._subscriptionRepository.getAiCreditsUsage(
        billingId,
        window.from.toDate()
      )
    );
  }

  // Whether AI use is metered for the workspace (refused when it can't pay).
  // Workspaces with early access and super admins acting as themselves are
  // not; their usage is still recorded by chargeAiCredits. A free-plan
  // workspace without AI credits is refused outright (402, free_plan_ai).
  async meterAi(organizationId: string, exempt = false) {
    if (exempt) {
      return false;
    }
    const access = await this._access.forOrganizationId(organizationId);
    if (!access || access.mode === 'early') {
      return false;
    }
    // a workspace the plan doesn't cover never spends the plan's credits
    if (access.paused) {
      throw new SubscriptionException({
        action: AuthorizationActions.Create,
        section: Sections.AI,
      });
    }
    if (access.mode === 'free' && !access.freePlan?.aiCredits) {
      throw new SubscriptionException({
        action: AuthorizationActions.Create,
        section: Sections.FREE_PLAN_AI,
      });
    }
    return true;
  }

  // Refuses (402) when the workspace can't pay for the action (meterAi)
  async assertAiCredits(
    organizationId: string,
    action: AiCreditAction,
    exempt = false
  ) {
    if (!(await this.meterAi(organizationId, exempt))) {
      return true;
    }

    const balance = await this.getAiCredits(organizationId);
    if (balance.available < aiCreditCost(action)) {
      throw new SubscriptionException({
        action: AuthorizationActions.Create,
        section: Sections.AI_CREDITS,
      });
    }

    return true;
  }

  // Records one action: the monthly allowance pays first, then top-ups. With
  // `enforce`, an action the balance can't cover is refused (402) instead.
  async chargeAiCredits(
    organizationId: string,
    action: AiCreditAction,
    enforce = false
  ) {
    const cost = aiCreditCost(action);
    const billingId = await this._access.billingWorkspaceId(organizationId);
    const window = await this.aiCreditsWindow(billingId);
    const charge = await this._subscriptionRepository.chargeAiCredits(
      billingId,
      action,
      cost,
      window.from.toDate(),
      (usage) => {
        const balance = this.aiCreditsBalance(window, usage);
        if (enforce && balance.available < cost) {
          return null;
        }
        const fromMonthly = Math.min(cost, balance.monthlyLeft);
        return Math.min(cost - fromMonthly, balance.purchased);
      }
    );

    if (!charge) {
      throw new SubscriptionException({
        action: AuthorizationActions.Create,
        section: Sections.AI_CREDITS,
      });
    }

    return charge;
  }

  // For an AI call that finishes inside the request: charged before it runs
  // (checked and written atomically) and refunded if it fails
  async useAiCredits<T>(
    organizationId: string,
    action: AiCreditAction,
    func: () => Promise<T>,
    exempt = false
  ): Promise<T> {
    const charge = await this.chargeAiCredits(
      organizationId,
      action,
      await this.meterAi(organizationId, exempt)
    );

    try {
      return await func();
    } catch (err) {
      // charged to the workspace that pays (chargeAiCredits)
      await this._subscriptionRepository.refundCredits(
        await this._access.billingWorkspaceId(organizationId),
        charge.id
      );
      throw err;
    }
  }

  // Reached from the payment webhook: logs failures, never throws
  async addAiCreditPurchase(
    id: string,
    organizationId: string,
    credits: number,
    amount: number,
    currency: string,
    provider: string
  ) {
    try {
      return await this._subscriptionRepository.addAiCreditPurchase(
        id,
        organizationId,
        credits,
        amount,
        currency,
        provider
      );
    } catch (e) {
      // Paid but not credited: everything needed to credit it by hand
      console.error(
        `Error adding purchased AI credits (session ${id}, workspace ${organizationId}, ${credits} credits):`,
        e
      );
      return false;
    }
  }

  async isAiCreditPurchaseDone(organizationId: string, id: string) {
    return !!(await this._subscriptionRepository.getAiCreditPurchase(
      organizationId,
      id
    ));
  }

  // A plan granted without a payment: keyed by the workspace only. It used to
  // write the owner's user id into paymentId, which Stripe then rejected as a
  // customer id when the workspace later bought a plan.
  async addSubscription(orgId: string, subscription: any, provider: string) {
    return this.createOrUpdateSubscriptionByOrg(
      false,
      orgId,
      provider,
      makeId(5),
      (await this._plans.getPricing())[subscription].channel!,
      subscription,
      'MONTHLY',
      null
    );
  }

}
