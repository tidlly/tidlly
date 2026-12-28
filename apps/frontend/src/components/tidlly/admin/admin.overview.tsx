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
import { PeriodBar, previousRange, usePeriod } from './admin.period';
import {
  date,
  ONBOARDING_LABEL,
  platformName,
  AdminStatsBlock,
  TIER_LABEL,
  useAdminGrowth,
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

// Change against the period before, in percent (null when there is nothing to compare).
const compare = (now?: number, before?: number) =>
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

const shortDay = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

// New users, one bar per day of the period.
const SignupBars = ({
  days,
  phrase,
  loading,
}: {
  days?: { day: string; users: number }[];
  // "in the last 30 days"
  phrase: string;
  loading: boolean;
}) => {
  const rows = useMemo(() => (days || []).map((r) => ({ name: shortDay(r.day), count: r.users })), [days]);
  const config: ChartConfig = { count: { label: 'New users', color: 'var(--adm-chart-1)' } };
  return (
    <Section
      title="New users per day"
      description={`Sign-ups ${phrase}.`}
      action={
        <LinkButton href="/admin/users?sort=createdAt&order=desc" size="sm" variant="ghost" iconEnd="arrow-right">
          Users
        </LinkButton>
      }
    >
      {loading ? (
        <div className="h-[240px] animate-pulse rounded-[8px] bg-adm-muted motion-reduce:animate-none" />
      ) : rows.some((r) => r.count) ? (
        <ChartContainer config={config}>
          <BarChart data={rows} margin={{ top: 8, right: 4, left: -16, bottom: 0 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} />
            <YAxis tickLine={false} axisLine={false} allowDecimals={false} width={44} />
            <Tooltip cursor={{ radius: 4 }} content={<ChartTooltipContent config={config} />} />
            <Bar dataKey="count" fill="var(--color-count)" radius={[4, 4, 0, 0]} maxBarSize={48} />
          </BarChart>
        </ChartContainer>
      ) : (
        <div className="grid h-[240px] place-items-center text-[13px] text-adm-muted-foreground">No one signed up {phrase}.</div>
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
      description="Right now: paid tiers and workspaces without a plan."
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
  // The chosen period, and the equal one before it for the trend.
  const period = usePeriod();
  const { range, phrase } = period;
  const before = previousRange(range);
  const recent = useAdminStats(range.from, range.to);
  const earlier = useAdminStats(before.from, before.to);
  const growth = useAdminGrowth(range.from, range.to);
  // today is still running: against the whole of yesterday every number would show a drop
  const change = (now?: number, earlierCount?: number) => (period.preset === 'today' ? null : compare(now, earlierCount));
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
          {/* one period for the whole page; each tile's hint carries the total */}
          <PeriodBar period={period} />

          {recent.error ? (
            <Banner tone="error" title="Couldn’t load the posts and channels.">
              {recent.error.message}
            </Banner>
          ) : null}

          {growth.error ? (
            <Banner tone="error" title="Couldn’t load the new sign-ups.">
              {growth.error.message}
            </Banner>
          ) : null}

          <div className="grid grid-cols-4 gap-[12px] tablet:grid-cols-2">
            <StatTile
              loading={growth.isLoading}
              icon="user-plus"
              label="New users"
              value={n(growth.data?.users)}
              trend={change(growth.data?.users, growth.data?.previous.users)}
              hint={data ? `${n(data.users)} in total` : undefined}
              href="/admin/users?sort=createdAt&order=desc"
            />
            <StatTile
              loading={growth.isLoading}
              icon="building-2"
              label="New workspaces"
              value={n(growth.data?.organizations)}
              trend={change(growth.data?.organizations, growth.data?.previous.organizations)}
              hint={data ? `${n(data.organizations)} in total` : undefined}
              href="/admin/organizations?sort=createdAt&order=desc"
            />
            <StatTile
              loading={growth.isLoading}
              icon="credit-card"
              label="New subscriptions"
              value={n(growth.data?.subscriptions)}
              hint={data ? `${n(paid)} on a paid plan now` : undefined}
              href="/admin/organizations"
            />
            <StatTile
              loading={recent.isLoading}
              icon="plug"
              label="Channels connected"
              value={n(recent.data?.connected.total)}
              trend={change(recent.data?.connected.total, earlier.data?.connected.total)}
              hint={data ? `${n(data.channels)} in total` : undefined}
              href="/admin/channels"
            />
          </div>

          <div className="grid grid-cols-3 gap-[12px] tablet:grid-cols-1">
            <div className="col-span-2 tablet:col-span-1">
              <SignupBars days={growth.data?.days} phrase={phrase} loading={growth.isLoading} />
            </div>
            <PlanRing slices={slices} total={data?.organizations || 0} loading={isLoading} />
          </div>

          <div className="grid grid-cols-2 gap-[12px] mobile:grid-cols-1">
            <StatTile
              loading={recent.isLoading}
              icon="send"
              label="Posts published"
              value={n(recent.data?.posts.total)}
              trend={change(recent.data?.posts.total, earlier.data?.posts.total)}
              hint={data ? `${n(data.scheduled)} scheduled` : undefined}
              href="/admin/stats"
            />
            <StatTile
              loading={recent.isLoading}
              icon="circle-x"
              label="Errors"
              trendDownIsGood
              value={n(recent.data?.errors.total)}
              trend={change(recent.data?.errors.total, earlier.data?.errors.total)}
              tone={recent.data?.errors.total ? 'bad' : 'neutral'}
              href="/admin/errors"
            />
          </div>

          <PlatformBars
            title="Posts by platform"
            description={`Published ${phrase}.`}
            block={recent.data?.posts}
            loading={recent.isLoading}
            color="var(--adm-chart-1)"
            empty={`No posts ${phrase}.`}
          />

          <div className="grid grid-cols-2 gap-[12px] tablet:grid-cols-1">
            <PlatformBars
              title="Connected channels"
              description={`Channels connected ${phrase}, by platform.`}
              block={recent.data?.connected}
              loading={recent.isLoading}
              color="var(--adm-chart-1)"
              empty={`No channels connected ${phrase}.`}
            />
            <PlatformBars
              title="Errors by platform"
              description={`Failed publishes ${phrase}.`}
              block={recent.data?.errors}
              loading={recent.isLoading}
              color="var(--adm-chart-1)"
              empty={`No errors ${phrase}.`}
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
