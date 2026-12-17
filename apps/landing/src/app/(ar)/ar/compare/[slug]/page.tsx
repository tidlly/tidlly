import { ComparePage } from '@/components/pages';
import { ar } from '@/content/ar';
import { COMPETITORS } from '@/lib/compare';
import { comparePath } from '@/lib/routes';
import { pageMetadata } from '@/lib/seo';

// One page per tool in lib/compare.ts; anything else is a 404. tidlly's prices follow
// Admin → Plans like the pricing page.
export const dynamicParams = false;
export const revalidate = 60;
export const generateStaticParams = () => COMPETITORS.map((c) => ({ slug: c.slug }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const copy = ar.compare.items[slug];
  return pageMetadata(ar, { path: comparePath(slug), title: copy.title, description: copy.description, og: `compare-${slug}` });
}

export default async function ArabicCompare({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ComparePage t={ar} slug={slug} />;
}
