'use client';

import { YoutubeVerifyGuide } from '@gitroom/frontend/components/new-launch/providers/verify-guide/youtube/youtube.verify.guide';

// The guide each provider shows for a failed post whose error code is
// 'verify-account' (the provider's postErrorCode on the server)
export const verifyGuideList = {
  youtube: YoutubeVerifyGuide,
};
