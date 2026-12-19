import React, { FC, useCallback } from 'react';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import useSWR from 'swr';
import { Button } from '@gitroom/react/form/button';
import clsx from 'clsx';
import { useModals } from '@gitroom/frontend/components/layout/new-modal';
import { TopTitle } from '@gitroom/frontend/components/launches/helpers/top.title.component';
import { array, boolean, object, string } from 'yup';
import { FormProvider, useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { AiTextarea } from '@gitroom/frontend/components/tidlly/instance/ai.guard';
import { Select } from '@gitroom/react/form/select';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { deleteDialog } from '@gitroom/react/helpers/delete.dialog';
import { TidllyEmptyState } from '@gitroom/frontend/components/tidlly/empty.state';
export const SignaturesComponent: FC<{
  appendSignature?: (value: string) => void;
}> = (props) => {
  const { appendSignature } = props;
  const fetch = useFetch();
  const modal = useModals();
  const toaster = useToaster();
  const load = useCallback(async () => {
    return (await fetch('/signatures')).json();
  }, []);
  const { data, mutate } = useSWR('signatures', load);
  const addSignature = useCallback(
    (data?: any) => () => {
      modal.openModal({
        title: data ? 'Edit Signature' : 'Add Signature',
        withCloseButton: true,
        children: <AddOrRemoveSignature data={data} reload={mutate} />,
      });
    },
    [mutate]
  );

  const deleteSignature = useCallback(
    (data: any) => async () => {
      if (
        await deleteDialog(
          t(
            'are_you_sure_you_want_to_delete',
            `Are you sure you want to delete?`,
            { name: data.content.slice(0, 15) + '...' }
          )
        )
      ) {
        await fetch(`/signatures/${data.id}`, {
          method: 'DELETE',
        });
        mutate();
        toaster.show('Signature deleted successfully', 'success');
      }
    },
    []
  );

  const t = useT();

  return (
    <div className="flex flex-col">
      <h3 className="text-[20px]">{t('signatures', 'Signatures')}</h3>
      <div className="text-customColor18 mt-[4px]">
        {t(
          'you_can_add_signatures_to_your_account_to_be_used_in_your_posts',
          'You can add signatures to your account to be used in your posts.'
        )}
      </div>
      <div className="my-[16px] mt-[16px] bg-sixth border-fifth items-center border rounded-[4px] p-[24px] mobile:p-[12px] flex gap-[24px]">
        <div className="flex flex-col w-full">
          {!!data?.length && (
            <div
              className={`grid ${
                !!appendSignature
                  ? 'grid-cols-[1fr,1fr,1fr,1fr,1fr]'
                  : 'grid-cols-[1fr,1fr,1fr,1fr]'
              } mobile:grid-cols-1 w-full gap-y-[10px] mobile:gap-y-[8px]`}
            >
              <div className="mobile:hidden">{t('content', 'Content')}</div>
              <div className="text-center mobile:hidden">
                {t('auto_add', 'Auto Add?')}
              </div>
              {!!appendSignature && (
                <div className="text-center mobile:hidden">
                  {t('actions', 'Actions')}
                </div>
              )}
              <div className="text-center mobile:hidden">{t('edit', 'Edit')}</div>
              <div className="text-center mobile:hidden">
                {t('delete', 'Delete')}
              </div>
              {data?.map((p: any) => (
                // a row of the table, a card on phones
                <div
                  key={p.id}
                  className="contents mobile:flex mobile:flex-wrap mobile:gap-[8px] mobile:p-[12px] mobile:rounded-[8px] mobile:border mobile:border-newColColor"
                >
                  <div className="relative flex-1 me-[20px] overflow-x-hidden mobile:basis-full mobile:me-0">
                    <div className="absolute start-0 line-clamp-1 top-[50%] -translate-y-[50%] text-ellipsis mobile:static mobile:translate-y-0">
                      {p.content.slice(0, 15) + '...'}
                    </div>
                  </div>
                  <div className="flex flex-col justify-center relative me-[20px] mobile:basis-full mobile:me-0">
                    <div className="text-center w-full absolute start-0 line-clamp-1 top-[50%] -translate-y-[50%] mobile:static mobile:translate-y-0 mobile:text-start mobile:text-[12px] mobile:text-newTextColor/60">
                      <span className="hidden mobile:inline">
                        {t('auto_add', 'Auto Add?')}{' '}
                      </span>
                      {p.autoAdd ? 'Yes' : 'No'}
                    </div>
                  </div>
                  {!!appendSignature && (
                    <div className="flex justify-center mobile:basis-full">
                      <Button
                        className="mobile:w-full mobile:px-[12px]"
                        onClick={() => appendSignature(p.content)}
                      >
                        {t('use_signature', 'Use Signature')}
                      </Button>
                    </div>
                  )}
                  <div className="flex justify-center mobile:flex-1">
                    <div className="mobile:w-full">
                      <Button
                        className="mobile:w-full mobile:px-[12px]"
                        onClick={addSignature(p)}
                      >
                        {t('edit', 'Edit')}
                      </Button>
                    </div>
                  </div>
                  <div className="flex justify-center mobile:flex-1">
                    <div className="mobile:w-full">
                      <Button
                        className="mobile:w-full mobile:px-[12px]"
                        onClick={deleteSignature(p)}
                      >
                        {t('delete', 'Delete')}
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          {data && !data.length ? (
            <TidllyEmptyState
              size="sm"
              icon="signature"
              className="tdw-empty-with-next"
              title={t('tdw_no_signatures', 'No signatures yet')}
              body={t(
                'tdw_no_signatures_body',
                'Add a signature to append it to your posts automatically or on demand.'
              )}
            />
          ) : null}
          <div>
            <Button
              onClick={addSignature()}
              className={clsx(
                (data?.length || 0) > 0 && 'my-[16px]',
                'mobile:w-full'
              )}
            >
              {t('add_a_signature', 'Add a signature')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
const details = object().shape({
  content: string().required(),
  autoAdd: boolean().required(),
});
export const AddOrRemoveSignature: FC<{
  data?: any;
  reload: () => void;
}> = (props) => {
  const { data, reload } = props;
  const toast = useToaster();
  const fetch = useFetch();
  const form = useForm({
    resolver: yupResolver(details),
    values: {
      content: data?.content || '',
      autoAdd: data?.autoAdd || false,
    },
  });
  const text = form.watch('content');
  const autoAdd = form.watch('autoAdd');
  const modal = useModals();
  const callBack = useCallback(
    async (values: any) => {
      await fetch(data?.id ? `/signatures/${data.id}` : '/signatures', {
        method: data?.id ? 'PUT' : 'POST',
        body: JSON.stringify(values),
      });
      toast.show(
        data?.id
          ? t('tdw_signature_updated', 'Signature updated')
          : t('tdw_signature_added', 'Signature added'),
        'success'
      );
      modal.closeCurrent();
      reload();
    },
    [data, modal]
  );

  const t = useT();

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(callBack)}>
        <div className="tdw-modal-form">
          <div className="tdw-modal-textarea">
            <AiTextarea
              disableBranding={true}
              className={clsx(
                '!min-h-40 !max-h-80 p-2 overflow-x-hidden scrollbar scrollbar-thumb-[#612AD5] bg-bigStrip outline-none'
              )}
              value={text}
              onChange={(e) => {
                form.setValue('content', e.target.value);
              }}
              placeholder={t('tdw_signature_placeholder', 'Write your signature…')}
              autosuggestionsConfig={{
                textareaPurpose: `Assist me in writing social media signature`,
                chatApiConfigs: {},
              }}
            />
          </div>

          <Select
            label="Auto add signature?"
            translationKey="label_auto_add_signature"
            {...form.register('autoAdd', {
              setValueAs: (value) => value === 'true',
            })}
          >
            <option value="false">
              {t('no', 'No')}
            </option>
            <option value="true">
              {t('yes', 'Yes')}
            </option>
          </Select>

          <div className="tdw-modal-foot">
            <Button
              className="bg-transparent"
              onClick={() => modal.closeCurrent()}
            >
              {t('cancel', 'Cancel')}
            </Button>
            <Button type="submit">{t('save', 'Save')}</Button>
          </div>
        </div>
      </form>
    </FormProvider>
  );
};
