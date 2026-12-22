'use client';

// Upstream's first billing screen: what a new workspace sees right after
// sign-up, in place of the app, before the onboarding modal. In the
// onboarding's frame (onboarding.frame.tsx): a title, then one box with the
// plan picker (tier, Monthly/Yearly, features) next to Stripe's payment form,
// which follows the picked plan in place. Tidlly differences:
//   · the free trial already started at sign-up (no card). While it runs,
//     paying saves a card for that same trial (/billing/trial/plan keeps its
//     end) and a button under the form goes on without one, naming the plan.
//   · a workspace that can still try but has no trial yet can start it
//     without a card (that button → POST /billing/trial).
//   · once the trial has ended there is no way around a plan, as upstream.
import React, {
  FC,
  ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useSWRConfig } from 'swr';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'next/navigation';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useUser } from '@gitroom/frontend/components/layout/user.context';
import { useMetaCookies } from '@gitroom/frontend/components/layout/facebook.component';
import { OrganizationSelector } from '@gitroom/frontend/components/layout/organization.selector';
import {
  OnboardingBar,
  OnboardingFooter,
  useArrows,
} from '@gitroom/frontend/components/onboarding/onboarding.frame';
import {
  PublicPlan,
  useTidllyPricing,
} from '@gitroom/frontend/components/tidlly/instance/instance.settings';
import {
  Button,
  cx,
  Icon,
  Skeleton,
  TidllyScope,
} from '@gitroom/frontend/components/tidlly/ui';
import {
  BillingPeriod,
  formatUsd,
  PeriodToggle,
  PriceAmount,
} from '@gitroom/frontend/components/tidlly/billing/pricing';
import {
  FounderNote,
  PlanFeatureList,
  planPrice,
} from '@gitroom/frontend/components/tidlly/billing/plans.view';
import {
  isOnFreeTrial,
  useTrialInfo,
} from '@gitroom/frontend/components/tidlly/billing/trial.banner';
import {
  CheckoutPanel,
  waitForSubscription,
} from '@gitroom/frontend/components/tidlly/billing/checkout.panel';

// The waitlist screen's language switch (it lives in the onboarding frame)
export { LanguageSwitch } from '@gitroom/frontend/components/onboarding/onboarding.frame';

const STORAGE_KEY = 'tdw_first_billing';

const readDismissed = () => {
  try {
    return sessionStorage.getItem(STORAGE_KEY) || '';
  } catch (e) {
    return '';
  }
};

/* Whether the first billing screen takes the place of the app, as upstream's
   LayoutComponent decides it (a workspace without a plan), plus Tidlly's
   sign-up cases: after sign-up (`?onboarding=true`) an admin whose free trial
   runs without a card sees it first, until they pay or choose "Maybe later";
   with the free plan on, an admin whose workspace starts on Free (and never
   had a trial) sees it once, until they pay or continue on Free. Both are
   kept for the tab, so a channel's OAuth return doesn't bring it back. */
