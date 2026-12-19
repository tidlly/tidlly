'use client';

import { FC, useState } from 'react';
import { useT } from '@gitroom/react/translation/get.transation.service.client';

// The last characters before a network's limit: the number left shows from here
const LAST = 20;
const RING = 2 * Math.PI * 7;

// The counter's face (launches/information.component.tsx decides what it
// counts): a ring filling toward the limit and the count, "123/280". In the
// last 20 characters the count gives way to the number left in warning, and
// past the limit to how far over it is, in red, as the ring pulses once.
// `count` and `limit` are the counter's own (countLength against the
// channel's maximum), nothing is counted again here.
// Styles: app/tidlly/editor.scss.
export const EditorCounterButton: FC<{
  count?: number;
  limit?: number;
  expanded?: boolean;
  onClick: () => void;
}> = ({ count = 0, limit, expanded, onClick }) => {
  const t = useT();
  const fill = limit ? Math.min(1, count / limit) : 0;
  const left = limit ? limit - count : undefined;
  const over = left !== undefined && left < 0;
  const state =
    left === undefined || left > LAST ? undefined : over ? 'over' : 'last';
  const shown =
    left === undefined
      ? ''
      : over
      ? `\u2212${(-left).toLocaleString()}`
      : left.toLocaleString();

  // screen readers hear it once, as the post enters the last characters or
  // goes over, not on every keystroke (the button keeps the exact count)
  const [said, setSaid] = useState<{ state?: string; text: string }>({
    text: '',
  });
  if (said.state !== state) {
    setSaid({
      state,
      text:
        left === undefined || !state
          ? ''
          : over
          ? t('tdw_characters_over_limit', '{{n}} characters over the limit', {
              n: (-left).toLocaleString(),
            })
          : t('tdw_characters_left', '{{count}} characters left', {
              count: left,
            }),
    });
  }

  return (
    <>
      <button
        type="button"
        className="tdw-counter-btn"
        data-left={state}
        aria-expanded={expanded}
        onClick={onClick}
      >
        <svg
          className="tdw-counter-ring"
          width="18"
          height="18"
          viewBox="0 0 18 18"
          aria-hidden="true"
        >
          <circle cx="9" cy="9" r="7" className="tdw-counter-track" />
          <circle
            cx="9"
            cy="9"
            r="7"
            className="tdw-counter-fill"
            strokeDasharray={RING}
            strokeDashoffset={RING * (1 - fill)}
          />
        </svg>
        {limit !== undefined && (
          <span className="tdw-counter-nums">
            <span className="tdw-counter-num">
              {count.toLocaleString()}/{limit.toLocaleString()}
            </span>
            {!!state && (
              <span className="tdw-counter-left" aria-hidden="true">
                {shown}
              </span>
            )}
          </span>
        )}
      </button>
      <span className="sr-only" aria-live="polite">
        {said.text}
      </span>
    </>
  );
};
