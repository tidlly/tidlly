'use client';

// Tadween auth building blocks: the pieces every signed-out screen is made of
// (components/auth/*). Presentation only; forms, fetches and redirects stay in
// those components. Styles live in app/tidlly/auth.scss and render inside the
// `.tdw-ui` scope of the auth layout, so the kit's Field / Button classes apply.
import {
  FC,
  ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import Link from 'next/link';
import { useFormContext, useWatch } from 'react-hook-form';
import useCookie from 'react-use-cookie';
import i18next from 'i18next';
import {
  cookieName,
  fallbackLng,
  languages,
} from '@gitroom/react/translation/i18n.config';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import { modeEmitter } from '@gitroom/frontend/components/layout/mode.component';
import { useBrandLinks } from '@gitroom/frontend/components/tidlly/instance/instance.settings';
import {
  cx,
  Field,
  Icon,
  IconName,
  Skeleton,
} from '@gitroom/frontend/components/tidlly/ui';

/* Title + one-line subtitle at the top of every card */
export const AuthHeading: FC<{
  title: ReactNode;
  subtitle?: ReactNode;
}> = ({ title, subtitle }) => (
  <div className="tdw-auth-heading">
    <h1>{title}</h1>
    {subtitle ? <p>{subtitle}</p> : null}
  </div>
);

/* The design system's Loading pattern inside the card, for waits whose result
   is not known yet (a social sign-in coming back, an activation link): the
   title says what is happening, a calm progress line runs under it, and
   skeletons hold the place of the fields and button that usually follow, so
   nothing jumps. Never a spinner in a box. */
export const AuthLoading: FC<{
  title: ReactNode;
  subtitle?: ReactNode;
  fields?: number;
}> = ({ title, subtitle, fields = 1 }) => (
  <div className="tdw-auth-loading" role="status" aria-live="polite">
    <AuthHeading title={title} subtitle={subtitle} />
    <span className="tdw-auth-loading-line" aria-hidden="true" />
    <div className="tdw-auth-loading-skel" aria-hidden="true">
      {Array.from({ length: fields }).map((_, i) => (
        <span key={i} className="tdw-auth-loading-field">
          <Skeleton width={96} height={12} />
          <Skeleton height={44} radius={10} />
        </span>
      ))}
      <Skeleton height={46} radius={10} />
    </div>
  </div>
);

/* Full-width secondary button with the provider's own mark */
export const AuthProviderButton: FC<{
  mark: ReactNode;
  label: ReactNode;
  onClick?: () => void;
  className?: string;
}> = ({ mark, label, onClick, className }) => (
  <button
    type="button"
    className={cx('tdw-auth-provider', className)}
    onClick={onClick}
  >
    <span className="tdw-auth-provider-mark" aria-hidden="true">
      {mark}
    </span>
    <span className="tdw-auth-provider-label">{label}</span>
  </button>
);

/* Vertical stack for the provider buttons */
export const AuthProviders: FC<{ children: ReactNode }> = ({ children }) => (
  <div className="tdw-auth-providers">{children}</div>
);

export const AuthDivider: FC = () => {
  const t = useT();
  return (
    <div className="tdw-auth-divider" role="separator">
      <span>{t('or', 'or')}</span>
    </div>
  );
};

/* Validation copy. The DTO (client resolver) and the API stay the source of
   truth: a known rule on a known field gets a friendly, translated sentence, the
   limit is taken from the original message, and anything unmapped (server
   messages like "Email already exists") is shown as sent. Keyed on field + rule,
   with `*` as the any-field fallback. */
const FIELD_MESSAGES: Record<string, [string, string]> = {
  'email.isEmail': ['tdw_auth_err_email', 'Enter a valid email address.'],
  'email.isDefined': ['tdw_auth_err_email', 'Enter a valid email address.'],
  'email.isString': ['tdw_auth_err_email', 'Enter a valid email address.'],
  'password.isDefined': ['tdw_auth_err_password', 'Enter your password.'],
  'password.isString': ['tdw_auth_err_password', 'Enter your password.'],
  'company.isDefined': ['tdw_auth_err_workspace', 'Enter a workspace name.'],
  'company.isString': ['tdw_auth_err_workspace', 'Enter a workspace name.'],
  'repeatPassword.isIn': ['tdw_auth_err_match', 'Passwords do not match.'],
  '*.minLength': ['tdw_auth_err_min', 'Use at least {{count}} characters.'],
  '*.maxLength': ['tdw_auth_err_max', 'Use at most {{count}} characters.'],
};

const useFieldError = (name: string) => {
  const t = useT();
  const form = useFormContext();
  const error = form.formState.errors?.[name];
  const raw = error?.message as string | undefined;
  if (!raw) {
    return undefined;
  }
  const rule = String(error?.type || '');
  const entry =
    FIELD_MESSAGES[`${name}.${rule}`] || FIELD_MESSAGES[`*.${rule}`];
  if (!entry) {
    return raw;
  }
  const count = raw.match(/\d+/)?.[0];
  if (entry[1].includes('{{count}}') && !count) {
    return raw;
  }
  return t(entry[0], entry[1], { count: Number(count) });
};

/* Show / hide for a password field. Hidden, the eye has its slash drawn and a
   small pupil; shown, the slash draws back out and the pupil opens. The label
   says what a press does, so there's no pressed state to contradict it. */
const PasswordEye: FC<{ shown: boolean; onToggle: () => void }> = ({
  shown,
  onToggle,
}) => {
  const t = useT();
  const label = shown
    ? t('tdw_auth_hide_password', 'Hide password')
    : t('tdw_auth_show_password', 'Show password');
  return (
    <button
      type="button"
      className={cx('tdw-auth-eye', shown && 'is-shown')}
      aria-label={label}
      title={label}
      onClick={onToggle}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z" />
        <circle className="tdw-auth-eye-pupil" cx="12" cy="12" r="2.8" />
        <path className="tdw-auth-eye-slash" d="M4.5 4.5l15 15" />
      </svg>
    </button>
  );
};

/* How strong a new password looks, 0 (empty) to 4. Advice only: the API asks
   for 3 characters and nothing here blocks the form. Under 8 characters is
   weak; 8 or more is fair, and a number and a symbol add a level each. */
const passwordScore = (value: string) => {
  if (!value) {
    return 0;
  }
  if (value.length < 8) {
    return 1;
  }
  return 2 + (/\d/.test(value) ? 1 : 0) + (/[^A-Za-z0-9]/.test(value) ? 1 : 0);
};

/* Four bars fill one after another in the strength's colour and the word rises
   in. It reads the field on its own, so only the meter re-renders per key. */
const PasswordMeter: FC<{ name: string; wordId: string }> = ({
  name,
  wordId,
}) => {
  const t = useT();
  const value = useWatch({ name }) as string | undefined;
  const score = passwordScore(value || '');
  const words = [
    '',
    t('tdw_auth_pw_weak', 'Weak'),
    t('tdw_auth_pw_fair', 'Fair'),
    t('tdw_auth_pw_good', 'Good'),
    t('tdw_auth_pw_strong', 'Strong'),
  ];
  return (
    <div className="tdw-pw-meter" data-score={score}>
      <span className="tdw-pw-bars" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={cx('tdw-pw-bar', i < score && 'is-on')}
            style={{ ['--i' as string]: i }}
          >
            <span className="tdw-pw-fill" />
          </span>
        ))}
      </span>
      {/* mounted from the start so screen readers hear each change */}
      <span id={wordId} className="tdw-pw-word" aria-live="polite">
        {score ? (
          <>
            <span className="sr-only">
              {t('tdw_auth_pw_strength', 'Password strength')}:{' '}
            </span>
            <span key={score} className="tdw-pw-word-text">
              {words[score]}
            </span>
          </>
        ) : null}
      </span>
    </div>
  );
};

