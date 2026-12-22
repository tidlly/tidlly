import { Injectable } from '@nestjs/common';
import { TemporalService } from 'nestjs-temporal-core';
import { WorkflowExecutionAlreadyStartedError } from '@temporalio/client';
import { PlatformSettingsService } from '@gitroom/nestjs-libraries/database/prisma/tidlly/platform-settings.service';
import { AdminConsoleRepository } from '@gitroom/nestjs-libraries/database/prisma/tidlly/admin-console.repository';
import { PlansService } from '@gitroom/nestjs-libraries/database/prisma/tidlly/plans.service';
import { PaymentProviderManager } from '@gitroom/nestjs-libraries/services/payment/payment.provider.manager';
import {
  PaymentActivity,
  PaymentRevenue,
} from '@gitroom/nestjs-libraries/services/payment/payment.provider.interface';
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
    // the auth provider's name (Google, Apple…), or Email
    provider: string;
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
      // the Gulf calendar month so far, this payment included (filled by
      // notify; null when no provider reports it)
      monthRevenue?: PaymentRevenue | null;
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
  checkoutAbandoned: SalesAlertSubject & SalesAlertPlan & { openedAt: Date };
  onboardingStalled: SalesAlertSubject & {
    signedUpAt: Date;
    // what the account hasn't done yet
    missing: ('channel' | 'post' | 'onboarding')[];
  };
  dailySummary: {
    from: Date;
    to: Date;
    signups: number;
    workspaces: number;
    paying: number;
    trialing: number;
    billing: PaymentActivity | null;
    monthRevenue?: PaymentRevenue | null;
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

// Amounts: "1234.50 دولار" for USD, "150.00 SAR" for any other currency
const money = (cents: number, currency = 'usd') => {
  const code = (currency || 'usd').toUpperCase();
  const amount = (cents / 100).toFixed(2);
  return code === 'USD' ? `${amount} دولار` : `${amount} ${code}`;
};

// Amounts in several currencies: "79.97 دولار + 150.00 SAR"
const moneyTotal = (amounts: Record<string, number>) => {
  const all = Object.entries(amounts);
  return all.length
    ? all.map(([currency, cents]) => money(cents, currency)).join(' + ')
    : money(0);
};

// "📈 إيراد الشهر حتى الآن: …", approximate when the provider stopped early
const monthRevenueLine = (revenue?: PaymentRevenue | null) =>
  revenue
    ? `📈 إيراد الشهر حتى الآن: ${moneyTotal(revenue.amounts)}${
        revenue.partial ? ' (تقريبي)' : ''
      }`
    : null;

// The team reads Gulf time
const GULF_TIME_ZONE = 'Asia/Dubai';

// "22 ديسمبر 2026، 09:16 بتوقيت الخليج" (Latin digits)
const date = (at: Date | string) => {
  const parts = new Intl.DateTimeFormat('ar-u-nu-latn', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: GULF_TIME_ZONE,
  })
    .formatToParts(new Date(at))
    .reduce(
      (all, part) => ({ ...all, [part.type]: part.value }),
      {} as Record<string, string>
    );
  return `${parts.day} ${parts.month} ${parts.year}، ${parts.hour}:${parts.minute} بتوقيت الخليج`;
};

// "#D20261222 #M202612 #Y2026": the Gulf date, for searching the channel
const dateTags = (at: Date) => {
  const [year, month, day] = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: GULF_TIME_ZONE,
  })
    .format(at)
    .split('-');
  return `#D${year}${month}${day} #M${year}${month} #Y${year}`;
};

// 00:00 on the 1st of the Gulf calendar month `at` falls in. Asia/Dubai is
// UTC+4 all year (no daylight saving).
const gulfMonthStart = (at: Date) => {
  const [year, month] = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    timeZone: GULF_TIME_ZONE,
  })
    .format(at)
    .split('-');
  return new Date(`${year}-${month}-01T00:00:00+04:00`);
};

