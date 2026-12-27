import {
  Body,
  Controller,
  Get,
  HttpException,
  Param,
  Post,
  Req,
} from '@nestjs/common';
import { SubscriptionService } from '@gitroom/nestjs-libraries/database/prisma/subscriptions/subscription.service';
import { GetOrgFromRequest } from '@gitroom/nestjs-libraries/user/org.from.request';
import { Organization, User } from '@prisma/client';
import { BillingSubscribeDto } from '@gitroom/nestjs-libraries/dtos/billing/billing.subscribe.dto';
import { AdminApplyCouponDto } from '@gitroom/nestjs-libraries/dtos/billing/admin.apply.coupon.dto';
import { ApiTags } from '@nestjs/swagger';
import { GetUserFromRequest } from '@gitroom/nestjs-libraries/user/user.from.request';
import { NotificationService } from '@gitroom/nestjs-libraries/database/prisma/notifications/notification.service';
import { Request } from 'express';
import { AuthService } from '@gitroom/helpers/auth/auth.service';
import { UsersService } from '@gitroom/nestjs-libraries/database/prisma/users/users.service';
import { PaymentService } from '@gitroom/nestjs-libraries/services/payment/payment.service';
import { BillingSyncDto } from '@gitroom/nestjs-libraries/dtos/billing/billing.sync.dto';
import { BillingTrialPlanDto } from '@gitroom/nestjs-libraries/dtos/billing/billing.trial.plan.dto';
import { BillingAiCreditsDto } from '@gitroom/nestjs-libraries/dtos/billing/billing.ai.credits.dto';
import {
  aiCreditCost,
  aiCreditPacks,
  imageCreditAction,
} from '@gitroom/nestjs-libraries/openai/ai.config';
import { CheckPolicies } from '@gitroom/backend/services/auth/permissions/permissions.ability';
import { AccessService } from '@gitroom/nestjs-libraries/database/prisma/tidlly/access.service';
import { TrackService } from '@gitroom/nestjs-libraries/track/track.service';
import { SalesAlertService } from '@gitroom/nestjs-libraries/track/sales.alert.service';
import { adTrackingAllowed } from '@gitroom/nestjs-libraries/track/track.cookies';
import { countryFromHeaders } from '@gitroom/helpers/utils/tracking.consent';
import {
  AuthorizationActions,
  Sections,
} from '@gitroom/backend/services/auth/permissions/permission.exception.class';

@ApiTags('Billing')
@Controller('/billing')
export class BillingController {
  constructor(
    private _subscriptionService: SubscriptionService,
    private _notificationService: NotificationService,
    private _usersService: UsersService,
    private _paymentService: PaymentService,
    private _access: AccessService,
    private _trackService: TrackService,
    private _salesAlerts: SalesAlertService
  ) {}

  // Tidlly: nothing is sold while payments are off in /admin
  private async assertPaymentsEnabled() {
    if (!(await this._access.paymentsEnabled())) {
      throw new HttpException('Payments are not available yet.', 400);
    }
  }

  // Billing routes are the web platform; the org's own provider (or the web
  // default when it has none) handles the action.
  private provider(org: Organization) {
    return this._paymentService.getProviderForOrganization(org.id, 'web');
  }

  // The Meta cookies (fbc / fbp) go to the Stripe metadata, for the webhook's
  // Conversions API events, only when ads measurement is allowed; otherwise
  // the subscription is marked adsDenied, whatever the client sent
  private withAllowedAdIds(req: Request, body: BillingSubscribeDto) {
    if (adTrackingAllowed(req)) {
      return body;
    }
    const { fbc, fbp, ...rest } = body;
    return { ...rest, adsDenied: '1' } as BillingSubscribeDto;
  }

  // The visitor's country as the edge reports it (Cloudflare cf-ipcountry),
  // for the checkout's payment methods
  private visitorCountry(req: Request) {
    return countryFromHeaders((name) => req?.headers?.[name]);
  }

