'use client';

import {
  PostComment,
  withProvider,
} from '@gitroom/frontend/components/new-launch/providers/high.order.provider';
import { Select } from '@gitroom/react/form/select';
import { useSettings } from '@gitroom/frontend/components/launches/helpers/use.values';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { SnapchatDto } from '@gitroom/nestjs-libraries/dtos/posts/providers-settings/snapchat.dto';

const SnapchatSettings = () => {
  const t = useT();
  const { register } = useSettings();

  return (
    <>
      <Select
        label={t('label_post_type', 'Post type')}
        {...register('post_type', {
          value: 'story',
        })}
      >
        <option value="story">{t('label_post_type_story', 'Story')}</option>
        <option value="spotlight">
          {t('label_post_type_spotlight', 'Spotlight (MP4 video)')}
        </option>
      </Select>
      <div className="text-[14px] mt-[10px] text-balance">
        {t(
          'snapchat_post_text_hint',
          "A Story doesn't show the post text. A Spotlight uses it as the description, up to 160 characters."
        )}
      </div>
    </>
  );
};

export default withProvider({
  postComment: PostComment.POST,
  comments: false,
  minimumCharacters: [],
  SettingsComponent: SnapchatSettings,
  CustomPreviewComponent: undefined,
  dto: SnapchatDto,
  maximumCharacters: 160,
});
