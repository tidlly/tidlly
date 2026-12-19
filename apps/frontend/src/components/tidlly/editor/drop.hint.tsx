'use client';

import { FC } from 'react';
import clsx from 'clsx';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { Icon } from '@gitroom/frontend/components/tidlly/ui/primitives';

// Over a post while files are dragged onto it (the editor's own drop zone,
// new-launch/editor.tsx): the post dims and a card lifts, glowing in primary.
// It stays mounted, so it fades away when the files leave, and a quick
// re-entry picks up from where it was. Styles: app/tidlly/editor.scss.
export const EditorDropHint: FC<{ active: boolean }> = ({ active }) => {
  const t = useT();
  return (
    <div
      className={clsx('tdw-ed-drop', active && 'is-active')}
      aria-hidden="true"
    >
      <div className="tdw-ed-drop-card">
        <Icon name="upload" size={24} />
        {t('tdw_media_drop_to_upload', 'Drop to upload')}
      </div>
    </div>
  );
};
