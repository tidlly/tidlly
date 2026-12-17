'use client';

import React, {
  createContext,
  createElement,
  FC,
  Fragment,
  HTMLAttributes,
  isValidElement,
  ReactNode,
  RefObject,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { useParams } from 'next/navigation';
import { animate, motionValue } from 'motion/react';
import {
  AssistantMessage as CopilotAssistantMessage,
  AssistantMessageProps,
  CopilotChat,
  ErrorMessageProps,
  InputProps,
  UserMessageProps,
} from '@copilotkit/react-ui';
import {
  CopilotKit,
  useCopilotChatInternal,
  useCopilotContext,
  useDefaultTool,
} from '@copilotkit/react-core';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import { useCopilotConnection } from '@gitroom/helpers/utils/custom.fetch';
import { hasExtension } from '@gitroom/helpers/utils/has.extension';
import { useUser } from '@gitroom/frontend/components/layout/user.context';
import { AiOnly } from '@gitroom/frontend/components/tadween/instance/ai.guard';
import { TadweenEmptyState } from '@gitroom/frontend/components/tadween/empty.state';
import { MultiMediaComponent } from '@gitroom/frontend/components/media/media.component';
import AutoResizingTextarea from '@gitroom/frontend/components/agents/agent.textarea';
import {
  Hooks,
  LoadMessages,
} from '@gitroom/frontend/components/agents/agent.chat';
import {
  Banner,
  Button,
  Icon,
  IconButton,
  cx,
} from '@gitroom/frontend/components/tadween/ui';
import { AgentChannel, useAgentThreads, useAgentWorkspace } from './agent.hooks';
import { ChatBubble, SuggestedPrompts, ToolCard } from './agent.parts';

// The Tadween agent conversation (/agents/new and /agents/[id]), the middle of
// the workspace (agent.workspace.tsx: channels, top bar, chats). Same runtime
// as Postiz's agent page: CopilotKit on /copilot/agent with the "postiz" agent,
// the chat's history from /copilot/:id/list (LoadMessages) and the
// "manualPosting" action (Hooks). Tadween adds the bubbles, tool cards,
// suggested prompts and the composer. Styles: app/tadween/agent.scss.

// What the agent reads with every message (unchanged from Postiz's agent page):
// the text, the media as "Image:/Video: url" lines and the chosen channels.
const composeMessage = (
  text: string,
  media: { path: string; id: string }[],
  channels: AgentChannel[]
) =>
  text +
  (media.length > 0
    ? '\n[--Media--]' +
      media
        .map((m) =>
          hasExtension(m.path, 'mp4') ? `Video: ${m.path}` : `Image: ${m.path}`
        )
        .join('\n') +
      '\n[--Media--]'
    : '') +
  `
${
  channels.length
    ? `[--integrations--]
Use the following social media platforms: ${JSON.stringify(
        channels.map((p) => ({
          id: p.id,
          platform: p.identifier,
          profilePicture: p.picture,
          additionalSettings: p.additionalSettings,
        }))
      )}
[--integrations--]`
    : ``
}`;

const UserMessage: FC<UserMessageProps> = ({ message }) => {
  const content = message?.content || '';
  const raw =
    typeof content === 'string'
      ? content
      : content.map((p) => (p.type === 'text' ? p.text : '')).join('');
  return <ChatBubble raw={raw} />;
};

// ── Streaming reply ──────────────────────────────────────────────────────────
// The wait shows as a "Thinking" pill beside the agent's mark; the answer's
// bubble grows out of it, and words fade in sharp as they stream. CopilotKit
// still renders the markdown: the renderers below only split its text into a
// span per word, and useReplyMotion marks the words and blocks that are new
// since the last chunk. A position already on screen never animates again, even
// when the markdown re-parses (a paragraph turning into a list, a closing **).

// What the chat keeps between renders: when the current pill appeared, where
// it sits and its size (CopilotKit re-creates its loading indicator on every
// render of the list), and how many words and blocks of each answer are on
// screen.
interface ReplyMemory {
  pill: {
    since: number;
    gone: number;
    width: number;
    height: number;
    inAnswer: boolean;
  };
  shown: Map<string, { words: number; blocks: number }>;
}
const newReplyMemory = (): ReplyMemory => ({
  pill: { since: 0, gone: -Infinity, width: 0, height: 0, inAnswer: false },
  shown: new Map(),
});
const ReplyMemoryContext = createContext<RefObject<ReplyMemory>>({
  current: newReplyMemory(),
});

// CopilotKit re-creates its loading indicator on every render of the list: a
// pill replacing one gone this same moment, in the same place, carries on
// where it was (entrance and shimmer, through --tdw-ag-pill-at) instead of
// entering again. One that moves between an answer (under a running tool's
// card) and its own row enters again. Its size is what the answer's bubble
// grows from.
const pillShown = (memory: ReplyMemory, el: HTMLElement) => {
  const now = performance.now();
  const inAnswer = !!el.closest('.tdw-ag-assistant-body');
  if (now - memory.pill.gone > 100 || inAnswer !== memory.pill.inAnswer) {
    memory.pill.since = now;
  }
  memory.pill.inAnswer = inAnswer;
  el.style.setProperty(
    '--tdw-ag-pill-at',
    `${Math.round(memory.pill.since - now)}ms`
  );
  const pill = el.querySelector<HTMLElement>('.tdw-ag-pill');
  if (pill) {
    memory.pill.width = pill.offsetWidth;
    memory.pill.height = pill.offsetHeight;
  }
};
const pillGone = (memory: ReplyMemory) => {
  memory.pill.gone = performance.now();
};

// The bubble's growth, stiffness/damping (mass 1), as in the approved prototype
const BUBBLE_SPRING = { type: 'spring', stiffness: 260, damping: 26 } as const;

// One span per word, with the space after it. Spans are keyed by position, so a
// word that grows between chunks ("Tues" → "Tuesday") stays the same span.
const splitWords = (children: ReactNode) => {
  let n = 0;
  return (Array.isArray(children) ? children : [children]).flatMap(
    (child: ReactNode, i: number) =>
      typeof child === 'string'
        ? (child.match(/\s+|\S+\s*/g) || []).map((word) => (
            <span key={`w${n++}`} className="tdw-ag-w">
              {word}
            </span>
          ))
        : [
            <Fragment
              key={isValidElement(child) && child.key != null ? child.key : `c${i}`}
            >
              {child}
            </Fragment>,
          ]
  );
};

type MarkdownProps = HTMLAttributes<HTMLElement> & { node?: unknown };
// CopilotKit's own element and class for each tag, with the text split in words
const withWords = (tag: string, className?: string): FC<MarkdownProps> => {
  const Words: FC<MarkdownProps> = ({ children, ...props }) => {
    const rest = { ...props };
    delete rest.node;
    return createElement(tag, { className, ...rest }, splitWords(children));
  };
  Words.displayName = `ReplyWords(${tag})`;
  return Words;
};
// module scope: a new object per render would re-mount every block on every chunk
const REPLY_MARKDOWN = {
  p: withWords('div', 'copilotKitMarkdownElement copilotKitParagraph'),
  li: withWords('li', 'copilotKitMarkdownElement'),
  h1: withWords('h1', 'copilotKitMarkdownElement'),
  h2: withWords('h2', 'copilotKitMarkdownElement'),
  h3: withWords('h3', 'copilotKitMarkdownElement'),
  h4: withWords('h4', 'copilotKitMarkdownElement'),
  h5: withWords('h5', 'copilotKitMarkdownElement'),
  h6: withWords('h6', 'copilotKitMarkdownElement'),
  strong: withWords('strong'),
  em: withWords('em'),
  del: withWords('del'),
  td: withWords('td'),
  th: withWords('th'),
};

// Marks nodes past `count` that were never marked (a node can move past it when
// the markdown re-parses) so their entrance plays once, and returns the new count
const markNew = (nodes: NodeListOf<HTMLElement>, count: number, cls: string) => {
  for (let i = count; i < nodes.length; i++) {
    const el = nodes[i];
    if (el.classList.contains('is-in')) {
      continue;
    }
    el.classList.add('is-in', cls);
    const done = (e: AnimationEvent) => {
      if (e.target === el) {
        el.classList.remove(cls);
        el.removeEventListener('animationend', done);
      }
    };
    el.addEventListener('animationend', done);
  }
  return Math.max(count, nodes.length);
};

const useReplyMotion = (
  body: RefObject<HTMLDivElement | null>,
  id: string | undefined,
  hasContent: boolean,
  running: boolean
) => {
  const memory = useContext(ReplyMemoryContext);

  // After every commit, before paint: words and blocks past what was on screen
  // fade in and rise. A reply first seen finished (history, another chat) is
  // all on screen already.
  useLayoutEffect(() => {
    if (!id) return;
    const { shown } = memory.current;
    let seen = shown.get(id);
    if (!seen) {
      seen = running
        ? { words: 0, blocks: 0 }
        : { words: Infinity, blocks: Infinity };
      shown.set(id, seen);
    }
    const md = body.current?.querySelector('.copilotKitMarkdown');
    if (!md || seen.words === Infinity) return;
    seen.words = markNew(
      md.querySelectorAll<HTMLElement>('.tdw-ag-w'),
      seen.words,
      'is-new'
    );
    seen.blocks = markNew(
      md.querySelectorAll<HTMLElement>(':scope > :not(ul, ol), li'),
      seen.blocks,
      'is-rising'
    );
  });

  // The bubble grows out of the pill: it is laid out at its real size at once
  // (so CopilotKit's scroll to the bottom stays right) and a clip springs from
  // the pill's size to the bubble's, then follows each new line.
  useLayoutEffect(() => {
    const md = body.current?.querySelector<HTMLElement>('.copilotKitMarkdown');
    const seen = id ? memory.current.shown.get(id) : undefined;
    if (
      !md ||
      !hasContent ||
      !seen ||
      seen.words === Infinity ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const { pill } = memory.current;
    const fromPill = performance.now() - pill.gone < 500 && pill.width > 0;
    if (fromPill) {
      // a short first chunk never makes the bubble narrower than the pill was
      md.style.minWidth = `${pill.width}px`;
      md.classList.add('is-from-pill');
    }
    const style = getComputedStyle(md);
    const rtl = style.direction === 'rtl';
    const round = `round ${style.borderTopLeftRadius}`;
    let width = md.offsetWidth;
    let height = md.offsetHeight;
    const w = motionValue(fromPill ? pill.width : width);
    const h = motionValue(fromPill ? pill.height : height);
    const paint = () => {
      const x = Math.max(0, width - w.get());
      const y = Math.max(0, height - h.get());
      md.style.clipPath =
        x < 0.5 && y < 0.5
          ? ''
          : rtl
          ? `inset(0 0 ${y.toFixed(1)}px ${x.toFixed(1)}px ${round})`
          : `inset(0 ${x.toFixed(1)}px ${y.toFixed(1)}px 0 ${round})`;
    };
    const offW = w.on('change', paint);
    const offH = h.on('change', paint);
    paint();
    const observer = new ResizeObserver(() => {
      width = md.offsetWidth;
      height = md.offsetHeight;
      animate(w, width, BUBBLE_SPRING);
      animate(h, height, BUBBLE_SPRING);
    });
    observer.observe(md);
    return () => {
      observer.disconnect();
      offW();
      offH();
      w.stop();
      h.stop();
      md.style.clipPath = '';
      md.style.minWidth = '';
      md.classList.remove('is-from-pill');
    };
  }, [body, memory, id, hasContent]);
};

// Postiz's assistant message (markdown, tool UI, copy / regenerate) without
// the feedback buttons nothing listens to
const AssistantMessage: FC<AssistantMessageProps> = (props) => {
  const t = useT();
  const body = useRef<HTMLDivElement>(null);
  const running = !!(props.isLoading || props.isGenerating);
  // a reply streamed in this view takes over from the pill instead of entering
  const [live] = useState(running);
  useReplyMotion(body, props.message?.id, !!props.message?.content, running);
  const message = (
    <CopilotAssistantMessage
      {...props}
      onThumbsUp={undefined}
      onThumbsDown={undefined}
    />
  );
  // nothing to show yet (a run that just started): no mark either
  if (
    !props.message?.content &&
    !props.message?.generativeUI?.() &&
    !props.subComponent
  ) {
    return message;
  }
  return (
    <div
      className={cx('tdw-ag-assistant', live && 'is-live')}
      // the pill's word, fading out in the bubble as it grows
      style={{
        ['--tdw-ag-ghost' as string]: JSON.stringify(
          t('tdw_ag_thinking', 'Thinking…')
        ),
      }}
    >
      <span className="tdw-ag-avatar" aria-hidden="true">
        <Icon name="sparkles" size={14} />
      </span>
      <div ref={body} className="tdw-ag-assistant-body">
        {message}
      </div>
    </div>
  );
};

/* The wait, as a pill beside the agent's mark. The composer's status line is
   the live region for it. */
const Thinking: FC = () => {
  const t = useT();
  const memory = useContext(ReplyMemoryContext);
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const current = memory.current;
    if (ref.current) {
      pillShown(current, ref.current);
    }
    return () => pillGone(current);
  }, [memory]);
  return (
    <span ref={ref} className="tdw-ag-thinking">
      <span className="tdw-ag-avatar" aria-hidden="true">
        <Icon name="sparkles" size={14} />
      </span>
      <span className="tdw-ag-pill">
        <span className="tdw-ag-pill-label">
          {t('tdw_ag_thinking', 'Thinking…')}
        </span>
      </span>
    </span>
  );
};

