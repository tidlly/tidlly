'use client';

// The period switch of the Overview and Usage stats: a few presets and a
// custom from/to. Days are YYYY-MM-DD, in the browser's own calendar.
import React, { ReactNode, useState } from 'react';
import { Button, SegmentedControl } from './ui';
import { DatePicker } from './ui/date-picker';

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

export type Preset = 'today' | '7' | '30' | 'month' | 'custom';
export type Range = { from: string; to: string };

const PRESETS: { value: Preset; label: ReactNode }[] = [
  { value: 'today', label: 'Today' },
  { value: '7', label: <bdi>7 days</bdi> },
  { value: '30', label: <bdi>30 days</bdi> },
  { value: 'month', label: 'This month' },
  { value: 'custom', label: 'Custom' },
];

const presetRange = (preset: Preset): Range => ({
  // today counts as one of the 7 or 30 days
  from: preset === 'today' ? daysAgo(0) : preset === '7' ? daysAgo(6) : preset === 'month' ? startOfMonth() : daysAgo(29),
  to: daysAgo(0),
});

// a YYYY-MM-DD day as written, whatever the browser's time zone
const date = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

const shift = (day: string, days: number) => {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

// The same number of days, ending the day before `from`.
export const previousRange = ({ from, to }: Range): Range => {
  const length = Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1;
  return { from: shift(from, -length), to: shift(from, -1) };
};

export const usePeriod = (initial: Preset = '30') => {
  const [preset, setPreset] = useState<Preset>(initial);
  const [range, setRange] = useState(presetRange(initial));
  const [from, setFrom] = useState(range.from);
  const [to, setTo] = useState(range.to);

  const choose = (next: Preset) => {
    setPreset(next);
    if (next === 'custom') {
      setFrom(range.from);
      setTo(range.to);
      return;
    }
    setRange(presetRange(next));
  };

  // "in the last 30 days", "today", "from 1 Dec 2026 to 25 Dec 2026"
  const phrase =
    preset === 'today'
      ? 'today'
      : preset === '7'
        ? 'in the last 7 days'
        : preset === '30'
          ? 'in the last 30 days'
          : preset === 'month'
            ? 'this month'
            : range.from === range.to
              ? `on ${date(range.from)}`
              : `from ${date(range.from)} to ${date(range.to)}`;

  return { preset, range, from, to, setFrom, setTo, setRange, choose, phrase };
};

export const PeriodBar = ({ period }: { period: ReturnType<typeof usePeriod> }) => {
  const { preset, range, from, to } = period;
  const invalid = !from || !to || from > to;
  return (
    <div className="flex flex-wrap items-center gap-x-[16px] gap-y-[10px]">
      <SegmentedControl label="Period" options={PRESETS} value={preset} onChange={period.choose} />
      {preset === 'custom' ? (
        <form
          className="flex flex-wrap items-center gap-[8px]"
          onSubmit={(e) => {
            e.preventDefault();
            if (!invalid) period.setRange({ from, to });
          }}
        >
          <DatePicker label="From" value={from} max={to} today={daysAgo(0)} onChange={period.setFrom} />
          <span className="text-adm-muted-foreground">to</span>
          <DatePicker label="To" value={to} min={from} max={daysAgo(0)} today={daysAgo(0)} onChange={period.setTo} />
          <Button type="submit" disabled={invalid || (from === range.from && to === range.to)}>
            Apply
          </Button>
        </form>
      ) : null}
      <span className="time ms-auto text-[13px] text-adm-muted-foreground">
        {range.from === range.to ? date(range.from) : `${date(range.from)} to ${date(range.to)}`}
      </span>
    </div>
  );
};
