'use client';

import { FC, ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { HttpStatusCode } from 'axios';
import { useRouter } from 'next/navigation';
import { Redirect } from '@gitroom/frontend/components/layout/redirect';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import dayjs from 'dayjs';
import { continueProviderList } from '@gitroom/frontend/components/new-launch/providers/continue-provider/list';
import { IntegrationContext } from '@gitroom/frontend/components/launches/helpers/use.integration';
import { newDayjs } from '@gitroom/frontend/components/layout/set.timezone';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import {
  Button,
  EmptyState,
  LinkButton,
  TidllyScope,
} from '@gitroom/frontend/components/tidlly/ui';
import { capturePostHog } from '@gitroom/react/helpers/posthog';
import { useToaster } from '@gitroom/react/toaster/toaster';
import useSWR from 'swr';
import {
  ConnectCallback,
  forgetConnectCallback,
  readConnectCallback,
  rememberConnectCallback,
} from '@gitroom/frontend/components/launches/helpers/connect.callback';

// Providers connected through the browser extension hand their cookies over in
// this tab's sessionStorage instead of the URL (see AddProviderComponent). Read
// once and removed right away; the in-memory copy is dropped after the connect
// request.
const extensionCodes = new Map<string, string>();
const takeExtensionCode = (state: string) => {
  const key = `extension-cookies:${state}`;
  try {
    const stored = sessionStorage.getItem(key);
    if (stored) {
      extensionCodes.set(state, stored);
      sessionStorage.removeItem(key);
    }
  } catch {
    // site storage blocked: nothing was handed over
  }
  return extensionCodes.get(state);
};

interface TwoStepState {
  integrationId: string;
  onboarding: boolean;
  pages: any[];
  returnURL?: string;
}

interface SuccessState {
  message: string;
  // the app's own link the page sent the browser to (the phone app's), for
  // when the browser stays on this page
  returnTo?: string;
}

// This browser did not ask for the connection: where the channel goes
interface ConfirmState {
  platform: string;
  workspace: string;
}

// Tidlly: connecting, connected, failed or waiting for a confirmation, on
// the continue step's page card (app/tidlly/continue.scss) with the kit's
// empty-state layout
const ConnectState: FC<{
  icon: string;
  tone: 'success' | 'error' | 'busy' | 'confirm';
  title: ReactNode;
  body: ReactNode;
  action?: ReactNode;
  secondary?: ReactNode;
  notes?: ReactNode[];
}> = ({ icon, tone, title, body, action, secondary, notes }) => (
  <TidllyScope className="tdw-continue-page">
    <div
      className={`tdw-continue-card tdw-continue-state is-${tone}`}
      role={
        tone === 'error' ? 'alert' : tone === 'confirm' ? undefined : 'status'
      }
      aria-busy={tone === 'busy' || undefined}
    >
      <EmptyState
        icon={icon}
        title={title}
        body={body}
        action={action}
        secondary={secondary}
      />
      {notes?.map((note, index) => (
        <p key={index} className="tdw-continue-note">
          {note}
        </p>
      ))}
    </div>
  </TidllyScope>
);

// A link that opens an app (its own scheme), not a web page
const isAppLink = (url: string) =>
  /^[a-z][a-z0-9+.-]*:/i.test(url) && !/^https?:/i.test(url);

interface ContinueIntegrationProps {
  provider: string;
  searchParams: any;
  logged: boolean;
}

const ConnectingState: FC = () => {
  const t = useT();
  return (
    <ConnectState
      icon="loader-circle"
      tone="busy"
      title={t('tdw_connecting_channel', 'Connecting your channel')}
      body={t('please_wait', 'Please wait while we connect your account...')}
    />
  );
};

// The connect a callback without our state answers, from the server: this
// browser kept none because it didn't start the connect (the phone app opens
// the platform in the default browser). `stateless` without a connect: the
// provider's callback, but the server found no open connect for it (the
// platform returned an error, or the link is old).
const useStatelessCallback = (
  provider: string,
  searchParams: any,
  enabled: boolean
) => {
  const fetch = useFetch();
  return useSWR<{ callback?: ConnectCallback; stateless?: boolean }>(
    enabled ? `stateless-callback-${provider}` : null,
    async () => {
      const query = new URLSearchParams(
        Object.entries(searchParams || {}).filter(
          (entry): entry is [string, string] => typeof entry[1] === 'string'
        )
      ).toString();
      const response = await fetch(
        `/integrations/social-callback/${provider}?${query}`
      );
      return response.ok ? response.json() : {};
    },
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      revalidateIfStale: false,
      shouldRetryOnError: false,
    }
  );
};

