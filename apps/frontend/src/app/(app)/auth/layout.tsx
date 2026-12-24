export const dynamic = 'force-dynamic';
import { ReactNode } from 'react';
import loadDynamic from 'next/dynamic';
import { cookies, headers } from 'next/headers';
import {
  cookieName,
  fallbackLng,
  headerName,
} from '@gitroom/react/translation/i18n.config';
import { MantineWrapper } from '@gitroom/react/helpers/mantine.wrapper';
import { Toaster } from '@gitroom/react/toaster/toaster';
import { LogoHorizontal } from '@gitroom/frontend/components/new-layout/logo';
import { AuthBrand } from '@gitroom/frontend/components/tidlly/auth/auth.brand';
import { AuthControls } from '@gitroom/frontend/components/tidlly/auth/auth.parts';
import { SWRConfig } from 'swr';
import { instanceSettingsServerSide } from '@gitroom/helpers/utils/instance.settings.server.side';
import { INSTANCE_SETTINGS_PATH } from '@gitroom/helpers/utils/instance.settings.path';
const ReturnUrlComponent = loadDynamic(() => import('./return.url.component'));

// Tidlly sign-in / sign-up shell: the form pane (lockup + language/theme
// controls, then the card) beside the brand pane. Styles: app/tidlly/auth.scss.
// Theme and direction are read from the same cookies the app uses and painted on
// the shell itself, so the first render is already right (no dark/LTR flash);
// AuthControls keeps <body>/<html> and the shell in sync after that.
export default async function AuthLayout({
  children,
}: {
  children: ReactNode;
}) {
  const cookieStore = await cookies();
  const mode = cookieStore.get('mode')?.value === 'light' ? 'light' : 'dark';
  // no cookie yet (first visit): proxy.ts detected the language from the country / browser
  const language =
    cookieStore.get(cookieName)?.value ||
    (await headers()).get(headerName) ||
    fallbackLng;
  const dir = language === 'ar' ? 'rtl' : 'ltr';
  // the instance settings, read here so the sign-in buttons (and the
  // registration mode) are in the first render instead of appearing once the
  // browser has fetched them; SWR still refreshes them after
  const settings = await instanceSettingsServerSide();

  return (
    <SWRConfig
      value={{
        fallback: settings ? { [INSTANCE_SETTINGS_PATH]: settings } : {},
      }}
    >
      <MantineWrapper>
        <Toaster />
        <ReturnUrlComponent />
        <div className={`tdw-ui tdw-auth ${mode}`} dir={dir} lang={language}>
          <header className="tdw-auth-top">
            <span className="tdw-auth-lockup">
              <LogoHorizontal className="tdw-auth-lockup-svg" />
            </span>
            <AuthControls />
          </header>
          <main className="tdw-auth-main">
            <div className="tdw-auth-card">{children}</div>
          </main>
          <AuthBrand />
        </div>
      </MantineWrapper>
    </SWRConfig>
  );
}
