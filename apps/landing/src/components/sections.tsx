import type { ReactNode } from 'react';
import type { ChatDemo, Dict, Faq, PowerCard as PowerCopy, PowerNode } from '@/content/types';
import { ALL_AI_CLIENTS, API_POST_REQUEST, CLAUDE_CODE_ADD, POWER_CLIENTS, listedClient, type AiClientListing } from '@/lib/aiClients';
import { CHANNELS, FOCUS_NETS, networkBySlug, networkName } from '@/lib/channels';
import { BRAND_PROFILES, DOCS_API_URL, DOCS_PUBLIC_API_URL, LEGAL, LEGAL_PHONE, REFERRAL_EXAMPLE_CUSTOMERS, SIGN_IN_URL, SIGN_UP_URL } from '@/lib/config';
import { FEATURE_MENU, featureRefIcon, featureRefPath, type FeatureRef } from '@/lib/features';
import { PATHS, channelPath, clientHref, localePath } from '@/lib/routes';
import type { ShotId } from '@/lib/shots';
import { Accordion } from './Accordion';
import { CalendarDemo } from './CalendarDemo';
import { fill, fillAll } from './fill';
import { Icon, cx } from './Icon';
import type { IconName } from './icons';
import { Logo, LogoMark as BrandMark } from './Logo';
import { LogoCycle, type LogoMark } from './LogoCycle';
import { Mascot } from './Mascot';
import { Mock, MockEarnings, MockFriends, type PartnerDemo } from './PartnerMocks';
import { PostShowcase } from './PostShowcase';
import { Shot } from './Shot';

/* Marketing sections shared by the pages. They render on the server; the motion engine
   (lib/motion) finds them through the data-* hooks after hydration. */

/** English headlines rise word by word out of a mask, so each word gets its own span.
    Arabic is not split: the mask would clip its tall glyphs, so it fades up whole. A
    "{name}" word is replaced with `marks[name]` (a logo tile), which rises in its turn. */
function SplitWords({ text, marks = {} }: { text: string; marks?: Record<string, ReactNode> }) {
  const words = text.split(/\s+/);
  return (
    <>
      {words.map((w, i) => {
        const mark = /^\{\w+\}$/.test(w) ? marks[w.slice(1, -1)] : undefined;
        return (
          <span key={i}>
            <span className={cx('lw', mark !== undefined && 'is-mark')}>
              <span className="lw-i">{mark ?? w}</span>
            </span>
            {i < words.length - 1 ? ' ' : null}
          </span>
        );
      })}
    </>
  );
}

/** A centred section head: optional eyebrow, the H2 and its lead. */
export function SectionHead({ id, title, sub, eyebrow, start, children }: { id: string; title: string; sub?: string; eyebrow?: ReactNode; start?: boolean; children?: ReactNode }) {
  return (
    <div className={cx('pz-sec-head', start && 'is-start')} data-reveal>
      {eyebrow}
      <h2 id={id} className="t-h2">
        {title}
      </h2>
      {sub ? <p className="t-lead">{sub}</p> : null}
      {children}
    </div>
  );
}

export function Eyebrow({ icon, children, smart }: { icon: IconName; children: ReactNode; smart?: boolean }) {
  return (
    <span className={cx('pz-eyebrow', smart && 'is-smart')}>
      <Icon name={icon} size={14} />
      {children}
    </span>
  );
}

export function TrialButtons({ t, primary, primaryHref = SIGN_UP_URL, secondaryHref, secondary }: { t: Dict; primary?: string; primaryHref?: string; secondaryHref?: string; secondary?: string }) {
  return (
    <div className="pz-cta-row">
      <a className="pz-btn pz-btn-primary pz-btn-lg" href={primaryHref}>
        {primary ?? t.hero.primary}
        <Icon name="arrow-right" className="pz-flip-rtl" />
      </a>
      {secondaryHref ? (
        <a className="pz-btn pz-btn-secondary pz-btn-lg" href={secondaryHref}>
          {secondary}
        </a>
      ) : null}
    </div>
  );
}

/** Tidlly's focus networks, for the hero's row of marks and the calendar demo's filters. */
const HERO_NETS = FOCUS_NETS;

/** The logo tiles in the hero title ("{ai}" and "{net}" in t.hero.titleMarks): AI tools that
    connect to Tidlly, and the networks it posts to, each as its app icon looks. */
