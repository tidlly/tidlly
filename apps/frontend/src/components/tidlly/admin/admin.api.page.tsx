'use client';

// API: where the backend lives, whether workspaces get the public API and
// webhooks, and the super-admin console's own endpoints by area (all refuse
// anyone who isn't a super admin). Static reference, nothing is called from here.
import React, { useMemo, useState } from 'react';
import copy from 'copy-to-clipboard';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import { cx, Icon, IconButton, IconName, Input, LinkButton, Pill, Section, SegmentedControl } from './ui';
import { AdminPage } from './admin.shell';
import { useAdminSettings } from './admin.api';

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';

interface Endpoint {
  method: Method;
  path: string;
  purpose: string;
}

// Every route of AdminConsoleController and the built-in AdminController.
const AREAS: { name: string; icon: IconName; endpoints: Endpoint[] }[] = [
  {
    name: 'Overview',
    icon: 'layout-grid',
    endpoints: [
      { method: 'GET', path: '/admin/console/overview', purpose: 'Counts for the Overview page' },
      { method: 'GET', path: '/admin/console/growth', purpose: 'New users, workspaces and subscriptions in a date range (from, to)' },
      { method: 'GET', path: '/admin/console/onboarding', purpose: 'Onboarding answers and the latest written ones' },
      { method: 'GET', path: '/admin/stats', purpose: 'Usage stats in a date range (from, to, unknownOnly)' },
    ],
  },
  {
    name: 'Users',
    icon: 'users',
    endpoints: [
      { method: 'GET', path: '/admin/console/users', purpose: 'Users list: page, pageSize, sort, order, search, status, role' },
      { method: 'GET', path: '/admin/console/users/:id', purpose: 'User detail and workspaces' },
      { method: 'GET', path: '/admin/console/users/:id/analytics', purpose: 'Posts, channels, plan, AI credits and connected apps (no tokens)' },
      { method: 'PUT', path: '/admin/console/users/:id/activation', purpose: 'Activate or deactivate a user' },
      { method: 'POST', path: '/admin/console/users/:id/deletion-link', purpose: 'Create an account deletion link' },
      { method: 'POST', path: '/user/impersonate', purpose: 'Impersonate a workspace member' },
    ],
  },
  {
    name: 'Workspaces',
    icon: 'building-2',
    endpoints: [
      { method: 'GET', path: '/admin/console/organizations', purpose: 'Subscribers list: page, pageSize, sort, order, search, tier, status' },
      { method: 'GET', path: '/admin/console/organizations/:id', purpose: 'Workspace detail: subscription, members, channels (no tokens), usage' },
      { method: 'PUT', path: '/admin/console/organizations/:id/tier', purpose: 'Grant a tier without payment (refused for Stripe and lifetime)' },
    ],
  },
  {
    name: 'Channels',
    icon: 'plug',
    endpoints: [
      { method: 'GET', path: '/admin/console/providers', purpose: 'Channel types, order, switches and key status (never values)' },
      { method: 'PUT', path: '/admin/console/providers', purpose: 'Save order and switches' },
      { method: 'PUT', path: '/admin/console/providers/:identifier/credentials', purpose: 'Set or remove app keys (write-only, encrypted)' },
      { method: 'GET', path: '/admin/errors', purpose: 'Failed posts (page, limit, platform, email, unknownFirst)' },
      { method: 'GET', path: '/admin/errors/platforms', purpose: 'Platforms that have failed posts' },
    ],
  },
  {
    name: 'Plans',
    icon: 'credit-card',
    endpoints: [
      { method: 'GET', path: '/admin/console/plans', purpose: 'Plans and the built-in pricing' },
      { method: 'POST', path: '/admin/console/plans', purpose: 'Add a plan' },
      { method: 'POST', path: '/admin/console/plans/defaults', purpose: 'Add the four Tidlly plans' },
      { method: 'PUT', path: '/admin/console/plans/yearly-discount', purpose: 'Yearly discount' },
      { method: 'PUT', path: '/admin/console/plans/founder', purpose: 'Founder offer' },
      { method: 'PUT', path: '/admin/console/plans/:id', purpose: 'Edit a plan' },
      { method: 'DELETE', path: '/admin/console/plans/:id', purpose: 'Delete a plan' },
    ],
  },
  {
    name: 'Settings',
    icon: 'settings',
    endpoints: [
      { method: 'GET', path: '/admin/console/settings', purpose: 'Registration, features, branding, alerts' },
      { method: 'PUT', path: '/admin/console/settings/registration', purpose: 'Registration mode' },
      { method: 'PUT', path: '/admin/console/settings/features', purpose: 'Feature switches' },
      { method: 'PUT', path: '/admin/console/settings/branding', purpose: 'Branding' },
      { method: 'PUT', path: '/admin/console/settings/alerts', purpose: 'Telegram alerts: chat, events, timing' },
      { method: 'POST', path: '/admin/console/settings/alerts/test', purpose: 'Send a test alert' },
    ],
  },
  {
    name: 'Access',
    icon: 'lock',
    endpoints: [
      { method: 'GET', path: '/admin/console/access', purpose: 'Free plan and payment settings' },
      { method: 'PUT', path: '/admin/console/access', purpose: 'Save them' },
      { method: 'GET', path: '/admin/console/access/waitlist', purpose: 'Waitlist' },
      { method: 'POST', path: '/admin/console/access/waitlist/:id/admit', purpose: 'Admit someone from the waitlist' },
    ],
  },
  {
    name: 'Growth',
    icon: 'gift',
    endpoints: [
      { method: 'GET', path: '/admin/console/partners', purpose: 'Partners and their rewards' },
      { method: 'POST', path: '/admin/console/partners', purpose: 'Add a partner' },
      { method: 'PUT', path: '/admin/console/partners/:id', purpose: 'Edit a partner' },
      { method: 'POST', path: '/admin/console/partners/:id/apply', purpose: 'Apply a partner’s reward' },
      { method: 'POST', path: '/admin/console/partners/rewards/:id/applied', purpose: 'Mark a reward as applied' },
      { method: 'GET', path: '/admin/console/referrals', purpose: 'Referrals list' },
      { method: 'POST', path: '/admin/console/referrals/:id/reject', purpose: 'Reject a referral' },
      { method: 'GET', path: '/admin/console/payouts', purpose: 'What each partner is owed' },
      { method: 'GET', path: '/admin/console/payouts/export', purpose: 'Payouts as a CSV file' },
      { method: 'POST', path: '/admin/console/payouts/:partnerId', purpose: 'Record a payout' },
    ],
  },
  {
    name: 'Website',
    icon: 'file-text',
    endpoints: [
      { method: 'GET', path: '/admin/console/blog', purpose: 'Blog posts' },
      { method: 'GET', path: '/admin/console/blog/:id', purpose: 'One post, for the editor' },
      { method: 'POST', path: '/admin/console/blog', purpose: 'Write a post (draft, publish or schedule)' },
      { method: 'PUT', path: '/admin/console/blog/:id', purpose: 'Save, publish, schedule or unpublish a post' },
      { method: 'DELETE', path: '/admin/console/blog/:id', purpose: 'Delete a post' },
    ],
  },
];

