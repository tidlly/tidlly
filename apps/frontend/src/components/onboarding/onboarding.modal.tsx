'use client';

// Tadween: Postiz's onboarding modal (Connect Channels → Connect Agents), one
// question per screen. Tadween asks "About you" first, once per user: the
// workspace's name (owners and admins), then role, goal and where they heard
// of us, each on its own screen (OnboardingAboutStep below), with a screen
// of its own for a business's name and website; "Other" opens a field under
// the options. Every screen
// has one control: cards or tiles that move on when clicked, a field with its
// arrow inside, or a box (channels, agents) with one button in its foot row.
// A faded miniature of the app sits over the question and fills in with the
// answers (OnboardingPreview). Full screen (onboarding.tsx) in the frame the
// first billing screen shares (onboarding.frame.tsx); phones drop the
// miniature; mirrored in Arabic. Styles: app/tidlly/onboarding.scss.
import React, {
  FC,
  InputHTMLAttributes,
  ReactNode,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import useSWR from 'swr';
import { orderBy } from 'lodash';
import { useTranslation } from 'react-i18next';
import { AddProviderComponent } from '@gitroom/frontend/components/launches/add.provider.component';
import { useIntegrationList } from '@gitroom/frontend/components/launches/helpers/use.integration.list';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useUser } from '@gitroom/frontend/components/layout/user.context';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import {
  AnyMcpClient,
  CLAUDE_APP_URL,
  CopyButton,
  getMcpConfig,
  GROK_APP_URL,
  isChatOnlyMcpClient,
  isSelfHosted,
  fillCliSteps,
  McpAuth,
  McpClient,
  mcpClients,
  mcpConnectorUrls,
} from '@gitroom/frontend/components/public-api/public.component';
import { McpClientIcon } from '@gitroom/frontend/components/public-api/mcp.client.icons';
import { useBrandLinks } from '@gitroom/frontend/components/tidlly/instance/instance.settings';
import { useOrganizations } from '@gitroom/frontend/components/tidlly/shell/sidebar';
import {
  OnboardingBar,
  OnboardingFooter,
  useArrows,
} from '@gitroom/frontend/components/onboarding/onboarding.frame';
import {
  Button,
  cx,
  Icon,
  IconButton,
  IconName,
  Skeleton,
  Spinner,
  TidllyScope,
} from '@gitroom/frontend/components/tidlly/ui';

// A YouTube or Vimeo page link as its embeddable player; null if unknown
export const embedUrl = (url: string) => {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      return `https://www.youtube.com/embed/${u.pathname.slice(1)}`;
    }
    if (host.endsWith('youtube.com')) {
      if (u.pathname.startsWith('/embed/')) {
        return url;
      }
      const id =
        u.searchParams.get('v') || u.pathname.match(/^\/shorts\/([^/]+)/)?.[1];
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (host === 'vimeo.com') {
      const id = u.pathname.split('/').filter(Boolean)[0];
      return id ? `https://player.vimeo.com/video/${id}` : null;
    }
    if (host === 'player.vimeo.com') {
      return url;
    }
    return null;
  } catch (e) {
    return null;
  }
};

// The screen just shown takes the focus: its title, or the name field with
// the caret at the end. A ref callback, so it runs as the screen mounts.
const takeFocus = (el: HTMLElement | null) => {
  if (!el) {
    return;
  }
  el.focus();
  if (el instanceof HTMLInputElement) {
    el.setSelectionRange(el.value.length, el.value.length);
  }
};

const StepTitle: FC<{
  id?: string;
  title: string;
  description: string;
  // false where a field takes the focus instead
  focus?: boolean;
}> = ({ id, title, description, focus = true }) => (
  <div className="tdw-obm-title">
    <h2 id={id} ref={focus ? takeFocus : undefined} tabIndex={-1}>
      {title}
    </h2>
    <p id={id ? `${id}-text` : undefined}>{description}</p>
  </div>
);

interface OnboardingModalProps {
  onClose: () => void;
}

// One screen per question; a business's name and website get a screen of
// their own after the role ("Other" opens a field on the question's screen)
type AboutKey = 'name' | OnboardingQuestion | 'company' | 'website';
type OnboardingScreen = AboutKey | 'channels' | 'agents';
type Picks = Partial<Record<OnboardingQuestion, string>>;

// The "About you" screens in order for the picks so far: an agency or a
// company team adds its name and website after the role, so changing the
// role on Back adds or removes them
const aboutScreens = (askName: boolean, picks: Picks): AboutKey[] => [
  ...(askName ? (['name'] as const) : []),
  ...ABOUT_QUESTIONS.flatMap((question): AboutKey[] => [
    question,
    ...(question === 'role' && BUSINESS_ROLES.includes(picks.role || '')
      ? (['company', 'website'] as const)
      : []),
  ]),
];

// Skip saves nothing, but connecting a channel reloads the modal through the
// network's sign-in: don't ask again in this tab
const ABOUT_SKIPPED = 'tdw-onboarding-about-skipped';
const aboutSkipped = () => {
  try {
    return sessionStorage.getItem(ABOUT_SKIPPED) === '1';
  } catch (e) {
    return false;
  }
};
const skipAbout = () => {
  try {
    sessionStorage.setItem(ABOUT_SKIPPED, '1');
  } catch (e) {
    // private mode: they may be asked once more
  }
};

