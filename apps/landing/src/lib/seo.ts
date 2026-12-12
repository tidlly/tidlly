import type { Metadata, Viewport } from 'next';
import type { Dict, Lang } from '@/content/types';
import { SITE_URL } from './config';
import { LANGS, localePath } from './routes';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f5f5f7' },
    { media: '(prefers-color-scheme: dark)', color: '#0b0b0c' },
  ],
};

/** Metadata for one page in one language: canonical URL, hreflang alternates to its twin,
    Open Graph and Twitter cards. `path` has no language prefix ('' is the home page),
    `og` names the generated card in app/og/[card], and `langs` lists the languages the page
    exists in (both by default), so a page without a twin declares only its own language.
    `article` makes it an Open Graph article (a guide or a blog post) with its publish and update days. */
export function pageMetadata(t: Dict, { path, title, description, og, langs = LANGS, article }: { path: string; title: string; description: string; og: string; langs?: Lang[]; article?: { published: string; updated: string } }): Metadata {
  const languages = Object.fromEntries(langs.map((lang) => [lang, localePath(lang, path)]));
  const url = localePath(t.lang, path);
  const image = `/og/${og}.png`;
  return {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    applicationName: 'Tadween',
    alternates: { canonical: url, languages: { ...languages, 'x-default': languages.en ?? url } },
    openGraph: {
      ...(article ? { type: 'article' as const, publishedTime: article.published, modifiedTime: article.updated } : { type: 'website' as const }),
      siteName: 'Tadween',
      title,
      description,
      url,
      locale: t.meta.ogLocale,
      alternateLocale: langs.filter((lang) => lang !== t.lang).map((lang) => (lang === 'ar' ? 'ar_EG' : 'en_US')),
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
    formatDetection: { telephone: false },
  };
}
