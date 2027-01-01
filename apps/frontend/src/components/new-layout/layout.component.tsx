'use client';

import React, { ReactNode, useCallback, useEffect, useRef } from 'react';
import { tidllyFont as jakartaSans } from '@gitroom/frontend/app/fonts';
import {
  SidebarGlide,
  SidebarHeader,
  useOrganizations,
  useSidebarCollapsed,
} from '@gitroom/frontend/components/tidlly/shell/sidebar';
import { AccountMenu } from '@gitroom/frontend/components/tidlly/shell/account.menu';
import { MobileDock } from '@gitroom/frontend/components/tidlly/shell/dock';
import { usePhoneLayout } from '@gitroom/frontend/components/tidlly/sheet/tidlly.sheet';
import {
  SidebarChannels,
  SidebarCreatePost,
} from '@gitroom/frontend/components/tidlly/shell/sidebar.channels';

import clsx from 'clsx';
import {
  useCopilotConnection,
  useFetch,
} from '@gitroom/helpers/utils/custom.fetch';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import useSWR from 'swr';
import { CheckPayment } from '@gitroom/frontend/components/layout/check.payment';
import { ToolTip } from '@gitroom/frontend/components/layout/top.tip';
import { ShowMediaBoxModal } from '@gitroom/frontend/components/media/media.component';
import { ShowLinkedinCompany } from '@gitroom/frontend/components/launches/helpers/linkedin.component';
import { MediaSettingsLayout } from '@gitroom/frontend/components/launches/helpers/media.settings.component';
import { Toaster } from '@gitroom/react/toaster/toaster';
import { ShowPostSelector } from '@gitroom/frontend/components/post-url-selector/post.url.selector';
import { NewSubscription } from '@gitroom/frontend/components/layout/new.subscription';
import { Support } from '@gitroom/frontend/components/layout/support';
import { ContinueProvider } from '@gitroom/frontend/components/layout/continue.provider';
import { VerifyGuideHost } from '@gitroom/frontend/components/tidlly/workspace/verify.guide.host';
import { ContextWrapper } from '@gitroom/frontend/components/layout/user.context';
import { AiProvider } from '@gitroom/frontend/components/tidlly/instance/ai.guard';
import { MantineWrapper } from '@gitroom/react/helpers/mantine.wrapper';
import { Impersonate } from '@gitroom/frontend/components/layout/impersonate';
import { AnnouncementBanner } from '@gitroom/frontend/components/layout/announcement.banner';
import {
  isBareTopBar,
  Title,
} from '@gitroom/frontend/components/layout/title';
import { TrialBanner } from '@gitroom/frontend/components/tidlly/billing/trial.banner';
import { OfflineBanner } from '@gitroom/frontend/components/tidlly/shell/offline.banner';
import { PaywallModal } from '@gitroom/frontend/components/tidlly/billing/paywall.modal';
import { TopMenu } from '@gitroom/frontend/components/layout/top.menu';
import NotificationComponent from '@gitroom/frontend/components/notifications/notification.component';
import { StreakComponent } from '@gitroom/frontend/components/layout/streak.component';
import { UpgradeButton } from '@gitroom/frontend/components/tidlly/billing/upgrade.link';
import { InviteEarnButton } from '@gitroom/frontend/components/tidlly/referral/invite.earn.button';
import { PreConditionComponent } from '@gitroom/frontend/components/layout/pre-condition.component';
import {
  FirstBillingComponent,
  useFirstBilling,
} from '@gitroom/frontend/components/billing/first.billing.component';
import { Onboarding } from '@gitroom/frontend/components/onboarding/onboarding';
import { BootScreen } from '@gitroom/frontend/components/tidlly/shell/boot.screen';
import { WaitlistScreen } from '@gitroom/frontend/components/tidlly/shell/waitlist.screen';
import { TrialTracker } from '@gitroom/frontend/components/layout/gtm.component';
import { setSentryUser } from '@gitroom/react/sentry/initialize.sentry.client';
import { setPostHogUser } from '@gitroom/react/helpers/posthog';
import { useFeatureRouteGuard } from '@gitroom/frontend/components/tidlly/instance/instance.settings';


