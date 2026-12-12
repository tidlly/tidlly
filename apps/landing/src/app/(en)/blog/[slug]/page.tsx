import { PostPage } from '@/components/pages';
import { en } from '@/content/en';
import { postsEn } from '@/content/posts.en';
import { postBySlug, postsIn } from '@/lib/posts';
import { postPath } from '@/lib/routes';
import { pageMetadata } from '@/lib/seo';

// One page per English post in lib/posts.ts; anything else is a 404. A post has no twin in the
// other language.
export const dynamicParams = false;
export const generateStaticParams = () => postsIn('en').map((p) => ({ slug: p.slug }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const copy = postsEn.items[slug];
  const post = postBySlug(slug)!;
  return pageMetadata(en, { path: postPath(slug), title: copy.title, description: copy.description, og: `post-${slug}`, langs: [post.lang], article: post });
}

export default async function Post({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <PostPage t={en} b={postsEn} slug={slug} />;
}
