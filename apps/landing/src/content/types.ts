import type { IconName } from '@/components/icons';
import type { ClientAuth, ClientKind, ClientTier, McpTool } from '@/lib/aiClients';
import type { FeatureKey } from '@/lib/plans';
import type { FeatureSlug } from '@/lib/routes';
import type { ShotId } from '@/lib/shots';

export type Lang = 'en' | 'ar';

/** Which refund wording the Refund Policy shows: a refund window on the first payment, or no
    refunds except where the law requires (NEXT_PUBLIC_REFUND_DAYS=0). See lib/config.ts. */
export type RefundMode = 'window' | 'none';

/** A paragraph or a bulleted list of a legal document. `{token}` marks a company value or a
    link (lib/config.ts); `when` keeps the block only for one refund wording. */
export type LegalBlock = string | { text: string; when?: RefundMode } | { list: string[]; when?: RefundMode };

export interface LegalSection {
  /** The anchor, the same in both languages. */
  id: string;
  title: string;
  body: LegalBlock[];
}

export interface LegalDoc {
  metaTitle: string;
  metaDescription: string;
  title: string;
  sub: string;
  sections: LegalSection[];
}

/** The company values the legal pages read from NEXT_PUBLIC_LEGAL_* (lib/config.ts). */
export type LegalValueKey = 'company' | 'state' | 'address' | 'email' | 'law' | 'venue' | 'refundDays' | 'aiProviders' | 'emailProvider' | 'hostingProvider' | 'analytics';
/** Links a legal text can name: the legal pages themselves, the platform policies and Tidlly's
    source code. */
export type LegalLinkKey =
  | 'terms'
  | 'privacy'
  | 'refund'
  | 'contact'
  | 'deleteAccount'
  | 'youtubeTerms'
  | 'googlePrivacy'
  | 'googleUserData'
  | 'googlePermissions'
  | 'linkedinTerms'
  | 'metaTerms'
  | 'stripePrivacy'
  | 'source';

export interface LegalCopy {
  crumb: string;
  /** "{date}" is the last-updated date. */
  updated: string;
  toc: string;
  /** Arabic only: the English version prevails. */
  prevails?: string;
  /** Shown, marked, where a company value isn't set yet. */
  placeholders: Record<LegalValueKey, string>;
  links: Record<LegalLinkKey, string>;
  /** Under the pricing table: "{terms}" and "{refund}" become links. */
  pricingAgree: string;
  terms: LegalDoc;
  privacy: LegalDoc;
  refund: LegalDoc;
  contact: LegalDoc;
  /** /delete-account: how to delete an account (Google Play needs a public URL for this). */
  deleteAccount: LegalDoc;
}

export interface Faq {
  title: string;
  content: string;
  /** Shown only while the app has a free plan (GET /instance/settings `freePlan`). */
  ifFreePlan?: boolean;
}

/** A page's own title and description, for <title>, the meta description and Open Graph. */
export interface PageMeta {
  title: string;
  description: string;
}

/** A section heading with its supporting line. */
export interface Head {
  title: string;
  sub: string;
}

/** A card or link entry for a tool. */
export interface FeatureNav {
  label: string;
  blurb: string;
}

/** A tool's section on /features (anchor #<slug>). Its icon and screenshot, if any, live in
    lib/features.ts. */
export interface FeatureCopy {
  nav: FeatureNav;
  title: string;
  body: string;
  points: string[];
  /** The tool's question for the page's FAQ. */
  faq: Faq;
}

/** One card of the home page's power grid: "Via <tool>" and a line of copy. */
export interface PowerCard {
  title: string;
  body: string;
}

/** A node on the workflow canvas: its name and the line under it. */
export interface PowerNode {
  name: string;
  note: string;
}

/** One conversation with the agent, the way the chat shows it. */
export interface ChatDemo {
  lang: Lang;
  prompt: string;
  tools: { tool: string; label: string }[];
  reply: string;
  /** The posts it scheduled: channel icon slug, channel name, first words, time. */
  posts: { net: string; name: string; text: string; when: string }[];
}

/** One network's page. Limits and flags come from lib/channels.ts; this is only the words. */
export interface ChannelCopy {
  /** The network's name in this language, when it differs from the brand spelling. */
  name?: string;
  title: string;
  description: string;
  h1: string;
  intro: string;
  /** What you can schedule there: post types and per-network settings the app offers. */
  formats: string[];
  /** The network's media rules, in plain words (from the provider's @Rules). */
  media: string;
  /** Variants of the character limit, when there are any. */
  limitNote?: string;
  /** Replace the shared character-limit question and closing line where "{name}" doesn't read
      well in them (a company page, a video). */
  limitQ?: string;
  ctaTitle?: string;
  features: { title: string; body: string }[];
  faq: Faq[];
  /** The sample post typed into the composer for this network's screenshot (see
      docs/tidlly/demo-data.md); only networks with a screenshot have one. */
  sample?: string;
}