// A platform that sends the user back without our state, to one URL for all
// its channels (statelessCallback): the connect this browser started names
// the channel, its state and the param the platform puts the result in. A
// browser that kept none asks the server before connecting.
export const ContinueIntegration: FC<ContinueIntegrationProps> = (props) => {
  const t = useT();
  const [kept] = useState(() =>
    !props.searchParams?.state && typeof window !== 'undefined'
      ? readConnectCallback(props.searchParams)
      : undefined
  );
  const ask = !props.searchParams?.state && !kept;
  const { data, error } = useStatelessCallback(
    props.provider,
    props.searchParams,
    ask
  );

  // until the server answers (also while rendering on the server, where
  // nothing is asked): connecting starts only once the connect is known
  if (ask && data === undefined && !error) {
    return <ConnectingState />;
  }

  // nothing to connect with: said here, not as an expired link
  if (ask && data?.stateless && !data.callback) {
    return (
      <ConnectState
        icon="circle-x"
        tone="error"
        title={t('tdw_connect_failed', "We couldn't connect this channel")}
        body={t(
          'tdw_connect_not_finished',
          "The channel didn't finish connecting, so nothing was added. Go back to Tidlly and connect it again."
        )}
      />
    );
  }

  return (
    <ContinueIntegrationStep {...props} started={kept || data?.callback} />
  );
};

const ContinueIntegrationStep: FC<
  ContinueIntegrationProps & { started?: ConnectCallback }
