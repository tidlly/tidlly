'use client';

// Usage stats: what happened inside a date range (GET /admin/stats). The
// totals, one table with a row per platform, and who the posts came from.
import React, { useMemo, useState } from 'react';
import {
  Banner,
  Button,
  DataColumn,
  DataTable,
  Section,
  SegmentedControl,
  StatTile,
  Switch,
  Table,
} from './ui';
import { DatePicker } from './ui/date-picker';
import { AdminPage } from './admin.shell';
import { AdminStatsBlock, date, platformName, useAdminStats } from './admin.api';

const n = (v?: number) => (v ?? 0).toLocaleString('en-US');

// "1 channel", "2 channels"
const some = (v: number | undefined, one: string) => `${n(v)} ${one}${(v ?? 0) === 1 ? '' : 's'}`;

// the browser's own calendar day, not UTC's
const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const daysAgo = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return iso(d);
};

const startOfMonth = () => {
  const d = new Date();
  d.setDate(1);
  return iso(d);
};

type Preset = 'today' | '7' | '30' | 'month' | 'custom';

const PRESETS: { value: Preset; label: React.ReactNode }[] = [
  { value: 'today', label: 'Today' },
  { value: '7', label: <bdi>7 days</bdi> },
  { value: '30', label: <bdi>30 days</bdi> },
  { value: 'month', label: 'This month' },
  { value: 'custom', label: 'Custom' },
];

const presetRange = (preset: Preset) => ({
  from: preset === 'today' ? daysAgo(0) : preset === '7' ? daysAgo(7) : preset === 'month' ? startOfMonth() : daysAgo(30),
  to: daysAgo(0),
});

// The per-platform blocks, one column each.
const METRICS = [
  { key: 'posts', label: 'Posts' },
  { key: 'connected', label: 'Connected' },
  { key: 'errors', label: 'Errors' },
  { key: 'publishingChannels', label: 'Channels posting' },
  { key: 'scheduledChannels', label: 'Channels scheduled' },
  { key: 'publishingAccounts', label: 'Workspaces posting' },
  { key: 'scheduledAccounts', label: 'Workspaces scheduled' },
] as const;

type Metric = (typeof METRICS)[number]['key'];
type PlatformRow = { provider: string } & Record<Metric, number>;

const Count = ({ value, bad }: { value: number; bad?: boolean }) => (
  <span className={value ? (bad ? 'time text-adm-destructive' : 'time') : 'time text-adm-muted-foreground/60'}>{n(value)}</span>
);

const columns: DataColumn<PlatformRow>[] = [
  {
    key: 'provider',
    label: 'Platform',
    title: 'Platform',
    hideable: false,
    sortable: true,
    sortValue: (r) => r.provider,
    csv: (r) => r.provider,
    render: (r) => (
      <span className="flex min-w-0 items-center gap-[8px]">
        <img
          src={`/icons/platforms/${r.provider}.png`}
          alt=""
          className="size-[18px] shrink-0 rounded-[4px]"
          onError={(e) => {
            e.currentTarget.style.visibility = 'hidden';
          }}
        />
        <span className="truncate font-medium">{platformName(r.provider)}</span>
      </span>
    ),
  },
  ...METRICS.map(
    (m): DataColumn<PlatformRow> => ({
      key: m.key,
      label: m.label,
      title: m.label,
      align: 'right',
      sortable: true,
      sortValue: (r) => r[m.key],
      csv: (r) => r[m.key],
      render: (r) => <Count value={r[m.key]} bad={m.key === 'errors'} />,
    })
  ),
];

// Post sources as the API names them; anything else (an app's name) is capitalised.
const SOURCE: Record<string, string> = { web: 'Web app', api: 'API', mcp: 'MCP', cli: 'CLI' };

// A count per name with its share of the total as a thin bar.
const Shares = ({
  title,
  description,
  name,
  counted,
  block,
  loading,
  empty,
}: {
  title: string;
  description: string;
  name: string;
  // what the number counts, the last column's heading
  counted: string;
  block?: AdminStatsBlock;
  loading: boolean;
  empty: string;
}) => {
  const rows = block?.perSocial || [];
  const top = Math.max(1, ...rows.map((r) => r.count));
  return (
    <Section title={title} description={description}>
      <Table
        dense
        loading={loading}
        rows={rows}
        rowKey={(r) => r.provider}
        empty={empty}
        columns={[
          { key: 'provider', label: name, render: (r) => <bdi>{SOURCE[r.provider.toLowerCase()] || platformName(r.provider.toLowerCase())}</bdi> },
          {
            key: 'bar',
            label: '',
            width: '40%',
            render: (r) => (
              <span className="block h-[4px] overflow-hidden rounded-full bg-adm-muted" aria-hidden="true">
                <span
                  className="block h-full origin-left rounded-full bg-adm-foreground/60 rtl:origin-right"
                  style={{ transform: `scaleX(${r.count / top})` }}
                />
              </span>
            ),
          },
          { key: 'count', label: counted, align: 'right', width: 110, render: (r) => <span className="time">{n(r.count)}</span> },
        ]}
      />
    </Section>
  );
};

