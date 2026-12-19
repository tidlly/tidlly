export const dynamic = 'force-dynamic';
import { Metadata } from 'next';
import { TidllyAnalytics } from '@gitroom/frontend/components/tidlly/analytics/analytics.component';
import { isGeneralServerSide } from '@gitroom/helpers/utils/is.general.server.side';
export const metadata: Metadata = {
  title: `${isGeneralServerSide() ? 'tidlly' : 'Gitroom'} Analytics`,
  description: '',
};
export default async function Index() {
  return <TidllyAnalytics />;
}