export interface ChannelsDict {
  meta: PageMeta;
  index: Head & {
    /** The networks with a page (lib/channels.ts CHANNELS). */
    focus: Head;
    /** Everything else, as a compact list (OTHER_CHANNELS and MORE_CHANNELS). */
    more: Head;
  };
  /** Local spellings of networks without a page (lib/channels.ts OTHER_CHANNELS), where this
      language doesn't use the brand name. */
  others: Record<string, { name: string }>;
  page: {
    start: string;
    factsTitle: string;
    limit: string;
    editor: string;
    editors: Record<'normal' | 'markdown' | 'html', string>;
    comments: string;
    commentsValue: { yes: string; text: string; no: string };
    formatsTitle: string;
    mediaTitle: string;
    featuresTitle: string;
    /** Reasons every channel page lists. In `body`, "{agent}", "{claude}" and "{chatgpt}" become
        links to the AI agent, Claude and ChatGPT pages. */
    shared: { icon: IconName; title: string; body: string }[];
    /** The link text for "{agent}" in `shared`: the AI agent page. */
    agentName: string;
    /** Caption under the composer screenshot; "{name}" is the network. */
    previewTitle: string;
    previewSub: string;
    faqTitle: string;
    relatedTitle: string;
    /** "{name}" is replaced with the network's name. */
    ctaTitle: string;
    ctaBody: string;
    limitQ: string;
    limitA: string;
    scheduleQ: string;
    scheduleA: string;
  };
  items: Record<string, ChannelCopy>;
}

/** One AI client's page, in one language. Steps, codes and docs links live in
    lib/aiClients.ts; this is only the words. */
export interface AiClientCopy {
  title: string;
  description: string;
  h1: string;
  /** Three short lines under the H1. */
  bullets: string[];
  /** What the client is, in a few words, for cards and the menu. */
  blurb: string;
  /** The text of each step of each connection method, in the order lib/aiClients.ts lists them.
      The first method's steps are the numbered row under the Connect card. */
  methods: Partial<Record<ClientAuth, { label: string; how: string; steps: string[] }>>;
  /** The Connect card: what to do with the snippet it shows. */
  connect: { title: string; body: string };
  /** The conversation the hero draws inside the client. */
  demo: ChatDemo;
  /** The short exchange in the Ask card, and the channel slugs it went to. */
  ask: { prompt: string; reply: string; nets: string[] };
  /** "Also try" chips under the Ask card. */
  alsoTry: string[];
  /** The comparison table: `head` names the columns, the first being the row labels. */
  compare: { title: string; sub: string; head: string[]; rows: string[][]; note: string };
  /** Four example requests across the focus networks; `nets` are channel slugs for the icons. */
  prompts: { tag: string; nets: string[]; title: string; text: string; lang: Lang }[];
  /** This client beside its siblings. `href` is 'self', 'agent' (the AI agent page) or another
      client's slug. */
  versus: { title: string; sub: string; items: { name: string; body: string; href: string }[] };
  /** Notes that apply to this client only (plans, where the setting lives). */
  notes: string[];
  /** The "Something not working?" checks. */
  trouble: string[];
  faq: Faq[];
}

/** The page of a client whose vendor doesn't document adding your own MCP server (tier `vague`
    or `none` in lib/aiClients.ts): what the vendor's pages say and don't say, and what works
    today. It claims no connection. The vendor's quoted lines and links are in lib/aiClients.ts. */
export interface AiClientStatusCopy {
  title: string;
  description: string;
  h1: string;
  /** Three short lines under the H1, each true today. */
  bullets: string[];
  /** Where the client stands, in a few words, for cards. */
  blurb: string;
  /** "Where things stand": the verdict in a sentence or two, then what the vendor documents
      and what it doesn't. */
  stand: { summary: string; documented: string[]; missing: string[] };
  /** "What you can do today": the lead-in, then the options, the documented ones first. */
  today: { body: string; points: string[] };
  /** The text of each step of each route the vendor does document (lib/aiClients.ts), if any. */
  methods: Partial<Record<ClientAuth, { label: string; how: string; steps: string[] }>>;
  faq: Faq[];
}