export const OnboardingModal: FC<OnboardingModalProps> = ({ onClose }) => {
  // channels unless "About you" is asked: connecting a channel comes back
  // here through the network's sign-in
  const [screen, setScreen] = useState<OnboardingScreen>('channels');
  const t = useT();
  const { i18n } = useTranslation();
  const { data: answers, error: answersError } = useOnboardingAnswered();
  const about = useAboutAnswers();
  // Decided once, so saving the answers or the name doesn't change what is
  // asked: "About you", and the workspace's name with it
  const [ask, setAsk] = useState<{ about: boolean; name: boolean }>();
  // The agents screen shows one agent's setup: Back closes it first
  const [agentOpen, setAgentOpen] = useState(false);

  useEffect(() => {
    if (ask || (!answers && !answersError)) {
      return;
    }
    const askAbout = !!answers && !answers.answered && !aboutSkipped();
    // the name is asked only of those who may rename: wait for the workspace
    if (askAbout && !about.workspaceLoaded) {
      return;
    }
    const askName = askAbout && about.canRename && !!about.workspace;
    setAsk({ about: askAbout, name: askName });
    if (askAbout) {
      setScreen(askName ? 'name' : ABOUT_QUESTIONS[0]);
    }
  }, [
    answers,
    answersError,
    ask,
    about.workspaceLoaded,
    about.canRename,
    about.workspace,
  ]);

  const screensFor = (picks: Picks): OnboardingScreen[] => [
    ...(ask?.about ? aboutScreens(ask.name, picks) : []),
    'channels',
    'agents',
  ];
  const screens = ask ? screensFor(about.picked) : undefined;
  const index = screens ? screens.indexOf(screen) : -1;
  // A card's click passes its picks: they decide the screen after it
  const next = (picks: Picks = about.picked) => {
    const list = screensFor(picks);
    setScreen(list[list.indexOf(screen) + 1]);
  };
  const back = () => {
    if (screen === 'agents' && agentOpen) {
      setAgentOpen(false);
      return;
    }
    if (screens) {
      setScreen(screens[index - 1]);
    }
  };
  // Skip is offered on the questions (not the name, which has no skip)
  const asking =
    !!screens &&
    screen !== 'name' &&
    screen !== 'channels' &&
    screen !== 'agents';

  return (
    <TidllyScope
      className={cx('tdw-obm', i18n.resolvedLanguage === 'ar' && 'is-ar')}
    >
      <style>{`#support-discord {display: none}`}</style>
      <OnboardingBar
        onBack={screens && index > 0 ? back : undefined}
        backDisabled={about.saving}
        action={
          asking ? (
            <Button
              variant="ghost"
              size="sm"
              disabled={about.saving}
              onClick={() => {
                skipAbout();
                setScreen('channels');
              }}
            >
              {t('tdw_ob_skip', 'Skip')}
            </Button>
          ) : undefined
        }
      />

      {!screens ? (
        <main className="tdw-obm-loading">
          <Spinner label={t('loading', 'Loading')} />
        </main>
      ) : (
        <main className="tdw-obm-stage">
          {/* mounted once for every screen; agents hides it (its content is tall) */}
          <OnboardingPreview
            name={about.workspaceName?.trim() || about.workspace?.name || ''}
            focus={
              screen === 'name'
                ? 'workspace'
                : screen === 'channels'
                ? 'channels'
                : undefined
            }
            hidden={screen === 'agents'}
          />
          <div
            className={cx(
              'tdw-obm-block',
              `is-${screen}`,
              screen === 'agents' && agentOpen && 'is-open'
            )}
          >
            {/* only the question animates in: keyed by screen */}
            <div key={screen} className="tdw-obm-q">
              {screen === 'channels' ? (
                <OnboardingStep1 onNext={() => next()} />
              ) : screen === 'agents' ? (
                <OnboardingStep2
                  open={agentOpen}
                  onOpen={setAgentOpen}
                  onNext={onClose}
                />
              ) : (
                <OnboardingAboutStep
                  about={about}
                  question={screen}
                  onNext={next}
                />
              )}
            </div>
          </div>
        </main>
      )}
      <OnboardingFooter />
    </TidllyScope>
  );
};

// The nav rows' line widths, and the week's cells (row by row) the first
// three channels' posts sit in: column 2 row 1, column 4 row 2, column 5 row 1
const PREVIEW_NAV = [44, 62];
const PREVIEW_POSTS = [1, 10, 4];