const PERIODS: Record<string, string> = { MONTHLY: 'شهري', YEARLY: 'سنوي' };

// How the person signed up, as the auth provider names it (Google, Apple…)
const SIGNUP_METHODS: Record<string, string> = { Email: 'البريد الإلكتروني' };

const MISSING_STEPS: Record<
  SalesAlertPayloads['onboardingStalled']['missing'][number],
  string
> = {
  channel: 'لم يربط أي قناة',
  post: 'لم يكتب أي منشور',
  onboarding: 'لم يُجب عن أسئلة البداية',
};

const planLine = (contact: SalesAlertContact) => {
  if (!contact.plan) {
    return null;
  }
  const period = contact.period
    ? PERIODS[contact.period] || contact.period
    : '';
  return `الباقة: ${value(contact.plan, 40)}${
    period ? ` (${value(period, 20)})` : ''
  }`;
};

const subjectLines = (contact: SalesAlertContact) => [
  contact.name ? `الاسم: ${value(contact.name, 60)}` : null,
  contact.email ? `البريد: ${value(contact.email, 100)}` : null,
  contact.workspace ? `مساحة العمل: ${value(contact.workspace, 60)}` : null,
];

const summaryLines = (
  data: SalesAlertPayloads['dailySummary']
): (string | null)[] => {
  const billing = data.billing;
  return [
    `تسجيلات جديدة: ${data.signups}`,
    ...(billing
      ? [
          `تجارب بكارت: ${billing.trials}`,
          `دفعات: ${
            billing.firstPayments + billing.renewals + billing.planChanges
          } (أول دفعة ${billing.firstPayments}، تجديد ${
            billing.renewals
          }، تغيير باقة ${billing.planChanges})`,
          `الإيراد: ${moneyTotal(billing.amounts)}`,
        ]
      : []),
    monthRevenueLine(data.monthRevenue),
    ...(billing
      ? [
          `فشل الدفع: ${billing.failedPayments}`,
          `طلبات إلغاء: ${billing.cancelRequests}`,
        ]
      : []),
    '',
    `مشتركون الآن: ${data.paying}`,
    `في التجربة الآن: ${data.trialing}`,
    billing?.partial
      ? '⚠️ أرقام Stripe غير مكتملة (وصلنا للحد الأقصى من الأحداث)'
      : null,
  ];
};

