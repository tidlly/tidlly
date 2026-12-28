'use client';

import { FC, useCallback, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import dayjs from 'dayjs';
import { groupBy, keyBy, mapValues, orderBy, uniq } from 'lodash';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { TidllyEmptyState } from '@gitroom/frontend/components/tidlly/empty.state';
import { TidllyChannelAvatar } from '@gitroom/frontend/components/tidlly/editor/channel.avatar';
import {
  Banner,
  Button,
  Icon,
  LinkButton,
  Skeleton,
  TidllyScope,
  cx,
} from '@gitroom/frontend/components/tidlly/ui';
import { TidllyChart, ChartPoint } from './analytics.chart';
import {
  ChannelList,
  ChannelPostsCard,
  ChannelTotals,
  ChartCard,
  KpiTile,
  RangePicker,
  channelStatus,
} from './analytics.parts';
import {
  AnalyticsChannel,
  AnalyticsSeries,
  DayRange,
  ChannelPostItem,
  PublishedDate,
  PublishedPost,
  YMD,
  cropSeries,
  dataWindow,
  daysBack,
  isPeriodTotal,
  previousRange,
  rangeLength,
  seriesInRange,
  summarise,
  todayYmd,
  useAnalyticsChannel,
  useAnalyticsChannels,
  useAnalyticsRange,
  useAnalyticsRanges,
  useChannelAnalytics,
  useFormatters,
  usePublishedPosts,
  useChannelPosts,
  formatSeriesValue,
  useReconnectChannel,
} from './analytics.hooks';
import { useAddProvider } from '@gitroom/frontend/components/launches/add.provider.component';

// Tidlly analytics: pick "All channels" or one channel, a date range, and see
// the network's own numbers (when its API has them) next to what the workspace
// published from Tidlly. Styles: app/tidlly/analytics.scss.
//
// A network's endpoint only answers "the last N days up to today", so for a
// FROM–TO range the page asks for N = days from FROM to today and crops every
// daily series to the range; the previous period (the same length right before
// FROM) is a second request the same way, when the network keeps that far back.

type T = ReturnType<typeof useT>;

const DEFAULT_PRESETS = [7, 30, 90];
// stable empty lists, so memos don't rerun while data loads
const NO_SERIES: AnalyticsSeries[] = [];
const NO_RANGES: number[] = [];
const NO_POSTS: PublishedPost[] = [];
const NO_DATES: PublishedDate[] = [];

// Published posts per local day (or per 7 days from FROM, for long ranges),
// oldest first; same window the backend counted
const bucketPosts = (published: PublishedDate[], range: DayRange) => {
  const days = rangeLength(range);
  const step = days > 45 ? 7 : 1;
  const from = dayjs(range.from);
  const buckets = Array.from({ length: Math.ceil(days / step) }, (_, i) => ({
    key: from.add(i * step, 'day').format(YMD),
    total: 0,
  }));
  published.forEach((p) => {
    const index = Math.floor(
      dayjs(p.publishDate).startOf('day').diff(from, 'day') / step
    );
    if (buckets[index]) {
      buckets[index].total++;
    }
  });
  return buckets;
};

const percentChange = (now: number, before: number) =>
  before > 0 ? ((now - before) / before) * 100 : null;

const downloadCsv = (name: string, rows: (string | number)[][]) => {
  const csv = rows
    .map((row) =>
      row
        .map((cell) => {
          const text = String(cell ?? '');
          return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
        })
        .join(',')
    )
    .join('\n');
  const url = URL.createObjectURL(
    new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
};

const PostRow: FC<{
  post: PublishedPost;
  when: string;
  t: T;
}> = ({ post, when, t }) => (
  <li className="tdw-an-post">
    <TidllyChannelAvatar
      integration={{
        picture: post.integration.picture || '',
        identifier: post.integration.providerIdentifier,
        name: post.integration.name,
      }}
      size={30}
    />
    <div className="tdw-an-post-copy">
      <div className="tdw-an-post-meta">
        <span className="tdw-an-post-ch">{post.integration.name}</span>
        <span aria-hidden="true">·</span>
        <time dateTime={post.publishDate}>{when}</time>
      </div>
      <p className="tdw-an-post-text" dir="auto">
        {post.excerpt || t('tdw_an_no_text', 'Media post')}
      </p>
    </div>
    {post.releaseURL ? (
      <a
        className="tdw-an-post-open"
        href={post.releaseURL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t('tdw_an_open_post', 'Open the post on the network')}
        title={t('tdw_an_open_post', 'Open the post on the network')}
      >
        <Icon name="external-link" size={15} />
      </a>
    ) : null}
  </li>
);

export const TidllyAnalytics: FC = () => {
  const t = useT();
  // no channels yet: the empty state opens Add channel
  const addChannel = useAddProvider();
  const fmt = useFormatters();
  const rangesFor = useAnalyticsRanges();
  const reconnect = useReconnectChannel();
  const { channels, isLoading: channelsLoading } = useAnalyticsChannels();

  const [selectedId, setSelectedId] = useAnalyticsChannel();
  const [requested, setRange] = useAnalyticsRange();

  const channel = channels.find((c) => c.id === selectedId);
  // a removed channel (or an old link) falls back to the overview
  useEffect(() => {
    if (selectedId && !channelsLoading && channels.length && !channel) {
      setSelectedId(undefined, true);
    }
  }, [selectedId, channel, channels.length, channelsLoading, setSelectedId]);
  // another channel starts at the top of the page, wherever it was picked
  const mainRef = useRef<HTMLDivElement>(null);
  const shownId = useRef(selectedId);
  useEffect(() => {
    if (shownId.current !== selectedId) {
      shownId.current = selectedId;
      const main = mainRef.current;
      // the column scrolls on its own on wide screens; on phones the page does
      main?.scrollTo({ top: 0 });
      if (main && main.getBoundingClientRect().top < 0) {
        main.parentElement?.scrollIntoView({ block: 'start' });
      }
    }
  }, [selectedId]);

  const ranges = channel ? rangesFor(channel.identifier) : [];
  const status = channel ? channelStatus(channel, ranges.length > 0) : 'none';
  const networkData = !!channel && status === 'ok';
  const presets = networkData ? ranges : DEFAULT_PRESETS;
  const today = todayYmd();
  // the range shown: the one asked for, inside what this view can load (a
  // network keeps its last few days; Tidlly's posts go back as far as needed)
  const viewRanges = networkData ? ranges : NO_RANGES;
  const { maxDays, min, range, requestDays } = useMemo(
    () => dataWindow(requested, viewRanges, today),
    [requested, viewRanges, today]
  );
  const days = rangeLength(range);
  const previous = useMemo(() => previousRange(range), [range]);
  const previousDays = daysBack(previous.from, today);

  const analytics = useChannelAnalytics(
    networkData ? channel!.id : undefined,
    requestDays
  );
  const analyticsBefore = useChannelAnalytics(
    networkData && previousDays <= maxDays ? channel!.id : undefined,
    previousDays
  );
  // local day boundaries; the same ISO strings all day, so SWR keeps one key per range
  const postsWindow = useMemo(
    () => ({
      from: dayjs(range.from).startOf('day').toISOString(),
      to: dayjs(range.to).endOf('day').toISOString(),
    }),
    [range]
  );
  // a link to a channel (?channel=) waits for the channel list, rather than
  // loading and showing the overview first
  const waitingForChannel = !!selectedId && channelsLoading;
  const published = usePublishedPosts(
    channel?.id,
    postsWindow.from,
    postsWindow.to,
    !waitingForChannel
  );
  // the channels' own posts on the networks (sent from Tidlly or posted in
  // the apps), back to the previous period for the change, in the server's
  // 30, 90 or 365-day windows (so ranges share one read); a range older than
  // a year counts Tidlly posts only
  const postsDays = Math.min(previousDays, 365);
  const channelPosts = useChannelPosts(
    postsDays <= 30 ? 30 : postsDays <= 90 ? 90 : 365,
    channel?.id,
    !waitingForChannel && daysBack(range.from, today) <= 365
  );
  const previousWindow = useMemo(
    () => ({
      from: dayjs(previous.from).startOf('day').toISOString(),
      to: dayjs(previous.to).endOf('day').toISOString(),
    }),
    [previous]
  );

  const rawSeries = analytics.data || NO_SERIES;
  const { series, totalsOnly } = useMemo(
    () => seriesInRange(rawSeries, requestDays, range, today),
    [rawSeries, requestDays, range, today]
  );
  // the same daily series over the previous period, by label
  const before = useMemo(
    () =>
      keyBy(
        (analyticsBefore.data || NO_SERIES)
          .filter((s) => !isPeriodTotal(s, previousDays, today))
          .map((s) => cropSeries(s, previous, today)),
        'label'
      ),
    [analyticsBefore.data, previousDays, previous, today]
  );
  const seriesDelta = (s: AnalyticsSeries) => {
    const prev = before[s.label];
    return !isPeriodTotal(s, requestDays, today) && prev?.data.length
      ? percentChange(summarise(s).value, summarise(prev).value)
      : null;
  };

  // Every post on the channels in the range: a channel whose network lists
  // its posts counts them all (what it sent from Tidlly is among them, and
  // the server adds any its list missed), the others count their Tidlly
  // posts. A list stopped at its cap covers back to its oldest post: a range
  // past that is marked, and a previous period past it, or Tidlly posts on
  // channels that can't list, leave the change out.
  const counted = useMemo(() => {
    const byId = keyBy(channels, 'id');
    const lists = (channelPosts.data?.channels || []).filter(
      (list) => !list.failed && byId[list.integration]
    );
    const listed = new Set(lists.map((list) => list.integration));
    const within = (at: string, window: { from: string; to: string }) =>
      at >= window.from && at <= window.to;
    const covers = (list: (typeof lists)[number], from: string) =>
      !list.capped ||
      (list.posts.length > 0 && list.posts[list.posts.length - 1].publishedAt <= from);
    const network = lists.flatMap((list) =>
      list.posts.map((post) => ({ post, channel: byId[list.integration] }))
    );
    const current = network.filter(({ post }) => within(post.publishedAt, postsWindow));
    const tidllyDates = (published.data?.published || NO_DATES).filter(
      (p) => !listed.has(p.integration.id)
    );
    const tidllyPosts = (published.data?.posts || NO_POSTS).filter(
      (p) => !listed.has(p.integration.id)
    );
    if (!listed.size) {
      return {
        listing: false,
        dates: published.data?.published || NO_DATES,
        posts: published.data?.posts || NO_POSTS,
        total: published.data?.total ?? 0,
        previous: published.data?.previous ?? null,
        capped: false,
        channelPosts: [] as ChannelPostItem[],
      };
    }
    const dates: PublishedDate[] = orderBy(
      [
        ...tidllyDates,
        ...current.map(({ post, channel: c }) => ({
          publishDate: post.publishedAt,
          integration: { id: c.id, name: c.name, providerIdentifier: c.identifier },
        })),
      ],
      'publishDate',
      'desc'
    );
    const before = network.filter(({ post }) => within(post.publishedAt, previousWindow));
    // Tidlly published more before than the lists hold: some went out on
    // channels that can't list, whose previous period isn't known here
    const tidllyBefore = before.filter(({ post }) => post.fromTidlly).length;
    const previousKnown =
      !tidllyDates.length &&
      (published.data?.previous ?? 0) <= tidllyBefore &&
      lists.every((list) => covers(list, previousWindow.from));
    return {
      listing: true,
      dates,
      posts: orderBy(
        [
          ...tidllyPosts,
          ...current.map(({ post, channel: c }) => ({
            id: `${c.id}:${post.id}`,
            publishDate: post.publishedAt,
            releaseURL: post.url || null,
            excerpt: post.text || '',
            integration: {
              id: c.id,
              name: c.name,
              picture: c.picture,
              providerIdentifier: c.identifier,
            },
          })),
        ],
        'publishDate',
        'desc'
      ) as PublishedPost[],
      total: dates.length,
      previous: previousKnown ? before.length : null,
      capped: lists.some((list) => !covers(list, postsWindow.from)),
      channelPosts: current.map(({ post }) => post),
    };
  }, [channels, channelPosts.data, published.data, postsWindow, previousWindow]);
  const posts = counted.posts;
  const dates = counted.dates;
  const buckets = useMemo(() => bucketPosts(dates, range), [dates, range]);
  const weekly = days > 45;

  const postPoints: ChartPoint[] = useMemo(
    () => buckets.map((b) => ({ label: fmt.day(b.key), value: b.total })),
    [buckets, fmt]
  );
  const seriesPoints = useMemo(
    () =>
      series.map((s) =>
        s.data.map((p) => ({ label: fmt.day(p.date), value: Number(p.total) || 0 }))
      ),
    [series, fmt]
  );

  const formatCount = useCallback((v: number) => fmt.count(v), [fmt]);
  // one formatter per series, kept between renders (a chart redraws when its
  // formatter changes)
  const seriesFormats = useMemo(
    () => series.map((s) => (v: number) => formatSeriesValue(s, v, fmt)),
    [series, fmt]
  );

  const exportCsv = useCallback(() => {
    const csvDates = uniq([
      ...series.flatMap((s) => s.data.map((p) => p.date)),
      ...(weekly ? [] : buckets.map((b) => b.key)),
    ]).sort();
    const postsByDay = groupBy(dates, (p) =>
      dayjs(p.publishDate).format(YMD)
    );
    const header = [
      t('tdw_an_csv_date', 'Date'),
      ...series.map((s) => s.label),
      t('tdw_an_posts_published', 'Posts published'),
    ];
    const rows = csvDates.map((date) => [
      date,
      ...series.map((s) => s.data.find((p) => p.date === date)?.total ?? ''),
      postsByDay[date]?.length || 0,
    ]);
    downloadCsv(
      `tidlly-analytics-${(channel?.name || 'all-channels')
        .toLowerCase()
        .replace(/[^a-z0-9\u0600-\u06ff]+/gi, '-')}-${range.from}_${range.to}.csv`,
      [header, ...rows]
    );
  }, [series, buckets, dates, weekly, channel, range, t]);

  // ── Tiles ───────────────────────────────────────────────────────────────
  const publishedTotal = counted.total;
  const publishedDelta =
    counted.previous === null ? null : percentChange(publishedTotal, counted.previous);
  const deltaLabel = t('tdw_an_vs_previous_days', 'vs the {{days}} days before', {
    days,
  });

  const overviewTiles = useMemo(() => {
    const byChannel = groupBy(dates, (p) => p.integration.id);
    const byNetwork = orderBy(
      Object.entries(groupBy(dates, (p) => p.integration.providerIdentifier)),
      ([, list]) => list.length,
      'desc'
    );
    return {
      postsByChannel: mapValues(byChannel, (list) => list.length),
      activeChannels: Object.keys(byChannel).length,
      perWeek: (publishedTotal / days) * 7,
      topNetwork: byNetwork[0],
      byNetwork,
    };
  }, [dates, publishedTotal, days]);

  // The counts wait for the channel list and, where the networks list their
  // posts, for those lists (read at most once a day on the server): counting
  // Tidlly's posts alone would show 0 for posts made in the apps. A kept
  // answer (from the last visit) shows while the fresh one loads.
  const loadingPosts =
    (published.isLoading && !published.data) ||
    channelsLoading ||
    (channelPosts.isLoading && !channelPosts.data);
  // this channel's posts are read from its network
  const listsPosts = !!channel && !!channelPosts.data?.channels.some(
    (list) => list.integration === channel.id && !list.failed
  );
  const tileScope = selectedId || 'all';
  const loadingNetwork = networkData && analytics.isLoading && !analytics.data;
  // a network tile's change needs the previous period too: the tile waits for
  // both, so its number and its change roll together
  const loadingChange =
    networkData && analyticsBefore.isLoading && !analyticsBefore.data;
  const hasExport =
    (series.length > 0 || dates.length > 0) && !loadingPosts && !loadingNetwork;

  // ── Header ──────────────────────────────────────────────────────────────
  const title = channel ? channel.name : t('tdw_an_overview', 'Overview');
  const subtitle = channel
    ? listsPosts
      ? t('tdw_an_sub_channel_posts', "The network's numbers and every post on the channel.")
      : networkData
      ? t('tdw_an_sub_channel', "The network's numbers and what you published.")
      : t('tdw_an_sub_posts', 'What you published from Tidlly.')
    : counted.listing
    ? t('tdw_an_sub_all_posts', 'Everything posted on your channels, from Tidlly or in the apps, and how each did.')
    : t('tdw_an_sub_all', 'What you published from Tidlly, and how each channel did.');

  if (waitingForChannel) {
    return (
      <TidllyScope className="tdw-an-scope">
        <aside className="tdw-an-side">
          <ChannelList
            channels={channels}
            selected={selectedId}
            onSelect={setSelectedId}
            rangesFor={rangesFor}
            loading
          />
        </aside>
        <div className="tdw-an-main" ref={mainRef} aria-busy="true">
          <Skeleton width={240} height={36} />
          <div className="tdw-an-tiles">
            {[0, 1, 2, 3].map((i) => (
              <KpiTile key={i} label="" value="" loading />
            ))}
          </div>
        </div>
      </TidllyScope>
    );
  }

  if (!channelsLoading && !channels.length) {
    return (
      <TidllyScope className="tdw-an-scope is-empty">
        <TidllyEmptyState
          icon="chart"
          title={t('can_t_show_analytics_yet', "Can't show analytics yet")}
          body={t(
            'tdw_an_no_channels_body',
            'Connect a channel and publish from Tidlly, and your numbers will show here.'
          )}
          action={
            <Button variant="primary" icon="plus" onClick={() => addChannel()}>
              {t('add_channel', 'Add Channel')}
            </Button>
          }
        />
      </TidllyScope>
    );
  }

  return (
    <TidllyScope className="tdw-an-scope">
      <aside className="tdw-an-side">
        <ChannelList
          channels={channels}
          selected={selectedId}
          onSelect={setSelectedId}
          rangesFor={rangesFor}
          loading={channelsLoading}
        />
      </aside>

      <div className="tdw-an-main" ref={mainRef}>
        <header className="tdw-an-head">
          <div className="tdw-an-head-copy">
            <div className="tdw-an-eyebrow">
              {channel ? (
                <TidllyChannelAvatar integration={channel} size={18} />
              ) : (
                <Icon name="chart-column" size={14} />
              )}
              {channel
                ? t('tdw_an_channel', 'Channel')
                : t('tdw_an_all_channels', 'All channels')}
            </div>
            <h1 className="tdw-an-title">{title}</h1>
            <p className="tdw-an-sub">{subtitle}</p>
          </div>
          <div className="tdw-an-head-actions">
            <RangePicker
              presets={presets}
              value={range}
              onChange={setRange}
              maxDays={maxDays}
              min={min}
              minReason={
                networkData
                  ? t(
                      'tdw_an_rp_network_limit',
                      '{{name}} shares only its last {{days}} days of analytics.',
                      { name: channel!.name, days: maxDays }
                    )
                  : undefined
              }
            />
            <Button
              size="sm"
              icon="download"
              onClick={exportCsv}
              disabled={!hasExport}
            >
              {t('tdw_an_export', 'Export CSV')}
            </Button>
          </div>
        </header>

        {/* What the network can and can't tell us */}
        {channel && status === 'none' ? (
          <Banner
            tone="info"
            title={t('tdw_an_no_network_title', 'No analytics from this network')}
          >
            {t(
              'tdw_an_no_network_analytics',
              "It doesn't share numbers with apps like Tidlly. You still see everything you published from here."
            )}
          </Banner>
        ) : null}

        {channel && (status === 'reconnect' || status === 'setup' || status === 'disabled') ? (
          <section className="tdw-an-card tdw-an-state">
            <TidllyEmptyState
              icon={status === 'disabled' ? 'channels' : 'plug'}
              title={
                status === 'reconnect'
                  ? t('tdw_an_reconnect_title', 'Reconnect {{name}} to see its numbers', { name: channel.name })
                  : status === 'setup'
                  ? t('tdw_an_setup_title', 'Finish connecting {{name}}', { name: channel.name })
                  : t('tdw_an_disabled_title', '{{name}} is disabled', { name: channel.name })
              }
              body={
                status === 'reconnect'
                  ? t('tdw_an_reconnect_body', "The network signed Tidlly out. Reconnect once and its analytics come back; your posts below are unaffected.")
                  : status === 'setup'
                  ? t('tdw_an_setup_body', 'This channel still needs a step in the calendar before it can post or report.')
                  : t('tdw_an_disabled_body', 'Enable it from the calendar to load its analytics again.')
              }
              action={
                status === 'reconnect' ? (
                  <Button variant="primary" icon="refresh-cw" onClick={() => reconnect(channel)}>
                    {t('tdw_an_reconnect', 'Reconnect channel')}
                  </Button>
                ) : (
                  <LinkButton href="/launches" variant="secondary" iconEnd="arrow-right">
                    {t('tdw_an_open_calendar', 'Open the calendar')}
                  </LinkButton>
                )
              }
            />
          </section>
        ) : null}

        {networkData && analytics.error ? (
          <section className="tdw-an-card tdw-an-state">
            <TidllyEmptyState
              icon="chart"
              title={t('tdw_an_error_title', "Couldn't load {{name}}'s analytics", { name: channel!.name })}
              body={t('tdw_an_error_body', 'The network didn\'t answer. Try again in a moment; if it keeps failing, reconnect the channel.')}
              action={
                <div className="flex gap-[8px] flex-wrap justify-center">
                  <Button icon="refresh-cw" onClick={() => analytics.mutate()}>
                    {t('tdw_an_try_again', 'Try again')}
                  </Button>
                  <Button variant="primary" onClick={() => reconnect(channel!)}>
                    {t('tdw_an_reconnect', 'Reconnect channel')}
                  </Button>
                </div>
              }
            />
          </section>
        ) : null}

        {networkData && !analytics.error && analytics.data && !rawSeries.length ? (
          <section className="tdw-an-card tdw-an-state">
            <TidllyEmptyState
              icon="chart"
              title={t('this_channel_needs_to_be_refreshed', 'This channel needs to be refreshed to display analytics')}
              body={t('tdw_refresh_channel_body', 'Reconnect it once and its numbers will start showing here.')}
              action={
                <Button variant="primary" icon="refresh-cw" onClick={() => reconnect(channel!)}>
                  {t('refresh_channel', 'Refresh Channel')}
                </Button>
              }
            />
          </section>
        ) : null}

        {published.error ? (
          <Banner
            tone="error"
            title={t('tdw_an_posts_error_title', "Couldn't load your published posts")}
            action={
              <Button size="sm" icon="refresh-cw" onClick={() => published.mutate()}>
                {t('tdw_an_try_again', 'Try again')}
              </Button>
            }
          >
            {t('tdw_an_posts_error_body', 'The counts below may be missing until it loads.')}
          </Banner>
        ) : null}

        {/* KPI tiles: keyed by the channel shown, so a new range rolls their
            numbers while a new channel starts them afresh */}
        <div className="tdw-an-tiles">
          <KpiTile
            key={`${tileScope}-posts`}
            label={t('tdw_an_posts_published', 'Posts published')}
            value={fmt.count(publishedTotal)}
            delta={publishedDelta}
            deltaLabel={deltaLabel}
            hint={
              counted.capped
                ? t('tdw_an_capped', 'Up to {{n}} recent posts a channel', {
                    n: channelPosts.data?.cap,
                  })
                : undefined
            }
            trend={buckets.map((b) => b.total)}
            loading={loadingPosts}
          />
          {networkData ? (
            loadingNetwork ? (
              [0, 1, 2].map((i) => (
                <KpiTile key={`${tileScope}-${i}`} label="" value="" loading />
              ))
            ) : (
              series.slice(0, 3).map((s, i) => {
                const { value, values } = summarise(s);
                return (
                  <KpiTile
                    key={`${tileScope}-${i}`}
                    label={s.label}
                    value={formatSeriesValue(s, value, fmt)}
                    delta={seriesDelta(s)}
                    deltaLabel={deltaLabel}
                    hint={
                      s.average || s.ratio || s.unit
                        ? t('tdw_an_average', 'Average for the period')
                        : undefined
                    }
                    trend={values}
                    loading={loadingChange}
                  />
                );
              })
            )
          ) : (
            <>
              <KpiTile
                key={`${tileScope}-per-week`}
                label={t('tdw_an_per_week', 'Posts per week')}
                value={fmt.count(overviewTiles.perWeek)}
                hint={t('tdw_an_per_week_hint', 'Average over {{days}} days', { days })}
                loading={loadingPosts}
              />
              {!channel ? (
                <KpiTile
                  key={`${tileScope}-active`}
                  label={t('tdw_an_active_channels', 'Channels that posted')}
                  value={fmt.count(overviewTiles.activeChannels)}
                  hint={t('tdw_an_of_channels', 'of {{count}} connected channels', {
                    count: channels.length,
                  })}
                  loading={loadingPosts}
                />
              ) : null}
              {!channel ? (
                <KpiTile
                  key={`${tileScope}-top-network`}
                  label={t('tdw_an_top_network', 'Most used network')}
                  value={
                    overviewTiles.topNetwork ? (
                      <span className="tdw-an-net">
                        <img
                          src={`/icons/platforms/${overviewTiles.topNetwork[0]}.png`}
                          alt=""
                          width={22}
                          height={22}
                        />
                        {fmt.count(overviewTiles.topNetwork[1].length)}
                      </span>
                    ) : (
                      '—'
                    )
                  }
                  hint={
                    overviewTiles.topNetwork
                      ? uniq(overviewTiles.topNetwork[1].map((p) => p.integration.name)).join(', ')
                      : t('tdw_an_nothing_yet', 'Nothing published yet')
                  }
                  loading={loadingPosts}
                />
              ) : null}
            </>
          )}
        </div>

        {networkData && !loadingNetwork && totalsOnly.length ? (
          <p className="tdw-an-note">
            <Icon name="info" size={14} />
            {t(
              'tdw_an_totals_today_only',
              '{{metrics}}: the network only gives one total up to today, so they show when the range ends today.',
              { metrics: totalsOnly.join(', ') }
            )}
          </p>
        ) : null}

        {/* Every channel's own numbers, so the overview needs no clicking through */}
        {!channel && channels.length ? (
          <ChannelTotals
            channels={channels}
            rangesFor={rangesFor}
            range={range}
            posts={overviewTiles.postsByChannel}
            postsLoading={loadingPosts}
            onSelect={setSelectedId}
          />
        ) : null}

        {/* Charts */}
        <div className="tdw-an-grid">
          <ChartCard
            title={
              weekly
                ? t('tdw_an_posts_per_week_chart', 'Posts published per week')
                : t('tdw_an_posts_per_day_chart', 'Posts published per day')
            }
            total={fmt.count(publishedTotal)}
            loading={loadingPosts}
            className={networkData ? undefined : 'is-wide'}
          >
            <TidllyChart
              points={postPoints}
              type="bar"
              format={formatCount}
              label={t('tdw_an_posts_published', 'Posts published')}
            />
          </ChartCard>
          {networkData && loadingNetwork
            ? [0, 1, 2].map((i) => (
                <ChartCard key={i} title={<Skeleton width={120} height={14} />} total="" loading>
                  {null}
                </ChartCard>
              ))
            : null}
          {networkData && !loadingNetwork
            ? series.map((s, i) => {
                const { value } = summarise(s);
                return (
                  <ChartCard
                    key={s.label + i}
                    title={s.label}
                    total={formatSeriesValue(s, value, fmt)}
                  >
                    <TidllyChart
                      points={seriesPoints[i]}
                      format={seriesFormats[i]}
                      label={s.label}
                    />
                  </ChartCard>
                );
              })
            : null}
        </div>

        {/* Posts and the per-network breakdown */}
        <div className={cx('tdw-an-bottom', !channel && 'has-side')}>
          {listsPosts ? (
            <ChannelPostsCard
              key={channel!.id}
              channelId={channel!.id}
              posts={counted.channelPosts}
              capped={counted.capped}
              updatedAt={
                channelPosts.data?.channels.find(
                  (list) => list.integration === channel!.id
                )?.updatedAt
              }
            />
          ) : (
            <section className="tdw-an-card">
              <header className="tdw-an-card-h">
                <div>
                  <h3 className="tdw-an-card-title">
                    {t('tdw_an_published_posts', 'Published in this period')}
                  </h3>
                  <div className="tdw-an-card-sub">
                    {posts.length < publishedTotal
                      ? t('tdw_an_latest_of', 'Latest {{n}} of {{total}}', {
                          n: Math.min(8, posts.length),
                          total: fmt.count(publishedTotal),
                        })
                      : t('tdw_an_newest_first', 'Newest first')}
                  </div>
                </div>
                <Link className="tdw-an-link" href="/launches">
                  {t('tdw_an_open_calendar', 'Open the calendar')}
                  <Icon name="arrow-right" size={13} className="tdw-flip" />
                </Link>
              </header>
              {loadingPosts ? (
                <ul className="tdw-an-posts" aria-hidden="true">
                  {[0, 1, 2].map((i) => (
                    <li key={i} className="tdw-an-post">
                      <Skeleton width={30} height={30} radius={15} />
                      <div className="tdw-an-post-copy">
                        <Skeleton width={140} height={11} />
                        <Skeleton width="90%" height={13} className="mt-[8px]" />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : posts.length ? (
                <ul className="tdw-an-posts">
                  {posts.slice(0, 8).map((post) => (
                    <PostRow key={post.id} post={post} when={fmt.dateTime(post.publishDate)} t={t} />
                  ))}
                </ul>
              ) : (
                <TidllyEmptyState
                  size="sm"
                  icon="drafts"
                  title={t('tdw_an_no_posts_title', 'Nothing published in this period')}
                  body={
                  counted.listing
                    ? t('tdw_an_no_posts_body_all', 'Posts on your channels show up here with a link to each one, whether sent from Tidlly or posted in the apps.')
                    : t('tdw_an_no_posts_body', 'Posts you publish from Tidlly show up here with a link to the live post.')
                }
                />
              )}
            </section>
          )}

          {!channel ? (
            <section className="tdw-an-card">
              <header className="tdw-an-card-h">
                <div>
                  <h3 className="tdw-an-card-title">{t('tdw_an_by_network', 'By network')}</h3>
                  <div className="tdw-an-card-sub">{t('tdw_an_by_network_sub', 'Posts published per network')}</div>
                </div>
              </header>
              {loadingPosts ? (
                <Skeleton width="100%" height={120} radius={10} />
              ) : overviewTiles.byNetwork.length ? (
                <ul className="tdw-an-bars">
                  {overviewTiles.byNetwork.map(([network, list]) => (
                    <li key={network} className="tdw-an-bar">
                      <img src={`/icons/platforms/${network}.png`} alt="" width={24} height={24} className="tdw-an-bar-logo" />
                      <div className="tdw-an-bar-body">
                        <div className="tdw-an-bar-top">
                          <span className="tdw-an-bar-name">
                            {uniq(list.map((p) => p.integration.name)).join(', ')}
                          </span>
                          <span className="tdw-an-bar-n">{fmt.count(list.length)}</span>
                        </div>
                        <span className="tdw-an-bar-track" aria-hidden="true">
                          <span
                            className="tdw-an-bar-fill"
                            style={{
                              width: `${(list.length / overviewTiles.byNetwork[0][1].length) * 100}%`,
                            }}
                          />
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="tdw-an-muted">{t('tdw_an_nothing_yet', 'Nothing published yet')}</p>
              )}
            </section>
          ) : null}
        </div>
      </div>
    </TidllyScope>
  );
};
