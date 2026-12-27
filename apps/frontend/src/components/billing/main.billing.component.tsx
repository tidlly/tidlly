'use client';

import React, { FC, useCallback, useEffect, useState } from 'react';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { Subscription } from '@prisma/client';
import { useDebouncedCallback } from 'use-debounce';
import { useToaster } from '@gitroom/react/toaster/toaster';
import {
  PublicPlan,
  useInstanceSettings,
  useTidllyPricing,
} from '@gitroom/frontend/components/tidlly/instance/instance.settings';
import { FAQComponent } from '@gitroom/frontend/components/billing/faq.component';
import { useSWRConfig } from 'swr';
import { useUser } from '@gitroom/frontend/components/layout/user.context';
import { useRouter, useSearchParams } from 'next/navigation';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import { useFireEvents } from '@gitroom/helpers/utils/use.fire.events';
// Tidlly: presentation from the design system; the logic below is upstream's
import {
  Banner,
  Button,
  Icon,
  Spinner,
  TidllyScope,
} from '@gitroom/frontend/components/tidlly/ui';
import {
  BillingPeriod,
  formatUsd,
} from '@gitroom/frontend/components/tidlly/billing/pricing';
import { CurrentPlanSummary } from '@gitroom/frontend/components/tidlly/billing/current.plan';
import {
  isOnFreeTrial,
  isPaymentFailed,
  useTrialInfo,
} from '@gitroom/frontend/components/tidlly/billing/trial.banner';
import { useBillingDialogs } from '@gitroom/frontend/components/tidlly/billing/billing.dialogs';
import { ChangePlanView } from '@gitroom/frontend/components/tidlly/billing/change.plan';
import { PlanCheckout } from '@gitroom/frontend/components/billing/first.billing.component';
import { BillingSkeleton } from '@gitroom/frontend/components/tidlly/billing/billing.skeleton';
import {
  AiCreditsCard,
  BuyCreditsDrawer,
} from '@gitroom/frontend/components/tidlly/billing/ai.credits';
import { BillingHistory } from '@gitroom/frontend/components/tidlly/billing/billing.history';
import { useUtmUrl } from '@gitroom/helpers/utils/utm.saver';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { FinishTrial } from '@gitroom/frontend/components/billing/finish.trial';
import { newDayjs } from '@gitroom/frontend/components/layout/set.timezone';
import { useDubClickId } from '@gitroom/frontend/components/layout/dubAnalytics';
import { useMetaCookies } from '@gitroom/frontend/components/layout/facebook.component';

// What each plan card in "Change plan" compares at a glance, as on the plan
// step
const CARD_ROWS = ['channels', 'posts', 'team', 'workspaces', 'ai_images'];

type SubscriptionWithPlatform = Subscription & {
  platform?: 'web' | 'mobile';
};

export const Prorate: FC<{
  period: BillingPeriod;
  pack: string;
}> = (props) => {
  const { period, pack } = props;
  const t = useT();
  const fetch = useFetch();
  const [price, setPrice] = useState<number | false>(0);
  const [loading, setLoading] = useState(false);
  const calculatePrice = useDebouncedCallback(async () => {
    setLoading(true);
    setPrice(
      (
        await (
          await fetch('/billing/prorate', {
            method: 'POST',
            body: JSON.stringify({
              period,
              billing: pack,
            }),
          })
        ).json()
      ).price
    );
    setLoading(false);
  }, 500);
  useEffect(() => {
    setPrice(false);
    calculatePrice();
  }, [period, pack]);
  if (loading) {
    return (
      <>
        <Spinner size={14} label={t('tdw_calculating', 'Calculating')} />
        {t('tdw_calculating_pay_today', 'Calculating what you pay today…')}
      </>
    );
  }
  if (price === false) {
    return null;
  }
  return (
    <>
      {t('tdw_pay_today', 'Pay today')}{' '}
      <strong className="time">{formatUsd(price < 0 ? 0 : price)}</strong>
    </>
  );
};

