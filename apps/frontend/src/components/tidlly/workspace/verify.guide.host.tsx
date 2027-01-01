'use client';

// Draws the verify guide (verify.guide.tsx) for the whole app, and reminds:
// when the app opens, a post that failed in the last REMIND_DAYS days with a
// guide opens it once for that app visit (sessionStorage, so once per tab),
// while the post is still failed and until the person picks "Don't remind me"
// (localStorage). The recent posts are asked for once per visit. Mounted in
// the app layout, not over the first-billing screen.
import React, { FC, useCallback, useEffect, useState } from 'react';
import useSWR from 'swr';
import dayjs from 'dayjs';
import { orderBy } from 'lodash';
import { useSearchParams } from 'next/navigation';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { expandPosts } from '@gitroom/helpers/utils/posts.list.minify';
import {
  useTodayActions,
  useTodayIntegrations,
} from '@gitroom/frontend/components/tidlly/today/today.hooks';
import {
  closeVerifyGuide,
  GuidePost,
  guideOf,
  hasVerifyGuide,
  showVerifyGuide,
  useVerifyGuideStore,
} from '@gitroom/frontend/components/tidlly/workspace/verify.guide';

const REMIND_DAYS = 3;
const CHECKED = 'tdw-verify-guide-checked';
const muted = (id: string) => `tdw-verify-guide-muted:${id}`;

const read = (storage: () => Storage, key: string) => {
  try {
    return storage().getItem(key);
  } catch (e) {
    return null;
  }
};
const write = (storage: () => Storage, key: string) => {
  try {
    storage().setItem(key, '1');
  } catch (e) {
    /* private mode: the reminder just shows again */
  }
};

// The failed posts of the last days, once per app visit
const useRecentFailedPosts = (enabled: boolean) => {
  const fetch = useFetch();
  const load = useCallback(async () => {
    const params = new URLSearchParams({
      display: 'week',
      customer: '',
      startDate: dayjs.utc().subtract(REMIND_DAYS, 'day').format(),
      endDate: dayjs.utc().add(1, 'hour').format(),
    }).toString();
    const data = await (await fetch(`/posts?${params}`)).json();
    return (expandPosts(data)?.posts || []) as GuidePost[];
  }, []);
  return useSWR(enabled ? 'verify-guide-recent' : null, load, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    revalidateIfStale: false,
  });
};

export const VerifyGuideHost: FC = () => {
  const { post, open } = useVerifyGuideStore();
  const searchParams = useSearchParams();
  const { integrations } = useTodayIntegrations();
  const { reconnect } = useTodayActions(integrations, () => {});
  // a connect or the onboarding in progress comes first
  const busy = !!searchParams.get('added') || !!searchParams.get('onboarding');
  const [check] = useState(() => !read(() => sessionStorage, CHECKED));
  const { data } = useRecentFailedPosts(check && !busy);

  useEffect(() => {
    if (!data) return;
    write(() => sessionStorage, CHECKED);
    // the latest such failure
    const due = orderBy(data, ['publishDate'], ['desc']).find(
      (p) => hasVerifyGuide(p) && p.id && !read(() => localStorage, muted(p.id))
    );
    if (due) showVerifyGuide(due);
  }, [data]);

  const Guide = guideOf(post);
  if (!Guide || !post) return null;
  const integration = integrations.find((i) => i.id === post.integration?.id);
  return (
    <Guide
      open={open}
      onClose={closeVerifyGuide}
      name={post.integration?.name || integration?.name || ''}
      onReconnect={
        integration
          ? () => {
              closeVerifyGuide();
              reconnect(integration)();
            }
          : undefined
      }
      onMute={
        post.id
          ? () => {
              write(() => localStorage, muted(post.id!));
              closeVerifyGuide();
            }
          : undefined
      }
    />
  );
};
