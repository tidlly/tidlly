'use client';

import { FC, ReactNode, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { orderBy } from 'lodash';
import { motion, motionValue, useTransform } from 'motion/react';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { TidllyChannelAvatar } from '@gitroom/frontend/components/tidlly/editor/channel.avatar';
import {
  Button,
  Drawer,
  Icon,
  IconButton,
  SegmentedControl,
  Tabs,
  Skeleton,
  cx,
} from '@gitroom/frontend/components/tidlly/ui';
import {
  AnalyticsChannel,
  AnalyticsSeries,
  DayRange,
  dataWindow,
  lastDays,
  loadsOnRequest,
  rangeLength,
  seriesInRange,
  summarise,
  todayYmd,
  ChannelPostItem,
  InsightShare,
  formatSeriesValue,
  usePostInsights,
  useChannelAnalytics,
  useFormatters,
  useReconnectChannel,
} from './analytics.hooks';
import { DateRangePicker } from './analytics.range';
import { TidllyChart } from './analytics.chart';
import {
  RollingValue,
  SPRING,
  springTo,
  useReduceMotion,
} from './analytics.motion';

// Building blocks of the analytics page, kept generic so other screens can use
// them (docs/tidlly/analytics-agent.md). Styles: app/tidlly/analytics.scss.

/* Sparkline: the tile's trend at a glance. Its points retarget left to right
   on their own springs when the range changes, and rise from the baseline the
   first time. The trend is resampled to a fixed number of points so a 7-day
   and a 90-day range can morph into each other. */
const SPARK_POINTS = 48;
const SPARK_HEIGHT = 48;
const SPARK_PAD = 4;
// how long the retarget takes to cross from the first point to the last, ms
const SPARK_SWEEP = 360;

// the trend at SPARK_POINTS evenly spaced points, 0 (its lowest) to 1 (its highest)
const resample = (values: number[]) => {
  const max = Math.max(...values);
  const min = Math.min(...values);
  return Array.from({ length: SPARK_POINTS }, (_, i) => {
    const at = (i / (SPARK_POINTS - 1)) * (values.length - 1);
    const k = Math.floor(at);
    const next = values[Math.min(k + 1, values.length - 1)];
    const v = values[k] + (next - values[k]) * (at - k);
    return max > min ? (v - min) / (max - min) : 0.5;
  });
};

const sparkY = (v: number) =>
  SPARK_PAD + (1 - v) * (SPARK_HEIGHT - SPARK_PAD * 2);

// a smooth line through the points (Catmull-Rom as cubic Béziers)
const sparkPath = (values: number[]) => {
  const xy = values.map((v, i) => [(i / (values.length - 1)) * 100, sparkY(v)]);
  let d = `M${xy[0][0].toFixed(2)} ${xy[0][1].toFixed(2)}`;
  for (let i = 0; i < xy.length - 1; i++) {
    const p0 = xy[i - 1] || xy[i];
    const [p1, p2] = [xy[i], xy[i + 1]];
    const p3 = xy[i + 2] || p2;
    d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(2)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(2)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(2)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(2)} ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
  }
  return d;
};

const Sparkline: FC<{ values: number[] }> = ({ values }) => {
  const reduce = useReduceMotion();
  const gradient = `tdw-an-spark-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const [points] = useState(() =>
    Array.from({ length: SPARK_POINTS }, () => motionValue(0))
  );
  // the effect follows the shape, not the array (the page builds a new one each render)
  const shape = resample(values)
    .map((v) => v.toFixed(4))
    .join(' ');
  useEffect(() => {
    const target = shape.split(' ').map(Number);
    if (reduce) {
      points.forEach((p, k) => p.jump(target[k]));
      return;
    }
    const waits = points.map((p, k) =>
      springTo(p, target[k], SPRING.point, (k * SPARK_SWEEP) / (SPARK_POINTS - 1))
    );
    return () => waits.forEach((cancel) => cancel());
  }, [shape, reduce, points]);
  useEffect(() => () => points.forEach((p) => p.stop()), [points]);

  const line = useTransform(() => sparkPath(points.map((p) => p.get())));
  const area = useTransform(
    line,
    (d) => `${d} L100 ${SPARK_HEIGHT} L0 ${SPARK_HEIGHT} Z`
  );
  const dot = useTransform(
    points[SPARK_POINTS - 1],
    (v) => `translateY(${(sparkY(v) - 4.5).toFixed(2)}px)`
  );
  return (
    <div className="tdw-an-spark" dir="ltr" aria-hidden="true">
      <svg viewBox={`0 0 100 ${SPARK_HEIGHT}`} preserveAspectRatio="none">
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="currentColor" stopOpacity="0.24" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        <motion.path className="tdw-an-spark-area" d={area} fill={`url(#${gradient})`} />
        <motion.path className="tdw-an-spark-line" d={line} />
      </svg>
      <motion.span className="tdw-an-spark-dot" style={{ transform: dot }} />
    </div>
  );
};

interface TileData {
  label: ReactNode;
  value: ReactNode;
  delta?: number | null;
  deltaLabel?: string;
  hint?: ReactNode;
  trend?: number[];
}

