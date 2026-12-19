'use client';

import {
  FC,
  ReactNode,
  useEffect,
  useSyncExternalStore,
} from 'react';
import {
  AnimatePresence,
  MotionConfig,
  MotionValue,
  Transition,
  animate,
  motion,
  useIsPresent,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react';
import { cx } from '@gitroom/frontend/components/tidlly/ui';

// Motion of the analytics page: numbers that roll digit by digit and text that
// swaps in place. Only the analytics route imports this file, so Motion loads
// there and nowhere else. Styles: app/tidlly/analytics.scss (.tdw-an-roll,
// .tdw-an-swap).

// Reduced motion: inside ReduceMotion, Motion drops movement (x, y, scale,
// layout) under the OS setting and keeps fades; what is animated by hand asks
// useReduceMotion() and jumps instead.
export const ReduceMotion: FC<{ children: ReactNode }> = ({ children }) => (
  <MotionConfig reducedMotion="user">{children}</MotionConfig>
);
export const useReduceMotion = () => !!useReducedMotion();

// Springs (stiffness / damping, mass 1) from the approved motion showcase
export const SPRING = {
  // a digit column rolling to its new value, and the glyphs making room
  digit: { type: 'spring', stiffness: 160, damping: 22 },
  glyph: { type: 'spring', stiffness: 380, damping: 22 },
  // a sparkline point retargeting
  point: { type: 'spring', stiffness: 200, damping: 17 },
  // the date range: a click settles the band, the pointer leads it, a preset
  // or a month change glides softly
  settle: { type: 'spring', stiffness: 280, damping: 22 },
  lead: { type: 'spring', stiffness: 620, damping: 36 },
  soft: { type: 'spring', stiffness: 260, damping: 24 },
  // a highlight gliding between presets, and a text swapping in place
  highlight: { type: 'spring', stiffness: 380, damping: 28 },
  fade: { type: 'spring', stiffness: 420, damping: 32 },
} satisfies Record<string, Transition>;

// The document's direction, for motion along x (Arabic is right to left)
const subscribeDir = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['dir'],
  });
  return () => observer.disconnect();
};
export const useRtl = () =>
  useSyncExternalStore(
    subscribeDir,
    () => document.documentElement.dir === 'rtl',
    () => false
  );

// Springs `value` to `to` after `delay` ms. The running animation keeps going
// until then, so a retarget never stalls. Returns what cancels the wait.
export const springTo = (
  value: MotionValue<number>,
  to: number,
  spring: Transition,
  delay = 0
) => {
  const start = () => {
    animate(value, to, spring);
  };
  if (!delay) {
    start();
    return (): void => undefined;
  }
  const timer = setTimeout(start, delay);
  return () => clearTimeout(timer);
};

/* ── RollingValue ──────────────────────────────────────────────────────────
   A formatted number ("12,345", "4.5%", "−3.2%") whose digits roll like an
   odometer when it changes. Each digit column rolls on its own spring and each
   higher column waits a beat, so a change ripples left; glyphs that appear or
   go fade while the others slide to make room. The text is used as given, so
   the locale's separators and suffixes stay exactly as formatted; a value with
   no ASCII digit (or not a string) crossfades instead. */

const DIGIT = /[0-9]/;
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
// the wait before each higher column follows, in ms
const RIPPLE = 70;

interface Glyph {
  key: string;
  ch: string;
  // a digit: the number written up to it (12,345 → 1, 12, 123, 1234, 12345),
  // so its column rolls the way and as far as the number moved
  count?: number;
  // digits to its right: how long it waits
  place?: number;
}

// Glyphs keyed by place, so the units digit keeps its key whatever the length:
// integer places count left from the decimal point, decimals right of it, a
// prefix from the start and a suffix from the end.
const glyphsOf = (text: string, decimal: string): Glyph[] | null => {
  const first = text.search(DIGIT);
  if (first < 0) return null;
  let last = text.length - 1;
  while (!DIGIT.test(text[last])) last--;
  const core = text.slice(first, last + 1);
  const dot = decimal ? core.lastIndexOf(decimal) : -1;
  const anchor = dot > 0 && DIGIT.test(core[dot + 1] || '') ? dot : core.length;
  const digits = core.replace(/[^0-9]/g, '');
  const suffix = [...text.slice(last + 1)];
  let written = '';
  return [
    ...[...text.slice(0, first)].map((ch, i) => ({ key: `p${i}`, ch })),
    ...[...core].map((ch, i): Glyph => {
      const key =
        i < anchor ? `i${anchor - 1 - i}` : i === anchor ? 'd' : `f${i - anchor}`;
      if (!DIGIT.test(ch)) return { key, ch };
      written += ch;
      return {
        key,
        ch,
        count: Number(written),
        place: digits.length - written.length,
      };
    }),
    ...suffix.map((ch, i) => ({ key: `s${suffix.length - 1 - i}`, ch })),
  ];
};

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

