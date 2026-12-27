'use client';

// "Change plan" on Billing for a subscribed workspace: the page switches from
// the plan summary to the plan cards (with the Monthly / Yearly switch) and
// back. The plan in use is ringed, and no other plan is pushed. What each
// card's action does stays in MainBillingComponent (planAction).
import React, { FC, ReactNode, useEffect, useRef } from 'react';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { PublicPlan } from '@gitroom/frontend/components/tidlly/instance/instance.settings';
import { Button } from '@gitroom/frontend/components/tidlly/ui';
import {
  BillingPeriod,
  PeriodToggle,
} from '@gitroom/frontend/components/tidlly/billing/pricing';
import { PlanCard } from '@gitroom/frontend/components/tidlly/billing/plans.view';

export const ChangePlanView: FC<{
  // back to the plan summary (none when the plans are the page)
  onBack?: () => void;
  plans: PublicPlan[];
  // the limits each card compares, in this order
  rows: string[];
  period: BillingPeriod;
  onPeriod: (period: BillingPeriod) => void;
  currentTier?: string;
  // what the subscription really pays a month, while its period is shown
  currentAmount?: number;
  // shown under the switch (switching a yearly plan to monthly)
  banner?: ReactNode;
  action: (plan: PublicPlan) => ReactNode;
  note: (plan: PublicPlan) => ReactNode;
}> = ({
  onBack,
  plans,
  rows,
  period,
  onPeriod,
  currentTier,
  currentAmount,
  banner,
  action,
  note,
}) => {
  const t = useT();
  const heading = useRef<HTMLHeadingElement>(null);
  // opened from the summary: the focus (and the scroll) go to its title
  useEffect(() => {
    if (onBack) {
      heading.current?.focus();
    }
  }, []);
  return (
    <section
      id="tdw-plans"
      className="tdw-plans-change"
      aria-labelledby="tdw-plans-title"
    >
      <header className="tdw-plans-change-head">
        <div className="tdw-plans-change-titles">
          {onBack ? (
            <Button
              variant="ghost"
              size="sm"
              icon="arrow-left"
              className="tdw-plans-back"
              onClick={onBack}
            >
              {t('tdw_back_to_plan', 'Back to your plan')}
            </Button>
          ) : null}
          <h2
            id="tdw-plans-title"
            ref={heading}
            tabIndex={-1}
            className="tdw-plans-change-title"
          >
            {t('tdw_change_plan', 'Change plan')}
          </h2>
          <p className="tdw-plans-change-lead">
            {t(
              'tdw_change_plan_lead',
              'Switch plan or billing period at any time. The difference is prorated.'
            )}
          </p>
        </div>
        <PeriodToggle
          value={period}
          onChange={onPeriod}
          save={plans[0]?.yearlyDiscountPercent ?? 0}
        />
      </header>
      {banner}
      <div className="tdw-plan-row" data-count={plans.length}>
        {plans.map((plan) => {
          const current = plan.tier === currentTier;
          return (
            <PlanCard
              key={plan.key}
              // the plan in use leads here, not the most popular one
              plan={{ ...plan, mostPopular: false }}
              period={period}
              rows={rows}
              current={current}
              amount={current ? currentAmount : undefined}
              cta={action(plan)}
              note={note(plan)}
            />
          );
        })}
      </div>
    </section>
  );
};
