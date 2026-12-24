'use client';

import React, { useEffect, useState } from 'react';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import {
  Banner,
  Button,
  Icon,
  IconName,
  Input,
  Pill,
  Section,
  Skeleton,
  Switch,
} from './ui';
import { AdminPage } from './admin.shell';
import {
  SalesAlertEvent,
  SalesAlerts,
  useAdminMutation,
  useAdminSettings,
} from './admin.api';

type Group = 'customers' | 'billing' | 'reports';

const GROUPS: { key: Group; labelKey: string; label: string }[] = [
  { key: 'customers', labelKey: 'tdw_admin_alerts_group_customers', label: 'Customers' },
  { key: 'billing', labelKey: 'tdw_admin_alerts_group_billing', label: 'Billing' },
  { key: 'reports', labelKey: 'tdw_admin_alerts_group_reports', label: 'Reports' },
];

const EVENTS: {
  key: SalesAlertEvent;
  icon: IconName;
  group: Group;
  labelKey: string;
  label: string;
  descriptionKey: string;
  description: string;
}[] = [
  {
    key: 'signup',
    icon: 'user-plus',
    group: 'customers',
    labelKey: 'tdw_admin_alerts_signup_label',
    label: 'New sign-up',
    descriptionKey: 'tdw_admin_alerts_signup_description',
    description: 'Someone creates an account. Shows how they signed up and any referral code.',
  },
  {
    key: 'trial',
    icon: 'play',
    group: 'billing',
    labelKey: 'tdw_admin_alerts_trial_label',
    label: 'Trial started',
    descriptionKey: 'tdw_admin_alerts_trial_description',
    description: 'A workspace starts a free trial with a card added, with the plan and the trial end date.',
  },
  {
    key: 'payment',
    icon: 'banknote',
    group: 'billing',
    labelKey: 'tdw_admin_alerts_payment_label',
    label: 'Payment received',
    descriptionKey: 'tdw_admin_alerts_payment_description',
    description: 'A first payment, renewal or plan change goes through, with the amount, the plan and the month’s revenue so far.',
  },
  {
    key: 'paymentFailed',
    icon: 'triangle-alert',
    group: 'billing',
    labelKey: 'tdw_admin_alerts_paymentFailed_label',
    label: 'Payment failed',
    descriptionKey: 'tdw_admin_alerts_paymentFailed_description',
    description: 'A charge fails, with the amount due and which attempt it was.',
  },
  {
    key: 'cancelRequested',
    icon: 'log-out',
    group: 'billing',
    labelKey: 'tdw_admin_alerts_cancelRequested_label',
    label: 'Cancel requested',
    descriptionKey: 'tdw_admin_alerts_cancelRequested_description',
    description: 'A customer asks to cancel in the app or the billing portal, with their reason.',
  },
  {
    key: 'subscriptionEnded',
    icon: 'circle-x',
    group: 'billing',
    labelKey: 'tdw_admin_alerts_subscriptionEnded_label',
    label: 'Subscription ended',
    descriptionKey: 'tdw_admin_alerts_subscriptionEnded_description',
    description: 'A plan ends, including trials that ended without a payment.',
  },
  {
    key: 'checkoutAbandoned',
    icon: 'credit-card',
    group: 'billing',
    labelKey: 'tdw_admin_alerts_checkoutAbandoned_label',
    label: 'Checkout not finished',
    descriptionKey: 'tdw_admin_alerts_checkoutAbandoned_description',
    description: 'Someone opened checkout and still has no plan a few hours later.',
  },
  {
    key: 'onboardingStalled',
    icon: 'timer',
    group: 'customers',
    labelKey: 'tdw_admin_alerts_onboardingStalled_label',
    label: 'Stuck after sign-up',
    descriptionKey: 'tdw_admin_alerts_onboardingStalled_description',
    description: 'A new account connected no channel, wrote no post and skipped the onboarding questions.',
  },
  {
    key: 'dailySummary',
    icon: 'chart-column',
    group: 'reports',
    labelKey: 'tdw_admin_alerts_dailySummary_label',
    label: 'Daily summary',
    descriptionKey: 'tdw_admin_alerts_dailySummary_description',
    description: 'Every day at 05:00 UTC (09:00 in the Gulf): the last 24 hours in numbers.',
  },
];

