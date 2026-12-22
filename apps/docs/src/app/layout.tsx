import './global.css';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Bodoni_Moda, DM_Sans, Geist_Mono } from 'next/font/google';
import { RootProvider } from 'fumadocs-ui/provider/next';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { source } from '@/lib/source';
import { APP_URL, BASE_PATH, SITE_URL } from '@/lib/config';
import { Wordmark } from '@/components/wordmark';

const dmSans = DM_Sans({ subsets: ['latin', 'latin-ext'], variable: '--font-dm-sans', display: 'swap' });
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono', display: 'swap', preload: false });
// the home page's headline only
const bodoni = Bodoni_Moda({ subsets: ['latin'], variable: '--font-bodoni', display: 'swap', preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'Tidlly docs', template: '%s | Tidlly docs' },
  description: 'Schedule social media posts with the Tidlly API, MCP server and agent skill.',
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${dmSans.variable} ${geistMono.variable} ${bodoni.variable}`} suppressHydrationWarning>
      <body className="flex flex-col min-h-screen font-sans">
        <RootProvider search={{ options: { api: `${BASE_PATH}/api/search` } }}>
          <DocsLayout
            tree={source.getPageTree()}
            nav={{ title: <Wordmark /> }}
            links={[
              { text: 'Get your API key', url: `${APP_URL}/settings?tab=api`, external: true },
              { text: 'tidlly.com', url: 'https://tidlly.com', external: true },
            ]}
          >
            {children}
          </DocsLayout>
        </RootProvider>
      </body>
    </html>
  );
}
