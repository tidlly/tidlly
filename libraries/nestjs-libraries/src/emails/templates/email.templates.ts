import {
  EMAIL_LANGUAGES,
  EmailLanguage,
  EmailStrings,
  emailStrings,
} from '@gitroom/nestjs-libraries/emails/templates/email.strings';

// Tidlly: the branded email layout (Arabic RTL and English) and one builder
// per email. Pure functions with no Nest or database imports, so the preview
// script renders them without booting the app. Email-safe HTML only: tables,
// inline styles, 600px, no flex or grid, no external CSS (the <style> block is
// progressive: dark mode and the phone layout where the client supports it).

export type { EmailLanguage } from '@gitroom/nestjs-libraries/emails/templates/email.strings';

// The first one that is a language the emails speak ("ar-EG" → "ar"), else English
export const emailLanguage = (
  ...candidates: (string | null | undefined)[]
): EmailLanguage => {
  for (const candidate of candidates) {
    const primary = (candidate || '').trim().toLowerCase().split(/[-_]/)[0];
    if ((EMAIL_LANGUAGES as readonly string[]).includes(primary)) {
      return primary as EmailLanguage;
    }
  }
  return 'en';
};

export interface EmailBrand {
  name: string;
  appUrl: string;
  // the square mark: the footer, and the header of an instance with another name
  logoUrl: string;
  // Tidlly's wordmark on the header band (an opaque PNG on the band's teal)
  wordmarkUrl: string;
  supportEmail: string;
  company: string;
}

// Rendered documents start with this, so EmailService sends them as they are
// and only wraps older fragments (digest, streak) in the layout
export const RENDERED_EMAIL_MARKER = '<!-- tadween-email -->';
export const isRenderedEmail = (html: string) =>
  (html || '').startsWith(RENDERED_EMAIL_MARKER);

export const esc = (value: unknown) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

type Category = keyof EmailStrings['footer']['reason'];

type Tone = 'neutral' | 'warning' | 'success' | 'danger';

type Block =
  | { p: string }
  | { note: string }
  // numbered, only when the order matters
  | { steps: string[] }
  | { list: string[] }
  | { rows: [string, string][] }
  | { notice: string; tone?: Tone; label?: string }
  | { quote: string; label: string }
  | {
      items: { html: string; link?: string; icon?: string; iconAlt?: string }[];
    }
  | { raw: string };

interface EmailContent {
  subject: string;
  preheader: string;
  title: string;
  blocks: Block[];
  button?: { label: string; url: string };
  category: Category;
  // non-transactional: show "Manage notifications"
  manage?: boolean;
}

interface Format {
  money: (cents: number, currency?: string) => string;
  date: (value: Date | string | number) => string;
  num: (value: number) => string;
  percent: (value: number) => string;
  url: (path: string) => string;
  // the plan's name, or the product's when it isn't known
  plan: (name?: string) => string;
}

// Tidlly's header carries its wordmark, and the brand never sets the square mark beside the
// word "Tidlly". An instance with another name shows its mark plus its name instead.
const ownBrand = (brand: EmailBrand) => brand.name.trim().toLowerCase() === 'tidlly';

const formatFor = (t: EmailStrings, brand: EmailBrand): Format => ({
  // Arabic spells the currency out ("39.00 دولار أمريكي"): a symbol next to
  // the number reorders badly in right-to-left text
  money: (cents, currency = 'usd') =>
    new Intl.NumberFormat(t.locale, {
      style: 'currency',
      currency: currency.toUpperCase(),
      currencyDisplay: t.dir === 'rtl' ? 'name' : 'narrowSymbol',
    }).format(cents / 100),
  date: (value) =>
    new Intl.DateTimeFormat(t.locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(value)),
  num: (value) =>
    new Intl.NumberFormat(t.locale).format(value),
  percent: (value) =>
    new Intl.NumberFormat(t.locale, { style: 'percent' }).format(value / 100),
  url: (path) => `${brand.appUrl.replace(/\/$/, '')}${path}`,
  plan: (name) => esc(name || brand.name),
});

// ── The digest ────────────────────────────────────────────────────────────────
// The digest workflows (unchangeable once deployed) send one fragment: the
// notification sentences joined with <br/>, in English, then the review ask.
// Each line is read back here, so the email can say it in the recipient's
// language with the network's icon.

export type DigestKind = 'published' | 'failed' | 'failedComments';

export interface DigestItem {
  // the line as it was sent, escaped: shown when the sentence isn't known
  html: string;
  link?: string;
  kind?: DigestKind;
  // the provider identifier and its display name
  provider?: string;
  network?: string;
  // the network's own message, for a failure
  reason?: string;
}

