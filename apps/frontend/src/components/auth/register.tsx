'use client';

import { FormProvider, SubmitHandler, useForm } from 'react-hook-form';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { classValidatorResolver } from '@hookform/resolvers/class-validator';
import { CreateOrgUserDto } from '@gitroom/nestjs-libraries/dtos/auth/create.org.user.dto';
import { useRouter, useSearchParams } from 'next/navigation';
import { useFireEvents } from '@gitroom/helpers/utils/use.fire.events';
import { useTrack } from '@gitroom/react/helpers/use.track';
import { TrackEnum } from '@gitroom/nestjs-libraries/user/track.enum';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import useCookie from 'react-use-cookie';
import { SocialProviders } from '@gitroom/frontend/components/auth/providers/social.providers';
import {
  AuthField,
  AuthHeading,
  AuthLegal,
  AuthLoading,
  AuthNotice,
  AuthSignInMethods,
  AuthSubmit,
  AuthSwitch,
  SignInMethods,
} from '@gitroom/frontend/components/tidlly/auth/auth.parts';
import { SIGNUP_EMAIL_KEY } from '@gitroom/frontend/components/auth/activate';
import { readSignInMethods } from '@gitroom/frontend/components/auth/login';
type Inputs = {
  email: string;
  password: string;
  providerToken: string;
  provider: string;
};
export function Register() {
  const t = useT();
  const getQuery = useSearchParams();
  const fetch = useFetch();
  const [provider] = useState(getQuery?.get('provider')?.toUpperCase());
  const [code, setCode] = useState(getQuery?.get('code') || '');
  const [state] = useState(getQuery?.get('state') || '');
  const [show, setShow] = useState(false);
  // the provider's code was refused (expired, used, or the sign-in took too
  // long): say so instead of loading forever
  const [failed, setFailed] = useState(false);
  // the provider's code works once: load it once, even when React runs the
  // effect twice (as RegisterAfter does below)
  const loaded = useRef(false);
  useEffect(() => {
    if (provider && code && !loaded.current) {
      loaded.current = true;
      load();
    }
  }, []);
  const load = useCallback(async () => {
    try {
      const response = await fetch(
        `/auth/oauth/${provider?.toUpperCase() || 'LOCAL'}/exists`,
        {
          method: 'POST',
          body: JSON.stringify({
            code,
            state,
          }),
        }
      );
      if (!response.ok) {
        setFailed(true);
        return;
      }
      const { token } = await response.json();
      if (token) {
        setCode(token);
        setShow(true);
      }
    } catch (e) {
      setFailed(true);
    }
  }, [provider, code]);
  if (!code && !provider) {
    return <RegisterAfter token="" provider="LOCAL" />;
  }
  if (failed) {
    return (
      <>
        <AuthHeading
          title={t('tdw_auth_provider_failed_title', 'That sign-in didn’t finish')}
          subtitle={t(
            'tdw_auth_provider_failed',
            'The link may have expired. Go back and try again.'
          )}
        />
        <Link href="/auth/login" className="pz-btn pz-btn-primary tdw-auth-submit">
          {t('tdw_auth_back_to_sign_in', 'Back to sign in')}
        </Link>
      </>
    );
  }
  if (!show) {
    return (
      <AuthLoading
        title={t('tdw_auth_loading_title', 'Setting up your account…')}
        subtitle={t('tdw_auth_loading_subtitle', 'This takes a few seconds.')}
      />
    );
  }
  return (
    <RegisterAfter token={code} provider={provider?.toUpperCase() || 'LOCAL'} />
  );
}
// Tidlly partners program: a referral code from ?ref= on this page or the
// `tdw_ref` cookie the website (or this page) set; the newest one wins, and
// the cookie survives the round trip through a social sign-in
const REF_PATTERN = /^[A-Za-z0-9_-]{3,32}$/;
// A visit through a partner's link that came straight here counts as a
// click, once per browser session and code (the API keeps a daily count per
// partner). Links from the website carry ref_src=site: it counted them.
const countReferralClick = (
  fetch: ReturnType<typeof useFetch>,
  code: string
) => {
  const key = `tdw_ref_click_${code}`;
  try {
    if (sessionStorage.getItem(key)) {
      return;
    }
    sessionStorage.setItem(key, '1');
  } catch (e) {
    // storage blocked: count this visit anyway
  }
  fetch(`/public/r/${encodeURIComponent(code)}/click`, {
    method: 'POST',
  }).catch(() => {});
};
const useReferralCode = () => {
  const query = useSearchParams();
  const fetch = useFetch();
  const [saved, setSaved] = useCookie('tdw_ref', '');
  const fromUrl = query?.get('ref') || '';
  useEffect(() => {
    if (REF_PATTERN.test(fromUrl)) {
      if (query?.get('ref_src') !== 'site') {
        countReferralClick(fetch, fromUrl.toUpperCase());
      }
      setSaved(fromUrl.toUpperCase(), { days: 60, SameSite: 'Lax' });
    }
  }, [fromUrl]);
  const code = (REF_PATTERN.test(fromUrl) ? fromUrl : saved || '').toUpperCase();
  return REF_PATTERN.test(code) ? code : undefined;
};

