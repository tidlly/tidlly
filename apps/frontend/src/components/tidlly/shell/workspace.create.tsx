'use client';

// New workspaces (Business and Agency plans): how many the current
// workspace's plan covers (GET /user/workspaces) and the dialog that adds one
// (POST /user/workspaces), then switches to it as the workspace list does.
// The new workspace runs on the same plan: its channels and AI credits count
// against the workspace that pays.
import React, { FC, FormEvent, useCallback, useState } from 'react';
import useSWR from 'swr';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useUser } from '@gitroom/frontend/components/layout/user.context';
import { Button, Dialog, Input } from '@gitroom/frontend/components/tidlly/ui';

export interface WorkspaceAllowance {
  billingWorkspaceId: string;
  used: number;
  // -1: no limit
  limit: number;
  admin: boolean;
  canCreate: boolean;
  // active channels across all of the plan's workspaces
  channelsUsed: number;
}

export const useWorkspaceAllowance = () => {
  const fetch = useFetch();
  const user = useUser();
  const load = useCallback(async (path: string) => {
    const res = await fetch(path);
    if (!res.ok) {
      throw new Error(path);
    }
    return (await res.json()) as WorkspaceAllowance;
  }, []);
  return useSWR(user?.orgId ? '/user/workspaces' : null, load, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  });
};

// Whether the workspace list offers "New workspace": to an admin of a plan
// that covers more than one workspace (full or not: a full one leads to an
// upgrade)
export const offersNewWorkspace = (allowance?: WorkspaceAllowance) =>
  !!allowance && allowance.admin && allowance.limit !== 1;

export const NewWorkspaceDialog: FC<{
  open: boolean;
  onClose: () => void;
  sheet?: boolean;
}> = ({ open, onClose, sheet }) => {
  const t = useT();
  const fetch = useFetch();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const close = () => {
    if (saving) {
      return;
    }
    setName('');
    setError('');
    onClose();
  };

  const create = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError(t('tdw_workspace_name_required', 'Give the workspace a name.'));
      return;
    }
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/user/workspaces', {
        method: 'POST',
        body: JSON.stringify({ name: name.trim() }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body?.id) {
        setError(
          typeof body?.message === 'string'
            ? body.message
            : t(
                'tdw_workspace_create_failed',
                'The workspace could not be created. Try again.'
              )
        );
        setSaving(false);
        return;
      }
      // into the new workspace, as switching from the list does
      await fetch('/user/change-org', {
        method: 'POST',
        body: JSON.stringify({ id: body.id }),
      });
      window.location.assign('/');
    } catch {
      setError(
        t(
          'tdw_workspace_create_failed',
          'The workspace could not be created. Try again.'
        )
      );
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      size="sm"
      sheet={sheet}
      title={t('tdw_new_workspace', 'New workspace')}
      description={t(
        'tdw_new_workspace_desc',
        'A separate space for a brand or client, with its own channels, posts and team. It uses your plan, so its channels and AI credits count toward the plan’s limits.'
      )}
      footer={
        <>
          <Button variant="ghost" onClick={close} disabled={saving}>
            {t('tdw_cancel', 'Cancel')}
          </Button>
          <Button
            variant="primary"
            type="submit"
            form="tdw-new-workspace"
            loading={saving}
          >
            {t('tdw_create_workspace', 'Create workspace')}
          </Button>
        </>
      }
    >
      <form id="tdw-new-workspace" onSubmit={create} noValidate>
        <Input
          label={t('tdw_workspace_name', 'Workspace name')}
          placeholder={t('tdw_workspace_name_placeholder', 'e.g. Acme Coffee')}
          value={name}
          maxLength={60}
          autoFocus
          error={error || undefined}
          onChange={(e) => {
            setName(e.target.value);
            setError('');
          }}
        />
      </form>
    </Dialog>
  );
};