// The sentences the post workflows store (every version in the repo): group 1
// is the provider identifier (capitalized by some workflows), group 2 the
// network's message
const DIGEST_LINES: { kind: DigestKind; match: RegExp }[] = [
  {
    kind: 'published',
    match: /^Your post has been published on (\S+)(?:\s+at(?:\s.*)?)?$/,
  },
  {
    kind: 'failedComments',
    match:
      /^An error occurred while posting comments on ([^\s:]+)(?::\s*([\s\S]*))?$/,
  },
  {
    kind: 'failed',
    match: /^An error occurred while posting on ([^\s:]+)(?::\s*([\s\S]*))?$/,
  },
];
const URL_IN_TEXT = /\s*(?:at\s+)?(https?:\/\/[^\s<>"']*[^\s<>"'.,;:!?)])\s*$/;
// The block UsersService.claimReviewAskEmail adds after the last line, with no
// <br/> before it. Only that exact block is kept as HTML: everything else in
// the fragment is escaped (a network's message is not ours).
const REVIEW_ASK =
  /\s*<div style="margin-top: 32px; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">[\s\S]*<\/div>\s*$/;

// Only divs and links, no event handlers or script URLs: a network's message
// that happens to end like the block stays escaped text
const onlyReviewAskMarkup = (block: string) =>
  (block.match(/<\/?([a-z0-9]+)/gi) || []).every((tag) =>
    /^<\/?(div|a)$/i.test(tag)
  ) && !/\son\w+\s*=|javascript:/i.test(block);
// The stored sentences are short: a longer line stays as sent, and only its
// end is searched for a link
const LINE_LIMIT = 2000;

// `network` gives the display name of a provider identifier, nothing when the
// app doesn't know it (the line then stays as it was sent)
export const digestFromFragment = (
  fragment: string,
  network: (identifier: string) => string | undefined
): { items: DigestItem[]; raw?: string } => {
  const found = (fragment || '').match(REVIEW_ASK);
  const reviewAsk = found && onlyReviewAskMarkup(found[0]) ? found : null;
  const lines = reviewAsk ? fragment.slice(0, reviewAsk.index) : fragment || '';

  const items = lines
    .split(/<br\s*\/?>/i)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line): DigestItem => {
      const start = Math.max(0, line.length - LINE_LIMIT);
      const link = line.slice(start).match(URL_IN_TEXT);
      const sent: DigestItem = {
        html: esc(link ? line.slice(0, start + link.index!) : line),
        link: link?.[1],
      };
      if (line.length > LINE_LIMIT) {
        return sent;
      }

      for (const { kind, match } of DIGEST_LINES) {
        const found = line.match(match);
        if (!found) {
          continue;
        }
        const provider = found[1].toLowerCase();
        const name = network(provider);
        if (!name) {
          // a URL at the end of a failure is the network's, not a post
          return kind === 'published' ? sent : { ...sent, link: undefined };
        }
        return {
          ...sent,
          kind,
          provider,
          network: name,
          // a failure's link belongs to the network's message
          ...(kind === 'published'
            ? {}
            : { link: undefined, reason: found[2]?.trim() || undefined }),
        };
      }
      return sent;
    });

  return { items, ...(reviewAsk ? { raw: reviewAsk[0].trim() } : {}) };
};