// ── A failed run ─────────────────────────────────────────────────────────────
// A run that fails on the server (the AI provider down or out of credit) ends
// with no reply. CopilotKit reports it to the error handlers registered on its
// context (<CopilotKit onError> only fires with a CopilotKit Cloud key), with
// the core's error code as request.operation; these are the codes of a failed
// run, so tool and connection errors don't count. The provider's text only goes
// to the console: the thread says the agent couldn't answer.
const RUN_FAILED_CODES = [
  'agent_run_failed',
  'agent_run_failed_event',
  'agent_run_error_event',
];
const RUN_FAILED_HANDLER = 'tdw-agent-run-failed';
const RunFailedContext = createContext<{ failed: boolean; retry?: () => void }>(
  { failed: false }
);

/* Where the reply would be (CopilotChat's ErrorMessage slot): the failed run,
   and Try again when ChatSurface offers it */
const RunFailed: FC<ErrorMessageProps> = () => {
  const t = useT();
  const { failed, retry } = useContext(RunFailedContext);
  if (!failed) {
    return null;
  }
  return (
    <div className="tdw-ag-failed">
      <Banner
        tone="error"
        title={t('tdw_agent_error', 'The agent couldn’t answer. Try again in a moment.')}
        action={
          retry ? (
            <Button size="sm" icon="refresh-cw" onClick={retry}>
              {t('tdw_try_again', 'Try again')}
            </Button>
          ) : null
        }
      />
    </div>
  );
};

