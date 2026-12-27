'use client';

import {
  CSSProperties,
  FC,
  KeyboardEvent as ReactKeyboardEvent,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import clsx from 'clsx';
import useSWR from 'swr';
import { createPortal } from 'react-dom';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Tooltip } from 'react-tooltip';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useUser } from '@gitroom/frontend/components/layout/user.context';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import {
  TidllySheetGroup,
  TidllySheetRow,
} from '@gitroom/frontend/components/tidlly/sheet/tidlly.sheet';
import { useGlide } from '@gitroom/frontend/components/tidlly/ui';
import {
  NewWorkspaceDialog,
  offersNewWorkspace,
  useWorkspaceAllowance,
} from '@gitroom/frontend/components/tidlly/shell/workspace.create';

// Tadween app shell: the left menu is a full panel (workspace, labelled items)
// or an icon rail with floating labels. ⌘\ / Ctrl+\ or the panel button switches.
// The choice is kept in localStorage (`tdw-side`, as in the design system); a
// menu collapsed before that still has it in the `tdw-side` cookie, read once.
// Styles: app/tidlly/shell.scss. Below the `mobile` breakpoint the sidebar
// gives way to the bottom dock (dock.tsx).

const SIDE_KEY = 'tdw-side';
const readSide = () => {
  // server render: the menu itself only renders in the browser
  if (typeof window === 'undefined') {
    return 'full';
  }
  try {
    const saved = localStorage.getItem(SIDE_KEY);
    if (saved) {
      return saved;
    }
  } catch (e) {
    // storage blocked: fall back to the cookie
  }
  return /(?:^|; )tdw-side=rail(?:;|$)/.test(document.cookie) ? 'rail' : 'full';
};

// Pages that bring a side panel of their own (the settings nav, the agent's
// channels and chats, the analytics channel list): the menu folds to the rail
// there so two panels never sit side by side. The fold isn't saved, and the
// panel button still opens the menu for that visit.
const OWN_PANEL = ['/settings', '/agents', '/analytics'];

export const useSidebarCollapsed = () => {
  const pathname = usePathname();
  const [side, setSide] = useState(readSide);
  // the folded section this page belongs to, if any
  const section = OWN_PANEL.find((p) => pathname === p || pathname?.startsWith(p + '/')) || '';
  const folded = !!section;
  // what the person chose in this folded section, forgotten on leaving it
  const [visit, setVisit] = useState<string | null>(null);
  useEffect(() => {
    setVisit(null);
  }, [section]);
  const collapsed = (folded ? visit || 'rail' : side) === 'rail';

  const toggle = useCallback(() => {
    const next = collapsed ? 'full' : 'rail';
    if (folded) {
      setVisit(next);
      return;
    }
    setSide(next);
    try {
      localStorage.setItem(SIDE_KEY, next);
    } catch (e) {
      // not remembered, the menu still switches
    }
  }, [collapsed, folded]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === '\\') {
        e.preventDefault();
        toggle();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [toggle]);

  return { collapsed, toggle };
};

// Same SWR key as OrganizationSelector, so both share one request.
export const useOrganizations = () => {
  const fetch = useFetch();
  const load = useCallback(async () => {
    return await (await fetch('/user/organizations')).json();
  }, []);
  return useSWR('organizations', load, {
    revalidateIfStale: false,
    revalidateOnFocus: false,
    refreshWhenOffline: false,
    refreshWhenHidden: false,
    revalidateOnReconnect: false,
  });
};

// Labels for the collapsed rail. A dedicated react-tooltip instance that also opens
// on keyboard focus. Portalled to <body>: #left-menu is position: fixed, which makes
// it a stacking context the page content would otherwise paint over.
export const RailTooltip: FC = () => {
  if (typeof document === 'undefined') {
    return null;
  }
  const rtl = document.documentElement.dir === 'rtl';
  return createPortal(
    <Tooltip
      id="tdw-rail"
      className="tdw-railtip"
      place={rtl ? 'left' : 'right'}
      positionStrategy="fixed"
      offset={12}
      delayShow={150}
      noArrow={true}
      opacity={1}
      openEvents={{ mouseenter: true, focus: true }}
      closeEvents={{ mouseleave: true, blur: true }}
    />,
    document.body
  );
};

const ChevronsUpDown: FC = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="m7 15 5 5 5-5M7 9l5-5 5 5" />
  </svg>
);