export const useFirstBilling = (
  // /user/self: LayoutComponent decides this before the user context exists
  user:
    | {
        id?: string;
        role?: string;
        allowTrial?: boolean;
        subscriptionStatus?: string | null;
        // set while the workspace is on the free plan
        freePlan?: unknown | null;
      }
    | undefined,
  needsPlan: boolean
) => {
  const params = useSearchParams();
  const { mutate } = useSWRConfig();
  const requested = params.get('onboarding') === 'true';
  const manages = ['ADMIN', 'SUPERADMIN'].includes(user?.role || '');
  const asked = requested && manages && isOnFreeTrial(user) && !needsPlan;
  // on Free and never trialed: no trial to look up, so nothing to wait for
  const offerFree =
    requested &&
    manages &&
    !!user?.freePlan &&
    !!user?.allowTrial &&
    !needsPlan;
  const { data: trial, error } = useTrialInfo(asked);
  const [dismissed, setDismissed] = useState<string | null>(null);
  // Right after sign-up the trial's subscription is still on its way
  // (Stripe's webhook): look again for a few seconds before deciding
  const [waited, setWaited] = useState(0);
  const starting = requested && needsPlan && !!user?.allowTrial && waited < 3;
  useEffect(() => {
    if (!starting) {
      return;
    }
    const timer = setTimeout(() => {
      mutate('/user/self');
      setWaited((n) => n + 1);
    }, 1500);
    return () => clearTimeout(timer);
  }, [starting, waited]);
  // Decided once: a later refresh of the user (the trial landing, "Maybe
  // later") never puts the loading screen back over the app
  const decided = useRef(false);

  useEffect(() => {
    setDismissed(readDismissed());
  }, []);

  const dismiss = useCallback(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, user?.id || '');
    } catch (e) {
      // private mode: it just shows again after a reload
    }
    setDismissed(user?.id || '');
  }, [user?.id]);

  const offered =
    (asked &&
      dismissed !== user?.id &&
      // still loading: stay on the billing screen rather than open the app
      // (and its onboarding modal) and take it back a moment later
      ((!trial && !error) || (!!trial && !trial.hasPaymentMethod))) ||
    (offerFree && dismissed !== user?.id);
  // decide nothing before the trial's state is in (`asked` only: offerFree
  // settles with `!asked` once the tab's dismissal is read)
  decided.current =
    decided.current ||
    (dismissed !== null &&
      !starting &&
      (!asked || dismissed === user?.id || !!trial || !!error));
  return {
    ready: decided.current,
    show: needsPlan || offered,
    // after sign-up: what the first load most likely shows
    requested,
    dismiss,
  };
};

// The first billing screen with the free plan on (FirstBillingComponent):
// Free is the first card and the way to skip; a paid plan's trial starts
// with a card
interface FreeOffer {
  // what the free plan includes, in order ("3 channels", "30 posts a month"…)
  limits: string[];
  // this workspace gets the paid plans' trial (at checkout, with a card)
  trial: boolean;
  // "Continue on Free": no request, the app opens
  onContinue: () => void;
}
// The Free card's pick (no paid plan has this tier)
const FREE_TIER = 'FREE';

/* Step one of the page: which plan. Upstream's tier cards (name and price),
   one tap each, as a radio group; with the free plan on, Free comes first */
const TierPicker: FC<{
  plans: PublicPlan[];
  tier: string;
  period: BillingPeriod;
  disabled: boolean;
  onChange: (tier: string) => void;
  free?: FreeOffer;
}> = ({ plans, tier, period, disabled, onChange, free }) => {
  const t = useT();
  return (
    <div
      className="tdw-tiers"
      role="radiogroup"
      aria-label={t('billing_choose_plan', 'Choose a Plan')}
      data-count={plans.length + (free ? 1 : 0)}
    >
      {free ? (
        // $0 whatever the period; its limits under the name
        <button
          key={FREE_TIER}
          type="button"
          role="radio"
          aria-checked={tier === FREE_TIER}
          disabled={disabled}
          className={cx('tdw-tier', tier === FREE_TIER && 'is-on')}
          onClick={() => onChange(FREE_TIER)}
        >
          <span className="tdw-tier-top">
            <span className="tdw-tier-name">
              {t('tdw_fb3_free_name', 'Free')}
            </span>
          </span>
          <span className="tdw-tier-price">
            <PriceAmount className="tdw-tier-amount" value={0} />
            <span className="tdw-tier-per">
              {t('tdw_per_month', '/ month')}
            </span>
          </span>
          {free.limits.length ? (
            <span className="tdw-tier-limits">{free.limits.join(' · ')}</span>
          ) : null}
        </button>
      ) : null}
      {plans.map((plan) => (
        <button
          key={plan.key}
          type="button"
          role="radio"
          aria-checked={plan.tier === tier}
          disabled={disabled}
          className={cx('tdw-tier', plan.tier === tier && 'is-on')}
          onClick={() => onChange(plan.tier)}
        >
          <span className="tdw-tier-top">
            <span className="tdw-tier-name">{plan.name}</span>
            {free?.trial && plan.trialDays > 0 ? (
              <span className="tdw-tier-trial">
                {t('tdw_fb3_tier_trial', '{{n}} days free', {
                  n: plan.trialDays,
                })}
              </span>
            ) : null}
            {plan.mostPopular ? (
              <span className="tdw-tier-flag">
                {t('tdw_most_popular', 'Most popular')}
              </span>
            ) : null}
          </span>
          <span className="tdw-tier-price">
            <PriceAmount
              className="tdw-tier-amount"
              value={planPrice(plan, period)}
            />
            <span className="tdw-tier-per">
              {t('tdw_per_month', '/ month')}
            </span>
          </span>
          {plan.founderPrice ? (
            <FounderNote plan={plan} compact inline />
          ) : null}
        </button>
      ))}
    </div>
  );
};