// ── The emails ────────────────────────────────────────────────────────────────
// Each builder gets the strings of the recipient's language, formatters and
// its data; every value from the data is escaped before it reaches the HTML.
const templates = {
  activateAccount: (t: EmailStrings, f: Format, d: { url: string }): EmailContent => ({
    subject: t.activateAccount.subject,
    preheader: t.activateAccount.preheader,
    title: t.activateAccount.title,
    blocks: [{ p: t.activateAccount.body }, { note: t.activateAccount.note }],
    button: { label: t.activateAccount.button, url: d.url },
    category: 'transactional',
  }),

  resetPassword: (t: EmailStrings, f: Format, d: { url: string }): EmailContent => ({
    subject: t.resetPassword.subject,
    preheader: t.resetPassword.preheader,
    title: t.resetPassword.title,
    blocks: [{ p: t.resetPassword.body }, { note: t.resetPassword.note }],
    button: { label: t.resetPassword.button, url: d.url },
    category: 'transactional',
  }),

  teamInvite: (
    t: EmailStrings,
    f: Format,
    d: { inviter: string; workspace: string; url: string }
  ): EmailContent => ({
    subject: t.teamInvite.subject(d.inviter, d.workspace),
    preheader: t.teamInvite.preheader,
    title: t.teamInvite.title(esc(d.workspace)),
    blocks: [
      { p: t.teamInvite.body(esc(d.inviter), esc(d.workspace)) },
      { note: t.teamInvite.note },
    ],
    button: { label: t.teamInvite.button, url: d.url },
    category: 'invite',
  }),

  postFailed: (
    t: EmailStrings,
    f: Format,
    d: {
      network: string;
      channel?: string;
      reason?: string;
      variant: 'failed' | 'disabled' | 'unconfirmed';
    }
  ): EmailContent => {
    const network = esc(d.network);
    const channel = esc(d.channel || '');
    const unconfirmed = d.variant === 'unconfirmed';
    return {
      subject: unconfirmed
        ? t.postFailed.unconfirmedSubject(d.network)
        : t.postFailed.subject(d.network),
      preheader: t.postFailed.preheader,
      title: unconfirmed
        ? t.postFailed.unconfirmedTitle(network)
        : t.postFailed.title(network),
      blocks: unconfirmed
        ? [{ p: t.postFailed.unconfirmed(channel || network) }]
        : [
            { p: t.postFailed.body(network, channel) },
            ...(d.variant === 'disabled'
              ? [{ notice: t.postFailed.disabled, tone: 'danger' as const }]
              : []),
            ...(d.reason
              ? [{ quote: esc(d.reason), label: t.postFailed.reason }]
              : []),
          ],
      button: { label: t.postFailed.button, url: f.url('/launches') },
      category: 'notification',
      manage: true,
    };
  },

  channelReconnect: (
    t: EmailStrings,
    f: Format,
    d: { network: string; channel?: string }
  ): EmailContent => ({
    subject: t.channelReconnect.subject(d.network),
    preheader: t.channelReconnect.preheader,
    title: t.channelReconnect.title(esc(d.network)),
    blocks: [{ p: t.channelReconnect.body(esc(d.network), esc(d.channel || '')) }],
    button: { label: t.channelReconnect.button, url: f.url('/launches') },
    category: 'notification',
    manage: true,
  }),

  digest: (
    t: EmailStrings,
    f: Format,
    d: { items: DigestItem[]; raw?: string }
  ): EmailContent => {
    // a sentence the emails know, on a network the app knows: said in the
    // recipient's language
    const sentenceOf = (item: DigestItem, network: string) =>
      item.kind === 'published'
        ? t.push.published(network)
        : item.kind === 'failedComments'
        ? t.digest.failedComments(network)
        : t.postFailed.title(network);
    // one known line (the workflow sends a lone notification under its own
    // title) reads as that line, not as a list of notifications
    const only =
      d.items.length === 1 && d.items[0].kind && d.items[0].network
        ? d.items[0]
        : undefined;
    return {
      subject: only ? sentenceOf(only, only.network!) : t.digest.subject,
      preheader: t.digest.preheader,
      title: only ? sentenceOf(only, esc(only.network!)) : t.digest.title,
      blocks: [
        { p: t.digest.body },
        {
          items: d.items.map((item) => {
            // with the network's icon
            if (!item.kind || !item.network || !item.provider) {
              return { html: item.html, link: item.link };
            }
            const sentence = sentenceOf(item, esc(item.network));
            return {
              html: item.reason
                ? `${sentence}<br><span class="muted" dir="auto" style="color:${C.muted};font-size:14px;line-height:22px;word-break:break-word;">${esc(item.reason)}</span>`
                : sentence,
              link: item.link,
              icon: f.url(
                `/icons/platforms/${encodeURIComponent(item.provider)}.png`
              ),
              // the sentence already names the network
              iconAlt: '',
            };
          }),
        },
        // claimReviewAskEmail's block, when the digest workflow added one
        ...(d.raw ? [{ raw: d.raw }] : []),
      ],
      button: { label: t.digest.button, url: f.url('/launches') },
      category: 'notification',
      manage: true,
    };
  },

  loginChanged: (t: EmailStrings, f: Format, d: { email: string }): EmailContent => ({
    subject: t.loginChanged.subject,
    preheader: t.loginChanged.preheader,
    title: t.loginChanged.title,
    blocks: [
      { p: t.loginChanged.body(`<strong>${esc(d.email)}</strong>`) },
      { note: t.loginChanged.note },
    ],
    button: { label: t.loginChanged.button, url: f.url('/auth/login') },
    category: 'transactional',
  }),

  // `expires` in the account's time zone when it has a known one, else UTC
  deleteAccountLink: (
    t: EmailStrings,
    f: Format,
    d: { url: string; email: string; expires: Date | string; timeZone?: string | null }
  ): EmailContent => {
    // field by field: dateStyle / timeStyle can't be combined with timeZoneName
    const until = (timeZone: string) =>
      new Intl.DateTimeFormat(t.locale, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        timeZone,
        timeZoneName: 'short',
      }).format(new Date(d.expires));
    let validUntil: string;
    try {
      validUntil = until(d.timeZone || 'UTC');
    } catch {
      validUntil = until('UTC');
    }
    return {
      subject: t.deleteAccountLink.subject,
      preheader: t.deleteAccountLink.preheader,
      title: t.deleteAccountLink.title,
      blocks: [
        { p: t.deleteAccountLink.body(`<strong>${esc(d.email)}</strong>`) },
        { note: t.deleteAccountLink.note(esc(validUntil)) },
      ],
      button: { label: t.deleteAccountLink.button, url: d.url },
      category: 'transactional',
    };
  },

  subscriptionCancelled: (
    t: EmailStrings,
    f: Format,
    d: { workspace: string; email: string; feedback?: string }
  ): EmailContent => ({
    subject: t.subscriptionCancelled.subject(d.workspace),
    preheader: t.subscriptionCancelled.preheader,
    title: t.subscriptionCancelled.title,
    blocks: [
      { p: t.subscriptionCancelled.body(esc(d.workspace), esc(d.email)) },
      {
        quote: d.feedback?.trim()
          ? esc(d.feedback.trim())
          : t.subscriptionCancelled.noFeedback,
        label: t.subscriptionCancelled.feedback,
      },
    ],
    category: 'internal',
  }),

  partnerApplication: (
    t: EmailStrings,
    f: Format,
    d: { workspace: string; email: string; code: string; audience: string; note?: string }
  ): EmailContent => ({
    subject: t.partnerApplication.subject(d.workspace),
    preheader: t.partnerApplication.preheader,
    title: t.partnerApplication.title,
    blocks: [
      { p: t.partnerApplication.body(esc(d.workspace), esc(d.email)) },
      {
        rows: [
          [t.partnerApplication.code, esc(d.code)],
          [t.partnerApplication.audience, esc(d.audience)],
        ],
      },
      {
        quote: d.note?.trim() ? esc(d.note.trim()) : t.partnerApplication.noNote,
        label: t.partnerApplication.note,
      },
      { note: t.partnerApplication.next },
    ],
    category: 'internal',
  }),

  // Older callers that send their own title and HTML (streak, agencies)
  notification: (
    t: EmailStrings,
    f: Format,
    d: { title: string; html: string }
  ): EmailContent => {
    const legacy = t.notification.legacy[d.title];
    // The inbox preview line: without one, Gmail shows the header ("Tidlly") instead
    const preview = d.html
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&#39;|&apos;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, '&')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 140);
    return {
      subject: legacy?.subject || d.title,
      preheader: legacy?.body || preview,
      title: esc(legacy?.subject || d.title),
      blocks: [{ raw: legacy ? `<p>${esc(legacy.body)}</p>` : d.html }],
      button: { label: t.notification.button, url: f.url('/launches') },
      category: 'notification',
      manage: true,
    };
  },

  welcome: (
    t: EmailStrings,
    f: Format,
    d: {
      name?: string;
      referral?: { credits: number; trialDays: number };
    }
  ): EmailContent => ({
    subject: t.welcome.subject,
    preheader: t.welcome.preheader,
    title: t.welcome.title(esc(d.name || '')),
    blocks: [
      { p: t.welcome.body },
      { steps: t.welcome.steps },
      ...(d.referral
        ? [
            {
              note: t.welcome.referral(
                f.num(d.referral.credits),
                f.num(d.referral.trialDays)
              ),
            },
          ]
        : []),
    ],
    button: { label: t.welcome.button, url: f.url('/launches') },
    category: 'transactional',
  }),

  // Sent instead of the welcome when the free plan is full
  waitlisted: (
    t: EmailStrings,
    f: Format,
    d: { name?: string; position: number }
  ): EmailContent => ({
    subject: t.waitlisted.subject,
    preheader: t.waitlisted.preheader(f.num(d.position)),
    title: t.waitlisted.title(esc(d.name || '')),
    blocks: [
      { p: t.waitlisted.body },
      { notice: t.waitlisted.position(f.num(d.position)) },
      { p: t.waitlisted.next },
    ],
    button: { label: t.waitlisted.button, url: f.url('/launches') },
    category: 'transactional',
  }),

  // A waitlisted workspace was let in: the welcome it didn't get at sign-up
  waitlistAdmitted: (
    t: EmailStrings,
    f: Format,
    d: { name?: string }
  ): EmailContent => ({
    subject: t.waitlistAdmitted.subject,
    preheader: t.waitlistAdmitted.preheader,
    title: t.waitlistAdmitted.title(esc(d.name || '')),
    blocks: [{ p: t.waitlistAdmitted.body }, { steps: t.welcome.steps }],
    // straight into onboarding, which the waitlist skipped
    button: {
      label: t.waitlistAdmitted.button,
      url: f.url('/launches?onboarding=true'),
    },
    category: 'transactional',
  }),

  trialEnding: (
    t: EmailStrings,
    f: Format,
    d: { trialEnd: Date | string; plan?: string; hasCard: boolean }
  ): EmailContent => ({
    subject: t.trialEnding.subject,
    preheader: t.trialEnding.preheader(f.date(d.trialEnd)),
    title: t.trialEnding.title,
    blocks: [
      {
        p: (d.hasCard ? t.trialEnding.withCard : t.trialEnding.withoutCard)(
          `<strong>${f.date(d.trialEnd)}</strong>`,
          f.plan(d.plan)
        ),
      },
    ],
    button: {
      label: d.hasCard ? t.trialEnding.buttonCard : t.trialEnding.buttonNoCard,
      url: f.url('/billing'),
    },
    category: 'billing',
  }),

  trialEnded: (t: EmailStrings, f: Format, d: Record<string, never>): EmailContent => ({
    subject: t.trialEnded.subject,
    preheader: t.trialEnded.preheader,
    title: t.trialEnded.title,
    blocks: [{ p: t.trialEnded.body }],
    button: { label: t.trialEnded.button, url: f.url('/billing') },
    category: 'billing',
  }),

  paymentFailed: (
    t: EmailStrings,
    f: Format,
    d: { amountCents: number; currency: string }
  ): EmailContent => ({
    subject: t.paymentFailed.subject,
    preheader: t.paymentFailed.preheader,
    title: t.paymentFailed.title,
    blocks: [
      { p: t.paymentFailed.body(`<strong>${f.money(d.amountCents, d.currency)}</strong>`) },
      { notice: t.paymentFailed.retry },
    ],
    button: { label: t.paymentFailed.button, url: f.url('/billing') },
    category: 'billing',
  }),

  paymentReceipt: (
    t: EmailStrings,
    f: Format,
    d: {
      amountCents: number;
      currency: string;
      plan?: string;
      paidAt: Date | string;
      started: boolean;
    }
  ): EmailContent => {
    const amount = f.money(d.amountCents, d.currency);
    const plan = esc(d.plan || '');
    const started = d.started && !!plan;
    return {
      subject: started
        ? t.paymentReceipt.startedSubject(d.plan || '')
        : t.paymentReceipt.subject,
      preheader: t.paymentReceipt.preheader(amount),
      title: started ? t.paymentReceipt.startedTitle(plan) : t.paymentReceipt.title,
      blocks: [
        { p: t.paymentReceipt.body(amount) },
        ...(started ? [{ p: t.paymentReceipt.started }] : []),
        {
          rows: [
            [t.paymentReceipt.amount, amount],
            ...(plan ? [[t.paymentReceipt.plan, plan] as [string, string]] : []),
            [t.paymentReceipt.date, f.date(d.paidAt)],
          ],
        },
      ],
      button: { label: t.paymentReceipt.button, url: f.url('/billing') },
      category: 'billing',
    };
  },

  referralSignedUp: (
    t: EmailStrings,
    f: Format,
    d: { credits: number; trialDays: number; months: number }
  ): EmailContent => ({
    subject: t.referralSignedUp.subject,
    preheader: t.referralSignedUp.preheader,
    title: t.referralSignedUp.title,
    blocks: [
      {
        p: t.referralSignedUp.body(
          f.num(d.credits),
          f.num(d.trialDays),
          f.num(d.months)
        ),
      },
    ],
    button: { label: t.referralSignedUp.button, url: f.url('/partners') },
    category: 'partners',
    manage: true,
  }),

  referralFirstPayment: (
    t: EmailStrings,
    f: Format,
    d: { countsFrom: Date | string }
  ): EmailContent => ({
    subject: t.referralFirstPayment.subject,
    preheader: t.referralFirstPayment.preheader(f.date(d.countsFrom)),
    title: t.referralFirstPayment.title,
    blocks: [
      { p: t.referralFirstPayment.body(`<strong>${f.date(d.countsFrom)}</strong>`) },
    ],
    button: { label: t.referralFirstPayment.button, url: f.url('/partners') },
    category: 'partners',
  }),

  referralRewardEarned: (
    t: EmailStrings,
    f: Format,
    d: {
      step: number;
      reward: 'credits' | 'free_month' | 'next_plan_year' | 'founder_for_life';
      credits?: number;
      ambassador?: boolean;
    }
  ): EmailContent => {
    const r = t.referralRewardEarned;
    const reward =
      d.reward === 'credits'
        ? r.credits(f.num(d.credits || 0))
        : d.reward === 'free_month'
        ? r.freeMonth
        : d.reward === 'next_plan_year'
        ? r.nextPlan
        : r.founder;
    return {
      subject: r.subject,
      preheader: r.preheader,
      title: r.title,
      blocks: [
        { p: r.body(f.num(d.step)) },
        { list: [reward, ...(d.ambassador ? [r.ambassador] : [])] },
        ...(d.reward === 'credits' ? [{ note: r.note }] : []),
      ],
      button: { label: r.button, url: f.url('/partners') },
      category: 'partners',
    };
  },

  referralReversed: (
    t: EmailStrings,
    f: Format,
    d: { reason: 'refund' | 'dispute' | 'rejected' }
  ): EmailContent => ({
    subject: t.referralReversed.subject,
    preheader: t.referralReversed.preheader,
    title: t.referralReversed.title,
    blocks: [{ p: t.referralReversed[d.reason] }],
    button: { label: t.referralReversed.button, url: f.url('/partners') },
    category: 'partners',
  }),

  referralWelcome: (t: EmailStrings, f: Format, d: { credits: number }): EmailContent => ({
    subject: t.referralWelcome.subject,
    preheader: t.referralWelcome.preheader,
    title: t.referralWelcome.title,
    blocks: [{ p: t.referralWelcome.body(f.num(d.credits)) }],
    button: { label: t.referralWelcome.button, url: f.url('/billing') },
    category: 'partners',
  }),

  affiliateApproved: (t: EmailStrings, f: Format, d: { rate: number }): EmailContent => ({
    subject: t.affiliateApproved.subject,
    preheader: t.affiliateApproved.preheader,
    title: t.affiliateApproved.title,
    blocks: [
      { p: t.affiliateApproved.body(`<strong>${f.percent(d.rate)}</strong>`) },
      { list: [t.affiliateApproved.audience, t.affiliateApproved.payout] },
    ],
    button: { label: t.affiliateApproved.button, url: f.url('/partners') },
    category: 'partners',
  }),

  affiliateCommissionPending: (
    t: EmailStrings,
    f: Format,
    d: { amountCents: number; rate: number; availableAt: Date | string }
  ): EmailContent => {
    const amount = f.money(d.amountCents);
    return {
      subject: t.affiliateCommissionPending.subject(amount),
      preheader: t.affiliateCommissionPending.preheader(f.date(d.availableAt)),
      title: t.affiliateCommissionPending.title,
      blocks: [
        {
          p: t.affiliateCommissionPending.body(
            `<strong>${amount}</strong>`,
            f.percent(d.rate)
          ),
        },
        { notice: t.affiliateCommissionPending.hold(f.date(d.availableAt)) },
      ],
      button: { label: t.affiliateCommissionPending.button, url: f.url('/partners') },
      category: 'partners',
    };
  },

  affiliateCommissionCleared: (
    t: EmailStrings,
    f: Format,
    d: { amountCents: number }
  ): EmailContent => {
    const amount = f.money(d.amountCents);
    return {
      subject: t.affiliateCommissionCleared.subject(amount),
      preheader: t.affiliateCommissionCleared.preheader,
      title: t.affiliateCommissionCleared.title,
      blocks: [{ p: t.affiliateCommissionCleared.body(`<strong>${amount}</strong>`) }],
      button: { label: t.affiliateCommissionCleared.button, url: f.url('/partners') },
      category: 'partners',
    };
  },

  affiliatePayoutSent: (
    t: EmailStrings,
    f: Format,
    d: {
      amountCents: number;
      method: 'balance' | 'cash';
      creditCents?: number;
      reference?: string | null;
    }
  ): EmailContent => {
    const amount = f.money(d.amountCents);
    const p = t.affiliatePayoutSent;
    return {
      subject: p.subject(amount),
      preheader: p.preheader,
      title: p.title,
      blocks: [
        {
          p:
            d.method === 'balance'
              ? p.balance(amount, `<strong>${f.money(d.creditCents || 0)}</strong>`)
              : p.cash(`<strong>${amount}</strong>`),
        },
        ...(d.reference ? [{ rows: [[p.reference, esc(d.reference)]] as [string, string][] }] : []),
      ],
      button: { label: p.button, url: f.url('/partners') },
      category: 'partners',
    };
  },

  affiliateTierUp: (
    t: EmailStrings,
    f: Format,
    d: { rate: number; paying: number }
  ): EmailContent => ({
    subject: t.affiliateTierUp.subject(f.percent(d.rate)),
    preheader: t.affiliateTierUp.preheader,
    title: t.affiliateTierUp.title(f.percent(d.rate)),
    blocks: [
      {
        p: t.affiliateTierUp.body(
          f.num(d.paying),
          `<strong>${f.percent(d.rate)}</strong>`
        ),
      },
    ],
    button: { label: t.affiliateTierUp.button, url: f.url('/partners') },
    category: 'partners',
  }),

  affiliateCommissionReversed: (
    t: EmailStrings,
    f: Format,
    d: {
      amountCents: number;
      reason: 'refund' | 'dispute' | 'rejected';
      alreadyPaid: boolean;
    }
  ): EmailContent => {
    const r = t.affiliateCommissionReversed;
    return {
      subject: r.subject,
      preheader: r.preheader,
      title: r.title,
      blocks: [
        { p: r[d.reason](`<strong>${f.money(d.amountCents)}</strong>`) },
        ...(d.alreadyPaid ? [{ notice: r.paid }] : []),
      ],
      button: { label: r.button, url: f.url('/partners') },
      category: 'partners',
    };
  },
};

