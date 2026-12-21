'use client';

// The onboarding frame: the top bar and the footer around every onboarding
// screen, the questions and setup (onboarding.modal.tsx) and the first
// billing screen (first.billing.component.tsx). Both import this file; it
// imports neither. Styles: app/tidlly/onboarding.scss ("Onboarding modal").
import React, { FC, ReactNode } from 'react';
import dynamic from 'next/dynamic';
import i18next from 'i18next';
import useCookie from 'react-use-cookie';
import { useTranslation } from 'react-i18next';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import {
  cookieName,
  fallbackLng,
  languages,
} from '@gitroom/react/translation/i18n.config';
import { useUser } from '@gitroom/frontend/components/layout/user.context';
import { LogoutComponent } from '@gitroom/frontend/components/layout/logout.component';
import { Logo } from '@gitroom/frontend/components/new-layout/logo';
import { useBrandLinks } from '@gitroom/frontend/components/tidlly/instance/instance.settings';
import { Button } from '@gitroom/frontend/components/tidlly/ui';

const ModeComponent = dynamic(
  () => import('@gitroom/frontend/components/layout/mode.component'),
  {
    ssr: false,
  }
);

// Back / next arrows point along the reading direction
export const useArrows = () => {
  const { i18n } = useTranslation();
  const rtl = i18n.dir() === 'rtl';
  return {
    back: rtl ? 'arrow-right' : 'arrow-left',
    next: rtl ? 'arrow-left' : 'arrow-right',
  };
};

// Native name of a language ("العربية", "English")
const languageName = (code: string) => {
  try {
    return (
      new Intl.DisplayNames([code.replace('_', '-')], { type: 'language' }).of(
        code.replace('_', '-')
      ) || code
    );
  } catch (e) {
    return code;
  }
};

/* English ⇄ العربية, applied at once like Settings → Preferences → Language */
export const LanguageSwitch: FC = () => {
  const { i18n } = useTranslation();
  const current = i18n.resolvedLanguage || fallbackLng;
  const [, setCookie] = useCookie(cookieName, current);
  const other = current === 'ar' ? 'en' : 'ar';
  if (!languages.includes(other)) {
    return null;
  }
  const change = () => {
    setCookie(other);
    i18next.changeLanguage(other);
    document.documentElement.setAttribute('dir', i18next.dir(other));
    document.documentElement.setAttribute('lang', other);
  };
  return (
    <Button
      variant="ghost"
      size="sm"
      icon="globe"
      lang={other}
      onClick={change}
    >
      {languageName(other)}
    </Button>
  );
};

// Top bar: the logo and Back at the start; at the end the screen's tools,
// who is signed in, the Skip slot and Log out. No close button: the way out
// is forward (Skip, then the boxes' buttons) or Log out.
export const OnboardingBar: FC<{
  onBack?: () => void;
  backDisabled?: boolean;
  // before the signed-in text (the plan screen's workspace picker)
  tools?: ReactNode;
  // the Skip slot
  action?: ReactNode;
}> = ({ onBack, backDisabled, tools, action }) => {
  const t = useT();
  const arrows = useArrows();
  const email = useUser()?.email || '';
  const signedIn = t('tdw_ob_signed_in_as', 'Signed in as {{email}}', {
    email,
    interpolation: { escapeValue: false },
  });
  // the email stays left to right inside the Arabic sentence
  const at = email ? signedIn.indexOf(email) : -1;
  return (
    <header className="tdw-obm-bar">
      <div className="tdw-obm-bar-start">
        <span className="tdw-obm-logo">
          <Logo />
        </span>
        {onBack ? (
          <Button
            variant="secondary"
            size="sm"
            icon={arrows.back}
            disabled={backDisabled}
            onClick={onBack}
          >
            {t('back', 'Back')}
          </Button>
        ) : null}
      </div>
      <div className="tdw-obm-bar-end">
        {tools}
        {email ? (
          <span className="tdw-obm-who">
            {at > -1 ? (
              <>
                {signedIn.slice(0, at)}
                <bdi dir="ltr">{email}</bdi>
                {signedIn.slice(at + email.length)}
              </>
            ) : (
              signedIn
            )}
          </span>
        ) : null}
        {action}
        <LogoutComponent button />
      </div>
    </header>
  );
};

// Footer: the copyright at the start; the instance's terms and privacy pages
// (when set), the language and the theme at the end
export const OnboardingFooter: FC = () => {
  const t = useT();
  const brand = useBrandLinks();
  return (
    <footer className="tdw-obm-foot">
      <span>
        {t('tdw_ob_copyright', '© {{year}} {{name}}', {
          year: new Date().getFullYear(),
          name: brand.name,
          interpolation: { escapeValue: false },
        })}
      </span>
      <div className="tdw-obm-foot-end">
        {brand.termsUrl ? (
          <a href={brand.termsUrl} target="_blank" rel="noreferrer">
            {t('terms_of_service', 'Terms of Service')}
          </a>
        ) : null}
        {brand.privacyUrl ? (
          <a href={brand.privacyUrl} target="_blank" rel="noreferrer">
            {t('privacy_policy', 'Privacy Policy')}
          </a>
        ) : null}
        <LanguageSwitch />
        <span className="tdw-fb-icon">
          <ModeComponent />
        </span>
      </div>
    </footer>
  );
};
