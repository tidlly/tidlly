import { Metadata } from 'next';
import { AdminFeaturesPage } from '@gitroom/frontend/components/tidlly/admin/admin.features';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Tidlly Admin Features',
  description: '',
};

export default function Page() {
  return <AdminFeaturesPage />;
}
