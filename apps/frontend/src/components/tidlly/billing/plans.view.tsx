'use client';

// The plan pieces shared by the plan step (FREE workspaces), Billing and the
// admin plan preview: feature texts, the founder line and the plan card. Plans and their generated feature lists come from GET
// /instance/settings.
import React, { FC, ReactNode } from 'react';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import {
  PublicPlan,
  useTidllyPricing,
} from '@gitroom/frontend/components/tidlly/instance/instance.settings';
import { cx, Icon } from '@gitroom/frontend/components/tidlly/ui';
import {
  BillingPeriod,
  formatUsd,
  PriceAmount,
} from '@gitroom/frontend/components/tidlly/billing/pricing';

type FeatureItem = PublicPlan['featureItems'][number];

// Rows that carry a number differ between plans; the others are in every plan
const hasNumber = (item: FeatureItem) => item.value !== undefined;

export const usePlanFeatureText = () => {
  const t = useT();
  return (item: FeatureItem, fallback?: string) => {
    const n = item.value ?? 0;
    const unlimited = n < 0;
    switch (item.key) {
      case 'channels':
        return unlimited
          ? t('tdw_plan_feature_channels_unlimited', 'Unlimited channels')
          : t('tdw_plan_feature_channels', '{{n}} channels', { n });
      case 'posts':
        return unlimited
          ? t('tdw_plan_feature_posts_unlimited', 'Unlimited posts per month')
          : t('tdw_plan_feature_posts', '{{n}} posts per month', { n });
      case 'team':
        return unlimited
          ? t('tdw_plan_feature_team_unlimited', 'Unlimited team members')
          : t('tdw_plan_feature_team', '{{n}} team members', { n });
      // Plan.workspaces: workspaces sharing the plan, counting the first
      case 'workspaces':
        return unlimited
          ? t('tdw_plan_feature_workspaces_unlimited', 'Unlimited workspaces')
          : n === 1
          ? t('tdw_plan_feature_workspace_one', '1 workspace')
          : t('tdw_plan_feature_workspaces', '{{n}} workspaces', { n });
      case 'ai_writing':
        return t(
          'tdw_plan_feature_ai_writing',
          'AI auto-complete and copilots'
        );
      // Plan.aiCredits: credits for writing, the agent and images
      case 'ai_images':
        return unlimited
          ? t(
              'tdw_plan_feature_ai_credits_unlimited',
              'Unlimited AI credits per month'
            )
          : t('tdw_plan_feature_ai_credits', '{{n}} AI credits per month', {
              n,
            });
      case 'autopost':
        return t('tdw_plan_feature_autopost', 'RSS auto-post');
      case 'public_api':
        return t(
          'tdw_plan_feature_public_api',
          'Public API, MCP and AI agents'
        );
      case 'webhooks':
        return unlimited
          ? t('tdw_plan_feature_webhooks_unlimited', 'Unlimited webhooks')
          : t('tdw_plan_feature_webhooks', '{{n}} webhooks', { n });
      default:
        return fallback || item.key;
    }
  };
};

// Shown on a plan card and in the checkout summary: the plan's own rows
export const PlanFeatureList: FC<{ plan: PublicPlan; all?: boolean }> = ({
  plan,
  all,
}) => {
  const text = usePlanFeatureText();
  const items = all ? plan.featureItems : plan.featureItems.filter(hasNumber);
  return (
    <ul className="tdw-plan-features">
      {items.map((item) => (
        <li key={item.key}>
          <Icon name="check" size={16} />
          <span>{text(item)}</span>
        </li>
      ))}
      {plan.extraFeatures.map((f) => (
        <li key={f}>
          <Icon name="check" size={16} />
          <span>{f}</span>
        </li>
      ))}
    </ul>
  );
};

export const planPrice = (plan: PublicPlan, period: BillingPeriod) =>
  period === 'YEARLY' ? plan.yearlyPriceUsd / 12 : plan.monthlyPriceUsd;