// A miniature of the app shell (tidlly/shell/sidebar.tsx and the calendar)
// in skeletons and a few real values: the workspace's name as it is typed,
// the connected channels in the sidebar and a post each in the week. Mounted
// once; the part the current screen edits gets a ring. Decorative: hidden
// from screen readers, and hidden on phones and short windows (CSS).
const OnboardingPreview: FC<{
  name: string;
  focus?: 'workspace' | 'channels';
  hidden: boolean;
}> = ({ name, focus, hidden }) => {
  const t = useT();
  const channels = useOnboardingChannels();
  return (
    <div
      className={cx(
        'tdw-obm-preview',
        focus && 'has-focus',
        hidden && 'is-hidden'
      )}
      aria-hidden="true"
    >
      <div className="tdw-obm-pv-side">
        <div
          className={cx('tdw-obm-pv-ws', focus === 'workspace' && 'is-focus')}
        >
          <span className="tdw-obm-pv-tile">
            {Array.from(name.trim())[0]?.toUpperCase()}
          </span>
          <span className="tdw-obm-pv-ws-text">
            {name ? (
              <span className="tdw-obm-pv-ws-name">{name}</span>
            ) : (
              <Skeleton width={96} />
            )}
            <span className="tdw-obm-pv-caption">
              {t('workspace', 'Workspace')}
            </span>
          </span>
        </div>
        {/* Create post */}
        <span className="tdw-obm-pv-create" />
        {PREVIEW_NAV.map((width, i) => (
          <span key={i} className="tdw-obm-pv-row">
            <Skeleton width={14} height={14} />
            <Skeleton width={width} />
          </span>
        ))}
        <div
          className={cx(
            'tdw-obm-pv-channels',
            focus === 'channels' && 'is-focus'
          )}
        >
          <span className="tdw-obm-pv-caption">
            {t('channels', 'Channels')} {channels.length}
          </span>
          {channels.length
            ? channels.slice(0, 3).map((integration: any) => (
                <span key={integration.id} className="tdw-obm-pv-row">
                  <span className="tdw-obm-pv-av">
                    <img
                      src={integration.picture || '/no-picture.jpg'}
                      alt=""
                    />
                    <img
                      src={`/icons/platforms/${integration.identifier}.png`}
                      alt=""
                    />
                  </span>
                  <bdi>{integration.name}</bdi>
                </span>
              ))
            : [60, 44, 52].map((width, i) => (
                <span key={i} className="tdw-obm-pv-row">
                  <span className="tdw-obm-pv-empty" />
                  <Skeleton width={width} />
                </span>
              ))}
        </div>
      </div>
      <div className="tdw-obm-pv-main">
        <div className="tdw-obm-pv-toolbar">
          <Skeleton width={120} height={16} />
          <Skeleton width={132} height={26} radius={8} />
          <Skeleton width={96} height={26} radius={8} />
        </div>
        <div className="tdw-obm-pv-days">
          {Array.from({ length: 7 }, (_, i) => (
            <Skeleton key={i} width={28} height={10} />
          ))}
        </div>
        <div className="tdw-obm-pv-week">
          {Array.from({ length: 28 }, (_, cell) => {
            const at = PREVIEW_POSTS.indexOf(cell);
            const integration: any = at > -1 ? channels[at] : undefined;
            return (
              <span key={cell}>
                {integration && (
                  <span key={integration.id} className="tdw-obm-pv-post">
                    <img
                      src={integration.picture || '/no-picture.jpg'}
                      alt=""
                    />
                    <Skeleton width={40} />
                  </span>
                )}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// Tadween: whether this user answered the "About you" questions
export const useOnboardingAnswered = () => {
  const fetch = useFetch();
  const load = useCallback(async (path: string) => {
    const res = await fetch(path);
    if (!res.ok) {
      throw new Error(`${res.status}`);
    }
    return (await res.json()) as { answered: boolean };
  }, []);
  return useSWR('/user/onboarding-answers', load, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
  });
};

// The values the server accepts (OnboardingAnswersDto)
const ONBOARDING_QUESTIONS = {
  source: [
    'tiktok',
    'instagram',
    'youtube',
    'linkedin',
    'x',
    'facebook',
    'google',
    'ai_assistant',
    'friend',
    'other',
  ],
  role: [
    'creator',
    'freelancer',
    'agency',
    'small_business',
    'company_team',
    'other',
  ],
  goal: [
    'grow_audience',
    'save_time',
    'manage_clients',
    'grow_business',
    'other',
  ],
} as const;

type OnboardingQuestion = keyof typeof ONBOARDING_QUESTIONS;
// The order they are asked in; answering the last one saves all three
const ABOUT_QUESTIONS: OnboardingQuestion[] = ['role', 'goal', 'source'];
const LAST_QUESTION = ABOUT_QUESTIONS[ABOUT_QUESTIONS.length - 1];
const BUSINESS_ROLES: string[] = ['agency', 'company_team'];

// The kit's icon for an answer's card or tile; the networks among the
// sources show their own logo (/icons/platforms) instead
const PICK_ICONS: Record<string, IconName> = {
  creator: 'film',
  freelancer: 'user',
  agency: 'users',
  small_business: 'tag',
  company_team: 'building-2',
  grow_audience: 'chart-column',
  save_time: 'clock',
  manage_clients: 'users',
  grow_business: 'arrow-up-right',
  google: 'search',
  ai_assistant: 'sparkles',
  friend: 'users',
  other: 'ellipsis',
};

// Tadween: the "About you" answers while they are given, held above the
// screens so Back finds them as they were and the preview shows the name as
// it is typed. Sign-up no longer asks for a workspace name, so an owner or
// admin can rename the workspace here (prefilled with the name it got at
// sign-up).
const useAboutAnswers = () => {
  const fetch = useFetch();
  const t = useT();
  const { mutate } = useOnboardingAnswered();
  const user = useUser();
  const {
    data: organizations,
    error: organizationsError,
    mutate: mutateOrganizations,
  } = useOrganizations();
  const workspace = Array.isArray(organizations)
    ? organizations.find((org: { id: string }) => org.id === user?.orgId)
    : undefined;
  const canRename = user?.role === 'SUPERADMIN' || user?.role === 'ADMIN';
  // null until typed in, so the name shows as soon as it loads
  const [workspaceName, setWorkspaceName] = useState<string | null>(null);
  const nextName = (workspaceName ?? workspace?.name ?? '').trim();
  const [picked, setPicked] = useState<Picks>({});
  const [other, setOther] = useState<Record<OnboardingQuestion, string>>({
    source: '',
    role: '',
    goal: '',
  });
  const [company, setCompany] = useState('');
  const [website, setWebsite] = useState('');
  const [saving, setSaving] = useState(false);

  const labels: Record<OnboardingQuestion, Record<string, string>> = {
    source: {
      tiktok: t('tdw_ob_source_tiktok', 'TikTok'),
      instagram: t('tdw_ob_source_instagram', 'Instagram'),
      youtube: t('tdw_ob_source_youtube', 'YouTube'),
      linkedin: t('tdw_ob_source_linkedin', 'LinkedIn'),
      x: t('tdw_ob_source_x', 'X'),
      facebook: t('tdw_ob_source_facebook', 'Facebook'),
      google: t('tdw_ob_source_google', 'Google search'),
      ai_assistant: t('tdw_ob_source_ai', 'AI assistant (ChatGPT, Claude…)'),
      friend: t('tdw_ob_source_friend', 'A friend or colleague'),
      other: t('tdw_ob_other', 'Other'),
    },
    role: {
      creator: t('tdw_ob_role_creator', 'Creator'),
      freelancer: t('tdw_ob_role_freelancer', 'Freelancer'),
      agency: t('tdw_ob_role_agency', 'Agency'),
      small_business: t('tdw_ob_role_small_business', 'Small business'),
      company_team: t(
        'tdw_ob_role_company_team',
        'Marketing team at a company'
      ),
      other: t('tdw_ob_other', 'Other'),
    },
    goal: {
      grow_audience: t('tdw_ob_goal_grow_audience', 'Grow an audience'),
      save_time: t('tdw_ob_goal_save_time', 'Save time'),
      manage_clients: t('tdw_ob_goal_manage_clients', 'Manage clients'),
      grow_business: t('tdw_ob_goal_grow_business', 'Grow a business'),
      other: t('tdw_ob_other', 'Other'),
    },
  };

  // the line under a card's label (the role and goal cards)
  const hints: Record<string, string> = {
    creator: t('tdw_ob_role_creator_hint', 'You post for your own audience'),
    freelancer: t(
      'tdw_ob_role_freelancer_hint',
      'You run social for a few clients'
    ),
    agency: t(
      'tdw_ob_role_agency_hint',
      'A team with many client accounts'
    ),
    small_business: t(
      'tdw_ob_role_small_business_hint',
      'You market your own business'
    ),
    company_team: t(
      'tdw_ob_role_company_team_hint',
      'Several people, one brand'
    ),
    grow_audience: t(
      'tdw_ob_goal_grow_audience_hint',
      'More followers and reach'
    ),
    save_time: t('tdw_ob_goal_save_time_hint', 'Plan a week in one sitting'),
    manage_clients: t(
      'tdw_ob_goal_manage_clients_hint',
      'Every client in one place'
    ),
    grow_business: t(
      'tdw_ob_goal_grow_business_hint',
      'Turn posts into customers'
    ),
    other: t('tdw_ob_other_hint', 'Tell us in your own words'),
  };

  const questions: Record<OnboardingQuestion, string> = {
    source: t('tdw_ob_source_question', 'How did you hear about us?'),
    role: t('tdw_ob_role_question', 'What describes you best?'),
    goal: t('tdw_ob_goal_question', 'What is your main goal?'),
  };

  // A card's or tile's click: the picks with it, returned so the caller can
  // go on from them before they render. Another answer than "Other" drops
  // what was typed in its field.
  const pick = (question: OnboardingQuestion, value: string) => {
    const picks = { ...picked, [question]: value };
    setPicked(picks);
    if (value !== 'other') {
      setOther((o) => (o[question] ? { ...o, [question]: '' } : o));
    }
    return picks;
  };

  // Leaving the name screen: a new name of 3+ characters is saved, quietly
  const rename = async () => {
    if (
      !canRename ||
      !workspace ||
      nextName === workspace.name ||
      nextName.length < 3
    ) {
      return;
    }
    try {
      const res = await fetch('/settings/name', {
        method: 'PUT',
        body: JSON.stringify({ name: nextName }),
      });
      if (res.ok) {
        mutateOrganizations();
      }
    } catch (e) {
      // the name can still be changed in settings
    }
  };

  // Answering the last question: the three answers in one request (the
  // picks passed in, when the click that made them hasn't rendered yet). The
  // server needs all three; Back after Skip can leave some out, then nothing
  // is sent.
  const save = async (picks: Picks = picked) => {
    if (!(picks.source && picks.role && picks.goal)) {
      return;
    }
    setSaving(true);
    const business = BUSINESS_ROLES.includes(picks.role);
    // a free-text answer only goes with "other"
    const otherText = (question: OnboardingQuestion) =>
      picks[question] === 'other' ? other[question].trim() : '';
    const extra = {
      sourceOther: otherText('source'),
      roleOther: otherText('role'),
      goalOther: otherText('goal'),
      company: business ? company.trim() : '',
      website: business ? website.trim() : '',
    };
    try {
      const res = await fetch('/user/onboarding-answers', {
        method: 'POST',
        body: JSON.stringify({
          source: picks.source,
          role: picks.role,
          goal: picks.goal,
          ...Object.fromEntries(
            Object.entries(extra).filter(([, value]) => value)
          ),
        }),
      });
      if (res.ok) {
        mutate({ answered: true }, { revalidate: false });
      }
    } catch (e) {
      // the answers are a nice-to-have: they never hold onboarding up
    }
    setSaving(false);
  };

  return {
    workspace,
    // the workspaces answered (or failed): whether to ask for the name is known
    workspaceLoaded: !!organizations || !!organizationsError,
    canRename,
    workspaceName,
    setWorkspaceName,
    nextName,
    picked,
    pick,
    other,
    setOther,
    company,
    setCompany,
    website,
    setWebsite,
    saving,
    labels,
    hints,
    questions,
    rename,
    save,
  };
};

type AboutAnswers = ReturnType<typeof useAboutAnswers>;

// Tadween: "About you" on its own, one question per screen (the workspace's
// name first for an owner or admin). Answering the last saves the answers
// once. Exported for any other screen that asks them (it only needs a
// TidllyScope around it); the onboarding modal shows the same screens under
// its preview, with Back and Skip in its top bar. This one has no top bar,
// so no Skip.
export const OnboardingQuestions: FC<{
  onDone: () => void;
  onSkip: () => void;
}> = ({ onDone }) => {
  const about = useAboutAnswers();
  const t = useT();
  const [question, setQuestion] = useState<AboutKey>();
  // wait for the workspace, so the name screen doesn't appear first later
  if (!about.workspaceLoaded) {
    return <Spinner label={t('loading', 'Loading')} />;
  }
  const askName = about.canRename && !!about.workspace;
  const current = question ?? aboutScreens(askName, about.picked)[0];
  return (
    <div key={current} className="tdw-obm-q">
      <OnboardingAboutStep
        about={about}
        question={current}
        onNext={(picks = about.picked) => {
          const keys = aboutScreens(askName, picks);
          const next = keys[keys.indexOf(current) + 1];
          if (next) {
            setQuestion(next);
          } else {
            onDone();
          }
        }}
      />
    </div>
  );
};

// One field with its arrow inside and the picks so far as chips above it,
// over a soft glow. Enter submits. The title labels it, its line (and the
// error) describe it. Under a question's options ("Other") it has no chips.
const OnboardingField: FC<{
  titleId: string;
  chips?: ReactNode;
  // under the options of a question: no chip row
  inline?: boolean;
  error?: string;
  // the arrow is off (a name under 3 characters)
  blocked?: boolean;
  // the answers are being saved
  loading?: boolean;
  onSubmit: () => void;
  input: InputHTMLAttributes<HTMLInputElement>;
}> = ({ titleId, chips, inline, error, blocked, loading, onSubmit, input }) => {
  const t = useT();
  const arrows = useArrows();
  return (
    <form
      className="tdw-obm-field"
      onSubmit={(e) => {
        e.preventDefault();
        if (blocked || loading) {
          return;
        }
        onSubmit();
      }}
    >
      <div className="tdw-obm-field-box">
        {/* keeps its height when empty, so the field never jumps */}
        {inline ? null : <div className="tdw-obm-chiprow">{chips}</div>}
        <div className="tdw-obm-field-input">
          <input
            ref={takeFocus}
            className="pz-input tdw-obm-input"
            aria-labelledby={titleId}
            aria-describedby={`${titleId}-text${
              error ? ` ${titleId}-error` : ''
            }`}
            aria-invalid={!!error || undefined}
            {...input}
          />
          <IconButton
            type="submit"
            variant="primary"
            icon={loading ? 'loader-circle' : arrows.next}
            label={t('continue', 'Continue')}
            className={cx('tdw-obm-go', loading && 'is-loading')}
            disabled={blocked || loading}
            aria-busy={loading || undefined}
          />
        </div>
      </div>
      {error ? (
        <p id={`${titleId}-error`} className="tdw-obm-error">
          {error}
        </p>
      ) : null}
    </form>
  );
};

// An answer shown above a field (a span, not a button)
const OnboardingChip: FC<{ children: ReactNode }> = ({ children }) => (
  <span className="tdw-obm-chip">{children}</span>
);

// One "About you" screen: the workspace's name, a question as cards (role,
// goal) or tiles (source), or a business's name and website. A card's pick
// shows for a moment, then the next screen; the last question saves the
// answers first. "Other" stays: its field opens under the options and goes
// on (and saves, on the last question) from its arrow.
const OnboardingAboutStep: FC<{
  about: AboutAnswers;
  question: AboutKey;
  // the picks the click just made, when there are any
  onNext: (picks?: Picks) => void;
}> = ({ about, question, onNext }) => {
  const t = useT();
  const arrows = useArrows();
  const id = useId();
  // one click per screen: the pause before the next screen ignores others
  const busy = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  // "Other"'s field, focused again when "Other" is clicked while it's open
  const otherField = useRef<HTMLDivElement>(null);

  const choose = async (key: OnboardingQuestion, value: string) => {
    if (busy.current) {
      return;
    }
    if (value === 'other') {
      // its field opens (and takes the focus as it mounts)
      about.pick(key, value);
      takeFocus(otherField.current?.querySelector('input') || null);
      return;
    }
    busy.current = true;
    const picks = about.pick(key, value);
    if (key === LAST_QUESTION) {
      // no pause: the tile shows the saving state until the answers are in
      await about.save(picks);
      onNext(picks);
      return;
    }
    timer.current = setTimeout(() => onNext(picks), 140);
  };

  if (question === 'name') {
    const name = about.workspaceName ?? about.workspace?.name ?? '';
    // the name as it will be saved, live in the chip above the field
    const live: string = about.nextName;
    const short = live.length < 3;
    // the arrow is off while the name is short; the error shows once typed,
    // or straight away for a short name from sign-up (there's no Skip here)
    const error =
      short && (about.workspaceName !== null || live.length > 0);
    return (
      <>
        <StepTitle
          id={id}
          focus={false}
          title={t('tdw_ob_name_title', 'Name your workspace')}
          description={t(
            'tdw_ob_workspace_name_hint',
            'Your posts, channels and team live here. You can change it later in settings.'
          )}
        />
        <OnboardingField
          titleId={id}
          chips={
            live ? (
              <OnboardingChip>
                <span className="tdw-obm-chip-tile" aria-hidden="true">
                  {Array.from(live)[0]?.toUpperCase()}
                </span>
                <bdi>{live}</bdi>
              </OnboardingChip>
            ) : null
          }
          error={
            error
              ? t('tdw_ob_workspace_name_short', 'Use at least 3 characters.')
              : undefined
          }
          blocked={short}
          onSubmit={() => {
            about.rename();
            onNext();
          }}
          input={{
            maxLength: 128,
            autoComplete: 'organization',
            value: name,
            onChange: (e) => about.setWorkspaceName(e.target.value),
          }}
        />
      </>
    );
  }

  if (question === 'company' || question === 'website') {
    const role = about.picked.role ? about.labels.role[about.picked.role] : '';
    const company = about.company.trim();
    return (
      <>
        <StepTitle
          id={id}
          focus={false}
          title={
            question === 'company'
              ? t('tdw_ob_company_title', 'What is your company called?')
              : t('tdw_ob_website_title', 'What is its website?')
          }
          description={
            question === 'company'
              ? t('tdw_ob_company_sub', 'Optional. Leave it empty to move on.')
              : t('tdw_ob_website_sub', 'Optional. Leave it empty to move on.')
          }
        />
        <OnboardingField
          titleId={id}
          chips={
            <>
              {role ? (
                <OnboardingChip>
                  <bdi>{role}</bdi>
                </OnboardingChip>
              ) : null}
              {question === 'website' && company ? (
                <OnboardingChip>
                  <bdi>{company}</bdi>
                </OnboardingChip>
              ) : null}
            </>
          }
          onSubmit={() => onNext()}
          input={
            question === 'company'
              ? {
                  maxLength: 120,
                  autoComplete: 'organization',
                  placeholder: t('tdw_ob_company_placeholder', 'Company name'),
                  value: about.company,
                  onChange: (e) => about.setCompany(e.target.value),
                }
              : {
                  maxLength: 120,
                  inputMode: 'url',
                  autoComplete: 'url',
                  dir: 'ltr',
                  placeholder: t(
                    'tdw_ob_website_placeholder',
                    'yourcompany.com'
                  ),
                  value: about.website,
                  onChange: (e) => about.setWebsite(e.target.value),
                }
          }
        />
      </>
    );
  }

  const key = question as OnboardingQuestion;
  const subs: Record<OnboardingQuestion, string> = {
    role: t('tdw_ob_role_sub', 'We use this to fit the app to how you work.'),
    goal: t('tdw_ob_goal_sub', 'Pick the one that matters most right now.'),
    source: t('tdw_ob_source_sub', 'So we know where people find tidlly.'),
  };
  const picked = about.picked[key];

  return (
    <>
      <StepTitle id={id} title={about.questions[key]} description={subs[key]} />
      <div className={cx('tdw-obm-pick', key === 'source' && 'is-tiles')}>
        {key === 'source' ? (
          // Tiles, five a row: the network's logo, or the kit's icon in a circle
          <div
            className="tdw-obm-tiles is-source"
            role="group"
            aria-labelledby={id}
          >
            {ONBOARDING_QUESTIONS.source.map((value) => {
              const on = picked === value;
              // "Other" saves from its field's arrow, which shows the spinner
              const saving = on && about.saving && value !== 'other';
              return (
                <button
                  key={value}
                  type="button"
                  className="tdw-obm-tile"
                  aria-pressed={on}
                  aria-busy={saving || undefined}
                  disabled={about.saving && !on}
                  onClick={() => choose(key, value)}
                >
                  <span className="tdw-obm-tile-icon">
                    {saving ? (
                      <Spinner size={20} label={t('loading', 'Loading')} />
                    ) : PICK_ICONS[value] ? (
                      <span className="tdw-obm-tile-round">
                        <Icon name={PICK_ICONS[value]} size={16} />
                      </span>
                    ) : (
                      <img src={`/icons/platforms/${value}.png`} alt="" />
                    )}
                  </span>
                  <span className="tdw-obm-tile-label">
                    {about.labels.source[value]}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          // Cards, three a row: icon, label, a line, and the arrow (a check
          // once picked)
          <div className="tdw-obm-choices" role="group" aria-labelledby={id}>
            {ONBOARDING_QUESTIONS[key].map((value) => {
              const on = picked === value;
              return (
                <button
                  key={value}
                  type="button"
                  className="tdw-obm-choice"
                  aria-pressed={on}
                  onClick={() => choose(key, value)}
                >
                  <span className="tdw-obm-choice-icon">
                    <Icon name={PICK_ICONS[value]} size={18} />
                  </span>
                  <span className="tdw-obm-choice-label">
                    {about.labels[key][value]}
                  </span>
                  <span className="tdw-obm-choice-hint">
                    {about.hints[value]}
                  </span>
                  <Icon
                    name={on ? 'check' : arrows.next}
                    className="tdw-obm-choice-arrow"
                  />
                </button>
              );
            })}
          </div>
        )}
        {picked === 'other' ? (
          // "Other"'s detail: optional, an empty answer goes on too
          <div ref={otherField} className="tdw-obm-reveal tdw-obm-other">
            <OnboardingField
              inline
              titleId={id}
              loading={key === LAST_QUESTION && about.saving}
              onSubmit={async () => {
                if (key === LAST_QUESTION) {
                  await about.save();
                }
                onNext();
              }}
              input={{
                maxLength: 120,
                placeholder: t(
                  'tdw_ob_other_sub',
                  'A few words are enough. You can leave it empty.'
                ),
                value: about.other[key],
                onChange: (e) =>
                  about.setOther((o) => ({ ...o, [key]: e.target.value })),
              }}
            />
          </div>
        ) : null}
      </div>
    </>
  );
};

// The channels connected so far, in the channels screen's order; the
// preview lists the same ones (one request: the launches screen's hook)
const useOnboardingChannels = () => {
  const { data } = useIntegrationList();
  return useMemo(() => {
    return orderBy(
      data,
      ['type', 'disabled', 'identifier'],
      ['desc', 'asc', 'asc']
    );
  }, [data]);
};

// The networks in a box; its foot row lists the channels connected so far
// and goes on to the agents (with or without one)
const OnboardingStep1: FC<{ onNext: () => void }> = ({ onNext }) => {
  const fetch = useFetch();
  const t = useT();
  const arrows = useArrows();
  const sortedIntegrations = useOnboardingChannels();

  const getIntegrations = useCallback(async () => {
    return (await fetch('/integrations')).json();
  }, []);

  const { data } = useSWR('get-all-integrations-onboarding', getIntegrations);

  return (
    <>
      <StepTitle
        title={t('tdw_ob_channels_title', 'Connect your first channel')}
        description={t(
          'tdw_ob_channels_sub',
          'Pick a network and sign in. You can add more later.'
        )}
      />

      <div className="tdw-obm-box">
        {/* Available platforms - using AddProviderComponent */}
        {data ? (
          <div className="pz-ob-providers">
            <AddProviderComponent
              invite={false}
              social={data.social || []}
              article={data.article || []}
              onboarding={true}
            />
          </div>
        ) : (
          <div className="tdw-obm-skeletons" aria-busy="true">
            {Array.from({ length: 12 }, (_, i) => (
              <Skeleton key={i} height={96} radius={14} />
            ))}
          </div>
        )}

        <div className="tdw-obm-box-foot">
          {sortedIntegrations.length > 0 ? (
            <div className="pz-ob-connected">
              {sortedIntegrations.map((integration: any) => (
                <span key={integration.id} className="pz-ob-chip">
                  <span className="pz-ob-chip-av">
                    <img
                      src={integration.picture || '/no-picture.jpg'}
                      alt=""
                    />
                    <img
                      src={`/icons/platforms/${integration.identifier}.png`}
                      alt=""
                    />
                  </span>
                  <bdi>{integration.name}</bdi>
                </span>
              ))}
            </div>
          ) : (
            <span className="tdw-obm-box-note">
              {t('tdw_ob_channels_none', 'No channels connected yet')}
            </span>
          )}
          <Button
            variant={sortedIntegrations.length > 0 ? 'primary' : 'ghost'}
            size="sm"
            iconEnd={arrows.next}
            onClick={onNext}
          >
            {sortedIntegrations.length > 0
              ? t('continue', 'Continue')
              : t('continue_without_channels', 'Continue without channels')}
          </Button>
        </div>
      </div>
    </>
  );
};

const onboardingAgents = [
  'Claude',
  'ChatGPT',
  'Claude Code',
  'Cursor',
  'Codex',
  'Grok Bot',
] as const;

type OnboardingAgent = (typeof onboardingAgents)[number];

// Every other MCP client, grouped under one tab with its own picker
const otherTab = 'Other agents' as const;
const otherAgents = mcpClients.filter(
  (client) => !(onboardingAgents as readonly string[]).includes(client)
);

// Not an agent, a tab showing the raw API key for people integrating by hand
const apiTab = 'API' as const;
type OnboardingTab = OnboardingAgent | typeof otherTab | typeof apiTab;

// The agents in a box: pick one (view A), then its setup (view B, `open`):
// a one-click action when there is one, and the steps by hand
const OnboardingStep2: FC<{
  open: boolean;
  onOpen: (open: boolean) => void;
  onNext: () => void;
}> = ({ open, onOpen, onNext }) => {
  const t = useT();
  const user = useUser();
  const { backendUrl, mcpUrl, mcpOfficialConnectors } = useVariables();
  const brand = useBrandLinks();
  const id = useId();
  const moreId = useId();
  const [tab, setTab] = useState<OnboardingTab>('Claude');
  const [otherAgent, setOtherAgent] = useState<McpClient>(otherAgents[0]);
  // the steps by hand under a one-click action, closed for every new agent
  const [byHand, setByHand] = useState(false);
  // back from a setup, its agent's tile takes the focus
  const [opened, setOpened] = useState(false);
  // The client the cards describe: the tab itself, or the pick inside "Other agents"
  const agent: AnyMcpClient | typeof apiTab =
    tab === otherTab ? otherAgent : tab;
  const [auth, setAuth] = useState<McpAuth>('oauth');
  const [revealed, setRevealed] = useState(false);
  const mcpBase = mcpUrl || backendUrl;
  const apiKey = user?.publicApi || '';
  const available = !!apiKey && !!user?.tier?.public_api;
  // Tadween: the assistants' tidlly pages (mcpConnectorUrls), opt-in only
  const officialConnectors = !!mcpOfficialConnectors;
  const cliCommands = fillCliSteps(backendUrl, apiKey).map((step) => step.code);

  const { config, hint } =
    agent === apiTab
      ? { config: '', hint: '' }
      : // the server is listed under the brand's name, and the chat
        // instructions point at this backend's public API
        getMcpConfig(agent, auth, mcpBase, apiKey, backendUrl, brand.slug);

  const maskedConfig =
    revealed || auth === 'oauth' || !apiKey
      ? config
      : config.replace(
          new RegExp(apiKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'),
          '*'.repeat(apiKey.length)
        );

  // tidlly's own listings in the assistants' directories (an empty URL hides
  // the action), then the assistants' tidlly pages (mcpConnectorUrls)
  const listings: Record<string, { href: string; label: string }> = {
    Claude: { href: CLAUDE_APP_URL, label: t('add_to_claude', 'Add to Claude') },
    'Grok Bot': {
      href: GROK_APP_URL,
      label: t('tdw_add_to_grok', 'Add to Grok'),
    },
  };
  const connectors: Record<string, { href: string; label: string }> = {
    Claude: {
      href: mcpConnectorUrls.Claude,
      label: t('add_to_claude', 'Add to Claude'),
    },
    ChatGPT: {
      href: mcpConnectorUrls.ChatGPT,
      label: t('add_to_chatgpt', 'Add to ChatGPT'),
    },
    Cursor: {
      href: mcpConnectorUrls.Cursor,
      label: t('add_to_cursor', 'Add to Cursor'),
    },
    'Grok Bot': {
      href: mcpConnectorUrls['Grok Bot'],
      label: t('add_to_grok_bot', 'Add to Grok Bot'),
    },
  };
  // The agent's one-click action, first match wins: the listing (tidlly's
  // cloud only), the tidlly page (opt-in), or none
  const listing = isSelfHosted ? undefined : listings[agent];
  const connector = officialConnectors ? connectors[agent] : undefined;
  const quick = listing?.href
    ? {
        ...listing,
        line: t(
          'tdw_ob_agent_listing',
          'Add tidlly from the directory. You sign in once, with no API key.'
        ),
      }
    : connector
    ? {
        ...connector,
        line: isSelfHosted
          ? t(
              'connector_self_hosted_description',
              'The official connector works with self-hosted {{name}} too. When asked to sign in, choose "Use self-hosted" and enter {{url}} with your API key.',
              {
                url: mcpBase,
                name: brand.name,
                interpolation: { escapeValue: false },
              }
            )
          : t(
              'connector_onboarding_description',
              'The fastest way: add {{name}} with one click, you will be asked to sign in',
              { name: brand.name }
            ),
      }
    : null;

  const maskedApiKey = revealed ? apiKey : '*'.repeat(apiKey.length);
  // the key stays hidden in the terminal lines too until Reveal
  const shownCliCommands = cliCommands.map((line) =>
    revealed || !apiKey ? line : line.split(apiKey).join(maskedApiKey)
  );

  const revealButton = (
    <Button
      size="sm"
      icon={revealed ? 'eye-off' : 'eye'}
      onClick={() => setRevealed(!revealed)}
    >
      {revealed ? t('hide', 'Hide') : t('reveal', 'Reveal')}
    </Button>
  );

  const chatSection = (
    <section className="pz-ob-panel">
      <header className="pz-ob-panel-head">
        <h3 className="headline">{t('chat', 'Chat')}</h3>
        <p>
          {t(
            'tdw_chat_onboarding_api',
            'No MCP settings needed. Paste this into the chat: the agent asks you for your API key and calls the {{name}} API.',
            { name: brand.name }
          )}
        </p>
      </header>
      <div className="pz-ob-panel-body">
        <pre className="pz-ob-code">{config}</pre>
        <div className="pz-ob-actions">
          <CopyButton text={config} label={t('copy', 'Copy')} />
        </div>
        <div className="pz-ob-hint">{t('api_key', 'API Key')}</div>
        <pre className="pz-ob-code">{maskedApiKey}</pre>
        <div className="pz-ob-actions">
          {revealButton}
          <CopyButton text={apiKey} label={t('copy', 'Copy')} />
        </div>
      </div>
    </section>
  );

  const apiSection = (
    <>
      <section className="pz-ob-panel is-row">
        <header className="pz-ob-panel-head">
          <h3 className="headline">{t('documentation', 'Documentation')}</h3>
          <p>
            {t(
              'api_onboarding_description',
              'Use the {{name}} API from your own code, n8n or any other automation',
              { name: brand.name }
            )}
          </p>
        </header>
        {brand.docs('/public-api/introduction') ? (
          <a
            className="pz-btn pz-btn-primary pz-btn-md no-underline"
            href={brand.docs('/public-api/introduction')}
            target="_blank"
            rel="noreferrer"
          >
            <McpClientIcon client={apiTab} size={18} />
            {t('read_the_api_docs', 'Read the API docs')}
          </a>
        ) : null}
      </section>
      <section className="pz-ob-panel">
        <header className="pz-ob-panel-head">
          <h3 className="headline">{t('api_key', 'API Key')}</h3>
          <p>
            {t(
              'api_key_onboarding_description',
              'Send it as the Authorization header on every request'
            )}
          </p>
        </header>
        <div className="pz-ob-panel-body">
          <pre className="pz-ob-code">{maskedApiKey}</pre>
          <div className="pz-ob-actions">
            {revealButton}
            <CopyButton text={apiKey} label={t('copy', 'Copy')} />
          </div>
        </div>
      </section>
    </>
  );

  const mcpSection = (
    <section className="pz-ob-panel">
      <header className="pz-ob-panel-head">
        <h3 className="headline">{t('mcp', 'MCP')}</h3>
        <p>
          {t(
            'mcp_onboarding_description',
            'Give your agent {{name}} tools to create, schedule and manage posts',
            { name: brand.name }
          )}
        </p>
      </header>
      <div className="pz-ob-panel-body">
        <div className="pz-ob-hint">{t('auth_method', 'Authentication')}</div>
        <div className="pz-ob-chips is-start">
          {(['oauth', 'apikey'] as const).map((m) => (
            <button
              key={m}
              type="button"
              className="pz-ob-agent"
              aria-pressed={auth === m}
              onClick={() => setAuth(m)}
            >
              {m === 'oauth'
                ? t('sign_in_no_api_key', 'Sign in with {{name}} (no API key)', {
                    name: brand.name,
                  })
                : t('api_key', 'API Key')}
            </button>
          ))}
        </div>
        <div className="pz-ob-hint">
          {hint}
          {auth === 'oauth' &&
            ` ${t(
              'oauth_sign_in_hint',
              'Your agent will open a browser window to sign in to {{name}}.',
              { name: brand.name }
            )}`}
        </div>
        <pre className="pz-ob-code">{maskedConfig}</pre>
        <div className="pz-ob-actions">
          {auth === 'apikey' && revealButton}
          <CopyButton text={config} label={t('copy', 'Copy')} />
        </div>
      </div>
    </section>
  );

  const cliSection = (
    <section className="pz-ob-panel">
      <header className="pz-ob-panel-head">
        <h3 className="headline">{t('tdw_terminal', 'Terminal')}</h3>
        <p>
          {t(
            'tdw_cli_onboarding_api',
            'Call the {{name}} API from a terminal or a script with your API key',
            { name: brand.name }
          )}
        </p>
      </header>
      <div className="pz-ob-panel-body">
        <pre className="pz-ob-code">{shownCliCommands.join('\n')}</pre>
        <div className="pz-ob-actions">
          {revealButton}
          <CopyButton
            text={cliCommands.join(' && ')}
            label={t('copy', 'Copy')}
          />
        </div>
      </div>
    </section>
  );

  const tabLabel = (item: OnboardingTab) =>
    item === otherTab
      ? t('other_agents', 'Other agents')
      : item === apiTab
      ? t('api', 'API')
      : item;

  // the agent's steps by hand, as they were
  const sections =
    agent === apiTab ? (
      apiSection
    ) : isChatOnlyMcpClient(agent) ? (
      chatSection
    ) : (
      <div className="pz-ob-panels">
        {mcpSection}
        {cliSection}
      </div>
    );

  return (
    <>
      <StepTitle
        id={id}
        title={t('tdw_ob_agents_title', 'Connect your AI agent')}
        description={t(
          'tdw_ob_agents_sub',
          'Pick the one you use. It can write and schedule posts for you.'
        )}
      />

      <div className="tdw-obm-box">
        {!available ? (
          <p className="tdw-obm-box-empty">
            {t(
              'agent_access_unavailable',
              'Agent access is not available for your current plan or role. You can set it up later under Settings > Developers.'
            )}
          </p>
        ) : !open ? (
          // View A: one tile per agent; a click opens its setup
          <div key="pick" className="tdw-obm-view">
            <div
              className="tdw-obm-tiles is-agents"
              role="group"
              aria-labelledby={id}
            >
              {[...onboardingAgents, otherTab, apiTab].map((item) => (
                <button
                  key={item}
                  ref={opened && item === tab ? takeFocus : undefined}
                  type="button"
                  className="tdw-obm-tile"
                  onClick={() => {
                    setTab(item);
                    setByHand(false);
                    setOpened(true);
                    onOpen(true);
                  }}
                >
                  <span className="tdw-obm-tile-icon">
                    <McpClientIcon client={item} size={28} />
                  </span>
                  <span className="tdw-obm-tile-label">{tabLabel(item)}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          // View B: the agent's setup; its chip goes back to the tiles
          <div key="setup" className="tdw-obm-view">
            <button
              ref={takeFocus}
              type="button"
              className="tdw-obm-picked"
              aria-label={t('tdw_ob_agent_change', 'Change agent')}
              onClick={() => onOpen(false)}
            >
              <McpClientIcon client={tab} size={18} />
              {tabLabel(tab)}
              <Icon name="x" size={14} className="tdw-obm-picked-x" />
            </button>
            {tab === otherTab && (
              <div className="pz-ob-chips is-start">
                {otherAgents.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className="pz-ob-agent is-sm"
                    aria-pressed={otherAgent === item}
                    onClick={() => {
                      setOtherAgent(item);
                      setByHand(false);
                    }}
                  >
                    <McpClientIcon client={item} size={14} />
                    {item}
                  </button>
                ))}
              </div>
            )}

            {quick ? (
              <>
                <div className="tdw-obm-quick">
                  <McpClientIcon client={agent} size={40} />
                  <p>{quick.line}</p>
                  <a
                    className="pz-btn pz-btn-primary pz-btn-lg no-underline"
                    href={quick.href}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {quick.label}
                    <Icon name="external-link" size={16} />
                  </a>
                </div>
                <button
                  type="button"
                  className="pz-btn pz-btn-ghost pz-btn-sm tdw-obm-more"
                  aria-expanded={byHand}
                  aria-controls={moreId}
                  onClick={() => setByHand(!byHand)}
                >
                  {t('tdw_ob_agent_by_hand', 'Set it up by hand')}
                  <Icon name="chevron-down" size={14} />
                </button>
                <div id={moreId} className="tdw-obm-reveal" hidden={!byHand}>
                  {sections}
                </div>
              </>
            ) : (
              sections
            )}
          </div>
        )}

        <div className="tdw-obm-box-foot">
          <span className="tdw-obm-box-note is-later">
            {t(
              'agent_settings_later',
              'More agents and full instructions are available under Settings > Developers'
            )}
          </span>
          <Button variant="primary" size="sm" onClick={onNext}>
            {t('get_started', 'Get Started')}
          </Button>
        </div>
      </div>
    </>
  );
};