  // Tidlly: a workspace created from another one runs on that workspace's
  // plan, so it never buys a plan or credits of its own
  private assertOwnPlan(org: Organization) {
    if (org.parentId) {
      throw new HttpException(
        'This workspace runs on the plan of the workspace it was created from. Manage billing there.',
        400
      );
    }
  }

  private async assertNoOtherSubscribedAccount(user: User) {
    const other = await this._usersService.getUserWithActiveSubscriptionByEmail(
      user.email,
      user.id
    );
    return !!other;
  }

  @Get('/check/:id')
  async checkId(
    @GetOrgFromRequest() org: Organization,
    @Param('id') body: string
  ) {
    return {
      status: await (await this.provider(org)).checkSubscription(org.id, body),
    };
  }

  @Get('/check-discount')
  async checkDiscount(@GetOrgFromRequest() org: Organization) {
    return {
      offerCoupon: !(await (await this.provider(org)).checkDiscount(org))
        ? false
        : AuthService.signJWT({ discount: true }),
    };
  }

  @Post('/apply-discount')
  async applyDiscount(@GetOrgFromRequest() org: Organization) {
    await (await this.provider(org)).applyDiscount(org);
  }

  @Post('/finish-trial')
  async finishTrial(@GetOrgFromRequest() org: Organization) {
    const provider = await this.provider(org);
    try {
      const action = await provider.finishTrial(org);
      if (action.requiresAction) {
        return { finish: false, ...action };
      }
      return { finish: true };
    } catch (err) {
      console.error('finishTrial failed', err);
      return { finish: false };
    }
  }

  @Get('/is-trial-finished')
  async isTrialFinished(@GetOrgFromRequest() org: Organization) {
    return {
      finished: !org.isTrailing,
    };
  }

  @Post('/embedded')
  async embedded(
    @GetOrgFromRequest() org: Organization,
    @GetUserFromRequest() user: User,
    @Body() body: BillingSubscribeDto,
    @Req() req: Request
  ) {
    await this.assertPaymentsEnabled();
    this.assertOwnPlan(org);
    if (await this.assertNoOtherSubscribedAccount(user)) {
      return { blocked: true };
    }

    const uniqueId = req?.cookies?.track;
    return (await this.provider(org)).embedded(
      uniqueId,
      org.id,
      user.id,
      this.withAllowedAdIds(req, body),
      org.allowTrial,
      this.visitorCountry(req)
    );
  }

  // "Skip for now": the plan's trial without a card
  @Post('/trial')
  async startTrial(
    @GetOrgFromRequest() org: Organization,
    @GetUserFromRequest() user: User,
    @Body() body: BillingSubscribeDto,
    @Req() req: Request
  ) {
    await this.assertPaymentsEnabled();
    this.assertOwnPlan(org);
    if (await this.assertNoOtherSubscribedAccount(user)) {
      return { blocked: true };
    }

    const uniqueId = req?.cookies?.track;
    return (await this.provider(org)).startTrial(
      uniqueId,
      org.id,
      user.id,
      this.withAllowedAdIds(req, body),
      org.allowTrial
    );
  }

  // The plan chosen during the card-less trial, after its card was saved in
  // the embedded checkout (setup mode): kept on the same trial
  @Post('/trial/plan')
  async applyTrialPlan(
    @GetOrgFromRequest() org: Organization,
    @Body() body: BillingTrialPlanDto
  ) {
    this.assertOwnPlan(org);
    return (await this.provider(org)).applyTrialPlan(org.id, body.session);
  }

  @Get('/trial')
  async trialInfo(@GetOrgFromRequest() org: Organization) {
    return (
      (await (await this.provider(org)).getTrialInfo(org.id)) || {
        trialEnd: null,
        hasPaymentMethod: false,
      }
    );
  }

  @Post('/subscribe')
  async subscribe(
    @GetOrgFromRequest() org: Organization,
    @GetUserFromRequest() user: User,
    @Body() body: BillingSubscribeDto,
    @Req() req: Request
  ) {
    await this.assertPaymentsEnabled();
    this.assertOwnPlan(org);
    if (await this.assertNoOtherSubscribedAccount(user)) {
      return { blocked: true };
    }

    const uniqueId = req?.cookies?.track;
    return (await this.provider(org)).subscribe(
      uniqueId,
      org.id,
      user.id,
      this.withAllowedAdIds(req, body),
      org.allowTrial,
      this.visitorCountry(req)
    );
  }

