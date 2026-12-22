'use client';

// Tidlly: the page an account deletion link opens (sent by a super admin from
// the admin console, AuthService.sendDeletionLink). Upstream's flow (v2.30.0):
// the link only works for the signed-in account it was sent to, is checked
// again on delete, and nothing is deleted before the person confirms. Laid
// out like the continue step's page card (app/tidlly/continue.scss).
import { FC, ReactNode, useCallback, useEffect, useState } from 'react';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import { setCookie } from '@gitroom/frontend/components/layout/layout.context';
import { useDeleteAccountInfo } from '@gitroom/frontend/components/settings/delete-account.component';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  TidllyScope,
} from '@gitroom/frontend/components/tidlly/ui';

type LinkState =
  | 'loading'
  | 'confirm'
  | 'expired'
  | 'other_account'
  | 'deleted'
  | 'already_deleted'
  | 'error';

const LinkCard: FC<{
  icon: string;
  tone: 'busy' | 'error' | 'success' | 'danger';
  title: ReactNode;
  body: ReactNode;
  action?: ReactNode;
  notes?: ReactNode[];
}> = ({ icon, tone, title, body, action, notes }) => (
  <TidllyScope className="tdw-continue-page">
    <div
      className={`tdw-continue-card tdw-continue-state is-${
        tone === 'danger' ? 'error' : tone
      }`}
      role={tone === 'error' ? 'alert' : tone === 'busy' ? 'status' : undefined}
      aria-busy={tone === 'busy' || undefined}
    >
      <EmptyState icon={icon} title={title} body={body} action={action} />
      {notes?.map((note, index) => (
        <p key={index} className="tdw-continue-note">
          {note}
        </p>
      ))}
    </div>
  </TidllyScope>
);

// The confirm step, mounted only for the signed-in account the valid link is
// for: what goes with the account comes from its own delete info
const ConfirmDeletion: FC<{
  expires: string;
  onDelete: () => Promise<void>;
}> = ({ expires, onDelete }) => {
  const t = useT();
  const [confirm, setConfirm] = useState(false);
  const { data: info } = useDeleteAccountInfo();

  return (
    <>
      <LinkCard
        icon="trash-2"
        tone="danger"
        title={t('tdw_delete_link_title', 'Delete your Tidlly account?')}
        body={t(
          'tdw_delete_link_what',
          'This deletes your account and the workspaces you own, with their channels and posts. In workspaces you joined, you are removed. This can’t be undone.'
        )}
        action={
          <Button
            variant="destructive"
            icon="trash-2"
            onClick={() => setConfirm(true)}
          >
            {t('tdw_delete_link_button', 'Delete my account')}
          </Button>
        }
        notes={[
          ...(info?.hasSubscription
            ? [
                t(
                  'tdw_delete_link_subscription',
                  'Your subscription is cancelled first, so you are not charged again.'
                ),
              ]
            : []),
          ...(info?.hasAdditionalMembers
            ? [
                t(
                  'tdw_delete_link_members',
                  'Your team members lose access to the workspaces you own.'
                ),
              ]
            : []),
          t('tdw_delete_link_valid_until', 'This link works until {{date}}.', {
            date: new Date(expires).toLocaleString(undefined, {
              dateStyle: 'medium',
              timeStyle: 'short',
            }),
            interpolation: { escapeValue: false },
          }),
        ]}
      />
      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title={t(
          'tdw_delete_link_confirm_title',
          'Delete your account for good?'
        )}
        description={t(
          'tdw_delete_link_confirm_desc',
          'You will be signed out, and your account, workspaces, channels and posts can’t be brought back.'
        )}
        confirmLabel={t('yes_delete_my_account', 'Yes, delete my account')}
        cancelLabel={t('cancel', 'Cancel')}
        onConfirm={onDelete}
      />
    </>
  );
};

export const DeleteAccountLink: FC<{ token: string; logged: boolean }> = ({
  token,
  logged,
}) => {
  const fetch = useFetch();
  const t = useT();
  const { isSecured } = useVariables();
  const [state, setState] = useState<LinkState>('loading');
  const [expires, setExpires] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      const status = await fetch('/public/delete-account-link', {
        method: 'POST',
        body: JSON.stringify({ token }),
      });
      if (status.ok && (await status.json()).deleted) {
        setState('already_deleted');
        return;
      }

      // the link works for the account it was sent to: sign in, come back
      if (!logged) {
        window.location.href = `/auth/login?returnUrl=${encodeURIComponent(
          window.location.href
        )}`;
        return;
      }

      const response = await fetch('/user/delete-account-link/check', {
        method: 'POST',
        body: JSON.stringify({ token }),
      });
      const data = response.ok ? await response.json() : {};
      if (data.valid) {
        setExpires(data.expires);
        setState('confirm');
        return;
      }
      setState(data.reason === 'other_account' ? 'other_account' : 'expired');
    })();
  }, [token, logged]);

  const deleteAccount = useCallback(async () => {
    const response = await fetch('/user/delete-account-link', {
      method: 'POST',
      body: JSON.stringify({ token }),
    });
    if (response.status !== 200 && response.status !== 201) {
      const { message } = await response.json().catch(() => ({
        message: '',
      }));
      setError(message);
      setState('error');
      return;
    }
    if (!isSecured) {
      setCookie('auth', '', -10);
    }
    setState('deleted');
  }, [token, isSecured]);

  const home = (
    <Button variant="secondary" onClick={() => (window.location.href = '/')}>
      {t('go_to_dashboard', 'Go to dashboard')}
    </Button>
  );

  if (state === 'loading') {
    return (
      <LinkCard
        icon="loader-circle"
        tone="busy"
        title={t('tdw_delete_link_checking', 'Checking your link')}
        body={t('please_wait', 'Please wait...')}
      />
    );
  }

  if (state === 'confirm') {
    return <ConfirmDeletion expires={expires} onDelete={deleteAccount} />;
  }

  if (state === 'deleted' || state === 'already_deleted') {
    return (
      <LinkCard
        icon="circle-check"
        tone="success"
        title={
          state === 'deleted'
            ? t('account_deleted', 'Your account has been deleted.')
            : t(
                'account_already_deleted',
                'This account has already been deleted.'
              )
        }
        body={t(
          'tdw_delete_link_deleted_body',
          'Thanks for trying Tidlly. You can close this page.'
        )}
      />
    );
  }

  return (
    <LinkCard
      icon="circle-x"
      tone="error"
      title={t('tdw_delete_link_invalid_title', 'This link can’t be used')}
      body={
        state === 'other_account'
          ? t(
              'deletion_link_other_account',
              'This deletion link belongs to another account. Log in to the account you want to delete and open the link again.'
            )
          : state === 'error'
          ? error ||
            t('could_not_delete_account', 'Could not delete your account')
          : t(
              'deletion_link_expired',
              'This deletion link has expired or is not valid. You can delete your account yourself from Settings in the app, or contact support for a new deletion link.'
            )
      }
      action={home}
    />
  );
};
