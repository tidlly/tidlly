import { Metadata } from 'next';
import { AdminReferralsPage } from '@gitroom/frontend/components/tidlly/admin/admin.referrals';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'tidlly Admin Referrals',
  description: '',
};

export default function Page() {
  return <AdminReferralsPage />;
}