// a private channel or group's numeric id: public @channelname chats would
// show customers' names and emails to anyone
const CHAT_ID = /^-\d{5,20}$/;

const validHours = (value: string) =>
  /^\d+$/.test(value.trim()) && Number(value) >= 1 && Number(value) <= 168;

// Telegram sales alerts: the team's private channel hears about sign-ups,
// trials, payments, cancels and a daily summary (SalesAlertService)
export const AdminAlertsPage = () => {
  const { data, error, isLoading, setData } = useAdminSettings();
  const save = useAdminMutation();
  const toast = useToaster();
  const t = useT();
  const { telegramBotName } = useVariables();
  const bot = (telegramBotName || '').replace(/^@/, '');
  const [form, setForm] = useState<SalesAlerts | null>(null);
  const [stalled, setStalled] = useState('');
  const [checkout, setCheckout] = useState('');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const [testing, setTesting] = useState(false);
  const [test, setTest] = useState<{ ok: boolean; error?: string } | null>(null);

  const reset = (alerts: SalesAlerts) => {
    setForm(alerts);
    setStalled(String(alerts.onboardingStalledHours));
    setCheckout(String(alerts.checkoutAbandonedHours));
  };

  useEffect(() => {
    if (data?.alerts && !form) reset(data.alerts);
  }, [data]);

  const next: SalesAlerts | null = form
    ? {
        ...form,
        chatId: form.chatId.trim(),
        onboardingStalledHours: Number(stalled),
        checkoutAbandonedHours: Number(checkout),
      }
    : null;
  const dirty = !!next && !!data && JSON.stringify(next) !== JSON.stringify(data.alerts);
  const chatIdError =
    next && next.chatId && !CHAT_ID.test(next.chatId)
      ? t(
          'tdw_admin_alerts_chat_id_error',
          'Use the numeric ID of a private channel or group (starts with -100).'
        )
      : undefined;
  const hoursError = t('tdw_admin_alerts_hours_error', 'A whole number of hours, from 1 to 168.');
  const errors = {
    stalled: validHours(stalled) ? undefined : hoursError,
    checkout: validHours(checkout) ? undefined : hoursError,
  };
  const invalid = !!chatIdError || !!errors.stalled || !!errors.checkout;
  const savedChatId = data?.alerts?.chatId || '';

  const submit = async () => {
    if (!next || invalid) return;
    setSaving(true);
    setErr('');
    try {
      const saved = await save<{ alerts: SalesAlerts }>('/admin/console/settings/alerts', 'PUT', next);
      setData({ ...data!, alerts: saved.alerts });
      reset(saved.alerts);
      setTest(null);
      toast.show(t('tdw_admin_alerts_saved', 'Telegram alerts saved'));
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const sendTest = async () => {
    setTesting(true);
    setTest(null);
    try {
      setTest(await save<{ ok: boolean; error?: string }>('/admin/console/settings/alerts/test', 'POST'));
    } catch (e) {
      setTest({ ok: false, error: (e as Error).message });
    } finally {
      setTesting(false);
    }
  };

  // the two follow-up checks carry their own waiting time (always shown, so a
  // wrong number can't block Save from a hidden field)
  const delay: Partial<Record<SalesAlertEvent, { value: string; set: (v: string) => void; error?: string; label: string }>> = {
    onboardingStalled: {
      value: stalled,
      set: setStalled,
      error: errors.stalled,
      label: t('tdw_admin_alerts_stalled_hours', 'Stuck after sign-up, check after (hours)'),
    },
    checkoutAbandoned: {
      value: checkout,
      set: setCheckout,
      error: errors.checkout,
      label: t('tdw_admin_alerts_checkout_hours', 'Checkout not finished, check after (hours)'),
    },
  };

  return (
    <AdminPage
      narrow
      title={t('tdw_admin_alerts', 'Telegram alerts')}
      action={
        <div className="flex gap-[8px]">
          <Button variant="ghost" disabled={!dirty || saving} onClick={() => data && reset(data.alerts)}>
            {t('tdw_discard', 'Discard')}
          </Button>
          <Button variant="primary" disabled={!dirty || invalid} loading={saving} loadingLabel={t('tdw_admin_alerts_saving', 'Saving…')} onClick={submit}>
            {t('tdw_save_changes', 'Save changes')}
          </Button>
        </div>
      }
    >
      {error ? (
        <Banner tone="error" title={t('tdw_admin_alerts_load_error', 'Couldn’t load the alert settings.')}>
          {error.message}
        </Banner>
      ) : null}
      {err ? (
        <Banner tone="error" title={t('tdw_admin_alerts_save_error', 'Couldn’t save the alert settings.')}>
          {err}
        </Banner>
      ) : null}

      <div className="grid gap-[16px] rounded-[12px] border border-adm-border bg-adm-card p-[16px]">
        <div className="flex flex-wrap items-center gap-[12px]">
          <img src="/icons/platforms/telegram.png" alt="" className="size-[40px] shrink-0 rounded-[10px]" />
          <div className="grid min-w-0 flex-1 gap-[2px]">
            <span className="flex flex-wrap items-center gap-[8px]">
              <span className="text-[15px] font-semibold">Telegram</span>
              {data ? (
                savedChatId ? (
                  <Pill tone="ok" icon="check">
                    {t('tdw_admin_alerts_connected', 'Connected')}
                  </Pill>
                ) : (
                  <Pill icon="minus">{t('tdw_admin_alerts_off', 'Off')}</Pill>
                )
              ) : null}
            </span>
            <span className="text-[12px] leading-[18px] text-adm-muted-foreground">
              {data && !savedChatId
                ? t('tdw_admin_alerts_off_body', 'Nothing is sent until a chat ID is saved.')
                : bot
                  ? <bdi className="[direction:ltr] [unicode-bidi:isolate]">@{bot}</bdi>
                  : t('tdw_admin_alerts_channel', 'Channel')}
            </span>
          </div>
          <Button
            size="sm"
            icon="send"
            loading={testing}
            loadingLabel={t('tdw_admin_alerts_sending', 'Sending…')}
            disabled={!savedChatId || dirty}
            onClick={sendTest}
          >
            {t('tdw_admin_alerts_send_test', 'Send test message')}
          </Button>
        </div>
        {isLoading || !form ? (
          <Skeleton height={72} radius={10} />
        ) : (
          <div className="grid gap-[12px] border-t border-adm-border pt-[16px]">
            <Input
              label={t('tdw_admin_alerts_chat_id', 'Chat ID')}
              placeholder="-1001234567890"
              className="adm-ltr-field"
              value={form.chatId}
              error={chatIdError}
              hint={
                bot
                  ? t(
                      'tdw_admin_alerts_chat_id_hint',
                      'Add @{{bot}} as an admin of your private channel, then paste the channel ID (starts with -100).',
                      { bot }
                    )
                  : t(
                      'tdw_admin_alerts_chat_id_hint_no_bot',
                      'Add the app’s Telegram bot as an admin of your private channel, then paste the channel ID (starts with -100).'
                    )
              }
              onChange={(e) => setForm({ ...form, chatId: e.target.value })}
            />
            <p className="m-0 flex items-start gap-[6px] text-[12px] leading-[18px] text-adm-muted-foreground">
              <Icon name="lock" size={12} className="mt-[3px] shrink-0" />
              {t(
                'tdw_admin_alerts_private_note',
                'Messages include the customer’s name and email, so use a private channel only the team can see.'
              )}
            </p>
            {dirty && savedChatId ? (
              <p className="caption m-0">
                {t('tdw_admin_alerts_save_first', 'Save your changes to send a test message.')}
              </p>
            ) : null}
            {test ? (
              test.ok ? (
                <Banner tone="success" title={t('tdw_admin_alerts_test_sent', 'Test message sent.')}>
                  {t(
                    'tdw_admin_alerts_test_sent_body',
                    'Check the channel for “⁧✅ تم ربط تنبيهات Tidlly بهذه القناة⁩”.'
                  )}
                </Banner>
              ) : (
                <Banner tone="error" title={t('tdw_admin_alerts_test_failed', 'The test message wasn’t sent.')}>
                  {test.error}
                </Banner>
              )
            ) : null}
          </div>
        )}
      </div>

      <Section
        title={t('tdw_admin_alerts_events', 'Events')}
        description={t('tdw_admin_alerts_events_description', 'Choose what the channel hears about.')}
      >
        {isLoading || !form ? (
          [0, 1, 2].map((i) => <Skeleton key={i} height={44} />)
        ) : (
          <div className="grid gap-[16px]">
            {GROUPS.map((g) => (
              <div key={g.key} className="grid gap-[6px]">
                <h4 className="m-0 text-[12px] font-medium text-adm-muted-foreground">{t(g.labelKey, g.label)}</h4>
                <div className="grid overflow-hidden rounded-[8px] border border-adm-border">
                  {EVENTS.filter((e) => e.group === g.key).map((e) => {
                    const enabled = form.events[e.key] !== false;
                    const wait = delay[e.key];
                    return (
                      <div key={e.key} className="flex items-start gap-[12px] border-t border-adm-border px-[12px] py-[10px] first:border-t-0">
                        <span
                          className={
                            'grid size-[32px] shrink-0 place-items-center rounded-[8px] border border-adm-border bg-adm-muted ' +
                            (enabled ? 'text-adm-foreground' : 'text-adm-muted-foreground/60')
                          }
                        >
                          <Icon name={e.icon} size={16} />
                        </span>
                        <div className="grid min-w-0 flex-1 gap-[2px]">
                          <span className="text-[13px] font-medium">{t(e.labelKey, e.label)}</span>
                          <span className="text-[12px] leading-[18px] text-adm-muted-foreground">
                            {t(e.descriptionKey, e.description)}
                          </span>
                          {wait ? (
                            <span className="mt-[6px] flex flex-wrap items-center gap-[8px] text-[12px] text-adm-muted-foreground">
                              <span>{t('tdw_admin_alerts_check_after_hours', 'Check after (hours)')}</span>
                              <Input
                                aria-label={wait.label}
                                aria-invalid={wait.error ? true : undefined}
                                inputMode="numeric"
                                className="adm-ltr-field w-[72px]"
                                value={wait.value}
                                onChange={(ev) => wait.set(ev.target.value)}
                              />
                            </span>
                          ) : null}
                          {wait?.error ? (
                            <span role="alert" className="text-[12px] leading-[16px] text-adm-destructive">
                              {wait.error}
                            </span>
                          ) : null}
                        </div>
                        <span className="pt-[6px]">
                          <Switch
                            aria-label={t(e.labelKey, e.label)}
                            checked={enabled}
                            onChange={(on) => setForm({ ...form, events: { ...form.events, [e.key]: on } })}
                          />
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
            <p className="m-0 text-[12px] leading-[18px] text-adm-muted-foreground">
              {t(
                'tdw_admin_alerts_timing_description',
                'How long to wait before the follow-up checks. A change applies to sign-ups and checkouts from then on.'
              )}
            </p>
          </div>
        )}
      </Section>
    </AdminPage>
  );
};