  @Post('/sync')
  async sync(
    @GetOrgFromRequest() org: Organization,
    @GetUserFromRequest() user: User,
    @Body() body: BillingSyncDto
  ) {
    this.assertOwnPlan(org);
    if (await this.assertNoOtherSubscribedAccount(user)) {
      return { blocked: true };
    }
    await this._paymentService.assertCanUseProvider(org.id, body.provider);

    try {
      return await this._paymentService.syncSubscription(body.provider, org.id);
    } catch (e) {
      if (e instanceof HttpException) {
        throw e;
      }
      throw new HttpException((e as Error)?.message || 'Sync failed', 400);
    }
  }

  // AI credits left this month and purchased, what each action costs, and the
  // top-up packs on sale
  @Get('/ai-credits')
  async aiCredits(@GetOrgFromRequest() org: Organization) {
    return {
      ...(await this._subscriptionService.getAiCredits(org.id)),
      costs: {
        write: aiCreditCost('write'),
        agent_message: aiCreditCost('agent_message'),
        image: aiCreditCost(imageCreditAction()),
      },
      packs: aiCreditPacks,
    };
  }

  // Buy a top-up pack: answers the embedded checkout's client secret
  @Post('/ai-credits')
  async buyAiCredits(
    @GetOrgFromRequest() org: Organization,
    @GetUserFromRequest() user: User,
    @Body() body: BillingAiCreditsDto,
    @Req() req: Request
  ) {
    await this.assertPaymentsEnabled();
    this.assertOwnPlan(org);
    return (await this.provider(org)).embeddedAiCredits(
      org.id,
      user.id,
      body.pack,
      this.visitorCountry(req)
    );
  }

  // Polled after checkout until the webhook credited the pack
  @Get('/ai-credits/:id')
  async aiCreditsPurchase(
    @GetOrgFromRequest() org: Organization,
    @Param('id') id: string
  ) {
    return {
      done: await this._subscriptionService.isAiCreditPurchaseDone(org.id, id),
    };
  }

  @Get('/portal')
  async modifyPayment(@GetOrgFromRequest() org: Organization) {
    const { url } = await (await this.provider(org)).portalLink(org.id);
    return {
      portal: url,
    };
  }

  @Get('/invoices')
  @CheckPolicies([AuthorizationActions.Create, Sections.ADMIN])
  async getInvoices(@GetOrgFromRequest() org: Organization) {
    return (await this.provider(org)).getInvoices(org.id);
  }

  @Get('/renewal')
  async getRenewal(@GetOrgFromRequest() org: Organization) {
    return (await this.provider(org)).getRenewalDate(org.id);
  }

  @Get('/')
  @CheckPolicies([AuthorizationActions.Create, Sections.ADMIN])
  getCurrentBilling(@GetOrgFromRequest() org: Organization) {
    return this._paymentService.getSubscription(org.id);
  }

  @Post('/cancel')
  async cancel(
    @GetOrgFromRequest() org: Organization,
    @GetUserFromRequest() user: User,
    @Body() body: { feedback: string },
    @Req() req: Request
  ) {
    const result = await (await this.provider(org)).setToCancel(org.id);

    if (result.cancel_at) {
      // churn in the PostHog funnel: ids only, never the feedback text, and
      // only where analytics is allowed (tdw_consent)
      if (adTrackingAllowed(req)) {
        this._trackService
          .capture(user.id, 'subscription_cancel_requested', {
            organization_id: org.id,
            has_feedback: !!body?.feedback,
          })
          .catch((err) => {});
      }
      // Tidlly: to the team's inbox (never no-reply); replies reach the customer
      await this._notificationService.sendSupportTemplate(
        'subscriptionCancelled',
        { workspace: org.name, email: user.email, feedback: body.feedback },
        user.email
      );
      // the team's sales channel, with the reason. One alert per request:
      // cancelling again after resuming is a new cancel.
      const cancelAt = new Date(result.cancel_at);
      this._salesAlerts
        .notify(
          'cancelRequested',
          {
            organizationId: org.id,
            userId: user.id,
            name: [user.name, user.lastName].filter(Boolean).join(' '),
            email: user.email,
            workspace: org.name,
            cancelAt,
            via: 'app',
            reason:
              typeof body?.feedback === 'string' ? body.feedback : undefined,
          },
          `${org.id}_${Date.now()}`
        )
        .catch((err) => {});
    }

    return result;
  }

