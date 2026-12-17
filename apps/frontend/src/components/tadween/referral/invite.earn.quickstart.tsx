'use client';

// Invite & earn → Quickstart: three cards, each a small line drawing built
// from kit icons, channel marks and the Tadween mark, a title, one line and
// the next step: copy the link, open the logo files, choose how to be paid.
// The drawings are decoration (aria-hidden). Styles: app/tadween/referral.scss.
import React, { FC, ReactNode } from 'react';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { Button, cx, Icon } from '@gitroom/frontend/components/tadween/ui';
import { Logo } from '@gitroom/frontend/components/new-layout/logo';
import {
  CopyButton,
  ShareMark,
} from '@gitroom/frontend/components/tadween/referral/referral.link.card';

// The share grid: channel marks and icons on some tiles, the rest empty
const SHARE_TILES: (ReactNode | null)[] = [
  null,
  <ShareMark key="li" network="linkedin" size={18} />,
  null,
  <Icon key="msg" name="message-circle" size={18} />,
  <Icon key="mail" name="mail" size={18} />,
  null,
  <ShareMark key="x" network="x" size={16} />,
  null,
  null,
  <Icon key="link" name="link" size={18} />,
  null,
  <ShareMark key="wa" network="whatsapp" size={18} />,
];

const ShareArt: FC = () => (
  <div className="tdw-qs-grid" aria-hidden="true">
    {SHARE_TILES.map((tile, i) => (
      <span key={i} className={cx('tdw-qs-tile', tile && 'is-filled')}>
        {tile}
      </span>
    ))}
  </div>
);

const ResourcesArt: FC = () => (
  <div className="tdw-qs-orbit" aria-hidden="true">
    <span className="tdw-qs-dot is-a"><Icon name="file-text" size={18} /></span>
    <span className="tdw-qs-dot is-b" />
    <span className="tdw-qs-dot is-c" />
    <span className="tdw-qs-dot is-d"><Icon name="images" size={18} /></span>
    <span className="tdw-qs-dot is-e"><Icon name="palette" size={18} /></span>
    <span className="tdw-qs-dot is-f" />
    <span className="tdw-qs-core tdw-ref-logo"><Logo /></span>
  </div>
);

const PayoutArt: FC<{ multiplier: string | null }> = ({ multiplier }) => {
  const t = useT();
  return (
    <div className="tdw-qs-payout" aria-hidden="true">
      <span className="tdw-qs-card">
        <span className="tdw-qs-card-top">
          <span className="tdw-ref-logo is-sm"><Logo /></span>
          {multiplier ? <span className="tdw-qs-card-x tdw-ref-num">×{multiplier}</span> : null}
        </span>
        <span className="tdw-qs-card-label">{t('tdw_ref_qs_payouts', 'Payouts')}</span>
        <span className="tdw-qs-card-line">
          <Icon name="wallet" size={12} />
          {t('tdw_partners_method_balance', 'tidlly balance')}
        </span>
      </span>
      <span className="tdw-qs-link" />
      <span className="tdw-qs-chip">
        <Icon name="banknote" size={16} />
      </span>
    </div>
  );
};

const Card: FC<{ art: ReactNode; title: string; body: string; action: ReactNode }> = ({
  art,
  title,
  body,
  action,
}) => (
  <article className="tdw-qs-card-wrap">
    <div className="tdw-qs-art">{art}</div>
    <h3 className="tdw-qs-title">{title}</h3>
    <p className="tdw-qs-body">{body}</p>
    <div className="tdw-qs-action">{action}</div>
  </article>
);

export const InviteQuickstart: FC<{
  link: string;
  multiplier: string | null;
  onTab: (tab: 'resources' | 'settings') => void;
}> = ({ link, multiplier, onTab }) => {
  const t = useT();
  return (
    <div className="tdw-qs">
      <Card
        art={<ShareArt />}
        title={t('tdw_ref_qs_share_title', 'Share your link')}
        body={t(
          'tdw_ref_qs_share_body',
          'Send it to people who post on social media. Clicks and sign-ups from it show up on this page.'
        )}
        action={<CopyButton value={link} label={t('tdw_ref_copy_link', 'Copy link')} />}
      />
      <Card
        art={<ResourcesArt />}
        title={t('tdw_ref_qs_res_title', 'Program resources')}
        body={t('tdw_ref_qs_res_body', 'tidlly logos you can use in your posts and videos.')}
        action={
          <Button variant="primary" onClick={() => onTab('resources')}>
            {t('tdw_ref_qs_res_cta', 'View resources')}
          </Button>
        }
      />
      <Card
        art={<PayoutArt multiplier={multiplier} />}
        title={t('tdw_ref_qs_payout_title', 'Receive earnings')}
        body={
          multiplier
            ? t(
                'tdw_ref_qs_payout_body',
                'Commission goes to your tidlly balance at {{x}}× by default. You can switch to a monthly cash payout instead.',
                { x: multiplier }
              )
            : t('tdw_ref_qs_payout_body_short', 'Choose how you want to receive your commission.')
        }
        action={
          <Button onClick={() => onTab('settings')}>
            {t('tdw_ref_qs_payout_cta', 'Payout settings')}
          </Button>
        }
      />
    </div>
  );
};
