'use client';

import {
  FC,
  KeyboardEvent,
  ReactNode,
  RefObject,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import dayjs from 'dayjs';
import {
  AnimatePresence,
  MotionValue,
  Transition,
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  usePresence,
  usePresenceData,
  useTransform,
  useVelocity,
} from 'motion/react';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import {
  Button,
  Icon,
  Popover,
  TidllyScope,
  cx,
} from '@gitroom/frontend/components/tidlly/ui';
import {
  TidllySheet,
  TidllySheetButton,
  usePhoneLayout,
} from '@gitroom/frontend/components/tidlly/sheet/tidlly.sheet';
import {
  DayRange,
  YMD,
  isYmd,
  lastDays,
  rangeLength,
  todayYmd,
  useFormatters,
} from './analytics.hooks';
import {
  ReduceMotion,
  SPRING,
  SwapText,
  useReduceMotion,
  useRtl,
} from './analytics.motion';

// FROM–TO range picker of the analytics page: quick ranges, a two-month
// calendar (one month in the phone sheet), typed dates, Apply / Cancel.
// Range styles: app/tidlly/analytics.scss (.tdw-an-rp-*).
//
// The range is drawn by two springs, `low` and `high`, measured in days. Every
// week row draws the part of [low, high] that falls on it and two knobs sit on
// the ends, so one mechanism covers the band growing across rows, the preview
// while the pointer looks for the last day, the presets and whatever month is
// on show. The months slide in from the side they come from; insets are
// logical, so right to left mirrors without extra code.

type Formatters = ReturnType<typeof useFormatters>;

interface Draft {
  from: string | null;
  to: string | null;
}

// what a day can be picked for: nothing after today, nothing before `min`
interface Limits {
  min?: string;
  max: string;
  // the longest range the view can load
  maxDays: number;
  // why a day before `min` can't be picked
  minReason?: string;
}

const outOfBounds = (day: string, limits: Limits) =>
  day > limits.max || (!!limits.min && day < limits.min);

// A calendar day as a whole number (days since 1970-01-01), the unit the band's
// springs move in. Date.UTC only does the calendar arithmetic; no time zone.
const dayNumber = (ymd: string) => {
  const [y, m, d] = ymd.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 864e5);
};

// six week rows in every month, so the calendar never changes height
const ROWS = 6;
const pct = (columns: number) => `${((columns / 7) * 100).toFixed(3)}%`;

/* Band: the part of the range on one week row. Rounded like the knobs where
   the range starts or ends on this row, nearly square where it carries on. */
const Band: FC<{
  low: MotionValue<number>;
  high: MotionValue<number>;
  // the row's first day, and its first and last columns inside the month
  rowStart: number;
  first: number;
  last: number;
}> = ({ low, high, rowStart, first, last }) => {
  const shape = useTransform(() => {
    // the ends' centres, in columns from the row's start
    const start = low.get() + 0.5 - rowStart;
    const end = high.get() + 0.5 - rowStart;
    const startsHere = start > first;
    const endsHere = end < last + 1;
    return {
      shown: high.get() - low.get() > 0.02 && end > first && start < last + 1,
      start: startsHere
        ? `max(${pct(first)}, calc(${pct(start)} - var(--an-rp-knob-r)))`
        : pct(first),
      end: endsHere
        ? `max(${pct(6 - last)}, calc(${pct(7 - end)} - var(--an-rp-knob-r)))`
        : pct(6 - last),
      startRadius: startsHere ? 'var(--an-rp-knob-r)' : '6px',
      endRadius: endsHere ? 'var(--an-rp-knob-r)' : '6px',
    };
  });
  const opacity = useTransform(shape, (s) => (s.shown ? 1 : 0));
  const insetInlineStart = useTransform(shape, (s) => s.start);
  const insetInlineEnd = useTransform(shape, (s) => s.end);
  const startRadius = useTransform(shape, (s) => s.startRadius);
  const endRadius = useTransform(shape, (s) => s.endRadius);
  return (
    <motion.span
      className="tdw-an-rp-band"
      aria-hidden="true"
      style={{
        opacity,
        insetInlineStart,
        insetInlineEnd,
        borderStartStartRadius: startRadius,
        borderEndStartRadius: startRadius,
        borderStartEndRadius: endRadius,
        borderEndEndRadius: endRadius,
      }}
    />
  );
};

