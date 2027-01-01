'use client';

// What every verify guide (list.tsx) gets, and the parts they share: the
// numbered steps and the footer's "Don't remind me" and Reconnect buttons.
// Styles: app/tidlly/workspace.scss (.tdw-verify-*).
import React, { FC } from 'react';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { Button } from '@gitroom/frontend/components/tidlly/ui';

export interface VerifyGuideProps {
  open: boolean;
  onClose: () => void;
  // the channel's name in Tidlly
  name: string;
  // reconnect the channel (left out when the channel isn't in the list)
  onReconnect?: () => void;
  // stop the reminder for this post (workspace/verify.guide.host.tsx)
  onMute?: () => void;
}

export const VerifyGuideSteps: FC<{ steps: string[] }> = ({ steps }) => (
  <ol className="tdw-verify-steps">
    {steps.map((step, index) => (
      <li key={index} className="tdw-verify-step">
        <span className="tdw-verify-step-n" aria-hidden="true">
          {index + 1}
        </span>
        <p dir="auto">{step}</p>
      </li>
    ))}
  </ol>
);

// The footer's own buttons, before the provider's main action
export const VerifyGuideActions: FC<
  Pick<VerifyGuideProps, 'onReconnect' | 'onMute'>
> = ({ onReconnect, onMute }) => {
  const t = useT();
  return (
    <>
      {onMute ? (
        <Button variant="ghost" className="tdw-verify-mute" onClick={onMute}>
          {t('tdw_verify_guide_mute', "Don't remind me")}
        </Button>
      ) : null}
      {onReconnect ? (
        <Button variant="secondary" icon="refresh-cw" onClick={onReconnect}>
          {t('tdw_verify_guide_reconnect', 'Reconnect channel')}
        </Button>
      ) : null}
    </>
  );
};
