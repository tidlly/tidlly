import { Metadata } from 'next';
import { AdminUsersPage } from '@gitroom/frontend/components/tidlly/admin/admin.users';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'tidlly Admin Users',
  description: '',
};

export default function Page() {
  return <AdminUsersPage />;
}