// The workspaces, the current one and the switch. Switching is upstream's own:
// POST /user/change-org, then reload, as OrganizationSelector does.
const useWorkspaces = () => {
  const t = useT();
  const fetch = useFetch();
  const user = useUser();
  const { data } = useOrganizations();
  const list: {
    id: string;
    name: string;
    users?: { role: 'SUPERADMIN' | 'ADMIN' | 'USER' }[];
  }[] = Array.isArray(data) ? data : [];
  // the role in each workspace, as the old top-bar switcher listed it
  const roleLabel = (role?: string) =>
    role === 'SUPERADMIN'
      ? t('tdw_role_owner', 'Owner')
      : role === 'ADMIN'
      ? t('tdw_role_admin', 'Admin')
      : role
      ? t('tdw_role_member', 'Member')
      : '';
  const current = list.find((d) => d.id === user?.orgId);

  const changeOrg = useCallback(
    async (id: string) => {
      if (id === user?.orgId) {
        return;
      }
      await fetch('/user/change-org', {
        method: 'POST',
        body: JSON.stringify({ id }),
      });
      window.location.reload();
    },
    [user?.orgId]
  );

  return { list, current, orgId: user?.orgId, roleLabel, changeOrg };
};

const CheckIcon: FC = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

const PlusIcon: FC = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 5v14M5 12h14" />
  </svg>
);

// The menus' rows: the workspaces, then "New workspace"
const MENU_ROWS = '[role="menuitemradio"], [role="menuitem"]';

// A workspace's tile. Workspaces have no logo or picture, so each gets one of
// three gradients, picked from its id (the same one everywhere), with its
// initial in white. Styles: .tdw-ws-tile in app/tidlly/shell.scss.
const WorkspaceTile: FC<{ id?: string; name: string; small?: boolean }> = ({
  id = '',
  name,
  small,
}) => {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return (
    <span
      className={clsx('tdw-ws-tile', `is-g${(hash % 3) + 1}`, small && 'is-small')}
      aria-hidden="true"
    >
      {Array.from(name.trim())[0]?.toUpperCase()}
    </span>
  );
};