const AI_MARKS: LogoMark[] = [
  { name: 'ChatGPT', logo: '/logos/chatgpt.svg', bg: '#ffffff', fg: '#0d0d0d' },
  { name: 'Claude', logo: '/logos/claude.svg', bg: '#f5f2ea', fg: '#d97757' },
  { name: 'Gemini', logo: '/logos/gemini.svg', bg: '#ffffff', fg: 'linear-gradient(135deg, #4285f4, #9b72cb 55%, #d96570)' },
  { name: 'Cursor', logo: '/logos/cursor.svg', bg: '#14120b', fg: '#ffffff' },
];
const NET_MARKS: LogoMark[] = [
  { name: 'Instagram', logo: '/logos/instagram.svg', bg: 'radial-gradient(circle at 30% 107%, #fdf497 0%, #fd5949 45%, #d6249f 60%, #285aeb 90%)', fg: '#ffffff' },
  { name: 'Facebook', logo: '/logos/facebook.svg', bg: '#ffffff', fg: '#0866ff' },
  { name: 'LinkedIn', logo: '/logos/linkedin.svg', bg: '#ffffff', fg: '#0a66c2' },
  { name: 'YouTube', logo: '/logos/youtube.svg', bg: '#ffffff', fg: '#ff0000' },
  { name: 'Threads', logo: '/logos/threads.svg', bg: '#000000', fg: '#ffffff' },
  { name: 'TikTok', logo: '/logos/tiktok.svg', bg: '#000000', fg: '#ffffff' },
  { name: 'X', logo: '/logos/x.svg', bg: '#000000', fg: '#ffffff' },
];
const TITLE_MARKS = { ai: <LogoCycle marks={AI_MARKS} />, net: <LogoCycle marks={NET_MARKS} delay={1300} /> };

export function Hero({ t }: { t: Dict }) {
  const rtl = t.dir === 'rtl';
  return (
    <section className="pz-hero is-home" aria-labelledby="hero-title">
      <span className="pz-hero-glow is-a" aria-hidden="true" />
      <span className="pz-hero-glow is-b" aria-hidden="true" />
      <div className="pz-container pz-hero-grid">
        <div className="pz-hero-copy">
          <span data-hero-in>
            <Eyebrow icon="sparkles">{t.hero.eyebrow}</Eyebrow>
          </span>
          {rtl ? (
            <h1 id="hero-title" className="t-hero" data-hero-in="rise" aria-label={t.hero.title}>
              {fillAll(t.hero.titleMarks, TITLE_MARKS)}
            </h1>
          ) : (
            <h1 id="hero-title" className="t-hero" data-split aria-label={t.hero.title}>
              <span aria-hidden="true">
                <SplitWords text={t.hero.titleMarks} marks={TITLE_MARKS} />
              </span>
            </h1>
          )}
          <p className="t-lead" data-hero-in="rise">
            {t.hero.sub}
          </p>
          <div className="pz-hero-cta" data-hero-in>
            <TrialButtons t={t} secondaryHref="#product" secondary={t.hero.secondary} />
            {/* Twinkle stands in the room the buttons leave at the end of their row */}
            <Mascot />
          </div>
          <p className="pz-fine" data-hero-in>
            {t.hero.fine}
          </p>
          <p className="pz-hero-nets" data-hero-in>
            <span aria-hidden="true">
              {HERO_NETS.map((slug) => (
                <img key={slug} src={networkBySlug(slug)!.icon} width={24} height={24} alt="" />
              ))}
            </span>
            {t.hero.nets}
          </p>
        </div>
        <PostShowcase t={t} />
      </div>
    </section>
  );
}

/** The calendar after the hero: a small working week (components/CalendarDemo.tsx) instead of a
    screenshot, with the two callouts that point at what to try. */
export function ProductShot({ t }: { t: Dict }) {
  const p = t.product;
  const netNames = Object.fromEntries(HERO_NETS.map((slug) => [slug, networkName(t, slug)]));
  return (
    <section className="pz-sec is-tight" id="product" aria-labelledby="product-title">
      <div className="pz-container">
        <SectionHead id="product-title" title={p.title} sub={p.sub} />
      </div>
      <div className="pz-container is-wide">
        <div className="pz-stage pz-showcase" data-reveal>
          <CalendarDemo c={p.demo} calloutA={p.calloutA} calloutB={p.calloutB} numberLocale={t.numberLocale} netNames={netNames} />
        </div>
      </div>
    </section>
  );
}

/** A network's name as this language writes it (لينكدإن in Arabic, LinkedIn in English), for
    networks with or without a page. */

/** The focus networks by name and icon, each linking to its channel page, then the overview. */
export function NetStrip({ t }: { t: Dict }) {
  return (
    <section className="pz-sec is-tight" aria-labelledby="nets-title">
      <div className="pz-container pz-netstrip">
        <p id="nets-title">{t.netstrip.title}</p>
        <ul>
          {CHANNELS.map((c) => (
            <li key={c.slug}>
              <a href={localePath(t.lang, channelPath(c.slug))}>
                <img src={c.icon} width={24} height={24} alt="" loading="lazy" />
                {networkName(t, c.slug)}
              </a>
            </li>
          ))}
          <li>
            <a href={localePath(t.lang, PATHS.channels)}>
              {t.netstrip.all}
              <Icon name="arrow-right" className="pz-flip-rtl" />
            </a>
          </li>
        </ul>
      </div>
    </section>
  );
}

