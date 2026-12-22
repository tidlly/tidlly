import { Metadata } from 'next';
import { AdminAlertsPage } from '@gitroom/frontend/components/tidlly/admin/admin.alerts';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'tidlly Admin Telegram Alerts',
  description: '',
};

export default function Page() {
  return <AdminAlertsPage />;
}
