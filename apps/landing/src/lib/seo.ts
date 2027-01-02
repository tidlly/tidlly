import type { Metadata, Viewport } from 'next';
import type { Dict, Lang } from '@/content/types';
import { postCard, type BlogPost } from './blog';
import { SITE_URL } from './config';
import { LANGS, localePath, postPath } from './routes';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FAF4E8' },
    { media: '(prefers-color-scheme: dark)', color: '#061A1C' },
  ],
};

/** Metadata for one page in one language: canonical URL, hreflang alternates to its twin,
    Open Graph and Twitter cards. `path` has no language prefix ('' is the home page),
    `og` names the generated card in app/og/[card], and `langs` lists the languages the page
    exists in (both by default), so a page without a twin declares only its own language.
    `article` makes it an Open Graph article (a guide or a blog post) with its publish and update days.
    A database post can also name its `twin` in the other language (another path), its own
    picture (`image`, instead of the card), a `canonical` URL elsewhere (then it declares no
    language alternates: hreflang only pairs pages that are their own canonical) and `share` words. */
export function pageMetadata(
  t: Dict,
  { path, title, description, og, langs = LANGS, article, twin, image, canonical, share }: {
    path: string;
    title: string;
    description: string;
    og: string;
    langs?: Lang[];
    article?: { published: string; updated: string };
    twin?: { lang: Lang; path: string };
    image?: { url: string; alt: string; width?: number; height?: number };
    canonical?: string;
    share?: { title: string; description: string };
  }
): Metadata {
  const languages: Partial<Record<Lang, string>> = Object.fromEntries([...langs.map((lang) => [lang, localePath(lang, path)]), ...(twin ? [[twin.lang, localePath(twin.lang, twin.path)]] : [])]);
  const url = localePath(t.lang, path);
  const card = image ?? { url: `/og/${og}.png`, width: 1200, height: 630, alt: title };
  const shared = share ?? { title, description };
  return {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    applicationName: 'Tidlly',
    alternates: canonical ? { canonical } : { canonical: url, languages: { ...languages, 'x-default': languages.en ?? url } },
    openGraph: {
      ...(article ? { type: 'article' as const, publishedTime: article.published, modifiedTime: article.updated } : { type: 'website' as const }),
      siteName: 'Tidlly',
      title: shared.title,
      description: shared.description,
      url,
      locale: t.meta.ogLocale,
      alternateLocale: Object.keys(languages).filter((lang) => lang !== t.lang).map((lang) => (lang === 'ar' ? 'ar_EG' : 'en_US')),
      images: [card],
    },
    twitter: { card: 'summary_large_image', title: shared.title, description: shared.description, images: [card.url] },
    formatDetection: { telephone: false },
  };
}

/** A blog post's metadata. A code post shares its generated card; a database post its picture
    or its own card (postCard), with its exact times and, when it has one, its twin in the other
    language. */
export function postMetadata(t: Dict, { facts, copy }: BlogPost): Metadata {
  return pageMetadata(t, {
    path: postPath(facts.slug),
    title: copy.title,
    description: copy.description,
    og: postCard(facts),
    langs: [facts.lang],
    article: { published: facts.publishedAt ?? facts.published, updated: facts.updatedAt ?? facts.updated },
    twin: facts.translation && { lang: facts.translation.lang, path: postPath(facts.translation.slug) },
    image: facts.coverImage && { ...facts.coverImage, alt: facts.coverImage.alt || copy.title },
    canonical: facts.canonical,
    share: copy.share,
  });
}