> = (props) => {
  const { logged, started } = props;
  const provider = started?.identifier || props.provider;
  const searchParams = useMemo(
    () =>
      started
        ? {
            ...props.searchParams,
            state: started.state,
            code_param: started.codeParam,
          }
        : props.searchParams,
    [started, props.searchParams]
  );
  const { push } = useRouter();
  const t = useT();
  const fetch = useFetch();
  const { extensionId, backendUrl } = useVariables();
  const [error, setError] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // a fixed reason from the server (missing_scopes), shown in the user's language
  const [errorCode, setErrorCode] = useState<string | null>(null);
  // the failed connect came from onboarding, so a retry goes back there
  const [retryOnboarding, setRetryOnboarding] = useState(false);
  const [twoStepState, setTwoStepState] = useState<TwoStepState | null>(null);
  const [successState, setSuccessState] = useState<SuccessState | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Helper to handle navigation - redirects if logged or returnURL exists, otherwise shows inline
  const navigateOrShow = useCallback(
    (
      path: string,
      returnURL: string | undefined,
      successMessage: string,
      connected = false
    ) => {
      if (returnURL) {
        // If returnURL exists, always redirect to it with the path params
        const params = path.includes('?') ? path.split('?')[1] : '';
        const target = params ? `${returnURL}?${params}` : returnURL;
        push(target);
        // an app's own link (the phone app's tadween://) leaves this page
        // open in the browser: it says the channel is connected, with a way
        // back
        if (connected && isAppLink(returnURL)) {
          setSuccessState({ message: successMessage, returnTo: target });
        }
      } else if (logged) {
        // If logged in without returnURL, use normal navigation
        push(path);
      } else {
        // If not logged in without returnURL, show success inline
        setSuccessState({ message: successMessage });
      }
    },
    [logged, push]
  );
  // The platform kept some permissions back: a new login to the same
  // platform, where the user can allow all of them this time
  const toaster = useToaster();
  const [connectingAgain, setConnectingAgain] = useState(false);
  const connectAgain = useCallback(async () => {
    const failed = () =>
      toaster.show(
        t('could_not_connect_to_platform', 'Could not connect to the platform'),
        'warning'
      );
    setConnectingAgain(true);
    try {
      const response = await fetch(
        `/integrations/social/${provider}${
          retryOnboarding ? '?onboarding=true' : ''
        }`
      );
      if (response.status === HttpStatusCode.PaymentRequired) {
        return;
      }
      const { url, err, callback } = await response.json();
      if (err || !url) {
        failed();
        return;
      }
      rememberConnectCallback(callback);
      window.location.href = url;
    } catch {
      failed();
    } finally {
      setConnectingAgain(false);
    }
  }, [provider, retryOnboarding]);

  // The connect was confirmed here because another browser started it (a
  // shared link): a new connect from this account would go to this user's
  // workspace, not the one the link was for
  const [confirmedHere, setConfirmedHere] = useState(false);

  const modifiedParams = useMemo(() => {
    if (provider === 'mewe') {
      return {
        state: searchParams.state || '',
        code: searchParams.loginRequestToken || '',
        refresh: searchParams.refresh || '',
      };
    }
    if (provider === 'x') {
      // OAuth 1.0a redirects back with oauth_token / oauth_verifier, OAuth 2.0
      // with state / code
      return {
        state: searchParams.oauth_token || searchParams.state || '',
        code: searchParams.oauth_verifier || searchParams.code || '',
        refresh: searchParams.refresh || '',
      };
    }

    if (provider === 'tiktok-business') {
      // The TikTok Business API redirects back with `auth_code` instead of `code`
      return {
        state: searchParams.state || '',
        code: searchParams.auth_code || searchParams.code || '',
        refresh: searchParams.refresh || '',
      };
    }

    if (provider === 'vk') {
      return {
        ...searchParams,
        state: searchParams.state || '',
        code: searchParams.code + '&&&&' + searchParams.device_id,
      };
    }

    if (provider === 'mewe') {
      const hash =
        typeof window !== 'undefined' ? window.location.hash.substring(1) : '';
      const hashParams = new URLSearchParams(hash);
      return {
        state: hashParams.get('state') || searchParams.state || '',
        code: hashParams.get('loginRequestToken') || '',
        refresh: searchParams.refresh || '',
      };
    }

    if (
      !searchParams.code &&
      searchParams.state &&
      typeof window !== 'undefined'
    ) {
      const code = takeExtensionCode(searchParams.state);
      if (code) {
        return { ...searchParams, code };
      }
    }

    // A platform that sends the result back under another name: the provider
    // names that param (code_param) in the redirect URL it built, or in the
    // connect this tab started. Empty when
    // the platform returned an error instead, the provider then says why.
    if (!searchParams.code && searchParams.code_param) {
      return {
        ...searchParams,
        code: searchParams[searchParams.code_param] || '',
      };
    }

    return searchParams;
  }, []);

  const connect = useCallback((confirmed: boolean) => {
    (async () => {
      const timezone = String(dayjs.tz().utcOffset());

      // Try public endpoint first (handles both public and fallback scenarios)
      let data = await fetch(`/integrations/social-connect/${provider}`, {
        method: 'POST',
        // after the page's parameters: only the button below confirms
        body: JSON.stringify({ ...modifiedParams, timezone, confirmed }),
      });

      // A body can be read once: the error checked here is also the one shown
      let errorData: any;

      // If public endpoint fails with specific errors, try authenticated endpoint
      if (data.status === HttpStatusCode.BadRequest) {
        errorData = await data.json().catch(() => ({}));
        // "Invalid connection type" means this wasn't started as a public flow
        if (
          errorData.message?.includes('Invalid connection type') ||
          errorData.message?.includes('Invalid or expired state')
        ) {
          errorData = undefined;
          data = await fetch(`/integrations/social-connect/${provider}`, {
            method: 'POST',
            // after the page's parameters: only the button below confirms
            body: JSON.stringify({ ...modifiedParams, timezone, confirmed }),
          });
        }
      }

      // Another browser than the one that started the connection: nothing
      // was used up, the same request goes again once the person confirms
      // (so the extension cookies and the started connect are kept until then)
      if (data.status === HttpStatusCode.PreconditionRequired) {
        const { confirm } = await data.json().catch(() => ({}));
        setConfirmState({
          platform: confirm?.platform || provider,
          workspace: confirm?.workspace || '',
        });
        return;
      }

      // The connect request has the extension cookies now; drop our copy
      extensionCodes.delete(modifiedParams.state);
      if (started) {
        forgetConnectCallback();
      }

      if (data.status === HttpStatusCode.PreconditionFailed) {
        const { returnURL } = await data.json().catch(() => ({}));
        navigateOrShow(
          `/launches?precondition=true`,
          returnURL,
          'Precondition failed'
        );
        return;
      }

      if (data.status === HttpStatusCode.NotAcceptable) {
        const { msg, returnURL } = await data.json();
        navigateOrShow(`/launches?msg=${msg}`, returnURL, msg);
        return;
      }

      if (
        data.status !== HttpStatusCode.Ok &&
        data.status !== HttpStatusCode.Created
      ) {
        errorData = errorData || (await data.json().catch(() => ({})));
        // a validation error carries a list of messages, not one to show
        setErrorMessage(
          (typeof errorData.message === 'string' && errorData.message) ||
            errorData.msg ||
            'Could not add provider'
        );
        setErrorCode(errorData.code || null);
        setRetryOnboarding(!!errorData.retry?.onboarding);
        if (errorData.code === 'missing_scopes') {
          capturePostHog('channel_connect_missing_scopes', { provider });
        }
        setError(true);
        return;
      }

      const {
        inBetweenSteps,
        id,
        onboarding: resOnboarding,
        pages,
        returnURL,
        extensionToken,
      } = await data.json();
      const onboarding = resOnboarding || searchParams.onboarding === 'true';

      // the connect request has no user on the server; a reconnect is not a
      // new channel
      if (!searchParams.refresh) {
        capturePostHog('channel_connected', { provider });
      }

      // Store refresh token in extension for background cookie refresh
      if (
        extensionToken &&
        extensionId &&
        typeof chrome !== 'undefined' &&
        chrome?.runtime?.sendMessage
      ) {
        try {
          chrome.runtime.sendMessage(
            extensionId,
            {
              type: 'STORE_REFRESH_TOKEN',
              provider,
              integrationId: id,
              jwt: extensionToken,
              backendUrl,
            },
            () => {
              if (chrome.runtime.lastError) {
                return;
              }
            }
          );
        } catch {
          // Silently ignore — extension may not be available
        }
      }

      // If it's a two-step provider, show the selection UI inline
      if (inBetweenSteps && !searchParams.refresh) {
        setTwoStepState({
          integrationId: id,
          onboarding,
          pages: pages || [],
          returnURL,
        });
        return;
      }

      navigateOrShow(
        `/launches?added=${provider}&msg=Channel Updated${
          onboarding ? '&onboarding=true' : ''
        }`,
        returnURL,
        'Channel Updated',
        true
      );
    })();
  }, []);

  useEffect(() => {
    connect(false);
  }, []);

  const onSave = useCallback(
    async (data: any) => {
      if (!twoStepState) return;

      setIsSaving(true);

      try {
        // Use public or authenticated endpoint based on the flow
        const endpoint = logged
          ? `/integrations/provider/${twoStepState.integrationId}/connect`
          : `/integrations/public/provider/${twoStepState.integrationId}/connect`;

        const response = await fetch(endpoint, {
          method: 'POST',
          body: JSON.stringify({ ...modifiedParams, ...data }),
        });

        if (
          response.status !== HttpStatusCode.Ok &&
          response.status !== HttpStatusCode.Created
        ) {
          const errorData = await response.json().catch(() => ({}));
          setErrorMessage(
            errorData.message || 'Failed to save channel configuration'
          );
          setError(true);
          return;
        }

        navigateOrShow(
          `/launches?added=${provider}&msg=Channel Added${
            twoStepState.onboarding ? '&onboarding=true' : ''
          }`,
          twoStepState.returnURL,
          'Channel Added',
          true
        );
      } finally {
        setIsSaving(false);
      }
    },
    [twoStepState, fetch, modifiedParams, provider, navigateOrShow]
  );

  const Provider = useMemo(() => {
    return (
      continueProviderList[provider as keyof typeof continueProviderList] ||
      null
    );
  }, [provider]);

  const providerDisplayName = useMemo(() => {
    const names: Record<string, string> = {
      facebook: 'Facebook',
      instagram: 'Instagram',
      'linkedin-page': 'LinkedIn',
      youtube: 'YouTube',
      gmb: 'Google Business',
      tumblr: 'Tumblr',
      'tiktok-business': 'TikTok Business',
      'tiktok-bundle': 'TikTok',
      'tiktok-postforme': 'TikTok',
      'tiktok-business-postforme': 'TikTok (Business)',
      'snapchat-bundle': 'Snapchat',
    };
    return names[provider] || provider;
  }, [provider]);

  // Success state for non-logged users without returnURL, or sent back to
  // the app that started the connect
  if (successState) {
    return (
      <ConnectState
        icon="circle-check"
        tone="success"
        title={t('tdw_channel_connected', 'Channel connected')}
        body={
          successState.returnTo
            ? t(
                'tdw_channel_connected_app',
                'Your {{name}} channel is connected. Go back to the Tidlly app to see it.',
                { name: providerDisplayName }
              )
            : successState.message ||
              t(
                'channel_connected_description',
                'Your {{name}} channel is connected. You can close this window now.',
                { name: providerDisplayName }
              )
        }
        action={
          successState.returnTo ? (
            <LinkButton
              href={successState.returnTo}
              variant="primary"
              icon="smartphone"
            >
              {t('tdw_open_tidlly_app', 'Open the Tidlly app')}
            </LinkButton>
          ) : undefined
        }
      />
    );
  }

  // Show the two-step selection UI (Tidlly: the same step as the app's
  // continue dialog, on a page card; styles in app/tidlly/continue.scss)
  if (twoStepState && Provider) {
    return (
      <div className="tdw-continue-page">
        <div className="tdw-continue-card">
          <IntegrationContext.Provider
            value={{
              date: newDayjs(),
              value: [],
              allIntegrations: [],
              integration: {
                editor: 'normal',
                additionalSettings: '',
                display: '',
                time: [{ time: 0 }],
                id: twoStepState.integrationId,
                type: '',
                name: '',
                picture: '',
                inBetweenSteps: true,
                changeNickName: false,
                changeProfilePicture: false,
                identifier: provider,
              },
            }}
          >
            <Provider
              onSave={onSave}
              existingId={[]}
              initialData={twoStepState.pages}
              isSaving={isSaving}
              allowReconnect={logged}
            />
          </IntegrationContext.Provider>
        </div>
      </div>
    );
  }

  // The platform sent back a browser that did not ask for the connection
  if (confirmState) {
    // the names keep their own direction inside an Arabic sentence (FSI … PDI)
    const values = {
      platform: `\u2068${confirmState.platform}\u2069`,
      workspace: `\u2068${confirmState.workspace}\u2069`,
      interpolation: { escapeValue: false },
    };
    return (
      <ConnectState
        icon="shield-check"
        tone="confirm"
        title={t(
          'connect_confirm_title',
          'Connect your {{platform}} to the Tidlly workspace "{{workspace}}"?',
          values
        )}
        body={t(
          'connect_confirm_workspace',
          'Whoever manages the workspace "{{workspace}}" will be able to schedule and publish posts from your {{platform}} account',
          values
        )}
        action={
          <Button
            variant="primary"
            onClick={() => {
              setConfirmState(null);
              setConfirmedHere(true);
              connect(true);
            }}
          >
            {t('connect_confirm_continue', 'Yes, connect my account')}
          </Button>
        }
        notes={[
          t(
            'tdw_connect_confirm_note',
            'Didn’t start this yourself? Close this page and nothing is connected.'
          ),
        ]}
      />
    );
  }

  // Some permissions were not allowed on the platform's screen: no redirect,
  // the user reads what to do and connects again from here. Without a session
  // of their own here (a shared link), they start over where the link came from
  if (error && errorCode === 'missing_scopes') {
    const canConnectAgain = logged && !confirmedHere;
    return (
      <ConnectState
        icon="circle-x"
        tone="error"
        title={t('tdw_connect_failed', "We couldn't connect this channel")}
        body={
          canConnectAgain
            ? t(
                'tdw_connect_missing_scopes',
                "Tidlly didn't get every permission it needs to post for you. Connect again, and on the next screen allow everything Tidlly asks for. If you see checkboxes, tick all of them before you continue."
              )
            : t(
                'tdw_connect_missing_scopes_link',
                "Tidlly didn't get every permission it needs to post for you. Start the connection again from Tidlly, or ask whoever sent you the link for a new one. On the next screen, allow everything Tidlly asks for and tick every checkbox you see."
              )
        }
        action={
          canConnectAgain ? (
            <Button
              variant="primary"
              icon="refresh-cw"
              loading={connectingAgain}
              onClick={connectAgain}
            >
              {t('tdw_connect_again', 'Connect again')}
            </Button>
          ) : undefined
        }
        secondary={
          canConnectAgain ? (
            <LinkButton href="/launches" variant="ghost">
              {t('tdw_connect_back_to_calendar', 'Back to the calendar')}
            </LinkButton>
          ) : undefined
        }
      />
    );
  }

  if (error) {
    return (
      <ConnectState
        icon="circle-x"
        tone="error"
        title={t('tdw_connect_failed', "We couldn't connect this channel")}
        body={
          <>
            {errorMessage ||
              t(
                'you_are_being_redirected_back',
                'An error occurred. Please try again.'
              )}
            {logged && <Redirect url="/launches" delay={3000} />}
          </>
        }
      />
    );
  }

  // Loading state
  return <ConnectingState />;
};