export type EmailTemplates = typeof templates;
export type EmailTemplate = keyof EmailTemplates;
export type EmailTemplateData<T extends EmailTemplate> = Parameters<
  EmailTemplates[T]
>[2];
export const EMAIL_TEMPLATES = Object.keys(templates) as EmailTemplate[];

// ── The layout ────────────────────────────────────────────────────────────────
// A letter on Tidlly letterhead: a teal band with the wordmark and the email's
// kind, a white card, a footer on the cream page. Light values here; the dark
// ones only in the <style> block.
const C = {
  page: '#faf4e8',
  card: '#ffffff',
  band: '#0e3b3f',
  onBand: '#f2e3c6',
  fg: '#082527',
  muted: '#4d6567',
  border: '#e7dcc8',
  soft: '#f5eee2',
  primary: '#0e3b3f',
  onPrimary: '#f2e3c6',
  token: '#f2e3c6',
  warning: '#b54708',
  warningSoft: '#fdefe2',
  success: '#1d7a3c',
  successSoft: '#e3f5e8',
  danger: '#cc1f2f',
  dangerSoft: '#fdecec',
};
const FONT_EN =
  "'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const FONT_AR =
  "'IBM Plex Sans Arabic', 'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Tahoma, 'Geeza Pro', Arial, sans-serif";

