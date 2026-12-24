import { cache } from 'react';
import { internalFetch } from '@gitroom/helpers/utils/internal.fetch';
import { INSTANCE_SETTINGS_PATH } from '@gitroom/helpers/utils/instance.settings.path';

// Tidlly: the public instance settings read on the server, once per request
// (React cache), for what a page must have on its first frame: the payments
// switch (paymentsEnabledServerSide) and the sign-in buttons (the auth
// layout hands them to SWR, so they don't pop in after a fetch). null when
// the backend can't be read.
export const instanceSettingsServerSide = cache(async () => {
  try {
    const response = await internalFetch(INSTANCE_SETTINGS_PATH);
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
});
