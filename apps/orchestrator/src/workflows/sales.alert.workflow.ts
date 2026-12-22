import { proxyActivities } from '@temporalio/workflow';
import { SalesAlertActivity } from '@gitroom/orchestrator/activities/sales.alert.activity';

const { sendSalesAlert } = proxyActivities<SalesAlertActivity>({
  startToCloseTimeout: '1 minute',
  taskQueue: 'main',
  retry: {
    maximumAttempts: 5,
    backoffCoefficient: 2,
    initialInterval: '30 seconds',
  },
});

// One Telegram message to the team's sales channel (SalesAlertService.notify),
// started with a deterministic id so a webhook retry doesn't send it twice
export async function salesAlertWorkflow({
  chatId,
  text,
}: {
  chatId: string;
  text: string;
}) {
  await sendSalesAlert(chatId, text);
}