/* A react-hook-form field: top label, kit input, inline error from formState.
   Password fields get a show / hide eye; `meter` adds the strength meter and
   its advice (sign-up and a new password, not sign-in). */
export const AuthField: FC<{
  name: string;
  label: ReactNode;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  aside?: ReactNode;
  /** message shown when the field is left empty */
  required?: string;
  /** password strength meter under the field */
  meter?: boolean;
}> = ({
  name,
  label,
  type = 'text',
  placeholder,
  autoComplete,
  aside,
  required,
  meter,
}) => {
  const t = useT();
  const form = useFormContext();
  const id = useId();
  const error = useFieldError(name);
  const [shown, setShown] = useState(false);
  const password = type === 'password';
  const hint = meter
    ? t(
        'tdw_auth_pw_hint',
        'Use 8+ characters with a number and a symbol for a stronger password.'
      )
    : undefined;
  const describedBy = cx(
    (error || hint) && id + '-note',
    meter && id + '-strength'
  );
  const input = (
    <input
      id={id}
      type={password && shown ? 'text' : type}
      placeholder={placeholder}
      autoComplete={autoComplete}
      className="pz-input"
      aria-invalid={error ? true : undefined}
      aria-describedby={describedBy || undefined}
      {...form.register(name, required ? { required } : undefined)}
    />
  );
  return (
    <Field
      id={id}
      label={label}
      error={error}
      hint={hint}
      className={cx('tdw-auth-field', aside && 'has-aside')}
    >
      {aside ? <span className="tdw-auth-field-aside">{aside}</span> : null}
      {password ? (
        <span className="pz-input-wrap has-eye">
          {input}
          <PasswordEye shown={shown} onToggle={() => setShown((v) => !v)} />
        </span>
      ) : (
        input
      )}
      {meter ? <PasswordMeter name={name} wordId={id + '-strength'} /> : null}
    </Field>
  );
};