const FILTERS: { value: 'all' | Method; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'GET', label: 'GET' },
  { value: 'POST', label: 'POST' },
  { value: 'PUT', label: 'PUT' },
  { value: 'DELETE', label: 'DELETE' },
];

// A value to copy: its name and icon, the value in code, a copy button.
const Address = ({ icon, label, value, children }: { icon: IconName; label: string; value: string; children?: React.ReactNode }) => {
  const toast = useToaster();
  return (
    <div className="flex items-center gap-[12px] border-t border-adm-border py-[10px] first:border-t-0 first:pt-0 last:pb-0">
      <span className="grid size-[32px] shrink-0 place-items-center rounded-[8px] border border-adm-border bg-adm-muted text-adm-muted-foreground">
        <Icon name={icon} size={16} />
      </span>
      <div className="grid min-w-0 flex-1 gap-[2px]">
        <span className="text-[13px] font-medium">{label}</span>
        <code className="[direction:ltr] [unicode-bidi:isolate] truncate text-left font-mono text-[12px] text-adm-muted-foreground rtl:text-right">
          {value}
        </code>
      </div>
      {children}
      <IconButton
        icon="copy"
        size="sm"
        label={`Copy ${label}`}
        onClick={() => {
          copy(value);
          toast.show(`${label} copied`, 'success');
        }}
      />
    </div>
  );
};

const State = ({ icon, label, on }: { icon: IconName; label: string; on: boolean }) => (
  <div className="flex items-center gap-[12px] border-t border-adm-border py-[10px] first:border-t-0 first:pt-0 last:pb-0">
    <span className="grid size-[32px] shrink-0 place-items-center rounded-[8px] border border-adm-border bg-adm-muted text-adm-muted-foreground">
      <Icon name={icon} size={16} />
    </span>
    <span className="min-w-0 flex-1 text-[13px] font-medium">{label}</span>
    {on ? (
      <Pill tone="ok" icon="check">
        On
      </Pill>
    ) : (
      <Pill icon="minus">Off</Pill>
    )}
  </div>
);