// The workspace's tile and name open the workspace list (design system: the
// sidebar's switcher), a spring menu like the account menu: it grows from the
// header (from beside the tile on the rail), its rows rise in, and a highlight
// glides under the pointer, the arrow keys and the focus. Admins of a plan
// that covers more than one workspace (Business, Agency) also get "New
// workspace" there, or an upgrade once the plan's workspaces are used. With a
// single workspace and nothing to add it is just the tile and the name.
const WorkspaceSwitcher: FC<{ collapsed: boolean }> = ({ collapsed }) => {
  const t = useT();
  const { list, current, orgId, roleLabel, changeOrg } = useWorkspaces();
  const { data: allowance } = useWorkspaceAllowance();
  const offer = offersNewWorkspace(allowance);
  const [creating, setCreating] = useState(false);
  const [open, setOpen] = useState(false);
  const [style, setStyle] = useState<CSSProperties>({});
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const {
    span: glideSpan,
    move: glideTo,
    menu: glideMenu,
  } = useGlide(MENU_ROWS);
  const name = current?.name || 'Tidlly';

  // expanded, the menu hangs under the header; on the rail it opens beside the tile
  const place = useCallback(() => {
    const r = trigger.current?.getBoundingClientRect();
    if (!r) {
      return;
    }
    const rtl = document.documentElement.dir === 'rtl';
    setStyle(
      collapsed
        ? {
            top: r.top,
            [rtl ? 'right' : 'left']: rtl
              ? window.innerWidth - r.left + 8
              : r.right + 8,
            width: 248,
          }
        : {
            top: r.bottom + 6,
            [rtl ? 'right' : 'left']: rtl ? window.innerWidth - r.right : r.left,
            width: Math.max(r.width, 232),
          }
    );
  }, [collapsed]);

  const toggle = useCallback(() => {
    if (!open) {
      place();
    }
    setOpen(!open);
  }, [open, place]);

  // the header moves when the sidebar collapses or expands: the menu closes
  const [shownFor, setShownFor] = useState(collapsed);
  if (shownFor !== collapsed) {
    setShownFor(collapsed);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) {
      // the menu stays mounted: it opens again with no highlight
      glideTo(null);
      return;
    }
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!trigger.current?.contains(target) && !panel.current?.contains(target)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    const onResize = () => setOpen(false);
    // the focus starts on the current workspace
    (
      panel.current?.querySelector<HTMLElement>('[aria-checked="true"]') ||
      panel.current?.querySelector<HTMLElement>('[role="menuitemradio"]')
    )?.focus();
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [open, glideTo]);

  // the arrow keys, Home and End move the focus from row to row
  const onMenuKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const rows = Array.from(
      e.currentTarget.querySelectorAll<HTMLElement>(MENU_ROWS)
    );
    const at = rows.indexOf(document.activeElement as HTMLElement);
    const to =
      e.key === 'ArrowDown'
        ? at + 1
        : e.key === 'ArrowUp'
        ? at - 1
        : e.key === 'Home'
        ? 0
        : e.key === 'End'
        ? rows.length - 1
        : null;
    if (to === null || !rows.length) {
      return;
    }
    e.preventDefault();
    rows[(to + rows.length) % rows.length].focus();
  };

  const label = (
    <span className="tdw-side-ws tdw-side-label">
      <span className="tdw-side-ws-name">{name}</span>
      <span className="tdw-side-ws-caption">{t('workspace', 'Workspace')}</span>
    </span>
  );

  if (list.length < 2 && !offer) {
    return (
      <div className="tdw-side-brand">
        <WorkspaceTile id={orgId} name={name} />
        {label}
      </div>
    );
  }

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="tdw-side-brand tdw-side-switch"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`${t('workspace', 'Workspace')}: ${name}`}
        data-tooltip-id="tdw-rail"
        data-tooltip-content={name}
        data-tooltip-hidden={open}
        onClick={toggle}
      >
        <WorkspaceTile id={orgId} name={name} />
        {label}
        <span className="tdw-acct-chev tdw-side-label">
          <ChevronsUpDown />
        </span>
      </button>
      {createPortal(
        <div
          ref={panel}
          id={menuId}
          role="menu"
          aria-label={t('tdw_side_workspaces', 'Workspaces')}
          className={clsx(
            'tdw-acct-menu tdw-side-switch-menu',
            collapsed && 'is-beside',
            open && 'is-open'
          )}
          style={style}
          inert={!open}
          onKeyDown={onMenuKey}
          {...glideMenu}
        >
          <span ref={glideSpan} className="tdw-acct-glide" aria-hidden="true" />
          <span className="tdw-side-switch-head" aria-hidden="true">
            {t('tdw_side_workspaces', 'Workspaces')}
          </span>
          {list.map((org) => {
            const role = roleLabel(org.users?.[0]?.role);
            return (
              <button
                key={org.id}
                type="button"
                role="menuitemradio"
                aria-checked={org.id === orgId}
                className="tdw-acct-item tdw-side-switch-row"
                onClick={() => {
                  setOpen(false);
                  changeOrg(org.id);
                }}
              >
                <WorkspaceTile id={org.id} name={org.name} small={true} />
                <span className="tdw-side-switch-text">
                  <span className="tdw-side-switch-name">{org.name}</span>
                  {role ? (
                    <span className="tdw-side-switch-role">{role}</span>
                  ) : null}
                </span>
                {org.id === orgId ? <CheckIcon /> : null}
              </button>
            );
          })}
          {offer && allowance ? (
            <>
              <span className="tdw-acct-sep" role="separator" />
              {allowance.canCreate ? (
                <button
                  type="button"
                  role="menuitem"
                  className="tdw-acct-item tdw-side-switch-row"
                  onClick={() => {
                    setOpen(false);
                    setCreating(true);
                  }}
                >
                  <span className="tdw-side-switch-add" aria-hidden="true">
                    <PlusIcon />
                  </span>
                  <span className="tdw-side-switch-text">
                    <span className="tdw-side-switch-name">
                      {t('tdw_new_workspace', 'New workspace')}
                    </span>
                    {allowance.limit > 0 ? (
                      <span className="tdw-side-switch-role">
                        {t('tdw_workspaces_used', '{{used}} of {{limit}} on your plan', {
                          used: allowance.used,
                          limit: allowance.limit,
                        })}
                      </span>
                    ) : null}
                  </span>
                </button>
              ) : (
                <Link
                  href="/billing"
                  role="menuitem"
                  className="tdw-acct-item tdw-side-switch-row"
                  onClick={() => setOpen(false)}
                >
                  <span className="tdw-side-switch-add" aria-hidden="true">
                    <PlusIcon />
                  </span>
                  <span className="tdw-side-switch-text">
                    <span className="tdw-side-switch-name">
                      {t('tdw_more_workspaces', 'Get more workspaces')}
                    </span>
                    <span className="tdw-side-switch-role">
                      {t('tdw_workspaces_used', '{{used}} of {{limit}} on your plan', {
                        used: allowance.used,
                        limit: allowance.limit,
                      })}
                    </span>
                  </span>
                </Link>
              )}
            </>
          ) : null}
        </div>,
        document.body
      )}
      <NewWorkspaceDialog open={creating} onClose={() => setCreating(false)} />
    </>
  );
};

