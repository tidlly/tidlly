'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartConfig, ChartContainer, ChartTooltipContent } from './ui/chart';
import {
  Banner,
  cx,
  Icon,
  LinkButton,
  Pill,
  Row,
  Section,
  StatTile,
  Table,
  Tabs,
} from './ui';
import { AdminPage } from './admin.shell';
import {
  date,
  ONBOARDING_LABEL,
  AdminStatsBlock,
  TIER_LABEL,
  useAdminOnboarding,
  useAdminOverview,
  useAdminPlans,
  useAdminSettings,
  useAdminStats,
} from './admin.api';

const n = (v?: number) => (v ?? 0).toLocaleString('en-US');

const MODE_LABEL = {
  open: 'Open to everyone',
  invite: 'Invite only',
  closed: 'Closed',
};

type OnboardingQuestion = 'source' | 'role' | 'goal';

// "About you" onboarding answers: users per answer, and the latest free text
const OnboardingBreakdown = () => {
  const { data, error, isLoading } = useAdminOnboarding();
  const total = data?.answered || 0;
  const share = (count: number) =>
    total ? `${Math.round((count / total) * 100)}%` : '—';

  const breakdown = (
    question: OnboardingQuestion,
    title: string,
    rows: { value: string; count: number }[] = []
  ) => (
    <Section
      title={title}
      description={`Onboarding answers from ${n(total)} users`}
    >
      <Table
        dense
        loading={isLoading}
        rowKey={(r) => r.value}
        rows={[...rows].sort((a, b) => b.count - a.count)}
        empty="No answers yet"
        columns={[
          {
            key: 'value',
            label: 'Answer',
            render: (r) => ONBOARDING_LABEL[question][r.value] || r.value,
          },
          {
            key: 'count',
            label: 'Users',
            align: 'right',
            render: (r) => <span className="time">{n(r.count)}</span>,
          },
          {
            key: 'share',
            label: 'Share',
            align: 'right',
            render: (r) => <span className="time pz-muted">{share(r.count)}</span>,
          },
        ]}
      />
    </Section>
  );

  return (
    <>
      {error ? (
        <Banner tone="error" title="Couldn’t load the onboarding answers.">
          {error.message}
        </Banner>
      ) : null}
      <div className="grid grid-cols-3 gap-[14px] mobile:grid-cols-1">
        {breakdown('source', 'Heard via', data?.sources)}
        {breakdown('role', 'User type', data?.roles)}
        {breakdown('goal', 'Goal', data?.goals)}
      </div>
      <Section
        title="Latest written answers"
        description="The newest “Other” answers and company names."
      >
        <Table
          dense
          loading={isLoading}
          rowKey={(r) => r.id}
          rows={data?.recent || []}
          empty="No written answers yet"
          columns={[
            {
              key: 'user',
              label: 'User',
              render: (r) => (
                <a href={`/admin/users?open=${r.user.id}`} className="grid no-underline text-inherit">
                  <span className="pz-set-label">{r.user.name || r.user.email}</span>
                  <span className="caption pz-muted">{r.user.email}</span>
                </a>
              ),
            },
            {
              key: 'answer',
              label: 'Answer',
              render: (r) => (
                <span className="caption grid">
                  {r.sourceOther ? <span>Heard via: {r.sourceOther}</span> : null}
                  {r.roleOther ? <span>User type: {r.roleOther}</span> : null}
                  {r.goalOther ? <span>Goal: {r.goalOther}</span> : null}
                  {r.company || r.website ? (
                    <span>
                      {ONBOARDING_LABEL.role[r.role] || r.role}:{' '}
                      {[r.company, r.website].filter(Boolean).join(' · ')}
                    </span>
                  ) : null}
                </span>
              ),
            },
            {
              key: 'createdAt',
              label: 'Answered',
              align: 'right',
              render: (r) => <span className="time">{date(r.createdAt)}</span>,
            },
          ]}
        />
      </Section>
    </>
  );
};

