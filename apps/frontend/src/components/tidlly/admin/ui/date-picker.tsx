'use client';

import React, { FC, useState } from 'react';
import { Icon } from '@gitroom/frontend/components/tidlly/ui';
import { cn } from './cn';
import { Popover, PopoverContent, PopoverTrigger } from './menus';

// Days are YYYY-MM-DD strings; the maths runs in UTC so a day never shifts.
const parse = (day: string) => new Date(day + 'T00:00:00Z');
const format = (d: Date) => d.toISOString().slice(0, 10);
const WEEK = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

const shown = (day: string) =>
  parse(day).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

// the browser's own calendar day
const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// A date field: the chosen day on a button, a month grid in a popover. The
// console's only date input: never a native <input type="date">. An empty
// value shows `placeholder`; `clearable` adds a Clear button for optional dates.
export const DatePicker: FC<{
  value: string;
  onChange: (day: string) => void;
  label: string;
  min?: string;
  max?: string;
  today?: string;
  placeholder?: string;
  clearable?: boolean;
  id?: string;
  className?: string;
}> = ({ value, onChange, label, min, max, today = localToday(), placeholder = 'Pick a date', clearable, id, className }) => {
  const [open, setOpen] = useState(false);
  // the first day of the month on screen
  const [month, setMonth] = useState((value || today).slice(0, 7) + '-01');

  const first = parse(month);
  // Monday-first offset of the 1st
  const lead = (first.getUTCDay() + 6) % 7;
  const count = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const days = Array.from({ length: count }, (_, i) => month.slice(0, 8) + String(i + 1).padStart(2, '0'));
  const move = (by: number) => setMonth(format(new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + by, 1))));
  const off = (day: string) => (!!min && day < min) || (!!max && day > max);
  const prevOff = !!min && month <= min.slice(0, 7) + '-01';
  const nextOff = !!max && month >= max.slice(0, 7) + '-01';
  const nav =
    'grid size-[28px] place-items-center rounded-[6px] text-adm-muted-foreground outline-none transition-colors hover:bg-adm-accent hover:text-adm-foreground focus-visible:ring-2 focus-visible:ring-adm-ring/40 disabled:pointer-events-none disabled:opacity-40';

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        // open on the chosen day's month
        if (next) setMonth((value || today).slice(0, 7) + '-01');
        setOpen(next);
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          id={id}
          aria-label={`${label}: ${value ? shown(value) : placeholder}`}
          className={cn(
            'inline-flex h-[32px] items-center gap-[8px] rounded-[6px] border border-adm-border bg-adm-card px-[10px] text-[13px] tabular-nums text-adm-foreground outline-none transition-colors hover:bg-adm-muted/60 focus-visible:border-adm-ring focus-visible:ring-2 focus-visible:ring-adm-ring/30 data-[state=open]:border-adm-ring',
            className
          )}
        >
          <Icon name="calendar" size={14} className="shrink-0 text-adm-muted-foreground" />
          {value ? <bdi>{shown(value)}</bdi> : <span className="text-adm-muted-foreground">{placeholder}</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-[12px]">
        <div className="grid gap-[8px]" dir="ltr">
          <div className="flex items-center justify-between">
            <button type="button" className={nav} aria-label="Previous month" disabled={prevOff} onClick={() => move(-1)}>
              <Icon name="chevron-left" size={16} />
            </button>
            <span className="text-[13px] font-medium" aria-live="polite">
              {first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })}
            </span>
            <button type="button" className={nav} aria-label="Next month" disabled={nextOff} onClick={() => move(1)}>
              <Icon name="chevron-right" size={16} />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-[2px]" role="group" aria-label={label}>
            {WEEK.map((d) => (
              <span key={d} className="grid h-[24px] w-[32px] place-items-center text-[11px] text-adm-muted-foreground" aria-hidden="true">
                {d}
              </span>
            ))}
            {Array.from({ length: lead }, (_, i) => (
              <span key={'lead' + i} />
            ))}
            {days.map((day) => (
              <button
                key={day}
                type="button"
                disabled={off(day)}
                aria-label={shown(day)}
                aria-pressed={day === value}
                className={cn(
                  'grid size-[32px] place-items-center rounded-[6px] text-[13px] tabular-nums outline-none transition-colors focus-visible:ring-2 focus-visible:ring-adm-ring/40 disabled:pointer-events-none disabled:opacity-30',
                  day === value
                    ? 'bg-adm-primary font-medium text-adm-primary-foreground'
                    : cn('hover:bg-adm-accent', day === today && 'font-semibold underline underline-offset-4')
                )}
                onClick={() => {
                  onChange(day);
                  setOpen(false);
                }}
              >
                {Number(day.slice(8))}
              </button>
            ))}
          </div>
          {clearable && value ? (
            <button
              type="button"
              className="justify-self-start rounded-[6px] px-[8px] py-[4px] text-[12px] font-medium text-adm-muted-foreground outline-none transition-colors hover:bg-adm-accent hover:text-adm-foreground focus-visible:ring-2 focus-visible:ring-adm-ring/40"
              onClick={() => {
                onChange('');
                setOpen(false);
              }}
            >
              Clear
            </button>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  );
};
