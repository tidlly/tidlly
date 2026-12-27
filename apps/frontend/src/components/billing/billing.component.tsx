'use client';

import { useCallback, useEffect } from 'react';
import useSWR from 'swr';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { MainBillingComponent } from './main.billing.component';
import { BillingSkeleton } from '@gitroom/frontend/components/tidlly/billing/billing.skeleton';
import { ParentPlanBilling } from '@gitroom/frontend/components/tidlly/billing/parent.plan';
import { useOrganizations } from '@gitroom/frontend/components/tidlly/shell/sidebar';
import { useUser } from '@gitroom/frontend/components/layout/user.context';
export const BillingComponent = () => {
  const fetch = useFetch();
  const user = useUser();
  // Tidlly: a workspace created from another one runs on that one's plan
  const { data: organizations, error: organizationsError } =
    useOrganizations();
  const list: { id: string; name: string; parentId?: string | null }[] =
    Array.isArray(organizations) ? organizations : [];
  const parentId = list.find((o) => o.id === user?.orgId)?.parentId;
  const load = useCallback(async (path: string) => {
    return await (await fetch(path)).json();
  }, []);
  const { isLoading: isLoadingTier, data: tiers } = useSWR(
    '/user/subscription/tiers',
    load
  );
  const { isLoading: isLoadingSubscription, data: subscription } = useSWR(
    '/user/subscription',
    load
  );
  if (
    isLoadingSubscription ||
    isLoadingTier ||
    (!organizations && !organizationsError)
  ) {
    return <BillingSkeleton />;
  }
  if (parentId) {
    const parent = list.find((o) => o.id === parentId);
    return (
      <ParentPlanBilling
        parent={parent ? { id: parent.id, name: parent.name } : undefined}
        paused={!!user?.workspacePaused}
      />
    );
  }
  return <MainBillingComponent sub={subscription?.subscription} />;
};
