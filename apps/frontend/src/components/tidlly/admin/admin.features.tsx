'use client';

import React, { ReactNode, useState } from 'react';
import { useSWRConfig } from 'swr';
import { useToaster } from '@gitroom/react/toaster/toaster';
import {
  Banner,
  Pill,
  RadioGroup,
  Row,
  Section,
  Skeleton,
  Switch,
} from './ui';
import { INSTANCE_SETTINGS_KEY } from '@gitroom/frontend/components/tidlly/instance/instance.settings';
import { AdminPage } from './admin.shell';
import {
  AdminSettings,
  AdminSignInMethod,
  RegistrationMode,
  useAdminMutation,
  useAdminSettings,
} from './admin.api';
import { GoogleMark } from '@gitroom/frontend/components/auth/providers/google.provider';
import { AppleMark } from '@gitroom/frontend/components/auth/providers/apple.provider';
import { ClaudeMark } from '@gitroom/frontend/components/auth/providers/claude.provider';
import { ChatGptMark } from '@gitroom/frontend/components/auth/providers/chatgpt.provider';

const MODES: { value: RegistrationMode; label: string; description: string }[] = [
  {
    value: 'open',
    label: 'Open',
    description: 'Anyone can create an account and a workspace.',
  },
  {
    value: 'invite',
    label: 'Invite only',
    description: 'Only people with a workspace invite link can sign up.',
  },
  {
    value: 'closed',
    label: 'Closed',
    description: 'No new accounts. The very first account on a fresh instance is still allowed.',
  },
];

const GROUPS = ['Publishing', 'Smart', 'Workspace', 'Developers', 'Growth'];

// The social sign-in buttons, with the logo each one shows and the server
// keys it needs (AuthService.signInSettings sends whether they are set)
const SIGN_IN: Record<
  AdminSignInMethod['key'],
  { label: string; mark: ReactNode; keys: string }
> = {
  google: {
    label: 'Google',
    mark: <GoogleMark />,
    keys: 'GOOGLE_LOGIN_CLIENT_ID and GOOGLE_LOGIN_CLIENT_SECRET (or the YouTube keys)',
  },
  apple: {
    label: 'Apple',
    mark: <AppleMark />,
    keys: 'APPLE_CLIENT_ID, APPLE_TEAM_ID, APPLE_KEY_ID and APPLE_PRIVATE_KEY',
  },
  claude: {
    label: 'Claude',
    mark: <ClaudeMark />,
    keys: 'CLAUDE_OAUTH_CLIENT_ID and CLAUDE_OAUTH_CLIENT_SECRET',
  },
  chatgpt: {
    label: 'ChatGPT',
    mark: <ChatGptMark />,
    keys: 'CHATGPT_OAUTH_CLIENT_ID and CHATGPT_OAUTH_CLIENT_SECRET',
  },
};

