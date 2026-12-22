import { ComparePage } from '@/components/pages';
import { en } from '@/content/en';
import { COMPETITORS } from '@/lib/compare';
import { comparePath } from '@/lib/routes';
import { pageMetadata } from '@/lib/seo';

// One page per tool in lib/compare.ts; anything else is a 404. Tidlly's prices follow
// Admin → Plans like the pricing page.
export const dynamicParams = false;
export const revalidate = 60;
export const generateStaticParams = () => COMPETITORS.map((c) => ({ slug: c.slug }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const copy = en.compare.items[slug];
  return pageMetadata(en, { path: comparePath(slug), title: copy.title, description: copy.description, og: `compare-${slug}` });
}

export default async function Compare({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ComparePage t={en} slug={slug} />;
}
