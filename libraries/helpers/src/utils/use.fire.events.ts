import { usePlausible } from 'next-plausible';
import { useCallback } from 'react';
import { useVariables } from '@gitroom/react/helpers/variable.context';

export const useFireEvents = () => {
  const { billingEnabled } = useVariables();
  const plausible = usePlausible();

  return useCallback(
    (name: string, props?: any) => {
      if (!billingEnabled) {
        return;
      }

      // Tidlly: the event name (never its props) also goes to the Google Tag
      // Manager dataLayer when GTM is loaded, so the Google Ads "Sign-up"
      // conversion can fire on "register".
      (window as { dataLayer?: unknown[] }).dataLayer?.push({ event: name });
      plausible(name, { props });
    },
    [billingEnabled, plausible]
  );
};
