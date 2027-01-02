'use client';

// Super-admin console frame: its own full-screen shell, separate from the
// customer app (no workspace sidebar or top bar). The layout is shadcn/ui's
// inset sidebar: a grouped sidebar on the page's ground (it collapses to an
// icon rail with ⌘\ / Ctrl+\ and is a sheet on phones) beside one raised
// panel that holds the header (place, search, Back to app, environment) and
// the page. The sidebar's foot is the signed-in person (the account menu).
// Built from ./ui; the colour variables are in app/tidlly/admin.scss.
import React, { FC, ReactNode, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import useCookie from 'react-use-cookie';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import { Logo } from '@gitroom/frontend/components/new-layout/logo';
import { AccountMenu } from '@gitroom/frontend/components/tidlly/shell/account.menu';
import { motion } from 'motion/react';
import { ReducedMotionConfig, spring } from '@animate-ui/react/utils/motion';
import { cn, Icon, IconButton, TidllyScope } from './ui';
import { buttonVariants } from './ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/menus';
import { Sheet, SheetContent, SheetTitle } from './ui/dialog';
import { Badge } from './ui/badge';
import { Separator } from './ui/misc';
import { AdminSearch } from './admin.search';

interface NavItem {
  href: string;
  key: string;
  label: string;
  icon: string;
}

interface NavGroup {
  key: string;
  label: string;
  items: NavItem[];
}

export const ADMIN_NAV: NavGroup[] = [
  {
    // the first group has no heading
    key: '',
    label: '',
    items: [{ href: '/admin', key: 'tdw_admin_overview', label: 'Overview', icon: 'layout-list' }],
  },
  {
    key: 'tdw_admin_group_customers',
    label: 'Customers',
    items: [
      { href: '/admin/organizations', key: 'tdw_admin_subscribers', label: 'Subscribers', icon: 'building-2' },
      { href: '/admin/users', key: 'tdw_admin_users', label: 'Users', icon: 'users' },
    ],
  },
  {
    key: 'tdw_admin_group_growth',
    label: 'Growth',
    items: [
      { href: '/admin/partners', key: 'tdw_admin_partners', label: 'Partners', icon: 'award' },
      { href: '/admin/referrals', key: 'tdw_admin_referrals', label: 'Referrals', icon: 'user-plus' },
      { href: '/admin/payouts', key: 'tdw_admin_payouts', label: 'Payouts', icon: 'receipt' },
    ],
  },
  {
    key: 'tdw_admin_group_product',
    label: 'Product',
    items: [
      { href: '/admin/channels', key: 'tdw_admin_channels', label: 'Channels', icon: 'plug' },
      { href: '/admin/plans', key: 'tdw_admin_plans', label: 'Plans', icon: 'credit-card' },
      { href: '/admin/access', key: 'tdw_admin_access', label: 'Free plan & payments', icon: 'users' },
      { href: '/admin/features', key: 'tdw_admin_features', label: 'Features', icon: 'zap' },
      { href: '/admin/branding', key: 'tdw_admin_branding', label: 'Branding', icon: 'palette' },
    ],
  },
  {
    key: 'tdw_admin_group_website',
    label: 'Website',
    items: [{ href: '/admin/blog', key: 'tdw_admin_blog', label: 'Blog', icon: 'file-text' }],
  },
  {
    key: 'tdw_admin_group_system',
    label: 'System',
    items: [
      { href: '/admin/errors', key: 'tdw_admin_errors', label: 'Post errors', icon: 'triangle-alert' },
      { href: '/admin/stats', key: 'tdw_admin_stats', label: 'Usage stats', icon: 'chart-column' },
      { href: '/admin/api', key: 'tdw_admin_api', label: 'API', icon: 'webhook' },
      { href: '/admin/alerts', key: 'tdw_admin_alerts', label: 'Telegram alerts', icon: 'bell' },
    ],
  },
];

const isActive = (path: string, href: string) =>
  href === '/admin' ? path === '/admin' : path === href || path.startsWith(href + '/');

const useAdminSidebar = () => {
  const [side, setSide] = useCookie('tdw-admin-side', 'full');
  const collapsed = side === 'rail';
  const toggle = useCallback(() => setSide(collapsed ? 'full' : 'rail'), [collapsed, setSide]);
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

const Breadcrumbs: FC<{ path: string }> = ({ path }) => {
  const t = useT();
  const group = ADMIN_NAV.find((g) => g.items.some((i) => isActive(path, i.href)));
  const item = group?.items.find((i) => isActive(path, i.href));
  if (!item) return null;
  return (
    <nav className="flex min-w-0 items-center gap-[6px] text-[13px]" aria-label={t('tdw_admin_breadcrumbs', 'Breadcrumbs')}>
      {group?.key ? (
        <>
          <span className="whitespace-nowrap text-adm-muted-foreground mobile:hidden">{t(group.key, group.label)}</span>
          <Icon name="chevron-right" size={12} className="text-adm-muted-foreground/60 mobile:hidden rtl:-scale-x-100" />
        </>
      ) : null}
      <span className="truncate font-medium" aria-current="page">
        {t(item.key, item.label)}
      </span>
    </nav>
  );
};

const row =
  'relative flex h-[32px] items-center gap-[8px] rounded-[6px] px-[8px] text-[13px] text-adm-foreground/80 no-underline outline-none transition-colors duration-150 hover:bg-adm-accent hover:text-adm-foreground focus-visible:ring-2 focus-visible:ring-adm-ring/40';

// The sidebar's content, shared by the desktop column and the phone sheet.
// The active row's ground is one element that glides between rows.
const SidebarNav: FC<{ path: string; rail?: boolean; glide: string }> = ({ path, rail, glide }) => {
  const t = useT();
  return (
    <nav className={cn('flex flex-1 flex-col', rail ? 'gap-[8px]' : 'gap-[14px]')}>
      {ADMIN_NAV.map((g, index) => (
        <div key={g.key || 'home'} className="flex flex-col gap-[1px]">
          {g.key && !rail ? (
            <div className="truncate px-[8px] text-[12px] font-medium leading-[24px] text-adm-muted-foreground">
              {t(g.key, g.label)}
            </div>
          ) : null}
          {rail && index ? <Separator className="mx-auto mb-[7px] w-[20px]" /> : null}
          {g.items.map((n) => {
            const active = isActive(path, n.href);
            const label = t(n.key, n.label);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cn(row, rail && 'w-[32px] justify-center px-0', active && 'font-medium text-adm-foreground')}
                aria-current={active ? 'page' : undefined}
                title={rail ? label : undefined}
              >
                {active ? (
                  <motion.span
                    layoutId={glide}
                    transition={spring.selection}
                    className="absolute inset-0 rounded-[6px] bg-adm-accent"
                  />
                ) : null}
                <Icon name={n.icon} size={16} className="relative shrink-0" />
                {rail ? null : <span className="relative truncate">{label}</span>}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
};

const Brand: FC<{ rail?: boolean }> = ({ rail }) => {
  const t = useT();
  return (
    <Link href="/admin" className={cn(row, 'adm-brand h-[40px] gap-[10px]', rail && 'w-[32px] justify-center px-0')}>
      <Logo />
      {rail ? null : (
        <span className="grid min-w-0 leading-[16px]">
          <span className="truncate font-semibold text-adm-foreground">Tidlly</span>
          <span className="truncate text-[12px] text-adm-muted-foreground">{t('tdw_admin_console', 'Admin console')}</span>
        </span>
      )}
    </Link>
  );
};

export const AdminShell: FC<{ children: ReactNode }> = ({ children }) => {
  const t = useT();
  const path = usePathname() || '/admin';
  const { environment } = useVariables();
  const { collapsed, toggle } = useAdminSidebar();
  const [drawer, setDrawer] = useState(false);
  useEffect(() => setDrawer(false), [path]);

  const production = environment === 'production';
  const toggleLabel = collapsed ? t('expand_sidebar', 'Expand sidebar') : t('collapse_sidebar', 'Collapse sidebar');
  const rtl = typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
  return (
    <TidllyScope className={cn('adm-root flex h-dvh w-full overflow-hidden bg-adm-sidebar text-[13px] text-adm-foreground', collapsed && 'is-collapsed')}>
      <ReducedMotionConfig>
        <aside
          className={cn(
            'adm-side flex shrink-0 flex-col gap-[10px] overflow-y-auto overflow-x-hidden p-[8px] transition-[width] duration-500 ease-[var(--tdw-ease-side)] mobile:hidden',
            collapsed ? 'w-[48px]' : 'w-[232px]'
          )}
          aria-label={t('tdw_admin_console', 'Admin console')}
        >
          <Brand rail={collapsed} />
          <SidebarNav path={path} rail={collapsed} glide="adm-nav" />
          <AccountMenu />
        </aside>

        {/* Phones: the same sidebar in a sheet from the start edge */}
        <Sheet open={drawer} onOpenChange={setDrawer} direction={rtl ? 'right' : 'left'}>
          <SheetContent className="adm-side max-w-[272px] gap-[10px] bg-adm-sidebar p-[8px]" closeLabel={t('close', 'Close')}>
            <SheetTitle className="sr-only">{t('tdw_admin_console', 'Admin console')}</SheetTitle>
            <Brand />
            <SidebarNav path={path} glide="adm-nav-sheet" />
            <AccountMenu />
          </SheetContent>
        </Sheet>

        <div className="flex min-w-0 flex-1 py-[8px] pe-[8px] mobile:p-0">
          <div className="adm-panel flex min-w-0 flex-1 flex-col overflow-y-auto rounded-[12px] border border-adm-border bg-adm-background shadow-sm mobile:rounded-none mobile:border-0">
            <header className="sticky top-0 z-40 flex h-[48px] shrink-0 items-center gap-[8px] border-b border-adm-border bg-adm-background px-[16px] mobile:px-[12px]">
              <span className="hidden mobile:inline-flex">
                <IconButton size="sm" icon="menu" label={t('tdw_open_menu', 'Open menu')} onClick={() => setDrawer(true)} />
              </span>
              <span className="inline-flex mobile:hidden">
                <IconButton size="sm" icon="layout-list" label={toggleLabel} aria-expanded={!collapsed} onClick={toggle} />
              </span>
              <Separator orientation="vertical" className="mx-[4px] h-[16px]" />
              <Breadcrumbs path={path} />
              <span className="flex-1" />
              <AdminSearch nav={ADMIN_NAV} />
              <Tooltip>
                <TooltipTrigger asChild>
                  <Link
                    href="/launches"
                    aria-label={t('tdw_admin_back', 'Back to app')}
                    className={buttonVariants({ variant: 'outline', size: 'icon' })}
                  >
                    <Icon name="arrow-left" size={16} className="rtl:-scale-x-100" />
                  </Link>
                </TooltipTrigger>
                <TooltipContent>{t('tdw_admin_back', 'Back to app')}</TooltipContent>
              </Tooltip>
              <Badge variant={production ? 'destructive' : 'warning'} className="capitalize mobile:hidden" title={t('tdw_admin_env', 'Environment')}>
                <span className="size-[6px] rounded-full bg-current" aria-hidden="true" />
                {production
                  ? t('tdw_admin_env_prod', 'Production')
                  : !environment || environment === 'development'
                  ? t('tdw_admin_env_dev', 'Development')
                  : environment}
              </Badge>
            </header>
            <main className="adm-content min-w-0 flex-1 p-[24px] mobile:p-[12px]">{children}</main>
          </div>
        </div>
      </ReducedMotionConfig>
    </TidllyScope>
  );
};

// Page body. The header bar already names the page, so the page itself shows
// no title or description: the title is there for screen readers only, and
// the page's actions (when it has any) sit in a row at the end side. `narrow`
// keeps settings-type pages in a readable column; lists stay full width.
export const AdminPage: FC<{
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  narrow?: boolean;
  children: ReactNode;
}> = ({ title, action, narrow, children }) => (
  <div className={cn('adm-page mx-auto grid w-full min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-[16px]', narrow ? 'max-w-[880px]' : 'max-w-[1400px]')}>
    <h1 className="sr-only">{title}</h1>
    {action ? <div className="flex flex-wrap justify-end gap-[8px]">{action}</div> : null}
    {children}
  </div>
);
