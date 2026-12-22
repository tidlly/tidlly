import { Injectable } from '@nestjs/common';
import { TemporalService } from 'nestjs-temporal-core';
import { WorkflowExecutionAlreadyStartedError } from '@temporalio/client';
import { PlatformSettingsService } from '@gitroom/nestjs-libraries/database/prisma/tidlly/platform-settings.service';
import { AdminConsoleRepository } from '@gitroom/nestjs-libraries/database/prisma/tidlly/admin-console.repository';
import { PlansService } from '@gitroom/nestjs-libraries/database/prisma/tidlly/plans.service';
import { PaymentProviderManager } from '@gitroom/nestjs-libraries/services/payment/payment.provider.manager';
import { PaymentActivity } from '@gitroom/nestjs-libraries/services/payment/payment.provider.interface';
import { SalesAlertEvent } from '@gitroom/nestjs-libraries/database/prisma/tidlly/tidlly.defaults';
import { esc } from '@gitroom/nestjs-libraries/emails/templates/email.templates';

// ── Payloads ──────────────────────────────────────────────────────────────────
// Who an alert is about. Name, email and workspace are read from the database
// when the caller doesn't pass them.
interface SalesAlertSubject {
  organizationId?: string;
  userId?: string;
  name?: string;
  email?: string;
  workspace?: string;
}

// The plan as the app stores it (SubscriptionTier, MONTHLY / YEARLY)
interface SalesAlertPlan {
  tier?: string;
  period?: string;
}

export interface SalesAlertPayloads {
  signup: SalesAlertSubject & {
    provider: string;
    country?: string;
    referral?: string;
    invited: boolean;
    waitlisted: boolean;
    unconfirmed: boolean;
  };
  trial: SalesAlertSubject & SalesAlertPlan & { trialEnd: Date | null };
  payment: SalesAlertSubject &
    SalesAlertPlan & {
      amountCents: number;
      currency: string;
      kind: 'first' | 'renewal' | 'planChange';
    };
  paymentFailed: SalesAlertSubject &
    SalesAlertPlan & { amountCents: number; currency: string; attempt: number };
  cancelRequested: SalesAlertSubject &
    SalesAlertPlan & {
      cancelAt: Date | null;
      via: 'app' | 'portal';
      reason?: string;
    };
  subscriptionEnded: SalesAlertSubject &
    SalesAlertPlan & { trialEnded: boolean };
  checkoutAbandoned: SalesAlertSubject & SalesAlertPlan;
  onboardingStalled: SalesAlertSubject & {
    signedUpAt: Date;
    unconfirmed: boolean;
  };
  dailySummary: {
    from: Date;
    to: Date;
    signups: number;
    workspaces: number;
    paying: number;
    trialing: number;
    billing: PaymentActivity | null;
  };
}

// What the message shows about the subject, resolved by notify
export interface SalesAlertContact {
  name?: string;
  email?: string;
  workspace?: string;
  // the plan's name and MONTHLY / YEARLY
  plan?: string;
  period?: string;
  adminUrl?: string;
}

// ── Message text (Telegram HTML) ─────────────────────────────────────────────
// Every dynamic value is clipped before escaping, so even values made only of
// characters that escape to 6 (&quot;) keep a message under Telegram's 4096
// by code point, so an emoji is never cut in half (Telegram refuses that)
const clip = (value: unknown, max: number) => {
  const chars = Array.from(String(value ?? '').trim());
  return chars.length > max
    ? `${chars.slice(0, max - 1).join('')}…`
    : chars.join('');
};
const value = (text: unknown, max = 80) => esc(clip(text, max));

const money = (cents: number, currency = 'usd') => {
  const code = (currency || 'usd').toUpperCase();
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: code,
    currencyDisplay: code === 'USD' ? 'narrowSymbol' : 'code',
  }).format(cents / 100);
};

const day = (date: Date | string) =>
  new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(date));

const time = (date: Date | string) =>
  `${new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'UTC',
  }).format(new Date(date))} UTC`;

const PERIODS: Record<string, string> = { MONTHLY: 'Monthly', YEARLY: 'Yearly' };

const planLine = (contact: SalesAlertContact) => {
  if (!contact.plan) {
    return null;
  }
  const period = contact.period
    ? PERIODS[contact.period] || contact.period
    : '';
  return `Plan: ${value(contact.plan, 40)}${
    period ? ` (${value(period, 20)})` : ''
  }`;
};