/* Knob: the filled circle on one end of the range. It follows its spring
   along the rows, and is a ring while it follows the pointer. */
const Knob: FC<{
  value: MotionValue<number>;
  // the grid's first cell, and the month's first and last days
  gridStart: number;
  first: number;
  last: number;
  ring: boolean;
  hidden: boolean;
}> = ({ value, gridStart, first, last, ring, hidden }) => {
  const place = useTransform(value, (v) => {
    const at = v + 0.5 - gridStart;
    const row = Math.floor(at / 7);
    const day = Math.round(v);
    return { row, column: at - row * 7, shown: day >= first && day <= last };
  });
  const top = useTransform(
    place,
    (p) => `calc(${p.row} * var(--an-rp-row) + var(--an-rp-inset))`
  );
  const insetInlineStart = useTransform(place, (p) => pct(p.column));
  const opacity = useTransform(place, (p) => (p.shown ? 1 : 0));
  return (
    <motion.span
      className={cx('tdw-an-rp-knob', ring && 'is-ring')}
      aria-hidden="true"
      style={{ top, insetInlineStart, opacity: hidden ? 0 : opacity }}
    />
  );
};

/* MonthGrid: one month of days; picks, previews and shows the range */
const MonthGrid: FC<{
  month: string;
  draft: Draft;
  focus: string;
  limits: Limits;
  fmt: Formatters;
  low: MotionValue<number>;
  high: MotionValue<number>;
  // the end that follows the pointer while the last day is being picked
  ring: 'low' | 'high' | null;
  onPick: (day: string) => void;
  onHover: (day: string | null) => void;
  onKey: (e: KeyboardEvent<HTMLElement>) => void;
}> = ({ month, draft, focus, limits, fmt, low, high, ring, onPick, onHover, onKey }) => {
  const t = useT();
  const gridRef = useRef<HTMLDivElement>(null);
  const firstDay = dayjs(month).startOf('month');
  const first = dayNumber(firstDay.format(YMD));
  const last = first + firstDay.daysInMonth() - 1;
  const gridStart = first - ((firstDay.day() - fmt.weekStart + 7) % 7);
  const today = todayYmd();
  const hasRange = !!draft.from;
  const selected = draft.from
    ? [draft.from, draft.to || draft.from].sort()
    : null;

  // the days under the knobs read white on the fill, wherever the springs are
  const paintEnds = () => {
    const grid = gridRef.current;
    if (!grid) return;
    const ends: number[] = [];
    if (hasRange && ring !== 'low') ends.push(Math.round(low.get()));
    if (hasRange && ring !== 'high') ends.push(Math.round(high.get()));
    grid.querySelectorAll<HTMLElement>('[data-end]').forEach((el) => {
      if (!ends.includes(Number(el.dataset.n))) el.removeAttribute('data-end');
    });
    ends.forEach((n) =>
      grid.querySelector(`[data-n="${n}"]`)?.setAttribute('data-end', '')
    );
  };
  useMotionValueEvent(low, 'change', paintEnds);
  useMotionValueEvent(high, 'change', paintEnds);
  useLayoutEffect(paintEnds);

  return (
    <div
      ref={gridRef}
      className="tdw-an-rp-grid"
      role="grid"
      aria-multiselectable="true"
      aria-label={fmt.month(month)}
      onKeyDown={onKey}
    >
      {Array.from({ length: ROWS }, (_, r) => {
        const rowStart = gridStart + r * 7;
        const from = Math.max(0, first - rowStart);
        const to = Math.min(6, last - rowStart);
        if (from > to) {
          return <div key={r} className="tdw-an-rp-week" aria-hidden="true" />;
        }
        return (
          <div key={r} className="tdw-an-rp-week" role="row">
            <Band low={low} high={high} rowStart={rowStart} first={from} last={to} />
            {Array.from({ length: 7 }, (_, c) => {
              const n = rowStart + c;
              if (n < first || n > last) {
                return <span key={c} role="gridcell" />;
              }
              const day = firstDay.add(n - first, 'day').format(YMD);
              const off = outOfBounds(day, limits);
              return (
                <button
                  key={c}
                  type="button"
                  role="gridcell"
                  data-day={day}
                  data-n={n}
                  tabIndex={day === focus ? 0 : -1}
                  aria-selected={!!selected && day >= selected[0] && day <= selected[1]}
                  aria-disabled={off || undefined}
                  aria-current={day === today ? 'date' : undefined}
                  aria-label={fmt.fullDay(day)}
                  title={
                    off
                      ? day > limits.max
                        ? t('tdw_an_rp_future', 'No numbers for days that haven’t happened yet')
                        : limits.minReason
                      : undefined
                  }
                  data-today={day === today || undefined}
                  className="tdw-an-rp-day"
                  onClick={() => !off && onPick(day)}
                  onPointerEnter={(e) => !off && e.pointerType !== 'touch' && onHover(day)}
                >
                  <span className="tdw-an-rp-num">{n - first + 1}</span>
                </button>
              );
            })}
          </div>
        );
      })}
      <Knob value={low} gridStart={gridStart} first={first} last={last} ring={ring === 'low'} hidden={!hasRange} />
      <Knob value={high} gridStart={gridStart} first={first} last={last} ring={ring === 'high'} hidden={!hasRange} />
    </div>
  );
};

