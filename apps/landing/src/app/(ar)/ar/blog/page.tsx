import { BlogIndexPage } from '@/components/pages';
import { ar } from '@/content/ar';
import { guidesAr } from '@/content/guides.ar';
import { postsAr } from '@/content/posts.ar';
import { BLOG_LANGS, PATHS } from '@/lib/routes';
import { pageMetadata } from '@/lib/seo';

// Posts are written in one language each; this index lists the Arabic ones.
export const metadata = pageMetadata(ar, { path: PATHS.blog, ...postsAr.meta, og: 'blog', langs: BLOG_LANGS });

export default function ArabicBlog() {
  return <BlogIndexPage t={ar} b={postsAr} g={guidesAr} />;
}
