'use client';

// Client frame of the admin console. Provides what the customer LayoutComponent
// provides to its pages and the console uses (signed-in user, Mantine modals for
// upstream's language/logout dialogs, toasts, tooltips), the console's data
// cache (TanStack Query) and Radix's direction and tooltip providers, then the
// admin shell.
// No workspace chrome, billing gate or CopilotKit.
import React, { FC, ReactNode, useCallback, useState } from 'react';
import useSWR from 'swr';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Direction } from 'radix-ui';
import { TooltipProvider } from './ui/menus';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { ContextWrapper } from '@gitroom/frontend/components/layout/user.context';
import { MantineWrapper } from '@gitroom/react/helpers/mantine.wrapper';
import { Toaster } from '@gitroom/react/toaster/toaster';
import { ToolTip } from '@gitroom/frontend/components/layout/top.tip';
import { AdminShell } from './admin.shell';

const useSelf = () => {
  const fetch = useFetch();
  const load = useCallback(async (path: string) => {
    return await (await fetch(path)).json();
  }, []);
  // Same key and options as the customer layout, so both share the cache.
  return useSWR('/user/self', load, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    revalidateIfStale: false,
    refreshWhenOffline: false,
    refreshWhenHidden: false,
  });
};

export const AdminLayoutComponent: FC<{ children: ReactNode }> = ({
  children,
}) => {
  const { data: user } = useSelf();
  // The console's own data cache (admin.api.tsx). Like the SWR hooks it
  // replaced, it doesn't refetch when the tab gets focus back.
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { refetchOnWindowFocus: false, refetchOnReconnect: false, retry: 1 },
        },
      })
  );
  if (!user) return null;
  const dir = typeof document !== 'undefined' && document.documentElement.dir === 'rtl' ? 'rtl' : 'ltr';
  return (
    <ContextWrapper user={user}>
      <MantineWrapper>
        <QueryClientProvider client={queryClient}>
          {/* Radix menus and sheets follow the page's direction (Arabic) */}
          <Direction.Provider dir={dir}>
            <TooltipProvider delayDuration={300}>
              <ToolTip />
              <Toaster />
              <AdminShell>{children}</AdminShell>
            </TooltipProvider>
          </Direction.Provider>
        </QueryClientProvider>
      </MantineWrapper>
    </ContextWrapper>
  );
};