/* MonthsPane: the months on show. A new pane slides in from the side it comes
   from (later months from the end side) while the old one leaves the other
   way, with a little blur from its own speed. Reduced motion crossfades. */
const MonthsPane: FC<{ enterFrom: number; children: ReactNode }> = ({
  enterFrom,
  children,
}) => {
  const [present, safeToRemove] = usePresence();
  // the direction of the move that replaced this pane, read when it starts
  // leaving and kept, so a quick move back the other way doesn't pull it
  // through the middle; AnimatePresence hands a new safeToRemove each render
  const moved = (usePresenceData() as number | undefined) || 1;
  const latest = useRef({ moved, safeToRemove });
  useEffect(() => {
    latest.current = { moved, safeToRemove };
  });
  const reduce = useReduceMotion();
  const rtl = useRtl();
  const shift = useMotionValue(enterFrom);
  useEffect(() => {
    const controls = present
      ? animate(shift, 0, SPRING.soft)
      : animate(shift, -latest.current.moved, {
          ...SPRING.soft,
          onComplete: () => latest.current.safeToRemove?.(),
        });
    return () => controls.stop();
  }, [present, shift]);
  const speed = useVelocity(shift);
  const transform = useTransform(shift, (s) =>
    reduce ? 'none' : `translateX(${(s * 60 * (rtl ? -1 : 1)).toFixed(2)}%)`
  );
  const opacity = useTransform(shift, (s) => Math.max(0, 1 - Math.abs(s)));
  const filter = useTransform(speed, (v) => {
    const blur = reduce ? 0 : Math.min(Math.abs(v) * 0.6, 2.5);
    return blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : 'none';
  });
  return (
    <motion.div
      className="tdw-an-rp-pane"
      data-present={present || undefined}
      inert={!present}
      style={{ transform, opacity, filter }}
    >
      {children}
    </motion.div>
  );
};

/* QuickHighlight: the fill behind the quick range that matches, gliding from
   the one before; a label turns white while the fill is under it */