function getHelpfulReasonForRegistrationFailure(httpCode: number) {
  switch (httpCode) {
    case 400:
      return 'Email already exists';
    case 404:
      return 'Your browser got a 404 when trying to contact the API, the most likely reasons for this are the NEXT_PUBLIC_BACKEND_URL is set incorrectly, or the backend is not running.';
  }
  return 'Unhandled error: ' + httpCode;
}
export function RegisterAfter({
  token,
  provider,
}: {
  token: string;
  provider: string;
}) {
  const t = useT();
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const fireEvents = useFireEvents();
  const track = useTrack();
  const [datafast_visitor_id] = useCookie('datafast_visitor_id');
  const ref = useReferralCode();
  const isAfterProvider = useMemo(() => {
    return !!token && !!provider;
  }, [token, provider]);
  const resolver = useMemo(() => {
    return classValidatorResolver(CreateOrgUserDto);
  }, []);
  const form = useForm<Inputs>({
    resolver,
    defaultValues: {
      providerToken: token,
      provider: provider,
    },
  });
  const fetchData = useFetch();
  const [providerError, setProviderError] = useState('');
  // one email is one account: how the account that has it signs in
  const [existing, setExisting] = useState<SignInMethods | null>(null);
  const onSubmit: SubmitHandler<Inputs> = async (data) => {
    setLoading(true);
    setExisting(null);
    await fetchData('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        ...data,
        datafast_visitor_id,
        ...(ref ? { ref } : {}),
      }),
    })
      .then(async (response) => {
        setLoading(false);
        if (response.status === 200) {
          fireEvents('register');
          return track(TrackEnum.CompleteRegistration).then(() => {
            if (response.headers.get('activate') === 'true') {
              try {
                sessionStorage.setItem(SIGNUP_EMAIL_KEY, data.email);
              } catch (e) {
                // the page then asks for the address
              }
              router.push('/auth/activate');
            } else {
              router.push('/auth/login');
            }
          });
        } else {
          const methods = readSignInMethods(response);
          const message = await response.text();
          if (isAfterProvider) {
            setExisting(methods);
            // Tidlly: the provider said the email isn't verified, in the
            // reader's language
            setProviderError(
              message ===
                'The email on that account isn’t verified yet. Verify it there, then sign in again.'
                ? t(
                    'tdw_auth_unverified_email',
                    'The email on that account isn’t verified yet. Verify it there, then sign in again.'
                  )
                : message
            );
          } else if (methods) {
            setExisting(methods);
          } else {
            form.setError('email', { message });
          }
        }
      })
      .catch((e) => {
        const message =
          'General error: ' +
          e.toString() +
          '. Please check your browser console.';
        if (isAfterProvider) {
          setProviderError(message);
          return;
        }
        form.setError('email', { message });
      });
  };
  // Tidlly: sign-up asks only for the account. After Google, Apple and the
  // other providers there is nothing left to fill in, so the account is
  // created right away (once, even when React runs the effect twice) and the
  // workspace takes the person's name, renamed later in onboarding.
  const started = useRef(false);
  useEffect(() => {
    if (!isAfterProvider || started.current) {
      return;
    }
    started.current = true;
    onSubmit({ providerToken: token, provider } as Inputs);
  }, [isAfterProvider]);
  if (isAfterProvider) {
    return providerError ? (
      existing ? (
        <div>
          <AuthHeading
            title={t(
              'tdw_auth_register_failed_title',
              'We couldn’t create your account'
            )}
          />
          <AuthSignInMethods reason="exists" methods={existing} />
        </div>
      ) : (
        <div>
          <AuthHeading
            title={t(
              'tdw_auth_register_failed_title',
              'We couldn’t create your account'
            )}
          />
          <AuthNotice tone="warning">{providerError}</AuthNotice>
          <AuthSwitch
            prompt={t('tdw_auth_have_account', 'Already have an account?')}
            href="/auth/login"
            action={t('sign_in_1', 'Sign in')}
          />
        </div>
      )
    ) : (
      <div className="tdw-auth-form">
        <AuthLoading
          title={t('tdw_auth_loading_title', 'Setting up your account…')}
          subtitle={t('tdw_auth_loading_subtitle', 'This takes a few seconds.')}
        />
        <AuthLegal />
      </div>
    );
  }
  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
        <AuthHeading
          title={t('tdw_auth_register_title', 'Create your account')}
          subtitle={t(
            'tdw_auth_register_subtitle',
            'Plan, preview and schedule your social posts in one place.'
          )}
        />
        <SocialProviders />
        <div className="tdw-auth-form">
          <AuthField
            name="email"
            type="email"
            autoComplete="email"
            label={t('label_email', 'Email')}
            placeholder={t('tdw_auth_email_placeholder', 'you@company.com')}
          />
          <AuthField
            name="password"
            type="password"
            autoComplete="new-password"
            label={t('label_password', 'Password')}
            meter
          />
          {!!existing && (
            <AuthSignInMethods reason="exists" methods={existing} />
          )}
          <AuthLegal />
          <AuthSubmit loading={loading}>
            {t('create_account', 'Create Account')}
          </AuthSubmit>
        </div>
        <AuthSwitch
          prompt={t('tdw_auth_have_account', 'Already have an account?')}
          href="/auth/login"
          action={t('sign_in_1', 'Sign in')}
        />
      </form>
    </FormProvider>
  );
}
