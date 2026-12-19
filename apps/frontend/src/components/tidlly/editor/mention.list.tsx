'use client';

import {
  FC,
  ReactNode,
  Ref,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import clsx from 'clsx';
import type { Placement, MiddlewareData } from '@floating-ui/dom';
import type { Editor } from '@tiptap/react';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import {
  initials,
  TidllyAvatarImage,
} from '@gitroom/frontend/components/tidlly/editor/channel.avatar';

// The @mention suggestions of the composer (new-launch/mention.component.tsx
// renders this list; TipTap's suggestion and the channel's mention search stay
// there). The list grows from the caret, one highlight glides between the
// people with the arrow keys and the pointer, and the chip that goes into the
// post pops in. Styles: app/tidlly/editor.scss.

interface MentionItem {
  id: string;
  label: string;
  image?: string;
}

// what TipTap's suggestion hands the list, and what the suggestion in
// mention.component.tsx adds: `loading` while the search runs, `stop` under
// two letters, and `items.none` for a channel without mention search
interface MentionListProps {
  ref?: Ref<{ onKeyDown: (props: { event: KeyboardEvent }) => boolean }>;
  items?: MentionItem[] | { none?: boolean };
  command: (item: MentionItem) => void;
  editor: Editor;
  loading?: boolean;
  stop?: boolean;
}

// where the list grows from: the caret, on the side the list opened
export const setMentionOrigin = (
  element: HTMLElement,
  placement: Placement,
  middlewareData: MiddlewareData
) => {
  const dx = middlewareData.shift?.x || 0;
  const x =
    getComputedStyle(element).direction === 'rtl'
      ? `calc(100% - ${dx}px)`
      : `${-dx}px`;
  element.style.setProperty(
    '--tdw-mention-origin',
    `${x} ${placement.startsWith('top') ? 'bottom' : 'top'}`
  );
};

// a mention just inserted before the caret pops in (a CSS animation on
// .mention would replay whenever the editor draws it again). The chip is an
// inline-block only while it pops, so it can scale and still flows with the
// line the rest of the time.
const popMention = (editor: Editor) => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }
  const { from } = editor.state.selection;
  for (const pos of [from - 2, from - 1]) {
    if (pos < 0 || editor.state.doc.nodeAt(pos)?.type.name !== 'mention') {
      continue;
    }
    const dom = editor.view.nodeDOM(pos) as HTMLElement | null;
    if (!dom?.animate) {
      return;
    }
    const curve = getComputedStyle(dom)
      .getPropertyValue('--tdw-ed-spring-pop')
      .trim();
    dom.style.display = 'inline-block';
    const pop = dom.animate(
      [{ transform: 'scale(0.6)' }, { transform: 'scale(1)' }],
      {
        duration: 750,
        // a browser without linear() easing would throw on it
        easing:
          curve && CSS.supports('animation-timing-function', curve)
            ? curve
            : 'ease-out',
      }
    );
    pop.onfinish = pop.oncancel = () => {
      dom.style.removeProperty('display');
      if (!dom.getAttribute('style')) {
        dom.removeAttribute('style');
      }
    };
    return;
  }
};

const tone = (label: string) =>
  ([...label].reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % 4) + 1;

