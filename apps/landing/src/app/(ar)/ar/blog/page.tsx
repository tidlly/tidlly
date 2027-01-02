import { BlogIndexPage } from '@/components/pages';
import { ar } from '@/content/ar';
import { guidesAr } from '@/content/guides.ar';
import { postsAr } from '@/content/posts.ar';
import { allPostsIn } from '@/lib/blog';
import { BLOG_LANGS, PATHS } from '@/lib/routes';
import { pageMetadata } from '@/lib/seo';

// Posts are written in one language each; this index lists the Arabic ones.
export const metadata = pageMetadata(ar, { path: PATHS.blog, ...postsAr.meta, og: 'blog', langs: BLOG_LANGS });
// The posts in code and the live ones from the admin editor; re-read at most every minute
// (lib/blog.ts BLOG_REVALIDATE).
export const revalidate = 60;

export default async function ArabicBlog() {
  return <BlogIndexPage t={ar} b={postsAr} g={guidesAr} posts={await allPostsIn('ar')} />;
}
