import { Injectable } from '@nestjs/common';
import { Activity, ActivityMethod } from 'nestjs-temporal-core';
import { ApplicationFailure, Context } from '@temporalio/activity';
import { SalesAlertService } from '@gitroom/nestjs-libraries/track/sales.alert.service';

@Injectable()
@Activity()
export class SalesAlertActivity {
  constructor(private _salesAlerts: SalesAlertService) {}

  // A rate limit, Telegram down or no answer is retried (after the wait
  // Telegram asks for on a 429); a refusal (bad chat id, bot not an admin of
  // the channel, no token) is logged and not retried.
  @ActivityMethod()
  async sendSalesAlert(chatId: string, text: string, buttonUrl?: string) {
    const result = await this._salesAlerts.send(chatId, text, buttonUrl);
    if (result.ok) {
      return;
    }
    if (result.retry) {
      throw ApplicationFailure.create({
        message: result.error,
        ...(result.retryAfter
          ? { nextRetryDelay: `${result.retryAfter + 1} seconds` }
          : {}),
      });
    }
    console.error('sales_alert_not_sent', {
      status: result.status,
      error: result.error,
    });
  }

  @ActivityMethod()
  async checkSignupProgress(userId: string, organizationId: string) {
    return this._salesAlerts.onboardingStalled(userId, organizationId);
  }

  // `openedAt`: when the checkout opened (ms)
  @ActivityMethod()
  async checkCheckoutPaid(
    organizationId: string,
    billing: string,
    period: string,
    openedAt: number
  ) {
    // one alert per follow-up run, also when this activity is retried
    return this._salesAlerts.checkoutAbandoned(
      organizationId,
      billing,
      period,
      new Date(openedAt),
      Context.current().info.workflowExecution.runId
    );
  }

  // `to`: the end of the 24 hours to sum up (ms)
  @ActivityMethod()
  async sendSalesSummary(to: number) {
    return this._salesAlerts.dailySummary(new Date(to));
  }
}