/** Copy beside a screenshot; `flip` puts the screenshot first (on the reading start). */
export function FeatureRow({ t, id, kicker, icon, title, body, points, shot, flip }: { t: Dict; id?: string; kicker?: string; icon?: IconName; title: string; body: string; points?: string[]; shot: ShotId; flip?: boolean }) {
  return (
    <div className={cx('pz-row', flip && 'is-flip')} id={id}>
      <div className="pz-row-copy" data-reveal>
        {kicker ? (
          <span className="pz-kicker">
            {icon ? <Icon name={icon} size={16} /> : null}
            {kicker}
          </span>
        ) : null}
        <h2 className="t-h3">{title}</h2>
        <p className="t-body">{body}</p>
        {points?.length ? <CheckList items={points} /> : null}
      </div>
      <div className="pz-row-media pz-zoomable" data-reveal data-parallax>
        <Shot t={t} id={shot} />
      </div>
    </div>
  );
}

/** The Arabic band: the composer in Arabic, beside the promise. */
export function ArabicSection({ t }: { t: Dict }) {
  return (
    <section className="pz-sec is-band" id="arabic" aria-labelledby="arabic-title">
      <div className="pz-container pz-ar-band">
        <div className="pz-row-copy" data-reveal>
          <span className="pz-kicker">
            <Icon name="languages" size={16} />
            {t.arabic.eyebrow}
          </span>
          <h2 id="arabic-title" className="t-h2">
            {t.arabic.title}
          </h2>
          <p className="t-body">{t.arabic.sub}</p>
          <CheckList items={t.arabic.bullets} />
          {t.arabic.more ? (
            <a className="pz-more-link" href={t.arabic.more.href}>
              {t.arabic.more.label}
              <Icon name="arrow-right" className="pz-flip-rtl" />
            </a>
          ) : null}
        </div>
        <div className="pz-zoomable" data-reveal>
          <Shot t={t} id="composer-arabic" />
        </div>
      </div>
    </section>
  );
}

/** One conversation with the agent: the request, the tool calls lighting up one by one,
    the reply and a card of the posts it scheduled. Built from the app's chat; the calls
    play when the card scrolls in (CSS, keyed on .is-in from the motion engine). `frame` draws
    it inside another AI client instead: its name and mark, and the Tidlly tool calls it makes. */
export function AgentChat({ t, demo, compact, frame }: { t: Dict; demo: ChatDemo; compact?: boolean; frame?: { title: string; online: string; icon: IconName; logo?: string; input: string } }) {
  const c = frame ?? { ...t.agentPage.chat, icon: 'bot' as IconName };
  const steps = demo.tools.length;
  const delay = (i: number) => ({ ['--d' as string]: `${250 + i * 500}ms` });
  return (
    <div className={cx('pz-chat', frame && 'is-client')} data-art dir={demo.lang === 'ar' ? 'rtl' : 'ltr'} lang={demo.lang}>
      {compact ? null : (
        <div className="pz-chat-top">
          <span className={cx('pz-tile-ic', !frame && 'is-smart', frame?.logo && 'is-logo')}>
            {frame?.logo ? <img src={frame.logo} width={16} height={16} alt="" /> : <Icon name={c.icon} size={16} />}
          </span>
          {c.title}
          <span>{c.online}</span>
        </div>
      )}
      <p className="pz-chat-msg" lang={demo.lang}>
        {demo.prompt}
      </p>
      {demo.tools.map((tool, i) => (
        <div key={tool.tool + i} className="pz-chat-tool" data-step style={delay(i)}>
          <Icon name="circle-check" size={16} />
          <span>
            <span>{tool.label}</span>
            <code dir="ltr">{tool.tool}</code>
          </span>
        </div>
      ))}
      <p className="pz-chat-reply" data-step style={delay(steps)} lang={demo.lang}>
        {demo.reply}
      </p>
      <div className="pz-chat-posts" data-step style={delay(steps + 1)}>
        {demo.posts.map((p, i) => (
          <div key={i} className="pz-chat-post">
            <img src={networkBySlug(p.net)!.icon} width={22} height={22} alt="" />
            <span>
              <strong>{p.name}</strong>
              <span dir="auto">{p.text}</span>
            </span>
            <time>{p.when}</time>
          </div>
        ))}
      </div>
      {compact ? null : (
        <div className="pz-chat-input" aria-hidden="true">
          {c.input}
          <span className="pz-tile-ic">
            <Icon name="send" size={16} className="pz-flip-rtl" />
          </span>
        </div>
      )}
    </div>
  );
}

/** An AI tool's app icon, a rounded square for the site bar's menu and the footer; a mark
    without a background of its own sits on white with a little room around it. */