export interface AiClientsDict {
  /** Labels shared by every client page; "{name}" is the client's name, "{n}" the number of steps. */
  page: {
    /** "{name} + tidlly": the hero chip, and the eyebrow on the Open Graph card. */
    eyebrow: string;
    start: string;
    stepsLink: string;
    /** The small print under the hero buttons, then the link to the AI agent page. */
    smallPrint: string;
    smallPrintLink: string;
    connectTitle: string;
    connectSub: string;
    /** The client window in the hero: its status line and input placeholder. */
    frameOnline: string;
    frameInput: string;
    connectLabel: string;
    connectTime: string;
    askLabel: string;
    askLive: string;
    askTitle: string;
    askBody: string;
    /** Under the reply in the Ask card, before the channel icons. */
    via: string;
    alsoTry: string;
    /** Before the links to the vendor's own documentation. */
    docs: string;
    /** Above a second way to connect, under the comparison table. */
    otherMethod: string;
    orbitTitle: string;
    orbitSub: string;
    canTitle: string;
    canSub: string;
    mcpTitle: string;
    mcpSub: string;
    mcpCardTitle: string;
    mcpCardBody: string;
    mcpPoints: string[];
    mcpCodeLabel: string;
    /** What each MCP tool does, by tool name (lib/aiClients.ts MCP_TOOLS), for the code window. */
    mcpTools: Record<McpTool, string>;
    promptsTitle: string;
    promptsSub: string;
    channelsTitle: string;
    channelsSub: string;
    channelsNote: string;
    /** Marks this page's card in the "versus" section. */
    thisPage: string;
    helpTitle: string;
    costTitle: string;
    costBody: string;
    costLink: string;
    securityTitle: string;
    securityBody: string;
    troubleTitle: string;
    faqTitle: string;
    relatedTitle: string;
    allClients: string;
    /** The related line: its label, and when the steps were last checked ("{date}" is the
        client's `checked` date). */
    relatedLabel: string;
    updated: string;
    ctaTitle: string;
    ctaBody: string;
    /** Questions every client page answers, after its own. */
    sharedFaq: Faq[];
  };
  /** Labels shared by the status pages; "{name}" is the client's name, "{date}" the day its
      vendor's docs were read. None of them says the client connects. */
  statusPage: {
    /** "{name} and tidlly": the hero chip, and the eyebrow on the Open Graph card. */
    eyebrow: string;
    start: string;
    standLink: string;
    /** The small print under the hero buttons, then the link to the agent page's list of tools. */
    smallPrint: string;
    smallPrintLink: string;
    /** The tier, as a chip on the status card. */
    tiers: Record<Exclude<ClientTier, 'documented'>, string>;
    standTitle: string;
    standSub: string;
    documentedTitle: string;
    missingTitle: string;
    /** Above the vendor's quoted lines, and the date under them. */
    quotesTitle: string;
    checked: string;
    todayTitle: string;
    /** Above the steps of a route the vendor documents. */
    methodTitle: string;
    /** Above the card that links to the closest client with documented steps ("{name}"). */
    siblingTitle: string;
    /** The card with Tidlly's MCP address, for any tool that documents adding one. */
    addressTitle: string;
    addressBody: string;
    addressLabel: string;
    addressLink: string;
    ctaTitle: string;
    ctaBody: string;
  };
  /** Group titles of the "Works with" grid on the AI agent page. */
  kinds: Record<ClientKind, string>;
  /** The documented clients' pages. */
  items: Record<string, AiClientCopy>;
  /** The status pages. */
  status: Record<string, AiClientStatusCopy>;
}

/** The words of the home page's calendar demo (components/CalendarDemo.tsx). The demo week is
    fixed (Monday 12 to Friday 16 October 2026, "now" on Wednesday at 11:20) so the server and
    the browser draw the same thing. */
export interface CalendarDemoCopy {
  /** The demo's accessible name, and how to move a post with the keyboard. */
  label: string;
  keyboardHint: string;
  range: string;
  month: string;
  views: { label: string; week: string; month: string; board: string };
  filtersLabel: string;
  /** The five days of the week view, short ("Mon 12") and long ("Monday, Oct 12"). */
  days: { short: string; long: string }[];
  /** Monday to Sunday, for the month view's header. */
  weekdays: string[];
  today: string;
  now: string;
  status: { draft: string; scheduled: string; published: string };
  upNext: string;
  actions: { edit: string; duplicate: string; preview: string; delete: string };
  /** "+{n} more" under a full day in the month view. */
  more: string;
  /** What the drag callout says after a move: "{when}" is the new day and time. */
  moved: string;
  refusedPast: string;
  refusedPublished: string;
}

/** Tidlly Partners, the referral and affiliate program (lib/config.ts REFERRAL_PROGRAM): the
    home page section, the /partners page and the links to it. In the app the same program is
    the Invite & earn screen. The page's FAQ feeds FAQPage data. */
