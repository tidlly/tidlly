import type { ReactNode } from 'react';
import type { Dict } from '@/content/types';
import { fillAll } from './fill';
import { Icon, cx } from './Icon';

/* The partners page's mockups: static rebuilds of parts of the app's Invite & earn screen
   (apps/frontend/src/components/tidlly/referral), filled with example data. Server components,
   markup only: nothing in them is a link, a button or focusable, and each is one image to
   assistive tech (Mock). Labels come from t.referral.demo, the app's own words. */

/* Drawn faces for the example rows, so no real person is shown: a tinted disc, shoulders, a head
   and one of four hair shapes. `seed` picks the mix; the colours are fixed, cool and neutral. */
const FACE = {
  bg: ['#D6E7E5', '#DDE3EA', '#E4E0EC', '#DCE8DD', '#E6E3DF'],
  skin: ['#F1C9A5', '#D9A074', '#B9774F', '#8A5A3C', '#EBD0B8'],
  hair: ['#1F2A2E', '#4A3728', '#6B4A33', '#2E2E38', '#8A8F98'],
  top: ['#0F3B3F', '#3E5C76', '#5B6770', '#2F6F62', '#6A5D7B'],
};
const HAIR = [
  'M9.4 14.6c0-5 3-8.4 6.6-8.4s6.6 3.400 6.600 8.400c-1.800-2.600-4-3.800-6.600-3.800s-4.800 1.200-6.600 3.800Z',
  'M9 21.500c-1.200-8.500 2.200-15.300 7-15.300s8.200 6.800 7 15.300l-1.900-0.200c0.300-5.400-1.200-8.900-5.100-8.900s-5.400 3.500-5.100 8.900Z',
  'M9.600 13.800c0.400-4.700 3-7.600 6.400-7.600 2.200 0 3.900 0.900 5 2.500 1.300 0.300 1.700 2.500 1.400 5.100-1.500-2-3.400-3-6.400-3s-4.900 1-6.400 3Z',
  'M9.800 13.400c-0.600-5.200 2.600-8.200 6.200-8.200s6.800 3 6.200 8.200c-1-1.500-1.700-2.400-2.400-3.300-1.300 0.800-2.600 1.100-3.800 1.100s-2.500-0.300-3.800-1.100c-0.700 0.900-1.400 1.800-2.400 3.300Z',
];
function MockAvatar({ seed }: { seed: number }) {
  const pick = (list: string[], step: number) => list[(seed * step + step) % list.length];
  return (
    <svg className="pz-mk-avatar is-face" viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="16" fill={pick(FACE.bg, 1)} />
      <path d="M4.500 32c0.800-6.200 5.300-9.300 11.500-9.300s10.700 3.100 11.500 9.300Z" fill={pick(FACE.top, 3)} />
      <rect x="13.600" y="18.500" width="4.800" height="5.600" rx="2.200" fill={pick(FACE.skin, 2)} />
      <circle cx="16" cy="14.200" r="6.200" fill={pick(FACE.skin, 2)} />
      <path d={HAIR[(seed * 3 + 1) % HAIR.length]} fill={pick(FACE.hair, 4)} />
    </svg>
  );
}

/** Example data for the partners mockups. One story, so the figures agree: 8 paying friends on
    the popular plan, 22 commissions so far (8 in the 30-day hold, 2 ready, 12 paid). */
const DEMO = {
  paying: 8,
  pending: 8,
  available: 2,
  paidOut: 12,
  /** The price when there is no paid plan to read. */
  fallbackPrice: 20,
  activity: { clicks: 412, signups: 31, paying: 3 },
  /** Clicks per day over the last 30 days, oldest first. */
  clicks: [15, 12, 15, 20, 15, 10, 15, 17, 12, 12, 15, 10, 12, 10, 10, 10, 12, 15, 10, 10, 10, 12, 15, 10, 29, 25, 12, 10, 15, 17],
  /** Leaderboard earnings in commissions; the fourth row is you (pending, available and paid). */
  board: [81, 53, 34, 22, 16],
  you: 3,
  friends: [
    { joined: 31, paid: 24 },
    { joined: 38, paid: 31 },
    { joined: 9, paid: null, byCode: true },
    { joined: 71, paid: 64 },
  ],
  ledger: [
    { ago: 4, status: 'hold' },
    { ago: 11, status: 'hold' },
    { ago: 33, status: 'ready' },
    { ago: 41, status: 'paid' },
  ],
} as const;

