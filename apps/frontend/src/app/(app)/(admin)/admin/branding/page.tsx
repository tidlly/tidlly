import { Metadata } from 'next';
import { AdminBrandingPage } from '@gitroom/frontend/components/tidlly/admin/admin.branding';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Tidlly Admin Branding',
  description: '',
};

export default function Page() {
  return <AdminBrandingPage />;
}