export function ClientIcon({ c, size }: { c: Pick<AiClientListing, 'icon'>; size: number }) {
  return <img className={cx('pz-app-ic', c.icon.plate && 'is-plate')} src={c.icon.src} width={size} height={size} alt="" loading="lazy" />;
}

/** An AI tool's mark inside a tile: its logo, or its initial when it has no openly licensed
    mark. */
export function ClientMark({ c, size }: { c: Pick<AiClientListing, 'name' | 'logo'>; size: number }) {
  return c.logo ? (
    <img src={c.logo} width={size} height={size} alt="" />
  ) : (
    <span className="pz-mark-initial" style={{ fontSize: Math.round(size * 0.8) }} aria-hidden="true">
      {c.name[0]}
    </span>
  );
}

/** An AI tool's mark in one colour, drawn as a mask so it takes the text colour and the tool's
    brand colour on hover; its initial in a ring when it has no mark. */
function WorksMark({ c }: { c: AiClientListing }) {
  return c.logo ? (
    <span className="pz-works-mark" style={{ ['--logo' as string]: `url(${c.logo})` }} aria-hidden="true" />
  ) : (
    <span className="pz-works-mark is-initial" aria-hidden="true">
      {c.name[0]}
    </span>
  );
}

/** One card of the power grid: the tool's mark, "Via <tool>", a line of copy and the tool's
    window on a soft tint of its brand colour. `client` is the slug of a tool in
    lib/aiClients.ts, which gives the mark, the colour and where the card links: the tool's
    own page, or the agent page's list until it has one. Without one it is Tidlly's own
    card and links nowhere. */
function PowerCard({ t, copy, client, wide, children }: { t: Dict; copy: PowerCopy; client?: string; wide?: boolean; children: ReactNode }) {
  const w = client ? listedClient(client) : undefined;
  const href = w ? localePath(t.lang, clientHref(w.slug)) : undefined;
  return (
    <li className={cx(wide && 'is-wide')}>
      <article className={cx('pz-pw', href && 'is-link', !w && 'is-own')} style={w?.brand ? { ['--brand' as string]: w.brand } : undefined}>
        <div className="pz-pw-head">
          {w ? (
            <span className="pz-pw-mark" aria-hidden="true">
              <WorksMark c={w} />
            </span>
          ) : (
            <BrandMark size={44} />
          )}
          <div>
            <h3>{href ? <a href={href}>{copy.title}</a> : copy.title}</h3>
            <p>{copy.body}</p>
          </div>
          {href ? <Icon name="arrow-up-right" size={18} className="pz-flip-rtl" /> : null}
        </div>
        <div className="pz-pw-stage">{children}</div>
      </article>
    </li>
  );
}

/** A dark window for the power grid's terminal and request: the caption, then its lines,
    always left to right. `after` sits under the window, in the page's direction. */
function PowerCode({ label, children, after }: { label: ReactNode; children: ReactNode; after?: ReactNode }) {
  return (
    <div className="pz-pw-win" data-art>
      <figure className="pz-code">
        <figcaption>
          <span className="pz-shot-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span dir="ltr">{label}</span>
        </figcaption>
        <div className="pz-pw-lines" dir="ltr" lang="en">
          {children}
        </div>
      </figure>
      {after}
    </div>
  );
}

/** The home page's "Power your content" grid: a card per way to schedule from outside the
    app, each with a small window of that tool at work, then the public API across the full
    width. The windows play their steps once on screen, like the agent's chat (data-art). */
