'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import useSWR from 'swr';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'next/navigation';
import dayjs from 'dayjs';
import { orderBy } from 'lodash';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import { useIntegrationList } from '@gitroom/frontend/components/launches/helpers/use.integration.list';
import { isUSCitizen } from '@gitroom/frontend/components/launches/helpers/isuscitizen.utils';
import { rememberConnectCallback } from '@gitroom/frontend/components/launches/helpers/connect.callback';
import { useUser } from '@gitroom/frontend/components/layout/user.context';

// Data for the Tidlly analytics page. Every request is one upstream already
// serves: /integrations/list (the calendar's channel list), /analytics/:id (the
// network's own numbers, upstream's analytics page) and /analytics/posts/published
// (what the workspace published from Tidlly). One SWR hook each.

export interface AnalyticsSeries {
  label: string;
  data: Array<{ total: number; date: string }>;
  // averaged instead of summed, shown with a %
  average?: boolean;
  // 0-1 values, shown as percentages
  ratio?: boolean;
  // averaged, shown as a duration instead of a % (YouTube's average view)
  unit?: 'seconds';
  // an average per view: days without views (0) are left out of it
  perView?: boolean;
  percentageChange?: number;
}

// A post on the channel itself, read from the network (posted from Tidlly or
// in the app), with its lifetime numbers
export interface ChannelPostItem {
  id: string;
  url?: string;
  text?: string;
  thumbnail?: string;
  publishedAt: string;
  video?: boolean;
  metrics: AnalyticsSeries[];
  fromTidlly: boolean;
  // its numbers weren't read (only the newest posts are), not that it has none
  unmeasured?: boolean;
}

// A share of a post's views or viewers, in percent
export interface InsightShare {
  label: string;
  value: number;
  // ISO code, for a country: named in the reader's language
  country?: string;
}

// One post's detail: its numbers and what its network shares about it
export interface PostInsightsData {
  metrics: AnalyticsSeries[];
  // viewers still watching (percent) at `at`: seconds in, or a 0-1 share of
  // the video with retentionShare. Missing where the network doesn't share
  // it, empty when it has none yet
  retention?: Array<{ at: number; value: number }>;
  retentionShare?: boolean;
  sources?: InsightShare[];
  countries?: InsightShare[];
  // regions or cities, for a network that doesn't split by country
  regions?: InsightShare[];
  ages?: InsightShare[];
  genders?: InsightShare[];
  followers?: InsightShare[];
  viewers?: InsightShare[];
  // account: the account's followers, not this post's viewers
  audienceScope?: 'post' | 'account';
  failed?: boolean;
}

export interface ChannelPostsSummary {
  window: number;
  // the most posts read for one channel
  cap: number;
  channels: Array<{
    integration: string;
    // at the cap: older posts in the window weren't read
    capped: boolean;
    failed?: boolean;
    // when the network was last read (at most once a day)
    updatedAt?: string;
    posts: ChannelPostItem[];
  }>;
}

export interface AnalyticsChannel {
  id: string;
  name: string;
  picture: string;
  identifier: string;
  internalId: string;
  type: string;
  disabled: boolean;
  refreshNeeded?: boolean;
  inBetweenSteps?: boolean;
  customer?: { id: string; name: string } | null;
}

export interface PublishedPost {
  id: string;
  publishDate: string;
  releaseURL: string | null;
  excerpt: string;
  integration: {
    id: string;
    name: string;
    picture: string | null;
    providerIdentifier: string;
  };
}

// when and where a post went out (every post in the range)
export interface PublishedDate {
  publishDate: string;
  integration: { id: string; name: string; providerIdentifier: string };
}

export interface PublishedSummary {
  total: number;
  previous: number;
  published: PublishedDate[];
  posts: PublishedPost[];
}

// Ranges each network's analytics API answers for: the same lists as upstream's
// platform.analytics.tsx (kept there for upstream syncs; update both when a
// network gains or loses analytics). A network missing here has no analytics API.
const ANALYTICS_RANGES: Record<string, number[]> = {
  facebook: [7, 30, 90],
  instagram: [7, 30],
  'instagram-standalone': [7, 30],
  'linkedin-page': [7, 30, 90],
  tiktok: [7, 30],
  'tiktok-business': [7, 30],
  youtube: [7, 30, 90],
  gmb: [7, 30, 90],
  pinterest: [7, 30, 90],
  threads: [7, 30],
  x: [7, 30, 90],
};

