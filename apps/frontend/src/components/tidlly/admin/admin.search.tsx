'use client';

// The admin console's search, as a command palette: a field in the top bar
// opens a centred panel ("/" or ⌘K / Ctrl+K). With nothing typed it lists the
// console's pages; typing filters them and searches workspaces and users (the
// same server-side list endpoints, 5 rows each). Arrows move, Enter opens.
import React, { FC, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Dialog as DialogPrimitive } from '@animate-ui/react/primitives/radix-ui/dialog';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { cx, Icon, Spinner } from './ui';
import {
  TIER_LABEL,
  useAdminSearchOrganizations,
  useAdminSearchUsers,
} from './admin.api';

interface SearchNav {
  key: string;
  label: string;
  items: { href: string; key: string; label: string; icon: string }[];
}

interface Result {
  id: string;
  href: string;
  icon: string;
  title: string;
  sub?: string;
}

const Key: FC<{ children: React.ReactNode }> = ({ children }) => (
  <kbd className="grid h-[20px] min-w-[20px] place-items-center rounded-[5px] border border-adm-border bg-adm-muted px-[5px] font-sans text-[11px] leading-none text-adm-muted-foreground">
    {children}
  </kbd>
);

export const AdminSearch: FC<{ nav: SearchNav[] }> = ({ nav }) => {
  const t = useT();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  const [active, setActive] = useState(0);
  const [mac, setMac] = useState(true);
  const list = useRef<HTMLDivElement>(null);
  const orgs = useAdminSearchOrganizations(open ? search : '');
  const users = useAdminSearchUsers(open ? search : '');

  useEffect(() => {
    setMac(/Mac|iPhone|iPad/.test(navigator.platform));
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(text.trim()), 250);
    return () => clearTimeout(timer);
  }, [text]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable;
      const mod = e.metaKey || e.ctrlKey;
      // `code` too: K sits on another letter on an Arabic layout
      const k = mod && (e.code === 'KeyK' || e.key?.toLowerCase() === 'k');
      if (e.isComposing) return;
      if (k || (e.key === '/' && !typing && !mod && !e.altKey)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!open) {
      setText('');
      setSearch('');
    }
  }, [open]);

  const groups = useMemo(() => {
    const typed = text.trim().toLowerCase();
    const pages: Result[] = nav
      .flatMap((g) =>
        g.items.map((i) => ({
          id: i.href,
          href: i.href,
          icon: i.icon,
          title: t(i.key, i.label),
          sub: g.key ? t(g.key, g.label) : undefined,
          match: `${t(i.key, i.label)} ${i.label} ${g.label} ${g.key ? t(g.key, g.label) : ''}`.toLowerCase(),
        }))
      )
      .filter((p) => !typed || p.match.includes(typed));
    // results belong to the text they were fetched for
    const fresh = !!typed && search === text.trim() && !orgs.isPlaceholderData && !users.isPlaceholderData;
    const workspaces: Result[] = fresh
      ? (orgs.data?.items || []).map((o) => ({
          id: o.id,
          href: `/admin/organizations?open=${o.id}`,
          icon: 'building-2',
          title: o.name,
          sub: [o.owner?.email, o.tier ? TIER_LABEL[o.tier] : t('tdw_admin_no_plan', 'No plan')].filter(Boolean).join(' · '),
        }))
      : [];
    const people: Result[] = fresh
      ? (users.data?.items || []).map((u) => ({
          id: u.id,
          href: `/admin/users?open=${u.id}`,
          icon: 'user',
          title: [u.name, u.lastName].filter(Boolean).join(' ') || u.email,
          sub: u.email,
        }))
      : [];
    // pages first: they are there at once, so the row under the cursor never
    // changes when the searched rows arrive
    return [
      { name: t('tdw_admin_search_pages', 'Pages'), rows: pages },
      { name: t('tdw_admin_search_workspaces', 'Workspaces'), rows: workspaces },
      { name: t('tdw_admin_search_users', 'Users'), rows: people },
    ].filter((g) => g.rows.length);
  }, [nav, text, search, orgs.data, users.data, orgs.isPlaceholderData, users.isPlaceholderData, t]);

  const rows = groups.flatMap((g) => g.rows);
  const loading = !!text.trim() && (search !== text.trim() || orgs.isFetching || users.isFetching);

  useEffect(() => {
    setActive(0);
  }, [text]);

  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  const label = t('tdw_admin_search', 'Search workspaces and users');

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Trigger asChild>
        <button
          type="button"
          aria-label={label}
          className="flex h-[32px] w-[220px] max-w-full items-center gap-[8px] rounded-[8px] border border-adm-border bg-adm-muted/60 px-[10px] text-[13px] text-adm-muted-foreground outline-none transition-colors hover:bg-adm-muted focus-visible:border-adm-ring focus-visible:ring-2 focus-visible:ring-adm-ring/30 mobile:w-[32px] mobile:justify-center mobile:px-0"
        >
          <Icon name="search" size={14} className="shrink-0" />
          <span className="min-w-0 flex-1 truncate text-start mobile:hidden">{t('tdw_admin_search_short', 'Search')}</span>
          <span className="flex shrink-0 items-center gap-[2px] mobile:hidden" aria-hidden="true">
            <Key>{mac ? '⌘' : 'Ctrl'}</Key>
            <Key>K</Key>
          </span>
        </button>
      </DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[500] bg-black/30 backdrop-blur-[2px]" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          // centred with margins: Motion owns `transform` on this element
          className="adm-portal fixed inset-x-0 top-[14vh] z-[501] mx-auto flex max-h-[min(520px,72vh)] w-[calc(100%-24px)] max-w-[640px] flex-col overflow-hidden rounded-[16px] border border-adm-border bg-adm-popover text-[13px] text-adm-foreground shadow-2xl outline-none mobile:top-[12px]"
        >
          <DialogPrimitive.Title className="sr-only">{label}</DialogPrimitive.Title>
          <div className="flex h-[52px] shrink-0 items-center gap-[10px] border-b border-adm-border px-[16px]">
            <Icon name="search" size={18} className="shrink-0 text-adm-muted-foreground" />
            <input
              type="text"
              role="combobox"
              aria-expanded="true"
              aria-autocomplete="list"
              aria-controls="adm-command-list"
              aria-activedescendant={rows[active] ? `adm-command-${active}` : undefined}
              aria-label={label}
              autoComplete="off"
              spellCheck={false}
              className="adm-search-input h-full min-w-0 flex-1 border-0 bg-transparent text-[16px] text-adm-foreground outline-none placeholder:text-adm-muted-foreground"
              placeholder={t('tdw_admin_search_all', 'Search pages, workspaces and users')}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                  e.preventDefault();
                  if (rows.length) setActive((a) => (a + (e.key === 'ArrowDown' ? 1 : rows.length - 1)) % rows.length);
                } else if (e.key === 'Enter' && !e.nativeEvent.isComposing && rows[active]) {
                  e.preventDefault();
                  go(rows[active].href);
                }
              }}
            />
            {loading ? <Spinner size={16} /> : null}
          </div>
          <div ref={list} id="adm-command-list" role="listbox" aria-label={label} className="min-h-0 flex-1 overflow-y-auto p-[6px]">
            {rows.length ? (
              groups.map((g) => (
                <div key={g.name} role="group" aria-label={g.name} className="grid gap-[1px] pb-[4px]">
                  <div className="px-[10px] pb-[2px] pt-[8px] text-[12px] font-medium text-adm-muted-foreground" aria-hidden="true">
                    {g.name}
                  </div>
                  {g.rows.map((r) => {
                    const index = rows.indexOf(r);
                    return (
                      <button
                        key={r.href}
                        id={`adm-command-${index}`}
                        type="button"
                        role="option"
                        tabIndex={-1}
                        aria-selected={index === active}
                        className={cx(
                          'flex w-full items-center gap-[10px] rounded-[8px] px-[10px] py-[7px] text-start outline-none',
                          index === active && 'bg-adm-accent'
                        )}
                        onMouseMove={() => setActive(index)}
                        onClick={() => go(r.href)}
                      >
                        <span className="grid size-[28px] shrink-0 place-items-center rounded-[7px] border border-adm-border bg-adm-card text-adm-muted-foreground">
                          <Icon name={r.icon} size={14} />
                        </span>
                        <bdi className="min-w-0 truncate font-medium">{r.title}</bdi>
                        {r.sub ? <bdi className="ms-auto min-w-0 shrink truncate ps-[12px] text-[12px] text-adm-muted-foreground">{r.sub}</bdi> : null}
                      </button>
                    );
                  })}
                </div>
              ))
            ) : loading ? (
              <div className="grid place-items-center p-[28px]">
                <Spinner size={18} />
              </div>
            ) : (
              <div className="p-[28px] text-center text-adm-muted-foreground">
                {t('tdw_admin_search_none_all', 'Nothing matches. Try a name, an email or a page.')}
              </div>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-[14px] border-t border-adm-border px-[14px] py-[8px] text-[12px] text-adm-muted-foreground mobile:hidden">
            <span className="flex items-center gap-[6px]">
              <Key>↑</Key>
              <Key>↓</Key>
              {t('tdw_admin_search_move', 'Move')}
            </span>
            <span className="flex items-center gap-[6px]">
              <Key>↵</Key>
              {t('tdw_admin_search_open', 'Open')}
            </span>
            <span className="ms-auto flex items-center gap-[6px]">
              <Key>esc</Key>
              {t('tdw_admin_search_close', 'Close')}
            </span>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};
