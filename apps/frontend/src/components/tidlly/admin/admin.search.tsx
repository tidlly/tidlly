'use client';

// Top-bar search of the admin console: workspaces and users matching the text
// (the same server-side list endpoints, 5 rows each). "/" focuses it; picking a
// result opens it in its page's detail drawer.
import React, { FC, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { Icon, Spinner } from './ui';
import { Popover, PopoverAnchor, PopoverContent } from './ui/menus';
import {
  TIER_LABEL,
  useAdminSearchOrganizations,
  useAdminSearchUsers,
} from './admin.api';

export const AdminSearch: FC = () => {
  const t = useT();
  const router = useRouter();
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const orgs = useAdminSearchOrganizations(search);
  const users = useAdminSearchUsers(search);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(text.trim()), 250);
    return () => clearTimeout(timer);
  }, [text]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        e.key === '/' &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) &&
        !target.isContentEditable
      ) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const results = [
    ...(orgs.data?.items || []).map((o) => ({
      id: o.id,
      href: `/admin/organizations?open=${o.id}`,
      icon: 'building-2',
      title: o.name,
      sub: [o.owner?.email, o.tier ? TIER_LABEL[o.tier] : t('tdw_admin_no_plan', 'No plan')]
        .filter(Boolean)
        .join(' · '),
    })),
    ...(users.data?.items || []).map((u) => ({
      id: u.id,
      href: `/admin/users?open=${u.id}`,
      icon: 'user',
      title: [u.name, u.lastName].filter(Boolean).join(' ') || u.email,
      sub: u.email,
    })),
  ];

  const go = (href: string) => {
    setOpen(false);
    setText('');
    router.push(href);
  };

  const loading = !!search && (orgs.isLoading || users.isLoading);

  return (
    <Popover open={open && !!text.trim()} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div
          ref={wrap}
          className="relative flex h-[32px] w-[240px] max-w-full items-center rounded-[6px] border border-adm-border bg-adm-muted/60 transition-[width,background-color,border-color] duration-200 focus-within:w-[320px] focus-within:border-adm-ring focus-within:bg-adm-card mobile:w-auto mobile:flex-1 mobile:focus-within:w-auto"
        >
          <Icon name="search" size={14} className="ms-[10px] me-[6px] shrink-0 text-adm-muted-foreground" />
          <input
            ref={input}
            type="search"
            className="adm-search-input h-full min-w-0 flex-1 text-ellipsis border-0 bg-transparent text-[13px] text-adm-foreground outline-none placeholder:text-adm-muted-foreground"
            placeholder={t('tdw_admin_search', 'Search workspaces and users')}
            aria-label={t('tdw_admin_search', 'Search workspaces and users')}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && results[0]) {
                go(results[0].href);
              }
            }}
          />
          <kbd
            className="me-[6px] shrink-0 rounded-[4px] border border-adm-border bg-adm-card px-[5px] font-mono text-[11px] leading-[16px] text-adm-muted-foreground mobile:hidden"
            aria-hidden="true"
          >
            /
          </kbd>
        </div>
      </PopoverAnchor>
      <PopoverContent
        align="end"
        className="w-[360px] max-w-[calc(100vw-24px)] p-[4px]"
        // typing continues in the field while results show
        onOpenAutoFocus={(e) => e.preventDefault()}
        onInteractOutside={(e) => {
          if (wrap.current?.contains(e.target as Node)) e.preventDefault();
        }}
      >
        <div className="grid max-h-[60vh] gap-[1px] overflow-auto" role="listbox">
          {loading && !results.length ? (
            <div className="grid place-items-center p-[16px]">
              <Spinner size={16} />
            </div>
          ) : results.length ? (
            results.map((r) => (
              <button
                key={r.icon + r.id}
                type="button"
                role="option"
                aria-selected={false}
                className="adm-search-item"
                onClick={() => go(r.href)}
              >
                <Icon name={r.icon} size={16} />
                <span className="grid min-w-0 text-start">
                  <span className="truncate">{r.title}</span>
                  <span className="truncate text-[12px] text-adm-muted-foreground">{r.sub}</span>
                </span>
              </button>
            ))
          ) : search ? (
            <div className="p-[16px] text-center text-[12px] text-adm-muted-foreground">
              {t('tdw_admin_search_none', 'No workspaces or users match.')}
            </div>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  );
};