type RunStatus = 'thinking' | 'writing' | 'stopped';

/* Composer: text, attachments, channels, send / stop */
const Composer: FC<InputProps> = ({ inProgress, onSend, onStop, hideStopButton }) => {
  const t = useT();
  const { selected, draft } = useAgentWorkspace();
  const { interrupt, messages } = useCopilotChatInternal();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const [text, setText] = useState('');
  const [media, setMedia] = useState<{ path: string; id: string }[]>([]);
  const [composing, setComposing] = useState(false);
  const [stopped, setStopped] = useState(false);

  // a suggested prompt fills the composer; the user edits and sends it
  useEffect(() => {
    if (draft.at) {
      setText(draft.text);
      textareaRef.current?.focus();
    }
  }, [draft.at]);

  // The textarea sizes itself (upstream AutoResizingTextarea); the box around
  // it follows on a spring (agent.scss, .tdw-ag-field), so new lines and
  // cleared ones don't jump the composer
  useEffect(() => {
    const field = fieldRef.current;
    const area = textareaRef.current;
    if (!field || !area) return;
    const observer = new ResizeObserver(() => {
      field.style.height = `${area.offsetHeight}px`;
    });
    observer.observe(area);
    return () => observer.disconnect();
  }, []);

  // A run ending on its own turns Stop into a disabled Send: if it had the
  // focus, the focus goes back to the field instead of the page
  const sendRef = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const button = sendRef.current;
    if (!inProgress && button?.disabled && document.activeElement === button) {
      textareaRef.current?.focus();
    }
  }, [inProgress]);

  // "Stopped" stays a moment after the user stops a reply
  useEffect(() => {
    if (!stopped) return;
    const timer = setTimeout(() => setStopped(false), 1600);
    return () => clearTimeout(timer);
  }, [stopped]);

  const last = messages?.[messages.length - 1];
  const status: RunStatus | null = inProgress
    ? last?.role === 'assistant' && last.content
      ? 'writing'
      : 'thinking'
    : stopped
    ? 'stopped'
    : null;
  // the last status stays rendered while the line fades out
  const [shownStatus, setShownStatus] = useState<RunStatus | null>(status);
  if (status && status !== shownStatus) {
    setShownStatus(status);
  }
  const statusLabel: Record<RunStatus, string> = {
    thinking: t('tdw_ag_thinking', 'Thinking…'),
    writing: t('tdw_ag_writing', 'Writing…'),
    stopped: t('tdw_ag_stopped', 'Stopped'),
  };

  const canSend = !inProgress && !interrupt && text.trim().length > 0;
  const canStop = inProgress && !hideStopButton;

  const send = () => {
    if (!canSend) return;
    onSend(composeMessage(text, media, selected));
    setText('');
    setMedia([]);
    setStopped(false);
    textareaRef.current?.focus();
  };

  // the button turns back into a (disabled) Send, so focus goes back to the field
  const stop = () => {
    onStop?.();
    setStopped(true);
    textareaRef.current?.focus();
  };

  return (
    <div className="tdw-ag-composer-wrap">
      <div
        className="tdw-ag-composer"
        onClick={(e) => {
          const target = e.target as HTMLElement;
          if (
            !target.closest(
              'button, a, input, textarea, [role="button"], [role="dialog"]'
            )
          ) {
            textareaRef.current?.focus();
          }
        }}
      >
        <div ref={fieldRef} className="tdw-ag-field">
          <AutoResizingTextarea
            ref={textareaRef}
            placeholder={t('tdw_ag_placeholder', 'Ask the agent to draft, schedule or review posts…')}
            maxRows={8}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onCompositionStart={() => setComposing(true)}
            onCompositionEnd={() => setComposing(false)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !composing) {
                e.preventDefault();
                send();
              }
            }}
          />
        </div>
        {/* The attachments, then one footer row: the media component's own tools
            row (.tdw-ag-tools) with the media actions at the start and, as its
            toolBarEnd, the run's status and send at the end */}
        <div className="tdw-ag-composer-media">
          <MultiMediaComponent
            allData={[{ content: text }]}
            text={text}
            label={t('attachments', 'Attachments')}
            description=""
            value={media}
            dummy={false}
            name="image"
            onChange={(e) => setMedia(e.target.value || [])}
            onOpen={() => {}}
            onClose={() => {}}
            toolsClassName="tdw-ag-tools"
            toolBarEnd={
              <div className="tdw-ag-composer-end">
                {/* what the reply is doing, beside the stop button; the live region for a run */}
                <span
                  className={cx(
                    'tdw-ag-status',
                    status && 'is-on',
                    shownStatus && `is-${shownStatus}`
                  )}
                  aria-live="polite"
                >
                  {shownStatus ? (
                    <>
                      <span className="tdw-ag-status-mark" aria-hidden="true" />
                      <span key={shownStatus} className="tdw-ag-status-label">
                        {statusLabel[shownStatus]}
                      </span>
                    </>
                  ) : null}
                </span>
                {/* one button that morphs between send and stop, so focus stays
                    on it; the kit's primary icon button */}
                <button
                  ref={sendRef}
                  type="button"
                  className={cx(
                    'pz-iconbtn pz-iconbtn-md pz-btn-primary tdw-ag-send',
                    canStop && 'is-stop'
                  )}
                  disabled={!canSend && !canStop}
                  onClick={canStop ? stop : send}
                  aria-label={canStop ? t('tdw_ag_stop', 'Stop') : t('tdw_ag_send', 'Send')}
                  title={canStop ? t('tdw_ag_stop', 'Stop') : t('tdw_ag_send', 'Send')}
                  data-copilotkit-in-progress={inProgress}
                >
                  <span className="tdw-ag-send-icon is-arrow" aria-hidden="true">
                    <Icon name="arrow-up" size={16} />
                  </span>
                  <span className="tdw-ag-send-icon is-square" aria-hidden="true">
                    <span className="tdw-ag-stop" />
                  </span>
                </button>
              </div>
            }
          />
        </div>
      </div>
      <p className="tdw-ag-composer-note">
        {t('tdw_ag_composer_note', 'Enter to send, Shift + Enter for a new line. The agent asks before it schedules anything.')}
      </p>
    </div>
  );
};