// The bar and tint of a chip (notice, quote, digest item)
const TONES: Record<Tone, { bar: string; tint: string }> = {
  neutral: { bar: C.primary, tint: C.soft },
  warning: { bar: C.warning, tint: C.warningSoft },
  success: { bar: C.success, tint: C.successSoft },
  danger: { bar: C.danger, tint: C.dangerSoft },
};

// What every block needs: the strings, the font and which side is the start
interface Ctx {
  t: EmailStrings;
  font: string;
  start: string;
  end: string;
  ar: boolean;
}

const block = (b: Block, x: Ctx) => {
  const { t, font, start, end, ar } = x;
  const body = ar ? 'font-size:16px;line-height:28px;' : 'font-size:16px;line-height:26px;';
  const small = ar ? 'font-size:15px;line-height:26px;' : 'font-size:15px;line-height:24px;';
  const text = `font-family:${font};color:${C.fg};text-align:${start};`;
  // the only physical values that swap with the direction
  const barRadius = t.dir === 'rtl' ? '0 3px 3px 0' : '3px 0 0 3px';
  const chipRadius = t.dir === 'rtl' ? '10px 0 0 10px' : '0 10px 10px 0';
  const chip = (tone: Tone, content: string) =>
    `<td class="bar-${tone}" width="3" bgcolor="${TONES[tone].bar}" style="width:3px;background:${TONES[tone].bar};border-radius:${barRadius};font-size:0;line-height:0;">&nbsp;</td><td class="chip-${tone}" bgcolor="${TONES[tone].tint}" style="background:${TONES[tone].tint};border-radius:${chipRadius};padding:12px 16px;text-align:${start};">${content}</td>`;

  if ('p' in b) {
    return `<p class="fg" style="margin:0 0 20px;${text}${body}">${b.p}</p>`;
  }
  if ('note' in b) {
    return `<p class="muted" style="margin:0 0 20px;font-family:${font};color:${C.muted};text-align:${start};font-size:14px;line-height:${ar ? 24 : 22}px;">${b.note}</p>`;
  }
  if ('raw' in b) {
    return `<div class="fg" style="margin:0 0 20px;${text}${body}">${b.raw}</div>`;
  }
  if ('steps' in b) {
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" dir="${t.dir}" style="margin:0 0 12px;">${b.steps
      .map(
        (item, i) =>
          `<tr><td width="42" valign="top" style="width:42px;padding:0 0 12px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0" dir="${t.dir}"><tr><td class="tok" width="28" height="28" align="center" valign="middle" bgcolor="${C.token}" style="width:28px;height:28px;background:${C.token};border-radius:14px;font-family:${FONT_EN};font-size:14px;line-height:28px;font-weight:700;color:${C.primary};text-align:center;">${i + 1}</td></tr></table></td><td class="fg" valign="top" style="${text}${body}padding:1px 0 12px;">${item}</td></tr>`
      )
      .join('')}</table>`;
  }
  if ('list' in b) {
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" dir="${t.dir}" style="margin:0 0 14px;">${b.list
      .map(
        (item) =>
          `<tr><td width="22" valign="top" style="width:22px;padding:${ar ? 11 : 10}px 0 0;"><table role="presentation" cellpadding="0" cellspacing="0" border="0" dir="${t.dir}"><tr><td class="dot" width="6" height="6" bgcolor="${C.primary}" style="width:6px;height:6px;background:${C.primary};border-radius:3px;font-size:0;line-height:0;">&nbsp;</td></tr></table></td><td class="fg" valign="top" style="${text}${body}padding:0 0 6px;">${item}</td></tr>`
      )
      .join('')}</table>`;
  }
  if ('rows' in b) {
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" dir="${t.dir}" class="rule" style="margin:0 0 20px;border-top:1px solid ${C.border};">${b.rows
      .map(
        ([label, value]) =>
          `<tr><td class="muted rule" valign="top" style="font-family:${font};color:${C.muted};font-size:14px;line-height:22px;padding:11px 0;border-bottom:1px solid ${C.border};text-align:${start};">${label}</td><td class="fg rule" valign="top" style="font-family:${font};color:${C.fg};font-size:14px;line-height:22px;font-weight:600;padding:11px 0;border-bottom:1px solid ${C.border};text-align:${end};">${value}</td></tr>`
      )
      .join('')}</table>`;
  }
  if ('items' in b) {
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" dir="${t.dir}" style="margin:0 0 14px;">${b.items
      .map(
        (item) =>
          `<tr><td style="padding:0 0 8px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" dir="${t.dir}"><tr>${chip(
            'neutral',
            `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" dir="${t.dir}"><tr>${
              item.icon
                ? `<td width="40" valign="middle" style="width:40px;"><img src="${esc(item.icon)}" width="28" height="28" alt="${esc(item.iconAlt || '')}" style="display:block;border:0;width:28px;height:28px;border-radius:7px;"></td>`
                : ''
            }<td class="fg" valign="middle" style="${text}${small}">${item.html}</td>${
              item.link
                ? `<td valign="middle" style="padding-${start}:16px;text-align:${end};white-space:nowrap;font-family:${font};font-size:14px;line-height:22px;font-weight:600;"><a href="${esc(item.link)}" class="link" style="color:${C.primary};text-decoration:underline;">${t.digest.link}</a></td>`
                : ''
            }</tr></table>`
          )}</tr></table></td></tr>`
      )
      .join('')}</table>`;
  }
  // notice or quote: a chip with an optional label above the text (a quote
  // keeps the direction and the line breaks of what it quotes)
  const label = b.label
    ? `<p class="muted" style="margin:0 0 2px;font-family:${font};color:${C.muted};font-size:13px;line-height:20px;text-align:${start};">${b.label}</p>`
    : '';
  const content =
    'quote' in b
      ? `<p class="fg" dir="auto" style="margin:0;${text}${small}white-space:pre-wrap;word-break:break-word;">${b.quote}</p>`
      : `<p class="fg" style="margin:0;${text}${small}">${b.notice}</p>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" dir="${t.dir}" style="margin:0 0 20px;"><tr>${chip(
    ('notice' in b && b.tone) || 'neutral',
    label + content
  )}</tr></table>`;
};

