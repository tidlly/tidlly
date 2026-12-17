'use client';

// Invite & earn → FAQ and Resources. The FAQ answers from the program's
// numbers in GET /partners/me (rate and tiers, months, hold, balance value,
// cash minimum, the friend's credits and trial), with the rules of
// docs/tadween/partners.md (what counts, self-referral, refunds, ads). One
// question opens at a time. Resources: the Tadween logo files
// (public/tadween/brand) to download. Styles: app/tadween/referral.scss.
import React, { FC, useState } from 'react';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { cx, Icon } from '@gitroom/frontend/components/tadween/ui';
import { useBrandLinks } from '@gitroom/frontend/components/tadween/instance/instance.settings';
import {
  PartnerMe,
  programTerms,
} from '@gitroom/frontend/components/tadween/referral/partners.api';

// "30% to start, 35% from 10 paying friends, 40% from 30"
export const useTierSteps = () => {
  const t = useT();
  return (tiers: { minPaying: number; rate: number }[]) =>
    tiers
      .map((x) =>
        x.minPaying > 0
          ? t('tdw_ref_tier_step', '{{rate}}% from {{n}} paying friends', {
              rate: x.rate,
              n: x.minPaying,
            })
          : t('tdw_ref_tier_base', '{{rate}}% to start', { rate: x.rate })
      )
      .join(t('tdw_ref_list_sep', ', '));
};