interface QuickBox {
  el: HTMLElement;
  x: number;
  y: number;
  w: number;
  h: number;
}
const lightUnder = (
  boxes: QuickBox[],
  fill: Record<'x' | 'y' | 'width' | 'height' | 'opacity', MotionValue<number>>
) => {
  const midX = fill.x.get() + fill.width.get() / 2;
  const midY = fill.y.get() + fill.height.get() / 2;
  const lit = fill.opacity.get() > 0.5;
  boxes.forEach((b) =>
    b.el.toggleAttribute(
      'data-lit',
      lit && Math.abs(midX - b.x - b.w / 2) < b.w / 2 && Math.abs(midY - b.y - b.h / 2) < b.h / 2
    )
  );
};

const useQuickHighlight = (
  listRef: RefObject<HTMLDivElement | null>,
  activeKey: string | null,
  reduce: boolean
) => {
  const boxes = useRef<QuickBox[]>([]);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const width = useMotionValue(0);
  const height = useMotionValue(0);
  const opacity = useMotionValue(0);
  const [fill] = useState(() => ({ x, y, width, height, opacity }));
  const light = () => lightUnder(boxes.current, fill);
  useMotionValueEvent(x, 'change', light);
  useMotionValueEvent(y, 'change', light);
  useMotionValueEvent(opacity, 'change', light);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const place = (instant: boolean) => {
      boxes.current = Array.from(list.querySelectorAll<HTMLElement>('[data-quick]')).map(
        (el) => ({ el, x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight })
      );
      const target = boxes.current.find((b) => b.el.dataset.quick === activeKey);
      const go = (value: MotionValue<number>, to: number, spring: Transition) =>
        instant || reduce ? value.jump(to) : animate(value, to, spring);
      if (!target) {
        go(fill.opacity, 0, SPRING.fade);
      } else {
        // nothing to glide from: it appears in place
        const fresh = instant || fill.opacity.get() < 0.05;
        fill.width.jump(target.w);
        fill.height.jump(target.h);
        if (fresh) {
          fill.x.jump(target.x);
          fill.y.jump(target.y);
        } else {
          go(fill.x, target.x, SPRING.highlight);
          go(fill.y, target.y, SPRING.highlight);
        }
        go(fill.opacity, 1, SPRING.fade);
      }
      lightUnder(boxes.current, fill);
    };
    place(false);
    // the list changing size (a resize) re-measures, without a glide
    let size = `${list.offsetWidth}x${list.offsetHeight}`;
    const observer = new ResizeObserver(() => {
      const next = `${list.offsetWidth}x${list.offsetHeight}`;
      if (next !== size) {
        size = next;
        place(true);
      }
    });
    observer.observe(list);
    return () => observer.disconnect();
  }, [listRef, activeKey, reduce, fill]);

  return fill;
};

/* DateInput: a typed YYYY-MM-DD day, applied when it's a real day in bounds */
const DateInput: FC<{
  label: string;
  value: string | null;
  limits: Limits;
  onChange: (day: string) => void;
}> = ({ label, value, limits, onChange }) => {
  const id = useId();
  const [text, setText] = useState(value || '');
  useEffect(() => setText(value || ''), [value]);
  const invalid = !!text && (!isYmd(text) || outOfBounds(text, limits));
  const commit = () => {
    if (text && isYmd(text) && !outOfBounds(text, limits) && text !== value) {
      onChange(text);
    }
  };
  return (
    <label className="tdw-an-rp-field" htmlFor={id}>
      <span className="tdw-an-rp-field-label">{label}</span>
      <input
        id={id}
        className="pz-input tdw-an-rp-input"
        dir="ltr"
        inputMode="numeric"
        placeholder="YYYY-MM-DD"
        autoComplete="off"
        maxLength={10}
        value={text}
        aria-invalid={invalid || undefined}
        onChange={(e) => setText(e.target.value.trim())}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            commit();
          }
        }}
      />
    </label>
  );
};

