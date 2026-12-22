import { Metadata } from 'next';
import { TidllyAgentChat } from '@gitroom/frontend/components/tidlly/agent/agent.chat';
export const metadata: Metadata = {
  title: 'Tidlly - Agent',
  description: '',
};
export default async function Page() {
  return <TidllyAgentChat />;
}