export const TidllyMentionList: FC<MentionListProps> = ({
  ref,
  items: found,
  command,
  editor,
  loading,
  stop,
}) => {
  const t = useT();
  const [selectedIndex, setSelectedIndex] = useState(0);
  // the list follows the highlight when the arrow keys move it, not the pointer
  const [fromKeys, setFromKeys] = useState(false);
  const items = Array.isArray(found) ? found : [];

  // new results start from the first person again
  const [shownItems, setShownItems] = useState(found);
  if (shownItems !== found) {
    setShownItems(found);
    setSelectedIndex(0);
  }

  const selectItem = (index: number) => {
    const item = items[index];

    if (item) {
      command(item);
      popMention(editor);
    }
  };

  useImperativeHandle(ref, () => ({
    onKeyDown: ({ event }) => {
      if (event.key === 'ArrowUp') {
        setFromKeys(true);
        setSelectedIndex(
          (selectedIndex + items.length - 1) % (items.length || 1)
        );
        return true;
      }

      if (event.key === 'ArrowDown') {
        setFromKeys(true);
        setSelectedIndex((selectedIndex + 1) % (items.length || 1));
        return true;
      }

      if (event.key === 'Enter') {
        selectItem(selectedIndex);
        return true;
      }

      return false;
    },
  }));

  if (stop) {
    return null;
  }

  return (
    <MentionPopup>
      {found && !Array.isArray(found) && found.none ? (
        <div className="tdw-mention-note">
          {t(
            'tdw_mention_unavailable',
            'Mentions aren’t available for this channel'
          )}
        </div>
      ) : loading || !found ? (
        <div className="tdw-mention-note">{t('tdw_loading', 'Loading…')}</div>
      ) : !items.length ? (
        <div className="tdw-mention-note">
          {t('tdw_mention_no_results', 'No one found')}
        </div>
      ) : (
        <MentionRows
          items={items}
          selectedIndex={selectedIndex}
          follow={fromKeys}
          onHover={(index) => {
            setFromKeys(false);
            setSelectedIndex(index);
          }}
          onSelect={selectItem}
          label={t('tdw_mention_people', 'People to mention')}
        />
      )}
    </MentionPopup>
  );
};

// The popup: it grows from the caret when it opens (on the frame after it
// mounts, so the first open plays like the next ones) and its height follows
// what it holds, on a spring. It clips; the list scrolls inside it, so no
// scrollbar shows while the height moves.
const MentionPopup: FC<{ children: ReactNode }> = ({ children }) => {
  const inner = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [height, setHeight] = useState<number>();

  useEffect(() => {
    const frame = requestAnimationFrame(() => setOpen(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const element = inner.current;
    if (!element) {
      return;
    }
    const measure = () => setHeight(element.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className={clsx('tdw-mention', open && 'is-open')}
      style={{ height }}
      // the editor keeps the focus and the caret
      onMouseDown={(e) => e.preventDefault()}
    >
      <div ref={inner} className="tdw-mention-in">
        {children}
      </div>
    </div>
  );
};

const MentionRows: FC<{
  items: MentionItem[];
  selectedIndex: number;
  follow: boolean;
  onHover: (index: number) => void;
  onSelect: (index: number) => void;
  label: string;
}> = ({ items, selectedIndex, follow, onHover, onSelect, label }) => {
  const list = useRef<HTMLDivElement>(null);

  // the highlighted person stays in view while the arrows move past the edge
  useEffect(() => {
    const element = list.current;
    const box = element?.closest<HTMLElement>('.tdw-mention-in');
    const row = element?.querySelectorAll<HTMLElement>('[role="option"]')[
      selectedIndex
    ];
    if (!follow || !element || !box || !row) {
      return;
    }
    const pad = parseFloat(getComputedStyle(element).paddingTop) || 0;
    const top = row.offsetTop - pad;
    const bottom = row.offsetTop + row.offsetHeight + pad;
    if (top < box.scrollTop) {
      box.scrollTop = top;
    } else if (bottom > box.scrollTop + box.clientHeight) {
      box.scrollTop = bottom - box.clientHeight;
    }
  }, [selectedIndex, follow]);

  return (
    <div
      ref={list}
      className="tdw-mention-list"
      role="listbox"
      aria-label={label}
      style={{ ['--i' as string]: selectedIndex }}
    >
      <span className="tdw-mention-hl" aria-hidden="true" />
      {items.map((item, index) => (
        <button
          type="button"
          role="option"
          tabIndex={-1}
          aria-selected={index === selectedIndex}
          className="tdw-mention-row"
          key={item.id || index}
          // the pointer moves the highlight like the arrow keys (mouse only:
          // a touch would leave it behind)
          onPointerMove={(e) =>
            e.pointerType === 'mouse' &&
            index !== selectedIndex &&
            onHover(index)
          }
          onClick={() => onSelect(index)}
        >
          {item.image ? (
            <TidllyAvatarImage
              src={item.image}
              name={item.label}
              className={`tdw-mention-av is-tone-${tone(item.label)}`}
            />
          ) : (
            <span
              className={`tdw-mention-av is-tone-${tone(item.label)}`}
              aria-hidden="true"
            >
              {initials(item.label) || '@'}
            </span>
          )}
          <span className="tdw-mention-name" dir="auto">
            {item.label}
          </span>
        </button>
      ))}
    </div>
  );
};
