import { notFound } from 'next/navigation';
import { PostPage } from '@/components/pages';
import { ar } from '@/content/ar';
import { postsAr } from '@/content/posts.ar';
import { allPostsIn, findPost } from '@/lib/blog';
import { postMetadata } from '@/lib/seo';

// One page per Arabic post: those in lib/posts.ts and the live ones from the admin editor
// (lib/blog.ts), re-read at most every minute (BLOG_REVALIDATE), so a new post's page is made on
// its first visit. Anything else is a 404. A code post has no twin in the other language.
export const revalidate = 60;
export const dynamicParams = true;
export const generateStaticParams = async () => (await allPostsIn('ar')).map((p) => ({ slug: p.facts.slug }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const post = await findPost('ar', (await params).slug);
  if (!post) notFound();
  return postMetadata(ar, post);
}

export default async function ArabicPost({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const posts = await allPostsIn('ar');
  const post = posts.find((p) => p.facts.slug === slug);
  if (!post) notFound();
  return <PostPage t={ar} b={postsAr} post={post} posts={posts} />;
}