export interface ReferralCopy {
  /** The program's name, for the eyebrow, the footer link and the breadcrumb. */
  name: string;
  meta: PageMeta;
  /** The home page section. */
  title: string;
  sub: string;
  more: string;
  /** The home card's caption over the worked example; "{plan}" is the popular plan's name. */
  exampleTitle: string;
  /** The accessible name of the sum (customers × price × months × rate). */
  sumLabel: string;
  /** The commission tiers: from `n` paying customers the partner earns `percent`. `from` says
      "from n paying customers" in the right plural form for `n`; `fromShort` is the same in a
      few characters, for the calculator's narrow zones. */
  ladderLabel: string;
  rungs: { n: number; percent: number; from: string; fromShort: string }[];
  /** What the invited friend gets (home section). */
  friend: string;
  /** How a partner is paid (home section). */
  payout: string;
  /** The callout on the home section's mockup. */
  homeNote: string;
  /** Under the pricing table. */
  pricingLink: string;
  /** Labels and example values for the mockups of the app's Invite & earn screen (PartnerMocks).
      The labels are the app's own (translation.json, tdw_ref_* and friends); keep them in step. */
  demo: {
    example: string;
    alt: { hero: string; link: string; share: string; ledger: string; board: string; payout: string; home: string };
    link: { title: string; terms: string; copy: string; share: string; codeTitle: string; code: string; codeHint: string; facts: { label: string; value: string; sub: string }[] };
    activity: { title: string; range: string; clicks: string; signups: string; paying: string };
    earnings: { title: string; settings: string; upcoming: string; paid: string; rate: string; next: string };
    tabs: { quickstart: string; earnings: string; leaderboard: string; faq: string; resources: string; settings: string };
    board: { rank: string; partner: string; earnings: string; you: string; names: string[]; note: string };
    friends: { title: string; friend: string; joined: string; firstPaid: string; status: string; byCode: string; paying: string; signedUp: string; initials: string[] };
    ledger: { pending: string; pendingHint: string; available: string; availableHint: string; paidOut: string; title: string; date: string; type: string; status: string; amount: string; commission: string; hold: string; ready: string; paid: string };
    share: { title: string; they: string; theyValue: string; you: string; youValue: string; networks: string[]; message: string; button: string };
    payout: { title: string; desc: string; balance: string; recommended: string; balanceDesc: string; current: string; cash: string; cashDesc: string; setup: string };
  };
  page: {
    title: string;
    sub: string;
    /** The main button: Invite & earn in the app, through sign-up for a new visitor. */
    start: string;
    /** The second button, to the estimate. */
    estimateLink: string;
    /** Under the buttons. */
    startNote: string;
    /** The two callouts on the hero mockup: the link, then the rate. */
    heroNotes: string[];
    /** What Invite & earn in the app gives a partner in the first two steps; `step` is the step it
        sits under. The tracking tools are under `inside`. */
    tools: { icon: IconName; step: 1 | 2; title: string; body: string }[];
    /** Who the program suits. */
    whoTitle: string;
    whoSub: string;
    who: { icon: IconName; title: string; body: string }[];
    /** The earnings estimate: a plan and a number of paying customers give 12 months of
        commission at today's monthly prices. "{n}" is the count, "{percent}" the rate and
        "{amount}" the balance value; `customers` is by plural form (Intl.PluralRules). */
    estimate: {
      title: string;
      sub: string;
      planLabel: string;
      countLabel: string;
      customers: Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };
      /** Over the result. */
      earn: string;
      total: string;
      rate: string;
      balance: string;
      /** The sum's terms: "{price}" is the plan's monthly price, "{percent}" the rate with its sign. */
      priceTerm: string;
      monthsTerm: string;
      rateTerm: string;
      note: string;
      /** The fact block beside the result. */
      limit: { title: string; body: string };
    };
    stepsTitle: string;
    /** Under the steps' heading. */
    stepsSub: string;
    steps: { title: string; body: string }[];
    /** The callout on the share dialog (step 2): what the friend gets. */
    friendPerk: string;
    /** The callout on the ledger mockup (step 3). */
    holdNote: string;
    /** The tracking tools, under the leaderboard mockup. */
    inside: { title: string; sub: string; note: string; items: { icon: IconName; title: string; body: string }[] };
    /** The rate track's heading and note: the note sits under the calculator's zones; both head
        the section when there are no paid plans to estimate from. */
    ladderTitle: string;
    ladderSub: string;
    /** How a commission becomes money: three stages, then the two ways to take it. */
    pay: {
      title: string;
      sub: string;
      stages: { title: string; body: string }[];
      defaultTag: string;
      balance: { title: string; figure: string; body: string };
      cash: { title: string; figure: string; body: string };
      choose: string;
    };
    rulesTitle: string;
    rules: { title: string; body: string }[];
    /** Under the rules, to the Terms' program section. */
    rulesMore: string;
    faqTitle: string;
    faq: Faq[];
    ctaTitle: string;
    ctaBody: string;
    /** The closing section's second button, to the Terms. */
    ctaTerms: string;
  };
}

