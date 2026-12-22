import { Metadata } from 'next';
import { AdminAccessPage } from '@gitroom/frontend/components/tidlly/admin/admin.access';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Tidlly Admin Free plan',
  description: '',
};

export default function Page() {
  return <AdminAccessPage />;
}
