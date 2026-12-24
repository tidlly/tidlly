import { Metadata } from 'next';
import { AdminStatsPage } from '@gitroom/frontend/components/tidlly/admin/admin.stats';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Tidlly Admin Stats',
  description: '',
};

export default function Page() {
  return <AdminStatsPage />;
}
