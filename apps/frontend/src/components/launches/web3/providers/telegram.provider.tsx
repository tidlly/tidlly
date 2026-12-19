'use client';

import React, { FC, useCallback, useEffect, useRef, useState } from 'react';
import { Web3ProviderInterface } from '@gitroom/frontend/components/launches/web3/web3.provider.interface';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { timer } from '@gitroom/helpers/utils/timer';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import useSWR from 'swr';
import {
  Button,
  Icon,
  SegmentedControl,
  Spinner,
  TidllyScope,
  Tooltip,
} from '@gitroom/frontend/components/tidlly/ui';
import { CopyField } from '@gitroom/frontend/components/tidlly/settings/settings.nav';

interface TelegramLink {
  url: string;
  qrCode: string;
}

const useTelegramLinks = () => {
  const fetch = useFetch();
  return useSWR<{
    username: string;
    channel: TelegramLink;
    group: TelegramLink;
  }>(
    '/integrations/telegram/links',
    async () => {
      return (await fetch('/integrations/telegram/links')).json();
    },
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      revalidateIfStale: false,
    }
  );
};
export const TelegramProvider: FC<Web3ProviderInterface> = (props) => {
  const { onComplete, nonce } = props;
  // The server makes the connect word and the state ("<word>||<state>", see
  // TelegramProvider.generateAuthUrl): the bot pairs the chat under that word,
  // and the connect call needs the state the auth URL stored
  const [pairWord, state] = nonce.split('||');
  const { telegramBotName } = useVariables();
  const fetch = useFetch();
  const word = useRef(pairWord);
  const stop = useRef(false);
  const run = useRef(0);
  const [step, setStep] = useState(false);
  const [tab, setTab] = useState<'channel' | 'group'>('channel');
  const [slow, setSlow] = useState(false);
  const slowTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const { data: links, isLoading } = useTelegramLinks();
  async function* load() {
    let id = '';
    while (true) {
      const data = await (
        await fetch(
          `/integrations/telegram/updates?word=${word.current}${
            id ? `&id=${id}` : ''
          }`
        )
      ).json();
      if (data.lastChatId) {
        id = data.lastChatId;
      }
      yield data;
    }
  }
  const t = useT();
  const risk = t(
    'telegram_search_risk',
    'Make sure the bot you add has exactly the username shown here.\nAdding any other bot gives a third party access to your channel or group.'
  );

  const loadAll = async () => {
    stop.current = false;
    const current = ++run.current;
    setStep(true);
    clearTimeout(slowTimer.current);
    slowTimer.current = setTimeout(() => setSlow(true), 60000);
    const generator = load();
    for await (const data of generator) {
      if (stop.current || current !== run.current) {
        return;
      }
      if (data.chatId) {
        onComplete(data.chatId, state);
        return;
      }
      await timer(2000);
    }
  };
  const back = useCallback(() => {
    run.current++;
    clearTimeout(slowTimer.current);
    setSlow(false);
    setStep(false);
  }, []);
  useEffect(() => {
    return () => {
      stop.current = true;
      clearTimeout(slowTimer.current);
    };
  }, []);
  // Tadween: the dialog is built from the UI kit (app/tidlly/telegram.scss)
  return (
    <TidllyScope>
      <div className="tdw-telegram">
        {!step && isLoading && (
          <div className="tdw-telegram-loading">
            <Spinner size={24} label={t('loading', 'Loading')} />
          </div>
        )}
        {!step && !!links?.[tab]?.url && (
          <>
            <SegmentedControl
              label={t('telegram_chat_type', 'Chat type')}
              value={tab}
              onChange={setTab}
              options={[
                { value: 'channel', label: t('telegram_channel_tab', 'Channel') },
                { value: 'group', label: t('telegram_group_tab', 'Group') },
              ]}
            />
            <div className="tdw-telegram-option">
              <p className="tdw-telegram-hint">
                {t('telegram_option_qr', 'Scan the QR code with your phone')}
              </p>
              <img src={links[tab].qrCode} alt="" className="tdw-telegram-qr" />
            </div>
            <div className="tdw-telegram-or" role="separator">
              <span>{t('or', 'or')}</span>
            </div>
            <div className="tdw-telegram-option">
              <p className="tdw-telegram-hint">
                {t(
                  'telegram_option_link',
                  'Open the link on a device where Telegram is installed'
                )}
              </p>
              <a
                className="pz-btn pz-btn-secondary pz-btn-md no-underline"
                href={links[tab].url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icon name="send" />
                {t('telegram_open_in_telegram', 'Open in Telegram')}
              </a>
            </div>
            <div className="tdw-telegram-or" role="separator">
              <span>{t('or', 'or')}</span>
            </div>
            <div className="tdw-telegram-option">
              <p className="tdw-telegram-hint">
                {tab === 'channel'
                  ? t(
                      'telegram_option_search_channel',
                      'Search for the bot in Telegram and add it as an admin of your channel'
                    )
                  : t(
                      'telegram_option_search_group',
                      'Search for the bot in Telegram and add it as an admin of your group'
                    )}
              </p>
              <span className="tdw-telegram-bot">
                <strong>
                  <bdi>@{links.username}</bdi>
                </strong>
                <Tooltip label={risk}>
                  <span className="tdw-telegram-risk" tabIndex={0}>
                    <Icon name="triangle-alert" size={16} label={risk} />
                  </span>
                </Tooltip>
              </span>
            </div>
            <div className="tdw-telegram-foot">
              <Button variant="primary" iconEnd="arrow-right" onClick={loadAll}>
                {t('telegram_bot_added', 'I added the bot, continue')}
              </Button>
            </div>
          </>
        )}
        {!isLoading && !links?.[tab]?.url && (
          <p className="tdw-telegram-hint">
            {t('please_add', 'Please add')}{' '}
            <strong>
              <bdi>@{telegramBotName}</bdi>
            </strong>{' '}
            {t(
              'to_your_telegram_group_channel_and_click_here',
              'to your\n          telegram group / channel and click here:'
            )}
          </p>
        )}
        {!step && !isLoading && !links?.[tab]?.url && (
          <Button variant="primary" icon="send" onClick={loadAll}>
            {t('connect_telegram', 'Connect Telegram')}
          </Button>
        )}
        {step && (
          <>
            <p className="tdw-telegram-hint">
              {t(
                'please_add_the_following_command_in_your_chat',
                'Please add the following command in your chat:'
              )}
            </p>
            <CopyField value={`/connect ${word.current}`} label={t('copy', 'Copy')} />
            {slow && (
              <p className="tdw-telegram-hint">
                {t(
                  'telegram_still_waiting',
                  'Still waiting? Check that the bot is an admin of the chat where you posted the command.'
                )}
              </p>
            )}
            {!!links?.[tab]?.url && (
              <div className="tdw-telegram-foot is-start">
                <Button variant="ghost" icon="arrow-left" onClick={back}>
                  {t('back', 'Back')}
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </TidllyScope>
  );
};
