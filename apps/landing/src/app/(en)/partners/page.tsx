import { notFound } from 'next/navigation';
import { PartnersPage } from '@/components/pages';
import { en } from '@/content/en';
import { REFERRAL_PROGRAM } from '@/lib/config';
import { PATHS } from '@/lib/routes';
import { pageMetadata } from '@/lib/seo';

// The estimate reads the plans' prices (lib/plans.ts PLANS_REVALIDATE).
export const revalidate = 60;

export const metadata = pageMetadata(en, { path: PATHS.partners, title: en.referral.meta.title, description: en.referral.meta.description, og: 'partners' });

export default function Partners() {
  // Tadween Partners is built only with NEXT_PUBLIC_REFERRAL_PROGRAM=1.
  if (!REFERRAL_PROGRAM) notFound();
  return <PartnersPage t={en} />;
}
