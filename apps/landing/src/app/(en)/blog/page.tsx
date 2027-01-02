import { BlogIndexPage } from '@/components/pages';
import { en } from '@/content/en';
import { guidesEn } from '@/content/guides.en';
import { postsEn } from '@/content/posts.en';
import { allPostsIn } from '@/lib/blog';
import { BLOG_LANGS, PATHS } from '@/lib/routes';
import { pageMetadata } from '@/lib/seo';

// Posts are written in one language each; this index lists the English ones.
export const metadata = pageMetadata(en, { path: PATHS.blog, ...postsEn.meta, og: 'blog', langs: BLOG_LANGS });
// The posts in code and the live ones from the admin editor; re-read at most every minute
// (lib/blog.ts BLOG_REVALIDATE).
export const revalidate = 60;

export default async function Blog() {
  return <BlogIndexPage t={en} b={postsEn} g={guidesEn} posts={await allPostsIn('en')} />;
}
