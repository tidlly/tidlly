import { notFound } from 'next/navigation';
import { PostPage } from '@/components/pages';
import { en } from '@/content/en';
import { postsEn } from '@/content/posts.en';
import { allPostsIn, findPost } from '@/lib/blog';
import { postMetadata } from '@/lib/seo';

// One page per English post: those in lib/posts.ts and the live ones from the admin editor
// (lib/blog.ts), re-read at most every minute (BLOG_REVALIDATE), so a new post's page is made on
// its first visit. Anything else is a 404. A code post has no twin in the other language.
export const revalidate = 60;
export const dynamicParams = true;
export const generateStaticParams = async () => (await allPostsIn('en')).map((p) => ({ slug: p.facts.slug }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const post = await findPost('en', (await params).slug);
  if (!post) notFound();
  return postMetadata(en, post);
}

export default async function Post({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const posts = await allPostsIn('en');
  const post = posts.find((p) => p.facts.slug === slug);
  if (!post) notFound();
  return <PostPage t={en} b={postsEn} post={post} posts={posts} />;
}
