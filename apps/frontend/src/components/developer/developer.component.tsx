'use client';

import { FC, useCallback, useState } from 'react';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import useSWR from 'swr';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { useDecisionModal, useModals } from '@gitroom/frontend/components/layout/new-modal';
import {
  MediaBox,
  mediaLibrarySize,
} from '@gitroom/frontend/components/media/media.component';
import copy from 'copy-to-clipboard';
import { useBrandLinks } from '@gitroom/frontend/components/tidlly/instance/instance.settings';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { Button, Icon } from '@gitroom/frontend/components/tidlly/ui';

// The server's reason when it refused a save (field validation answers with a
// list of messages, each starting with the field's name)
const oauthAppError = (result: any) => {
  const messages: string[] = [result?.message].flat().filter(Boolean);
  return messages.some((m) => String(m).startsWith('redirectUrl'))
    ? 'The Redirect URL must be a full address starting with https:// or http://'
    : messages[0] || 'Failed to save the app';
};

const useOAuthApp = () => {
  const fetch = useFetch();
  const load = useCallback(async () => {
    const res = await fetch('/user/oauth-app');
    const text = await res.text();
    if (!text || text === 'null' || text === 'false') {
      return null;
    }
    return JSON.parse(text);
  }, []);
  return useSWR('oauth-app', load, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    revalidateIfStale: false,
  });
};

const CopyButton = ({
  text,
  label,
}: {
  text: string;
  label: string;
}) => {
  const toaster = useToaster();
  return (
    <Button
      variant="secondary"
      icon="copy"
      onClick={() => {
        copy(text);
        toaster.show(`${label} copied to clipboard`, 'success');
      }}
    >
      {label}
    </Button>
  );
};

