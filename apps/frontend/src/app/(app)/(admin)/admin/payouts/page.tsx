import { Metadata } from 'next';
import { AdminPayoutsPage } from '@gitroom/frontend/components/tidlly/admin/admin.payouts';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Tidlly Admin Payouts',
  description: '',
};

export default function Page() {
  return <AdminPayoutsPage />;
}