const sameTrend = (a?: number[], b?: number[]) =>
  a === b ||
  (!!a && !!b && a.length === b.length && a.every((v, i) => v === b[i]));

/* KpiTile: one number, its change against the previous period, its trend.
   When the range changes, the number and the change roll digit by digit, the
   sign and colour turn for a fall, and the sparkline morphs. While the next
   range loads, the tile keeps its last numbers, dimmed, so they roll from
   there; the skeleton only shows before the first numbers. */
export const KpiTile: FC<{
  label: ReactNode;
  value: ReactNode;
  // percent change vs the previous period; null when the data can't say
  delta?: number | null;
  deltaLabel?: string;
  hint?: ReactNode;
  trend?: number[];
  loading?: boolean;
}> = ({ label, value, delta, deltaLabel, hint, trend, loading }) => {
  const t = useT();
  const fmt = useFormatters();
  const [shown, setShown] = useState<TileData | null>(null);
  if (
    !loading &&
    (!shown ||
      shown.label !== label ||
      shown.value !== value ||
      shown.delta !== delta ||
      shown.deltaLabel !== deltaLabel ||
      shown.hint !== hint ||
      !sameTrend(shown.trend, trend))
  ) {
    setShown({ label, value, delta, deltaLabel, hint, trend });
  }
  const tile = loading
    ? shown
    : { label, value, delta, deltaLabel, hint, trend };
  if (!tile) {
    return (
      <div className="pz-tile tdw-an-tile" aria-busy="true">
        <Skeleton width={96} height={12} />
        <Skeleton width={84} height={30} className="mt-[10px]" />
        <Skeleton width="100%" height={48} className="mt-[12px]" />
      </div>
    );
  }
  const change =
    typeof tile.delta === 'number' && isFinite(tile.delta) ? tile.delta : null;
  // another metric in the same place starts afresh rather than rolling from this one
  const metric = typeof tile.label === 'string' ? tile.label : undefined;
  const size = Math.abs(change || 0);
  return (
    <div
      className={cx(
        'pz-tile tdw-an-tile',
        change !== null && (change > 0 ? 'is-up' : change < 0 ? 'is-down' : 'is-flat')
      )}
      aria-busy={loading || undefined}
    >
      <div className="tdw-an-tile-top">
        <div className="pz-tile-label tdw-an-tile-label">{tile.label}</div>
        {change !== null ? (
          <span className="tdw-an-chip" title={tile.deltaLabel}>
            <RollingValue
              key={metric}
              value={`${change > 0 ? '+' : change < 0 ? '−' : ''}${size.toFixed(size < 10 ? 1 : 0)}%`}
            />
            <span className="sr-only"> {tile.deltaLabel}</span>
          </span>
        ) : null}
      </div>
      <div className="metric tdw-an-metric">
        <RollingValue key={metric} value={tile.value} decimal={fmt.decimal} />
      </div>
      {tile.hint ? (
        <div className="tdw-an-hint">{tile.hint}</div>
      ) : change !== null ? (
        <div className="tdw-an-hint">
          {tile.deltaLabel || t('tdw_an_vs_previous', 'vs previous period')}
        </div>
      ) : null}
      {tile.trend && tile.trend.length > 1 ? (
        <Sparkline key={metric} values={tile.trend} />
      ) : null}
    </div>
  );
};

/* ChartCard: a titled card around one chart, with its total */
export const ChartCard: FC<{
  title: ReactNode;
  total?: ReactNode;
  action?: ReactNode;
  loading?: boolean;
  className?: string;
  children: ReactNode;
}> = ({ title, total, action, loading, className, children }) => (
  <section className={cx('tdw-an-card', className)}>
    <header className="tdw-an-card-h">
      <div className="min-w-0">
        <h3 className="tdw-an-card-title">{title}</h3>
        {total !== undefined ? (
          <div className="tdw-an-card-total">
            {loading ? <Skeleton width={70} height={22} /> : total}
          </div>
        ) : null}
      </div>
      {action}
    </header>
    {loading ? (
      <Skeleton width="100%" height={180} radius={10} />
    ) : (
      children
    )}
  </section>
);

/* RangePicker: one-tap "last N days" presets, and the FROM–TO date range */
export const RangePicker: FC<{
  presets: number[];
  value: DayRange;
  onChange: (range: DayRange) => void;
  maxDays: number;
  min?: string;
  minReason?: string;
}> = ({ presets, value, onChange, maxDays, min, minReason }) => {
  const t = useT();
  const today = todayYmd();
  // a preset is selected while the range is exactly its last N days
  const selected =
    value.to === today && presets.includes(rangeLength(value))
      ? String(rangeLength(value))
      : '';
  return (
    <DateRangePicker
      value={value}
      onChange={onChange}
      presets={presets}
      maxDays={maxDays}
      min={min}
      minReason={minReason}
    >
      <SegmentedControl
        size="sm"
        label={t('tdw_an_quick_ranges', 'Quick ranges')}
        options={presets.map((d) => ({
          value: String(d),
          label: t('tdw_an_days_short', '{{days}}d', { days: d }),
        }))}
        value={selected}
        onChange={(v) => onChange(lastDays(Number(v), today))}
      />
    </DateRangePicker>
  );
};

