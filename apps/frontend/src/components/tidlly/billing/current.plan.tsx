'use client';

// The current plan at the top of Billing for a subscribed workspace: its
// name, state and price, the actions on it, and what it uses against its
// limits (channels, team members) beside the next payment. AI credits have
// their own card (ai.credits.tsx). Posts this month have no count: the app
// has no read of the month's count (only the server's check before a post is
// saved), and every plan has unlimited posts.
import React, { FC, ReactNode, useCallback, useId } from 'react';
import useSWR from 'swr';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { PublicPlan } from '@gitroom/frontend/components/tidlly/instance/instance.settings';
import {
  cx,
  Icon,
  Pill,
  RollingNumber,
  Skeleton,
} from '@gitroom/frontend/components/tidlly/ui';
import { useIntegrationList } from '@gitroom/frontend/components/launches/helpers/use.integration.list';
import { newDayjs } from '@gitroom/frontend/components/layout/set.timezone';
import {
  BillingPeriod,
  formatUsd,
  PriceAmount,
} from '@gitroom/frontend/components/tidlly/billing/pricing';
import { planPrice } from '@gitroom/frontend/components/tidlly/billing/plans.view';
import { useWorkspaceAllowance } from '@gitroom/frontend/components/tidlly/shell/workspace.create';

const useJson = () => {
  const fetch = useFetch();
  return useCallback(async (path: string) => {
    const res = await fetch(path);
    if (!res.ok) {
      throw new Error(path);
    }
    return res.json();
  }, []);
};

// The launches screen's hook: '/integrations/list' is cached as the array of
// channels, so a second fetcher on that key must not store another shape
const useChannelsUsed = () => {
  const { data, isLoading } = useIntegrationList();
  return isLoading
    ? undefined
    : ((data || []) as { disabled?: boolean }[]).filter((i) => !i.disabled)
        .length;
};

// Only for plans with a team: without one the server refuses the list (402),
// which would open the upgrade paywall over Billing
const useTeamUsed = (enabled: boolean) => {
  const load = useJson();
  const { data } = useSWR(enabled ? '/settings/team' : null, load, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  });
  return data
    ? ((data.users || []) as { role: string }[]).filter(
        (u) => u.role !== 'SUPERADMIN'
      ).length
    : undefined;
};