export const AdminStatsPage = () => {
  const [preset, setPreset] = useState<Preset>('30');
  const [range, setRange] = useState(presetRange('30'));
  const [from, setFrom] = useState(range.from);
  const [to, setTo] = useState(range.to);
  const [unknownOnly, setUnknownOnly] = useState(false);
  const { data, error, isLoading, refetch } = useAdminStats(range.from, range.to, unknownOnly);

  const choose = (next: Preset) => {
    setPreset(next);
    if (next === 'custom') {
      setFrom(range.from);
      setTo(range.to);
      return;
    }
    setRange(presetRange(next));
  };

  // One row per platform that shows up in any of the blocks.
  const rows = useMemo(() => {
    const all = new Map<string, PlatformRow>();
    for (const m of METRICS) {
      for (const r of data?.[m.key]?.perSocial || []) {
        if (!all.has(r.provider)) {
          all.set(r.provider, {
            provider: r.provider,
            posts: 0,
            connected: 0,
            errors: 0,
            publishingChannels: 0,
            scheduledChannels: 0,
            publishingAccounts: 0,
            scheduledAccounts: 0,
          });
        }
        all.get(r.provider)![m.key] = r.count;
      }
    }
    return [...all.values()].sort((a, b) => b.posts - a.posts || a.provider.localeCompare(b.provider));
  }, [data]);

  const invalid = !from || !to || from > to;

  return (
    <AdminPage title="Usage stats">
      <div className="flex flex-wrap items-center gap-x-[16px] gap-y-[10px]">
        <SegmentedControl label="Period" options={PRESETS} value={preset} onChange={choose} />
        {preset === 'custom' ? (
          <form
            className="flex flex-wrap items-center gap-[8px]"
            onSubmit={(e) => {
              e.preventDefault();
              if (!invalid) setRange({ from, to });
            }}
          >
            <DatePicker label="From" value={from} max={to} today={daysAgo(0)} onChange={setFrom} />
            <span className="text-adm-muted-foreground">to</span>
            <DatePicker label="To" value={to} min={from} max={daysAgo(0)} today={daysAgo(0)} onChange={setTo} />
            <Button type="submit" disabled={invalid || (from === range.from && to === range.to)}>
              Apply
            </Button>
          </form>
        ) : null}
        <span className="time ms-auto text-[13px] text-adm-muted-foreground">
          {range.from === range.to ? date(range.from) : `${date(range.from)} to ${date(range.to)}`}
        </span>
      </div>

      {error ? (
        <Banner
          tone="error"
          title="Couldn’t load the stats."
          action={
            <Button size="sm" onClick={() => refetch()}>
              Try again
            </Button>
          }
        >
          {error.message}
        </Banner>
      ) : null}

      <div className="grid grid-cols-4 gap-[12px] tablet:grid-cols-2">
        <StatTile
          loading={isLoading}
          icon="send"
          label="Posts published"
          value={n(data?.posts.total)}
          hint={`From ${some(data?.publishingChannels?.total, 'channel')} in ${some(data?.publishingAccounts?.total, 'workspace')}`}
        />
        <StatTile
          loading={isLoading}
          icon="calendar"
          label="Channels scheduled"
          value={n(data?.scheduledChannels?.total)}
          hint={`In ${some(data?.scheduledAccounts?.total, 'workspace')}`}
        />
        <StatTile
          loading={isLoading}
          icon="plug"
          label="Channels connected"
          value={n(data?.connected.total)}
          hint="New in this period"
          href="/admin/channels"
        />
        <StatTile
          loading={isLoading}
          icon="triangle-alert"
          label={unknownOnly ? 'Unknown errors' : 'Errors'}
          value={n(data?.errors.total)}
          tone={data?.errors.total ? 'bad' : 'neutral'}
          hint={data?.errors.total ? 'Open post errors' : unknownOnly ? 'No unknown errors' : 'No failed posts'}
          href="/admin/errors"
        />
      </div>

      <Section
        title="By platform"
        description="Channels and workspaces are counted once each, however many posts they made."
        action={<Switch label="Unknown errors only" checked={unknownOnly} onChange={setUnknownOnly} />}
      >
        <DataTable
          id="admin-stats-platforms"
          columns={columns}
          rows={rows}
          rowKey={(r) => r.provider}
          loading={isLoading}
          searchable={false}
          paginate={false}
          empty="Nothing was posted, scheduled or connected in this period."
        />
      </Section>

      <div className="grid grid-cols-2 gap-[12px] tablet:grid-cols-1">
        <Shares
          title="Where posts were created"
          description="Workspaces with a scheduled, published or failed post, by source."
          name="Source"
          counted="Workspaces"
          block={data?.activeOrgsBySource}
          loading={isLoading}
          empty="No active workspaces in this period."
        />
        <Shares
          title="Connected apps"
          description="Apps like Claude or ChatGPT first connected to a workspace in this period."
          name="App"
          counted="Connections"
          block={data?.connectedClients}
          loading={isLoading}
          empty="No apps were connected in this period."
        />
      </div>
    </AdminPage>
  );
};
