'use client';

// Invite & earn → the activity card: the link's last 30 days from
// GET /partners/activity. Three totals (clicks, sign-ups, paying friends)
// pick the series; the chart is an inline SVG area in Nile, like the
// analytics tiles' sparkline (analytics.parts.tsx), with a hover guide that
// shows the day. Time runs left to right in Arabic too (the chart sets
// `direction: ltr` in CSS: global.scss turns a dir="ltr" attribute back to
// rtl). With no activity (or an API without the endpoint) the app's empty
// state (TadweenEmptyState).
// Styles: app/tadween/referral.scss.
import React, { FC, useId, useState } from 'react';
import dayjs from 'dayjs';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { cx, Skeleton } from '@gitroom/frontend/components/tadween/ui';
import { TadweenEmptyState } from '@gitroom/frontend/components/tadween/empty.state';
import {
  PartnerActivityDay,
  usePartnerActivity,
} from '@gitroom/frontend/components/tadween/referral/partners.api';

type Metric = 'clicks' | 'signups' | 'paying';
const METRICS: Metric[] = ['clicks', 'signups', 'paying'];

// the SVG's own units; it stretches to the card (preserveAspectRatio none)
const W = 100;
const H = 100;
const TOP = 8;

const ActivityChart: FC<{
  days: PartnerActivityDay[];
  metric: Metric;
  label: string;
}> = ({ days, metric, label }) => {
  const gradient = `tdw-ref-area-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const [hover, setHover] = useState<number | null>(null);
  const values = days.map((d) => d[metric]);
  const max = Math.max(1, ...values);
  const x = (i: number) => (days.length > 1 ? (i / (days.length - 1)) * W : W / 2);
  const y = (v: number) => H - (v / max) * (H - TOP);
  const line = values
    .map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(2)} ${y(v).toFixed(2)}`)
    .join(' ');
  const area = `${line} L${W} ${H} L0 ${H} Z`;
  const date = (d: string) => dayjs(d).format('D MMM');
  const ticks = [0, Math.floor((days.length - 1) / 2), days.length - 1];
  const active = hover === null ? null : days[hover];

  return (
    <div className="tdw-ref-chart">
      <div className="tdw-ref-chart-plot" role="img" aria-label={label}>
        <span className="tdw-ref-chart-max tdw-ref-num">{max.toLocaleString('en-US')}</span>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="currentColor" stopOpacity="0.22" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>
          <line className="tdw-ref-chart-grid" x1="0" x2={W} y1={TOP} y2={TOP} />
          <line className="tdw-ref-chart-grid" x1="0" x2={W} y1={(H + TOP) / 2} y2={(H + TOP) / 2} />
          <path d={area} fill={`url(#${gradient})`} />
          <path className="tdw-ref-chart-line" d={line} />
        </svg>
        {active && hover !== null ? (
          <>
            <span className="tdw-ref-chart-guide" style={{ insetInlineStart: `${x(hover)}%` }} />
            <span
              className="tdw-ref-chart-dot"
              style={{ insetInlineStart: `${x(hover)}%`, top: `${y(values[hover])}%` }}
            />
            <span
              className={cx('tdw-ref-chart-tip', hover > days.length / 2 && 'is-end')}
              style={{ insetInlineStart: `${x(hover)}%` }}
            >
              <span className="tdw-ref-chart-tip-date">{date(active.date)}</span>
              <span className="tdw-ref-chart-tip-value">{values[hover].toLocaleString('en-US')}</span>
            </span>
          </>
        ) : null}
        <div className="tdw-ref-chart-hits" onPointerLeave={() => setHover(null)}>
          {days.map((d, i) => (
            <span key={d.date} onPointerEnter={() => setHover(i)} />
          ))}
        </div>
      </div>
      <div className="tdw-ref-chart-axis tdw-ref-num" aria-hidden="true">
        {ticks.map((i) => (
          <span key={i}>{days[i] ? date(days[i].date) : ''}</span>
        ))}
      </div>
    </div>
  );
};

export const InviteActivity: FC = () => {
  const t = useT();
  const { data, isLoading } = usePartnerActivity();
  const [metric, setMetric] = useState<Metric>('clicks');
  const days = data?.days || [];
  const totals = METRICS.reduce(
    (acc, m) => ({ ...acc, [m]: days.reduce((sum, d) => sum + (d[m] || 0), 0) }),
    {} as Record<Metric, number>
  );
  const empty = !METRICS.some((m) => totals[m] > 0);
  const labels: Record<Metric, string> = {
    clicks: t('tdw_ref_metric_clicks', 'Clicks'),
    signups: t('tdw_ref_metric_signups', 'Sign-ups'),
    paying: t('tdw_ref_metric_paying', 'Paying friends'),
  };

  return (
    <section className="tdw-ref-panel tdw-ref-activity" aria-labelledby="tdw-ref-activity-title">
      <header className="tdw-ref-activity-head">
        <h3 id="tdw-ref-activity-title" className="tdw-ref-panel-title">
          {t('tdw_ref_activity_title', 'Activity')}
        </h3>
        <span className="tdw-ref-muted">{t('tdw_ref_activity_range', 'Last 30 days')}</span>
      </header>
      {isLoading ? (
        <Skeleton height={176} radius={12} />
      ) : empty ? (
        <TadweenEmptyState
          size="sm"
          icon="chart"
          title={t('tdw_ref_activity_empty', 'No activity yet')}
          body={t('tdw_ref_activity_empty_body', 'Clicks and sign-ups from your link will show here.')}
        />
      ) : (
        <>
          <div className="tdw-ref-metrics" role="group" aria-label={t('tdw_ref_activity_title', 'Activity')}>
            {METRICS.map((m) => (
              <button
                key={m}
                type="button"
                className={cx('tdw-ref-metric', metric === m && 'is-active')}
                aria-pressed={metric === m}
                onClick={() => setMetric(m)}
              >
                <span className="tdw-ref-metric-label">{labels[m]}</span>
                <span className="tdw-ref-metric-value tdw-ref-num">{totals[m].toLocaleString('en-US')}</span>
              </button>
            ))}
          </div>
          <ActivityChart
            days={days}
            metric={metric}
            label={t('tdw_ref_activity_chart', '{{metric}} in the last 30 days', { metric: labels[metric] })}
          />
        </>
      )}
    </section>
  );
};