export const AdminFeaturesPage = () => {
  const { data, error, isLoading, setData } = useAdminSettings();
  const { mutate: globalMutate } = useSWRConfig();
  const save = useAdminMutation();
  const toast = useToaster();
  const [pending, setPending] = useState<string | null>(null);

  const apply = async (
    key: string,
    path: string,
    body: unknown,
    optimistic: AdminSettings,
    done: string
  ) => {
    setPending(key);
    // Show the change at once; put the saved copy back if the save fails.
    const before = data;
    setData(optimistic);
    try {
      const next = await save<Omit<AdminSettings, 'featureDefinitions' | 'env'>>(path, 'PUT', body);
      setData({ ...optimistic, ...next });
      // The rest of the app reads the public copy; refresh it in this tab.
      globalMutate(INSTANCE_SETTINGS_KEY);
      toast.show(done);
    } catch (e) {
      if (before) setData(before);
      toast.show((e as Error).message, 'warning');
    } finally {
      setPending(null);
    }
  };

  const setMode = (mode: RegistrationMode) =>
    data &&
    apply(
      'registration',
      '/admin/console/settings/registration',
      { mode },
      { ...data, registration: { mode } },
      `Registration is now ${MODES.find((m) => m.value === mode)!.label.toLowerCase()}`
    );

  const setFeature = (key: string, on: boolean, label: string) =>
    data &&
    apply(
      key,
      '/admin/console/settings/features',
      { features: { [key]: on } },
      { ...data, features: { ...data.features, [key]: on } },
      `${label} turned ${on ? 'on' : 'off'}`
    );

  const setSignIn = (key: AdminSignInMethod['key'], on: boolean) =>
    data &&
    apply(
      `signIn:${key}`,
      '/admin/console/settings/sign-in',
      { signIn: { [key]: on } },
      {
        ...data,
        signIn: data.signIn.map((m) =>
          m.key === key ? { ...m, enabled: on } : m
        ),
      },
      `${SIGN_IN[key].label} sign-in turned ${on ? 'on' : 'off'}`
    );

  const envMode = data?.env.DISABLE_REGISTRATION
    ? 'closed (DISABLE_REGISTRATION)'
    : data?.env.INVITE_ONLY_REGISTRATION
    ? 'invite only (INVITE_ONLY_REGISTRATION)'
    : 'open';

  return (
    <AdminPage
      narrow
      title="Features"
      description="Turn parts of Tidlly on or off for every workspace. Changes apply right away."
    >
      {error ? (
        <Banner tone="error" title="Couldn’t load settings.">
          {error.message}
        </Banner>
      ) : null}

      <Section
        title="Registration"
        description={`Who can create a new account. Until you choose, the environment decides: ${envMode}.`}
      >
        {isLoading || !data ? (
          <Skeleton height={120} radius={10} />
        ) : (
          <RadioGroup
            label="Registration"
            columns={3}
            value={data.registration.mode}
            onChange={setMode}
            options={MODES.map((m) => ({
              value: m.value,
              label: m.label,
              description: m.description,
            }))}
          />
        )}
      </Section>

      <Section
        title="Sign-in methods"
        description="The buttons on the sign-in and sign-up pages, on the web and in the mobile apps. Off hides the button and nobody can start a new account with it. Accounts already made with it stay, and their owners can always get in with their email and “Forgot password?”. Email and password is always on."
      >
        {isLoading || !data
          ? [0, 1, 2, 3].map((i) => <Skeleton key={i} height={44} />)
          : (data.signIn || []).map((m) => (
              <Row
                key={m.key}
                label={
                  <span className="inline-flex flex-wrap items-center gap-[8px]">
                    <span
                      className="inline-flex h-[20px] w-[20px] items-center justify-center [&_svg]:h-[18px] [&_svg]:w-[18px]"
                      aria-hidden="true"
                    >
                      {SIGN_IN[m.key].mark}
                    </span>
                    {SIGN_IN[m.key].label}
                    {m.configured ? null : (
                      <Pill tone="warn" icon="triangle-alert">
                        Not set up
                      </Pill>
                    )}
                  </span>
                }
                description={
                  m.configured
                    ? m.enabled
                      ? 'Shown on the sign-in and sign-up pages.'
                      : 'Hidden. No new accounts with it.'
                    : `Never shown until ${SIGN_IN[m.key].keys} are set on the server.`
                }
                control={
                  <Switch
                    aria-label={`${SIGN_IN[m.key].label} sign-in`}
                    checked={m.enabled}
                    disabled={pending === `signIn:${m.key}`}
                    onChange={(on) => setSignIn(m.key, on)}
                  />
                }
              />
            ))}
      </Section>

      {GROUPS.map((group) => {
        const defs = (data?.featureDefinitions || []).filter((f) => f.group === group);
        if (!defs.length && !isLoading) return null;
        return (
          <Section key={group} title={group}>
            {isLoading || !data
              ? [0, 1].map((i) => <Skeleton key={i} height={44} />)
              : defs.map((f) => (
                  <Row
                    key={f.key}
                    label={
                      <span className="inline-flex flex-wrap items-center gap-[8px]">
                        {f.label}
                        {!f.applied ? (
                          <Pill icon="clock">Saved only, applied in a later release</Pill>
                        ) : null}
                      </span>
                    }
                    description={
                      <>
                        {f.description}
                        <br />
                        <span className="caption">Off hides: {f.hides}</span>
                      </>
                    }
                    control={
                      <Switch
                        aria-label={f.label}
                        checked={data.features[f.key] !== false}
                        disabled={pending === f.key}
                        onChange={(v) => setFeature(f.key, v, f.label)}
                      />
                    }
                  />
                ))}
          </Section>
        );
      })}

      {data?.env.TIDLLY_DISABLED_FEATURES ? (
        <Banner tone="info" title="Environment defaults.">
          TIDLLY_DISABLED_FEATURES is set to “{data.env.TIDLLY_DISABLED_FEATURES}”. Those features start off until you
          switch them here.
        </Banner>
      ) : null}
    </AdminPage>
  );
};
