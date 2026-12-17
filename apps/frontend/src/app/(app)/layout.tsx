import { SentryComponent } from '@gitroom/frontend/components/layout/sentry.component';

export const dynamic = 'force-dynamic';

// Link previews for studio links (the same cover as the landing home card):
// the wordmark, the headline and the calendar screen, 1200x630.
export async function generateMetadata(): Promise<Metadata> {
  let metadataBase: URL | undefined;
  try {
    metadataBase = new URL(process.env.FRONTEND_URL || '');
  } catch {
    metadataBase = undefined;
  }
  const image = { url: '/og-cover.png', width: 1200, height: 630, alt: 'tidlly' };
  return {
    metadataBase,
    openGraph: { type: 'website', siteName: 'tidlly', images: [image] },
    twitter: { card: 'summary_large_image', images: [image.url] },
  };
}
import '../global.scss';
import 'react-tooltip/dist/react-tooltip.css';
import '@copilotkit/react-ui/styles.css';
import LayoutContext from '@gitroom/frontend/components/layout/layout.context';
import { ReactNode } from 'react';
import type { Metadata } from 'next';
import { tadweenFont as jakartaSans } from '@gitroom/frontend/app/fonts';
import PlausibleProvider from 'next-plausible';
import clsx from 'clsx';
import { VariableContextComponent } from '@gitroom/react/helpers/variable.context';
import { isGenericOauth } from '@gitroom/helpers/utils/is.generic.oauth';
import { paymentsEnabledServerSide } from '@gitroom/helpers/utils/payments.enabled.server.side';
import { Fragment } from 'react';
import { PHProvider } from '@gitroom/react/helpers/posthog';
import UtmSaver from '@gitroom/helpers/utils/utm.saver';
import { DubAnalytics } from '@gitroom/frontend/components/layout/dubAnalytics';
import { FacebookComponent } from '@gitroom/frontend/components/layout/facebook.component';
import { GoogleTagManagerComponent } from '@gitroom/frontend/components/layout/gtm.component';
import { cookies, headers } from 'next/headers';
import {
  cookieName,
  fallbackLng,
  headerName,
} from '@gitroom/react/translation/i18n.config';
import { HtmlComponent } from '@gitroom/frontend/components/layout/html.component';
import Script from 'next/script';
import { ChangeDirClient } from '@gitroom/frontend/components/new-layout/change.dir.client';
import { ConsentBanner } from '@gitroom/frontend/components/layout/consent.banner';
import { getCookieUrlFromDomain } from '@gitroom/helpers/subdomain/subdomain.management';
import {
  CONSENT_COOKIE,
  countryFromHeaders,
  isConsentRegion,
  trackingAllowed,
} from '@gitroom/helpers/utils/tracking.consent';


// DataFast site: DATAFAST_DOMAIN, else this instance's host (was postiz.com)
const datafastDomain = () => {
  try {
    return new URL(process.env.FRONTEND_URL || '').hostname;
  } catch (e) {
    return '';
  }
};