export type ChannelStatus = 'ok' | 'reconnect' | 'disabled' | 'setup' | 'none';

export const channelStatus = (
  channel: AnalyticsChannel,
  hasAnalytics: boolean
): ChannelStatus => {
  if (channel.disabled) return 'disabled';
  if (channel.inBetweenSteps) return 'setup';
  if (channel.refreshNeeded) return 'reconnect';
  return hasAnalytics ? 'ok' : 'none';
};

const StatusLine: FC<{ status: ChannelStatus; maxDays?: number }> = ({
  status,
  maxDays,
}) => {
  const t = useT();
  switch (status) {
    case 'reconnect':
      return (
        <span className="tdw-an-status is-bad">
          <Icon name="refresh-cw" size={12} />
          {t('tdw_an_reconnect_needed', 'Reconnect needed')}
        </span>
      );
    case 'disabled':
      return (
        <span className="tdw-an-status">
          <Icon name="circle-x" size={12} />
          {t('tdw_an_disabled', 'Disabled')}
        </span>
      );
    case 'setup':
      return (
        <span className="tdw-an-status is-warn">
          <Icon name="info" size={12} />
          {t('tdw_an_finish_setup', 'Finish setup')}
        </span>
      );
    case 'none':
      return (
        <span className="tdw-an-status">
          {t('tdw_an_posts_only', 'Posts only')}
        </span>
      );
    default:
      return (
        <span className="tdw-an-status">
          {t('tdw_an_up_to_days', 'Up to {{days}} days', { days: maxDays })}
        </span>
      );
  }
};

/* ChannelList: "All channels" plus each channel, with its analytics status */
export const ChannelList: FC<{
  channels: AnalyticsChannel[];
  selected?: string;
  onSelect: (id?: string) => void;
  rangesFor: (identifier: string) => number[];
  loading?: boolean;
}> = ({ channels, selected, onSelect, rangesFor, loading }) => {
  const t = useT();
  return (
    <nav className="tdw-an-channels" aria-label={t('channels', 'Channels')}>
      <button
        type="button"
        className={cx('tdw-an-ch', !selected && 'is-active')}
        aria-current={!selected ? 'true' : undefined}
        onClick={() => onSelect(undefined)}
      >
        <span className="tdw-an-ch-all" aria-hidden="true">
          <Icon name="layers" size={16} />
        </span>
        <span className="tdw-an-ch-copy">
          <span className="tdw-an-ch-name">
            {t('tdw_an_all_channels', 'All channels')}
          </span>
          <span className="tdw-an-status">
            {t('tdw_an_all_channels_sub', 'Every post and number')}
          </span>
        </span>
      </button>
      <div className="tdw-an-ch-sep" role="presentation" />
      {loading
        ? [0, 1, 2].map((i) => (
            <div key={i} className="tdw-an-ch" aria-hidden="true">
              <Skeleton width={32} height={32} radius={10} />
              <span className="tdw-an-ch-copy">
                <Skeleton width={110} height={12} />
                <Skeleton width={70} height={10} className="mt-[6px]" />
              </span>
            </div>
          ))
        : channels.map((channel) => {
            const ranges = rangesFor(channel.identifier);
            const status = channelStatus(channel, ranges.length > 0);
            return (
              <button
                key={channel.id}
                type="button"
                className={cx(
                  'tdw-an-ch',
                  selected === channel.id && 'is-active',
                  status === 'disabled' && 'is-muted'
                )}
                aria-current={selected === channel.id ? 'true' : undefined}
                onClick={() => onSelect(channel.id)}
              >
                <TidllyChannelAvatar
                  integration={channel}
                  size={32}
                  className="tdw-an-ch-av"
                />
                <span className="tdw-an-ch-copy">
                  <span className="tdw-an-ch-name">{channel.name}</span>
                  <StatusLine
                    status={status}
                    maxDays={ranges[ranges.length - 1]}
                  />
                </span>
              </button>
            );
          })}
    </nav>
  );
};

/* ChannelTotals: every channel's own numbers for the range on one card, so the
   Overview answers "how did each channel do" without opening each one. A row
   shows the posts published plus the network's first three numbers, the same
   ones its channel view puts on its tiles, and opens that view. Unlike the
   parts above, each row loads its channel, once it scrolls near the screen:
   the channel view's own request (dataWindow, so the cache is shared), cut to
   what the network keeps. */
const TOTALS_METRICS = 3;
const NO_SERIES: AnalyticsSeries[] = [];

const TotalsCell: FC<{ label: ReactNode; value?: ReactNode; loading?: boolean }> = ({
  label,
  value,
  loading,
}) => (
  <div className="tdw-an-ct-cell">
    {/* network labels are English: cut at their end in Arabic too */}
    <span className="tdw-an-ct-label" dir="auto">
      {loading ? <Skeleton width={56} height={10} /> : label}
    </span>
    <span className="tdw-an-ct-value">
      {loading ? <Skeleton width={44} height={16} className="mt-[4px]" /> : value}
    </span>
  </div>
);

