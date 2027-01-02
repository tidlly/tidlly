import { Metadata } from 'next';
import { AdminBlogEditor } from '@gitroom/frontend/components/tidlly/admin/admin.blog.editor';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Tidlly Admin Blog post',
  description: '',
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdminBlogEditor id={id} />;
}