export default async function AppLayout({ children }: { children: ReactNode }) {
  // Tadween: Stripe keys and the payments switch in /admin
  const billingEnabled = await paymentsEnabledServerSide();
  const cookieStore = await cookies();
  const headerList = await headers();
  // no cookie yet (first visit): proxy.ts detected the language from the country / browser
  const language =
    cookieStore.get(cookieName)?.value ||
    headerList.get(headerName) ||
    fallbackLng;
  // Tadween: in the EEA, the UK and Switzerland, ads measurement and
  // analytics wait for the cookie banner's answer (tdw_consent)
  const consentRegion = isConsentRegion(
    countryFromHeaders((name) => headerList.get(name))
  );
  // Tadween: analytics only report to accounts configured here, never to
  // Postiz's (it used to send to the postiz.com Plausible site whenever Stripe
  // was on).
  const plausibleDomain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN || '';
  // Tadween: paint the saved theme on the first frame (the app used to start
  // dark and switch to light once the shell mounted: a black flash)
  const mode = cookieStore.get('mode')?.value === 'light' ? 'light' : 'dark';
  const Plausible = plausibleDomain ? PlausibleProvider : Fragment;
  return (
    <html>
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        {!!process.env.DATAFAST_WEBSITE_ID && (
          <Script
            data-website-id={process.env.DATAFAST_WEBSITE_ID}
            data-domain={process.env.DATAFAST_DOMAIN || datafastDomain()}
            src="https://datafa.st/js/script.js"
            strategy="afterInteractive"
          />
        )}
      </head>
      <ChangeDirClient />
      <body
        // Extensions (e.g. ColorZilla's cz-shortcut-listen) add attributes before hydration.
        suppressHydrationWarning
        className={clsx(jakartaSans.className, mode, 'text-primary !bg-primary')}
      >
        <VariableContextComponent
          storageProvider={
            process.env.STORAGE_PROVIDER! as 'local' | 'cloudflare'
          }
          environment={process.env.NODE_ENV!}
          backendUrl={process.env.NEXT_PUBLIC_BACKEND_URL!}
          plontoKey={process.env.NEXT_PUBLIC_POLOTNO!}
          stripeClient={process.env.STRIPE_PUBLISHABLE_KEY!}
          isChatBase={!!process.env.CHATBASE_TOKEN}
          crispWebsiteId={process.env.CRISP_WEBSITE_ID || ''}
          billingEnabled={billingEnabled}
          discordUrl={process.env.NEXT_PUBLIC_DISCORD_SUPPORT!}
          frontEndUrl={process.env.FRONTEND_URL!}
          isGeneral={!!process.env.IS_GENERAL}
          genericOauth={isGenericOauth()}
          oauthLogoUrl={process.env.NEXT_PUBLIC_POSTIZ_OAUTH_LOGO_URL!}
          oauthDisplayName={process.env.NEXT_PUBLIC_POSTIZ_OAUTH_DISPLAY_NAME!}
          uploadDirectory={process.env.NEXT_PUBLIC_UPLOAD_STATIC_DIRECTORY!}
          cloudflareUrl={process.env.CLOUDFLARE_BUCKET_URL || ''}
          mainUrl={process.env.MAIN_URL || ''}
          mcpUrl={process.env.MCP_URL}
          dub={billingEnabled && !!process.env.NEXT_PUBLIC_DUB_REFER_DOMAIN}
          dubReferDomain={process.env.NEXT_PUBLIC_DUB_REFER_DOMAIN || ''}
          mcpOfficialConnectors={process.env.MCP_OFFICIAL_CONNECTORS === 'true'}
          chromeExtensionUrl={process.env.CHROME_EXTENSION_URL || ''}
          facebookPixel={process.env.NEXT_PUBLIC_FACEBOOK_PIXEL!}
          telegramBotName={process.env.TELEGRAM_BOT_NAME!}
          neynarClientId={process.env.NEYNAR_CLIENT_ID!}
          appleClientId={process.env.APPLE_CLIENT_ID!}
          isSecured={!process.env.NOT_SECURED}
          disableImageCompression={!!process.env.DISABLE_IMAGE_COMPRESSION}
          disableXAnalytics={!!process.env.DISABLE_X_ANALYTICS}
          sentryDsn={process.env.NEXT_PUBLIC_SENTRY_DSN!}
          extensionId={process.env.EXTENSION_ID || ''}
          googleAdsId={process.env.NEXT_PUBLIC_GTM_ID}
          googleAdsTrialTracking={process.env.NEXT_PUBLIC_TRACKING_TRIAL}
          language={language}
          recaptchaSiteKey={process.env.RECAPTCHA_SITE_KEY || ''}
          termsUrl={process.env.NEXT_PUBLIC_TERMS_URL || ''}
          privacyUrl={process.env.NEXT_PUBLIC_PRIVACY_URL || ''}
          consentRegion={consentRegion}
          trackingAllowed={trackingAllowed(
            cookieStore.get(CONSENT_COOKIE)?.value,
            consentRegion
          )}
          cookieDomain={getCookieUrlFromDomain(process.env.FRONTEND_URL!)}
          mediaProcessing={
            process.env.STORAGE_PROVIDER === 'cloudflare' &&
            !!process.env.RUNPOD_API_KEY &&
            !!process.env.RUNPOD_ENDPOINT_ID
          }
          transloadit={
            process.env.TRANSLOADIT_AUTH && process.env.TRANSLOADIT_TEMPLATE
              ? [
                  process.env.TRANSLOADIT_AUTH!,
                  process.env.TRANSLOADIT_TEMPLATE!,
                ]
              : []
          }
        >
          <SentryComponent>
            {/*<SetTimezone />*/}
            <HtmlComponent />
            <DubAnalytics />
            <FacebookComponent />
            <GoogleTagManagerComponent gtmId={process.env.NEXT_PUBLIC_GTM_ID} />
            <ConsentBanner />
            <Plausible domain={plausibleDomain}>
              <PHProvider
                phkey={process.env.NEXT_PUBLIC_POSTHOG_KEY}
                host={process.env.NEXT_PUBLIC_POSTHOG_HOST}
                proxy={process.env.POSTHOG_PROXY === 'true'}
              >
                <LayoutContext>
                  <UtmSaver />
                  {children}
                </LayoutContext>
              </PHProvider>
            </Plausible>
          </SentryComponent>
        </VariableContextComponent>
      </body>
    </html>
  );
}