/* Every tool the agent runs shows as a card in the conversation */
const ToolRenderers: FC = () => {
  useDefaultTool({
    render: ({ name, args, status, result }) => (
      <ToolCard name={name} args={args as Record<string, any>} status={status} result={result} />
    ),
  });
  return null;
};

const ChatSurface: FC = () => {
  const t = useT();
  const { id } = useParams<{ id: string }>();
  const { messages, isLoading, deleteMessage, sendMessage } =
    useCopilotChatInternal();
  const { setDraft } = useAgentWorkspace();
  const { mutate } = useAgentThreads();
  const empty = id === 'new' && !messages?.length && !isLoading;
  const replyMemory = useRef<ReplyMemory>(newReplyMemory());

  // the chat whose last run failed (RUN_FAILED_CODES); the next run clears it
  const [failedIn, setFailedIn] = useState<string | null>(null);
  const { setInternalErrorHandler, removeInternalErrorHandler } =
    useCopilotContext();
  useEffect(() => {
    setInternalErrorHandler({
      [RUN_FAILED_HANDLER]: (event) => {
        if (!RUN_FAILED_CODES.includes(event?.context?.request?.operation ?? '')) {
          return;
        }
        console.error('[agent] The run failed:', event.error);
        setFailedIn(id);
      },
    });
    return () => removeInternalErrorHandler(RUN_FAILED_HANDLER);
  }, [id, setInternalErrorHandler, removeInternalErrorHandler]);
  // the hook calls onInProgress after every render, so only a run starting clears a failure
  const wasRunning = useRef(false);

  // Try again, only when the failed run left nothing after the last message (no
  // words, no tool run, so nothing is done twice): that message and its empty
  // reply go, and the same message (same id) is sent once more
  const list = messages || [];
  let lastUser = list.length - 1;
  while (lastUser >= 0 && list[lastUser].role !== 'user') {
    lastUser--;
  }
  const after = list.slice(lastUser + 1);
  const retry =
    lastUser >= 0 &&
    after.every(
      (m) => m.role === 'assistant' && !m.content && !m.toolCalls?.length
    )
      ? () => {
          const message = list[lastUser];
          [...after, message].forEach((m) => deleteMessage(m.id));
          sendMessage(message);
        }
      : undefined;

  // the greeting sits between the header and the composer, which grows as
  // the user types: its height lives in a CSS variable
  const surface = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const composer = surface.current?.querySelector<HTMLElement>(
      '.tdw-ag-composer-wrap'
    );
    if (!empty || !composer) return;
    const observer = new ResizeObserver(() =>
      surface.current?.style.setProperty(
        '--tdw-ag-composer-h',
        `${composer.offsetHeight}px`
      )
    );
    observer.observe(composer);
    return () => observer.disconnect();
  }, [empty]);

  return (
    <div ref={surface} className={cx('tdw-ag-chat', empty && 'is-empty')}>
      <ReplyMemoryContext.Provider value={replyMemory}>
        <RunFailedContext.Provider value={{ failed: failedIn === id, retry }}>
          <CopilotChat
            className="tdw-ag-copilot"
            labels={{
              title: t('your_assistant', 'Your Assistant'),
              placeholder: t('tdw_ag_placeholder', 'Ask the agent to draft, schedule or review posts…'),
            }}
            icons={{ activityIcon: <Thinking /> }}
            UserMessage={UserMessage}
            AssistantMessage={AssistantMessage}
            ErrorMessage={RunFailed}
            markdownTagRenderers={REPLY_MARKDOWN}
            Input={Composer}
            onInProgress={(running) => {
              if (running && !wasRunning.current) {
                setFailedIn(null);
              }
              wasRunning.current = running;
              // a finished run may have created or renamed the chat
              if (!running) mutate();
            }}
          />
        </RunFailedContext.Provider>
      </ReplyMemoryContext.Provider>
      {/* an empty chat greets with suggested prompts above the composer */}
      {empty ? (
        <div className="tdw-ag-hero-layer">
          <SuggestedPrompts
            onPick={setDraft}
            footer={
              <p className="tdw-ag-hero-note">
                <Icon name="plug" size={13} />
                {t('tdw_ag_mcp_note', 'You can also use the agent as an MCP server: Settings → Public API.')}
              </p>
            }
          />
        </div>
      ) : null}
    </div>
  );
};