export function PowerSection({ t }: { t: Dict }) {
  const p = t.power;
  const c = p.cards;
  const delay = (i: number) => ({ ['--d' as string]: `${250 + i * 500}ms` });
  const frame = (slug: string) => {
    const w = listedClient(slug)!;
    const fill = (s: string) => s.replaceAll('{name}', w.name);
    return { title: w.name, online: fill(t.aiClients.page.frameOnline), icon: 'message-circle' as IconName, logo: w.logo, input: fill(t.aiClients.page.frameInput) };
  };
  // Under the grid: the other tools whose vendors document the connection.
  const carded: string[] = Object.values(POWER_CLIENTS);
  const also = ALL_AI_CLIENTS.filter((c) => c.tier === 'documented' && !carded.includes(c.slug));
  const node = (n: PowerNode, icon: IconName, step: number, kind?: string) => (
    <div className={cx('pz-flow-node', kind)} data-step style={delay(step)}>
      <span className="pz-tile-ic">
        <Icon name={icon} size={16} />
      </span>
      <span>
        <strong>{n.name}</strong>
        <span>{n.note}</span>
      </span>
    </div>
  );
  return (
    <section className="pz-sec" id="power" aria-labelledby="power-title">
      <div className="pz-container">
        <SectionHead id="power-title" title={p.title} sub={p.sub} />
        <ul className="pz-power" data-stagger>
          <PowerCard t={t} copy={c.chatgpt} client={POWER_CLIENTS.chatgpt}>
            <AgentChat t={t} demo={c.chatgpt.demo} frame={frame(POWER_CLIENTS.chatgpt)} />
          </PowerCard>
          <PowerCard t={t} copy={c.claude} client={POWER_CLIENTS.claude}>
            <AgentChat t={t} demo={c.claude.demo} frame={frame(POWER_CLIENTS.claude)} />
          </PowerCard>
          <PowerCard t={t} copy={c.claudeCode} client={POWER_CLIENTS.claudeCode}>
            <PowerCode label={c.claudeCode.label}>
              <p>
                <b>$</b> {CLAUDE_CODE_ADD.replaceAll('{api}', DOCS_API_URL)}
              </p>
              <p data-step style={delay(0)}>
                <b>$</b> claude
              </p>
              <p className="is-ask" data-step style={delay(1)}>
                <b>&gt;</b> <span lang={t.lang} dir={t.dir}>{c.claudeCode.prompt}</span>
              </p>
              {c.claudeCode.calls.map((call, i) => (
                <p key={call.tool} className="is-call" data-step style={delay(2 + i)}>
                  <b>●</b> Tidlly · {call.tool} <i>(MCP)</i>
                  <span lang={t.lang} dir={t.dir}>
                    {call.label}
                  </span>
                </p>
              ))}
              <p className="is-done" data-step style={delay(2 + c.claudeCode.calls.length)}>
                <b>●</b> <span lang={t.lang} dir={t.dir}>{c.claudeCode.reply}</span>
              </p>
            </PowerCode>
          </PowerCard>
          <PowerCard t={t} copy={c.cursor} client={POWER_CLIENTS.cursor}>
            <div className="pz-pw-editor">
              <div className="pz-pw-file" dir="ltr" lang="en">
                <span>
                  <Icon name="file-text" size={14} />
                  {c.cursor.file}
                </span>
                <ol>
                  {c.cursor.lines.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ol>
              </div>
              <AgentChat t={t} demo={c.cursor.demo} compact />
            </div>
          </PowerCard>
          <PowerCard t={t} copy={c.n8n} client={POWER_CLIENTS.n8n} wide>
            <div className="pz-flow" data-art>
              <div className="pz-flow-canvas" dir="ltr" lang="en">
                {node(c.n8n.nodes.trigger, 'clock', 0)}
                <i className="pz-flow-wire" data-step style={delay(1)} />
                {node(c.n8n.nodes.request, 'globe', 1, 'is-tool')}
              </div>
              <div className="pz-chat-tool" data-step style={delay(2)}>
                <Icon name="circle-check" size={16} />
                <span>
                  <span>{c.n8n.done}</span>
                  <code dir="ltr">
                    {API_POST_REQUEST.method} {API_POST_REQUEST.path}
                  </code>
                </span>
              </div>
            </div>
          </PowerCard>
          <PowerCard t={t} copy={c.api} wide>
            <PowerCode
              label={
                <>
                  <b>{API_POST_REQUEST.method}</b> {DOCS_PUBLIC_API_URL}
                  {API_POST_REQUEST.path}
                </>
              }
              after={
                <div className="pz-chat-posts" data-step style={delay(1)}>
                  <div className="pz-chat-post">
                    <img src={networkBySlug(c.api.post.net)!.icon} width={22} height={22} alt="" loading="lazy" />
                    <span>
                      <strong>{c.api.post.name}</strong>
                      <span dir="auto">{c.api.post.text}</span>
                    </span>
                    <time>{c.api.post.when}</time>
                  </div>
                </div>
              }
            >
              {API_POST_REQUEST.headers.map((h) => (
                <p key={h} className="is-head">
                  {h}
                </p>
              ))}
              <pre>{API_POST_REQUEST.body(c.api.content)}</pre>
            </PowerCode>
          </PowerCard>
        </ul>
        <div className="pz-power-foot" data-reveal>
          <div className="pz-works">
            <span>{p.also}</span>
            <ul lang="en">
              {also.map((w) => (
                <li key={w.slug}>
                  <a href={localePath(t.lang, clientHref(w.slug))} style={w.brand ? { ['--brand' as string]: w.brand } : undefined}>
                    <WorksMark c={w} />
                    {w.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <a className="pz-more-link" href={localePath(t.lang, PATHS.agent)}>
            {t.agentTeaser.link}
            <Icon name="arrow-right" className="pz-flip-rtl" />
          </a>
        </div>
      </div>
    </section>
  );
}

/** A card linking to a tool's section on /features, or to the AI agent's page. */
export function FeatureCard({ t, refId }: { t: Dict; refId: FeatureRef }) {
  const nav = refId === 'agent' ? t.featuresIndex.agentNav : t.features[refId].nav;
  return (
    <a className="pz-card" href={localePath(t.lang, featureRefPath(refId))}>
      <span className="pz-card-body">
        <strong>
          <Icon name={featureRefIcon(refId)} size={18} />
          {nav.label}
        </strong>
        <p>{nav.blurb}</p>
      </span>
    </a>
  );
}

export function AllFeatures({ t, title, sub, more }: { t: Dict; title?: string; sub?: string; more?: boolean }) {
  return (
    <section className="pz-sec" id="all-features" aria-labelledby="all-features-title">
      <div className="pz-container">
        <SectionHead id="all-features-title" title={title ?? t.allFeatures.title} sub={sub ?? t.allFeatures.sub} />
        <ul className="pz-cards" data-stagger>
          {FEATURE_MENU.map((ref) => (
            <li key={ref}>
              <FeatureCard t={t} refId={ref} />
            </li>
          ))}
        </ul>
        {more ? (
          <p className="pz-center-text">
            <a className="pz-more-link" href={localePath(t.lang, PATHS.features)}>
              {t.allFeatures.more}
              <Icon name="arrow-right" className="pz-flip-rtl" />
            </a>
          </p>
        ) : null}
      </div>
    </section>
  );
}

export function Steps({ t, id, title, items }: { t: Dict; id?: string; title: string; items: { title: string; body: string }[] }) {
  return (
    <section className="pz-sec" id={id} aria-labelledby="steps-title">
      <div className="pz-container">
        <SectionHead id="steps-title" title={title} />
        <ol className="pz-steps" data-stagger>
          {items.map((s) => (
            <li key={s.title}>
              <strong>{s.title}</strong>
              <p>{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** A list with check marks, the plan-list look from the design system. */
export function CheckList({ items }: { items: string[] }) {
  return (
    <ul className="pz-plan-list">
      {items.map((it) => (
        <li key={it}>
          <Icon name="check" />
          {it}
        </li>
      ))}
    </ul>
  );
}

/** The commission tiers as a flat track: the rate large, from how many paying customers under it.
    `on` is the paying-customer count to mark (the example's), if any. */
export function PartnerRates({ t, on }: { t: Dict; on?: number }) {
  const r = t.referral;
  const fmt = new Intl.NumberFormat(t.numberLocale);
  const current = on === undefined ? -1 : r.rungs.filter((rung) => on >= rung.n).length - 1;
  return (
    <div className="pz-rates">
      <p id="rates-label" className="pz-rates-label">
        {r.ladderLabel}
      </p>
      <ol aria-labelledby="rates-label">
        {r.rungs.map((rung, i) => (
          <li key={rung.n} className={cx(i < current && 'is-reached', i === current && 'is-on')} aria-current={i === current ? 'true' : undefined}>
            <strong>
              <bdi dir="ltr">{fmt.format(rung.percent)}%</bdi>
            </strong>
            <span>{rung.from}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** The home page's Tidlly Partners section, one slab: the program in a few lines with a worked
    example on `plan` (the popular paid plan; without paid plans no example) and a link to
    /partners, beside a mockup of the app's earnings and invited friends (`demo`, PartnerMocks).
    The example follows the calculator's rule (EarningsEstimate). */
export function ReferralSection({ t, plan, demo }: { t: Dict; plan?: { name: string; monthly: number }; demo: PartnerDemo }) {
  const r = t.referral;
  const p = r.page;
  const count = REFERRAL_EXAMPLE_CUSTOMERS;
  const whole = new Intl.NumberFormat(t.numberLocale, { maximumFractionDigits: 0 });
  const cents = new Intl.NumberFormat(t.numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const plural = new Intl.PluralRules(t.numberLocale);
  const usd = (n: number) => (
    <bdi dir="ltr" className="pz-usd">
      ${whole.format(Math.round(n))}
    </bdi>
  );
  const price = plan ? (
    <bdi dir="ltr" className="pz-usd">
      ${cents.format(plan.monthly)}
    </bdi>
  ) : null;
  const customers = (p.estimate.customers[plural.select(count)] ?? p.estimate.customers.other).replace('{n}', whole.format(count));
  // The calculator's rule (EarningsEstimate): the rate of the highest tier reached, for 12 months
  const percent = r.rungs.filter((rung) => count >= rung.n).at(-1)?.percent ?? r.rungs[0].percent;
  const commission = plan ? (count * plan.monthly * 12 * percent) / 100 : 0;
  return (
    <section className="pz-sec pz-pp pz-cool" id="invite" aria-labelledby="invite-title">
      <div className="pz-container is-wide">
        <div className="pz-slab pz-invite">
          <span className="pz-slab-glow is-a" aria-hidden="true" />
          <div className="pz-invite-copy" data-reveal>
            <Eyebrow icon="gift">{r.name}</Eyebrow>
            <h2 id="invite-title" className="t-h2">
              {r.title}
            </h2>
            <p className="t-lead">{r.sub}</p>
            {plan ? (
              <>
                <p className="pz-invite-cap">{fill(r.exampleTitle, 'plan', <strong>{plan.name}</strong>)}</p>
                <ul className="pz-sum" aria-label={r.sumLabel}>
                  <li>
                    <span>{customers}</span>
                  </li>
                  <li>
                    <span>{fill(p.estimate.priceTerm, 'price', price)}</span>
                  </li>
                  <li>
                    <span>{p.estimate.monthsTerm}</span>
                  </li>
                  <li>
                    <span>{fill(p.estimate.rateTerm, 'percent', <bdi dir="ltr">{whole.format(percent)}%</bdi>)}</span>
                  </li>
                  <li className="is-total">
                    <strong>{usd(commission)}</strong>
                  </li>
                </ul>
              </>
            ) : null}
            <ul className="pz-invite-facts">
              <li>
                <Icon name="gift" size={18} />
                {r.friend}
              </li>
              <li>
                <Icon name="wallet" size={18} />
                {r.payout}
              </li>
            </ul>
            <a className="pz-btn pz-btn-secondary pz-btn-lg" href={localePath(t.lang, PATHS.partners)}>
              {r.more}
              <Icon name="arrow-right" className="pz-flip-rtl" />
            </a>
          </div>
          <Mock className="pz-invite-mock" alt={r.demo.alt.home} tag={r.demo.example} notes={[{ text: r.homeNote, at: 'is-top is-endtail is-i1' }]}>
            <MockEarnings t={t} demo={demo} />
            <MockFriends t={t} demo={demo} rows={3} />
          </Mock>
        </div>
      </div>
    </section>
  );
}

/** Questions and answers in the design system's accordion. */
export function FaqSection({ id, title, items, wide, className }: { id: string; title: string; items: Faq[]; wide?: boolean; className?: string }) {
  return (
    <section className={cx('pz-sec', className)} id={id} aria-labelledby={`${id}-title`}>
      <div className="pz-container">
        <div className={cx('pz-faq', wide && 'is-wide')} data-reveal>
          <h2 id={`${id}-title`} className="t-h2">
            {title}
          </h2>
          <Accordion items={items} />
        </div>
      </div>
    </section>
  );
}

/** The header of an inner page: breadcrumb, then an optional badge or eyebrow, the H1, its
    lead and anything after it (CTAs). The breadcrumb matches the page's BreadcrumbList. */
export function PageHead({ t, title, sub, eyebrow, crumbs, badge, children }: { t: Dict; title: string; sub: ReactNode; eyebrow?: ReactNode; crumbs?: { name: string; href: string }[]; badge?: ReactNode; children?: ReactNode }) {
  return (
    <header className="pz-phead">
      <div className="pz-container">
        <div className="pz-sec-head">
          {crumbs ? (
            <nav className="pz-crumbs" aria-label={t.nav.breadcrumb}>
              <ol>
                {crumbs.map((c, i) => (
                  <li key={c.href}>
                    {i < crumbs.length - 1 ? <a href={c.href}>{c.name}</a> : <span aria-current="page">{c.name}</span>}
                  </li>
                ))}
              </ol>
            </nav>
          ) : null}
          {badge}
          {eyebrow ? <span data-hero-in>{eyebrow}</span> : null}
          <h1 className="display" data-hero-in="rise">
            {title}
          </h1>
          <p className="t-lead" data-hero-in="rise">
            {sub}
          </p>
          {children ? <div data-hero-in>{children}</div> : null}
        </div>
      </div>
    </header>
  );
}


/** The closing call to action. With `visual`, the copy sits on the reading start and the
    visual beside it. `primaryHref` replaces sign-up and `secondary` the sign-in button. */
export function CTA({ t, title, body, visual, primary, primaryHref = SIGN_UP_URL, secondary }: { t: Dict; title?: string; body?: string; visual?: ReactNode; primary?: string; primaryHref?: string; secondary?: { href: string; label: string } }) {
  return (
    <section className="pz-sec is-tight" aria-labelledby="cta-title">
      <div className="pz-container is-wide">
        <div className={cx('pz-cta', visual ? 'is-split' : null)} data-cta>
          <h2 id="cta-title" className="t-h2">
            {title ?? t.cta.title}
          </h2>
          <p>{body ?? t.cta.body}</p>
          {visual ? <div className="pz-cta-visual">{visual}</div> : null}
          <div className="pz-cta-row">
            <a className="pz-btn pz-btn-primary pz-btn-lg" href={primaryHref}>
              {primary ?? t.cta.primary}
              <Icon name="arrow-right" className="pz-flip-rtl" />
            </a>
            <a className="pz-btn pz-btn-ghost pz-btn-lg" href={secondary?.href ?? SIGN_IN_URL}>
              {secondary?.label ?? t.cta.secondary}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Footer({ t }: { t: Dict }) {
  const lp = (path: string) => localePath(t.lang, path);
  // Channel and AI tool links carry their icon: a network's own, or a tool's app icon.
  const channels = { title: t.footer.channelsTitle, links: CHANNELS.map((c) => ({ href: lp(channelPath(c.slug)), label: networkName(t, c.slug), icon: c.icon })) };
  // As many AI tools as there are channels, so the two columns end together, then the agent
  // page's list of all of them (the site bar's menu has every one).
  const aiTools = {
    title: t.nav.aiClients,
    links: [...ALL_AI_CLIENTS.slice(0, CHANNELS.length).map((c) => ({ id: c.slug, href: lp(clientHref(c.slug)), label: c.name, client: c })), { href: `${lp(PATHS.agent)}#clients`, label: t.aiClients.page.allClients }],
  };
  const columns: { title: string; links: (Dict['footer']['columns'][number]['links'][number] & { id?: string; icon?: string; client?: AiClientListing })[] }[] = [t.footer.columns[0], channels, aiTools, ...t.footer.columns.slice(1)];
  return (
    <footer className="pz-foot">
      <div className="pz-container is-wide">
        <div className="pz-foot-grid">
          <div className="pz-foot-brand">
            <Logo size={28} href={t.base || '/'} label={t.nav.home} arabic={t.lang === 'ar'} />
            <p className="pz-foot-motto">{t.footer.motto}</p>
            <p>{t.footer.tagline}</p>
            <address className="pz-foot-contact">
              {LEGAL.email ? (
                <a href={`mailto:${LEGAL.email}`}>
                  <Icon name="mail" />
                  <bdi>{LEGAL.email}</bdi>
                </a>
              ) : null}
              {LEGAL_PHONE ? (
                <a href={`tel:${LEGAL_PHONE.replace(/[^+\d]/g, '')}`}>
                  <Icon name="phone" />
                  <bdi dir="ltr">{LEGAL_PHONE}</bdi>
                </a>
              ) : null}
              {LEGAL.address ? (
                <span>
                  <Icon name="map-pin" />
                  <bdi>{LEGAL.address}</bdi>
                </span>
              ) : null}
              {/* The brand's own profiles, a row of icon tiles; the network's name is the link's
                  label and shows as a tooltip. */}
              {BRAND_PROFILES.length ? (
                <span className="pz-foot-social">
                  {BRAND_PROFILES.map((p) => {
                    const name = networkName(t, p.network);
                    return (
                      <a key={p.url} className="pz-tip-wrap" href={p.url} rel="me noopener" target="_blank" aria-label={t.footer.profileLabel.replace('{network}', name)}>
                        <img src={networkBySlug(p.network)!.icon} alt="" width={20} height={20} loading="lazy" />
                        <span className="pz-tip" aria-hidden="true">
                          {name}
                        </span>
                      </a>
                    );
                  })}
                </span>
              ) : null}
            </address>
          </div>
          {columns.map((c) => (
            <nav key={c.title} className="pz-foot-col" aria-label={c.title}>
              <span>{c.title}</span>
              {c.links.map((l) => (
                <a key={l.id ?? l.href} href={l.href} className={l.icon || l.client ? 'has-icon' : undefined} {...('external' in l && l.external ? { rel: 'noopener', target: '_blank' } : {})} role={l.role}>
                  {l.client ? (
                    <span className="pz-foot-ic" aria-hidden="true">
                      <ClientIcon c={l.client} size={20} />
                    </span>
                  ) : l.icon ? (
                    <span className="pz-foot-ic" aria-hidden="true">
                      <img src={l.icon} alt="" width={20} height={20} loading="lazy" />
                    </span>
                  ) : null}
                  {l.client ? (
                    <span lang="en" dir="ltr">
                      {l.label}
                    </span>
                  ) : (
                    l.label
                  )}
                </a>
              ))}
            </nav>
          ))}
        </div>
        <p className="pz-foot-legal">
          <span>{t.footer.copyright.replaceAll('{company}', LEGAL.company || 'Tidlly')}</span>
          {/* AI Agents Directory keeps its free listing of Tidlly live while this badge, as they
              supply it, links back to them from the site. */}
          <a className="pz-foot-badge" href="https://aiagentsdirectory.com" target="_blank" rel="noopener" title="Discover AI Agents Directory" lang="en">
            <img src="https://aiagentsdirectory.com/featured-badge.svg?v=2024" alt="Featured on AI Agents Directory" width={200} height={50} loading="lazy" />
          </a>
        </p>
      </div>
    </footer>
  );
}