const button = (label: string, url: string, x: Ctx) => {
  const href = esc(url);
  // VML for Outlook on Windows, a padded link everywhere else
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" dir="${x.t.dir}" class="btn-wrap" style="margin:4px 0 28px;"><tr><td align="${x.start}">
<!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${href}" style="height:50px;v-text-anchor:middle;width:260px;" arcsize="20%" stroke="f" fillcolor="${C.primary}"><w:anchorlock/><center style="color:${C.onPrimary};font-family:Arial,sans-serif;font-size:16px;font-weight:bold;">${label}</center></v:roundrect><![endif]-->
<!--[if !mso]><!--><a href="${href}" class="btn" style="display:inline-block;background:${C.primary};color:${C.onPrimary};font-family:${x.font};font-size:16px;font-weight:700;line-height:22px;text-decoration:none;padding:14px 28px;border-radius:10px;mso-hide:all;">${label}</a><!--<![endif]-->
</td></tr></table>`;
};

// The band: the wordmark (or another instance's mark and name) and the email's kind
const header = (brand: EmailBrand, c: EmailContent, x: Ctx) => {
  const { t, font, start, end } = x;
  // with images blocked, the alt text reads "Tidlly" in sand on the band
  const logo = ownBrand(brand)
    ? `<a href="${esc(brand.appUrl)}" style="text-decoration:none;"><img src="${esc(brand.wordmarkUrl)}" width="110" height="48" alt="Tidlly" class="wordmark" style="display:block;border:0;width:110px;height:48px;font-family:Georgia,'Times New Roman',serif;font-size:30px;line-height:48px;font-weight:700;color:${C.onBand};"></a>`
    : `<table role="presentation" cellpadding="0" cellspacing="0" border="0" dir="${t.dir}"><tr><td valign="middle"><a href="${esc(brand.appUrl)}" style="text-decoration:none;"><img src="${esc(brand.logoUrl)}" width="40" height="40" alt="" style="display:block;border:0;width:40px;height:40px;border-radius:9px;"></a></td><td valign="middle" style="padding:0 12px;font-family:${font};font-size:20px;line-height:26px;font-weight:700;color:${C.onBand};">${esc(brand.name)}</td></tr></table>`;
  return `<tr><td class="band" bgcolor="${C.band}" style="background:${C.band};border-radius:14px 14px 0 0;padding:26px 40px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" dir="${t.dir}"><tr>
<td valign="middle" align="${start}" style="text-align:${start};">${logo}</td>
<td valign="middle" align="${end}" style="text-align:${end};font-family:${font};font-size:13px;line-height:20px;font-weight:500;color:${C.onBand};">${t.header.category[c.category]}</td>
</tr></table>
</td></tr>`;
};

// On the page colour: why this email came, where to ask, then the mark and the
// company. The mark stands alone: the word "Tidlly" is never set beside it.
const footer = (brand: EmailBrand, c: EmailContent, x: Ctx) => {
  const { t, font, start, ar } = x;
  const line = (html: string, marginBottom: number) =>
    `<p class="muted" style="margin:0 0 ${marginBottom}px;font-family:${font};font-size:13px;line-height:${ar ? 22 : 20}px;color:${C.muted};text-align:${start};">${html}</p>`;
  const manageUrl = `${brand.appUrl.replace(/\/$/, '')}/settings?tab=notifications`;
  return `<tr><td class="foot" style="padding:28px 40px 0;text-align:${start};">
${line(t.footer.reason[c.category], 4)}
${
  brand.supportEmail && c.category !== 'internal'
    ? line(
        t.footer.help(
          `<a href="mailto:${esc(brand.supportEmail)}" class="muted" dir="ltr" style="color:${C.muted};text-decoration:underline;">${esc(brand.supportEmail)}</a>`
        ),
        0
      )
    : ''
}
${
  c.manage
    ? `<p style="margin:12px 0 0;font-family:${font};font-size:13px;line-height:20px;text-align:${start};"><a href="${esc(manageUrl)}" class="link" style="color:${C.primary};font-weight:600;text-decoration:underline;">${t.footer.manage}</a></p>`
    : ''
}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" dir="${t.dir}" style="margin:22px 0 0;"><tr><td class="rule" style="border-top:1px solid ${C.border};font-size:0;line-height:0;height:1px;">&nbsp;</td></tr></table>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" dir="${t.dir}" style="margin:18px 0 0;"><tr>
<td valign="middle" width="40" style="width:40px;"><img src="${esc(brand.logoUrl)}" width="28" height="28" alt="" style="display:block;border:0;width:28px;height:28px;border-radius:7px;"></td>
<td valign="middle" class="muted" dir="ltr" style="font-family:${FONT_EN};font-size:12px;line-height:18px;color:${C.muted};text-align:${start};">${ownBrand(brand) ? '' : `${esc(brand.name)}, `}${esc(brand.company)}</td>
</tr></table>
</td></tr>`;
};

const layout = (
  lang: EmailLanguage,
  t: EmailStrings,
  brand: EmailBrand,
  c: EmailContent
) => {
  const ar = t.dir === 'rtl';
  const x: Ctx = {
    t,
    font: ar ? FONT_AR : FONT_EN,
    start: ar ? 'right' : 'left',
    end: ar ? 'left' : 'right',
    ar,
  };
  const titleSize = ar
    ? 'font-size:26px;line-height:40px;'
    : 'font-size:28px;line-height:36px;letter-spacing:-0.01em;';

  return `${RENDERED_EMAIL_MARKER}
<!DOCTYPE html>
<html lang="${lang}" dir="${t.dir}" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="X-UA-Compatible" content="IE=edge">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<meta name="format-detection" content="telephone=no, date=no, address=no, email=no">
<title>${esc(c.subject)}</title>
<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=IBM+Plex+Sans+Arabic:wght@400;500;700&display=swap" rel="stylesheet">
<style>
  body { margin:0; padding:0; width:100% !important; -webkit-text-size-adjust:100%; }
  a { color:${C.primary}; }
  @media (max-width: 620px) {
    .container { width:100% !important; }
  }
  @media (max-width: 480px) {
    .outer { padding:16px 8px 24px !important; }
    .band { padding:20px 24px !important; }
    .wordmark { width:92px !important; height:40px !important; }
    .card { padding:28px 24px 24px !important; }
    .foot { padding:24px 24px 0 !important; }
    .title { font-size:24px !important; line-height:32px !important; }
    .title-ar { font-size:23px !important; line-height:36px !important; }
    .btn-wrap { width:100% !important; }
    .btn { display:block !important; text-align:center !important; }
  }
  @media (prefers-color-scheme: dark) {
    .page { background:#061a1c !important; }
    .band { background:#0e3b3f !important; }
    .card { background:#0b2629 !important; border-color:#17393c !important; }
    .fg, .fg p, .fg td, .fg strong { color:#faf4e8 !important; }
    .muted, .muted a { color:#a7bbbc !important; }
    .link { color:#f2e3c6 !important; }
    .rule { border-color:#17393c !important; }
    .btn { background:#f2e3c6 !important; color:#082527 !important; }
    .tok { background:#17393c !important; color:#f2e3c6 !important; }
    .dot, .bar-neutral { background:#f2e3c6 !important; }
    .chip-neutral { background:#123134 !important; }
    .bar-warning { background:#ff9f5a !important; }
    .chip-warning { background:#2e1a0b !important; }
    .bar-success { background:#5bd47f !important; }
    .chip-success { background:#10291a !important; }
    .bar-danger { background:#ff6b6b !important; }
    .chip-danger { background:#2f1214 !important; }
  }
  [data-ogsb] .page { background:#061a1c !important; }
  [data-ogsb] .band { background:#0e3b3f !important; }
  [data-ogsb] .card { background:#0b2629 !important; border-color:#17393c !important; }
  [data-ogsb] .chip-neutral { background:#123134 !important; }
  [data-ogsb] .chip-warning { background:#2e1a0b !important; }
  [data-ogsb] .chip-success { background:#10291a !important; }
  [data-ogsb] .chip-danger { background:#2f1214 !important; }
  [data-ogsb] .btn { background:#f2e3c6 !important; }
  [data-ogsb] .tok { background:#17393c !important; }
  [data-ogsc] .fg, [data-ogsc] .fg p, [data-ogsc] .fg td { color:#faf4e8 !important; }
  [data-ogsc] .muted, [data-ogsc] .muted a { color:#a7bbbc !important; }
  [data-ogsc] .link, [data-ogsc] .tok { color:#f2e3c6 !important; }
  [data-ogsc] .btn { color:#082527 !important; }
</style>
</head>
<body class="page" dir="${t.dir}" style="margin:0;padding:0;background:${C.page};">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:${C.page};opacity:0;">${esc(c.preheader)}&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" dir="${t.dir}" class="page" bgcolor="${C.page}" style="background:${C.page};">
<tr><td align="center" class="outer" style="padding:32px 12px 40px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" dir="${t.dir}" class="container" style="width:600px;max-width:600px;">
${header(brand, c, x)}
<tr><td class="card" bgcolor="${C.card}" style="background:${C.card};border:1px solid ${C.border};border-top:0;border-radius:0 0 14px 14px;padding:36px 40px 32px;text-align:${x.start};">
<h1 class="fg ${ar ? 'title-ar' : 'title'}" style="margin:0 0 12px;font-family:${x.font};${titleSize}font-weight:700;color:${C.fg};text-align:${x.start};">${c.title}</h1>
${c.blocks.map((b) => block(b, x)).join('\n')}
${c.button ? button(c.button.label, c.button.url, x) : ''}
${
  c.button
    ? `<p class="muted" style="margin:0;font-family:${x.font};font-size:12px;line-height:${ar ? 20 : 18}px;color:${C.muted};text-align:${x.start};">${t.footer.buttonFallback}<br><a href="${esc(c.button.url)}" class="muted" dir="ltr" style="color:${C.muted};text-decoration:underline;word-break:break-all;">${esc(c.button.url)}</a></p>`
    : ''
}
</td></tr>
${footer(brand, c, x)}
</table>
</td></tr>
</table>
</body>
</html>`;
};

export const renderEmail = <T extends EmailTemplate>(
  template: T,
  lang: EmailLanguage,
  brand: EmailBrand,
  data: EmailTemplateData<T>
) => {
  const t = emailStrings[lang];
  const builder = templates[template] as (
    t: EmailStrings,
    f: Format,
    d: EmailTemplateData<T>
  ) => EmailContent;
  const content = builder(t, formatFor(t, brand), data);
  return { subject: content.subject, html: layout(lang, t, brand, content) };
};