/** One comparison page: Tidlly against another tool, in one language. Facts about the other
    tool live in lib/compare.ts with their source and date; Tidlly's prices come from the live
    plans at render time. */
export interface CompareCopy {
  title: string;
  description: string;
  h1: string;
  intro: string;
  /** One line for the /compare index card. */
  blurb: string;
  /** The tool's row in the /compare index table, in a few words each, saying the same as
      `compare.rows`: its free plan, Arabic interface, connection to AI assistants (MCP) and the
      plans with approval workflows. `free` can use "{freeChannels}" (lib/compare.ts); `trial`
      replaces the trial in days for a tool whose trial isn't counted in days. */
  glance: { free: string; trial?: string; arabic: string; mcp: string; approvals: string };
  /** Who should pick which, the other tool first. */
  chooseThem: { title: string; items: string[] };
  chooseUs: { title: string; items: string[] };
  /** The features table, the same shape as an AI client page's: `head` names the columns,
      the first being the row labels. Only facts read on the other tool's own pages. */
  compare: { title: string; sub: string; head: string[]; rows: string[][]; note: string };
  /** The price table at three sizes. `sizes` label the rows (lib/compare.ts COMPARE_SIZES);
      `note` is about the other tool only. */
  pricing: { title: string; sub: string; sizes: string[]; note: string };
  sections: { title: string; body: string[] }[];
  faq: Faq[];
}

export interface CompareDict {
  /** The /compare index. */
  meta: PageMeta;
  index: Head & {
    /** Every tool in one table, Tidlly first. `head` names the columns: the tool, free plan,
        free trial, Arabic interface, AI assistants, approvals and the price at
        `pricing.sizes[1]` of each comparison. `days` is the trial by plural form ("{n}"),
        `noTrial` stands in for a trial of 0 days, and `notStated` for one the tool's pages don't
        mention. `us` is Tidlly's row; `us.free` takes
        "{n}" channels from the live free plan, `freeNo` when there is none. */
    table: {
      title: string;
      sub: string;
      head: string[];
      days: Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };
      noTrial: string;
      notStated: string;
      us: { name: string; free: string; freeNo: string; arabic: string; mcp: string; approvals: string };
      note: string;
    };
    /** The cards linking to each comparison. */
    cards: Head;
  };
  /** Labels every comparison page shares. In every comparison's copy, "{trial}", "{freeChannels}",
      "{freePosts}", "{essentials}", "{essentialsYearly}" and "{teamYearly}" (per channel), and
      "{entryPerUser}", "{teamPerUser}" and "{teamPerUserYearly}" (per user), "{extraChannel}"
      (an extra channel on the cheapest plan), "{entryPlan}" and "{teamPlan}" (whole-plan prices),
      and "{entryPrice}" and "{teamPrice}" (the first monthly total of the cheapest and the team
      plan) are filled from
      lib/compare.ts, so each number about the other tool is typed once. */
  page: {
    /** The /compare index's name in the breadcrumb. */
    crumb: string;
    start: string;
    faqTitle: string;
    /** The name of the closing section about the sources. */
    about: string;
    /** The price table's column heads: the size, Tidlly, the other tool ("{name}"). */
    pricingHead: [string, string, string];
    /** A Tidlly price cell with a founder price: "{price}" on "{plan}" ("{regular}" and "{cap}"
        are also filled in, though the regular price isn't shown for now). */
    tidllyCell: string;
    /** A Tidlly price cell when no founder price applies. */
    tidllyCellRegular: string;
    /** Tidlly's free plan, filled in for "{ourFree}" and "{ourFreeAnswer}" in a comparison:
        with the free plan on ("{n}" is its channels, "{posts}" its posts a month), or without one. */
    freeYes: string;
    freeNo: string;
    freeAnswerYes: string;
    freeAnswerNo: string;
    /** The free plan's "{posts}": "{n}" posts a month, or unlimited ones. */
    freePosts: string;
    freePostsUnlimited: string;
    /** The other tool's cell: "{price}" (the total its pricing page shows) a month on "{plan}". */
    themCell: string;
    /** Under the price table, shown only while true: Tidlly's yearly saving ("{pct}") and the
        founder offer ("{cap}"). */
    yearlyNote: string;
    founderNote: string;
    /** Who wrote it and where the facts came from ("{name}", "{date}", and the "{source}" and
        "{contact}" links). */
    disclosure: string;
    /** The source link's text ("{name}"). */
    sourceLabel: string;
    contactLabel: string;
  };
  items: Record<string, CompareCopy>;
}