const subjectLines = (contact: SalesAlertContact) => [
  contact.name ? `Name: ${value(contact.name, 60)}` : null,
  contact.email ? `Email: ${value(contact.email, 100)}` : null,
  contact.workspace ? `Workspace: ${value(contact.workspace, 60)}` : null,
];

const summaryLines = (
  data: SalesAlertPayloads['dailySummary']
): (string | null)[] => {
  const billing = data.billing;
  const amounts = billing
    ? Object.entries(billing.amounts)
        .map(([currency, cents]) => money(cents, currency))
        .join(' + ')
    : '';
  const payments = billing
    ? billing.firstPayments + billing.renewals + billing.planChanges
    : 0;
  return [
    `${time(data.from)} to ${time(data.to)}`,
    '',
    `New sign-ups: ${data.signups} (${data.workspaces} new workspaces)`,
    ...(billing
      ? [
          `Trials started: ${billing.trials}`,
          `Payments: ${payments}${
            payments
              ? ` (${billing.firstPayments} first, ${billing.renewals} renewals, ${billing.planChanges} plan changes), ${amounts}`
              : ''
          }`,
          `Failed payments: ${billing.failedPayments}`,
          `Cancel requests: ${billing.cancelRequests}`,
          `Subscriptions ended: ${billing.ended}`,
          billing.partial
            ? 'Billing numbers are partial: too many events to read them all.'
            : null,
        ]
      : ['Billing activity: not available']),
    '',
    `Paying workspaces now: ${data.paying}`,
    `On a trial now: ${data.trialing}`,
  ];
};

export const salesAlertText = <E extends SalesAlertEvent>(
  event: E,
  payload: SalesAlertPayloads[E],
  contact: SalesAlertContact
): string => {
  const lines: (string | null)[] = [];
  switch (event) {
    case 'signup': {
      const data = payload as SalesAlertPayloads['signup'];
      lines.push(
        '🆕 <b>New sign-up</b>',
        ...subjectLines(contact),
        `Signed up with: ${value(data.provider, 40)}`,
        data.invited ? 'Joined a team (invite)' : null,
        data.waitlisted ? 'On the waitlist' : null,
        data.unconfirmed ? 'Email not confirmed yet' : null,
        data.country ? `Country: ${value(data.country, 8)}` : null,
        data.referral ? `Referral: ${value(data.referral, 32)}` : null
      );
      break;
    }
    case 'trial': {
      const data = payload as SalesAlertPayloads['trial'];
      lines.push(
        '🧪 <b>Trial started</b>',
        ...subjectLines(contact),
        planLine(contact),
        data.trialEnd ? `Trial ends: ${day(data.trialEnd)}` : null
      );
      break;
    }
    case 'payment': {
      const data = payload as SalesAlertPayloads['payment'];
      lines.push(
        {
          first: '💰 <b>First payment</b>',
          renewal: '🔁 <b>Renewal</b>',
          planChange: '🔀 <b>Plan change</b>',
        }[data.kind],
        ...subjectLines(contact),
        `Amount: ${money(data.amountCents, data.currency)}`,
        planLine(contact)
      );
      break;
    }
    case 'paymentFailed': {
      const data = payload as SalesAlertPayloads['paymentFailed'];
      lines.push(
        '⚠️ <b>Payment failed</b>',
        ...subjectLines(contact),
        `Amount due: ${money(data.amountCents, data.currency)}`,
        `Attempt: ${data.attempt}`,
        planLine(contact)
      );
      break;
    }
    case 'cancelRequested': {
      const data = payload as SalesAlertPayloads['cancelRequested'];
      lines.push(
        '🚪 <b>Cancel requested</b>',
        ...subjectLines(contact),
        planLine(contact),
        data.cancelAt ? `Plan ends: ${day(data.cancelAt)}` : null,
        `From: ${data.via === 'portal' ? 'the billing portal' : 'the app'}`,
        data.reason ? `Reason: ${value(data.reason, 250)}` : 'Reason: none given'
      );
      break;
    }
    case 'subscriptionEnded': {
      const data = payload as SalesAlertPayloads['subscriptionEnded'];
      lines.push(
        data.trialEnded
          ? '⌛ <b>Trial ended without paying</b>'
          : '⛔ <b>Subscription ended</b>',
        ...subjectLines(contact),
        planLine(contact)
      );
      break;
    }
    case 'checkoutAbandoned': {
      lines.push(
        "🛒 <b>Opened checkout, didn't pay</b>",
        ...subjectLines(contact),
        planLine(contact)
      );
      break;
    }
    case 'onboardingStalled': {
      const data = payload as SalesAlertPayloads['onboardingStalled'];
      lines.push(
        '😴 <b>Stuck after sign-up</b>',
        ...subjectLines(contact),
        `Signed up: ${time(data.signedUpAt)}`,
        'No channel connected, no post, onboarding not answered',
        data.unconfirmed ? 'Email not confirmed yet' : null
      );
      break;
    }
    case 'dailySummary': {
      lines.push(
        '📊 <b>Daily summary</b>',
        ...summaryLines(payload as SalesAlertPayloads['dailySummary'])
      );
      break;
    }
  }
  if (contact.adminUrl) {
    lines.push(`<a href="${esc(contact.adminUrl)}">Open in admin</a>`);
  }
  return lines.filter((line) => line !== null).join('\n');
};

