'use client';

// Invite & earn → Earnings: what the partner earned, from GET /partners/me.
// Totals on top (sign-ups, paying friends, pending, available, paid out from
// `affiliate.stats`), then the reward ledger (`rewards`: commission rows and
// any credits or free months from the old ladder), the friends invited
// (`referrals`: initials only, never names) and the payouts sent. With
// nothing yet, one empty state; otherwise an empty block says so itself
// (the app's TadweenEmptyState, like Today and the calendar). Styles: app/tadween/referral.scss.
import React, { FC, ReactNode } from 'react';
import dayjs from 'dayjs';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import {
  Pill,
  StatTile,
  Table,
} from '@gitroom/frontend/components/tadween/ui';
import { TadweenEmptyState } from '@gitroom/frontend/components/tadween/empty.state';
import { formatUsd } from '@gitroom/frontend/components/tadween/billing/pricing';
import { useMethodLabel } from '@gitroom/frontend/components/tadween/referral/payout.preference.card';
import type {
  PartnerMe,
  PartnerReferralStatus,
  PartnerReward,
  PartnerRewardStatus,
  PartnerRewardType,
} from '@gitroom/frontend/components/tadween/referral/partners.api';

const usd = (cents: number) => formatUsd(cents / 100);
const num = (n: number) => n.toLocaleString('en-US');
const day = (d: string | null) => (d ? dayjs(d).format('D MMM YYYY') : '');

type Tone = 'neutral' | 'brand' | 'ok' | 'bad' | 'warn';

const REWARD_TONE: Record<PartnerRewardStatus, Tone> = {
  PENDING: 'neutral',
  AVAILABLE: 'brand',
  APPLYING: 'brand',
  PAID: 'ok',
  CLAWED_BACK: 'warn',
  VOID: 'bad',
};

const REFERRAL_TONE: Record<PartnerReferralStatus, Tone> = {
  SIGNED_UP: 'neutral',
  PAID: 'ok',
  QUALIFIED: 'ok',
  REJECTED: 'bad',
  REFUNDED: 'warn',
};

const useRewardLabels = () => {
  const t = useT();
  return {
    type: (type: PartnerRewardType) =>
      ({
        COMMISSION: t('tdw_ref_type_commission', 'Commission'),
        CREDITS: t('tdw_ref_type_credits', 'AI credits'),
        ACCOUNT_CREDIT: t('tdw_ref_type_free_month', 'Free month'),
        UPGRADE: t('tdw_ref_type_upgrade', 'Plan upgrade'),
        BONUS: t('tdw_ref_type_bonus', 'Bonus'),
      }[type] || type),
    status: (status: PartnerRewardStatus) =>
      ({
        PENDING: t('tdw_ref_reward_pending', 'In hold'),
        AVAILABLE: t('tdw_ref_reward_available', 'Ready'),
        APPLYING: t('tdw_ref_reward_applying', 'Being applied'),
        PAID: t('tdw_ref_reward_paid', 'Paid'),
        CLAWED_BACK: t('tdw_ref_reward_reversed', 'Reversed'),
        VOID: t('tdw_ref_reward_void', 'Cancelled'),
      }[status] || status),
  };
};

const useReferralStatusLabel = () => {
  const t = useT();
  return (status: PartnerReferralStatus) =>
    ({
      SIGNED_UP: t('tdw_ref_status_signed_up', 'Signed up'),
      PAID: t('tdw_ref_status_paying', 'Paying'),
      QUALIFIED: t('tdw_ref_status_paying', 'Paying'),
      REJECTED: t('tdw_ref_status_rejected', 'Not eligible'),
      REFUNDED: t('tdw_ref_status_refunded', 'Refunded'),
    }[status] || status);
};

// What a ledger row is worth: dollars, or credits for a credit reward
const rewardAmount = (t: ReturnType<typeof useT>, r: PartnerReward) =>
  r.type === 'CREDITS'
    ? t('tdw_ref_reward_credits_added', '+{{n}} AI credits', { n: num(r.credits) })
    : r.amountCents
    ? usd(r.amountCents)
    : '';

// A card: a heading over a table
const Block: FC<{ title: string; children: ReactNode }> = ({ title, children }) => (
  <section className="tdw-ref-panel tdw-ref-tablecard">
    <header className="tdw-ref-panel-head">
      <h3 className="tdw-ref-panel-title">{title}</h3>
    </header>
    {children}
  </section>
);