// One line per thing that needs the owner.
const NeedsAttention = ({
  items,
  loading,
}: {
  items: { href: string; count: number; text: string; bad?: boolean }[];
  loading: boolean;
}) => {
  const open = items.filter((i) => i.count > 0);
  // Nothing to do: the page stays quiet, no empty card.
  if (loading || !open.length) return null;
  return (
    <Section title="Needs attention">
      <div className="grid">
        {open.map((i) => (
          <Link
            key={i.href + i.text}
            href={i.href}
            className="group flex items-center gap-[10px] border-t border-adm-border py-[8px] no-underline first:border-t-0 first:pt-0 last:pb-0"
          >
            <span
              className={cx('size-[6px] shrink-0 rounded-full', i.bad ? 'bg-adm-destructive' : 'bg-adm-warning')}
              aria-hidden="true"
            />
            <span className="font-semibold tabular-nums">{n(i.count)}</span>
            <span>{i.text}</span>
            <Icon
              name="arrow-right"
              size={14}
              className="ms-auto text-adm-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 rtl:-scale-x-100"
            />
          </Link>
        ))}
      </div>
    </Section>
  );
};

const day = (daysAgo: number) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
};

// "linkedin-page" → "Linkedin page"
const platformName = (id: string) => {
  const text = id.replace(/[-_]/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
};

// Change against the period before, in percent (null when there is nothing to compare).
const change = (now?: number, before?: number) =>
  now === undefined || before === undefined || !before ? null : ((now - before) / before) * 100;

const SERIES = ['var(--adm-chart-1)', 'var(--adm-chart-2)', 'var(--adm-chart-3)', 'var(--adm-chart-4)', 'var(--adm-chart-5)'];

// One count per platform, largest first (the 8 largest).
const PlatformBars = ({
  title,
  description,
  block,
  loading,
  color,
  empty,
}: {
  title: string;
  description: string;
  block?: AdminStatsBlock;
  loading: boolean;
  color: string;
  empty: string;
}) => {
  const rows = useMemo(
    () =>
      [...(block?.perSocial || [])]
        .sort((a, b) => b.count - a.count)
        .slice(0, 8)
        .map((r) => ({ name: platformName(r.provider), count: r.count })),
    [block]
  );
  const config: ChartConfig = { count: { label: title, color } };
  return (
    <Section title={title} description={description}>
      {loading ? (
        <div className="h-[240px] animate-pulse rounded-[8px] bg-adm-muted motion-reduce:animate-none" />
      ) : rows.length ? (
        <ChartContainer config={config}>
          <BarChart data={rows} margin={{ top: 8, right: 4, left: -16, bottom: 0 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} interval={0} />
            <YAxis tickLine={false} axisLine={false} allowDecimals={false} width={44} />
            <Tooltip cursor={{ radius: 4 }} content={<ChartTooltipContent config={config} />} />
            <Bar dataKey="count" fill="var(--color-count)" radius={[4, 4, 0, 0]} maxBarSize={48} />
          </BarChart>
        </ChartContainer>
      ) : (
        <div className="grid h-[240px] place-items-center text-[13px] text-adm-muted-foreground">{empty}</div>
      )}
    </Section>
  );
};

// Workspaces by plan: a ring with the total in the middle and a legend.
const PlanRing = ({
  slices,
  total,
  loading,
}: {
  slices: { name: string; count: number }[];
  total: number;
  loading: boolean;
}) => {
  const rows = slices.filter((r) => r.count > 0).map((r, i) => ({ ...r, fill: SERIES[i % SERIES.length] }));
  const config: ChartConfig = { count: { label: 'Workspaces' } };
  return (
    <Section
      title="Workspaces by plan"
      description="Paid tiers and workspaces without a plan."
      action={
        <LinkButton href="/admin/organizations" size="sm" variant="ghost" iconEnd="arrow-right">
          Subscribers
        </LinkButton>
      }
    >
      {loading ? (
        <div className="h-[240px] animate-pulse rounded-[8px] bg-adm-muted motion-reduce:animate-none" />
      ) : (
        <div className="grid gap-[12px]">
          <div className="relative">
            <ChartContainer config={config} className="h-[180px]">
              <PieChart>
                <Tooltip content={<ChartTooltipContent config={{}} hideLabel />} />
                <Pie data={rows} dataKey="count" nameKey="name" innerRadius={58} outerRadius={82} strokeWidth={2} stroke="var(--adm-card)">
                  {rows.map((r) => (
                    <Cell key={r.name} fill={r.fill} />
                  ))}
                </Pie>
              </PieChart>
            </ChartContainer>
            <div className="pointer-events-none absolute inset-0 grid place-content-center justify-items-center">
              <span className="text-[22px] font-semibold leading-[26px] tabular-nums">{n(total)}</span>
              <span className="text-[12px] text-adm-muted-foreground">workspaces</span>
            </div>
          </div>
          <div className="grid gap-[6px]">
            {rows.map((r) => (
              <div key={r.name} className="flex items-center gap-[8px] text-[13px]">
                <span className="size-[8px] shrink-0 rounded-[2px]" style={{ background: r.fill }} aria-hidden="true" />
                <span className="truncate">{r.name}</span>
                <span className="ms-auto tabular-nums text-adm-muted-foreground">{n(r.count)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </Section>
  );
};

type OverviewTab = 'summary' | 'onboarding';

export const AdminOverviewPage = () => {
  const { data, error, isLoading } = useAdminOverview();
  const { data: settings } = useAdminSettings();
  const { data: plans } = useAdminPlans();
  // The last 30 days, and the 30 before them for the trend.
  const recent = useAdminStats(day(30), day(0));
  const earlier = useAdminStats(day(61), day(31));
  const [tab, setTab] = useState<OverviewTab>('summary');

  const featuresOff = settings
    ? Object.values(settings.features).filter((v) => !v).length
    : 0;
  const planName = (tier: string) =>
    plans?.plans.find((p) => p.tier === tier && p.active)?.name;
  const paid = (data?.subscriptions || []).reduce((sum, r) => sum + r.count, 0);
  const slices = [
    ...(data?.subscriptions || []).map((r) => ({ name: planName(r.tier) || TIER_LABEL[r.tier], count: r.count })),
    { name: 'No plan', count: Math.max(0, (data?.organizations || 0) - paid) },
  ];

  return (
    <AdminPage
      title="Overview"
      description="How this Tidlly instance is doing right now."
    >
      {error ? (
        <Banner tone="error" title="Couldn’t load the overview.">
          {error.message}
        </Banner>
      ) : null}

      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'summary', label: 'Summary' },
          { value: 'onboarding', label: 'Onboarding answers' },
        ]}
      />

      {tab === 'onboarding' ? (
        <OnboardingBreakdown />
      ) : (
        <>
          <div className="grid grid-cols-4 gap-[12px] tablet:grid-cols-2">
            <StatTile
              loading={isLoading}
              icon="users"
              label="Users"
              meter={data?.users ? 1 - (data.inactiveUsers || 0) / data.users : null}
              value={n(data?.users)}
              hint={data?.inactiveUsers ? `${n(data.inactiveUsers)} not activated` : 'All activated'}
              href="/admin/users"
            />
            <StatTile
              loading={isLoading}
              icon="building-2"
              label="Workspaces"
              meter={data?.organizations ? paid / data.organizations : null}
              value={n(data?.organizations)}
              hint={`${n(paid)} on a paid plan`}
              href="/admin/organizations"
            />
            <StatTile
              loading={isLoading}
              icon="plug"
              label="Connected channels"
              meter={data?.channels ? 1 - (data.refreshNeeded || 0) / data.channels : null}
              value={n(data?.channels)}
              hint={data?.refreshNeeded ? `${n(data.refreshNeeded)} need reconnecting` : 'All connected'}
              href="/admin/channels"
            />
            <StatTile
              loading={recent.isLoading}
              icon="send"
              label="Posts, last 30 days"
              value={n(recent.data?.posts.total)}
              trend={change(recent.data?.posts.total, earlier.data?.posts.total)}
              hint={`${n(data?.scheduled)} scheduled`}
              href="/admin/stats"
            />
          </div>

          <div className="grid grid-cols-3 gap-[12px] tablet:grid-cols-1">
            <div className="col-span-2 tablet:col-span-1">
              <PlatformBars
                title="Posts by platform"
                description="Published in the last 30 days."
                block={recent.data?.posts}
                loading={recent.isLoading}
                color="var(--adm-chart-1)"
                empty="No posts in the last 30 days."
              />
            </div>
            <PlanRing slices={slices} total={data?.organizations || 0} loading={isLoading} />
          </div>

          <div className="grid grid-cols-3 gap-[12px] tablet:grid-cols-1">
            <StatTile
              loading={isLoading}
              icon="circle-check"
              label="Published, last 24 hours"
              value={n(data?.published24h)}
            />
            <StatTile
              loading={isLoading}
              icon="triangle-alert"
              label="Failed, last 24 hours"
              value={n(data?.failed24h)}
              tone={data?.failed24h ? 'bad' : 'neutral'}
              hint={data?.failed24h ? 'Open post errors' : 'No failures'}
              href="/admin/errors"
            />
            <StatTile
              loading={recent.isLoading}
              icon="circle-x"
              label="Errors, last 30 days"
              trendDownIsGood
              value={n(recent.data?.errors.total)}
              trend={change(recent.data?.errors.total, earlier.data?.errors.total)}
              href="/admin/errors"
            />
          </div>

          <div className="grid grid-cols-2 gap-[12px] tablet:grid-cols-1">
            <PlatformBars
              title="Connected channels"
              description="Channels connected in the last 30 days, by platform."
              block={recent.data?.connected}
              loading={recent.isLoading}
              color="var(--adm-chart-1)"
              empty="No channels connected in the last 30 days."
            />
            <PlatformBars
              title="Errors by platform"
              description="Failed publishes in the last 30 days."
              block={recent.data?.errors}
              loading={recent.isLoading}
              color="var(--adm-chart-1)"
              empty="No errors in the last 30 days."
            />
          </div>

          <NeedsAttention
            loading={isLoading}
            items={[
              { href: '/admin/errors', count: data?.failed24h || 0, text: 'posts failed in the last 24 hours', bad: true },
              { href: '/admin/channels', count: data?.refreshNeeded || 0, text: 'channels need reconnecting' },
              { href: '/admin/users?status=inactive', count: data?.inactiveUsers || 0, text: 'accounts not activated' },
            ]}
          />

          <Section title="Instance">
            <Row
              label="Registration"
              description={settings ? MODE_LABEL[settings.registration.mode] : '…'}
              control={
                <LinkButton href="/admin/features" size="sm" variant="ghost">
                  Change
                </LinkButton>
              }
            />
            <Row
              label="Features"
              description={featuresOff ? `${featuresOff} switched off` : 'Everything is on'}
              control={
                <LinkButton href="/admin/features" size="sm" variant="ghost">
                  Review
                </LinkButton>
              }
            />
            <Row
              label="Plans"
              description={
                plans?.plans.length
                  ? `${plans.plans.filter((p) => p.active).length} on sale`
                  : 'Using the built-in pricing'
              }
              control={
                plans?.plans.length ? (
                  <Pill tone="ok" icon="check">
                    Configured
                  </Pill>
                ) : (
                  <LinkButton href="/admin/plans" size="sm" variant="ghost">
                    Set up
                  </LinkButton>
                )
              }
            />
          </Section>
        </>
      )}
    </AdminPage>
  );
};
