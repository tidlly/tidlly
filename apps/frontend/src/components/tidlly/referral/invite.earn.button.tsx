'use client';

// "Invite & earn" in the top bar (new-layout/layout.component.tsx): opens the
// gift dialog (invite.earn.dialog.tsx) with the link and ready-made messages;
// the dialog leads on to the full page (/invite). Shown while the `affiliate`
// switch is on, payments on or off; not for a waitlisted workspace (it never
// gets the top bar, and /partners/me is closed to it). A quiet pill with the
// gift on desktop; in the phone layout the gift alone stays in the compact
// bar (Upgrade moves to More there). Styles: app/tidlly/consistency.scss.
import { FC, useState } from 'react';
import { useUser } from '@gitroom/frontend/components/layout/user.context';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useFeatures } from '@gitroom/frontend/components/tidlly/instance/instance.settings';
import { Icon } from '@gitroom/frontend/components/tidlly/ui';
import { InviteEarnDialog } from '@gitroom/frontend/components/tidlly/referral/invite.earn.dialog';

export const InviteEarnButton: FC = () => {
  const t = useT();
  const user = useUser();
  const isOn = useFeatures();
  const [open, setOpen] = useState(false);
  const label = t('tdw_invite_earn', 'Invite & earn');
  if (!user?.orgId || user.waitlisted || !isOn('affiliate')) {
    return null;
  }
  return (
    <>
      <button
        type="button"
        className="tdw-invite-pill"
        aria-label={label}
        aria-haspopup="dialog"
        title={label}
        onClick={() => setOpen(true)}
      >
        <Icon name="gift" size={16} />
        <span className="tdw-invite-label">{label}</span>
      </button>
      <InviteEarnDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
};
