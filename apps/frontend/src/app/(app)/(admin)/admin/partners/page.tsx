import { Metadata } from 'next';
import { AdminPartnersPage } from '@gitroom/frontend/components/tidlly/admin/admin.partners';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Tidlly Admin Partners',
  description: '',
};

export default function Page() {
  return <AdminPartnersPage />;
}