// what a row says where the network's numbers go, when it can't show them
const TotalsNote: FC<{ action?: ReactNode; children?: ReactNode }> = ({
  action,
  children,
}) => (
  <div className="tdw-an-ct-note">
    {children ? <span>{children}</span> : null}
    {action}
  </div>
);

const TotalsRow: FC<{
  channel: AnalyticsChannel;
  ranges: number[];
  range: DayRange;
  posts: number;
  postsLoading?: boolean;
  onOpen: () => void;
}> = ({ channel, ranges, range, posts, postsLoading, onOpen }) => {
  const t = useT();
  const fmt = useFormatters();
  const reconnect = useReconnectChannel();
  const nameId = useId();
  const today = todayYmd();
  const status = channelStatus(channel, ranges.length > 0);
  const own = useMemo(() => dataWindow(range, ranges, today), [range, ranges, today]);
  // the network still keeps some of the range (a range before its oldest day
  // has nothing); a cut range starts at its oldest day
  const reaches = status === 'ok' && !!own.min && range.to >= own.min;
  const partial = own.range.from !== range.from || own.range.to !== range.to;

  // a long list only loads the rows that come near the screen
  const rowRef = useRef<HTMLLIElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (seen || !reaches || !rowRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) setSeen(true);
      },
      { rootMargin: '200px' }
    );
    observer.observe(rowRef.current);
    return () => observer.disconnect();
  }, [seen, reaches]);

  // a billed network loads once asked, for that range only
  const [asked, setAsked] = useState<number[]>([]);
  const waiting =
    reaches && loadsOnRequest(channel.identifier) && !asked.includes(own.requestDays);
  const analytics = useChannelAnalytics(
    reaches && seen && !waiting ? channel.id : undefined,
    own.requestDays
  );
  const raw = analytics.data || NO_SERIES;
  const { series } = useMemo(
    () => seriesInRange(raw, own.requestDays, own.range, today),
    [raw, own, today]
  );

  // an icon button in the row (its name in the tooltip), above the row's own click
  const action = (icon: 'eye' | 'plug' | 'refresh-cw', label: string, onClick: () => void, busy?: boolean) => (
    <IconButton
      icon={icon}
      label={label}
      size="sm"
      className="tdw-an-ct-icon"
      aria-describedby={nameId}
      aria-busy={busy || undefined}
      onClick={busy ? undefined : onClick}
    />
  );
  const reconnectAction = action('plug', t('tdw_an_reconnect', 'Reconnect channel'), () =>
    reconnect(channel)
  );

  let numbers: ReactNode;
  if (status === 'reconnect') {
    numbers = (
      <TotalsNote action={reconnectAction}>
        {t('tdw_an_ct_reconnect', 'Reconnect it to see its numbers')}
      </TotalsNote>
    );
  } else if (status === 'disabled') {
    numbers = <TotalsNote>{t('tdw_an_ct_disabled', 'Enable it to see its numbers')}</TotalsNote>;
  } else if (status === 'setup') {
    numbers = <TotalsNote>{t('tdw_an_ct_setup', 'Finish its setup to see its numbers')}</TotalsNote>;
  } else if (status === 'none') {
    numbers = <TotalsNote>{t('tdw_an_ct_none', "This network doesn't share numbers")}</TotalsNote>;
  } else if (!reaches) {
    numbers = (
      <TotalsNote>
        {t('tdw_an_ct_outside', 'It only keeps its last {{days}} days', { days: own.maxDays })}
      </TotalsNote>
    );
  } else if (waiting) {
    numbers = (
      <TotalsNote
        action={action('eye', t('tdw_an_ct_load', 'Show numbers'), () =>
          setAsked((list) => [...list, own.requestDays])
        )}
      >
        {t('tdw_an_ct_waiting', 'Its numbers load when you ask')}
      </TotalsNote>
    );
  } else if (analytics.error) {
    numbers = (
      <TotalsNote
        action={action(
          'refresh-cw',
          t('tdw_an_try_again', 'Try again'),
          () => analytics.mutate(),
          analytics.isValidating
        )}
      >
        {t('tdw_an_ct_error', "Couldn't load its numbers")}
      </TotalsNote>
    );
  } else if (!analytics.data) {
    numbers = Array.from({ length: TOTALS_METRICS }, (_, i) => (
      <TotalsCell key={i} label="" loading />
    ));
  } else if (!raw.length) {
    numbers = (
      <TotalsNote action={reconnectAction}>
        {t('tdw_an_ct_refresh', 'Refresh the channel to see its numbers')}
      </TotalsNote>
    );
  } else if (!series.length) {
    numbers = <TotalsNote>{t('tdw_an_ct_totals_today', 'Its totals show when the range ends today')}</TotalsNote>;
  } else {
    numbers = series.slice(0, TOTALS_METRICS).map((s, i) => {
      const { value } = summarise(s);
      return (
        <TotalsCell
          key={s.label + i}
          label={s.label}
          value={formatSeriesValue(s, value, fmt, true)}
        />
      );
    });
  }

  return (
    <li ref={rowRef} className={cx('tdw-an-ct-row', status === 'disabled' && 'is-muted')}>
      <button type="button" className="tdw-an-ct-open" onClick={onOpen}>
        <TidllyChannelAvatar integration={channel} size={32} className="tdw-an-ch-av" />
        <span className="tdw-an-ch-copy">
          <span className="tdw-an-ch-name" id={nameId}>
            <bdi>{channel.name}</bdi>
          </span>
          {reaches && partial ? (
            <span className="tdw-an-status">
              {t('tdw_an_ct_partial', 'Network numbers from {{date}}', {
                date: fmt.day(own.range.from),
              })}
            </span>
          ) : (
            <StatusLine status={status} maxDays={own.maxDays} />
          )}
        </span>
      </button>
      <div className="tdw-an-ct-numbers">
        <TotalsCell
          label={t('tdw_an_ct_posts', 'Posts')}
          value={fmt.count(posts)}
          loading={postsLoading}
        />
        {numbers}
      </div>
      <Icon name="chevron-right" size={16} className="tdw-an-ct-go tdw-flip" />
    </li>
  );
};

