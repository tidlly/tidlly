import { proxyActivities, sleep, workflowInfo } from '@temporalio/workflow';
import { SalesAlertActivity } from '@gitroom/orchestrator/activities/sales.alert.activity';

const { checkCheckoutPaid } = proxyActivities<SalesAlertActivity>({
  startToCloseTimeout: '2 minute',
  taskQueue: 'main',
  retry: {
    maximumAttempts: 3,
    backoffCoefficient: 1,
    initialInterval: '2 minutes',
  },
});

// Started when a checkout opens (one pending per workspace): after `hours`,
// tells the sales channel when the workspace still has no plan
export async function checkoutFollowupWorkflow({
  organizationId,
  billing,
  period,
  hours,
}: {
  organizationId: string;
  billing: string;
  period: string;
  hours: number;
}) {
  await sleep(hours * 60 * 60 * 1000);
  // started when the checkout opened
  await checkCheckoutPaid(
    organizationId,
    billing,
    period,
    workflowInfo().startTime.getTime()
  );
}
