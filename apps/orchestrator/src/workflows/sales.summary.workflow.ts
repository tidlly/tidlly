import {
  continueAsNew,
  proxyActivities,
  sleep,
} from '@temporalio/workflow';
import { SalesAlertActivity } from '@gitroom/orchestrator/activities/sales.alert.activity';

const { sendSalesSummary } = proxyActivities<SalesAlertActivity>({
  startToCloseTimeout: '10 minute',
  taskQueue: 'main',
  retry: {
    maximumAttempts: 3,
    backoffCoefficient: 1,
    initialInterval: '2 minutes',
  },
});

const DAY = 86400000;
// 05:00 UTC, 09:00 in the Gulf
const SEND_AT_UTC_HOUR = 5;

// The next 05:00 UTC after `now`
const nextRun = (now: number) => {
  const today = Math.floor(now / DAY) * DAY + SEND_AT_UTC_HOUR * 3600000;
  return today > now ? today : today + DAY;
};

// Once a day the sales channel gets the last 24 hours (started by
// InfiniteWorkflowRegister with RUN_CRON). It waits for 05:00 first, so a
// restart or a new run never sends an extra summary.
export async function salesSummaryWorkflow() {
  for (let loops = 0; loops < 30; loops++) {
    const at = nextRun(Date.now());
    await sleep(at - Date.now());
    try {
      await sendSalesSummary(at);
    } catch (err) {
      // a failed day must not stop the next ones
    }
  }

  // Keep the history small
  return await continueAsNew<typeof salesSummaryWorkflow>();
}