  @Post('/prorate')
  async prorate(
    @GetOrgFromRequest() org: Organization,
    @Body() body: BillingSubscribeDto
  ) {
    return (await this.provider(org)).prorate(org.id, body);
  }

  @Get('/charges')
  async getCharges(
    @GetUserFromRequest() user: User,
    @GetOrgFromRequest() org: Organization
  ) {
    if (!user.isSuperAdmin) {
      throw new HttpException('Unauthorized', 400);
    }

    return (await this.provider(org)).getCharges(org.id);
  }

  @Post('/refund-charges')
  async refundCharges(
    @GetUserFromRequest() user: User,
    @GetOrgFromRequest() org: Organization,
    @Body() body: { chargeIds: string[] }
  ) {
    if (!user.isSuperAdmin) {
      throw new HttpException('Unauthorized', 400);
    }

    return (await this.provider(org)).refundCharges(org.id, body.chargeIds);
  }

  @Post('/cancel-subscription')
  async cancelSubscription(
    @GetUserFromRequest() user: User,
    @GetOrgFromRequest() org: Organization
  ) {
    if (!user.isSuperAdmin) {
      throw new HttpException('Unauthorized', 400);
    }

    return (await this.provider(org)).cancelSubscription(org.id);
  }

  @Get('/coupon-info')
  async couponInfo(
    @GetUserFromRequest() user: User,
    @GetOrgFromRequest() org: Organization
  ) {
    if (!user.isSuperAdmin) {
      throw new HttpException('Unauthorized', 400);
    }

    return (await this.provider(org)).getCouponInfo(org.id);
  }

  @Post('/apply-coupon')
  async applyCoupon(
    @GetUserFromRequest() user: User,
    @GetOrgFromRequest() org: Organization,
    @Body() body: AdminApplyCouponDto
  ) {
    if (!user.isSuperAdmin) {
      throw new HttpException('Unauthorized', 400);
    }

    return (await this.provider(org)).applyCoupon(org.id, body);
  }

  @Post('/cancel-coupon')
  async cancelCoupon(
    @GetUserFromRequest() user: User,
    @GetOrgFromRequest() org: Organization
  ) {
    if (!user.isSuperAdmin) {
      throw new HttpException('Unauthorized', 400);
    }

    return (await this.provider(org)).cancelCoupon(org.id);
  }

  @Get('/chatbase-refund/preview')
  async chatbaseRefundPreview(@GetOrgFromRequest() org: Organization) {
    return (await this.provider(org)).chatbaseRefundPreview(org.id);
  }

  @Post('/chatbase-refund')
  async chatbaseRefund(
    @GetUserFromRequest() user: User,
    @GetOrgFromRequest() org: Organization
  ) {
    const refund = await (await this.provider(org)).chatbaseRefund(org.id);

    if (refund.refunded) {
      await this._notificationService.sendEmail(
        process.env.EMAIL_FROM_ADDRESS,
        'Refund issued from Chatbase',
        `Organization ${org.name} received a refund of ${refund.amount} ${refund.currency} and their subscription was cancelled`,
        user.email
      );
    }

    return refund;
  }

  @Post('/add-subscription')
  async addSubscription(
    @Body() body: { subscription: string },
    @GetUserFromRequest() user: User,
    @GetOrgFromRequest() org: Organization
  ) {
    if (!user.isSuperAdmin) {
      throw new Error('Unauthorized');
    }

    await this._subscriptionService.addSubscription(
      org.id,
      body.subscription,
      this._paymentService.getDefaultProviderName('web')
    );
  }
}