// Networks that bill each analytics request (X charges per post it reads).
// The Overview's channel totals load these when asked, once per range, not on
// every visit; a channel's own view loads them as before.
const BILLED_ANALYTICS = ['x'];
export const loadsOnRequest = (identifier: string) =>
  BILLED_ANALYTICS.includes(identifier);

// Tidlly's own data (posts published) goes back as far as the user wants, up
// to this many days at a time (the published-posts endpoint allows 366)
export const OWN_DATA_MAX_DAYS = 365;

// Numbers and dates in the UI language, Latin digits (same as Today). English
// follows the schedule picker's convention: US order for US users ("Oct 3"),
// day first for everyone else ("3 Oct"); weeks start on Sunday for US users.
type RangeFormat = Intl.DateTimeFormat & {
  formatRange?: (start: Date, end: Date) => string;
};

// YYYY-MM-DD as a Date at noon UTC, formatted with timeZone UTC: the same day everywhere
const ymdDate = (ymd: string) => {
  const d = dayjs(ymd);
  return new Date(Date.UTC(d.year(), d.month(), d.date(), 12));
};

export const useFormatters = () => {
  const { i18n } = useTranslation();
  // Read after mount: localStorage / navigator don't exist during SSR.
  const [us, setUs] = useState(false);
  useEffect(() => setUs(isUSCitizen()), []);
  const lang = (i18n.resolvedLanguage || 'en').replace('_', '-');
  const locale =
    lang === 'ar' ? 'ar-EG-u-nu-latn' : lang === 'en' ? (us ? 'en-US' : 'en-GB') : lang;
  return useMemo(() => {
    const safe = <O,>(make: (l: string) => O) => {
      try {
        return make(locale);
      } catch (e) {
        return make('en');
      }
    };
    const date = (options: Intl.DateTimeFormatOptions) =>
      safe((l) => new Intl.DateTimeFormat(l, { ...options, timeZone: 'UTC' }));
    const number = safe((l) => new Intl.NumberFormat(l));
    const short = safe(
      (l) => new Intl.NumberFormat(l, { notation: 'compact', maximumSignificantDigits: 3 })
    );
    const decimal = safe(
      (l) => new Intl.NumberFormat(l, { maximumFractionDigits: 1 })
    );
    const day = date({ day: 'numeric', month: 'short' });
    const fullDay = date({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const shortDay = date({ day: 'numeric', month: 'short', year: 'numeric' });
    const month = date({ month: 'long', year: 'numeric' });
    const weekday = date({ weekday: 'narrow' });
    const dateTime = safe(
      (l) =>
        new Intl.DateTimeFormat(l, {
          day: 'numeric',
          month: 'short',
          hour: 'numeric',
          minute: '2-digit',
        })
    );
    const valid = (ymd: string) => dayjs(ymd).isValid();
    return {
      weekStart: us ? 0 : 1,
      // the separator before decimals ("4.5%"), so a rolling number keeps its places
      decimal:
        decimal.formatToParts(1.5).find((p) => p.type === 'decimal')?.value || '.',
      count: (v: number) => number.format(Math.round(v)),
      // "318K", "1.25M" for small spaces; whole numbers below 10,000
      compact: (v: number) =>
        Math.abs(v) < 10000 ? number.format(Math.round(v)) : short.format(v),
      percent: (v: number) => `${decimal.format(v)}%`,
      // "0:46", "1:13": digits only, so it reads the same in Arabic
      seconds: (v: number) => {
        const s = Math.max(0, Math.round(v));
        return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      },
      // YYYY-MM-DD (as the networks send it) to "3 Oct"
      day: (ymd: string) => (valid(ymd) ? day.format(ymdDate(ymd)) : ymd),
      // "Thursday, 3 October 2026", for screen readers
      fullDay: (ymd: string) => fullDay.format(ymdDate(ymd)),
      // "October 2026"
      month: (ymd: string) => month.format(ymdDate(ymd)),
      // "M" for a YYYY-MM-DD on that weekday
      weekday: (ymd: string) => weekday.format(ymdDate(ymd)),
      // "1 – 30 Sep 2026", "28 Sep – 4 Oct 2026", one day alone when from = to
      range: (from: string, to: string) => {
        const f = shortDay as RangeFormat;
        if (from === to) return f.format(ymdDate(from));
        return f.formatRange
          ? f.formatRange(ymdDate(from), ymdDate(to))
          : `${f.format(ymdDate(from))} – ${f.format(ymdDate(to))}`;
      },
      dateTime: (iso: string) => dateTime.format(new Date(iso)),
    };
  }, [locale, us]);
};

// ── Date ranges ─────────────────────────────────────────────────────────────
// The page shows a FROM–TO range of local days (YYYY-MM-DD, both included).
// A network's analytics endpoint only answers "the last N days up to today", so
// the page asks for enough days to reach FROM and crops what comes back.

export const YMD = 'YYYY-MM-DD';

export interface DayRange {
  from: string;
  to: string;
}

export const todayYmd = () => dayjs().format(YMD);

// a real calendar day written YYYY-MM-DD (2026-02-30 is not)
export const isYmd = (value?: string | null): value is string =>
  !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && dayjs(value).format(YMD) === value;

// days in the range, both ends included
export const rangeLength = ({ from, to }: DayRange) =>
  dayjs(to).diff(dayjs(from), 'day') + 1;

// the last `days` days, today included (the 7/30/90 presets)
export const lastDays = (days: number, today = todayYmd()): DayRange => ({
  from: dayjs(today).subtract(days - 1, 'day').format(YMD),
  to: today,
});

// `date=N` for /analytics/:id so the answer starts at `from` (a range starting
// today is 1 day, the 30-day preset is 30, as before)
export const daysBack = (from: string, today = todayYmd()) =>
  dayjs(today).diff(dayjs(from), 'day') + 1;

// the same number of days right before the range
export const previousRange = (range: DayRange): DayRange => {
  const end = dayjs(range.from).subtract(1, 'day');
  return {
    from: end.subtract(rangeLength(range) - 1, 'day').format(YMD),
    to: end.format(YMD),
  };
};

// Keeps a requested range inside what the view can load: nothing after today,
// nothing before `min` (a network's oldest day), at most `maxDays` long
export const clampRange = (
  range: DayRange,
  maxDays: number,
  min?: string,
  today = todayYmd()
): DayRange => {
  const swapped = range.from > range.to;
  let from = swapped ? range.to : range.from;
  let to = swapped ? range.from : range.to;
  const asked = rangeLength({ from, to });
  if (to > today) to = today;
  if (min && from < min) from = min;
  if (from > to) {
    return lastDays(Math.max(1, Math.min(asked, maxDays)), today);
  }
  if (rangeLength({ from, to }) > maxDays) {
    from = dayjs(to).subtract(maxDays - 1, 'day').format(YMD);
  }
  return { from, to };
};

// What a view can load of the range asked: a network keeps its last
// max(ranges) days, Tidlly's own posts go back OWN_DATA_MAX_DAYS at a time (no
// ranges). `requestDays` is the `date=N` that reaches the range's first day.
// The channel view and the Overview's channel totals both use this, so they
// send the same request (one cache entry) for the same range.
export const dataWindow = (
  requested: DayRange,
  ranges: number[],
  today = todayYmd()
) => {
  const maxDays = ranges.length ? Math.max(...ranges) : OWN_DATA_MAX_DAYS;
  const min = ranges.length ? lastDays(maxDays, today).from : undefined;
  const range = clampRange(requested, maxDays, min, today);
  return { maxDays, min, range, requestDays: daysBack(range.from, today) };
};

// The range in the address bar (?from=YYYY-MM-DD&to=YYYY-MM-DD), so refresh,
// back and shared links keep it; the last 30 days without one
export const useAnalyticsRange = () => {
  const params = useSearchParams();
  const from = params?.get('from');
  const to = params?.get('to');
  const range = useMemo(
    () => (isYmd(from) && isYmd(to) ? { from, to } : lastDays(30)),
    [from, to]
  );
  const setRange = useCallback((next: DayRange) => {
    const query = new URLSearchParams(window.location.search);
    query.set('from', next.from);
    query.set('to', next.to);
    window.history.pushState(null, '', `?${query.toString()}`);
  }, []);
  return [range, setRange] as const;
};

// The channel in the address bar (?channel=ID), like the range: refresh, back
// and shared links keep it; the overview without one. `replace` corrects the
// address (a channel that's gone) without adding a step to back.
export const useAnalyticsChannel = () => {
  const params = useSearchParams();
  const selected = params?.get('channel') || undefined;
  const setSelected = useCallback((id?: string, replace = false) => {
    const query = new URLSearchParams(window.location.search);
    if ((query.get('channel') || undefined) === id) {
      return;
    }
    if (id) {
      query.set('channel', id);
    } else {
      query.delete('channel');
    }
    const search = query.toString();
    const url = search ? `?${search}` : window.location.pathname;
    if (replace) {
      window.history.replaceState(null, '', url);
    } else {
      window.history.pushState(null, '', url);
    }
  }, []);
  return [selected, setSelected] as const;
};

// Networks date points with the server's clock, which can be a day ahead of or
// behind the user's: "today" on the server is within a day of today here
const nearToday = (date: string, today: string) =>
  Math.abs(dayjs(date).diff(dayjs(today), 'day')) <= 1;

// A series some networks send as one total for the whole request instead of
// one point per day (followers, Instagram's likes…): its last point is dated
// today and anything before it is zero (X starts with a 0 at the first day).
// It can't be cut to a range. With 2 days requested ("Yesterday") a single
// point dated yesterday is a daily one, so the date has to be today there.
export const isPeriodTotal = (
  series: AnalyticsSeries,
  requestedDays: number,
  today = todayYmd()
) => {
  const last = series.data[series.data.length - 1];
  if (requestedDays <= 1 || !last) return false;
  const dated =
    requestedDays === 2 ? last.date >= today : nearToday(last.date, today);
  return dated && series.data.slice(0, -1).every((p) => !Number(p.total));
};

// The points of a daily series that fall inside the range; a range ending
// today keeps a point dated tomorrow on a server ahead of the user's clock
export const cropSeries = (
  series: AnalyticsSeries,
  range: DayRange,
  today = todayYmd()
): AnalyticsSeries => {
  const to =
    range.to === today ? dayjs(today).add(1, 'day').format(YMD) : range.to;
  return {
    ...series,
    data: series.data.filter((p) => p.date >= range.from && p.date <= to),
  };
};

// A network series: its total (or average for rates and durations) and its
// points. An average per view skips days without views: a day nobody
// watched reports 0, not a short view.
export const summarise = (series: AnalyticsSeries) => {
  const values = series.data.map((p) => Number(p.total) || 0);
  const counted = series.perView ? values.filter((v) => v !== 0) : values;
  const sum = counted.reduce((a, b) => a + b, 0);
  return {
    values,
    value:
      series.average || series.unit === 'seconds'
        ? sum / (counted.length || 1)
        : sum,
  };
};

type Formatters = ReturnType<typeof useFormatters>;

// A series' value as it reads: a duration, a percentage (0-1 ratios times
// 100) or a count, short ("29.4K") where space is tight
export const formatSeriesValue = (
  series: Pick<AnalyticsSeries, 'average' | 'ratio' | 'unit'>,
  value: number,
  fmt: Formatters,
  compact = false
) =>
  series.unit === 'seconds'
    ? fmt.seconds(value)
    : series.average || series.ratio
    ? fmt.percent(series.ratio ? value * 100 : value)
    : compact
    ? fmt.compact(value)
    : fmt.count(value);

// What a network sent for `requestDays` days, fitted to the range: daily
// series cropped to it. A one-total series covers the whole request up to
// today, so it only matches a range that ends today; the others are listed in
// `totalsOnly` by label. "Today" alone is a 1-day request: nothing to crop.
export const seriesInRange = (
  raw: AnalyticsSeries[],
  requestDays: number,
  range: DayRange,
  today = todayYmd()
) => {
  const series: AnalyticsSeries[] = [];
  const totalsOnly: string[] = [];
  raw.forEach((s) => {
    if (requestDays === 1) {
      series.push(s);
    } else if (!isPeriodTotal(s, requestDays, today)) {
      series.push(cropSeries(s, range, today));
    } else if (range.to === today) {
      series.push(s);
    } else {
      totalsOnly.push(s.label);
    }
  });
  return { series, totalsOnly };
};

export const useAnalyticsRanges = () => {
  const { disableXAnalytics } = useVariables();
  return useCallback(
    (identifier?: string): number[] => {
      if (!identifier || (identifier === 'x' && disableXAnalytics)) {
        return [];
      }
      return ANALYTICS_RANGES[identifier] || [];
    },
    [disableXAnalytics]
  );
};

// Social channels in the calendar's order (type, disabled, identifier)
export const useAnalyticsChannels = () => {
  const { data, isLoading } = useIntegrationList();
  const channels = useMemo(
    () =>
      orderBy(
        ((data || []) as AnalyticsChannel[]).filter((p) => p.type === 'social'),
        ['disabled', 'identifier'],
        ['asc', 'asc']
      ),
    [data]
  );
  return { channels, isLoading };
};

const swrOptions = {
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
  revalidateIfStale: false,
  refreshWhenHidden: false,
  refreshWhenOffline: false,
  shouldRetryOnError: false,
};

// The last answer to an analytics request, kept in this browser for a day,
// per workspace: reopening Analytics shows it at once while the fresh answer
// loads (SWR's fallbackData, revalidated on mount)
const KEPT_PREFIX = 'tdw-an:';
const KEPT_MS = 24 * 60 * 60 * 1000;
// a larger answer (a big agency's posts) is not kept: the page's storage is
// shared with the rest of the app
const KEPT_MAX_LENGTH = 500_000;

const keptName = (orgId: string | undefined, key: string | null) =>
  orgId && key ? `${KEPT_PREFIX}${orgId}:${key}` : null;

// Removes the kept answers: all of them (on logout), or those older than a
// day
export const forgetKeptAnalytics = (expiredOnly = false) => {
  try {
    Object.keys(window.localStorage)
      .filter((k) => k.startsWith(KEPT_PREFIX))
      .forEach((k) => {
        if (expiredOnly) {
          try {
            const at = JSON.parse(window.localStorage.getItem(k) || '{}').at;
            if (Date.now() - at < KEPT_MS) return;
          } catch (e) {
            // unreadable: removed
          }
        }
        window.localStorage.removeItem(k);
      });
  } catch (e) {
    // no storage
  }
};

const writeKept = (name: string | null, data: unknown) => {
  if (!name) return;
  const value = JSON.stringify({ at: Date.now(), data });
  forgetKeptAnalytics(true);
  try {
    if (value.length > KEPT_MAX_LENGTH) {
      window.localStorage.removeItem(name);
      return;
    }
    window.localStorage.setItem(name, value);
  } catch (e) {
    // storage full: drop the kept answers and keep this one
    forgetKeptAnalytics();
    try {
      window.localStorage.setItem(name, value);
    } catch (err) {
      // no storage: nothing is kept
    }
  }
};

// The kept answer for a request, read after mount (the server render has
// none), and only for the request it was kept for
const useKept = <T,>(name: string | null) => {
  const [kept, setKept] = useState<{ name: string | null; data?: T }>({
    name: null,
  });
  useEffect(() => {
    let data: T | undefined;
    try {
      const raw = name ? window.localStorage.getItem(name) : null;
      const parsed = raw ? JSON.parse(raw) : null;
      data = parsed && Date.now() - parsed.at < KEPT_MS ? parsed.data : undefined;
    } catch (e) {
      data = undefined;
    }
    setKept({ name, data });
  }, [name]);
  return kept.name === name ? kept.data : undefined;
};

// The network's numbers for the last `days` days, today included (no channel
// or no days = don't load)
export const useChannelAnalytics = (channelId?: string, days?: number) => {
  const fetch = useFetch();
  const load = useCallback(async (path: string) => {
    const res = await fetch(path);
    if (!res.ok) {
      throw new Error('analytics unavailable');
    }
    return (await res.json()) as AnalyticsSeries[];
  }, []);
  const key = channelId && days ? `/analytics/${channelId}?date=${days}` : null;
  const user = useUser();
  const name = keptName(user?.orgId, key);
  const kept = useKept<AnalyticsSeries[]>(name);
  return useSWR<AnalyticsSeries[]>(key, load, {
    ...swrOptions,
    fallbackData: kept,
    revalidateOnMount: true,
    onSuccess: (data) => writeKept(name, data),
  });
};

// Posts published from Tidlly between two ISO dates (all channels when no channel)
export const usePublishedPosts = (
  channelId: string | undefined,
  from: string,
  to: string,
  enabled = true
) => {
  const fetch = useFetch();
  const load = useCallback(async (path: string) => {
    const res = await fetch(path);
    if (!res.ok) {
      throw new Error('published posts unavailable');
    }
    return (await res.json()) as PublishedSummary;
  }, []);
  const params = new URLSearchParams({
    from,
    to,
    ...(channelId ? { integration: channelId } : {}),
  }).toString();
  const key = enabled ? `/analytics/posts/published?${params}` : null;
  const user = useUser();
  const name = keptName(user?.orgId, key);
  const kept = useKept<PublishedSummary>(name);
  return useSWR<PublishedSummary>(key, load, {
    ...swrOptions,
    fallbackData: kept,
    revalidateOnMount: true,
    onSuccess: (data) => writeKept(name, data),
  });
};

// The channels' own posts on the networks from `days` ago (one channel, or
// every channel that can list them), for the analytics counts and the
// channel's posts list. Read for a 30, 90 or 365-day window at most once a day
// on the server.
export const useChannelPosts = (
  days: number,
  channelId: string | undefined,
  enabled = true
) => {
  const fetch = useFetch();
  const load = useCallback(async (path: string) => {
    const res = await fetch(path);
    if (!res.ok) {
      throw new Error('channel posts unavailable');
    }
    return (await res.json()) as ChannelPostsSummary;
  }, []);
  const params = new URLSearchParams({
    days: String(days),
    ...(channelId ? { integration: channelId } : {}),
  }).toString();
  const key = enabled ? `/analytics/channel-posts?${params}` : null;
  const user = useUser();
  const name = keptName(user?.orgId, key);
  const kept = useKept<ChannelPostsSummary>(name);
  return useSWR<ChannelPostsSummary>(key, load, {
    ...swrOptions,
    fallbackData: kept,
    revalidateOnMount: true,
    onSuccess: (data) => writeKept(name, data),
  });
};

// One post's detail for its panel, kept six hours on the server. A failed
// read is an error (not kept as data), asked again with the panel's retry
export const usePostInsights = (
  channelId: string | undefined,
  postId: string | undefined
) => {
  const fetch = useFetch();
  const load = useCallback(async (path: string) => {
    const res = await fetch(path);
    const data = res.ok ? ((await res.json()) as PostInsightsData) : undefined;
    if (!data || data.failed) {
      throw new Error('post insights unavailable');
    }
    return data;
  }, []);
  const params =
    channelId && postId
      ? new URLSearchParams({ integration: channelId, post: postId }).toString()
      : '';
  return useSWR<PostInsightsData>(
    params ? `/analytics/channel-posts/insights?${params}` : null,
    load,
    swrOptions
  );
};

// "Reconnect" sends the user through the network's OAuth again (same request
// as upstream's analytics and calendar)
export const useReconnectChannel = () => {
  const fetch = useFetch();
  return useCallback(
    async (channel: AnalyticsChannel) => {
      const { url, callback } = await (
        await fetch(
          `/integrations/social/${channel.identifier}?refresh=${channel.internalId}`,
          { method: 'GET' }
        )
      ).json();
      rememberConnectCallback(callback);
      window.location.href = url;
    },
    [fetch]
  );
};