/** The English-only page about writing and scheduling in Arabic (/arabic-social-media-scheduler). */
export interface ArabicSchedulerCopy {
  meta: PageMeta;
  /** The page's name in the breadcrumb. */
  crumb: string;
  faqTitle: string;
  h1: string;
  intro: string;
  /** Where Arabic posts tend to break in a left-to-right editor. */
  problems: Head & { items: { title: string; body: string }[] };
  /** What Tidlly does about it; the composer screenshot sits beside it. */
  how: Head & { points: string[] };
  /** The other pages to read next; `lang` marks a link in the other language. */
  next: Head & { links: { href: string; label: string; body: string; lang?: Lang }[] };
  faq: Faq[];
}

/** One guide, written in one language (lib/guides.ts says which). Facts about other products
    come from the pages in its `sources`; claims about Tidlly follow the app. */
export interface GuideCopy {
  title: string;
  description: string;
  h1: string;
  intro: string;
  /** One line for the guides index card. */
  blurb: string;
  /** The answer in two or three sentences, before the details. */
  summary: string;
  /** In reading order; `id` is the anchor the contents list links to. A section can hold
      paragraphs, numbered steps, a list, and a table whose first column labels the rows. */
  sections: { id: string; title: string; body?: string[]; steps?: string[]; points?: string[]; table?: { head: string[]; rows: string[][] } }[];
  faq: Faq[];
}

export interface GuidesDict {
  /** The guides index. */
  meta: PageMeta;
  index: Head;
  /** Labels every guide shares; "{date}" is a formatted date. */
  page: {
    crumb: string;
    updated: string;
    summary: string;
    contents: string;
    sources: string;
    checked: string;
    faqTitle: string;
    start: string;
    /** On a channel page, the link to its guide ("{title}"). */
    guideLink: string;
  };
  items: Record<string, GuideCopy>;
}

/** A database post's body: the admin editor's TipTap (ProseMirror) JSON. The page renders only
    the node types and marks it knows (RichBody in pages.tsx) and drops the rest. */
export interface BlogNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: BlogNode[];
  text?: string;
  marks?: { type: string; attrs?: Record<string, unknown> }[];
}

/** One blog post, written in one language (lib/posts.ts says which and when). Its sections
    take the same parts as a guide's. A database post (lib/blog.ts) has its body in `doc`
    instead, and no sections. */
export interface PostCopy {
  title: string;
  description: string;
  h1: string;
  /** The opening paragraph, under the heading. */
  intro: string;
  /** One or two sentences for the post's card on the blog. */
  excerpt: string;
  /** The few words set large on the post's cover (lib/posts.ts gives its colour); not the
      title, which sits beside or above it. */
  cover: string;
  /** What a reader should take away, before the sections. */
  takeaways?: string[];
  /** Empty for a database post, whose body is `doc`. */
  sections: GuideCopy['sections'];
  faq?: Faq[];
  doc?: BlogNode;
  /** A database post's share title and description (Open Graph and X), which the admin can set
      apart from the search ones; a code post shares its `title` and `description`. */
  share?: { title: string; description: string };
}

export interface PostsDict {
  /** The blog index. */
  meta: PageMeta;
  index: Head & {
    /** Above the newest post's card. */
    latest: string;
    /** Above the cards of the other posts. */
    all: string;
    /** Above the guides the blog also links to, with the link to all of them. */
    guides: Head & { all: string };
  };
  /** Labels every post shares; "{date}" is a formatted date. */
  page: {
    crumb: string;
    /** The author's name as this language writes it (FOUNDER in lib/config.ts, as /about
        names them). */
    author: string;
    /** The author's role, after their name. */
    role: string;
    updated: string;
    kinds: { news: string; article: string };
    takeaways: string;
    contents: string;
    sources: string;
    checked: string;
    faqTitle: string;
    /** Above the links to the other posts. */
    more: string;
    /** The card beside a post that says what Tidlly does, with its sign-up button. */
    pitch: Head & { points: string[]; cta: string };
  };
  items: Record<string, PostCopy>;
}

