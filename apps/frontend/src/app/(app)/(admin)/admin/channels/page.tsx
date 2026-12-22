import { Metadata } from 'next';
import { AdminChannelsPage } from '@gitroom/frontend/components/tidlly/admin/admin.channels';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Tidlly Admin Channels',
  description: '',
};

export default function Page() {
  return <AdminChannelsPage />;
}
