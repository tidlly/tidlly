'use client';

import React, { FC, useCallback, useMemo, useState } from 'react';
import { useUser } from '@gitroom/frontend/components/layout/user.context';
import { useRouter } from 'next/navigation';
import { deleteDialog } from '@gitroom/react/helpers/delete.dialog';
import { useModals } from '@gitroom/frontend/components/layout/new-modal';
import { SubmitHandler, useForm } from 'react-hook-form';
import { classValidatorResolver } from '@hookform/resolvers/class-validator';
import { GeneratorDto } from '@gitroom/nestjs-libraries/dtos/generator/generator.dto';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import {
  Button as TdwButton,
  Checkbox as TdwCheckbox,
  IconButton,
  Select as TdwSelect,
  TidllyScope,
  Textarea as TdwTextarea,
} from '@gitroom/frontend/components/tidlly/ui';
import {
  CalendarWeekProvider,
  useCalendar,
} from '@gitroom/frontend/components/launches/calendar.context';
import dayjs from 'dayjs';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { AddEditModal } from '@gitroom/frontend/components/new-launch/add.edit.modal';
import { hasUnsavedPostChanges } from '@gitroom/frontend/components/new-launch/store';
import { useToaster } from '@gitroom/react/toaster/toaster';

const FirstStep: FC = (props) => {
  const { integrations, reloadCalendarView } = useCalendar();
  const modal = useModals();
  const fetch = useFetch();
  const toaster = useToaster();
  const [loading, setLoading] = useState(false);
  const [showStep, setShowStep] = useState('');
  const t = useT();
  const resolver = useMemo(() => {
    return classValidatorResolver(GeneratorDto);
  }, []);
  const form = useForm({
    mode: 'all',
    resolver,
    values: {
      research: '',
      isPicture: false,
      format: 'one_short',
      tone: 'personal',
    },
  });
  const [research, format, tone, isPicture] = form.watch([
    'research',
    'format',
    'tone',
    'isPicture',
  ]);
  const generateStep = useCallback(
    async (reader: ReadableStreamDefaultReader) => {
      const decoder = new TextDecoder('utf-8');
      let lastResponse = {} as any;
      // eslint-disable-next-line no-constant-condition
      while (true) {
        const { done, value } = await reader.read();
        if (done) return lastResponse.data.output;

        // Convert chunked binary data to string
        const chunkStr = decoder.decode(value, {
          stream: true,
        });
        for (const chunk of chunkStr
          .split('\n')
          .filter((f) => f && f.indexOf('{') > -1)) {
          let data: any;
          try {
            data = JSON.parse(chunk);
          } catch (e) {
            /** ignore partial / unparseable chunks **/
            continue;
          }

          // Server emits this when a node in the generation graph throws.
          if (data?.error) {
            throw new Error(
              data.message ||
                t('generation_failed', 'Failed to generate posts, please try again.')
            );
          }

          {
            switch (data.name) {
              case 'agent':
                setShowStep(t('agent_starting', 'Agent starting'));
                break;
              case 'research':
                setShowStep(
                  t('researching_your_content', 'Researching your content...')
                );
                break;
              case 'find-category':
                setShowStep(
                  t(
                    'understanding_the_category',
                    'Understanding the category...'
                  )
                );
                break;
              case 'find-topic':
                setShowStep(t('finding_the_topic', 'Finding the topic...'));
                break;
              case 'find-popular-posts':
                setShowStep(
                  t(
                    'finding_popular_posts_to_match_with',
                    'Finding popular posts to match with...'
                  )
                );
                break;
              case 'generate-hook':
                setShowStep(t('generating_hook', 'Generating hook...'));
                break;
              case 'generate-content':
                setShowStep(t('generating_content', 'Generating content...'));
                break;
              case 'generate-picture':
                setShowStep(t('generating_pictures', 'Generating pictures...'));
                break;
              case 'upload-pictures':
                setShowStep(t('uploading_pictures', 'Uploading pictures...'));
                break;
              case 'post-time':
                setShowStep(
                  t('finding_time_to_post', 'Finding time to post...')
                );
                break;
            }
            lastResponse = data;
          }
        }
      }
    },
    [t]
  );
  const onSubmit: SubmitHandler<{
    research: string;
  }> = useCallback(
    async (value) => {
      setLoading(true);
      try {
        const response = await fetch('/posts/generator', {
          method: 'POST',
          body: JSON.stringify(value),
        });
        if (!response.body) {
          throw new Error(
            t('generation_failed', 'Failed to generate posts, please try again.')
          );
        }
        const reader = response.body.getReader();
        const load = await generateStep(reader);
        if (!load?.content) {
          throw new Error(
            t('generation_failed', 'Failed to generate posts, please try again.')
          );
        }
        const messages = load.content.map((p: any, index: number) => {
          if (index === 0) {
            return {
              content: load.hook + '\n' + p.content,
              ...(p?.image?.path
                ? {
                    image: [p.image],
                  }
                : {}),
            };
          }
          return {
            content: p.content,
            ...(p?.image?.path
              ? {
                  image: [p.image],
                }
              : {}),
          };
        });
        setShowStep('');
        modal.openModal({
          id: 'add-edit-modal',
          closeOnClickOutside: true,
          removeLayout: true,
          drawer: true,
          closeOnEscape: false,
          withCloseButton: false,
          askClose: hasUnsavedPostChanges,
          fullScreen: true,
          classNames: {
            modal: 'w-[100%] max-w-[1400px] text-textColor',
          },
          children: (
            <AddEditModal
              allIntegrations={integrations.map((p) => ({
                ...p,
              }))}
              integrations={integrations.slice(0).map((p) => ({
                ...p,
              }))}
              mutate={reloadCalendarView}
              date={dayjs.utc(load.date).local()}
              reopenModal={() => ({})}
              onlyValues={messages}
            />
          ),
          size: '80%',
        });
      } catch (e: any) {
        toaster.show(
          e?.message ||
            t('generation_failed', 'Failed to generate posts, please try again.'),
          'warning'
        );
      } finally {
        setShowStep('');
        setLoading(false);
      }
    },
    [integrations, reloadCalendarView, fetch, generateStep, modal, toaster, t]
  );
  // the same values the form always sent (GeneratorDto)
  const formats = [
    { value: 'one_short', label: t('short_post', 'Short post') },
    { value: 'one_long', label: t('long_post', 'Long post') },
    {
      value: 'thread_short',
      label: t('a_thread_with_short_posts', 'A thread with short posts'),
    },
    {
      value: 'thread_long',
      label: t('a_thread_with_long_posts', 'A thread with long posts'),
    },
  ];
  const tones = [
    {
      value: 'personal',
      label: t(
        'personal_voice_i_am_happy_to_announce',
        'Personal voice ("I am happy to announce")'
      ),
    },
    {
      value: 'company',
      label: t(
        'company_voice_we_are_happy_to_announce',
        'Company voice ("We are happy to announce")'
      ),
    },
  ];
  return (
    <TidllyScope>
      <form
        className="tdw-modal-form tdw-gen-form"
        onSubmit={form.handleSubmit(onSubmit)}
        aria-busy={loading || undefined}
      >
        <TdwTextarea
          label={t('write_anything', 'Write anything')}
          rows={5}
          disabled={loading}
          placeholder={t(
            'you_can_write_anything_you_want_and_also_add_links_we_will_do_the_research_for_you',
            'You can write anything you want, and also add links, we will do the research for you...'
          )}
          error={
            form.formState.errors.research
              ? t('tdw_gen_research_short', 'Write at least 10 characters.')
              : undefined
          }
          {...form.register('research')}
        />
        <TdwSelect
          label={t('output_format', 'Output format')}
          options={formats}
          value={format}
          disabled={loading}
          onChange={(value) =>
            form.setValue('format', value, {
              shouldDirty: true,
              shouldValidate: true,
            })
          }
        />
        <TdwSelect
          label={t('tdw_gen_tone', 'Tone of voice')}
          options={tones}
          value={tone}
          disabled={loading}
          onChange={(value) =>
            form.setValue('tone', value, {
              shouldDirty: true,
              shouldValidate: true,
            })
          }
        />
        <TdwCheckbox
          label={t('add_pictures', 'Add pictures?')}
          checked={isPicture}
          disabled={loading}
          onChange={(value) =>
            form.setValue('isPicture', value, {
              shouldDirty: true,
              shouldValidate: true,
            })
          }
        />
        <div className="tdw-modal-foot">
          {/* what the generator is doing now, next to the busy button */}
          <p className="tdw-modal-lead is-start" role="status">
            {showStep}
          </p>
          <TdwButton
            type="submit"
            variant="primary"
            icon="sparkles"
            disabled={research.length < 10}
            loading={loading}
          >
            {t('generate', 'Generate')}
          </TdwButton>
        </div>
      </form>
    </TidllyScope>
  );
};
export const GeneratorPopup = () => {
  return <FirstStep />;
};
export const GeneratorComponent = () => {
  const t = useT();
  const user = useUser();
  const router = useRouter();
  const modal = useModals();
  const all = useCalendar();
  const generate = useCallback(async () => {
    if (!user?.tier?.ai) {
      if (
        await deleteDialog(
          t('upgrade_required', 'You need to upgrade to use this feature'),
          t('move_to_billing', 'Move to billing'),
          t('payment_required', 'Payment Required')
        )
      ) {
        router.push('/billing');
      }
      return;
    }
    modal.openModal({
      title: t('generate_posts', 'Generate Posts'),
      withCloseButton: true,
      children: (
        <CalendarWeekProvider {...all}>
          <GeneratorPopup />
        </CalendarWeekProvider>
      ),
    });
  }, [user, all]);
  // Named by its aria-label; where a pointer can hover it, the toolbar shows
  // the kit tooltip around it (tidlly/workspace/toolbar.tsx), so no native one.
  // Its own .tdw-ui scope: the phone FAB (workspace.tsx) sits outside one.
  return (
    <TidllyScope className="flex">
      <IconButton
        icon="sparkles"
        variant="secondary"
        label={t('generate_posts', 'Generate Posts')}
        title={undefined}
        onClick={generate}
      />
    </TidllyScope>
  );
};