const AgentChatRuntime: FC = () => {
  const { backendUrl } = useVariables();
  const copilotConnection = useCopilotConnection();
  const params = useParams<{ id: string }>();
  const { selected, chatKey } = useAgentWorkspace();

  return (
    <CopilotKit
      // "New chat" while already on /agents/new starts over
      key={chatKey}
      {...(params.id === 'new' ? {} : { threadId: params.id })}
      {...copilotConnection}
      runtimeUrl={backendUrl + '/copilot/agent'}
      useSingleEndpoint={true}
      showDevConsole={false}
      enableInspector={false}
      agent="postiz"
      properties={{
        integrations: selected,
      }}
    >
      <Hooks />
      <LoadMessages id={params.id} />
      <ToolRenderers />
      <ChatSurface />
    </CopilotKit>
  );
};

/* The conversation when the server has no AI provider: the reason in place of
   the messages and a composer that can't send. The channel panel and the
   chats around it keep working. */
const AiNotConfigured: FC = () => {
  const t = useT();
  const user = useUser();
  // Tadween: the server has AI, the workspace's free plan doesn't
  const freePlan = user?.aiAvailable === false && !!user?.freePlan;
  const offPlaceholder = freePlan
    ? t('tdw_ai_free_plan_title', "AI isn't included in the free plan")
    : t('tdw_ag_off_placeholder', "The agent can't reply until AI is configured");
  return (
    <div className="tdw-ag-chat">
      <div className="tdw-ag-off">
        <TadweenEmptyState
          icon="plug"
          title={
            freePlan
              ? t('tdw_ai_free_plan_title', "AI isn't included in the free plan")
              : t('tdw_ai_not_configured', "AI isn't configured")
          }
          body={
            freePlan
              ? t(
                  'tdw_ai_free_plan_description',
                  'You can still write and schedule posts yourself, or connect your own AI assistant to tidlly through MCP in Settings.'
                )
              : t(
                  'tdw_ai_not_configured_description',
                  'The agent needs an AI provider on this server. Ask your administrator to set it up.'
                )
          }
          action={
            !freePlan && (user as { admin?: boolean } | undefined)?.admin ? (
              <ol className="tdw-ag-steps">
                <li>
                  <span className="tdw-ag-step-n">1</span>
                  <span>
                    {t('tdw_ag_off_step1', 'Add an OpenAI API key to the backend environment as')}{' '}
                    <code dir="ltr">OPENAI_API_KEY</code>
                  </span>
                </li>
                <li>
                  <span className="tdw-ag-step-n">2</span>
                  <span>{t('tdw_ag_off_step2', 'Restart the backend so it picks the key up.')}</span>
                </li>
                <li>
                  <span className="tdw-ag-step-n">3</span>
                  <span>{t('tdw_ag_off_step3', 'Reload this page. The agent and the AI tools in the composer turn on by themselves.')}</span>
                </li>
              </ol>
            ) : null
          }
        />
      </div>
      <div className="tdw-ag-composer-wrap">
        <div className="tdw-ag-composer is-disabled">
          <div className="tdw-ag-field">
            <textarea
              disabled
              rows={1}
              aria-label={offPlaceholder}
              placeholder={offPlaceholder}
            />
          </div>
          <div className="tdw-ag-composer-bar">
            <div className="tdw-ag-composer-end">
              <IconButton
                icon="arrow-up"
                label={t('tdw_ag_send', 'Send')}
                variant="primary"
                className="tdw-ag-send"
                disabled
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const TadweenAgentChat: FC = () => (
  <AiOnly fallback={<AiNotConfigured />}>
    <AgentChatRuntime />
  </AiOnly>
);
