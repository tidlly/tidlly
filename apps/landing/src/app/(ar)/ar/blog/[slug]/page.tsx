import { PostPage } from '@/components/pages';
import { ar } from '@/content/ar';
import { postsAr } from '@/content/posts.ar';
import { postBySlug, postsIn } from '@/lib/posts';
import { postPath } from '@/lib/routes';
import { pageMetadata } from '@/lib/seo';

// One page per Arabic post in lib/posts.ts; anything else is a 404. A post has no twin in the
// other language.
export const dynamicParams = false;
export const generateStaticParams = () => postsIn('ar').map((p) => ({ slug: p.slug }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const copy = postsAr.items[slug];
  const post = postBySlug(slug)!;
  return pageMetadata(ar, { path: postPath(slug), title: copy.title, description: copy.description, og: `post-${slug}`, langs: [post.lang], article: post });
}

export default async function ArabicPost({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <PostPage t={ar} b={postsAr} slug={slug} />;
}