export const ChannelTotals: FC<{
  channels: AnalyticsChannel[];
  rangesFor: (identifier: string) => number[];
  range: DayRange;
  // posts published in the range, by channel id
  posts: Record<string, number>;
  postsLoading?: boolean;
  onSelect: (id: string) => void;
}> = ({ channels, rangesFor, range, posts, postsLoading, onSelect }) => {
  const t = useT();
  // channels with network numbers first, each group in the channel list's order
  const sorted = useMemo(
    () =>
      orderBy(
        channels,
        (c) => (channelStatus(c, rangesFor(c.identifier).length > 0) === 'ok' ? 0 : 1),
        'asc'
      ),
    [channels, rangesFor]
  );
  return (
    <section className="tdw-an-card">
      <header className="tdw-an-card-h">
        <div>
          <h3 className="tdw-an-card-title">{t('tdw_an_ct_title', 'Channel totals')}</h3>
          <div className="tdw-an-card-sub">
            {t('tdw_an_ct_sub', "Each channel's own numbers for this period. Open one for its charts.")}
          </div>
        </div>
      </header>
      <ul className="tdw-an-ct">
        {sorted.map((channel) => (
          <TotalsRow
            key={channel.id}
            channel={channel}
            ranges={rangesFor(channel.identifier)}
            range={range}
            posts={posts[channel.id] || 0}
            postsLoading={postsLoading}
            onOpen={() => onSelect(channel.id)}
          />
        ))}
      </ul>
    </section>
  );
};

/* ChannelPostsCard: the channel's own posts on its network in the range,
   whoever posted them, with their lifetime numbers: what "old videos" a
   channel has and how each did. Newest first or most viewed first (the
   first reach number the network sends); a post sent from Tidlly says so.
   The first 20 show until "Show all". */
const CHANNEL_POSTS_SHOWN = 20;
const REACH_LABELS = ['views', 'video views', 'plays', 'impressions', 'reach'];

const reachOf = (post: ChannelPostItem) => {
  const metric = REACH_LABELS.map((label) =>
    post.metrics.find((m) => m.label.toLowerCase() === label)
  ).find(Boolean);
  return metric ? summarise(metric).value : -1;
};

