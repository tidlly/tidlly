import { Metadata } from 'next';
import { AdminOrganizationsPage } from '@gitroom/frontend/components/tidlly/admin/admin.organizations';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Tidlly Admin Subscribers',
  description: '',
};

export default function Page() {
  return <AdminOrganizationsPage />;
}