export const AdminApiPage = () => {
  const { backendUrl, mcpUrl } = useVariables();
  const { data: settings } = useAdminSettings();
  const on = (key: string) => settings?.features?.[key] !== false;
  const [search, setSearch] = useState('');
  const [method, setMethod] = useState<'all' | Method>('all');

  const areas = useMemo(() => {
    const text = search.trim().toLowerCase();
    return AREAS.map((a) => ({
      ...a,
      endpoints: a.endpoints.filter(
        (e) =>
          (method === 'all' || e.method === method) &&
          (!text || `${e.method} ${e.path} ${e.purpose} ${a.name}`.toLowerCase().includes(text))
      ),
    })).filter((a) => a.endpoints.length);
  }, [search, method]);
  const shown = areas.reduce((sum, a) => sum + a.endpoints.length, 0);

  return (
    <AdminPage narrow title="API">
      <div className="grid grid-cols-2 gap-[12px] mobile:grid-cols-1">
        <Section title="Backend" description="The server this console talks to.">
          <Address icon="globe" label="Backend URL" value={backendUrl}>
            <a
              href={`${backendUrl}/docs`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex shrink-0 items-center gap-[4px] text-[12px] font-medium text-adm-foreground underline-offset-4 hover:underline"
            >
              Swagger
              <Icon name="external-link" size={12} />
            </a>
          </Address>
          {mcpUrl ? <Address icon="bot" label="MCP URL" value={mcpUrl} /> : null}
        </Section>
        <Section
          title="For workspaces"
          description="What customers can use."
          action={
            <LinkButton href="/admin/features" size="sm" variant="ghost" iconEnd="arrow-right">
              Features
            </LinkButton>
          }
        >
          <State icon="terminal" label="Public API, MCP and CLI" on={on('publicApi')} />
          <State icon="webhook" label="Webhooks" on={on('webhooks')} />
        </Section>
      </div>

      <Section title="Console endpoints" description="Every one of them refuses anyone who isn’t a super admin.">
        <div className="flex flex-wrap items-center gap-[8px] pb-[8px]">
          <Input
            icon="search"
            type="search"
            aria-label="Search endpoints"
            placeholder="Search endpoints"
            className="min-w-[200px] flex-1"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <SegmentedControl label="Method" options={FILTERS} value={method} onChange={setMethod} />
        </div>
        {areas.length ? (
          <div className="grid gap-[16px]">
            {areas.map((a) => (
              <div key={a.name} className="grid gap-[6px]">
                <h4 className="m-0 flex items-center gap-[6px] text-[12px] font-medium text-adm-muted-foreground">
                  <Icon name={a.icon} size={14} />
                  {a.name}
                  <span className="tabular-nums opacity-70">{a.endpoints.length}</span>
                </h4>
                <ul className="m-0 grid list-none overflow-hidden rounded-[8px] border border-adm-border p-0">
                  {a.endpoints.map((e) => (
                    <li
                      key={e.method + e.path}
                      className="grid grid-cols-[52px_minmax(0,1fr)_minmax(0,1fr)] items-baseline gap-x-[12px] gap-y-[2px] border-t border-adm-border px-[12px] py-[8px] first:border-t-0 mobile:grid-cols-[52px_minmax(0,1fr)]"
                    >
                      <span
                        className={cx(
                          'font-mono text-[11px] font-semibold',
                          e.method === 'GET' ? 'text-adm-muted-foreground' : e.method === 'DELETE' ? 'text-adm-destructive' : 'text-adm-foreground'
                        )}
                      >
                        {e.method}
                      </span>
                      <code className="[direction:ltr] [unicode-bidi:isolate] break-all text-left font-mono text-[12px] rtl:text-right">
                        {e.path}
                      </code>
                      <span className="text-[12px] leading-[18px] text-adm-muted-foreground mobile:col-start-2">{e.purpose}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <p className="m-0 text-[12px] text-adm-muted-foreground">{shown} endpoints</p>
          </div>
        ) : (
          <p className="m-0 py-[24px] text-center text-[13px] text-adm-muted-foreground">No endpoint matches.</p>
        )}
      </Section>
    </AdminPage>
  );
};