// ── Sending ───────────────────────────────────────────────────────────────────
export interface TelegramSendResult {
  ok: boolean;
  // why it wasn't sent: Telegram's description, or what is missing
  error?: string;
  status?: number;
  // worth trying again (rate limit, Telegram down, no answer)
  retry?: boolean;
  // seconds Telegram asked to wait (429)
  retryAfter?: number;
}

// One message to a chat through the instance's bot (TELEGRAM_TOKEN). Never
// throws, and never logs or returns the request URL: it carries the token.
export const sendTelegramMessage = async (
  chatId: string,
  text: string
): Promise<TelegramSendResult> => {
  const token = process.env.TELEGRAM_TOKEN;
  if (!token) {
    return { ok: false, error: 'TELEGRAM_TOKEN is not set', retry: false };
  }
  if (!chatId) {
    return { ok: false, error: 'Add a chat ID first', retry: false };
  }
  try {
    const response = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        }),
        signal: AbortSignal.timeout(10000),
      }
    );
    const body = await response.json().catch(() => null);
    if (response.ok && body?.ok) {
      return { ok: true };
    }
    return {
      ok: false,
      status: response.status,
      error:
        typeof body?.description === 'string'
          ? body.description
          : `Telegram answered ${response.status}`,
      retry: response.status === 429 || response.status >= 500,
      ...(typeof body?.parameters?.retry_after === 'number'
        ? { retryAfter: body.parameters.retry_after }
        : {}),
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error && err.name === 'TimeoutError'
          ? 'Telegram did not answer in time'
          : 'Could not reach Telegram',
      retry: true,
    };
  }
};

// Sales events posted to the team's private Telegram channel (Admin → Telegram
// alerts). Generic: callers detect the event (Stripe logic stays in
// StripeService) and pass what they know. Every public method logs and never
// throws, so a webhook or a sign-up can fire it in the background.
@Injectable()
export class SalesAlertService {
  constructor(
    private _temporalService: TemporalService,
    private _settings: PlatformSettingsService,
    private _repository: AdminConsoleRepository,
    private _plans: PlansService,
    private _paymentProviders: PaymentProviderManager
  ) {}