// The message for an event that happened at `at`: a bold title, a blank
// line, the details, a blank line, the event's hashtags and the date tags.
// In Arabic for the team; every dynamic value is clipped and escaped. The
// admin console link is the message's button (SalesAlertService.notify).
export const salesAlertText = <E extends SalesAlertEvent>(
  event: E,
  payload: SalesAlertPayloads[E],
  contact: SalesAlertContact,
  at: Date
): string => {
  let head: string[] = [];
  let details: (string | null)[] = [];
  let tags: string[] = [];
  switch (event) {
    case 'signup': {
      const data = payload as SalesAlertPayloads['signup'];
      head = ['🆕 <b>تسجيل جديد</b>'];
      details = [
        ...subjectLines(contact),
        `طريقة التسجيل: ${value(
          SIGNUP_METHODS[data.provider] || data.provider,
          40
        )}`,
        data.referral ? `كود الإحالة: ${value(data.referral, 32)}` : null,
        data.invited ? '👥 انضم لفريق عبر دعوة' : null,
        data.waitlisted ? '⏳ في قائمة الانتظار' : null,
        data.unconfirmed ? '✉️ لم يؤكد بريده بعد' : null,
      ];
      tags = ['#تسجيل_جديد'];
      break;
    }
    case 'trial': {
      const data = payload as SalesAlertPayloads['trial'];
      head = ['🎯 <b>بدأ تجربة مجانية بكارت</b>'];
      details = [
        ...subjectLines(contact),
        planLine(contact),
        data.trialEnd ? `تنتهي التجربة: ${date(data.trialEnd)}` : null,
      ];
      tags = ['#تجربة'];
      break;
    }
    case 'payment': {
      const data = payload as SalesAlertPayloads['payment'];
      const amount = money(data.amountCents, data.currency);
      head = [
        '🤲 <b>رزق جديد من ربنا، بارك يارب</b> 🤲',
        '',
        `💰 <b>دفعة جديدة: ${amount}</b>`,
      ];
      details = [
        `النوع: ${
          {
            first: 'أول دفعة للعميل',
            renewal: 'تجديد',
            planChange: 'تغيير باقة',
          }[data.kind]
        }`,
        planLine(contact),
        ...subjectLines(contact),
        monthRevenueLine(data.monthRevenue),
      ];
      tags = [
        '#دفعة',
        {
          first: '#أول_دفعة',
          renewal: '#تجديد',
          planChange: '#تغيير_باقة',
        }[data.kind],
      ];
      break;
    }
    case 'paymentFailed': {
      const data = payload as SalesAlertPayloads['paymentFailed'];
      head = ['⚠️ <b>فشل الدفع</b>'];
      details = [
        ...subjectLines(contact),
        `المبلغ المستحق: ${money(data.amountCents, data.currency)}`,
        `المحاولة رقم: ${data.attempt}`,
      ];
      tags = ['#فشل_الدفع'];
      break;
    }
    case 'cancelRequested': {
      const data = payload as SalesAlertPayloads['cancelRequested'];
      head = ['🛑 <b>طلب إلغاء</b>'];
      details = [
        ...subjectLines(contact),
        `من: ${data.via === 'portal' ? 'بوابة الفوترة' : 'التطبيق'}`,
        data.reason ? `السبب: ${value(data.reason, 250)}` : null,
        data.cancelAt ? `ينتهي في: ${date(data.cancelAt)}` : null,
      ];
      tags = ['#طلب_إلغاء'];
      break;
    }
    case 'subscriptionEnded': {
      const data = payload as SalesAlertPayloads['subscriptionEnded'];
      head = [
        data.trialEnded
          ? '⌛ <b>انتهت التجربة بدون دفع</b>'
          : '📭 <b>انتهى الاشتراك</b>',
      ];
      details = [...subjectLines(contact), planLine(contact)];
      tags = [data.trialEnded ? '#انتهاء_تجربة' : '#انتهاء_اشتراك'];
      break;
    }
    case 'checkoutAbandoned': {
      const data = payload as SalesAlertPayloads['checkoutAbandoned'];
      head = ['🛒 <b>فتح صفحة الدفع ولم يكمل</b>'];
      details = [
        ...subjectLines(contact),
        planLine(contact),
        `فتح صفحة الدفع: ${date(data.openedAt)}`,
      ];
      tags = ['#دفع_غير_مكتمل'];
      break;
    }
    case 'onboardingStalled': {
      const data = payload as SalesAlertPayloads['onboardingStalled'];
      head = ['😴 <b>متوقف بعد التسجيل</b>'];
      details = [
        ...subjectLines(contact),
        `سجّل: ${date(data.signedUpAt)}`,
        data.missing.length
          ? data.missing.map((step) => MISSING_STEPS[step]).join('، و')
          : null,
      ];
      tags = ['#متوقف_بعد_التسجيل'];
      break;
    }
    case 'dailySummary': {
      head = ['📊 <b>ملخص آخر 24 ساعة</b>'];
      details = summaryLines(payload as SalesAlertPayloads['dailySummary']);
      tags = ['#ملخص_يومي'];
      break;
    }
  }
  return [
    ...head,
    '',
    ...details.filter((line) => line !== null),
    '',
    tags.join(' '),
    dateTags(at),
  ].join('\n');
};

