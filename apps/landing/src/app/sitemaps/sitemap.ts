import type { MetadataRoute } from 'next';
import type { Lang } from '@/content/types';
import { dbPostsIn } from '@/lib/blog';
import { SITE_URL } from '@/lib/config';
import { LANGS, type SitemapKind, localePath, postPath, sitemapIds, sitemapPages } from '@/lib/routes';

// One sitemap per kind of page and language, at /sitemaps/sitemap/<lang>-<kind>.xml (sitemapIds
// in lib/routes.ts); app/sitemap.xml/route.ts lists them in the index at /sitemap.xml (an
// app/sitemap.ts would claim that URL). Most pages exist in English and Arabic; every entry
// lists the page's languages (and x-default) as alternates, wherever the other language's
// sitemap lists the twin. The blog's also list the live posts from the admin editor
// (lib/blog.ts), so they're re-made at most every minute (BLOG_REVALIDATE).
export const revalidate = 60;

/** A database post names its translation, which sits at another path. */
type Entry = ReturnType<typeof sitemapPages>[number] & { twin?: { lang: Lang; path: string } };

export function generateSitemaps() {
  return sitemapIds().map((id) => ({ id }));
}

export default async function sitemap({ id }: { id: Promise<string> }): Promise<MetadataRoute.Sitemap> {
  const [lang, kind] = (await id).split('-') as [Lang, SitemapKind];
  const posts: Entry[] =
    kind === 'blog'
      ? (await dbPostsIn(lang))
          // a post first published elsewhere is that page's copy: Google wants only canonicals here
          .filter(({ facts }) => !facts.canonical)
          .map(({ facts }) => ({
            path: postPath(facts.slug),
            priority: 0.6,
            langs: [lang],
            updated: facts.updatedAt,
            twin: facts.translation && { lang: facts.translation.lang, path: postPath(facts.translation.slug) },
          }))
      : [];
  return [...sitemapPages(lang, kind), ...posts].map(({ path, priority, langs = LANGS, updated, twin }: Entry) => {
    // the same form as the canonical link
    const urls = langs.map((l) => (l === 'en' && !path ? SITE_URL : `${SITE_URL}${localePath(l, path)}`));
    const languages: Partial<Record<Lang, string>> = { ...Object.fromEntries(langs.map((l, i) => [l, urls[i]])), ...(twin ? { [twin.lang]: `${SITE_URL}${localePath(twin.lang, twin.path)}` } : {}) };
    return { url: urls[langs.indexOf(lang)], ...(updated ? { lastModified: updated } : {}), changeFrequency: 'monthly' as const, priority, alternates: { languages: { ...languages, 'x-default': languages.en ?? urls[0] } } };
  });
}
