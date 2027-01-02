import { Metadata } from 'next';
import { AdminBlogPage } from '@gitroom/frontend/components/tidlly/admin/admin.blog';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Tidlly Admin Blog',
  description: '',
};

export default function Page() {
  return <AdminBlogPage />;
}