// ── Sending ───────────────────────────────────────────────────────────────────
// A page of the admin console (undefined without FRONTEND_URL)
const adminUrl = (path: string) => {
  const base = (process.env.FRONTEND_URL || '').replace(/\/$/, '');
  return base ? `${base}${path}` : undefined;
};

// Telegram only takes https buttons: none on a local http setup
const adminButtonUrl = (url?: string) =>
  url?.startsWith('https://') ? url : undefined;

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
// `buttonUrl` becomes the message's one button to the admin console; Telegram
// refuses buttons that aren't https, so there is none on a local http setup.
export const sendTelegramMessage = async (
  chatId: string,
  text: string,
  buttonUrl?: string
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
          ...(buttonUrl?.startsWith('https://')
            ? {
                reply_markup: {
                  inline_keyboard: [
                    [{ text: 'فتح في لوحة الإدارة', url: buttonUrl }],
                  ],
                },
              }
            : {}),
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
      const contact = await this.contact(event, data);
      // the summary is dated when it is sent, every other alert now
      const at =
        event === 'dailySummary'
          ? (data as SalesAlertPayloads['dailySummary']).to
          : new Date();
      const text = salesAlertText(
        event,
        event === 'payment'
          ? { ...data, monthRevenue: await this.monthRevenue(at) }
          : data,
        contact,
        at
      );
      const buttonUrl = adminButtonUrl(contact.adminUrl);
      await this._temporalService.client
        .getRawClient()
        ?.workflow.start('salesAlertWorkflow', {
          taskQueue: 'main',
          workflowId: `sales_alert_${event}_${dedupeKey}`,
          // a send that failed for good can be tried again with the same key
          workflowIdReusePolicy: 'ALLOW_DUPLICATE_FAILED_ONLY',
          args: [{ chatId: settings.chatId, text, buttonUrl }],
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
  send(chatId: string, text: string, buttonUrl?: string) {
    return sendTelegramMessage(chatId, text, buttonUrl);
  }

  // Admin → Telegram alerts → Send test message, to the saved chat
  async sendTest(): Promise<{ ok: boolean; error?: string }> {
    try {
      const { chatId } = await this._settings.getSalesAlerts();
      const result = await this.send(
        chatId,
        '✅ <b>تم ربط تنبيهات Tidlly بهذه القناة</b>',
        adminButtonUrl(adminUrl('/admin/alerts'))
      );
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
          missing: ['channel', 'post', 'onboarding'],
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
    openedAt: Date,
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
        { organizationId, tier: billing, period, openedAt },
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
      const [counts, billing, monthRevenue] = await Promise.all([
        this._repository.salesSummary(from, to),
        this.paymentActivity(from, to),
        this.monthRevenue(to),
      ]);
      await this.notify(
        'dailySummary',
        { from, to, ...counts, billing, monthRevenue },
        to.toISOString().slice(0, 13)
      );
    } catch (err) {
      console.error('sales_alert_summary_failed', {
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  // What every payment provider that reports it took since the 1st of the
  // Gulf calendar month of `at`, added up (null when none does or all fail)
  private async monthRevenue(at: Date) {
    const reports = await Promise.all(
      this._paymentProviders.getProviders().map(({ name, provider }) =>
        provider.getRevenueSince(gulfMonthStart(at)).catch((err) => {
          console.error('sales_alert_revenue_failed', {
            provider: name,
            error: err instanceof Error ? err.message : String(err),
          });
          return null;
        })
      )
    );
    let total: PaymentRevenue | null = null;
    for (const report of reports.filter(Boolean)) {
      if (!total) {
        total = report;
        continue;
      }
      for (const currency of Object.keys(report.amounts)) {
        total.amounts[currency] =
          (total.amounts[currency] || 0) + report.amounts[currency];
      }
      total.partial = total.partial || report.partial;
    }
    return total;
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
    if (event === 'dailySummary') {
      return { adminUrl: adminUrl('/admin') };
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
      adminUrl: page ? adminUrl(page) : undefined,
    };
  }
}
