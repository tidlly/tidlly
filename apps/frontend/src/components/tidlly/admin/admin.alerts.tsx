'use client';

import React, { useEffect, useState } from 'react';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { useVariables } from '@gitroom/react/helpers/variable.context';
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

const EVENTS: { key: SalesAlertEvent; label: string; description: string }[] = [
  {
    key: 'signup',
    label: 'New sign-up',
    description: 'Someone creates an account. Shows how they signed up and any referral code.',
  },
  {
    key: 'trial',
    label: 'Trial started',
    description: 'A workspace starts a free trial with a card added, with the plan and the trial end date.',
  },
  {
    key: 'payment',
    label: 'Payment received',
    description: 'A first payment or a renewal goes through, with the amount and plan.',
  },
  {
    key: 'paymentFailed',
    label: 'Payment failed',
    description: 'A charge fails, with the amount due and which attempt it was.',
  },
  {
    key: 'cancelRequested',
    label: 'Cancel requested',
    description: 'A customer asks to cancel in the app or the billing portal, with their reason.',
  },
  {
    key: 'subscriptionEnded',
    label: 'Subscription ended',
    description: 'A plan ends, including trials that ended without a payment.',
  },
  {
    key: 'checkoutAbandoned',
    label: 'Checkout not finished',
    description: 'Someone opened checkout and still has no plan a few hours later.',
  },
  {
    key: 'onboardingStalled',
    label: 'Stuck after sign-up',
    description: 'A new account connected no channel, wrote no post and skipped the onboarding questions.',
  },
  {
    key: 'dailySummary',
    label: 'Daily summary',
    description: 'Every day at 05:00 UTC (09:00 in the Gulf): the last 24 hours in numbers.',
  },
];

// a private channel or group's numeric id: public @channelname chats would
// show customers' names and emails to anyone
const CHAT_ID = /^-\d{5,20}$/;

const hoursError = (value: string) =>
  /^\d+$/.test(value.trim()) && Number(value) >= 1 && Number(value) <= 168
    ? undefined
    : 'A whole number of hours, from 1 to 168.';

// Telegram sales alerts: the team's private channel hears about sign-ups,
// trials, payments, cancels and a daily summary (SalesAlertService)
export const AdminAlertsPage = () => {
  const { data, error, isLoading, mutate } = useAdminSettings();
  const save = useAdminMutation();
  const toast = useToaster();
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
      ? 'Use the numeric ID of a private channel or group (starts with -100).'
      : undefined;
  const errors = {
    stalled: hoursError(stalled),
    checkout: hoursError(checkout),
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
      toast.show('Telegram alerts saved');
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
      title="Telegram alerts"
      description="Sales events posted to the team's private Telegram channel: sign-ups, trials, payments, cancels and a daily summary."
      action={
        <div className="flex gap-[8px]">
          <Button variant="ghost" disabled={!dirty || saving} onClick={() => data && reset(data.alerts)}>
            Discard
          </Button>
          <Button variant="primary" disabled={!dirty || invalid} loading={saving} loadingLabel="Saving…" onClick={submit}>
            Save changes
          </Button>
        </div>
      }
    >
      {error ? (
        <Banner tone="error" title="Couldn’t load the alert settings.">
          {error.message}
        </Banner>
      ) : null}
      {err ? (
        <Banner tone="error" title="Couldn’t save the alert settings.">
          {err}
        </Banner>
      ) : null}
      {data && !savedChatId ? (
        <Banner tone="info" title="Alerts are off.">
          Nothing is sent until a chat ID is saved.
        </Banner>
      ) : null}

      <Section
        title="Channel"
        description="Where the alerts go. Messages include the customer’s name and email, so use a private channel only the team can see."
        action={
          <Button
            size="sm"
            icon="send"
            loading={testing}
            loadingLabel="Sending…"
            disabled={!savedChatId || dirty}
            onClick={sendTest}
          >
            Send test message
          </Button>
        }
      >
        {isLoading || !form ? (
          <Skeleton height={72} radius={10} />
        ) : (
          <div className="grid gap-[12px] py-[4px]">
            <Input
              label="Chat ID"
              placeholder="-1001234567890"
              value={form.chatId}
              error={chatIdError}
              hint={`Add ${
                bot ? `@${bot}` : 'the app’s Telegram bot'
              } as an admin of your private channel, then paste the channel ID (starts with -100)`}
              onChange={(e) => setForm({ ...form, chatId: e.target.value })}
            />
            {dirty && savedChatId ? (
              <p className="caption">Save your changes to send a test message.</p>
            ) : null}
            {test ? (
              test.ok ? (
                <Banner tone="success" title="Test message sent.">
                  Check the channel for “tidlly alerts are connected”.
                </Banner>
              ) : (
                <Banner tone="error" title="The test message wasn’t sent.">
                  {test.error}
                </Banner>
              )
            ) : null}
          </div>
        )}
      </Section>

      <Section title="Events" description="Choose what the channel hears about.">
        {isLoading || !form
          ? [0, 1, 2].map((i) => <Skeleton key={i} height={44} />)
          : EVENTS.map((e) => (
              <Row
                key={e.key}
                label={e.label}
                description={e.description}
                control={
                  <Switch
                    aria-label={e.label}
                    checked={form.events[e.key] !== false}
                    onChange={(on) => setForm({ ...form, events: { ...form.events, [e.key]: on } })}
                  />
                }
              />
            ))}
      </Section>

      <Section
        title="Timing"
        description="How long to wait before the follow-up checks. A change applies to sign-ups and checkouts from then on."
      >
        {isLoading || !form ? (
          <Skeleton height={72} radius={10} />
        ) : (
          <div className="grid grid-cols-2 gap-[12px] mobile:grid-cols-1 py-[4px]">
            <Input
              label="Stuck after sign-up, check after (hours)"
              inputMode="numeric"
              value={stalled}
              error={errors.stalled}
              hint="From 1 to 168. The default is 24."
              onChange={(e) => setStalled(e.target.value)}
            />
            <Input
              label="Checkout not finished, check after (hours)"
              inputMode="numeric"
              value={checkout}
              error={errors.checkout}
              hint="From 1 to 168. The default is 2."
              onChange={(e) => setCheckout(e.target.value)}
            />
          </div>
        )}
      </Section>
    </AdminPage>
  );
};
