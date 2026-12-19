import { Metadata } from 'next';
import { AgentWorkspace } from '@gitroom/frontend/components/tidlly/agent/agent.workspace';
export const metadata: Metadata = {
  title: 'tidlly - Agent',
  description: 'agents',
};
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AgentWorkspace>{children}</AgentWorkspace>;
}
