'use client';

// A failed post's "How to verify" guide. The server gives a failed post (and
// its bell notification) the error code 'verify-account' when its provider has
// a guide for the error (postErrorCode); the guide itself is the provider's
// (verify-guide/list.tsx). One host in the app layout draws it
// (verify.guide.host.tsx), so the Today list, the calendar's hover card, the
// board and the bell only ask it to open.
import { create } from 'zustand';
import { verifyGuideList } from '@gitroom/frontend/components/new-launch/providers/verify-guide/list';

export type GuidePost = {
  id?: string;
  publishDate?: string | Date;
  errorCode?: string | null;
  integration?: { id?: string; name?: string; providerIdentifier?: string } | null;
};

export const guideOf = (post?: GuidePost | null) =>
  post?.errorCode === 'verify-account'
    ? verifyGuideList[
        post.integration?.providerIdentifier as keyof typeof verifyGuideList
      ]
    : undefined;

export const hasVerifyGuide = (post?: GuidePost | null) => !!guideOf(post);

// the open post; it stays set while the dialog animates out
export const useVerifyGuideStore = create<{ post: GuidePost | null; open: boolean }>(
  () => ({ post: null, open: false })
);

export const showVerifyGuide = (post: GuidePost) =>
  useVerifyGuideStore.setState({ post, open: true });

export const closeVerifyGuide = () =>
  useVerifyGuideStore.setState({ open: false });