// When the provider charges next (the trial's end while trialing), in unix
// seconds; null for a plan the provider doesn't bill (granted by an admin)
const useRenewal = () => {
  const load = useJson();
  return useSWR<{ renewsAt: number | null; trialing: boolean }>(
    '/billing/renewal',
    load,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
};

// One figure under the plan (and on the AI credits card): a label, the
// number (with its limit), an optional bar and a line under it
export const PlanStat: FC<{
  label: ReactNode;
  loading?: boolean;
  value: ReactNode;
  // used and limit draw the bar; a limit under 0 is unlimited (no bar)
  used?: number;
  limit?: number;
  caption?: ReactNode;
}> = ({ label, loading, value, used, limit, caption }) => {
  const labelId = useId();
  const bar = used !== undefined && limit !== undefined && limit > 0;
  const pct = bar ? Math.min(100, (used / limit) * 100) : 0;
  return (
    <div
      className={cx(
        'pz-usage tdw-sub-stat',
        pct >= 100 ? 'is-over' : pct >= 80 ? 'is-near' : ''
      )}
    >
      <dt id={labelId} className="tdw-sub-stat-label">
        {label}
      </dt>
      {loading ? (
        <dd className="tdw-sub-stat-body">
          <Skeleton width={96} height={26} />
          <Skeleton height={6} radius={999} />
        </dd>
      ) : (
        <dd className="tdw-sub-stat-body">
          <span className="tdw-sub-stat-value">{value}</span>
          {bar ? (
            <span
              className="pz-usage-bar tdw-sub-stat-bar"
              role="progressbar"
              aria-labelledby={labelId}
              aria-valuenow={used}
              aria-valuemin={0}
              aria-valuemax={limit}
            >
              <span
                className="pz-usage-fill"
                style={{ ['--pct' as string]: `${Math.max(pct, 2)}%` }}
              />
            </span>
          ) : null}
          {caption ? (
            <span className="tdw-sub-stat-caption">{caption}</span>
          ) : null}
        </dd>
      )}
    </div>
  );
};

export const CurrentPlanSummary: FC<{
  plan: PublicPlan;
  // the subscription's own period
  period: BillingPeriod;
  // what the subscription really pays a month (a locked founder price)
  amount?: number;
  status: { label: ReactNode; tone: 'ok' | 'warn' | 'bad' | 'brand' };
  // when a cancelled plan stops (the subscription's cancelAt)
  endsAt?: string | Date | null;
  actions: ReactNode;
  // under the figures, at the end (cancelling)
  footer?: ReactNode;
}> = ({ plan, period, amount, status, endsAt, actions, footer }) => {
  const t = useT();
  const ownChannels = useChannelsUsed();
  const team = useTeamUsed(plan.teamMembers !== 0);
  // a plan that covers more workspaces shares its channels between them
  const { data: allowance } = useWorkspaceAllowance();
  const channels = allowance ? allowance.channelsUsed : ownChannels;
  const workspaces = allowance && allowance.limit !== 1 ? allowance : null;
  const { data: renewal, error: renewalError } = useRenewal();

  const monthly = amount ?? planPrice(plan, period);
  const listMonthly =
    period === 'YEARLY'
      ? plan.listYearlyPriceUsd / 12
      : plan.listMonthlyPriceUsd;
  // only a price the subscription really pays can be a locked founder price
  const founder = amount !== undefined && amount < listMonthly - 0.005;
  const date = (d: string | number | Date) =>
    newDayjs(d).local().format('D MMM YYYY');

  // the third figure: when the plan ends, or when the next payment is
  const next = endsAt
    ? {
        label: t('tdw_plan_ends', 'Plan ends'),
        value: date(endsAt),
        caption: t('tdw_no_more_payments', 'No more payments'),
      }
    : renewal?.renewsAt
    ? {
        label: renewal.trialing
          ? t('tdw_trial_ends', 'Trial ends')
          : t('tdw_next_payment', 'Next payment'),
        value: date(renewal.renewsAt * 1000),
        // the date only: what is charged can differ from the price (a coupon,
        // credit left from a yearly plan)
        caption: renewal.trialing
          ? t('tdw_trial_first_payment', 'Your first payment is that day')
          : period === 'YEARLY'
          ? t('tdw_renews_yearly', 'Renews every year')
          : t('tdw_renews_monthly', 'Renews every month'),
      }
    : null;
  const nextLoading = !endsAt && !renewal && !renewalError;

  return (
    <section className="tdw-sub" aria-labelledby="tdw-sub-name">
      <div className="tdw-sub-head">
        <div className="tdw-sub-id">
          <span className="tdw-sub-caption">
            {t('tdw_your_plan', 'Your plan')}
          </span>
          <div className="tdw-sub-name-row">
            <h2 id="tdw-sub-name" className="tdw-sub-name">
              {plan.name}
            </h2>
            <Pill tone={status.tone}>{status.label}</Pill>
          </div>
          <p className="tdw-sub-price">
            <PriceAmount className="tdw-sub-amount" value={monthly} />
            <span className="tdw-sub-per">{t('tdw_per_month', '/ month')}</span>
          </p>
          <p className="tdw-sub-bill">
            {founder ? (
              <span className="tdw-sub-founder">
                <Icon name="star" size={14} />
                {t(
                  'tdw_founder_price_locked',
                  'Founder price · locked while you stay subscribed'
                )}
              </span>
            ) : period === 'YEARLY' ? (
              t('tdw_billed_yearly', 'Billed {{amount}} yearly', {
                amount: formatUsd(monthly * 12),
              })
            ) : (
              t('tdw_billed_monthly', 'Billed monthly')
            )}
          </p>
        </div>
        <div className="tdw-sub-actions">{actions}</div>
      </div>
      <dl className="tdw-sub-stats">
        <PlanStat
          label={t('tdw_channels', 'Channels')}
          loading={channels === undefined}
          used={channels}
          limit={plan.channels}
          value={
            <>
              <RollingNumber value={channels || 0} rollIn />
              <span className="tdw-sub-stat-of">
                {plan.channels < 0
                  ? t('tdw_no_limit', 'No limit')
                  : t('tdw_usage_of', 'of {{n}}', { n: plan.channels })}
              </span>
            </>
          }
          caption={
            plan.channels > 0 && channels !== undefined
              ? t('tdw_n_left', '{{n}} left', {
                  n: Math.max(0, plan.channels - channels),
                })
              : undefined
          }
        />
        <PlanStat
          label={t('tdw_cmp_team', 'Team members')}
          loading={plan.teamMembers !== 0 && team === undefined}
          used={team}
          limit={plan.teamMembers}
          value={
            plan.teamMembers === 0 ? (
              <span className="tdw-sub-stat-of">
                {t('tdw_just_you', 'Just you')}
              </span>
            ) : (
              <>
                <RollingNumber value={team || 0} rollIn />
                <span className="tdw-sub-stat-of">
                  {plan.teamMembers < 0
                    ? t('tdw_no_limit', 'No limit')
                    : t('tdw_usage_of', 'of {{n}}', { n: plan.teamMembers })}
                </span>
              </>
            )
          }
          caption={
            plan.teamMembers === 0
              ? t('tdw_team_on_higher_plan', 'Invite a team on a higher plan')
              : t('tdw_besides_you', 'Besides you')
          }
        />
        {workspaces ? (
          <PlanStat
            label={t('tdw_workspaces', 'Workspaces')}
            used={workspaces.used}
            limit={workspaces.limit}
            value={
              <>
                <RollingNumber value={workspaces.used} rollIn />
                <span className="tdw-sub-stat-of">
                  {workspaces.limit < 0
                    ? t('tdw_no_limit', 'No limit')
                    : t('tdw_usage_of', 'of {{n}}', { n: workspaces.limit })}
                </span>
              </>
            }
            caption={t(
              'tdw_workspaces_share_plan',
              'They share this plan’s channels and AI credits'
            )}
          />
        ) : null}
        {next || nextLoading ? (
          <PlanStat
            label={next?.label || t('tdw_next_payment', 'Next payment')}
            loading={nextLoading}
            value={<span className="tdw-sub-stat-date">{next?.value}</span>}
            caption={next?.caption}
          />
        ) : null}
      </dl>
      {footer ? <div className="tdw-sub-foot">{footer}</div> : null}
    </section>
  );
};