export interface Dict {
  lang: Lang;
  dir: 'ltr' | 'rtl';
  /** Base path of this language: '' for English, '/ar' for Arabic. */
  base: string;
  numberLocale: string;
  meta: {
    title: string;
    description: string;
    pricingTitle: string;
    pricingDescription: string;
    /** What Tidlly is, in one sentence: the Organization description in structured data. */
    organization: string;
    ogLocale: string;
    features: PageMeta;
    agent: PageMeta;
  };
  skip: string;
  nav: {
    label: string;
    features: string;
    channels: string;
    agent: string;
    pricing: string;
    blog: string;
    /** The developer docs (DOCS_URL) in the bar. */
    docs: string;
    /** The same link where there is room to say that the docs are in English. */
    docsFull: string;
    signIn: string;
    startTrial: string;
    home: string;
    /** The home page's name as the first breadcrumb and in BreadcrumbList data: the brand
        alone ("Tidlly"), where `home` is the logo link's accessible name. */
    crumbHome: string;
    switchTo: { label: string; title: string; lang: Lang };
    theme: string;
    menu: string;
    close: string;
    breadcrumb: string;
    allChannels: string;
    /** The AI tools column of the footer, and its group in the phone menu. */
    aiClients: string;
    /** The last menu: blog, guides, comparisons, the partners program and the company pages. */
    resources: string;
    /** The small labels over the groups in the phone menu. */
    groups: { product: string; resources: string };
    /** The muted line under the Features panel, before the link. */
    featuresFoot: string;
    /** Titles and one-line descriptions of the menu rows that have no copy of their own elsewhere. */
    rows: {
      features: string; channels: string; agent: string; pricing: string;
      partners: string; blog: string; guidesTitle: string; guides: string; compareTitle: string; compare: string;
      about: string; contact: string; terms: string; privacy: string; arabicScheduler?: string;
    };
  };
  /** Feed chrome and status chips of the hero showcase cards. */
  showcase: {
    like: string;
    comment: string;
    repost: string;
    send: string;
    share: string;
    followers: string;
    now: string;
    yesterday: string;
    location: string;
    /** Under a YouTube video; "{n}" is the count. */
    views: string;
    commentsShares: string;
    status: Record<string, string>;
  };
  /** Alt text of every product screenshot, in this language. */
  shots: Record<ShotId, string>;
  /** The address bar text on framed screenshots. */
  shotUrl: string;
  hero: {
    eyebrow: string;
    title: string;
    /** The title as the hero shows it, with logo tiles: "{ai}" cycles AI tools, "{net}"
        networks. Each placeholder is its own word. */
    titleMarks: string;
    sub: string;
    primary: string;
    secondary: string;
    fine: string;
    nets: string;
  };
  product: Head & { calloutA: string; calloutB: string; demo: CalendarDemoCopy };
  netstrip: { title: string; all: string };
  /** `more` links to the page about Arabic (English only, like that page). */
  arabic: Head & { eyebrow: string; bullets: string[]; more?: { href: string; label: string } };
  agentTeaser: Head & { link: string };
  /** The home page's grid of ways to schedule from outside the app. The tools, their marks,
      brand colours and pages are in lib/aiClients.ts (POWER_CLIENTS); this is the words and what
      each tool's window shows. Tool names in the windows are MCP tools from MCP_TOOLS. */
  power: Head & {
    /** Before the clients that have no card of their own. */
    also: string;
    cards: {
      chatgpt: PowerCard & { demo: ChatDemo };
      claude: PowerCard & { demo: ChatDemo };
      /** A terminal session: the request typed at the prompt, the tool calls and the answer. */
      claudeCode: PowerCard & { label: string; prompt: string; calls: { tool: string; label: string }[]; reply: string };
      /** An editor: the open file's name and lines, then its agent's chat. */
      cursor: PowerCard & { file: string; lines: string[]; demo: ChatDemo };
      /** A workflow: the trigger and the HTTP Request node that calls the public API, then
          what the run did. */
      n8n: PowerCard & { nodes: { trigger: PowerNode; request: PowerNode }; done: string };
      /** The request panel's post text, and the post it puts on the calendar. */
      api: PowerCard & { content: string; post: ChatDemo['posts'][number] };
    };
  };
  allFeatures: Head & { more: string };
  steps: {
    title: string;
    items: { title: string; body: string }[];
  };
  /** "{networks}" in an answer is the other networks customers can connect now (the app's live
      list), joined with `networksSep`. */
  homeFaq: { title: string; networksSep: string; items: Faq[] };
  featuresIndex: Head & { agentNav: FeatureNav };
  featurePage: {
    start: string;
    faqTitle: string;
    /** The AI agent's section on /features links to its own page. */
    agentLink: string;
  };
  features: Record<FeatureSlug, FeatureCopy>;
  agentPage: Head & {
    eyebrow: string;
    hero: ChatDemo;
    /** The "Works with" grid; the clients come from lib/aiClients.ts. */
    works: Head & {
      note: string;
      /** Documented clients without a page yet, by name (lib/aiClients.ts MORE_AI_CLIENTS). */
      also: string;
      alsoNote: string;
      alsoLink: string;
      /** The clients whose vendors don't document a way in, by name; no "works with" here. */
      unclear: string;
      unclearNote: string;
    };
    /** Connect and ask: the address to copy, a first question, four short steps, then a
        card per client. "{api}" in code is replaced with the API address. */
    connect: Head & {
      connectTitle: string;
      connectBody: string;
      linkLabel: string;
      copy: string;
      copied: string;
      askTitle: string;
      askBody: string;
      ask: ChatDemo;
      alsoTry: string;
      suggestions: string[];
      steps: { title: string; body: string }[];
      clientsTitle: string;
      clientsSub: string;
      /** `guides` are the slugs in lib/aiClients.ts whose pages have the full steps. */
      clients: { name: string; how: string; steps: string[]; codeLabel: string; code: string; guides: string[] }[];
      guide: string;
      keyNote: string;
    };
    can: Head & { items: { icon: IconName; title: string; body: string }[] };
    cannot: string;
    inApp: Head & { points: string[] };
    connectors: Head & { badge: string; items: { icon: IconName; title: string; body: string }[]; planNote: string };
    chat: { title: string; online: string; input: string };
    faqTitle: string;
    faq: Faq[];
  };
  pricing: {
    sectionTitle: string;
    sectionSub: string;
    pageTitle: string;
    pageSub: string;
    periodLabel: string;
    monthly: string;
    yearly: string;
    /** On the Yearly option; "{pct}" is the yearly discount from the API. Hidden at 0. */
    save: string;
    mostPopular: string;
    /** After the price: "/month". */
    perMonth: string;
    billedMonthly: string;
    /** "{amount}" is the yearly total ("$470"). */
    billedYearly: string;
    /** The badge beside a founder price. */
    founderBadge: string;
    /** The badge's tooltip: the price stays while the workspace stays subscribed. */
    founderLocked: string;
    /** Under a founder price, the regular price that follows the offer: "{price}" is the
        regular monthly (or yearly) price, "{cap}" the number of founder spots. */
    regularMonthly: string;
    regularYearly: string;
    /** The founder spots left, by plural form like `days`; "{n}" is the number. */
    spotsLeft: Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };
    /** The founder offer without a count, shown until enough spots are taken for the count
        to help; "{cap}" is the number of founder spots. */
    founderOffer: string;
    /** The plan CTA; "{days}" is the plan's trial length from `days`. */
    trial: string;
    /** A number of days by plural form (Intl.PluralRules), for the trial length and the
        refund window; "{n}" is the number. `other` covers any form left out. */
    days: Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };
    /** The plan CTA when a plan has no trial. */
    subscribe: string;
    /** The Free card before the paid plans (Admin → Access → free plan). `price` stands
        under its $0, `noCard` is the badge where a paid card has its founder badge. */
    free: { name: string; for: string; price: string; noCard: string; cta: string };
    /** The home page's link to the pricing page. */
    seeAll: string;
    /** The strip under the cards with what every plan has. */
    includedTitle: string;
    included: string;
    /** A feature line one plan has and another doesn't. */
    notIncluded: string;
    unlimited: string;
    /** The team row of a plan for one person (0 team members). */
    justYou: string;
    /** Under the cards; "{amount}" is the smallest AI credit pack's price. */
    creditPacks: string;
    /** The label of each generated feature line (lib/plans.ts FEATURE_KEYS), the value the
        plan's own number; the app's tdw_plan_feature_* strings in the same words. */
    features: Record<FeatureKey, string>;
    /** Translations of the app's default plan descriptions (Admin → Plans text is English);
        a description the admin changed shows as written. */
    descriptions: Record<string, string>;
    /** Short reassurances under the cards; "{days}" in a label is the refund window, filled
        with `days`. */
    trust: { icon: IconName; label: string }[];
    faqTitle: string;
    faq: Faq[];
  };
  cta: {
    title: string;
    body: string;
    primary: string;
    secondary: string;
  };
  referral: ReferralCopy;
  channels: ChannelsDict;
  aiClients: AiClientsDict;
  legal: LegalCopy;
  /** /about: what Tidlly is and the company behind it, laid out like /contact. */
  about: LegalDoc;
  compare: CompareDict;
  /** Guides exist in one language each; a language without any leaves this out. */
  guides?: GuidesDict;
  footer: {
    /** The brand's tagline, set small under the footer logo ("Your ideas. Tidied."). */
    motto: string;
    tagline: string;
    channelsTitle: string;
    /** `role: 'button'` for a link that acts in the page instead of going somewhere ("Cookie
        settings", which ConsentBanner opens). */
    columns: { title: string; links: { href: string; label: string; external?: boolean; role?: 'button' }[] }[];
    /** The accessible name of a link to one of the brand's own profiles ("{network}" is the
        network), so it isn't confused with the channel page of the same name. */
    profileLabel: string;
    copyright: string;
  };
  /** The cookie banner (ConsentBanner), shown in the EEA, the UK and Switzerland until the
      visitor answers, and from the footer's "Cookie settings" link. */
  consent: {
    text: string;
    accept: string;
    reject: string;
    privacy: string;
    /** The banner's accessible name, and the footer link that reopens it. */
    settings: string;
    /** The small toast the banner folds into once the visitor accepts. */
    accepted: string;
  };
}