/* Primary submit; keeps its width while loading */
export const AuthSubmit: FC<{
  loading?: boolean;
  disabled?: boolean;
  children: ReactNode;
  type?: 'submit' | 'button';
  onClick?: () => void;
}> = ({ loading, disabled, children, type = 'submit', onClick }) => (
  <button
    type={type}
    onClick={onClick}
    disabled={disabled || loading}
    aria-busy={loading || undefined}
    className={cx(
      'pz-btn pz-btn-primary tdw-auth-submit',
      loading && 'is-loading'
    )}
  >
    {loading ? <Icon name="loader-circle" /> : null}
    <span>{children}</span>
  </button>
);

/* Status block: info (Nile), warning (amber) or success (green) */
export const AuthNotice: FC<{
  tone?: 'info' | 'warning' | 'success';
  icon?: IconName;
  title?: ReactNode;
  children?: ReactNode;
}> = ({ tone = 'info', icon, title, children }) => (
  <div className={cx('tdw-auth-notice', `is-${tone}`)} role="status">
    <Icon
      name={
        icon ||
        (tone === 'success'
          ? 'circle-check'
          : tone === 'warning'
          ? 'triangle-alert'
          : 'info')
      }
      size={18}
    />
    <div>
      {title ? <strong>{title}</strong> : null}
      {children ? <div>{children}</div> : null}
    </div>
  </div>
);

/* One email is one account. When sign-up finds an account with the email
   ("exists"), or a password sign-in finds that it has no password, the API
   says how it signs in (the sign-in-methods header, next to its own English
   message): a password and/or the providers' names, never translated. */
export type SignInMethods = { password: boolean; providers: string[] };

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

/* The way back in for that account: "Hi, you already have an account" on
   sign-up, "This account signs in with Google" on sign-in, with the links */
export const AuthSignInMethods: FC<{
  reason: 'exists' | 'no_password';
  methods: SignInMethods;
}> = ({ reason, methods }) => {
  const t = useT();
  const provider = methods.providers.join(' / ');
  const forgot = (
    <Link href="/auth/forgot">{t('tdw_auth_forgot', 'Forgot password?')}</Link>
  );

  if (reason === 'no_password') {
    return (
      <AuthNotice tone="warning">
        {provider
          ? t(
              'tdw_auth_no_password_provider',
              'This account signs in with {{provider}}. Use that button, or set a password with Forgot password.',
              { provider }
            )
          : t(
              'tdw_auth_no_password',
              'This account doesn’t have a password yet. Set one with Forgot password.'
            )}
        <br />
        {forgot}
      </AuthNotice>
    );
  }

  return (
    <AuthNotice
      title={t('tdw_auth_exists_title', 'Hi, you already have an account')}
    >
      {provider && methods.password
        ? t(
            'tdw_auth_exists_both',
            'Sign in with {{provider}} or with your password.',
            { provider }
          )
        : provider
        ? t(
            'tdw_auth_exists_provider',
            'You signed up with {{provider}}. Sign in with {{provider}}, or set a password with Forgot password.',
            { provider }
          )
        : methods.password
        ? t(
            'tdw_auth_exists_password',
            'Sign in with your email and password. If you forgot it, you can reset it.'
          )
        : t(
            'tdw_auth_exists_none',
            'Set a password with Forgot password, then sign in.'
          )}
      <br />
      <Link href="/auth/login">{t('sign_in_1', 'Sign in')}</Link>
      {' · '}
      {forgot}
    </AuthNotice>
  );
};

/* "New to Tadween? Create an account" */
export const AuthSwitch: FC<{
  prompt?: ReactNode;
  href: string;
  action: ReactNode;
}> = ({ prompt, href, action }) => (
  <p className="tdw-auth-switch">
    {prompt ? <span>{prompt}</span> : null}
    <Link href={href}>{action}</Link>
  </p>
);

export const AuthLink: FC<{ href: string; children: ReactNode }> = ({
  href,
  children,
}) => (
  <Link href={href} className="tdw-auth-link">
    {children}
  </Link>
);

/* Terms / Privacy line. Links come from /admin → Branding (public instance
   settings), with NEXT_PUBLIC_TERMS_URL / NEXT_PUBLIC_PRIVACY_URL as fallback;
   the sentence only renders when at least one is configured. */