/* RangePanel: quick ranges, calendar, typed dates and the footer */
const RangePanel: FC<{
  value: DayRange;
  presets: number[];
  limits: Limits;
  months: 1 | 2;
  onApply: (range: DayRange) => void;
  onCancel?: () => void;
  // the phone sheet applies from its own button
  onDraft?: (range: DayRange | null) => void;
}> = ({ value, presets, limits, months, onApply, onCancel, onDraft }) => {
  const t = useT();
  const fmt = useFormatters();
  const reduce = useReduceMotion();
  const [draft, setDraft] = useState<Draft>(value);
  const [hover, setHover] = useState<string | null>(null);
  const [focus, setFocus] = useState(value.to);
  // the last month shown (with two months, the one before it shows too), and
  // which way the calendar last moved
  const [view, setViewState] = useState(() => ({
    month: dayjs(value.to).startOf('month').format(YMD),
    dir: 0,
  }));
  const gridsRef = useRef<HTMLDivElement>(null);
  const quickRef = useRef<HTMLDivElement>(null);

  const setView = (month: string) =>
    setViewState((v) =>
      v.month === month ? v : { month, dir: month > v.month ? 1 : -1 }
    );

  const visible = Array.from({ length: months }, (_, i) =>
    dayjs(view.month).subtract(months - 1 - i, 'month').format(YMD)
  );

  const show = (day: string) => {
    const m = dayjs(day).startOf('month');
    const firstShown = dayjs(visible[0]);
    const lastShown = dayjs(visible[visible.length - 1]);
    if (m.isBefore(firstShown)) setView(m.add(months - 1, 'month').format(YMD));
    else if (m.isAfter(lastShown)) setView(m.format(YMD));
  };

  const complete: DayRange | null = draft.from
    ? { from: draft.from, to: draft.to || draft.from }
    : null;
  const tooLong = !!complete && rangeLength(complete) > limits.maxDays;

  useEffect(() => {
    onDraft?.(complete && !tooLong ? complete : null);
  }, [complete?.from, complete?.to, tooLong]);

  // ── The band's springs ──────────────────────────────────────────────────
  // while the last day isn't picked yet, the day under the pointer (or the
  // focus) previews it
  const picking = !!draft.from && !draft.to;
  const end = picking && hover ? hover : draft.to || draft.from;
  const [lowDay, highDay] =
    draft.from && end ? [draft.from, end].sort() : [value.from, value.to];
  const lowN = dayNumber(lowDay);
  const highN = dayNumber(highDay);
  const low = useMotionValue(lowN);
  const high = useMotionValue(highN);
  // a click settles the band, the pointer leads it, a preset glides it
  const springRef = useRef<Transition>(SPRING.settle);
  useEffect(() => {
    if (reduce) {
      low.jump(lowN);
      high.jump(highN);
      return;
    }
    animate(low, lowN, springRef.current);
    animate(high, highN, springRef.current);
  }, [lowN, highN, reduce, low, high]);
  const ring =
    picking && hover && hover !== draft.from
      ? hover < draft.from!
        ? 'low'
        : 'high'
      : null;

  const pick = (day: string) => {
    springRef.current = SPRING.settle;
    setFocus(day);
    setHover(null);
    if (!draft.from || draft.to) {
      // the first click: the band gathers into that day
      setDraft({ from: day, to: null });
      return;
    }
    setDraft(day < draft.from ? { from: day, to: draft.from } : { from: draft.from, to: day });
  };

  const preview = (day: string | null) => {
    if (!picking || day === hover) return;
    springRef.current = SPRING.lead;
    setHover(day);
  };

  const setRange = (range: DayRange) => {
    springRef.current = SPRING.soft;
    setHover(null);
    setDraft(range);
    setFocus(range.to);
    // a range over several months shows the month it ends in
    setView(dayjs(range.to).startOf('month').format(YMD));
  };

  // the day Tab lands on: the focused one, or the first pickable day shown
  // once the month arrows moved away from it
  const clampDay = (day: string) =>
    limits.min && day < limits.min
      ? limits.min
      : day > limits.max
      ? limits.max
      : day;
  const focusShown = visible.some((m) => dayjs(m).isSame(focus, 'month'));
  const tabDay = focusShown ? focus : clampDay(visible[0]);

  // arrows move between days (mirrored in RTL), Home / End to the week's
  // ends, Page Up / Down to the same day a month away; never past the days
  // that can be picked
  const onKey = (e: KeyboardEvent<HTMLElement>) => {
    const rtl = getComputedStyle(e.currentTarget).direction === 'rtl';
    const from = dayjs(tabDay);
    const offset = (from.day() - fmt.weekStart + 7) % 7;
    const moves: Record<string, () => dayjs.Dayjs> = {
      ArrowLeft: () => from.add(rtl ? 1 : -1, 'day'),
      ArrowRight: () => from.add(rtl ? -1 : 1, 'day'),
      ArrowUp: () => from.subtract(7, 'day'),
      ArrowDown: () => from.add(7, 'day'),
      Home: () => from.subtract(offset, 'day'),
      End: () => from.add(6 - offset, 'day'),
      PageUp: () => from.subtract(1, 'month'),
      PageDown: () => from.add(1, 'month'),
    };
    const move = moves[e.key];
    if (!move) return;
    e.preventDefault();
    const next = clampDay(move().format(YMD));
    setFocus(next);
    show(next);
    preview(next);
    requestAnimationFrame(() =>
      gridsRef.current
        ?.querySelector<HTMLElement>(`[data-present] [data-day="${next}"]`)
        ?.focus()
    );
  };

  const today = limits.max;
  const startOfMonth = dayjs(today).startOf('month');
  const quick = [
    { key: 'today', label: t('today', 'Today'), range: { from: today, to: today } },
    {
      key: 'yesterday',
      label: t('tdw_an_rp_yesterday', 'Yesterday'),
      range: {
        from: dayjs(today).subtract(1, 'day').format(YMD),
        to: dayjs(today).subtract(1, 'day').format(YMD),
      },
    },
    ...presets.map((days) => ({
      key: `last-${days}`,
      label: t('tdw_an_last_n_days', 'Last {{days}} days', { days }),
      range: lastDays(days, today),
    })),
    {
      key: 'this-month',
      label: t('tdw_an_rp_this_month', 'This month'),
      range: { from: startOfMonth.format(YMD), to: today },
    },
    {
      key: 'last-month',
      label: t('tdw_an_rp_last_month', 'Last month'),
      range: {
        from: startOfMonth.subtract(1, 'month').format(YMD),
        to: startOfMonth.subtract(1, 'day').format(YMD),
      },
    },
    {
      key: 'this-year',
      label: t('tdw_an_rp_this_year', 'This year'),
      range: { from: dayjs(today).startOf('year').format(YMD), to: today },
    },
  ].map((q) => ({
    ...q,
    active:
      !picking &&
      !!complete &&
      complete.from === q.range.from &&
      complete.to === q.range.to,
    off:
      outOfBounds(q.range.from, limits) || rangeLength(q.range) > limits.maxDays,
  }));
  const highlight = useQuickHighlight(
    quickRef,
    quick.find((q) => q.active)?.key || null,
    reduce
  );

  const navButton = (dir: -1 | 1) => (
    <button
      type="button"
      className="tdw-dp-nav"
      disabled={
        dir > 0
          ? dayjs(view.month).isSame(today, 'month')
          : !!limits.min && !dayjs(visible[0]).isAfter(limits.min, 'month')
      }
      aria-label={
        dir < 0 ? t('previous_month', 'Previous month') : t('next_month', 'Next month')
      }
      onClick={() => setView(dayjs(view.month).add(dir, 'month').format(YMD))}
    >
      <Icon name={dir < 0 ? 'chevron-left' : 'chevron-right'} size={16} />
    </button>
  );

  // the weekday initials, from the grid's first column
  const weekStart = dayjs(visible[0]).startOf('month');
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    fmt.weekday(
      weekStart
        .subtract((weekStart.day() - fmt.weekStart + 7) % 7, 'day')
        .add(i, 'day')
        .format(YMD)
    )
  );

  const summary = tooLong
    ? t('tdw_an_rp_too_long', 'Pick up to {{max}} days.', { max: limits.maxDays })
    : !complete
    ? t('tdw_an_rp_pick_end', 'Now pick the last day')
    : !draft.to
    ? t('tdw_an_rp_picking', '{{day}} – now pick the last day', {
        day: fmt.range(complete.from, complete.from),
      })
    : complete.from === complete.to
    ? fmt.range(complete.from, complete.to)
    : t('tdw_an_rp_summary', '{{range}} · {{days}} days', {
        range: fmt.range(complete.from, complete.to),
        days: rangeLength(complete),
      });

  return (
    <ReduceMotion>
      <div className={cx('tdw-an-rp', months === 1 ? 'is-single' : 'is-double')}>
        <div
          ref={quickRef}
          className="tdw-an-rp-quick"
          role="group"
          aria-label={t('tdw_an_quick_ranges', 'Quick ranges')}
        >
          <motion.span className="tdw-an-rp-hl" aria-hidden="true" style={highlight} />
          {quick.map((q) => (
            <button
              key={q.key}
              type="button"
              data-quick={q.key}
              className="tdw-an-rp-chip"
              aria-pressed={q.active}
              aria-disabled={q.off || undefined}
              title={q.off ? limits.minReason : undefined}
              onClick={() => !q.off && setRange(q.range)}
            >
              {q.label}
            </button>
          ))}
        </div>

        <div className="tdw-an-rp-body">
          <div className="tdw-an-rp-cal" onPointerLeave={() => preview(null)}>
            <div className="tdw-an-rp-cols">
              {visible.map((month, i) => (
                <div key={i} className="tdw-an-rp-col">
                  <div className="tdw-dp-head tdw-an-rp-head">
                    {i === 0 ? navButton(-1) : <span className="tdw-an-rp-nav-gap" />}
                    <SwapText
                      text={fmt.month(month)}
                      axis="x"
                      dir={view.dir}
                      distance={28}
                      className="tdw-dp-month tdw-an-rp-title"
                    />
                    {i === visible.length - 1 ? navButton(1) : <span className="tdw-an-rp-nav-gap" />}
                  </div>
                  <div className="tdw-an-rp-dow" aria-hidden="true">
                    {weekdays.map((w, k) => (
                      <span key={k}>{w}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="tdw-an-rp-view" ref={gridsRef}>
              <AnimatePresence initial={false} custom={view.dir}>
                <MonthsPane key={view.month} enterFrom={view.dir}>
                  {visible.map((month) => (
                    <MonthGrid
                      key={month}
                      month={month}
                      draft={draft}
                      focus={tabDay}
                      limits={limits}
                      fmt={fmt}
                      low={low}
                      high={high}
                      ring={ring}
                      onPick={pick}
                      onHover={preview}
                      onKey={onKey}
                    />
                  ))}
                </MonthsPane>
              </AnimatePresence>
            </div>
          </div>

          <div className="tdw-an-rp-fields">
            <DateInput
              label={t('tdw_an_rp_from', 'From')}
              value={draft.from}
              limits={limits}
              onChange={(day) =>
                setRange(
                  draft.to && day <= draft.to
                    ? { from: day, to: draft.to }
                    : { from: day, to: day }
                )
              }
            />
            <span className="tdw-an-rp-dash" aria-hidden="true">
              –
            </span>
            <DateInput
              label={t('tdw_an_rp_to', 'To')}
              value={draft.to || draft.from}
              limits={limits}
              onChange={(day) =>
                setRange(
                  draft.from && day >= draft.from
                    ? { from: draft.from, to: day }
                    : { from: day, to: day }
                )
              }
            />
          </div>

          <div className="tdw-an-rp-foot">
            <div className={cx('tdw-an-rp-note', tooLong && 'is-error')}>
              <span aria-hidden="true">
                <SwapText text={summary} className="tdw-an-rp-summary" />
              </span>
              <span className="sr-only" aria-live="polite">
                {summary}
              </span>
              {limits.minReason && !tooLong ? (
                <span className="tdw-an-rp-limit">
                  <Icon name="info" size={12} />
                  {limits.minReason}
                </span>
              ) : null}
            </div>
            {onCancel ? (
              <div className="tdw-an-rp-actions">
                <Button size="sm" variant="ghost" onClick={onCancel}>
                  {t('cancel', 'Cancel')}
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  disabled={!complete || tooLong}
                  onClick={() => complete && onApply(complete)}
                >
                  {t('tdw_an_apply', 'Apply')}
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </ReduceMotion>
  );
};

/* DateRangePicker: the trigger with the current range, and its panel (a
   popover on desktop, a bottom sheet on phones). `children` sit before the
   trigger and the popover lines up with them. */
export const DateRangePicker: FC<{
  value: DayRange;
  onChange: (range: DayRange) => void;
  // "Last N days" quick ranges (the network's own when it has analytics)
  presets: number[];
  maxDays: number;
  // oldest day the view can load, and why
  min?: string;
  minReason?: string;
  children?: ReactNode;
}> = ({ value, onChange, presets, maxDays, min, minReason, children }) => {
  const t = useT();
  const fmt = useFormatters();
  const phone = usePhoneLayout();
  const anchor = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  // two months side by side when the screen has room for them
  const [months, setMonths] = useState<1 | 2>(2);
  const [sheetDraft, setSheetDraft] = useState<DayRange | null>(null);
  const limits: Limits = { min, max: todayYmd(), maxDays, minReason };
  const label = fmt.range(value.from, value.to);

  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };
  // Escape or a click outside: focus goes back to the trigger unless the click
  // gave it to something else (the anchor is a plain div that can't take it)
  const dismiss = () => {
    setOpen(false);
    requestAnimationFrame(() => {
      const active = document.activeElement;
      if (!active || active === document.body || anchor.current?.contains(active)) {
        trigger.current?.focus();
      }
    });
  };
  const apply = (range: DayRange) => {
    onChange(range);
    close();
  };

  return (
    <div className="pz-anchor tdw-an-range" ref={anchor}>
      {children}
      <button
        ref={trigger}
        type="button"
        className="pz-btn pz-btn-secondary pz-btn-sm tdw-an-range-trigger"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${t('tdw_an_date_range', 'Date range')}: ${label}`}
        onClick={() => {
          setMonths(window.innerWidth >= 1280 ? 2 : 1);
          setOpen(!open);
        }}
      >
        <Icon name="calendar" size={15} />
        <span className="tdw-an-range-label">{label}</span>
        <Icon name="chevron-down" size={14} className="tdw-an-range-caret" />
      </button>
      {phone ? (
        <TidllySheet
          open={open}
          onClose={close}
          title={t('tdw_an_date_range', 'Date range')}
          footer={
            <TidllySheetButton
              label={t('tdw_an_apply', 'Apply')}
              disabled={!sheetDraft}
              onClick={() => sheetDraft && apply(sheetDraft)}
            />
          }
        >
          <TidllyScope className="tdw-an-rp-sheet">
            <RangePanel
              value={value}
              presets={presets}
              limits={limits}
              months={1}
              onApply={apply}
              onDraft={setSheetDraft}
            />
          </TidllyScope>
        </TidllySheet>
      ) : (
        <Popover open={open} onClose={dismiss} anchor={anchor} className="tdw-an-rp-pop">
          <div role="dialog" aria-label={t('tdw_an_date_range', 'Date range')}>
            {open ? (
              <RangePanel
                value={value}
                presets={presets}
                limits={limits}
                months={months}
                onApply={apply}
                onCancel={close}
              />
            ) : null}
          </div>
        </Popover>
      )}
    </div>
  );
};
