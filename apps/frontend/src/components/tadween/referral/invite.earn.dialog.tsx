'use client';

// The top bar's gift dialog (invite.earn.button.tsx): "Gift a friend
// Tadween". What the friend gets and what the partner earns, the link with
// Copy, one tab per way to share (email, LinkedIn, WhatsApp, X) with the
// message to send, which can be edited, and the button that opens it; a row
// at the bottom leads to the full Invite & earn page. GET /partners/me is
// asked only while the dialog is open (the page shares its cache). LinkedIn's
// share page only takes the link, so its button copies the message first.
// While payments are off nothing is promised that needs a payment. On phones
// the dialog is a bottom sheet (Dialog `sheet`). Styles: app/tadween/referral.scss.
import React, { FC, useState } from 'react';
import Link from 'next/link';
import copy from 'copy-to-clipboard';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { useUser } from '@gitroom/frontend/components/layout/user.context';
import {
  Banner,
  Dialog,
  Icon,
  Skeleton,
  Tabs,
} from '@gitroom/frontend/components/tadween/ui';
import { TadweenEmptyState } from '@gitroom/frontend/components/tadween/empty.state';
import {
  programTerms,
  usePartnerMe,
} from '@gitroom/frontend/components/tadween/referral/partners.api';
import {
  CopyButton,
  SHARE_LABELS,
  SHARE_NETWORKS,
  ShareMark,
  ShareNetwork,
  shareHref,
  useInviteLink,
  useShareMessages,
} from '@gitroom/frontend/components/tadween/referral/referral.link.card';
import type { PartnerMe } from '@gitroom/frontend/components/tadween/referral/partners.api';

const GiftBody: FC<{ data: PartnerMe; onClose: () => void }> = ({ data, onClose }) => {
  const t = useT();
  const toast = useToaster();
  const user = useUser();
  const prelaunch = !user?.paymentsEnabled;
  const terms = programTerms(data);
  const link = useInviteLink(data.code);
  const { subject, messages } = useShareMessages({
    link,
    friendCredits: data.friendCredits,
    trialDays: data.trialDays,
    prelaunch,
  });
  const [network, setNetwork] = useState<ShareNetwork>('email');
  // what the person typed, per network; the default message until then
  const [edited, setEdited] = useState<Partial<Record<ShareNetwork, string>>>({});
  const message = edited[network] ?? messages[network];
  const label = (n: ShareNetwork) =>
    n === 'email' ? t('tdw_gift_email', 'Email') : SHARE_LABELS[n];

  return (
    <div className="tdw-gift">
      {data.status === 'SUSPENDED' ? (
        <Banner tone="warning" title={t('tdw_ref_suspended', 'Your referral link is paused.')}>
          {t('tdw_ref_suspended_body', 'Contact support to reactivate it.')}
        </Banner>
      ) : null}
      <p className="tdw-gift-terms">
        <span>
          {prelaunch ? t('tdw_gift_they_prelaunch', 'They skip') : t('tdw_gift_they', 'They get')}{' '}
          <strong>
            {prelaunch
              ? t('tdw_gift_waitlist', 'the waitlist')
              : t('tdw_gift_credits', '{{n}} AI credits', { n: data.friendCredits.toLocaleString('en-US') })}
          </strong>
        </span>
        <span className="tdw-gift-terms-sep" aria-hidden="true" />
        <span>
          {t('tdw_gift_you', 'You earn')}{' '}
          <strong>
            {prelaunch
              ? t('tdw_gift_rate_prelaunch', '{{rate}}% after launch', { rate: terms.rate })
              : t('tdw_gift_rate', '{{rate}}% for {{months}} months', { rate: terms.rate, months: terms.months })}
          </strong>
        </span>
      </p>

      <div className="tdw-gift-link">
        <span className="tdw-gift-link-value tdw-ref-num">{link}</span>
        <CopyButton value={link} variant="ghost" size="sm" />
      </div>

      <div className="tdw-gift-tabs">
        <Tabs<ShareNetwork>
          value={network}
          onChange={setNetwork}
          tabs={SHARE_NETWORKS.map((n) => ({
            value: n,
            label: (
              <>
                {n === 'email' ? <Icon name="mail" size={18} /> : <ShareMark network={n} size={17} />}
                <span className="pz-sr">{label(n)}</span>
              </>
            ),
          }))}
        />
      </div>

      <div role="tabpanel" aria-label={label(network)} className="tdw-gift-preview">
        {network === 'email' ? (
          <div className="tdw-gift-subject">
            <span className="pz-sr">{t('tdw_gift_subject', 'Subject')}</span>
            {subject}
          </div>
        ) : null}
        <textarea
          className="tdw-gift-message"
          dir="auto"
          rows={network === 'email' ? 9 : 5}
          value={message}
          aria-label={t('tdw_gift_message', 'Message')}
          onChange={(e) => setEdited({ ...edited, [network]: e.target.value })}
        />
        {network === 'linkedin' ? (
          <p className="tdw-gift-note">
            {t(
              'tdw_gift_linkedin_note',
              'LinkedIn only takes the link, so we copy this message for you to paste into your post.'
            )}
          </p>
        ) : null}
      </div>

      <a
        className="pz-btn pz-btn-primary pz-btn-lg tdw-gift-share no-underline"
        href={link ? shareHref(network, { message, link, subject }) : undefined}
        target={network === 'email' ? undefined : '_blank'}
        rel="noopener noreferrer"
        aria-disabled={!link}
        onClick={() => {
          if (network === 'linkedin' && link) {
            copy(message);
            toast.show(t('tdw_gift_message_copied', 'Message copied. Paste it into your post.'));
          }
        }}
      >
        {network === 'email'
          ? t('tdw_gift_share_email', 'Share via email')
          : t('tdw_ref_share_on', 'Share on {{network}}', { network: label(network) })}
        <Icon name="arrow-up-right" className="tdw-flip" />
      </a>

      <Link href="/invite" className="tdw-gift-foot no-underline" onClick={onClose}>
        <Icon name="chart-column" size={18} />
        <span>{t('tdw_gift_track', 'Track your referrals and earnings')}</span>
        <Icon name="arrow-up-right" size={16} className="tdw-flip" />
      </Link>
    </div>
  );
};

export const InviteEarnDialog: FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const t = useT();
  const { data, error, isLoading } = usePartnerMe(open);
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      sheet={true}
      className="tdw-gift-dialog"
      title={t('tdw_gift_title', 'Gift a friend Tadween')}
    >
      {isLoading || (!data && !error) ? (
        <div className="tdw-gift">
          <Skeleton height={20} width="70%" />
          <Skeleton height={44} radius={12} />
          <Skeleton height={180} radius={12} />
        </div>
      ) : error || !data ? (
        <TadweenEmptyState
          size="sm"
          icon="gift"
          title={t('tdw_ref_off_title', "Invite & earn isn't available")}
          body={t('tdw_ref_off_body', "The referral program isn't switched on for this workspace yet.")}
        />
      ) : (
        <GiftBody data={data} onClose={onClose} />
      )}
    </Dialog>
  );
};
