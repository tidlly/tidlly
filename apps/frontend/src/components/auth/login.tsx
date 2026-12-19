'use client';

import { useForm, SubmitHandler, FormProvider } from 'react-hook-form';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { classValidatorResolver } from '@hookform/resolvers/class-validator';
import { LoginUserDto } from '@gitroom/nestjs-libraries/dtos/auth/login.user.dto';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { SocialProviders } from '@gitroom/frontend/components/auth/providers/social.providers';
import {
  AuthField,
  AuthHeading,
  AuthLink,
  AuthNotice,
  AuthSignInMethods,
  AuthSubmit,
  AuthSwitch,
  SignInMethods,
} from '@gitroom/frontend/components/tidlly/auth/auth.parts';
import { useInstanceSettings } from '@gitroom/frontend/components/tidlly/instance/instance.settings';
type Inputs = {
  email: string;
  password: string;
  providerToken: '';
  provider: 'LOCAL';
};
// Tadween: how the account with the email signs in, when the API refuses a
// sign-up or a password sign-in because of it (the sign-in-methods header,
// sent with its English message). Also read by register.tsx.
export const readSignInMethods = (response: Response): SignInMethods | null => {
  const header = response.headers.get('sign-in-methods');
  if (!header) {
    return null;
  }
  try {
    const methods = JSON.parse(decodeURIComponent(header));
    return {
      password: methods?.password === true,
      providers: Array.isArray(methods?.providers)
        ? methods.providers.filter((p: unknown) => typeof p === 'string')
        : [],
    };
  } catch (e) {
    return null;
  }
};
export function Login() {
  const t = useT();
  const [loading, setLoading] = useState(false);
  const [notActivated, setNotActivated] = useState(false);
  const [loginError, setLoginError] = useState('');
  // the account signs in with Google or Apple and has no password yet
  const [noPassword, setNoPassword] = useState<SignInMethods | null>(null);
  // Tadween: registration mode set in /admin (env DISABLE_REGISTRATION until
  // saved). Closed hides the sign-up link; invite-only explains how to join.
  const registrationMode = useInstanceSettings().data?.registration?.mode;
  const resolver = useMemo(() => {
    return classValidatorResolver(LoginUserDto);
  }, []);
  const form = useForm<Inputs>({
    resolver,
    defaultValues: {
      providerToken: '',
      provider: 'LOCAL',
    },
  });
  const fetchData = useFetch();
  const onSubmit: SubmitHandler<Inputs> = async (data) => {
    setLoading(true);
    setNotActivated(false);
    setLoginError('');
    setNoPassword(null);
    const login = await fetchData('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        ...data,
        provider: 'LOCAL',
      }),
    });
    if (login.status === 400) {
      const methods = readSignInMethods(login);
      const errorMessage = await login.text();
      if (methods) {
        setNoPassword(methods);
      } else if (errorMessage === 'User is not activated') {
        setNotActivated(true);
      } else {
        // Tadween: about the email and password together, under the form,
        // in the reader's language
        setLoginError(
          errorMessage === 'Invalid user name or password'
            ? t('tdw_auth_invalid_login', 'The email or password is incorrect.')
            : errorMessage ||
                t('tdw_auth_login_failed', 'Could not sign you in. Try again.')
        );
      }
      setLoading(false);
    }
  };
  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
        <AuthHeading
          title={t('tdw_auth_login_title', 'Welcome back')}
          subtitle={t(
            'tdw_auth_login_subtitle',
            'Sign in to plan, write and schedule your posts.'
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
            autoComplete="current-password"
            label={t('label_password', 'Password')}
            aside={
              <AuthLink href="/auth/forgot">
                {t('tdw_auth_forgot', 'Forgot password?')}
              </AuthLink>
            }
          />
          {!!loginError && (
            <AuthNotice tone="warning">{loginError}</AuthNotice>
          )}
          {!!noPassword && (
            <AuthSignInMethods reason="no_password" methods={noPassword} />
          )}
          {notActivated && (
            <AuthNotice tone="warning">
              {t(
                'account_not_activated',
                'Your account is not activated yet. Please check your email for the activation link.'
              )}
              <br />
              <Link href="/auth/activate">
                {t('resend_activation_email', 'Resend Activation Email')}
              </Link>
            </AuthNotice>
          )}
          <AuthSubmit loading={loading}>{t('sign_in_1', 'Sign in')}</AuthSubmit>
        </div>
        {registrationMode === 'invite' ? (
          <p className="tdw-auth-switch">
            {t(
              'registration_invite_only',
              'Invite only. Ask your workspace admin for an invite link.'
            )}
          </p>
        ) : registrationMode === 'closed' ? null : (
          <AuthSwitch
            prompt={t('tdw_auth_new_here', 'New to tidlly?')}
            href="/auth"
            action={t('tdw_auth_create_account', 'Create an account')}
          />
        )}
      </form>
    </FormProvider>
  );
}