export const InviteFaq: FC<{ data: PartnerMe; prelaunch: boolean }> = ({ data, prelaunch }) => {
  const t = useT();
  const terms = programTerms(data);
  const steps = useTierSteps();
  const [open, setOpen] = useState<string | null>(null);
  const n = data.friendCredits.toLocaleString('en-US');

  const items: { id: string; q: string; a: string }[] = [
    {
      id: 'how',
      q: t('tdw_ref_faq_how_q', 'How does Invite & earn work?'),
      a: t(
        'tdw_ref_faq_how_a',
        'Share your link. When someone signs up with it and pays for tidlly, you earn {{rate}}% of what they pay for {{months}} months, counted from their first payment.',
        { rate: terms.tiers[0]?.rate ?? terms.rate, months: terms.months }
      ),
    },
    ...(terms.tiers.length > 1
      ? [
          {
            id: 'tiers',
            q: t('tdw_ref_faq_tiers_q', 'Can my rate go up?'),
            a: t(
              'tdw_ref_faq_tiers_a',
              'Yes. It depends on how many of your friends are paying right now: {{steps}}.',
              { steps: steps(terms.tiers), interpolation: { escapeValue: false } }
            ),
          },
        ]
      : []),
    {
      id: 'friend',
      q: t('tdw_ref_faq_friend_q', 'What does my friend get?'),
      a: prelaunch
        ? t(
            'tdw_ref_faq_friend_a_prelaunch',
            'Friends who join now skip the waitlist. Once paid plans launch, they get {{n}} AI credits on their first payment.',
            { n }
          )
        : data.trialDays
        ? t(
            'tdw_ref_faq_friend_a_trial',
            'A {{days}}-day free trial, then {{n}} AI credits when their first payment goes through.',
            { n, days: data.trialDays }
          )
        : t('tdw_ref_faq_friend_a', '{{n}} AI credits when their first payment goes through.', { n }),
    },
    {
      id: 'counts',
      q: t('tdw_ref_faq_counts_q', 'What counts?'),
      a: t(
        'tdw_ref_faq_counts_a',
        "Paid invoices only, before tax. Sign-ups and trials don't earn anything until the friend pays. Each workspace has one inviter, set when it signs up, and that never changes."
      ),
    },
    {
      id: 'paid',
      q: t('tdw_ref_faq_paid_q', 'When do I get paid?'),
      a:
        terms.multiplier && terms.minimum
          ? t(
              'tdw_ref_faq_paid_a',
              'Each commission is held for {{days}} days after the payment. Then it goes to your tidlly balance at {{x}}×, and we take it off your next invoices automatically. If you choose cash instead, we send it once a month when you have at least {{min}} ready.',
              { days: terms.holdDays, x: terms.multiplier, min: terms.minimum }
            )
          : t('tdw_ref_faq_paid_a_short', 'Each commission is held for {{days}} days after the payment.', {
              days: terms.holdDays,
            }),
    },
    {
      id: 'cash',
      q: t('tdw_ref_faq_cash_q', 'How do cash payouts work?'),
      a: t(
        'tdw_ref_faq_cash_a',
        'Pick Cash in Settings and add your country, a payout method (Wise, Payoneer or bank transfer) and your details, then confirm the W-8BEN. Creators in Saudi Arabia also need a Mawthooq licence number.'
      ),
    },
    {
      id: 'self',
      q: t('tdw_ref_faq_self_q', 'Can I refer myself?'),
      a: t(
        'tdw_ref_faq_self_a',
        "No. Your own workspaces don't count, and neither do sign-ups that share your login, your workspace members, your billing account or your card."
      ),
    },
    {
      id: 'refund',
      q: t('tdw_ref_faq_refund_q', 'What if a friend gets a refund?'),
      a: t(
        'tdw_ref_faq_refund_a',
        'Refunds and chargebacks cancel the commission from that payment. If it was already paid to you, we take it from your next payout.'
      ),
    },
    {
      id: 'ads',
      q: t('tdw_ref_faq_ads_q', 'Can I promote my link with ads?'),
      a: t(
        'tdw_ref_faq_ads_a',
        "Yes. Start paid or sponsored posts with \"Ad\" (إعلان), and don't bid on the tidlly name in search ads. Coupon and deal sites aren't allowed.",
        { interpolation: { escapeValue: false } }
      ),
    },
  ];

  return (
    <div className="tdw-ref-panel tdw-ref-faq">
      {items.map((item) => {
        const isOpen = open === item.id;
        return (
          <div key={item.id} className={cx('tdw-ref-faq-item', isOpen && 'is-open')}>
            <h3 className="tdw-ref-faq-q">
              <button
                type="button"
                id={`tdw-ref-faq-${item.id}`}
                aria-expanded={isOpen}
                aria-controls={`tdw-ref-faq-${item.id}-a`}
                onClick={() => setOpen(isOpen ? null : item.id)}
              >
                <span>{item.q}</span>
                <Icon name="plus" size={18} className="tdw-ref-faq-icon" />
              </button>
            </h3>
            <div
              id={`tdw-ref-faq-${item.id}-a`}
              role="region"
              aria-labelledby={`tdw-ref-faq-${item.id}`}
              className="tdw-ref-faq-a"
              hidden={!isOpen}
            >
              <p>{item.a}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
};

// The files in apps/frontend/public/tadween/brand, with their sizes in bytes
const BRAND_FILES = [
  { file: 'tidlly-logo.svg', bytes: 9222, dark: false },
  { file: 'tidlly-logo-white.svg', bytes: 9222, dark: true },
  { file: 'tidlly-mark.svg', bytes: 5561, dark: false },
  { file: 'tidlly-mark.png', bytes: 12268, dark: false },
];

const kb = (bytes: number) => `${Math.max(1, Math.round(bytes / 1024))} KB`;

export const InviteResources: FC = () => {
  const t = useT();
  const { supportUrl, supportEmail } = useBrandLinks();
  const support = supportUrl || (supportEmail ? `mailto:${supportEmail}` : '');
  const names: Record<string, string> = {
    'tidlly-logo.svg': t('tdw_ref_res_logo', 'Logo'),
    'tidlly-logo-white.svg': t('tdw_ref_res_logo_white', 'Logo for dark backgrounds'),
    'tidlly-mark.svg': t('tdw_ref_res_mark', 'App icon'),
    'tidlly-mark.png': t('tdw_ref_res_mark_png', 'App icon (PNG, 180 px)'),
  };
  return (
    <section className="tdw-ref-panel tdw-ref-res" aria-labelledby="tdw-ref-res-title">
      <header className="tdw-ref-panel-head">
        <h3 id="tdw-ref-res-title" className="tdw-ref-panel-title">
          {t('tdw_ref_res_title', 'Brand logos')}
        </h3>
        <p className="tdw-ref-panel-desc">
          {t('tdw_ref_res_desc', 'Use these when you post or write about tidlly.')}
        </p>
        {support ? (
          <p className="tdw-ref-panel-desc">
            {t('tdw_ref_res_more', 'Need screenshots or something else?')}{' '}
            <a href={support} target="_blank" rel="noopener noreferrer">
              {t('tdw_ref_res_contact', 'Contact support')}
            </a>
          </p>
        ) : null}
      </header>
      <ul className="tdw-ref-files">
        {BRAND_FILES.map((f) => {
          const src = `/tadween/brand/${f.file}`;
          return (
            <li key={f.file} className="tdw-ref-file">
              <span className={cx('tdw-ref-file-thumb', f.dark && 'is-dark')} aria-hidden="true">
                <img src={src} alt="" />
              </span>
              <span className="tdw-ref-file-text">
                <span className="tdw-ref-file-name">{names[f.file]}</span>
                <span className="tdw-ref-file-meta">
                  <bdi className="tdw-ref-num">
                    {f.file.split('.').pop()?.toUpperCase()} · {kb(f.bytes)}
                  </bdi>
                </span>
              </span>
              <a href={src} download={f.file} className="pz-btn pz-btn-secondary pz-btn-sm no-underline">
                <Icon name="download" />
                {t('tdw_ref_res_download', 'Download')}
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
};