const DAY = 24 * 60 * 60 * 1000;

/** The example's figures for a plan (the popular paid one; the fallback price without one):
    the rate for DEMO.paying friends, one friend's commission on one monthly payment, money and
    dates in the page's language. Dates count back from the render. */
export function partnerDemo(t: Dict, plan?: { monthly: number }) {
  const rungs = t.referral.rungs;
  const price = plan?.monthly ?? DEMO.fallbackPrice;
  const reached = rungs.filter((rung) => DEMO.paying >= rung.n);
  const rate = (reached.at(-1) ?? rungs[0]).percent;
  const next = rungs[reached.length];
  const unit = Math.round(price * rate) / 100;
  const cents = new Intl.NumberFormat(t.numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const whole = new Intl.NumberFormat(t.numberLocale);
  const long = new Intl.DateTimeFormat(t.numberLocale, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const short = new Intl.DateTimeFormat(t.numberLocale, { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const now = Date.now();
  return {
    rate,
    next,
    unit,
    num: (n: number) => whole.format(n),
    /** An amount in dollars, two decimals, kept left to right. */
    usd: (n: number) => (
      <bdi dir="ltr" className="pz-mk-num">
        ${cents.format(n)}
      </bdi>
    ),
    /** `days` ago, as the app's tables show a date. */
    date: (days: number) => long.format(new Date(now - days * DAY)),
    /** `days` ago, as the chart's axis shows a day. */
    day: (days: number) => short.format(new Date(now - days * DAY)),
  };
}

export type PartnerDemo = ReturnType<typeof partnerDemo>;
type Part = { t: Dict; demo: PartnerDemo };

/** A static rebuild of part of the app's Invite & earn screen, filled with example data. It is
    an illustration: one text alternative, the inside hidden from assistive tech, nothing in it
    focusable. `notes` are the callouts: real text, outside the image. */
export function Mock({ alt, tag, notes, className, children }: { alt: string; tag: string; notes?: { text: string; at: string }[]; className?: string; children: ReactNode }) {
  return (
    <div className={cx('pz-mockwrap', className)} data-art>
      <figure className="pz-mock" role="img" aria-label={alt} data-step>
        <div aria-hidden="true">
          <span className="pz-mock-tag">{tag}</span>
          {children}
        </div>
      </figure>
      {notes?.length ? (
        <ul className="pz-mk-notes">
          {notes.map((n, i) => (
            <li key={n.text} className={cx('pz-mk-note', n.at)} data-step style={{ ['--d' as string]: `${400 + i * 180}ms` }}>
              {n.text}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/** A network or brand name inside Arabic text stays a Latin word. */
const latin = (s: string) =>
  /^[A-Za-z]/.test(s) ? (
    <span lang="en" dir="ltr">
      {s}
    </span>
  ) : (
    s
  );

/** The referral link card: the link with Copy and Share, the code, and (unless `compact`) the
    program's terms as a row of facts. */
export function MockLink({ t, compact }: Part & { compact?: boolean }) {
  const d = t.referral.demo.link;
  return (
    <div className="pz-mk-panel">
      <div className="pz-mk-head">
        <span className="pz-mk-title">{d.title}</span>
        <span className="pz-mk-muted pz-mk-terms">
          {d.terms}
          <Icon name="arrow-up-right" size={12} className="pz-flip-rtl" />
        </span>
      </div>
      <div className="pz-mk-linkrow">
        <span className="pz-mk-field">
          <span dir="ltr" className="pz-mk-num">
            tidlly.com/?ref={d.code}
          </span>
        </span>
        <span className="pz-mk-btn is-primary">
          <Icon name="copy" size={14} />
          {d.copy}
        </span>
        <span className="pz-mk-btn is-share">
          <Icon name="share-2" size={14} />
          <span>{d.share}</span>
        </span>
      </div>
      <div className="pz-mk-coderow">
        <span className="pz-mk-muted">{d.codeTitle}</span>
        <span dir="ltr" className="pz-mk-code">
          {d.code}
        </span>
        <Icon name="copy" size={13} className="pz-mk-dim" />
        <span className="pz-mk-muted">{d.codeHint}</span>
      </div>
      {compact ? null : (
        <div className="pz-mk-facts">
          {d.facts.map((f) => (
            <div key={f.label}>
              <span className="pz-mk-muted">{f.label}</span>
              <span className="pz-mk-fact">{f.value}</span>
              <span className="pz-mk-muted">{f.sub}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** The activity card: clicks, sign-ups and paying friends over 30 days, and the clicks chart
    drawn as the app draws it. `chartId` names the area's gradient, unique on the page. */
export function MockActivity({ t, demo, chartId }: Part & { chartId: string }) {
  const d = t.referral.demo.activity;
  const days = DEMO.clicks;
  const max = Math.max(...days);
  const x = (i: number) => (i / (days.length - 1)) * 100;
  const y = (v: number) => 100 - (v / max) * 92;
  const line = days.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(2)} ${y(v).toFixed(2)}`).join(' ');
  const metrics = [
    { label: d.clicks, value: DEMO.activity.clicks },
    { label: d.signups, value: DEMO.activity.signups },
    { label: d.paying, value: DEMO.activity.paying },
  ];
  return (
    <div className="pz-mk-panel">
      <div className="pz-mk-head">
        <span className="pz-mk-title">{d.title}</span>
        <span className="pz-mk-muted">{d.range}</span>
      </div>
      <div className="pz-mk-metrics">
        {metrics.map((m, i) => (
          <span key={m.label} className={cx('pz-mk-metric', i === 0 && 'is-on')}>
            <span className="pz-mk-muted">{m.label}</span>
            <span className="pz-mk-metric-v pz-mk-num">{demo.num(m.value)}</span>
          </span>
        ))}
      </div>
      <div className="pz-mk-chart">
        <span className="pz-mk-muted pz-mk-chart-max pz-mk-num">{demo.num(max)}</span>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <defs>
            <linearGradient id={chartId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="currentColor" stopOpacity="0.22" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>
          <line className="pz-mk-grid" x1="0" x2="100" y1="8" y2="8" />
          <line className="pz-mk-grid" x1="0" x2="100" y1="54" y2="54" />
          <path d={`${line} L100 100 L0 100 Z`} fill={`url(#${chartId})`} />
          <path className="pz-mk-line" d={line} />
        </svg>
      </div>
      <div className="pz-mk-axis pz-mk-muted">
        <span>{demo.day(days.length - 1)}</span>
        <span>{demo.day(days.length - 1 - Math.floor((days.length - 1) / 2))}</span>
        <span>{demo.day(0)}</span>
      </div>
    </div>
  );
}

/** The earnings card: upcoming (pending and available) and paid, the rate and the way to the
    next one. */
export function MockEarnings({ t, demo }: Part) {
  const d = t.referral.demo.earnings;
  const progress = demo.next ? Math.round((DEMO.paying / demo.next.n) * 100) : 100;
  return (
    <div className="pz-mk-panel">
      <div className="pz-mk-head">
        <span className="pz-mk-title pz-mk-with-ic">
          {d.title}
          <Icon name="circle-help" size={14} className="pz-mk-dim" />
        </span>
        <span className="pz-mk-btn">{d.settings}</span>
      </div>
      <div className="pz-mk-kv">
        <span className="pz-mk-muted">{d.upcoming}</span>
        <span className="pz-mk-big">{demo.usd((DEMO.pending + DEMO.available) * demo.unit)}</span>
      </div>
      <div className="pz-mk-kv">
        <span className="pz-mk-muted">{d.paid}</span>
        <span className="pz-mk-big">{demo.usd(DEMO.paidOut * demo.unit)}</span>
      </div>
      <div className="pz-mk-rate">
        <div className="pz-mk-kv">
          <span>{d.rate}</span>
          <strong className="pz-mk-num">
            <bdi dir="ltr">{demo.num(demo.rate)}%</bdi>
          </strong>
        </div>
        <span className="pz-mk-bar">
          <span style={{ width: `${progress}%` }} />
        </span>
        {demo.next ? <span className="pz-mk-muted">{fillAll(d.next, { paying: demo.num(DEMO.paying), target: demo.num(demo.next.n), rate: demo.num(demo.next.percent) })}</span> : null}
      </div>
    </div>
  );
}

/** The tabs under the cards, `active` marked; the row's end fades out when it is cut. */
export function MockTabs({ t, active }: { t: Dict; active: keyof Dict['referral']['demo']['tabs'] }) {
  const d = t.referral.demo.tabs;
  const keys = ['quickstart', 'earnings', 'leaderboard', 'faq', 'resources', 'settings'] as const;
  return (
    <div className="pz-mk-tabs">
      <div>
        {keys.map((k) => (
          <span key={k} className={cx(k === active && 'is-on')}>
            {d[k]}
          </span>
        ))}
      </div>
    </div>
  );
}

/** The leaderboard: partners by earnings under made-up names, your row marked. */
export function MockLeaderboard({ t, demo }: Part) {
  const d = t.referral.demo.board;
  return (
    <div className="pz-mk-panel">
      <div className="pz-mk-rows pz-mk-board">
        <div className="pz-mk-row is-head">
          <span>{d.rank}</span>
          <span>{d.partner}</span>
          <span className="is-end">{d.earnings}</span>
        </div>
        {d.names.map((name, i) => (
          <div key={name} className={cx('pz-mk-row', i === DEMO.you && 'is-you')}>
            <span className="pz-mk-rank">
              <span className="pz-mk-num">{demo.num(i + 1)}</span>
              {i < 3 ? <Icon name="crown" size={14} className={`pz-mk-crown is-${i}`} /> : null}
            </span>
            <span className="pz-mk-who">
              <MockAvatar seed={i + 4} />
              <span className="pz-mk-name">{name}</span>
              {i === DEMO.you ? <span className="pz-mk-pill is-brand">{d.you}</span> : null}
            </span>
            <span className="is-end pz-mk-strong">{demo.usd(DEMO.board[i] * demo.unit)}</span>
          </div>
        ))}
      </div>
      <span className="pz-mk-muted">{d.note}</span>
    </div>
  );
}

/** The friends you invited: initials (the app shows no names), the dates and the status. */
export function MockFriends({ t, demo, rows = 4 }: Part & { rows?: number }) {
  const d = t.referral.demo.friends;
  return (
    <div className="pz-mk-panel">
      <div className="pz-mk-head">
        <span className="pz-mk-title">{d.title}</span>
      </div>
      <div className="pz-mk-rows pz-mk-friends">
        <div className="pz-mk-row is-head">
          <span>{d.friend}</span>
          <span className="is-joined">{d.joined}</span>
          <span>{d.firstPaid}</span>
          <span className="is-end">{d.status}</span>
        </div>
        {DEMO.friends.slice(0, rows).map((f, i) => (
          <div key={d.initials[i]} className="pz-mk-row">
            <span className="pz-mk-who">
              <MockAvatar seed={i} />
              <span className="pz-mk-name">{d.initials[i]}</span>
              {'byCode' in f ? <span className="pz-mk-muted pz-mk-small">{d.byCode}</span> : null}
            </span>
            <span className="is-joined">{demo.date(f.joined)}</span>
            <span>{f.paid === null ? null : demo.date(f.paid)}</span>
            <span className="is-end">{f.paid === null ? <span className="pz-mk-pill">{d.signedUp}</span> : <span className="pz-mk-pill is-ok">{d.paying}</span>}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** The Earnings tab: pending, available and paid out, then the commission ledger. */
export function MockLedger({ t, demo }: Part) {
  const d = t.referral.demo.ledger;
  const tiles = [
    { label: d.pending, value: DEMO.pending, hint: d.pendingHint, at: 'is-pending' },
    { label: d.available, value: DEMO.available, hint: d.availableHint, at: '' },
    { label: d.paidOut, value: DEMO.paidOut, hint: '', at: '' },
  ];
  const status = { hold: { label: d.hold, tone: '' }, ready: { label: d.ready, tone: 'is-brand' }, paid: { label: d.paid, tone: 'is-ok' } };
  return (
    <>
      <div className="pz-mk-tiles">
        {tiles.map((s) => (
          <span key={s.label} className={cx('pz-mk-panel', 'pz-mk-tile', s.at)}>
            <span className="pz-mk-muted">{s.label}</span>
            <span className="pz-mk-tile-v">{demo.usd(s.value * demo.unit)}</span>
            {s.hint ? <span className="pz-mk-muted pz-mk-hint">{s.hint}</span> : null}
          </span>
        ))}
      </div>
      <div className="pz-mk-panel">
        <div className="pz-mk-head">
          <span className="pz-mk-title">{d.title}</span>
        </div>
        <div className="pz-mk-rows pz-mk-ledger">
          <div className="pz-mk-row is-head">
            <span>{d.date}</span>
            <span className="is-type">{d.type}</span>
            <span>{d.status}</span>
            <span className="is-end">{d.amount}</span>
          </div>
          {DEMO.ledger.map((row) => (
            <div key={row.ago} className="pz-mk-row">
              <span>{demo.date(row.ago)}</span>
              <span className="is-type">{d.commission}</span>
              <span>
                <span className={cx('pz-mk-pill', status[row.status].tone)}>{status[row.status].label}</span>
              </span>
              <span className="is-end pz-mk-strong">{demo.usd(demo.unit)}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

/** The Gift a friend dialog: what each side gets, the networks, the ready message. */
/* A mark beside each share tab, in the dialog's order: email, LinkedIn, WhatsApp, X. */
const SHARE_MARKS = [
  <Icon key="mail" name="mail" size={13} />,
  <img key="in" src="/channels/linkedin.png" width={13} height={13} alt="" loading="lazy" />,
  <Icon key="chat" name="message-circle" size={13} />,
  <img key="x" src="/channels/x.png" width={13} height={13} alt="" loading="lazy" />,
];

export function MockShare({ t }: Part) {
  const d = t.referral.demo.share;
  const link = `tidlly.com/?ref=${t.referral.demo.link.code}`;
  const [before, after = ''] = d.message.split(link);
  return (
    <div className="pz-mk-panel pz-mk-share">
      <div className="pz-mk-head is-start">
        <span className="pz-mk-sq">
          <Icon name="gift" size={16} />
        </span>
        <span className="pz-mk-title">{d.title}</span>
      </div>
      <div className="pz-mk-kv">
        <span className="pz-mk-muted">{d.they}</span>
        <strong className="pz-mk-they">{d.theyValue}</strong>
      </div>
      <div className="pz-mk-kv">
        <span className="pz-mk-muted">{d.you}</span>
        <strong>{d.youValue}</strong>
      </div>
      <div className="pz-mk-seg">
        {d.networks.map((n, i) => (
          <span key={n} className={cx(i === 2 && 'is-on')}>
            {SHARE_MARKS[i]}
            {latin(n)}
          </span>
        ))}
      </div>
      <div className="pz-mk-msg">
        {before}
        {d.message.includes(link) ? <span dir="ltr">{link}</span> : null}
        {after}
      </div>
      <span className="pz-mk-btn is-primary is-block">{d.button}</span>
    </div>
  );
}

/** The payout method card: Tidlly balance (recommended, in use) and cash. */
export function MockPayout({ t }: Part) {
  const d = t.referral.demo.payout;
  return (
    <div className="pz-mk-panel">
      <div className="pz-mk-stack">
        <span className="pz-mk-title">{d.title}</span>
        <span className="pz-mk-muted">{d.desc}</span>
      </div>
      <div className="pz-mk-method is-current">
        <span className="pz-mk-sq is-lg">
          <Icon name="wallet" size={18} />
        </span>
        <span className="pz-mk-stack">
          <span className="pz-mk-with-ic">
            <strong>{d.balance}</strong>
            <span className="pz-mk-pill is-brand">{d.recommended}</span>
          </span>
          <span className="pz-mk-muted">{d.balanceDesc}</span>
        </span>
        <span className="pz-mk-current">
          <Icon name="check" size={13} />
          {d.current}
        </span>
      </div>
      <div className="pz-mk-method">
        <span className="pz-mk-sq is-lg is-plain">
          <Icon name="banknote" size={18} />
        </span>
        <span className="pz-mk-stack">
          <strong>{d.cash}</strong>
          <span className="pz-mk-muted">{d.cashDesc}</span>
        </span>
        <span className="pz-mk-btn is-primary">{d.setup}</span>
      </div>
    </div>
  );
}