export const DeveloperComponent: FC = () => {
  const brand = useBrandLinks();
  const fetch = useFetch();
  const toaster = useToaster();
  const decision = useDecisionModal();
  const modals = useModals();
  const t = useT();
  const { data: app, mutate } = useOAuthApp();
  const [plaintextSecret, setPlaintextSecret] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [redirectUrl, setRedirectUrl] = useState('');
  const [pictureId, setPictureId] = useState<string | undefined>(undefined);
  const [picturePath, setPicturePath] = useState<string | undefined>(undefined);

  const startEditing = useCallback(() => {
    if (!app) return;
    setName(app.name || '');
    setDescription(app.description || '');
    setRedirectUrl(app.redirectUrl || '');
    setPictureId(app.pictureId || undefined);
    setPicturePath(app.picture?.path || undefined);
    setEditing(true);
  }, [app]);

  const changeMedia = useCallback((selected: { id: string; path: string }[]) => {
    const media = Array.isArray(selected) ? selected[0] : selected;
    if (media) {
      setPictureId(media.id);
      setPicturePath(media.path);
    }
  }, []);

  const openMedia = useCallback(() => {
    modals.openModal({
      title: t('media_library', 'Media Library'),
      askClose: false,
      closeOnEscape: true,
      fullScreen: true,
      size: mediaLibrarySize(),
      height: mediaLibrarySize(),
      children: (close: () => void) => (
        <MediaBox
          setMedia={changeMedia}
          closeModal={close}
        />
      ),
    });
  }, [modals, t, changeMedia]);

  const createApp = useCallback(async () => {
    if (!name || !redirectUrl) {
      toaster.show('Name and Redirect URL are required', 'warning');
      return;
    }
    try {
      const response = await fetch('/user/oauth-app', {
        method: 'POST',
        body: JSON.stringify({
          name,
          description,
          redirectUrl,
          pictureId,
        }),
      });
      const result = await response.json();

      if (!response.ok) {
        toaster.show(oauthAppError(result), 'warning');
        return;
      }

      if (result.clientSecret) {
        setPlaintextSecret(result.clientSecret);
        toaster.show(
          'App created! Copy your client secret now - it will only be shown once.',
          'success'
        );
      }
      setCreating(false);
      mutate();
    } catch {
      toaster.show('Failed to create app', 'warning');
    }
  }, [name, description, redirectUrl, pictureId]);

  const updateApp = useCallback(async () => {
    try {
      const response = await fetch('/user/oauth-app', {
        method: 'PUT',
        body: JSON.stringify({
          name,
          description,
          redirectUrl,
          pictureId,
        }),
      });
      if (!response.ok) {
        toaster.show(oauthAppError(await response.json()), 'warning');
        return;
      }
      toaster.show('App updated', 'success');
      setEditing(false);
      mutate();
    } catch {
      toaster.show('Failed to update app', 'warning');
    }
  }, [name, description, redirectUrl, pictureId]);

  const rotateSecret = useCallback(async () => {
    const approved = await decision.open({
      title: 'Rotate Client Secret?',
      description:
        'This will generate a new client secret and invalidate the current one. Any integrations using the old secret will stop working.',
      approveLabel: 'Rotate',
      cancelLabel: 'Cancel',
    });
    if (!approved) return;
    try {
      const result = await (
        await fetch('/user/oauth-app/rotate-secret', { method: 'POST' })
      ).json();
      if (result.clientSecret) {
        setPlaintextSecret(result.clientSecret);
        toaster.show(
          'Secret rotated! Copy your new client secret now.',
          'success'
        );
        mutate();
      }
    } catch {
      toaster.show('Failed to rotate secret', 'warning');
    }
  }, [decision]);

  const deleteApp = useCallback(async () => {
    const approved = await decision.open({
      title: 'Delete OAuth App?',
      description:
        'This will delete the OAuth application and revoke all user authorizations. This action cannot be undone.',
      approveLabel: 'Delete',
      cancelLabel: 'Cancel',
    });
    if (!approved) return;
    try {
      await fetch('/user/oauth-app', { method: 'DELETE' });
      toaster.show('OAuth app deleted', 'success');
      setPlaintextSecret(null);
      mutate();
    } catch {
      toaster.show('Failed to delete app', 'warning');
    }
  }, [decision]);

  if (app === undefined) {
    return null;
  }

  // No app yet — show create prompt
  if (!app && !creating) {
    return (
      <div className="flex flex-col gap-[40px]">
        <div className="text-[14px] text-textColor leading-[1.7]">
          {t(
            'oauth_app_note_line1',
            'Create an OAuth App to let other users authorize your product to post on their behalf.'
          )}
          <br />
          {t(
            'oauth_app_note_line2',
            'After a user completes the OAuth2 flow, you receive a pos_ prefixed token that works everywhere an API Key does — API, MCP, and CLI.'
          )}
        </div>
        <div className="bg-newBgColorInner rounded-[12px] border border-newBorder overflow-hidden">
          <div className="bg-newBgColorInner px-[20px] mobile:px-[14px] py-[14px] border-b border-newBorder flex items-start justify-between gap-[12px] mobile:flex-col">
            <div>
              <div className="text-[15px] font-[600]">
                {t('oauth_application', 'OAuth Application')}
              </div>
              <div className="text-[13px] text-customColor18 mt-[2px]">
                {t(
                  'create_an_oauth_application',
                  'Create an OAuth application to allow third-party integrations on behalf of your users.'
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-[6px] shrink-0 pt-[2px]">
              {!!brand.docs() && (
              <a
                className="pz-btn pz-btn-ghost pz-btn-sm no-underline"
                href={brand.docs('/public-api/oauth')}
                target="_blank"
                rel="noreferrer"
              >
                <Icon name="external-link" />
                {t('read_the_docs', 'Docs')}
              </a>
              )}
            </div>
          </div>
          <div className="p-[20px]">
            <Button
              variant="primary"
              icon="plus"
              onClick={() => setCreating(true)}
            >
              {t('create_oauth_app', 'Create OAuth App')}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Create form
  if (creating && !app) {
    return (
      <div className="flex flex-col gap-[40px]">
        <div className="text-[14px] text-textColor leading-[1.7]">
          {t(
            'oauth_app_note_line1',
            'Create an OAuth App to let other users authorize your product to post on their behalf.'
          )}
          <br />
          {t(
            'oauth_app_note_line2',
            'After a user completes the OAuth2 flow, you receive a pos_ prefixed token that works everywhere an API Key does — API, MCP, and CLI.'
          )}
        </div>
        <div className="bg-newBgColorInner rounded-[12px] border border-newBorder overflow-hidden">
          <div className="bg-newBgColorInner px-[20px] py-[14px] border-b border-newBorder">
            <div className="text-[15px] font-[600]">
              {t('create_oauth_app', 'Create OAuth App')}
            </div>
            <div className="text-[13px] text-customColor18 mt-[2px]">
              {t(
                'fill_in_the_details_for_your_oauth_application',
                'Fill in the details for your OAuth application.'
              )}
            </div>
          </div>
          <div className="p-[20px] mobile:p-[14px] flex flex-col gap-[16px]">
            <div className="flex flex-col gap-[6px]">
              <label className="text-[13px] font-[600] text-customColor18">
                {t('app_name', 'App Name')} *
              </label>
              <input
                className="bg-newBgColorInner border border-newBorder rounded-[8px] px-[16px] h-[44px] text-textColor outline-none"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="My Application"
                maxLength={100}
              />
            </div>
            <div className="flex flex-col gap-[6px]">
              <label className="text-[13px] font-[600] text-customColor18">
                {t('description', 'Description')}
              </label>
              <textarea
                className="bg-newBgColorInner border border-newBorder rounded-[8px] p-[16px] text-textColor outline-none min-h-[80px]"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what your app does"
                maxLength={500}
              />
            </div>
            <div className="flex flex-col gap-[6px]">
              <label className="text-[13px] font-[600] text-customColor18">
                {t('profile_picture', 'Profile Picture')}
              </label>
              <div className="flex items-center gap-[12px]">
                {picturePath ? (
                  <img
                    src={picturePath}
                    alt="App picture"
                    className="w-[48px] h-[48px] rounded-full object-cover"
                  />
                ) : (
                  <div className="w-[48px] h-[48px] rounded-full bg-btnSimple flex items-center justify-center text-customColor18">
                    ?
                  </div>
                )}
                <Button variant="secondary" icon="image" onClick={openMedia}>
                  {t('choose_image', 'Choose Image')}
                </Button>
              </div>
            </div>
            <div className="flex flex-col gap-[6px]">
              <label className="text-[13px] font-[600] text-customColor18">
                {t('redirect_url', 'Redirect URL')} *
              </label>
              <input
                className="bg-newBgColorInner border border-newBorder rounded-[8px] px-[16px] h-[44px] text-textColor outline-none"
                value={redirectUrl}
                onChange={(e) => setRedirectUrl(e.target.value)}
                placeholder="https://yourapp.com/callback"
              />
            </div>
            <div className="flex flex-wrap gap-[8px]">
              <Button variant="primary" onClick={createApp}>
                {t('create', 'Create')}
              </Button>
              <Button variant="secondary" onClick={() => setCreating(false)}>
                {t('cancel', 'Cancel')}
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // App exists — show details
  return (
    <div className="flex flex-col gap-[40px]">
      <div className="text-[14px] text-textColor leading-[1.7]">
        {t(
          'oauth_app_note_line1',
          'Create an OAuth App to let other users authorize your product to post on their behalf.'
        )}
        <br />
        {t(
          'oauth_app_note_line2',
          'After a user completes the OAuth2 flow, you receive a pos_ prefixed token that works everywhere an API Key does — API, MCP, and CLI.'
        )}
      </div>
      {/* App details / edit */}
      <div className="bg-newBgColorInner rounded-[12px] border border-newBorder overflow-hidden">
        <div className="bg-newBgColorInner px-[20px] mobile:px-[14px] py-[14px] border-b border-newBorder flex items-start justify-between gap-[12px] mobile:flex-col">
          <div>
            <div className="text-[15px] font-[600]">
              {t('oauth_application', 'OAuth Application')}
            </div>
            <div className="text-[13px] text-customColor18 mt-[2px]">
              {t(
                'manage_your_oauth_application',
                'Manage your OAuth application for third-party integrations.'
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-[6px] shrink-0 pt-[2px]">
            {!!brand.docs() && (
            <a
              className="pz-btn pz-btn-ghost pz-btn-sm no-underline"
              href={brand.docs('/public-api/oauth')}
              target="_blank"
              rel="noreferrer"
            >
              <Icon name="external-link" />
              {t('read_the_docs', 'Docs')}
            </a>
            )}
          </div>
        </div>

        {editing ? (
          <div className="p-[20px] mobile:p-[14px] flex flex-col gap-[16px]">
            <div className="flex flex-col gap-[6px]">
              <label className="text-[13px] font-[600] text-customColor18">
                {t('app_name', 'App Name')} *
              </label>
              <input
                className="bg-newBgColorInner border border-newBorder rounded-[8px] px-[16px] h-[44px] text-textColor outline-none"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="My Application"
                maxLength={100}
              />
            </div>
            <div className="flex flex-col gap-[6px]">
              <label className="text-[13px] font-[600] text-customColor18">
                {t('description', 'Description')}
              </label>
              <textarea
                className="bg-newBgColorInner border border-newBorder rounded-[8px] p-[16px] text-textColor outline-none min-h-[80px]"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what your app does"
                maxLength={500}
              />
            </div>
            <div className="flex flex-col gap-[6px]">
              <label className="text-[13px] font-[600] text-customColor18">
                {t('profile_picture', 'Profile Picture')}
              </label>
              <div className="flex items-center gap-[12px]">
                {picturePath ? (
                  <img
                    src={picturePath}
                    alt="App picture"
                    className="w-[48px] h-[48px] rounded-full object-cover"
                  />
                ) : (
                  <div className="w-[48px] h-[48px] rounded-full bg-btnSimple flex items-center justify-center text-customColor18">
                    ?
                  </div>
                )}
                <Button variant="secondary" icon="image" onClick={openMedia}>
                  {t('choose_image', 'Choose Image')}
                </Button>
              </div>
            </div>
            <div className="flex flex-col gap-[6px]">
              <label className="text-[13px] font-[600] text-customColor18">
                {t('redirect_url', 'Redirect URL')} *
              </label>
              <input
                className="bg-newBgColorInner border border-newBorder rounded-[8px] px-[16px] h-[44px] text-textColor outline-none"
                value={redirectUrl}
                onChange={(e) => setRedirectUrl(e.target.value)}
                placeholder="https://yourapp.com/callback"
              />
            </div>
            <div className="flex flex-wrap gap-[8px]">
              <Button variant="primary" onClick={updateApp}>
                {t('save', 'Save')}
              </Button>
              <Button variant="secondary" onClick={() => setEditing(false)}>
                {t('cancel', 'Cancel')}
              </Button>
            </div>
          </div>
        ) : (
          <div className="p-[20px] mobile:p-[14px] flex flex-col gap-[16px]">
            <div className="flex items-center gap-[12px]">
              {app.picture?.path ? (
                <img
                  src={app.picture.path}
                  alt={app.name}
                  className="w-[48px] h-[48px] rounded-full object-cover"
                />
              ) : (
                <div className="w-[48px] h-[48px] rounded-full bg-btnSimple flex items-center justify-center text-customColor18 text-[18px] font-[600]">
                  {app.name?.[0]?.toUpperCase() || '?'}
                </div>
              )}
              <div>
                <div className="text-[15px] font-[600]">{app.name}</div>
                {app.description && (
                  <div className="text-customColor18 text-[13px]">
                    {app.description}
                  </div>
                )}
              </div>
            </div>
            <div className="flex flex-col gap-[4px]">
              <div className="text-[13px] font-[600] text-customColor18">
                {t('redirect_url', 'Redirect URL')}
              </div>
              <div className="text-[14px] break-all">{app.redirectUrl}</div>
            </div>
            <div className="flex flex-wrap gap-[8px]">
              <Button variant="secondary" icon="pencil" onClick={startEditing}>
                {t('edit_app', 'Edit App')}
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Credentials */}
      <div className="bg-newBgColorInner rounded-[12px] border border-newBorder overflow-hidden">
        <div className="bg-newBgColorInner px-[20px] py-[14px] border-b border-newBorder">
          <div className="text-[15px] font-[600]">
            {t('credentials', 'Credentials')}
          </div>
        </div>
        <div className="p-[20px] mobile:p-[14px] flex flex-col gap-[16px]">
          <div className="flex flex-col gap-[6px]">
            <div className="text-[13px] font-[600] text-customColor18">
              {t('client_id', 'Client ID')}
            </div>
            <div className="bg-newBgColorInner border border-newBorder rounded-[8px] px-[16px] h-[44px] flex items-center overflow-hidden">
              <code className="text-[14px] flex-1 truncate">{app.clientId}</code>
            </div>
          </div>
          <div className="flex flex-col gap-[6px]">
            <div className="text-[13px] font-[600] text-customColor18">
              {t('client_secret', 'Client Secret')}
            </div>
            <div className="bg-newBgColorInner border border-newBorder rounded-[8px] px-[16px] h-[44px] mobile:h-auto mobile:min-h-[44px] mobile:py-[10px] flex items-center overflow-hidden">
              {plaintextSecret ? (
                <code className="text-[14px] flex-1 truncate">
                  {plaintextSecret}
                </code>
              ) : (
                <span className="text-customColor18 text-[13px]">
                  {t(
                    'secret_only_shown_on_creation',
                    'Secret is only shown on creation or rotation'
                  )}
                </span>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-[8px]">
            <CopyButton text={app.clientId} label={t('copy_id', 'Copy ID')} />
            {plaintextSecret && (
              <CopyButton
                text={plaintextSecret}
                label={t('copy_secret', 'Copy Secret')}
              />
            )}
            <Button variant="secondary" icon="refresh-cw" onClick={rotateSecret}>
              {t('rotate_secret', 'Rotate Secret')}
            </Button>
            <Button variant="destructive" icon="trash-2" onClick={deleteApp}>
              {t('delete_app', 'Delete App')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