  // The same key twice sends once (webhook retries): the workflow id is
  // sales_alert_<event>_<dedupeKey>
  async notify<E extends SalesAlertEvent>(
    event: E,
    data: SalesAlertPayloads[E],
    dedupeKey: string
  ) {
    try {
      const settings = await this._settings.getSalesAlerts();
      if (!settings.chatId || !settings.events[event]) {
        return;
      }
      const text = salesAlertText(event, data, await this.contact(event, data));
      await this._temporalService.client
        .getRawClient()
        ?.workflow.start('salesAlertWorkflow', {
          taskQueue: 'main',
          workflowId: `sales_alert_${event}_${dedupeKey}`,
          // a send that failed for good can be tried again with the same key
          workflowIdReusePolicy: 'ALLOW_DUPLICATE_FAILED_ONLY',
          args: [{ chatId: settings.chatId, text }],
        });
    } catch (err) {
      // already sent for this key
      if (err instanceof WorkflowExecutionAlreadyStartedError) {
        return;
      }
      console.error('sales_alert_not_started', {
        event,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  // Whether `event` would be sent now (a chat is saved and the event is on),
  // from the cached settings: lets a caller skip its own lookups when alerts
  // are off. Never throws.
  async enabled(event: SalesAlertEvent) {
    try {
      const settings = await this._settings.getSalesAlerts();
      return !!settings.chatId && settings.events[event];
    } catch (err) {
      return false;
    }
  }

  // The send itself, for the alert workflow's activity and the test button
  send(chatId: string, text: string) {
    return sendTelegramMessage(chatId, text);
  }

  // Admin → Telegram alerts → Send test message, to the saved chat
  async sendTest(): Promise<{ ok: boolean; error?: string }> {
    try {
      const { chatId } = await this._settings.getSalesAlerts();
      const result = await this.send(chatId, 'tidlly alerts are connected');
      return result.ok ? { ok: true } : { ok: false, error: result.error };
    } catch (err) {
      return { ok: false, error: 'Could not read the alert settings' };
    }
  }

  // At sign-up: a check after onboardingStalledHours for an account that did
  // nothing yet (signupFollowupWorkflow, one per user)
  async followSignup(userId: string, organizationId: string) {
    await this.startFollowup(
      'onboardingStalled',
      'signupFollowupWorkflow',
      `signup_followup_${userId}`,
      (hours) => ({ userId, organizationId, hours })
    );
  }

  // When a checkout opens: a check after checkoutAbandonedHours. Opening it
  // again while one is pending keeps the pending one.
  async followCheckout(organizationId: string, billing: string, period: string) {
    await this.startFollowup(
      'checkoutAbandoned',
      'checkoutFollowupWorkflow',
      `checkout_followup_${organizationId}`,
      (hours) => ({ organizationId, billing, period, hours })
    );
  }

  // Only while the event would be sent (checked again when it is): no
  // sleeping workflow per sign-up while alerts are off
  private async startFollowup(
    event: 'onboardingStalled' | 'checkoutAbandoned',
    workflow: string,
    workflowId: string,
    args: (hours: number) => Record<string, unknown>
  ) {
    try {
      const settings = await this._settings.getSalesAlerts();
      if (!settings.chatId || !settings.events[event]) {
        return;
      }
      await this._temporalService.client
        .getRawClient()
        ?.workflow.start(workflow, {
          taskQueue: 'main',
          workflowId,
          workflowIdConflictPolicy: 'USE_EXISTING',
          args: [
            args(
              event === 'onboardingStalled'
                ? settings.onboardingStalledHours
                : settings.checkoutAbandonedHours
            ),
          ],
        });
    } catch (err) {
      // a check is already pending for this id
      if (err instanceof WorkflowExecutionAlreadyStartedError) {
        return;
      }
      console.error('sales_alert_followup_not_started', {
        workflow,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  // signupFollowupWorkflow: sends "Stuck after sign-up" when the account
  // still exists, isn't waitlisted and has no channel, no post and no
  // onboarding answers
  async onboardingStalled(userId: string, organizationId: string) {
    try {
      const { user, organization, channels, posts } =
        await this._repository.signupProgress(userId, organizationId);
      if (
        !user ||
        !organization ||
        organization.waitlistedAt ||
        channels ||
        posts ||
        user.onboarding
      ) {
        return;
      }
      await this.notify(
        'onboardingStalled',
        {
          userId,
          organizationId,
          name: [user.name, user.lastName].filter(Boolean).join(' '),
          email: user.email,
          workspace: organization.name,
          signedUpAt: user.createdAt,
          unconfirmed: !user.activated,
        },
        userId
      );
    } catch (err) {
      console.error('sales_alert_onboarding_check_failed', {
        user_id: userId,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  // checkoutFollowupWorkflow: sends "Opened checkout, didn't pay" when the
  // workspace still has no plan, or is still on a trial without a payment
  // method (the card-less sign-up trial). `dedupeKey` is the follow-up run.
  async checkoutAbandoned(
    organizationId: string,
    billing: string,
    period: string,
    dedupeKey: string
  ) {
    try {
      const subscription = await this._repository.liveSubscription(
        organizationId
      );
      if (subscription && subscription.status !== 'trialing') {
        return;
      }
      if (subscription) {
        const trial = await this._paymentProviders
          .getProvider(subscription.provider)
          .getTrialInfo(organizationId);
        // no trial the provider knows of (converted or ended meanwhile) or a
        // card on file: nothing to report
        if (!trial || trial.hasPaymentMethod) {
          return;
        }
      }
      await this.notify(
        'checkoutAbandoned',
        { organizationId, tier: billing, period },
        dedupeKey
      );
    } catch (err) {
      console.error('sales_alert_checkout_check_failed', {
        organization_id: organizationId,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  // salesSummaryWorkflow: the last 24 hours, once a day
  async dailySummary(to: Date) {
    try {
      const settings = await this._settings.getSalesAlerts();
      if (!settings.chatId || !settings.events.dailySummary) {
        return;
      }
      const from = new Date(to.getTime() - 24 * 60 * 60 * 1000);
      const [counts, billing] = await Promise.all([
        this._repository.salesSummary(from, to),
        this.paymentActivity(from, to),
      ]);
      await this.notify(
        'dailySummary',
        { from, to, ...counts, billing },
        to.toISOString().slice(0, 13)
      );
    } catch (err) {
      console.error('sales_alert_summary_failed', {
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  // Billing activity of every payment provider that reports it, added up
  // (null when none does)
  private async paymentActivity(from: Date, to: Date) {
    const reports = await Promise.all(
      this._paymentProviders.getProviders().map(({ name, provider }) =>
        provider.getPaymentActivity(from, to).catch((err) => {
          console.error('sales_alert_payment_activity_failed', {
            provider: name,
            error: err instanceof Error ? err.message : String(err),
          });
          return null;
        })
      )
    );
    let total: PaymentActivity | null = null;
    for (const report of reports.filter(Boolean)) {
      if (!total) {
        total = report;
        continue;
      }
      for (const currency of Object.keys(report.amounts)) {
        total.amounts[currency] =
          (total.amounts[currency] || 0) + report.amounts[currency];
      }
      total.trials += report.trials;
      total.firstPayments += report.firstPayments;
      total.renewals += report.renewals;
      total.planChanges += report.planChanges;
      total.partial = total.partial || report.partial;
      total.failedPayments += report.failedPayments;
      total.cancelRequests += report.cancelRequests;
      total.ended += report.ended;
    }
    return total;
  }

  // Name, email, workspace and plan for the message, and the admin console
  // page it links to: the person for account events, else the workspace
  private async contact<E extends SalesAlertEvent>(
    event: E,
    data: SalesAlertPayloads[E]
  ): Promise<SalesAlertContact> {
    const base = (process.env.FRONTEND_URL || '').replace(/\/$/, '');
    if (event === 'dailySummary') {
      return { adminUrl: base ? `${base}/admin` : undefined };
    }
    const subject = data as SalesAlertSubject & SalesAlertPlan;
    // billing events without a plan show the workspace's current one
    const billing = !['signup', 'onboardingStalled'].includes(event);
    const found =
      subject.email && subject.workspace && (subject.tier || !billing)
        ? null
        : await this._repository
            .salesAlertContact(subject.organizationId, subject.userId)
            .catch(() => null);
    const tier =
      subject.tier || (billing ? found?.subscription?.subscriptionTier : '');
    const period =
      subject.period || (billing ? found?.subscription?.period : '');
    const plan = tier
      ? (await this._plans
          .getActivePlan(tier)
          .then((p) => p?.name)
          .catch((): string | undefined => undefined)) || tier
      : undefined;
    const userId = subject.userId || found?.user?.id;
    const page =
      (event === 'signup' || event === 'onboardingStalled') && userId
        ? `/admin/users?open=${encodeURIComponent(userId)}`
        : subject.organizationId
        ? `/admin/organizations?open=${encodeURIComponent(subject.organizationId)}`
        : userId
        ? `/admin/users?open=${encodeURIComponent(userId)}`
        : '';
    return {
      name:
        subject.name ||
        [found?.user?.name, found?.user?.lastName].filter(Boolean).join(' ') ||
        undefined,
      email: subject.email || found?.user?.email,
      workspace: subject.workspace || found?.organization?.name,
      plan,
      period: period || undefined,
      adminUrl: base && page ? `${base}${page}` : undefined,
    };
  }
}