export const InviteEarnings: FC<{ data: PartnerMe }> = ({ data }) => {
  const t = useT();
  const labels = useRewardLabels();
  const statusLabel = useReferralStatusLabel();
  const methodLabel = useMethodLabel();
  const affiliate = data.affiliate;
  const stats = affiliate?.stats;
  const payouts = affiliate?.payouts || [];
  const holdDays = affiliate?.holdDays ?? data.program.holdDays;

  if (!data.rewards.length && !data.referrals.length && !payouts.length) {
    return (
      <div className="tdw-ref-panel">
        <TadweenEmptyState
          icon="gift"
          title={t('tdw_ref_earn_empty', 'No earnings yet')}
          body={t(
            'tdw_ref_earn_empty_body',
            'When a friend you invited pays for Tadween, your commission shows up here.'
          )}
        />
      </div>
    );
  }

  return (
    <div className="tdw-ref-stack">
      {stats ? (
        <div className="tdw-ref-stats">
          <StatTile label={t('tdw_partners_stat_signups', 'Sign-ups')} value={num(stats.signups)} />
          <StatTile label={t('tdw_ref_stat_paying', 'Paying friends')} value={num(stats.paying)} />
          <StatTile
            label={t('tdw_partners_stat_pending', 'Pending')}
            value={<bdi>{usd(stats.pendingCents)}</bdi>}
            hint={t('tdw_partners_stat_pending_hint', 'In the {{n}}-day hold', { n: holdDays })}
          />
          <StatTile
            label={t('tdw_partners_stat_available', 'Available')}
            value={<bdi>{usd(stats.availableCents)}</bdi>}
            hint={t('tdw_partners_stat_available_hint', 'Ready for your next payout')}
          />
          <StatTile label={t('tdw_partners_stat_paid', 'Paid out')} value={<bdi>{usd(stats.paidCents)}</bdi>} />
        </div>
      ) : null}

      <Block title={t('tdw_ref_earn_rewards', 'Commission and rewards')}>
        {data.rewards.length ? (
          <Table
            rowKey={(r) => r.id}
            rows={data.rewards}
            columns={[
              {
                key: 'date',
                label: t('tdw_partners_col_date', 'Date'),
                render: (r) => <span className="tdw-ref-num">{day(r.createdAt)}</span>,
              },
              { key: 'type', label: t('tdw_ref_col_type', 'Type'), render: (r) => labels.type(r.type) },
              {
                key: 'status',
                label: t('tdw_ref_col_status', 'Status'),
                render: (r) => <Pill tone={REWARD_TONE[r.status]}>{labels.status(r.status)}</Pill>,
              },
              {
                key: 'amount',
                label: t('tdw_ref_col_amount', 'Amount'),
                align: 'end',
                render: (r) => <bdi className="tdw-ref-num">{rewardAmount(t, r)}</bdi>,
              },
            ]}
          />
        ) : (
          <TadweenEmptyState
            size="sm"
            icon="gift"
            title={t('tdw_ref_earn_rewards_empty', 'No commission yet')}
            body={t('tdw_ref_earn_rewards_empty_body', "It shows up here after a friend's first payment.")}
          />
        )}
      </Block>

      <Block title={t('tdw_ref_earn_friends', 'Friends you invited')}>
        {data.referrals.length ? (
          <Table
            rowKey={(r) => r.id}
            rows={data.referrals}
            columns={[
              {
                key: 'friend',
                label: t('tdw_ref_col_friend', 'Friend'),
                render: (r) => (
                  <span className="tdw-ref-friend">
                    <span className="tdw-ref-avatar" aria-hidden="true">
                      {r.initials}
                    </span>
                    {r.source === 'CODE' ? (
                      <span className="tdw-ref-friend-note">{t('tdw_ref_by_code', 'with your code')}</span>
                    ) : null}
                  </span>
                ),
              },
              {
                key: 'joined',
                label: t('tdw_ref_col_joined', 'Joined'),
                render: (r) => <span className="tdw-ref-num">{day(r.signedUpAt)}</span>,
              },
              {
                key: 'paid',
                label: t('tdw_ref_col_first_paid', 'First payment'),
                render: (r) => <span className="tdw-ref-num">{day(r.firstPaidAt)}</span>,
              },
              {
                key: 'status',
                label: t('tdw_ref_col_status', 'Status'),
                align: 'end',
                render: (r) => <Pill tone={REFERRAL_TONE[r.status]}>{statusLabel(r.status)}</Pill>,
              },
            ]}
          />
        ) : (
          <TadweenEmptyState
            size="sm"
            icon="users"
            title={t('tdw_ref_earn_friends_empty', 'No friends have joined yet')}
            body={t('tdw_ref_earn_friends_empty_body', "Share your link and they'll show up here.")}
          />
        )}
      </Block>

      {payouts.length && affiliate ? (
        <Block title={t('tdw_partners_history_title', 'Payout history')}>
          <Table
            rowKey={(p) => p.id}
            rows={payouts}
            columns={[
              {
                key: 'date',
                label: t('tdw_partners_col_date', 'Date'),
                render: (p) => <span className="tdw-ref-num">{day(p.paidAt || p.createdAt)}</span>,
              },
              { key: 'method', label: t('tdw_partners_col_method', 'Paid as'), render: (p) => methodLabel(p.method) },
              {
                key: 'amount',
                label: t('tdw_partners_col_amount', 'Commission'),
                align: 'end',
                render: (p) => (
                  <bdi className="tdw-ref-num">
                    {usd(p.amountCents)}
                    {p.method === 'balance' ? (
                      <span className="tdw-ref-muted">
                        {' '}
                        → {usd(Math.round(p.amountCents * affiliate.balanceMultiplier))}
                      </span>
                    ) : null}
                  </bdi>
                ),
              },
            ]}
          />
        </Block>
      ) : null}
    </div>
  );
};