export const MainBillingComponent: FC<{
  sub?: SubscriptionWithPlatform;
}> = (props) => {
  const { sub } = props;
  const { isGeneral } = useVariables();
  const { mutate } = useSWRConfig();
  const fetch = useFetch();
  const toast = useToaster();
  const user = useUser();
  const dub = useDubClickId();
  const { fbc, fbp } = useMetaCookies();
  const dialogs = useBillingDialogs();
  const events = useFireEvents();
  const router = useRouter();
  const utm = useUtmUrl();
  const t = useT();
  const { plans, planFor } = useTidllyPricing();
  // the plans come with the instance settings: wait for them, no flicker
  const { data: instance, error: instanceError } = useInstanceSettings();
  const { data: trialInfo, error: trialError } = useTrialInfo(
    isOnFreeTrial(user)
  );
  const queryParams = useSearchParams();
  const [finishTrial, setFinishTrial] = useState(
    !!queryParams.get('finishTrial')
  );

  const [subscription, setSubscription] = useState<
    SubscriptionWithPlatform | undefined
  >(sub);
  const [loading, setLoading] = useState<boolean>(false);
  // A subscription shows its own period; anyone else sees yearly first
  const [period, setPeriod] = useState<BillingPeriod>(sub?.period || 'YEARLY');
  // The plan being paid on this page: a workspace without a Stripe
  // subscription (e.g. a plan granted by an admin) pays through the same
  // one-page checkout as the first billing screen
  const [payTier, setPayTier] = useState<string | null>(null);
  // which card's button started the request, so only that one spins
  const [clicked, setClicked] = useState('');
  // /billing?credits=1 (from the AI credits paywall) opens the top-up drawer
  const [buyCredits, setBuyCredits] = useState(!!queryParams.get('credits'));
  useEffect(() => {
    setSubscription(sub);
    setPeriod(sub?.period || 'YEARLY');
  }, [sub]);
  // /billing?plan=TIER (from the upgrade paywall): the plans in view. On a
  // paid plan they open in the "Change plan" panel; the checkout of a
  // workspace without one scrolls to them.
  const preselect = queryParams.get('plan');
  const [changing, setChanging] = useState(!!preselect);
  // back to the plan summary: the subscription's own period again, and the
  // focus on the button that opened the plans
  const closePlans = useCallback(() => {
    setChanging(false);
    setPeriod(subscription?.period || 'YEARLY');
    requestAnimationFrame(() =>
      document.getElementById('tdw-change-plan')?.focus()
    );
  }, [subscription?.period]);
  useEffect(() => {
    if (!preselect || !plans.length) {
      return;
    }
    requestAnimationFrame(() =>
      document.getElementById('tdw-plans')?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'auto'
          : 'smooth',
        block: 'start',
      })
    );
  }, [preselect, plans.length]);

  // Card, invoices and receipts live in the Stripe customer portal
  const openPortal = useCallback(async () => {
    // Open the tab now (still inside the click) so it isn't blocked as a popup
    const tab = window.open('', '_blank');
    const { portal } = await (await fetch('/billing/portal')).json();
    if (portal && tab) {
      tab.location.href = portal;
    } else {
      tab?.close();
    }
  }, []);

  // In-app cancel (with reason and retention offer) and resume, both upstream's
  const toggleCancel = useCallback(
    async (resume: boolean) => {
      let feedback = '';
      // after a failed renewal, Stripe cancels at once instead of at the end
      // of the period (StripeService.setToCancel), so the dialog says so
      let unpaid = false;
      if (!resume) {
        const current = planFor(subscription?.subscriptionTier || '');
        unpaid = await fetch('/billing/renewal')
          .then((r) => r.json())
          .then((r) => !!r?.unpaid)
          .catch(() => false);
        if (
          !(await dialogs.confirm({
            title: t('tdw_cancel_subscription_q', 'Cancel your subscription?'),
            description: unpaid
              ? t(
                  'billing_cancel_unpaid_confirmation',
                  'Your last payment did not go through, so cancelling takes effect immediately: you will lose access to Tidlly as soon as you confirm, are you sure?'
                )
              : t(
                  'tdw_cancel_subscription_desc_plan',
                  'You keep {{name}} until the end of this billing period. After that the workspace has no plan.',
                  { name: current?.name || '' }
                ),
            confirmLabel: t('tdw_yes_cancel', 'Yes, cancel'),
            cancelLabel: t('tdw_billing_keep_plan', 'Keep my plan'),
            tone: 'destructive',
          }))
        ) {
          return;
        }
        const reason = await dialogs.askReason();
        if (reason === null) {
          return;
        }
        feedback = reason;
        const checkDiscount = await (
          await fetch('/billing/check-discount')
        ).json();
        if (
          checkDiscount.offerCoupon &&
          (await dialogs.offerDiscount()) !== 'cancel'
        ) {
          return;
        }
        events('cancel_subscription');
      }
      setLoading(true);
      const { cancel_at } = await (
        await fetch('/billing/cancel', {
          method: 'POST',
          body: JSON.stringify({ feedback }),
        })
      ).json();
      if (unpaid && cancel_at) {
        // the subscription is gone already: show the workspace without a plan
        mutate('/user/subscription');
        mutate('/user/self');
        toast.show(t('tdw_cancelled_now', 'Your subscription is cancelled.'));
        setLoading(false);
        return;
      }
      setSubscription((subs) => ({ ...subs!, cancelAt: cancel_at || null }));
      mutate('/billing/renewal');
      toast.show(
        cancel_at
          ? t('tdw_cancel_scheduled', 'Your plan ends on {{date}}.', {
              date: newDayjs(cancel_at).local().format('D MMM YYYY'),
            })
          : t('tdw_resumed', 'Your subscription continues.')
      );
      setLoading(false);
    },
    [subscription, planFor]
  );

  // Yearly to monthly (StripeService.subscribe, always_invoice): the period
  // starts today, the unused yearly time is credited to the Stripe customer
  // balance and pays the monthly invoices; nothing goes back to the card.
  // Only a paid yearly Stripe plan has unused time to credit: not a trial,
  // and not a plan granted by an admin (no Stripe status, goes to Checkout)
  const paidYearly =
    subscription?.period === 'YEARLY' &&
    subscription?.status === 'active' &&
    !isOnFreeTrial(user);
  const yearlyToMonthly = t(
    'tdw_yearly_to_monthly_credit',
    'Monthly billing starts today. Your unused yearly time becomes credit for your monthly bills and isn’t refunded to your card.'
  );

  // Switch plan or period on a live subscription: Stripe prorates
  const switchPlan = useCallback(
    async (tier: string) => {
      const target = planFor(tier);
      const current = planFor(subscription?.subscriptionTier || '');
      if (
        paidYearly &&
        period === 'MONTHLY' &&
        !(await dialogs.confirm({
          title: t('tdw_switch_monthly_q', 'Switch to monthly billing?'),
          description: yearlyToMonthly,
          confirmLabel: t('tdw_switch_monthly', 'Switch to monthly'),
        }))
      ) {
        return;
      }
      if (
        current &&
        target &&
        current.teamMembers !== 0 &&
        target.teamMembers === 0 &&
        !(await dialogs.confirm({
          title: t('tdw_change_plan_q', 'Change your plan?'),
          description: t(
            'tdw_team_removed',
            'Your team members will be removed from this workspace.'
          ),
          confirmLabel: t('tdw_yes_continue', 'Yes, continue'),
          tone: 'destructive',
        }))
      ) {
        return;
      }
      setLoading(true);
      const { portal, blocked, checkout } = await (
        await fetch('/billing/subscribe', {
          method: 'POST',
          body: JSON.stringify({
            period,
            utm,
            billing: tier,
            ...(dub ? { dub } : {}),
            ...(fbc ? { fbc } : {}),
            ...(fbp ? { fbp } : {}),
          }),
        })
      ).json();
      setLoading(false);
      if (blocked) {
        await dialogs.confirm({
          title: t('tdw_already_subscribed', 'Already subscribed'),
          description: t(
            'billing_other_account_subscribed',
            'Another account with this email already has an active subscription. Please log off and sign in to that account to manage your subscription.'
          ),
          confirmLabel: t('tdw_ok', 'OK'),
          alert: true,
        });
        return;
      }
      // A plan granted by an admin isn't paid through Stripe yet
      if (checkout) {
        setChanging(false);
        setPayTier(tier);
        return;
      }
      if (portal) {
        if (
          await dialogs.confirm({
            title: t('tdw_payment_method_required', 'Payment method required'),
            description: t(
              'tdw_could_not_charge',
              'We could not charge your card. Update your payment method to continue.'
            ),
            confirmLabel: t('tdw_update_card', 'Update card'),
          })
        ) {
          window.open(portal);
        }
        return;
      }
      setSubscription((subs) => ({
        ...subs!,
        subscriptionTier: tier as Subscription['subscriptionTier'],
        period,
        cancelAt: null,
        // the new price comes with the webhook; until then the plan's price
        priceCents: null,
      }));
      mutate('/user/self');
      mutate('/billing/invoices');
      mutate('/billing/renewal');
      setChanging(false);
      requestAnimationFrame(() =>
        document.getElementById('tdw-change-plan')?.focus()
      );
      toast.show(
        t('tdw_plan_changed', 'You’re now on {{name}}.', {
          name: target?.name || '',
        })
      );
    },
    [subscription, period, utm, dub, fbc, fbp, planFor, paidYearly]
  );

  if (user?.isLifetime) {
    router.replace('/');
    return null;
  }

  const faq = (
    <section className="tdw-billing-faq">
      <h2 className="tdw-section-title">{t('tdw_questions', 'Questions')}</h2>
      <FAQComponent />
    </section>
  );

  if (subscription?.platform && subscription.platform !== 'web') {
    return (
      <TidllyScope className="tdw-billing-page">
        <section className="pz-bill-card pz-bill-center">
          <span className="pz-retention-mark" aria-hidden="true">
            <Icon name="smartphone" size={20} />
          </span>
          <h2 className="title-2 m-0">
            {t('subscription_managed_by', 'Your subscription is managed by')}{' '}
            <span className="capitalize">{subscription.provider}</span>
          </h2>
          <p>
            {t(
              'subscription_manage_on_platform',
              'Please go to {{platform}} to manage it',
              { platform: subscription.platform }
            )}
          </p>
        </section>
        {faq}
      </TidllyScope>
    );
  }

  // Whether the trial has a card decides the layout: wait for it, no flicker
  if (
    (isOnFreeTrial(user) && !trialInfo && !trialError) ||
    (!!sub && !instance && !instanceError)
  ) {
    return <BillingSkeleton />;
  }

  const currentPlan = subscription
    ? planFor(subscription.subscriptionTier)
    : undefined;
  const samePeriod = subscription?.period === period;
  const failed = isPaymentFailed(subscription?.status);
  // The free trial without a card yet: every plan is chosen through the
  // same checkout as the first billing screen (it saves a card for this trial)
  const cardless =
    !!subscription &&
    isOnFreeTrial(user) &&
    !!trialInfo &&
    !trialInfo.hasPaymentMethod;
  // No paid plan yet: upstream's one page, the plan picker beside the payment
  const onePage = !subscription || cardless || !!payTier;
  // The questions go beside the payment when the page is only the checkout;
  // under a subscription's cards (payment method, credits, invoices) they
  // stay last, as on a paid plan
  const faqBeside = onePage && !subscription;
  // What the subscription pays a month in its own period (a founder price
  // stays locked), and on the current plan's card while that period is shown
  const subscriptionMonthly =
    typeof subscription?.priceCents === 'number'
      ? subscription.period === 'YEARLY'
        ? subscription.priceCents / 1200
        : subscription.priceCents / 100
      : undefined;
  const currentAmount = samePeriod ? subscriptionMonthly : undefined;
  // the cards other than the current one show what switching costs today
  const prorates = !!subscription && !subscription.cancelAt && !cardless;
  // "Change plan": the plan cards in place of the summary (always, for an
  // old tier that has no plan card to summarise). Never an empty view: when
  // the plans didn't load, the page keeps the payment method, credits and
  // invoices.
  const choosing =
    !onePage && (changing || !currentPlan) && plans.length > 0;

  // One action per plan on a paid plan, as upstream's billing: current plan,
  // resume, switch the period, upgrade or downgrade (Stripe prorates)
  const planAction = (plan: PublicPlan) => {
    const run = (fn: () => void) => () => {
      setClicked(plan.tier);
      fn();
    };
    if (plan.tier === subscription?.subscriptionTier) {
      if (subscription.cancelAt) {
        return {
          label: t('tdw_resume_subscription', 'Resume subscription'),
          variant: 'primary',
          onClick: run(() => toggleCancel(true)),
        } as const;
      }
      if (samePeriod) {
        return {
          label: t('tdw_current_plan', 'Current plan'),
          variant: 'secondary',
          disabled: true,
        } as const;
      }
      return {
        label:
          period === 'YEARLY'
            ? t('tdw_switch_yearly', 'Switch to yearly')
            : t('tdw_switch_monthly', 'Switch to monthly'),
        variant: 'primary',
        onClick: run(() => switchPlan(plan.tier)),
      } as const;
    }
    const up = (currentPlan?.monthlyPriceUsd || 0) < plan.monthlyPriceUsd;
    return {
      label: up
        ? t('tdw_upgrade_to', 'Upgrade to {{name}}', { name: plan.name })
        : t('tdw_downgrade_to', 'Downgrade to {{name}}', { name: plan.name }),
      variant: up ? 'primary' : 'secondary',
      onClick: run(() => switchPlan(plan.tier)),
    } as const;
  };

  const flag = failed
    ? t('tdw_payment_failed', 'Payment failed')
    : subscription?.cancelAt
    ? t('tdw_cancelled', 'Cancelled')
    : user?.isTrailing
    ? t('tdw_trial_pill', 'Trial')
    : t('tdw_active', 'Active');
  const flagTone = failed
    ? 'bad'
    : subscription?.cancelAt
    ? 'warn'
    : user?.isTrailing
    ? 'brand'
    : 'ok';

  return (
    <TidllyScope className="tdw-billing-page">
      {dialogs.node}
      {finishTrial && <FinishTrial close={() => setFinishTrial(false)} />}
      <header className="tdw-billing-head">
        <div className="min-w-0">
          <h1 className="tdw-billing-title">
            {t('tdw_billing_title', 'Billing & subscription')}
          </h1>
          <p className="tdw-billing-lead">
            {t(
              'tdw_billing_lead',
              'Your plan, your payment method and your invoices.'
            )}
          </p>
        </div>
      </header>
      {failed ? (
        <Banner
          tone="error"
          title={t(
            'tdw_payment_failed_bar',
            'Your last payment failed. Update your card to keep posting.'
          )}
          action={
            <Button size="sm" variant="primary" onClick={openPortal}>
              {t('tdw_update_card', 'Update card')}
            </Button>
          }
        >
          {t(
            'tdw_payment_failed_retry',
            'Stripe retries the card over the next days; everything keeps working until then.'
          )}
        </Banner>
      ) : subscription?.cancelAt && isGeneral ? (
        <Banner
          tone="warning"
          title={t('tdw_plan_ends_on', 'Your plan ends on {{date}}.', {
            date: newDayjs(subscription.cancelAt).local().format('D MMM YYYY'),
          })}
        >
          {t(
            'tdw_plan_ends_desc',
            'You will not be charged again. Resume any time before then to keep it.'
          )}
        </Banner>
      ) : null}
      {onePage ? (
        <div id="tdw-plans" className="tdw-billing-checkout">
          {/* the questions sit in the plans column, beside the payment */}
          <PlanCheckout
            initialTier={payTier || preselect}
            initialPeriod={period}
            onDone={() => {
              setPayTier(null);
              setChanging(false);
            }}
            after={faqBeside ? faq : undefined}
          />
        </div>
      ) : choosing ? (
        <ChangePlanView
          // without a plan card (an old tier) the plans are the page
          onBack={currentPlan ? closePlans : undefined}
          plans={plans}
          rows={CARD_ROWS}
          period={period}
          onPeriod={setPeriod}
          currentTier={subscription?.subscriptionTier}
          currentAmount={currentAmount}
          banner={
            paidYearly && period === 'MONTHLY' ? (
              // a yearly plan looking at the monthly prices: what switching means
              <Banner
                tone="info"
                title={t(
                  'tdw_yearly_to_monthly_title',
                  'Switching from yearly to monthly'
                )}
              >
                {yearlyToMonthly}
              </Banner>
            ) : null
          }
          action={(plan) => {
            const action = planAction(plan);
            return (
              <Button
                variant={action.variant}
                disabled={
                  ('disabled' in action && action.disabled) ||
                  (loading && clicked !== plan.tier)
                }
                loading={loading && clicked === plan.tier}
                onClick={action.onClick}
              >
                {action.label}
              </Button>
            );
          }}
          note={(plan) =>
            !prorates ? null : plan.tier === subscription?.subscriptionTier ? (
              // keeps the buttons on one line across the cards
              <span aria-hidden="true" />
            ) : (
              <Prorate period={period} pack={plan.tier} />
            )
          }
        />
      ) : (
        <>
          {currentPlan ? (
            <CurrentPlanSummary
              plan={currentPlan}
              period={subscription?.period || 'MONTHLY'}
              amount={subscriptionMonthly}
              status={{ label: flag, tone: flagTone }}
              endsAt={subscription?.cancelAt}
              actions={
                <>
                  {subscription?.cancelAt ? (
                    <Button
                      variant="primary"
                      loading={loading && clicked === 'RESUME'}
                      disabled={loading}
                      onClick={() => {
                        setClicked('RESUME');
                        toggleCancel(true);
                      }}
                    >
                      {t('tdw_resume_subscription', 'Resume subscription')}
                    </Button>
                  ) : null}
                  <Button id="tdw-change-plan" onClick={() => setChanging(true)}>
                    {t('tdw_change_plan', 'Change plan')}
                  </Button>
                  <Button
                    variant={failed ? 'primary' : 'secondary'}
                    icon="external-link"
                    onClick={openPortal}
                  >
                    {failed
                      ? t('tdw_update_card', 'Update card')
                      : t('tdw_payment_method', 'Payment method')}
                  </Button>
                </>
              }
              footer={
                isGeneral && !subscription?.cancelAt ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="is-danger"
                    loading={loading && clicked === 'CANCEL'}
                    disabled={loading}
                    onClick={() => {
                      setClicked('CANCEL');
                      toggleCancel(false);
                    }}
                  >
                    {t('tdw_cancel_subscription', 'Cancel subscription')}
                  </Button>
                ) : null
              }
            />
          ) : null}
        </>
      )}
      {/* the payment method on its own when there is no plan summary: an old
          tier without a plan card, or the checkout of a cardless trial or an
          admin-granted plan */}
      {!!subscription && (onePage || !currentPlan) ? (
        <section className="tdw-paymethod">
          <span className="tdw-paymethod-ico" aria-hidden="true">
            <Icon name="credit-card" size={22} />
          </span>
          <div className="tdw-paymethod-text">
            <h2>{t('tdw_payment_method', 'Payment method')}</h2>
            <p>
              {t(
                'tdw_payment_method_desc',
                'Update your card, billing address and tax details in the secure billing portal.'
              )}
            </p>
          </div>
          <div className="tdw-paymethod-actions">
            {isGeneral && !subscription.cancelAt ? (
              <Button
                variant="ghost"
                className="is-danger"
                loading={loading && clicked === 'CANCEL'}
                disabled={loading}
                onClick={() => {
                  setClicked('CANCEL');
                  toggleCancel(false);
                }}
              >
                {t('tdw_cancel_subscription', 'Cancel subscription')}
              </Button>
            ) : null}
            <Button icon="external-link" onClick={openPortal}>
              {failed
                ? t('tdw_update_card', 'Update card')
                : t('tdw_update_payment_method', 'Update payment method')}
            </Button>
          </div>
        </section>
      ) : null}
      {/* hidden while the plan cards are open */}
      {!!subscription && !(changing && currentPlan) ? (
        <AiCreditsCard onBuy={() => setBuyCredits(true)} />
      ) : null}
      {!!subscription && !(changing && currentPlan) ? <BillingHistory /> : null}
      {/* the questions are for choosing a plan: with the checkout only */}
      {onePage && !faqBeside ? faq : null}
      <BuyCreditsDrawer
        open={buyCredits}
        onClose={() => setBuyCredits(false)}
      />
    </TidllyScope>
  );
};