export const ChannelPostsCard: FC<{
  channelId: string;
  posts: ChannelPostItem[];
  loading?: boolean;
  capped?: boolean;
  // when the network was last read
  updatedAt?: string;
}> = ({ channelId, posts, loading, capped, updatedAt }) => {
  const t = useT();
  const fmt = useFormatters();
  const [sort, setSort] = useState<'newest' | 'reach'>('newest');
  const [open, setOpen] = useState<ChannelPostItem | undefined>();
  const [all, setAll] = useState(false);
  const sorted = useMemo(
    () =>
      sort === 'reach'
        ? orderBy(posts, [reachOf, 'publishedAt'], ['desc', 'desc'])
        : orderBy(posts, 'publishedAt', 'desc'),
    [posts, sort]
  );
  const shown = all ? sorted : sorted.slice(0, CHANNEL_POSTS_SHOWN);

  return (
    <section className="tdw-an-card">
      <header className="tdw-an-card-h">
        <div>
          <h3 className="tdw-an-card-title">{t('tdw_an_cp_title', 'Posts on the channel')}</h3>
          <div className="tdw-an-card-sub">
            {capped
              ? t('tdw_an_cp_sub_capped', 'Its latest {{n}} posts, from Tidlly or posted in the app', {
                  n: posts.length,
                })
              : t('tdw_an_cp_sub', '{{n}} in this period, from Tidlly or posted in the app', {
                  n: posts.length,
                })}
            {updatedAt ? (
              <>
                {' · '}
                {t('tdw_an_cp_updated', 'Updated {{when}}', {
                  when: fmt.dateTime(updatedAt),
                })}
              </>
            ) : null}
          </div>
        </div>
        <SegmentedControl
          size="sm"
          label={t('tdw_an_cp_sort', 'Sort posts')}
          options={[
            { value: 'newest', label: t('tdw_an_cp_newest', 'Newest') },
            { value: 'reach', label: t('tdw_an_cp_most_viewed', 'Most viewed') },
          ]}
          value={sort}
          onChange={(v) => setSort(v as 'newest' | 'reach')}
        />
      </header>
      {loading ? (
        <ul className="tdw-an-cp" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <li key={i} className="tdw-an-cp-row">
              <Skeleton width={56} height={56} radius={10} />
              <div className="tdw-an-cp-copy">
                <Skeleton width={120} height={11} />
                <Skeleton width="80%" height={13} className="mt-[8px]" />
                <Skeleton width={200} height={11} className="mt-[8px]" />
              </div>
            </li>
          ))}
        </ul>
      ) : shown.length ? (
        <>
          <ul className="tdw-an-cp">
            {shown.map((post) => (
              <li key={post.id} className="tdw-an-cp-row">
                {/* the whole row opens the post's detail; its link sits above */}
                <button
                  type="button"
                  className="tdw-an-cp-open"
                  aria-label={t('tdw_an_pi_open', 'Open the insights of the post from {{when}}', {
                    when: fmt.dateTime(post.publishedAt),
                  })}
                  onClick={() => setOpen(post)}
                />
                <span className="tdw-an-cp-thumb" aria-hidden="true">
                  {post.thumbnail ? (
                    <img src={post.thumbnail} alt="" loading="lazy" referrerPolicy="no-referrer" />
                  ) : (
                    <Icon name={post.video ? 'play' : 'file-text'} size={18} />
                  )}
                  {post.video && post.thumbnail ? (
                    <span className="tdw-an-cp-play">
                      <Icon name="play" size={12} />
                    </span>
                  ) : null}
                </span>
                <div className="tdw-an-cp-copy">
                  <div className="tdw-an-post-meta">
                    <time dateTime={post.publishedAt}>{fmt.dateTime(post.publishedAt)}</time>
                    {post.fromTidlly ? (
                      <span className="tdw-an-cp-badge">{t('tdw_an_cp_from_tidlly', 'Sent from Tidlly')}</span>
                    ) : null}
                  </div>
                  <p className="tdw-an-post-text" dir="auto">
                    {post.text || t('tdw_an_no_text', 'Media post')}
                  </p>
                  {post.metrics.length ? (
                    <div className="tdw-an-cp-metrics">
                      {post.metrics.slice(0, 6).map((m) => (
                        <span key={m.label} className="tdw-an-cp-metric">
                          <b>{formatSeriesValue(m, summarise(m).value, fmt, true)}</b>
                          <span dir="auto">{m.label}</span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="tdw-an-cp-metrics">
                      {post.unmeasured
                        ? t('tdw_an_cp_not_read', 'Numbers are read for its newest posts only')
                        : t('tdw_an_cp_no_numbers', 'The network keeps no numbers for this post')}
                    </div>
                  )}
                </div>
                {post.url ? (
                  <a
                    className="tdw-an-post-open"
                    href={post.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${t('tdw_an_open_post', 'Open the post on the network')}, ${fmt.dateTime(post.publishedAt)}`}
                    title={t('tdw_an_open_post', 'Open the post on the network')}
                  >
                    <Icon name="external-link" size={15} />
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
          {sorted.length > CHANNEL_POSTS_SHOWN ? (
            <div className="tdw-an-ct-more">
              <button
                type="button"
                className="tdw-an-link"
                aria-expanded={all}
                onClick={() => setAll(!all)}
              >
                {all
                  ? t('tdw_an_ct_fewer', 'Show fewer')
                  : t('tdw_an_cp_all', 'Show all {{count}} posts', { count: sorted.length })}
              </button>
            </div>
          ) : null}
        </>
      ) : (
        <p className="tdw-an-muted">{t('tdw_an_no_posts_title', 'Nothing published in this period')}</p>
      )}
      <PostInsightsPanel
        channelId={channelId}
        post={open}
        onClose={() => setOpen(undefined)}
      />
    </section>
  );
};

/* PostInsightsPanel: one post's detail in a side panel, like the networks'
   own post insights: its picture and link, then Overview (the headline
   numbers, how long people watched, where views came from), Engagement
   (every count) and Audience (countries, ages, genders). Each part shows
   only what the network shares with apps, and says so otherwise. */
const WATCH_LABELS = [
  'views',
  'video views',
  'plays',
  'impressions',
  'reach',
  'minutes watched',
  'average seconds watched',
  'average percentage watched',
  'full video watched rate',
  'skip rate',
];

const ShareBars: FC<{ title: ReactNode; shares: InsightShare[] }> = ({
  title,
  shares,
}) => {
  const { i18n } = useTranslation();
  const regions = useMemo(() => {
    try {
      return new Intl.DisplayNames([i18n.resolvedLanguage || 'en'], { type: 'region' });
    } catch (e) {
      return undefined;
    }
  }, [i18n.resolvedLanguage]);
  const fmt = useFormatters();
  const top = Math.max(...shares.map((s) => s.value), 1);
  return (
    <section className="tdw-an-pi-block">
      <h4 className="tdw-an-card-title">{title}</h4>
      <ul className="tdw-an-bars">
        {shares.map((share) => (
          <li key={share.label} className="tdw-an-bar">
            <div className="tdw-an-bar-body">
              <div className="tdw-an-bar-top">
                <span className="tdw-an-bar-name" dir="auto">
                  {(share.country && regions?.of(share.country)) || share.label}
                </span>
                <span className="tdw-an-bar-n">{fmt.percent(share.value)}</span>
              </div>
              <span className="tdw-an-bar-track" aria-hidden="true">
                <span
                  className="tdw-an-bar-fill"
                  style={{ width: `${Math.min(100, (share.value / top) * 100)}%` }}
                />
              </span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
};

export const PostInsightsPanel: FC<{
  channelId: string;
  post?: ChannelPostItem;
  onClose: () => void;
}> = ({ channelId, post: opened, onClose }) => {
  const t = useT();
  const fmt = useFormatters();
  // the last post opened stays while the panel slides out
  const [last, setLast] = useState(opened);
  const [tab, setTab] = useState<'overview' | 'engagement' | 'audience'>('overview');
  useEffect(() => {
    if (opened) {
      setLast(opened);
      setTab('overview');
    }
  }, [opened]);
  const post = opened || last;
  const insights = usePostInsights(channelId, post?.id);
  const data = insights.data;
  // the post's numbers from its list, each replaced by the panel's read
  // where it has it, then the panel's others
  const metrics = useMemo(() => {
    const name = (m: AnalyticsSeries) => m.label.trim().toLowerCase();
    const read = new Map((data?.metrics || []).map((m) => [name(m), m]));
    const listed = (post?.metrics || []).map((m) => read.get(name(m)) || m);
    const shown = new Set(listed.map(name));
    return [...listed, ...(data?.metrics || []).filter((m) => !shown.has(name(m)))];
  }, [data?.metrics, post?.metrics]);
  // the watch numbers first, then the others up to four
  const watched = metrics.filter((m) =>
    WATCH_LABELS.includes(m.label.trim().toLowerCase())
  );
  const headline =
    watched.length >= 4
      ? watched
      : [...watched, ...metrics.filter((m) => !watched.includes(m))].slice(0, 4);
  const retentionPoints = useMemo(
    () =>
      (data?.retention || []).map((point) => ({
        label: data?.retentionShare
          ? `${Math.round(point.at * 100)}%`
          : fmt.seconds(point.at),
        value: point.value,
      })),
    [data?.retention, data?.retentionShare, fmt]
  );
  const formatPercent = useCallback((v: number) => fmt.percent(v), [fmt]);
  // the names the networks share in English, in the reader's language
  const names: Record<string, string> = {
    Female: t('tdw_an_pi_female', 'Female'),
    Male: t('tdw_an_pi_male', 'Male'),
    Other: t('tdw_an_pi_other', 'Other'),
    Unknown: t('tdw_an_pi_unknown', 'Unknown'),
    Followers: t('tdw_an_pi_follower', 'Followers'),
    'Non-followers': t('tdw_an_pi_non_follower', 'Non-followers'),
    'New viewers': t('tdw_an_pi_new_viewer', 'New viewers'),
    'Returning viewers': t('tdw_an_pi_returning_viewer', 'Returning viewers'),
  };
  // the largest first, without the empty ones
  const tidy = (shares: InsightShare[] | undefined) =>
    orderBy(
      (shares || []).filter((share) => share.value > 0),
      'value',
      'desc'
    ).map((share) => ({ ...share, label: names[share.label] || share.label }));
  const sources = tidy(data?.sources);
  const audience = [
    [t('tdw_an_pi_followers', 'Followers and others'), tidy(data?.followers)],
    [t('tdw_an_pi_viewers', 'New and returning viewers'), tidy(data?.viewers)],
    [t('tdw_an_pi_countries', 'Countries'), tidy(data?.countries)],
    [t('tdw_an_pi_regions', 'Regions'), tidy(data?.regions)],
    // youngest first, as the networks list them
    [
      t('tdw_an_pi_ages', 'Ages'),
      orderBy(
        (data?.ages || []).filter((share) => share.value > 0),
        (share) => parseInt(share.label, 10) || 0
      ),
    ],
    [t('tdw_an_pi_genders', 'Genders'), tidy(data?.genders)],
  ].filter(([, shares]) => (shares as InsightShare[] | undefined)?.length) as [
    string,
    InsightShare[]
  ][];
  const loading = insights.isLoading && !data;
  const failed = !!insights.error && !data;
  const value = (m: (typeof metrics)[number]) =>
    formatSeriesValue(m, summarise(m).value, fmt, true);

  return (
    <Drawer
      open={!!opened}
      onClose={onClose}
      size="lg"
      title={t('tdw_an_pi_title', 'Post insights')}
      description={post ? fmt.dateTime(post.publishedAt) : undefined}
    >
      {post ? (
        <div className="tdw-ui tdw-an-scope tdw-an-pi">
          <div className="tdw-an-pi-hero">
            <span className="tdw-an-pi-thumb">
              {post.thumbnail ? (
                <img src={post.thumbnail} alt="" referrerPolicy="no-referrer" />
              ) : (
                <Icon name={post.video ? 'play' : 'file-text'} size={28} />
              )}
            </span>
            <div className="tdw-an-pi-copy">
              {post.fromTidlly ? (
                <span className="tdw-an-cp-badge">{t('tdw_an_cp_from_tidlly', 'Sent from Tidlly')}</span>
              ) : null}
              <p className="tdw-an-pi-text" dir="auto">
                {post.text || t('tdw_an_no_text', 'Media post')}
              </p>
              {post.url ? (
                <a className="tdw-an-link" href={post.url} target="_blank" rel="noopener noreferrer">
                  {t('tdw_an_open_post', 'Open the post on the network')}
                  <Icon name="external-link" size={13} />
                </a>
              ) : null}
            </div>
          </div>

          <Tabs
            tabs={[
              { value: 'overview', label: t('tdw_an_pi_overview', 'Overview') },
              { value: 'engagement', label: t('tdw_an_pi_engagement', 'Engagement') },
              { value: 'audience', label: t('tdw_an_pi_audience', 'Audience') },
            ]}
            value={tab}
            onChange={setTab}
          />

          {loading ? (
            <div className="tdw-an-pi-block" aria-hidden="true">
              <Skeleton width="100%" height={72} radius={12} />
              <Skeleton width="100%" height={180} radius={12} className="mt-[12px]" />
            </div>
          ) : failed ? (
            <div className="tdw-an-pi-block tdw-an-pi-failed">
              <p className="tdw-an-muted">
                {t('tdw_an_pi_failed', "Couldn't load this post's insights. Try again in a few minutes.")}
              </p>
              <Button
                variant="secondary"
                size="sm"
                icon="refresh-cw"
                loading={insights.isValidating}
                onClick={() => insights.mutate()}
              >
                {t('tdw_try_again', 'Try again')}
              </Button>
            </div>
          ) : tab === 'overview' ? (
            <>
              {headline.length ? (
                <div className="tdw-an-pi-stats">
                  {headline.map((m) => (
                    <div key={m.label} className="tdw-an-pi-stat">
                      <span className="tdw-an-ct-label" dir="auto">{m.label}</span>
                      <span className="tdw-an-pi-value">{value(m)}</span>
                    </div>
                  ))}
                </div>
              ) : null}
              {retentionPoints.length > 1 ? (
                <section className="tdw-an-pi-block">
                  <h4 className="tdw-an-card-title">
                    {t('tdw_an_pi_retention', 'How long people watched')}
                  </h4>
                  <TidllyChart
                    points={retentionPoints}
                    format={formatPercent}
                    label={t('tdw_an_pi_retention', 'How long people watched')}
                    height={200}
                  />
                </section>
              ) : null}
              {sources.length ? (
                <ShareBars title={t('tdw_an_pi_sources', 'Where views came from')} shares={sources} />
              ) : null}
              {post.video && retentionPoints.length < 2 && !sources.length ? (
                <p className="tdw-an-muted tdw-an-pi-block">
                  {data?.retention
                    ? t('tdw_an_pi_not_yet', 'No watch data yet: the network shares it a day or two after posting.')
                    : t('tdw_an_pi_no_watch', "This network doesn't share how long people watched or where views came from with apps.")}
                </p>
              ) : null}
              {!headline.length && !post.video ? (
                <p className="tdw-an-muted tdw-an-pi-block">
                  {t('tdw_an_cp_no_numbers', 'The network keeps no numbers for this post')}
                </p>
              ) : null}
            </>
          ) : tab === 'engagement' ? (
            metrics.length ? (
              <ul className="tdw-an-pi-list">
                {metrics.map((m) => (
                  <li key={m.label}>
                    <span dir="auto">{m.label}</span>
                    <b>{value(m)}</b>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="tdw-an-muted tdw-an-pi-block">
                {t('tdw_an_cp_no_numbers', 'The network keeps no numbers for this post')}
              </p>
            )
          ) : audience.length ? (
            <>
              {data?.audienceScope === 'account' ? (
                <p className="tdw-an-note">
                  <Icon name="info" size={14} />
                  {t('tdw_an_pi_account', "Your account's followers: this network doesn't split one post's audience for apps.")}
                </p>
              ) : null}
              {audience.map(([title, shares]) => (
                <ShareBars key={title} title={title} shares={shares} />
              ))}
            </>
          ) : (
            <p className="tdw-an-muted tdw-an-pi-block">
              {data?.audienceScope === 'account'
                ? t('tdw_an_pi_no_followers', "Your followers' breakdown isn't available yet: the network shares it once an account has enough followers.")
                : t('tdw_an_pi_no_audience', "This network doesn't share who watched with apps.")}
            </p>
          )}
        </div>
      ) : null}
    </Drawer>
  );
};