/* The one-page checkout, shared by the first billing screen and Billing (a
   workspace without a paid plan): the plan picker (Monthly/Yearly, tiers,
   features) beside Stripe's payment form, which follows the pick in place.
   Phones stack them, plan first, with a bar that leads to the payment while
   it is out of view. */
export const PlanCheckout: FC<{
  // above the picker (the first billing screen's headline)
  intro?: ReactNode;
  // under the features, beside the payment (the questions); phones show it
  // after the payment
  after?: ReactNode;
  // under the payment form ("Maybe later"); hidden once the payment is sent
  aside?: ReactNode;
  initialTier?: string | null;
  initialPeriod?: BillingPeriod;
  // the full first billing screen: phones get the bar to the payment (in the
  // app shell, the dock has that place)
  standalone?: boolean;
  onDone?: () => void;
  // the first billing screen with the free plan on: the Free card, its
  // panel in place of the payment, and what a paid plan charges
  free?: FreeOffer;
}> = ({
  intro,
  after,
  aside,
  initialTier,
  initialPeriod,
  standalone,
  onDone,
  free,
}) => {
  const t = useT();
  const arrows = useArrows();
  const { plans } = useTidllyPricing();
  const featured = plans.find((p) => p.mostPopular) || plans[0];
  // Yearly first: the lowest price a month is the one people see first
  const [period, setPeriod] = useState<BillingPeriod>(
    initialPeriod || 'YEARLY'
  );
  const [picked, setPicked] = useState<string | null>(initialTier || null);
  // From the moment Stripe confirmed the payment, the choice stays as paid
  const [locked, setLocked] = useState(false);
  const pay = useRef<HTMLDivElement>(null);
  const [payInView, setPayInView] = useState(true);
  // The payment stays in view beside the plans only while all of it fits the
  // window: a taller form (Stripe Link's code) scrolls with the page, so its
  // button is never out of reach
  const [payFits, setPayFits] = useState(true);
  const plan = plans.find((p) => p.tier === picked) || featured;
  // Free is a pick of its own: the paid pick and its payment form stay as
  // they were behind it (never preselected, so the form shows first)
  const [freePicked, setFreePicked] = useState(false);
  const onFree = free && freePicked ? free : null;
  const pick = (tier: string) => {
    setFreePicked(tier === FREE_TIER);
    if (tier !== FREE_TIER) {
      setPicked(tier);
    }
  };

  useEffect(() => {
    const el = pay.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => setPayInView(entry.isIntersecting),
      { rootMargin: '0px 0px -25% 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [plans.length]);

  useEffect(() => {
    const el = pay.current;
    if (!el || typeof ResizeObserver === 'undefined') {
      return;
    }
    // its top offset and as much room under it (onboarding.scss)
    const measure = () =>
      setPayFits(el.offsetHeight <= window.innerHeight - 48);
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  return (
    <div className="tdw-fb-body">
      <section className="tdw-fb-plans">
        {intro}
        <div className="tdw-fb-choose">
          <h2 className="tdw-fb-h2">
            {t('billing_choose_plan', 'Choose a Plan')}
          </h2>
          <span inert={locked || undefined}>
            <PeriodToggle
              value={period}
              onChange={setPeriod}
              save={plans[0]?.yearlyDiscountPercent ?? 0}
            />
          </span>
        </div>
        {plan ? (
          <>
            <TierPicker
              plans={plans}
              tier={onFree ? FREE_TIER : plan.tier}
              period={period}
              disabled={locked}
              onChange={pick}
              free={free}
            />
            {/* Free's panel lists what it includes */}
            {onFree ? null : (
              <div className="tdw-fb-features">
                <h2 className="tdw-fb-h2">
                  {t('billing_features', 'Features')}
                </h2>
                <FounderNote plan={plan} />
                <PlanFeatureList plan={plan} all />
              </div>
            )}
          </>
        ) : (
          <div className="tdw-tiers" aria-busy="true">
            <Skeleton height={104} radius={16} />
            <Skeleton height={104} radius={16} />
            <Skeleton height={104} radius={16} />
            {free ? <Skeleton height={104} radius={16} /> : null}
          </div>
        )}
      </section>

      <aside ref={pay} className={cx('tdw-fb-pay', !payFits && 'is-tall')}>
        {free ? (
          <>
            {onFree ? (
              <div className="tdw-fb-free">
                <h2>{t('tdw_fb3_free_title', 'Start on Free')}</h2>
                <ul className="tdw-plan-features">
                  {onFree.limits.map((limit) => (
                    <li key={limit}>
                      <Icon name="check" size={16} />
                      <span>{limit}</span>
                    </li>
                  ))}
                </ul>
                <p>
                  {t(
                    'tdw_fb3_free_note',
                    'No card needed. You can upgrade anytime from Billing.'
                  )}
                </p>
                <Button
                  variant="primary"
                  size="lg"
                  iconEnd={arrows.next}
                  onClick={onFree.onContinue}
                >
                  {t('tdw_fb3_free_cta', 'Continue on Free')}
                </Button>
              </div>
            ) : null}
            {/* the payment stays mounted while Free is picked: Stripe keeps
                what was typed, and no new session is asked for */}
            <div className="tdw-fb-paid" hidden={!!onFree}>
              {plan && !locked ? (
                <p className="tdw-fb-paynote">
                  {free.trial && plan.trialDays > 0
                    ? period === 'YEARLY'
                      ? t(
                          'tdw_fb3_pay_trial_year',
                          '{{n}} days free, then {{price}} a year. A card is needed now. Cancel anytime.',
                          { n: plan.trialDays, price: formatUsd(plan.yearlyPriceUsd) }
                        )
                      : t(
                          'tdw_fb3_pay_trial_month',
                          '{{n}} days free, then {{price}} a month. A card is needed now. Cancel anytime.',
                          { n: plan.trialDays, price: formatUsd(plan.monthlyPriceUsd) }
                        )
                    : period === 'YEARLY'
                    ? t(
                        'tdw_fb3_pay_now_year',
                        '{{price}} a year, charged today. Cancel anytime.',
                        { price: formatUsd(plan.yearlyPriceUsd) }
                      )
                    : t(
                        'tdw_fb3_pay_now_month',
                        '{{price}} a month, charged today. Cancel anytime.',
                        { price: formatUsd(plan.monthlyPriceUsd) }
                      )}
                </p>
              ) : null}
              {plan ? (
                <CheckoutPanel
                  plan={plan}
                  period={period}
                  onLock={setLocked}
                  onDone={onDone}
                />
              ) : (
                <Skeleton height={420} radius={20} />
              )}
            </div>
          </>
        ) : (
          <>
            {plan ? (
              <CheckoutPanel
                plan={plan}
                period={period}
                onLock={setLocked}
                onDone={onDone}
              />
            ) : (
              <Skeleton height={420} radius={20} />
            )}
            {locked ? null : aside}
          </>
        )}
      </aside>

      {after ? <div className="tdw-fb-after">{after}</div> : null}

      {standalone && plan && !payInView && !locked ? (
        <div className="tdw-fb-bar">
          {onFree ? (
            // Free picked: the bar does what the panel's button does
            <>
              <span className="tdw-fb-bar-text">
                <strong>{t('tdw_fb3_free_name', 'Free')}</strong>
                <span>{formatUsd(0)}</span>
              </span>
              <Button variant="primary" onClick={onFree.onContinue}>
                {t('tdw_fb3_free_cta', 'Continue on Free')}
              </Button>
            </>
          ) : (
            <>
              <span className="tdw-fb-bar-text">
                <strong>{plan.name}</strong>
                <span>
                  {formatUsd(
                    period === 'YEARLY'
                      ? plan.yearlyPriceUsd
                      : plan.monthlyPriceUsd
                  )}
                  {period === 'YEARLY'
                    ? t('tdw_per_year_short', '/year')
                    : t('tdw_per_month_short', '/month')}
                </span>
              </span>
              <Button
                variant="primary"
                iconEnd="arrow-down"
                onClick={() =>
                  pay.current?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start',
                  })
                }
              >
                {t('tdw_fb_continue_payment', 'Continue to payment')}
              </Button>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
};

export const FirstBillingComponent: FC<{
  // After paying, or the "later" button: the app (and the onboarding modal) opens
  onDone: () => void;
}> = ({ onDone }) => {
  const user = useUser();
  const t = useT();
  const { i18n } = useTranslation();
  const fetch = useFetch();
  const toaster = useToaster();
  const { plans } = useTidllyPricing();
  const featured = plans.find((p) => p.mostPopular) || plans[0];
  // /billing?plan=TIER (the upgrade paywall) picks that plan
  const preselect = useSearchParams().get('plan');
  const [skipping, setSkipping] = useState(false);
  const { fbc, fbp } = useMetaCookies();
  const trialing = isOnFreeTrial(user);
  const trialDays = user?.allowTrial ? featured?.trialDays || 0 : 0;
  const daysLeft = user?.trialEndsAt
    ? Math.max(
        0,
        Math.ceil(
          (new Date(user.trialEndsAt).getTime() - Date.now()) / 86_400_000
        )
      )
    : 0;
  const ar = i18n.resolvedLanguage === 'ar';
  // The plan the screen names: the trial's own while it runs, otherwise the
  // highlighted one, which startTrial starts
  const planName =
    (trialing
      ? plans.find((p) => p.tier === user?.tier?.current)?.name ||
        featured?.name
      : featured?.name) || '';
  const named = {
    plan: planName,
    interpolation: { escapeValue: false },
  };
  // With the free plan on, the workspace is on Free (/user/self): Free is
  // the way to skip, so there is no "later" trial without a card. Its
  // limits in order; a limit of 0 is left out, and so are unlimited posts
  // (-1), which have no wording on this screen.
  const free = user?.freePlan;
  const freeLimits = free
    ? [
        free.channels > 0
          ? t('tdw_fb3_limit_channels', '{{count}} channels', {
              count: free.channels,
            })
          : '',
        free.postsPerMonth > 0
          ? t('tdw_fb3_limit_posts', '{{count}} posts a month', {
              count: free.postsPerMonth,
            })
          : '',
        free.aiCredits > 0
          ? t('tdw_fb3_limit_ai', '{{count}} AI credits', {
              count: free.aiCredits,
            })
          : '',
        free.members === 1
          ? t('tdw_fb3_limit_members_one', '1 member')
          : free.members > 1
          ? t('tdw_fb3_limit_members_other', '{{count}} members', {
              count: free.members,
            })
          : '',
      ].filter(Boolean)
    : [];

  // "later" before any trial: the trial without a card, on the
  // highlighted plan
  const startTrial = useCallback(async () => {
    if (!featured) {
      return;
    }
    setSkipping(true);
    const res = await fetch('/billing/trial', {
      method: 'POST',
      body: JSON.stringify({
        billing: featured.tier,
        period: 'MONTHLY',
        ...(fbc ? { fbc } : {}),
        ...(fbp ? { fbp } : {}),
      }),
    });
    const data = res.ok ? await res.json() : {};
    const result = data.check
      ? await waitForSubscription(fetch, data.check)
      : 'failed';
    if (result === 'failed') {
      setSkipping(false);
      toaster.show(
        data.blocked
          ? t(
              'billing_other_account_subscribed',
              'Another account with this email already has an active subscription. Please log off and sign in to that account to manage your subscription.'
            )
          : t(
              'tdw_trial_not_started',
              'We couldn’t start your trial. Please try again.'
            ),
        'warning'
      );
      return;
    }
    // the app opens (onDone also refreshes the user, now on its trial)
    onDone();
  }, [featured, onDone, fbc, fbp]);

  // What the screen says: on Free, Free or a paid plan (whose trial needs a
  // card); otherwise a running trial goes on without a card, a trial not
  // started yet starts without one, or a plan is the way in
  const title = free
    ? t('tdw_plan_step_title', 'Choose your plan')
    : trialing
    ? t('tdw_fb2_title_trialing', 'You are trying {{plan}} for free', named)
    : trialDays > 0
    ? t('tdw_fb_title_trial', 'Start your {{n}}-day free trial', {
        n: trialDays,
      })
    : t('tdw_plan_step_title', 'Choose your plan');
  const line = free
    ? trialDays > 0
      ? t(
          'tdw_fb3_sub',
          'Start on Free, or try a paid plan free for {{n}} days. Paid plans need a card.',
          { n: trialDays }
        )
      : t('tdw_fb3_sub_notrial', 'Start on Free, or pick a paid plan.')
    : trialing
    ? daysLeft === 1
      ? t(
          'tdw_fb2_sub_trialing_one',
          '1 day left and no card on file. Add a card to keep {{plan}} when the trial ends, or carry on and decide later. Nothing is charged today.',
          named
        )
      : t(
          'tdw_fb2_sub_trialing',
          '{{n}} days left and no card on file. Add a card to keep {{plan}} when the trial ends, or carry on and decide later. Nothing is charged today.',
          { ...named, n: daysLeft }
        )
    : trialDays > 0
    ? t(
        'tdw_fb2_sub_start',
        'Add a card to start on any plan, or try {{plan}} free for {{n}} days with no card. Nothing is charged today.',
        { ...named, n: trialDays }
      )
    : t(
        'tdw_fb2_sub_plain',
        'Pick a plan to keep scheduling. You can cancel anytime from settings.'
      );

  return (
    <TidllyScope className={cx('tdw-fb', 'tdw-obm', ar && 'is-ar')}>
      <OnboardingBar tools={<OrganizationSelector />} />
      <main className="tdw-obm-stage">
        <div className="tdw-obm-block is-plan">
          <div className="tdw-obm-title">
            <h1>{title}</h1>
            {featured ? (
              <p>{line}</p>
            ) : (
              <Skeleton width={320} height={22} />
            )}
          </div>
          <PlanCheckout
            standalone
            initialTier={preselect}
            onDone={onDone}
            free={
              free
                ? {
                    limits: freeLimits,
                    trial: !!user?.allowTrial,
                    onContinue: onDone,
                  }
                : undefined
            }
            aside={
              !free && (trialing || trialDays > 0) ? (
                <div className="tdw-plan-later">
                  <Button
                    variant="secondary"
                    size="md"
                    loading={skipping}
                    disabled={!featured}
                    onClick={trialing ? onDone : startTrial}
                  >
                    {trialing
                      ? t(
                          'tdw_fb2_later_trialing',
                          'Keep trying {{plan}} free, no card',
                          named
                        )
                      : t(
                          'tdw_fb2_later_start',
                          'Try {{plan}} free for {{n}} days, no card',
                          { ...named, n: trialDays }
                        )}
                  </Button>
                </div>
              ) : null
            }
          />
        </div>
      </main>
      <OnboardingFooter />
    </TidllyScope>
  );
};
