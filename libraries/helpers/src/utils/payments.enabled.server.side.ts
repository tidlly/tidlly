import { cache } from 'react';
import { instanceSettingsServerSide } from '@gitroom/helpers/utils/instance.settings.server.side';

// Tidlly: billing shows only when Stripe is set up and payments are switched
// on in /admin (GET /instance/settings → billing.enabled). Without Stripe keys
// nothing is asked; a failed read keeps billing hidden.
export const paymentsEnabledServerSide = cache(async () => {
  if (!process.env.STRIPE_PUBLISHABLE_KEY) {
    return false;
  }
  const settings = await instanceSettingsServerSide();
  return settings?.billing?.enabled === true;
});
