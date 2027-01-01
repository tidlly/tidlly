'use client';

// YouTube's verify guide (verify-guide/list.tsx): custom thumbnails need a
// phone-verified channel, so a video posted from an unverified channel goes up
// without its thumbnail and the post fails. The steps follow youtube.com/verify.
import React, { FC } from 'react';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { Dialog } from '@gitroom/frontend/components/tidlly/ui';
import {
  VerifyGuideActions,
  VerifyGuideProps,
  VerifyGuideSteps,
} from '@gitroom/frontend/components/new-launch/providers/verify-guide/verify.guide.steps';

export const YoutubeVerifyGuide: FC<VerifyGuideProps> = ({
  open,
  onClose,
  name,
  onReconnect,
  onMute,
}) => {
  const t = useT();
  const vars = { name, interpolation: { escapeValue: false } };
  return (
    <Dialog
      open={open}
      onClose={onClose}
      sheet
      title={t('tdw_verify_youtube_title', 'Verify your YouTube channel')}
      description={t(
        'tdw_verify_youtube_desc',
        'This post failed because YouTube only accepts custom thumbnails from verified channels. The video went up without its thumbnail.'
      )}
      footer={
        <>
          <VerifyGuideActions onReconnect={onReconnect} onMute={onMute} />
          <a
            className="pz-btn pz-btn-primary pz-btn-md no-underline"
            href="https://www.youtube.com/verify"
            target="_blank"
            rel="noopener noreferrer"
          >
            {t('tdw_verify_youtube_open', 'Verify on YouTube')}
          </a>
        </>
      }
    >
      <VerifyGuideSteps
        steps={[
          t(
            'tdw_verify_youtube_step_account',
            'Sign in to YouTube with the account that owns {{name}}.',
            vars
          ),
          t(
            'tdw_verify_youtube_step_phone',
            "Open youtube.com/verify and enter your phone number. If the text doesn't arrive, choose a voice call.",
            vars
          ),
          t(
            'tdw_verify_youtube_step_code',
            'Type the 6-digit code and click Submit.',
            vars
          ),
          t(
            'tdw_verify_youtube_step_thumbnail',
            'Add the thumbnail to this video in YouTube Studio.',
            vars
          ),
        ]}
      />
    </Dialog>
  );
};