// Phones: the workspaces in the dock's More sheet (tidlly/shell/dock.tsx),
// when there is more than one to switch to or one can be added
export const WorkspaceSheetGroup: FC = () => {
  const t = useT();
  const { list, orgId, roleLabel, changeOrg } = useWorkspaces();
  const { data: allowance } = useWorkspaceAllowance();
  const offer = offersNewWorkspace(allowance);
  const [creating, setCreating] = useState(false);
  const router = useRouter();
  if (list.length < 2 && !offer) {
    return null;
  }
  return (
    <TidllySheetGroup label={t('workspace', 'Workspace')}>
      {list.map((org) => (
        <TidllySheetRow
          key={org.id}
          icon={org.id === orgId ? <CheckIcon /> : <span />}
          label={org.name}
          value={roleLabel(org.users?.[0]?.role)}
          current={org.id === orgId}
          chevron={false}
          onClick={() => changeOrg(org.id)}
        />
      ))}
      {offer && allowance ? (
        <TidllySheetRow
          icon={<PlusIcon />}
          label={
            allowance.canCreate
              ? t('tdw_new_workspace', 'New workspace')
              : t('tdw_more_workspaces', 'Get more workspaces')
          }
          value={
            allowance.limit > 0
              ? t('tdw_workspaces_used', '{{used}} of {{limit}} on your plan', {
                  used: allowance.used,
                  limit: allowance.limit,
                })
              : undefined
          }
          onClick={() =>
            allowance.canCreate ? setCreating(true) : router.push('/billing')
          }
        />
      ) : null}
      <NewWorkspaceDialog
        open={creating}
        onClose={() => setCreating(false)}
        sheet={true}
      />
    </TidllySheetGroup>
  );
};

export const SidebarHeader: FC<{
  collapsed: boolean;
  onToggle: () => void;
}> = ({ collapsed, onToggle }) => {
  const t = useT();
  const label = collapsed
    ? t('expand_sidebar', 'Expand sidebar')
    : t('collapse_sidebar', 'Collapse sidebar');
  const keys = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘\\' : 'Ctrl+\\';

  return (
    <div className="tdw-side-head">
      <div className="tdw-side-top">
        <WorkspaceSwitcher collapsed={collapsed} />
        <button
          type="button"
          className="tdw-side-toggle"
          aria-label={label}
          aria-expanded={!collapsed}
          aria-keyshortcuts="Meta+Backslash Control+Backslash"
          data-tooltip-id="tdw-rail"
          data-tooltip-content={`${label}  ${keys}`}
          title={collapsed ? undefined : `${label} (${keys})`}
          onClick={(e) => {
            e.stopPropagation();
            onToggle();
          }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="3" width="18" height="18" rx="3" />
            <path d="M9 3v18" />
            {/* turns to point the other way on the rail (shell.scss) */}
            <path className="tdw-side-toggle-arrow" d="m16 15-3-3 3-3" />
          </svg>
        </button>
        {collapsed && <RailTooltip />}
      </div>
    </div>
  );
};

// The current page's card glides from item to item, across both menus of the
// sidebar, as the page changes; while the sidebar collapses or expands, it
// follows its item frame by frame. Without a current item it fades out. The
// card sits under the items (shell.scss, .tdw-side-glide), which drop their
// own card while it shows. Mounted once in the sidebar body
// (new-layout/layout.component.tsx).
export const SidebarGlide: FC<{ collapsed: boolean }> = ({ collapsed }) => {
  const pathname = usePathname();
  const ref = useRef<HTMLSpanElement>(null);

  // `glide`: on to the current item; `follow`: in place, at once
  const place = useCallback((how: 'glide' | 'follow') => {
    const card = ref.current;
    const body = card?.parentElement;
    if (!card || !body) {
      return;
    }
    const item = body.querySelector<HTMLElement>('.tdw-side-item.bg-boxFocused');
    if (!item) {
      delete card.dataset.on;
      return;
    }
    const y =
      item.getBoundingClientRect().top - body.getBoundingClientRect().top;
    const jump = how === 'follow' || card.dataset.on === undefined;
    if (jump) {
      card.dataset.follow = '';
    }
    card.style.transform = `translateY(${y.toFixed(2)}px)`;
    if (jump) {
      card.getBoundingClientRect();
      delete card.dataset.follow;
    }
    card.dataset.on = '';
  }, []);

  useLayoutEffect(() => {
    place('glide');
  }, [pathname, place]);

  // the items move with the sidebar's width and header for about 650ms
  useLayoutEffect(() => {
    let frame = 0;
    const until = performance.now() + 700;
    const follow = () => {
      place('follow');
      if (performance.now() < until) {
        frame = requestAnimationFrame(follow);
      }
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [collapsed, place]);

  // menus that load or change size, and the window, move the items too
  useEffect(() => {
    const body = ref.current?.parentElement;
    if (!body) {
      return;
    }
    const onChange = () => place('follow');
    const sizes = new ResizeObserver(onChange);
    body.querySelectorAll('.tdw-side-nav').forEach((nav) => sizes.observe(nav));
    sizes.observe(body);
    window.addEventListener('resize', onChange);
    return () => {
      sizes.disconnect();
      window.removeEventListener('resize', onChange);
    };
  }, [place]);

  return <span ref={ref} className="tdw-side-glide" aria-hidden="true" />;
};