/* One digit of a column, drawn on a drum: it tips away as it leaves the middle */
const DrumDigit: FC<{ position: MotionValue<number>; digit: number }> = ({
  position,
  digit,
}) => {
  // steps from the digit on show, -5 to 5
  const offset = useTransform(position, (p) => {
    const o = (((digit - p) % 10) + 10) % 10;
    return o >= 5 ? o - 10 : o;
  });
  const angle = useTransform(offset, (o) => clamp(o / 0.9, -1.5, 1.5));
  const transform = useTransform(
    angle,
    (a) =>
      `translateY(${(0.9 * Math.sin(a)).toFixed(3)}em) scaleY(${Math.cos(a).toFixed(3)})`
  );
  const opacity = useTransform(angle, (a) => Math.cos(a) ** 3);
  return (
    <motion.span className="tdw-an-roll-digit" style={{ transform, opacity }}>
      {digit}
    </motion.span>
  );
};

/* One digit column: rolls to the number written up to it */
const DigitColumn: FC<{ count: number; place: number; reduce: boolean }> = ({
  count,
  place,
  reduce,
}) => {
  const position = useMotionValue(count);
  useEffect(() => {
    if (reduce) {
      position.jump(count);
      return;
    }
    const roll = () => {
      const distance = count - position.get();
      // a long way spins two turns at most: whole turns are skipped and the
      // digit on show stays the same
      if (Math.abs(distance) > 25) {
        const velocity = position.getVelocity();
        position.jump(
          position.get() + Math.trunc((distance - Math.sign(distance) * 15) / 10) * 10
        );
        animate(position, count, { ...SPRING.digit, velocity });
      } else {
        animate(position, count, SPRING.digit);
      }
    };
    // the column keeps rolling where it was until its turn comes
    if (!place) {
      roll();
      return;
    }
    const timer = setTimeout(roll, place * RIPPLE);
    return () => clearTimeout(timer);
  }, [count, place, reduce, position]);
  useEffect(() => () => position.stop(), [position]);
  return (
    <span className="tdw-an-roll-col">
      <span className="tdw-an-roll-size">0</span>
      {DIGITS.map((d) => (
        <DrumDigit key={d} position={position} digit={d} />
      ))}
    </span>
  );
};

const RollingGlyphs: FC<{ text: string; glyphs: Glyph[] }> = ({
  text,
  glyphs,
}) => {
  const reduce = useReduceMotion();
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      {glyphs.map((g) => (
        <motion.span
          // a digit column and a separator on the same place are different glyphs
          key={`${g.key}:${g.count === undefined ? g.ch : '#'}`}
          className="tdw-an-roll-glyph"
          layout="position"
          layoutDependency={text}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ layout: SPRING.glyph, opacity: SPRING.fade }}
        >
          {g.count === undefined ? (
            g.ch
          ) : (
            <DigitColumn count={g.count} place={g.place || 0} reduce={reduce} />
          )}
        </motion.span>
      ))}
    </AnimatePresence>
  );
};

export const RollingValue: FC<{
  value: ReactNode;
  // the locale's decimal separator, so decimals keep their places
  decimal?: string;
  className?: string;
}> = ({ value, decimal = '.', className }) => {
  const text = typeof value === 'number' ? String(value) : value;
  if (typeof text !== 'string') {
    return <span className={className}>{text}</span>;
  }
  const glyphs = glyphsOf(text, decimal);
  if (!glyphs) {
    return <SwapText text={text} className={className} />;
  }
  return (
    <ReduceMotion>
      <span className={cx('tdw-an-roll', className)}>
        <span className="sr-only">{text}</span>
        <span className="tdw-an-roll-track" aria-hidden="true">
          <RollingGlyphs text={text} glyphs={glyphs} />
        </span>
      </span>
    </ReduceMotion>
  );
};

/* ── SwapText ──────────────────────────────────────────────────────────────
   A text that changes in place: the new one comes in from `dir`'s side while
   the old one leaves the other way, both fading. Along x it follows the
   reading direction. Reduced motion keeps the fade only. */

const SwapItem: FC<{ children: ReactNode }> = ({ children }) => {
  // the leaving copy is not read out again
  const present = useIsPresent();
  return <span aria-hidden={!present || undefined}>{children}</span>;
};

export const SwapText: FC<{
  text: string;
  axis?: 'x' | 'y';
  // 1: the new text comes from below (or the end side), -1: from above (or the start side)
  dir?: number;
  distance?: number;
  className?: string;
}> = ({ text, axis = 'y', dir = 1, distance = 8, className }) => {
  const rtl = useRtl();
  // reduced motion: the texts only fade
  const travel = useReduceMotion() ? 0 : distance * (axis === 'x' && rtl ? -1 : 1);
  const variants = {
    enter: (d: number) => ({ opacity: 0, [axis]: (d || 1) * travel }),
    show: { opacity: 1, [axis]: 0 },
    leave: (d: number) => ({ opacity: 0, [axis]: -(d || 1) * travel }),
  };
  return (
    <ReduceMotion>
      <span className={cx('tdw-an-swap', className)}>
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.span
            key={text}
            className="tdw-an-swap-item"
            custom={dir}
            variants={variants}
            initial="enter"
            animate="show"
            exit="leave"
            transition={SPRING.fade}
          >
            <SwapItem>{text}</SwapItem>
          </motion.span>
        </AnimatePresence>
      </span>
    </ReduceMotion>
  );
};