export const useLegalLinks = () => {
  const brand = useBrandLinks();
  const env = useVariables();
  return {
    termsUrl: brand.termsUrl || env.termsUrl,
    privacyUrl: brand.privacyUrl || env.privacyUrl,
  };
};

export const AuthLegal: FC = () => {
  const t = useT();
  const { termsUrl, privacyUrl } = useLegalLinks();
  if (!termsUrl && !privacyUrl) {
    return null;
  }
  const terms = termsUrl ? (
    <a href={termsUrl} target="_blank" rel="noopener noreferrer nofollow">
      {t('terms_of_service', 'Terms of Service')}
    </a>
  ) : null;
  const privacy = privacyUrl ? (
    <a href={privacyUrl} target="_blank" rel="noopener noreferrer nofollow">
      {t('privacy_policy', 'Privacy Policy')}
    </a>
  ) : null;
  return (
    <p className="tdw-auth-legal">
      {t('by_registering_you_agree_to_our', 'By registering you agree to our')}{' '}
      {terms}
      {terms && privacy ? <> {t('and', 'and')} </> : null}
      {privacy}.
    </p>
  );
};

/* Language menu and appearance, top of the form pane.
   Same cookies as the in-app LanguageComponent / ModeComponent. The auth layout
   paints theme and direction on the `.tdw-auth` shell from those cookies; these
   controls keep the shell, <body> (theme, for portalled modals) and <html>
   (direction) in sync when they change. */
const shell = () => document.querySelector<HTMLElement>('.tdw-auth');

// a language's name in itself ("العربية", "Français"); `ka_ge` isn't BCP 47
const nativeLanguageName = (code: string) => {
  const locale = code.replace('_', '-');
  try {
    return (
      new Intl.DisplayNames([locale], { type: 'language' }).of(locale) || code
    );
  } catch (e) {
    return code;
  }
};

export const AuthControls: FC = () => {
  const t = useT();
  const { language } = useVariables();
  const [, setLanguage] = useCookie(cookieName, language || fallbackLng);
  const [, setMode] = useCookie('mode', 'dark');
  // both start from what the server rendered (cookie values), so hydration matches
  const [current, setCurrent] = useState(language || fallbackLng);
  const [mode, setModeState] = useState<'light' | 'dark'>('dark');

  const applyMode = useCallback((next: 'light' | 'dark') => {
    for (const el of [document.body, shell()]) {
      el?.classList.remove('dark', 'light');
      el?.classList.add(next);
    }
    setModeState(next);
  }, []);

  useEffect(() => {
    applyMode(shell()?.classList.contains('light') ? 'light' : 'dark');
  }, []);

  const changeLanguage = useCallback((lng: string) => {
    setLanguage(lng);
    setCurrent(lng);
    i18next.changeLanguage(lng);
    const dir = lng === 'ar' ? 'rtl' : 'ltr';
    for (const el of [document.documentElement, shell()]) {
      el?.setAttribute('dir', dir);
      el?.setAttribute('lang', lng);
    }
  }, []);

  const toggleMode = useCallback(() => {
    const next = mode === 'light' ? 'dark' : 'light';
    modeEmitter.emit('mode', next);
    setMode(next);
    applyMode(next);
  }, [mode]);

  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) {
      return;
    }
    const close = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  return (
    <div className="tdw-auth-controls">
      <div className="tdw-auth-lang" ref={menuRef}>
        <button
          type="button"
          className="tdw-auth-control"
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          title={t('change_language', 'Change Language')}
        >
          <Icon name="languages" size={16} />
          <span lang={current.replace('_', '-')}>
            {nativeLanguageName(current)}
          </span>
          <Icon name="chevron-down" size={14} />
        </button>
        {open && (
          <div
            className="tdw-auth-lang-menu"
            role="listbox"
            aria-label={t('change_language', 'Change Language')}
          >
            {languages.map((lng) => (
              <button
                key={lng}
                type="button"
                role="option"
                aria-selected={lng === current}
                className="tdw-auth-lang-option"
                onClick={() => {
                  changeLanguage(lng);
                  setOpen(false);
                }}
              >
                <span lang={lng.replace('_', '-')}>
                  {nativeLanguageName(lng)}
                </span>
                {lng === current && <Icon name="check" size={14} />}
              </button>
            ))}
          </div>
        )}
      </div>
      <button
        type="button"
        className="tdw-auth-control is-icon"
        onClick={toggleMode}
        aria-label={t(
          'tdw_auth_toggle_theme',
          'Switch light or dark appearance'
        )}
      >
        <Icon name={mode === 'light' ? 'moon' : 'sun'} size={16} />
      </button>
    </div>
  );
};
