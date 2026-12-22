'use client';

import React, { useEffect, useState } from 'react';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import {
  Banner,
  Button,
  Input,
  Row,
  Section,
  Skeleton,
  Switch,
} from '@gitroom/frontend/components/tidlly/ui';
import { AdminPage } from './admin.shell';
import {
  SalesAlertEvent,
  SalesAlerts,
  useAdminMutation,
  useAdminSettings,
} from './admin.api';

const EVENTS: {
  key: SalesAlertEvent;
  labelKey: string;
  label: string;
  descriptionKey: string;
  description: string;
}[] = [
  {
    key: 'signup',
    labelKey: 'tdw_admin_alerts_signup_label',
    label: 'New sign-up',
    descriptionKey: 'tdw_admin_alerts_signup_description',
    description: 'Someone creates an account. Shows how they signed up and any referral code.',
  },
  {
    key: 'trial',
    labelKey: 'tdw_admin_alerts_trial_label',
    label: 'Trial started',
    descriptionKey: 'tdw_admin_alerts_trial_description',
    description: 'A workspace starts a free trial with a card added, with the plan and the trial end date.',
  },
  {
    key: 'payment',
    labelKey: 'tdw_admin_alerts_payment_label',
    label: 'Payment received',
    descriptionKey: 'tdw_admin_alerts_payment_description',
    description: 'A first payment, renewal or plan change goes through, with the amount, the plan and the month’s revenue so far.',
  },
  {
    key: 'paymentFailed',
    labelKey: 'tdw_admin_alerts_paymentFailed_label',
    label: 'Payment failed',
    descriptionKey: 'tdw_admin_alerts_paymentFailed_description',
    description: 'A charge fails, with the amount due and which attempt it was.',
  },
  {
    key: 'cancelRequested',
    labelKey: 'tdw_admin_alerts_cancelRequested_label',
    label: 'Cancel requested',
    descriptionKey: 'tdw_admin_alerts_cancelRequested_description',
    description: 'A customer asks to cancel in the app or the billing portal, with their reason.',
  },
  {
    key: 'subscriptionEnded',
    labelKey: 'tdw_admin_alerts_subscriptionEnded_label',
    label: 'Subscription ended',
    descriptionKey: 'tdw_admin_alerts_subscriptionEnded_description',
    description: 'A plan ends, including trials that ended without a payment.',
  },
  {
    key: 'checkoutAbandoned',
    labelKey: 'tdw_admin_alerts_checkoutAbandoned_label',
    label: 'Checkout not finished',
    descriptionKey: 'tdw_admin_alerts_checkoutAbandoned_description',
    description: 'Someone opened checkout and still has no plan a few hours later.',
  },
  {
    key: 'onboardingStalled',
    labelKey: 'tdw_admin_alerts_onboardingStalled_label',
    label: 'Stuck after sign-up',
    descriptionKey: 'tdw_admin_alerts_onboardingStalled_description',
    description: 'A new account connected no channel, wrote no post and skipped the onboarding questions.',
  },
  {
    key: 'dailySummary',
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
  const { data, error, isLoading, mutate } = useAdminSettings();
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
      await mutate({ ...data!, alerts: saved.alerts }, { revalidate: false });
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

  return (
    <AdminPage
      title={t('tdw_admin_alerts', 'Telegram alerts')}
      description={t(
        'tdw_admin_alerts_description',
        'Sales events posted to the team’s private Telegram channel: sign-ups, trials, payments, cancels and a daily summary.'
      )}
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
      {data && !savedChatId ? (
        <Banner tone="info" title={t('tdw_admin_alerts_off_title', 'Alerts are off.')}>
          {t('tdw_admin_alerts_off_body', 'Nothing is sent until a chat ID is saved.')}
        </Banner>
      ) : null}

      <Section
        title={t('tdw_admin_alerts_channel', 'Channel')}
        description={t(
          'tdw_admin_alerts_channel_description',
          'Where the alerts go. Messages include the customer’s name and email, so use a private channel only the team can see.'
        )}
        action={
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
        }
      >
        {isLoading || !form ? (
          <Skeleton height={72} radius={10} />
        ) : (
          <div className="grid gap-[12px] py-[4px]">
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
            {dirty && savedChatId ? (
              <p className="caption">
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
      </Section>

      <Section
        title={t('tdw_admin_alerts_events', 'Events')}
        description={t('tdw_admin_alerts_events_description', 'Choose what the channel hears about.')}
      >
        {isLoading || !form
          ? [0, 1, 2].map((i) => <Skeleton key={i} height={44} />)
          : EVENTS.map((e) => (
              <Row
                key={e.key}
                label={t(e.labelKey, e.label)}
                description={t(e.descriptionKey, e.description)}
                control={
                  <Switch
                    aria-label={t(e.labelKey, e.label)}
                    checked={form.events[e.key] !== false}
                    onChange={(on) => setForm({ ...form, events: { ...form.events, [e.key]: on } })}
                  />
                }
              />
            ))}
      </Section>

      <Section
        title={t('tdw_admin_alerts_timing', 'Timing')}
        description={t(
          'tdw_admin_alerts_timing_description',
          'How long to wait before the follow-up checks. A change applies to sign-ups and checkouts from then on.'
        )}
      >
        {isLoading || !form ? (
          <Skeleton height={72} radius={10} />
        ) : (
          <div className="grid grid-cols-2 gap-[12px] mobile:grid-cols-1 py-[4px]">
            <Input
              label={t('tdw_admin_alerts_stalled_hours', 'Stuck after sign-up, check after (hours)')}
              inputMode="numeric"
              value={stalled}
              error={errors.stalled}
              hint={t('tdw_admin_alerts_hours_hint', 'From 1 to 168. The default is {{n}}.', { n: 24 })}
              onChange={(e) => setStalled(e.target.value)}
            />
            <Input
              label={t('tdw_admin_alerts_checkout_hours', 'Checkout not finished, check after (hours)')}
              inputMode="numeric"
              value={checkout}
              error={errors.checkout}
              hint={t('tdw_admin_alerts_hours_hint', 'From 1 to 168. The default is {{n}}.', { n: 2 })}
              onChange={(e) => setCheckout(e.target.value)}
            />
          </div>
        )}
      </Section>
    </AdminPage>
  );
};