export const LayoutComponent = ({ children }: { children: ReactNode }) => {
  const fetch = useFetch();
  const copilotConnection = useCopilotConnection();

  const { backendUrl, billingEnabled, isGeneral } = useVariables();

  // The Sentry feedback button lives in the account menu (tidlly/shell/account.menu.tsx)
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const sidebar = useSidebarCollapsed();
  const phone = usePhoneLayout();
  // a page whose feature the admin switched off goes to Today
  useFeatureRouteGuard();
  const load = useCallback(async (path: string) => {
    return await (await fetch(path)).json();
  }, []);
  const { data: user, mutate } = useSWR('/user/self', load, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    revalidateIfStale: false,
    refreshWhenOffline: false,
    refreshWhenHidden: false,
  });

  // Tidlly free launch: a workspace let in from the waitlist while the app
  // is open goes straight into onboarding, which the waitlist skipped
  const router = useRouter();
  const wasWaitlisted = useRef(false);
  useEffect(() => {
    if (!user) {
      return;
    }
    if (user.waitlisted) {
      wasWaitlisted.current = true;
      return;
    }
    if (wasWaitlisted.current) {
      wasWaitlisted.current = false;
      router.replace('/launches?onboarding=true');
    }
  }, [user?.waitlisted]);

  useEffect(() => {
    setSentryUser(
      user ? { id: user.id, email: user.email, orgId: user.orgId } : null
    );
  }, [user]);

  // PostHog's person gets the current workspace's name, from the list the
  // sidebar's selector loads: once that list is in (or failed), so a load
  // updates the person once
  const { data: organizations, error: organizationsError } =
    useOrganizations();
  const organizationsSettled = !!organizations || !!organizationsError;
  const workspace: string | undefined = Array.isArray(organizations)
    ? organizations.find((org: { id: string }) => org.id === user?.orgId)?.name
    : undefined;
  useEffect(() => {
    if (organizationsSettled) {
      setPostHogUser(user, workspace);
    }
  }, [user, workspace, organizationsSettled]);

  // As upstream: a workspace without a plan sees the first billing screen in
  // place of the app; super admins never, and neither does a workspace on
  // the free plan (Tidlly: /user/self → freePlan)
  const needsPlan =
    !!user &&
    user.tier === 'FREE' &&
    !user.freePlan &&
    isGeneral &&
    billingEnabled &&
    !user.billingExempt &&
    // Tidlly: a workspace created from another one never buys a plan of its
    // own; Billing there leads to the workspace that pays
    !user.parentWorkspaceId;
  // ...and so does a new workspace right after sign-up while its free trial
  // runs without a card (until it pays or picks "Maybe later"), or while it
  // is on the free plan (until it pays or continues on Free)
  const firstBilling = useFirstBilling(
    billingEnabled && !user?.billingExempt && !user?.parentWorkspaceId
      ? user
      : undefined,
    needsPlan
  );

  if (!user || !firstBilling.ready) {
    return (
      <BootScreen
        variant={
          firstBilling.show || (billingEnabled && firstBilling.requested)
            ? 'billing'
            : 'app'
        }
      />
    );
  }

  // Tidlly free launch: a waitlisted workspace sees its place in line in
  // place of the app (the backend refuses everything else)
  if (user.waitlisted && !user.billingExempt) {
    return (
      <ContextWrapper user={user}>
        <MantineWrapper>
          {/* a super admin impersonating it can still leave */}
          {user.admin && user.impersonate ? <Impersonate /> : null}
          <WaitlistScreen position={user.waitlistPosition} />
        </MantineWrapper>
      </ContextWrapper>
    );
  }

  return (
    <ContextWrapper user={user}>
      <AiProvider
        {...copilotConnection}
        runtimeUrl={backendUrl + '/copilot/chat'}
        useSingleEndpoint={true}
        showDevConsole={false}
        enableInspector={false}
      >
        <MantineWrapper>
          <ToolTip />
          <Toaster />
          <TrialTracker />
          <CheckPayment check={searchParams.get('check') || ''} mutate={mutate}>
            <ShowMediaBoxModal />
            <ShowLinkedinCompany />
            <MediaSettingsLayout />
            <ShowPostSelector />
            <PreConditionComponent />
            <NewSubscription />
            <PaywallModal />
            <ContinueProvider />
            {/* the failed-post verify guide and its reminder, once the app shows */}
            {firstBilling.show ? null : <VerifyGuideHost />}
            {/* Upstream's onboarding modal (?onboarding=true), once the app shows */}
            {firstBilling.show ? null : <Onboarding />}
            <div
              className={clsx(
                'tdw-shell flex flex-col min-h-screen min-w-screen text-newTextColor p-[12px] mobile:p-[8px]',
                user?.admin && user?.impersonate && 'is-impersonating',
                jakartaSans.className
              )}
            >
              {/* Tidlly: the full admin bar while impersonating; otherwise the
                  admin tools are one pill in the top bar (here only when the
                  billing screen replaces the top bar) */}
              <div className="tdw-adminbar-slot">
                {user?.admin && (user?.impersonate || firstBilling.show) ? (
                  <Impersonate />
                ) : (
                  <div />
                )}
              </div>
              {firstBilling.show ? (
                <FirstBillingComponent
                  onDone={() => {
                    firstBilling.dismiss();
                    mutate();
                  }}
                />
              ) : (
                <>
                  <AnnouncementBanner />
                  <div className="flex-1 flex gap-[8px] mobile:gap-0">
                    <Support />
                    {/* phones: the bottom dock in place of the sidebar */}
                    {phone ? (
                      <MobileDock />
                    ) : (
                      <div
                        className={clsx(
                          'tdw-side flex flex-col bg-newBgColorInner rounded-[12px]',
                          sidebar.collapsed && 'is-collapsed'
                        )}
                      >
                        <div
                          id="left-menu"
                          className="tdw-side-inner fixed h-full flex flex-1 top-0"
                        >
                          <div className="tdw-side-body flex flex-col h-full gap-[32px] flex-1 py-[12px]">
                            <SidebarGlide collapsed={sidebar.collapsed} />
                            <SidebarHeader
                              collapsed={sidebar.collapsed}
                              onToggle={sidebar.toggle}
                            />
                            <SidebarCreatePost />
                            <TopMenu>
                              <SidebarChannels collapsed={sidebar.collapsed} />
                            </TopMenu>
                            <AccountMenu />
                          </div>
                        </div>
                      </div>
                    )}
                    <div className="tdw-main flex-1 min-w-0 flex flex-col gap-[8px]">
                      {/* the trial / payment-failed bar floats as its own rounded
                        card above the page card, like the sidebar beside it */}
                      <OfflineBanner />
                      {billingEnabled && <TrialBanner />}
                      <div className="flex-1 min-w-0 bg-newBgLineColor rounded-[12px] overflow-hidden flex flex-col gap-[1px] blurMe">
                        <div
                          className={clsx(
                            'tdw-topbar flex bg-newBgColorInner px-[20px] mobile:px-[12px] gap-[12px] items-center',
                            isBareTopBar(pathname)
                              ? 'is-bare h-[48px] mobile:h-[56px]'
                              : 'h-[68px] mobile:h-[56px]'
                          )}
                        >
                          <div className="tdw-topbar-title flex flex-1 min-w-0">
                            <Title />
                          </div>
                          <div className="tdw-topbar-actions flex items-center gap-[6px] text-textItemBlur">
                            {/* the admin tools pill only inside the admin console;
                              elsewhere the sidebar's Admin item leads there */}
                            {user?.admin &&
                            !user?.impersonate &&
                            /^\/admin(\/|$)/.test(pathname) ? (
                              <Impersonate />
                            ) : null}
                            <InviteEarnButton />
                            <UpgradeButton />
                            <StreakComponent />
                            <NotificationComponent />
                          </div>
                        </div>
                        <div className="flex flex-1 min-w-0 gap-[1px] mobile:flex-col">
                          {children}
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </CheckPayment>
        </MantineWrapper>
      </AiProvider>
    </ContextWrapper>
  );
};
