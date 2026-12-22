import { proxyActivities, sleep } from '@temporalio/workflow';
import { SalesAlertActivity } from '@gitroom/orchestrator/activities/sales.alert.activity';

const { checkSignupProgress } = proxyActivities<SalesAlertActivity>({
  startToCloseTimeout: '2 minute',
  taskQueue: 'main',
  retry: {
    maximumAttempts: 3,
    backoffCoefficient: 1,
    initialInterval: '2 minutes',
  },
});

// Started at sign-up (one per user): after `hours`, tells the sales channel
// about an account that connected no channel, wrote no post and skipped the
// onboarding questions
export async function signupFollowupWorkflow({
  userId,
  organizationId,
  hours,
}: {
  userId: string;
  organizationId: string;
  hours: number;
}) {
  await sleep(hours * 60 * 60 * 1000);
  await checkSignupProgress(userId, organizationId);
}
