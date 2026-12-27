'use client';

import {
  createContext,
  FC,
  ReactNode,
  useContext,
  useEffect,
  useRef,
} from 'react';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useTranslationSettings } from '@gitroom/react/translation/get.transation.service.client';
import { User } from '@prisma/client';
import {
  pricing,
  PricingInnerInterface,
} from '@gitroom/nestjs-libraries/database/prisma/subscriptions/pricing';
import { useTidllyPricing } from '@gitroom/frontend/components/tidlly/instance/instance.settings';
export const UserContext = createContext<
  | undefined
  | (User & {
      orgId: string;
      orgName: string;
      tier: PricingInnerInterface;
      publicApi: string;
      role: 'USER' | 'ADMIN' | 'SUPERADMIN';
      totalChannels: number;
      isLifetime?: boolean;
      impersonate: boolean;
      allowTrial: boolean;
      isTrailing: boolean;
      // Stripe's status (past_due: the last renewal failed) and trial end
      subscriptionStatus?: string | null;
      trialEndsAt?: string | null;
      streakSince: string | null;
      // Super admin acting as themselves: no paywall or plan gates
      billingExempt?: boolean;
    } & TidllyAccess)
>(undefined);

// Tidlly free launch (GET /user/self, additive)
export interface TidllyAccess {
  // a workspace created from another one runs on that one's plan (null: its
  // own), and is paused while the plan doesn't cover it
  parentWorkspaceId?: string | null;
  workspacePaused?: boolean;
  // Stripe keys set and payments switched on in /admin
  paymentsEnabled?: boolean;
  // created before the free plan started: full access, no plan needed
  earlyAccess?: boolean;
  // the free plan's limits while it applies to this workspace
  freePlan?: {
    channels: number;
    members: number;
    aiCredits: number;
    postsPerMonth: number;
  } | null;
  // in-app AI (copilot, agent, generators) can be used
  aiAvailable?: boolean;
  waitlisted?: boolean;
  // 1 = next in line
  waitlistPosition?: number | null;
}
export const ContextWrapper: FC<{
  user: User & {
    orgId: string;
    tier: 'FREE' | 'STANDARD' | 'PRO' | 'ULTIMATE' | 'TEAM';
    role: 'USER' | 'ADMIN' | 'SUPERADMIN';
    publicApi: string;
    totalChannels: number;
    billingExempt?: boolean;
    impersonate?: boolean;
  } & TidllyAccess;
  children: ReactNode;
}> = ({ user, children }) => {
  // Tidlly: plan limits set in /admin overlay the static pricing map
  const { pricing: plans } = useTidllyPricing();
  // Tidlly: the app language is kept on the user, so emails speak it
  const fetch = useFetch();
  const settings = useTranslationSettings();
  const savedLanguage = useRef(user?.language);
  useEffect(() => {
    // (impersonating: the backend leaves the customer's language alone too)
    if (!user?.id || user.impersonate) {
      return;
    }
    const save = (language?: string) => {
      if (!language || language === savedLanguage.current) {
        return;
      }
      savedLanguage.current = language;
      fetch('/user/language', {
        method: 'POST',
        body: JSON.stringify({ language }),
      }).catch(() => {});
    };
    save(settings.resolvedLanguage);
    settings.on('languageChanged', save);
    return () => {
      settings.off('languageChanged', save);
    };
  }, [user?.id]);
  // A super admin on a workspace without a plan gets the top tier's gates
  // (the real tier still drives /billing, which reads the subscription)
  const tier =
    user?.billingExempt && user.tier === 'FREE' ? 'ULTIMATE' : user?.tier;
  const values = user
    ? {
        ...user,
        tier: plans[tier] || pricing[tier],
      }
    : ({} as any);
  return <UserContext.Provider value={values}>{children}</UserContext.Provider>;
};
export const useUser = () => useContext(UserContext);