// While checkout charges a plan's founder price: says so, and that it stays
// while subscribed. The regular price that follows the offer isn't shown for
// now (it will be set later).
export const FounderNote: FC<{
  plan: PublicPlan;
  compact?: boolean;
  // Inside a <label> (the plan cards) only phrasing content is allowed
  inline?: boolean;
}> = ({ plan, compact, inline }) => {
  const t = useT();
  const { founder } = useTidllyPricing();
  if (!plan.founderPrice || !founder?.open) {
    return null;
  }
  const Tag = inline ? 'span' : 'div';
  return (
    <Tag className={cx('tdw-founder', compact && 'is-compact')}>
      <span className="tdw-founder-tag">
        <Icon name="star" size={14} />
        {compact
          ? t('tdw_founder_price', 'Founder price')
          : t(
              'tdw_founder_price_locked',
              'Founder price · locked while you stay subscribed'
            )}
      </span>
    </Tag>
  );
};

export const PlanCard: FC<{
  plan: PublicPlan;
  period: BillingPeriod;
  rows: string[];
  current?: boolean;
  // The current plan's state ("Trial", "Payment failed"…) in place of "Your plan"
  flag?: ReactNode;
  // What the subscription really pays a month (a locked founder price)
  amount?: number;
  cta: ReactNode;
  note?: ReactNode;
}> = ({ plan, period, rows, current, flag, amount, cta, note }) => {
  const t = useT();
  const text = usePlanFeatureText();
  const yearlySaving = plan.monthlyPriceUsd * 12 - plan.yearlyPriceUsd;
  return (
    <section
      className={cx(
        'tdw-plan',
        plan.mostPopular && 'is-featured',
        current && 'is-current'
      )}
      aria-label={plan.name}
    >
      <div className="tdw-plan-top">
        <h3 className="tdw-plan-name">{plan.name}</h3>
        {current ? (
          <span className="tdw-plan-flag is-current">
            {flag || t('tdw_your_plan', 'Your plan')}
          </span>
        ) : plan.mostPopular ? (
          <span className="tdw-plan-flag">
            {t('tdw_most_popular', 'Most popular')}
          </span>
        ) : null}
      </div>
      {plan.description ? (
        <p className="tdw-plan-for">{plan.description}</p>
      ) : null}
      <div className="tdw-plan-price">
        <PriceAmount
          className="tdw-plan-amount"
          value={amount ?? planPrice(plan, period)}
        />
        <span className="tdw-plan-per">{t('tdw_per_month', '/ month')}</span>
      </div>
      {/* the offer is for new subscriptions: the current plan keeps its price */}
      {current ? null : <FounderNote plan={plan} />}
      {/* a locked price has no list-price line to compare with */}
      <p className="tdw-plan-bill" hidden={amount !== undefined}>
        {period === 'YEARLY'
          ? yearlySaving > 0
            ? t(
                'tdw_billed_yearly_save',
                'Billed {{amount}} yearly · save {{save}}',
                {
                  amount: formatUsd(plan.yearlyPriceUsd),
                  save: formatUsd(yearlySaving),
                }
              )
            : t('tdw_billed_yearly', 'Billed {{amount}} yearly', {
                amount: formatUsd(plan.yearlyPriceUsd),
              })
          : t('tdw_billed_monthly', 'Billed monthly')}
      </p>
      <div className="tdw-plan-cta">{cta}</div>
      {note ? <div className="tdw-plan-note">{note}</div> : null}
      <ul className="tdw-plan-features">
        {rows.map((key) => {
          // a plan that doesn't list workspaces covers one
          const item =
            plan.featureItems.find((i) => i.key === key) ||
            (key === 'workspaces' ? { key, value: 1 } : undefined);
          return item ? (
            <li key={key}>
              <Icon name="check" size={16} />
              <span>{text(item)}</span>
            </li>
          ) : (
            <li key={key} className="is-off">
              <Icon name="minus" size={16} />
              <span>
                {key === 'team'
                  ? t('tdw_plan_feature_team_none', 'No team members')
                  : t('tdw_not_included', 'Not included')}
              </span>
            </li>
          );
        })}
        {plan.extraFeatures.map((f) => (
          <li key={f}>
            <Icon name="check" size={16} />
            <span>{f}</span>
          </li>
        ))}
      </ul>
    </section>
  );
};
