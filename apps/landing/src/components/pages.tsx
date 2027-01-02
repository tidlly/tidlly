import { Fragment, type ReactNode } from 'react';
import type { ArabicSchedulerCopy, BlogNode, ChannelCopy, Dict, GuideCopy, GuidesDict, Lang, LegalBlock, LegalSection, LegalValueKey, PostsDict } from '@/content/types';
import { AI_CLIENTS, ALL_AI_CLIENTS, CLIENT_KINDS, KIND_ICON, MCP_ENDPOINTS, MCP_TOOLS, MORE_AI_CLIENTS, clientBySlug, type AiClientFacts, type ClientAuth, type ClientCode } from '@/lib/aiClients';
import { postCard, px, webUrl, type BlogPost } from '@/lib/blog';
import { CHANNELS, MORE_CHANNELS, OTHER_CHANNELS, channelBySlug, connectable, loadActiveProviders, networkBySlug, networkName, otherNetworks, type ChannelFacts } from '@/lib/channels';
import { COMPARE_SIZES, COMPETITORS, competitorBySlug, theirPlan, type CompareSize, type CompetitorFacts } from '@/lib/compare';
import { DOCS_API_URL, DOCS_PUBLIC_API_URL, FOUNDER, LEGAL, LEGAL_UPDATED, PARTNER_START_URL, POLICY_URLS, REFERRAL_BALANCE_TIMES, REFERRAL_PROGRAM, REFUND_MODE, SIGN_UP_URL, SOURCE_URL } from '@/lib/config';
import { FEATURES } from '@/lib/features';
import { GUIDES, guideBySlug, guidesIn, withYear } from '@/lib/guides';
import { aboutPage, article, breadcrumbs, faqPage, itemList, organization, softwareApplication, webPage, website } from '@/lib/jsonld';
import { loadPricing, type PlanView, type Pricing } from '@/lib/plans';
import type { PostFacts } from '@/lib/posts';
import { ARABIC_SCHEDULER_LANGS, ARABIC_SCHEDULER_PATH, BLOG_LANGS, FEATURE_SLUGS, GUIDE_LANGS, LANGS, LEGAL_PAGES, PATHS, channelPath, clientPath, comparePath, guidePath, localePath, postPath, type LegalPageKey } from '@/lib/routes';
import { CHANNEL_SHOT, CHANNEL_SHOT_SLUGS, channelShotSrc } from '@/lib/shots';
import { CopyButton } from './CopyButton';
import { EarningsEstimate } from './EarningsEstimate';
import { fillAll } from './fill';
import { Icon, cx } from './Icon';
import { JsonLd } from './JsonLd';
import { HomeIntro } from './HomeIntro';
import { LandingMotion } from './LandingMotion';
import { LandingNav } from './LandingNav';
import { LogoMark, Wordmark } from './Logo';
import { Mock, MockActivity, MockEarnings, MockLedger, MockLeaderboard, MockLink, MockPayout, MockShare, MockTabs, partnerDemo } from './PartnerMocks';
import { PricingTable } from './PricingTable';
import { AgentChat, AllFeatures, ArabicSection, CheckList, ClientMark, CTA, Eyebrow, FaqSection, FeatureRow, Footer, Hero, NetStrip, PageHead, PartnerRates, PowerSection, ProductShot, ReferralSection, SectionHead, Steps, TrialButtons } from './sections';
import { Shot } from './Shot';

/** Every page: skip link, nav (with the same page in the other language), main, footer
    and the motion engine. `path` has no language prefix; `langs` lists the languages the page
    exists in, and a page without a twin switches to the other language's home page, unless it
    names its `twin` at another path (a database post's translation). `intro` plays the loading
    intro over the page (the home pages). */
function Shell({ t, path, children, jsonLd, langs = LANGS, intro, twin }: { t: Dict; path: string; children: ReactNode; jsonLd?: object[]; langs?: Lang[]; intro?: boolean; twin?: { lang: Lang; path: string } }) {
  const other = t.lang === 'ar' ? 'en' : 'ar';
  const altHref = twin?.lang === other ? localePath(other, twin.path) : localePath(other, langs.includes(other) ? path : PATHS.home);
  // Every page states which organization it belongs to (name, URL, logo and the brand's own
  // profiles), so search engines and AI assistants tie each page to Tidlly, not just the home page.
  // The site node names that organization as its publisher by @id, so each page's graph links to it.
  const ld = [organization(t), website(), ...(jsonLd ?? [])];
  return (
    <div className={cx('pz-landing', t.lang === 'ar' && 'is-ar')} data-landing>
      {intro ? <HomeIntro /> : null}
      <JsonLd data={ld} />
      <a className="pz-skip" href="#main">
        {t.skip}
      </a>
      <LandingNav t={t} altHref={altHref} current={localePath(t.lang, path)} />
      <main id="main">{children}</main>
      <Footer t={t} />
      <LandingMotion />
    </div>
  );
}

const crumbHome = (t: Dict) => ({ name: t.nav.crumbHome, href: localePath(t.lang, PATHS.home) });

/** Breadcrumb trail from home to `page`, as the page shows it and as BreadcrumbList data. */
const trail = (t: Dict, ...pages: { name: string; href: string }[]) => [crumbHome(t), ...pages];
const trailLd = (crumbs: { name: string; href: string }[]) => breadcrumbs(crumbs.map((c) => ({ name: c.name, path: c.href })));

/** Fills {name} and {limit} in a channel page template. */
const fillChannel = (t: Dict, facts: ChannelFacts) => (s: string) =>
  s.replaceAll('{name}', networkName(t, facts.slug)).replaceAll('{limit}', new Intl.NumberFormat(t.numberLocale).format(facts.limit));

/** A link card to a channel page, used on the index and under related channels. */
function ChannelCard({ t, c }: { t: Dict; c: ChannelFacts }) {
  return (
    <a className="pz-chcard" href={localePath(t.lang, channelPath(c.slug))}>
      <img src={c.icon} width={40} height={40} alt="" loading="lazy" />
      <span>
        <strong>{networkName(t, c.slug)}</strong>
        <span>{t.channels.items[c.slug].h1}</span>
      </span>
      <Icon name="chevron-right" className="pz-flip-rtl pz-muted" />
    </a>
  );
}

function PricingSection({ t, children }: { t: Dict; children: ReactNode }) {
  return (
    <section className="pz-sec" id="pricing" aria-labelledby="pricing-title">
      <div className="pz-container">
        <SectionHead id="pricing-title" title={t.pricing.sectionTitle} sub={t.pricing.sectionSub} />
        <div data-reveal>{children}</div>
      </div>
    </section>
  );
}

/** The home page, in either language. */
export async function LandingPage({ t }: { t: Dict }) {
  const [pricing, active] = await Promise.all([loadPricing(), loadActiveProviders()]);
  // "{networks}": the networks beyond the five that customers can connect now (Admin → Providers)
  const faq = t.homeFaq.items.map((f) => ({ ...f, content: f.content.replace('{networks}', otherNetworks(t, active)) }));
  // The partners example: the popular paid plan (else the first), as on /partners
  const paid = pricing.plans.filter((plan) => plan.usd.monthly > 0).map((plan) => ({ name: plan.name, monthly: plan.usd.monthly, popular: plan.popular }));
  const example = paid.find((plan) => plan.popular) ?? paid[0];
  const demo = partnerDemo(t, example);
  return (
    <Shell t={t} path={PATHS.home} jsonLd={[softwareApplication(t, !!pricing.free), faqPage(faq)]} intro>
      <Hero t={t} />
      <ProductShot t={t} />
      <NetStrip t={t} />
      <ArabicSection t={t} />
      <PowerSection t={t} />
      <AllFeatures t={t} more />
      <Steps t={t} title={t.steps.title} items={t.steps.items} />
      <PricingSection t={t}>
        <PricingTable p={t.pricing} numberLocale={t.numberLocale} pricing={pricing} agree={legalText(t, t.legal.pricingAgree)} compact moreHref={localePath(t.lang, PATHS.pricing)} />
      </PricingSection>
      {REFERRAL_PROGRAM ? <ReferralSection t={t} plan={example} demo={demo} /> : null}
      <FaqSection id="faq" title={t.homeFaq.title} items={faq} />
      <CTA t={t} />
    </Shell>
  );
}

/** The pricing page: the plans, what every plan includes and the FAQ. */
export async function PricingPage({ t }: { t: Dict }) {
  const pricing = await loadPricing();
  const crumbs = trail(t, { name: t.nav.pricing, href: localePath(t.lang, PATHS.pricing) });
  return (
    // No offers in structured data: prices change in Admin → Plans, and the data would lag.
    <Shell t={t} path={PATHS.pricing} jsonLd={[faqPage(t.pricing.faq.filter((f) => !f.ifFreePlan || pricing.free)), trailLd(crumbs)]}>
      <PageHead t={t} title={t.pricing.pageTitle} sub={t.pricing.pageSub} crumbs={crumbs} />
      <section className="pz-sec" aria-label={t.pricing.pageTitle}>
        <div className="pz-container">
          <PricingTable p={t.pricing} numberLocale={t.numberLocale} pricing={pricing} agree={legalText(t, t.legal.pricingAgree)} />
          {REFERRAL_PROGRAM ? (
            <p className="pz-center-text">
              <a className="pz-more-link" href={localePath(t.lang, PATHS.partners)}>
                {t.referral.pricingLink}
                <Icon name="arrow-right" className="pz-flip-rtl" />
              </a>
            </p>
          ) : null}
        </div>
      </section>
      <CTA t={t} />
    </Shell>
  );
}

/** /partners, Tidlly Partners (only when REFERRAL_PROGRAM is on; the routes 404 otherwise).
    Each section is a slab beside or around a mockup of the app's Invite & earn screen with one
    set of example data (PartnerMocks): the hero over the link, activity and earnings cards, who
    it suits, the estimate on the deep teal slab, how it works (each step beside where it
    happens), following your link (the leaderboard and the tracking tools), how you get paid with
    the main rules (the rest are in the Terms), questions (FAQPage data) and the way in. The page
    is teal and neutrals only (.pz-pp .pz-cool). Every button goes to Invite & earn in the app,
    through sign-up for a new visitor (PARTNER_START_URL). */
export async function PartnersPage({ t }: { t: Dict }) {
  const r = t.referral;
  const p = r.page;
  const d = r.demo;
  const pricing = await loadPricing();
  const plans = pricing.plans.filter((plan) => plan.usd.monthly > 0).map((plan) => ({ key: plan.key, name: plan.name, monthly: plan.usd.monthly, popular: plan.popular }));
  const demo = partnerDemo(t, plans.find((plan) => plan.popular) ?? plans[0]);
  const terms = `${localePath(t.lang, PATHS.terms)}#referral`;
  const crumbs = trail(t, { name: r.name, href: localePath(t.lang, PATHS.partners) });
  const fmt = new Intl.NumberFormat(t.numberLocale);
  return (
    <Shell t={t} path={PATHS.partners} jsonLd={[trailLd(crumbs), faqPage(p.faq)]}>
      <div className="pz-pp pz-cool">
        <section className="pz-sec" aria-labelledby="partners-title">
          <div className="pz-container is-wide">
            <div className="pz-slab pz-phero">
              <span className="pz-slab-glow is-a" aria-hidden="true" />
              <span className="pz-slab-glow is-b" aria-hidden="true" />
              <div className="pz-phero-copy">
                <nav className="pz-crumbs" aria-label={t.nav.breadcrumb}>
                  <ol>
                    {crumbs.map((c, i) => (
                      <li key={c.href}>{i < crumbs.length - 1 ? <a href={c.href}>{c.name}</a> : <span aria-current="page">{c.name}</span>}</li>
                    ))}
                  </ol>
                </nav>
                <span data-hero-in>
                  <Eyebrow icon="gift">{r.name}</Eyebrow>
                </span>
                <h1 id="partners-title" className="t-hero" data-hero-in="rise">
                  {p.title}
                </h1>
                <p className="t-lead" data-hero-in="rise">
                  {p.sub}
                </p>
                <div data-hero-in>{plans.length ? <TrialButtons t={t} primary={p.start} primaryHref={PARTNER_START_URL} secondaryHref="#estimate" secondary={p.estimateLink} /> : <TrialButtons t={t} primary={p.start} primaryHref={PARTNER_START_URL} />}</div>
                <p className="pz-fine" data-hero-in>
                  {p.startNote}
                </p>
              </div>
              <Mock
                className="pz-phero-mock"
                alt={d.alt.hero}
                tag={d.example}
                notes={[
                  { text: p.heroNotes[0], at: 'is-top is-h1' },
                  { text: p.heroNotes[1], at: 'is-bottom is-endtail is-h2' },
                ]}
              >
                <MockLink t={t} demo={demo} />
                <div className="pz-mk-pair">
                  <MockActivity t={t} demo={demo} chartId="pz-mk-area-hero" />
                  <MockEarnings t={t} demo={demo} />
                </div>
                <MockTabs t={t} active="quickstart" />
              </Mock>
            </div>
          </div>
        </section>
        <section className="pz-sec" aria-labelledby="who-title">
          <div className="pz-container is-wide">
            <div className="pz-slab">
              <SectionHead id="who-title" title={p.whoTitle} sub={p.whoSub} />
              <ul className="pz-who" data-stagger>
                {p.who.map((w) => (
                  <li key={w.title}>
                    <span className="pz-tile-ic">
                      <Icon name={w.icon} size={20} />
                    </span>
                    <strong>{w.title}</strong>
                    <p>{w.body}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
        {/* The estimate needs the plans; without them, the rate track alone. */}
        <section className="pz-sec" id="estimate" aria-labelledby="estimate-title">
          <div className="pz-container is-wide">
            <div className="pz-slab is-band">
              {plans.length ? (
                <>
                  <SectionHead id="estimate-title" title={p.estimate.title} sub={p.estimate.sub} start />
                  <EarningsEstimate copy={p.estimate} hint={p.ladderSub} zonesLabel={r.ladderLabel} sumLabel={r.sumLabel} limit={p.estimate.limit} plans={plans} rungs={r.rungs} numberLocale={t.numberLocale} balanceTimes={REFERRAL_BALANCE_TIMES} />
                </>
              ) : (
                <>
                  <SectionHead id="estimate-title" title={p.ladderTitle} sub={p.ladderSub} start />
                  <div className="pz-rates-solo" data-reveal>
                    <PartnerRates t={t} />
                  </div>
                </>
              )}
            </div>
          </div>
        </section>
        <section className="pz-sec" id="how" aria-labelledby="how-title">
          <div className="pz-container is-wide">
            <div className="pz-slab">
              <SectionHead id="how-title" title={p.stepsTitle} sub={p.stepsSub} />
              <ol className="pz-psteps">
                {p.steps.map((s, i) => (
                  <li key={s.title} className={cx(i % 2 === 1 && 'is-flip')}>
                    <div className="pz-pstep-copy" data-reveal>
                      <span className="pz-panel-n" aria-hidden="true">
                        {fmt.format(i + 1)}
                      </span>
                      <h3>{s.title}</h3>
                      <p>{s.body}</p>
                      {p.tools
                        .filter((tool) => tool.step === i + 1)
                        .map((tool) => (
                          <p key={tool.title} className="pz-ptool">
                            <Icon name={tool.icon} size={18} />
                            <span>
                              <strong>{tool.title}.</strong> {tool.body}
                            </span>
                          </p>
                        ))}
                    </div>
                    {i === 0 ? (
                      <Mock alt={d.alt.link} tag={d.example}>
                        <MockLink t={t} demo={demo} compact />
                      </Mock>
                    ) : i === 1 ? (
                      <Mock alt={d.alt.share} tag={d.example} notes={[{ text: p.friendPerk, at: 'is-top is-endtail is-s2' }]}>
                        <MockShare t={t} demo={demo} />
                      </Mock>
                    ) : (
                      <Mock alt={d.alt.ledger} tag={d.example} notes={[{ text: p.holdNote, at: 'is-top is-s3' }]}>
                        <MockLedger t={t} demo={demo} />
                      </Mock>
                    )}
                  </li>
                ))}
              </ol>
              <div className="pz-center-text">
                <TrialButtons t={t} primary={p.start} primaryHref={PARTNER_START_URL} />
              </div>
            </div>
          </div>
        </section>
        <section className="pz-sec" id="inside" aria-labelledby="inside-title">
          <div className="pz-container is-wide">
            <div className="pz-slab pz-pinside">
              <SectionHead id="inside-title" title={p.inside.title} sub={p.inside.sub} />
              <Mock className="pz-pinside-mock" alt={d.alt.board} tag={d.example} notes={[{ text: p.inside.note, at: 'is-bottom is-b1' }]}>
                <MockTabs t={t} active="leaderboard" />
                <MockLeaderboard t={t} demo={demo} />
              </Mock>
              <ul className="pz-pcols" data-stagger>
                {p.inside.items.map((c) => (
                  <li key={c.title}>
                    <Icon name={c.icon} size={20} />
                    <strong>{c.title}</strong>
                    <p>{c.body}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
        <section className="pz-sec" id="payout" aria-labelledby="payout-title">
          <div className="pz-container is-wide">
            <div className="pz-slab">
              <div className="pz-ppay">
                <div className="pz-ppay-copy">
                  <SectionHead id="payout-title" title={p.pay.title} sub={p.pay.sub} start />
                  <ol className="pz-payline" data-stagger>
                    {p.pay.stages.map((s, i) => (
                      <li key={s.title} className={cx(i === 1 && 'is-hold')}>
                        <strong>{s.title}</strong>
                        <p>{s.body}</p>
                      </li>
                    ))}
                  </ol>
                </div>
                <Mock className="pz-ppay-mock" alt={d.alt.payout} tag={d.example}>
                  <MockPayout t={t} demo={demo} />
                </Mock>
              </div>
              <div className="pz-payways" data-stagger>
                {(['balance', 'cash'] as const).map((way) => (
                  <div key={way} className={cx('pz-payway', `is-${way}`)}>
                    <h3>
                      <Icon name={way === 'balance' ? 'wallet' : 'send'} size={20} />
                      {p.pay[way].title}
                      {way === 'balance' ? <span className="pz-ptag">{p.pay.defaultTag}</span> : null}
                    </h3>
                    <strong className="pz-payway-fig">
                      <bdi dir="ltr">{p.pay[way].figure}</bdi>
                    </strong>
                    <p>{p.pay[way].body}</p>
                  </div>
                ))}
              </div>
              <p className="pz-paychoose">
                <Icon name="shield-check" size={18} />
                {p.pay.choose}
              </p>
              <div className="pz-prules-wrap" data-reveal>
                <h3 id="rules-title" className="t-h3">
                  {p.rulesTitle}
                </h3>
                <dl className="pz-prules">
                  {p.rules.map((rule) => (
                    <div key={rule.title}>
                      <dt>{rule.title}</dt>
                      <dd>{rule.body}</dd>
                    </div>
                  ))}
                </dl>
                <a className="pz-more-link" href={terms}>
                  {p.rulesMore}
                  <Icon name="arrow-right" className="pz-flip-rtl" />
                </a>
              </div>
            </div>
          </div>
        </section>
        <FaqSection id="faq" title={p.faqTitle} items={p.faq} wide className="pz-pfaq" />
        <CTA t={t} title={p.ctaTitle} body={p.ctaBody} primary={p.start} primaryHref={PARTNER_START_URL} secondary={{ href: terms, label: p.ctaTerms }} />
      </div>
    </Shell>
  );
}

/** /features: a section per tool (anchor #<slug>), the bigger ones beside one screenshot and
    the rest as icon and words, then the AI agent, one question per tool (FAQPage data) and
    the call to action. */
export function FeaturesPage({ t }: { t: Dict }) {
  const f = t.featuresIndex;
  const crumbs = trail(t, { name: t.nav.features, href: localePath(t.lang, PATHS.features) });
  const faq = FEATURE_SLUGS.map((slug) => t.features[slug].faq);
  const withShot = FEATURE_SLUGS.filter((slug) => FEATURES[slug].shot);
  const small = FEATURE_SLUGS.filter((slug) => !FEATURES[slug].shot);
  return (
    <Shell t={t} path={PATHS.features} jsonLd={[faqPage(faq), trailLd(crumbs)]}>
      <PageHead t={t} crumbs={crumbs} title={f.title} sub={f.sub}>
        <TrialButtons t={t} primary={t.featurePage.start} />
      </PageHead>
      <section className="pz-sec" aria-label={f.title}>
        <div className="pz-container pz-rows">
          {withShot.map((slug, i) => {
            const c = t.features[slug];
            return <FeatureRow key={slug} t={t} id={slug} kicker={c.nav.label} icon={FEATURES[slug].icon} title={c.title} body={c.body} points={c.points} shot={FEATURES[slug].shot!} flip={i % 2 === 1} />;
          })}
        </div>
      </section>
      <section className="pz-sec is-band">
        <div className="pz-container">
          <div className="pz-pair" data-stagger>
            {small.map((slug) => {
              const c = t.features[slug];
              return (
                <div key={slug} id={slug} className="pz-panel">
                  <span className="pz-kicker">
                    <Icon name={FEATURES[slug].icon} size={16} />
                    {c.nav.label}
                  </span>
                  <h2 className="t-h3">{c.title}</h2>
                  <p className="t-body">{c.body}</p>
                  <CheckList items={c.points} />
                </div>
              );
            })}
            <div id="agent" className="pz-panel">
              <span className="pz-kicker is-smart">
                <Icon name="bot" size={16} />
                {f.agentNav.label}
              </span>
              <h2 className="t-h3">{t.agentTeaser.title}</h2>
              <p className="t-body">{t.agentTeaser.sub}</p>
              <a className="pz-more-link" href={localePath(t.lang, PATHS.agent)}>
                {t.featurePage.agentLink}
                <Icon name="arrow-right" className="pz-flip-rtl" />
              </a>
            </div>
          </div>
        </div>
      </section>
      <FaqSection id="faq" title={t.featurePage.faqTitle} items={faq} />
      <CTA t={t} />
    </Shell>
  );
}

/** Fills the MCP base ({api}) and the public REST API's base ({publicApi}), which can differ. */
const withApi = (s: string) => s.replaceAll('{api}', DOCS_API_URL).replaceAll('{publicApi}', DOCS_PUBLIC_API_URL);

/** A code window with the API base filled in and a copy button. Code is always left to right. */
function Code({ t, label, code }: { t: Dict; label: string; code: string }) {
  const text = withApi(code);
  return (
    <figure className="pz-code">
      <figcaption>
        <span className="pz-shot-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span dir="ltr">{label}</span>
        <CopyButton text={text} label={t.agentPage.connect.copy} done={t.agentPage.connect.copied} />
      </figcaption>
      <pre dir="ltr" tabIndex={0}>
        <code>{text}</code>
      </pre>
    </figure>
  );
}

/** /ai-agent: a live-looking conversation, the AI tools it works with, how to connect,
    the in-app agent, what it can do, connectors to come and questions. */
export function AgentPage({ t }: { t: Dict }) {
  const a = t.agentPage;
  const alsoWorks = MORE_AI_CLIENTS.filter((c) => c.tier === 'documented');
  const crumbs = trail(t, { name: t.nav.features, href: localePath(t.lang, PATHS.features) }, { name: a.eyebrow, href: localePath(t.lang, PATHS.agent) });
  return (
    <Shell t={t} path={PATHS.agent} jsonLd={[faqPage(a.faq), trailLd(crumbs)]}>
      <section className="pz-hero" aria-labelledby="agent-title">
        <div className="pz-container pz-hero-grid">
          <div className="pz-hero-copy">
            <nav className="pz-crumbs is-start" aria-label={t.nav.breadcrumb}>
              <ol>
                {crumbs.map((c, i) => (
                  <li key={c.href}>{i < crumbs.length - 1 ? <a href={c.href}>{c.name}</a> : <span aria-current="page">{c.name}</span>}</li>
                ))}
              </ol>
            </nav>
            <span data-hero-in>
              <Eyebrow icon="bot" smart>
                {a.eyebrow}
              </Eyebrow>
            </span>
            <h1 id="agent-title" className="t-hero" data-hero-in="rise">
              {a.title}
            </h1>
            <p className="t-lead" data-hero-in="rise">
              {a.sub}
            </p>
            <div data-hero-in>
              <TrialButtons t={t} primary={t.featurePage.start} secondaryHref="#connect" secondary={a.connect.title} />
            </div>
          </div>
          <div data-hero-in>
            <AgentChat t={t} demo={a.hero} />
          </div>
        </div>
      </section>
      <section className="pz-sec is-tight" id="clients" aria-labelledby="works-title">
        <div className="pz-container">
          <SectionHead id="works-title" title={a.works.title} sub={a.works.sub} />
          <ClientsGrid t={t} />
          {/* Documented tools listed before their page exists; empty once every tool has one. */}
          {alsoWorks.length ? (
            <div className="pz-also" data-reveal>
              <h3 className="t-h3">{a.works.also}</h3>
              <p lang="en" dir="ltr">
                {alsoWorks.map((c) => c.name).join(' · ')}
              </p>
              <p className="t-body">
                {a.works.alsoNote}{' '}
                <a className="pz-more-link" href="#connect">
                  {a.works.alsoLink}
                  <Icon name="arrow-right" className="pz-flip-rtl" />
                </a>
              </p>
            </div>
          ) : null}
          {/* Named apart from the tools that work: their vendors document no way to add Tidlly. */}
          <div className="pz-also" data-reveal>
            <h3 className="t-h3">{a.works.unclear}</h3>
            <p lang="en" dir="ltr">
              {ALL_AI_CLIENTS.filter((c) => c.tier !== 'documented').map((c, i) => (
                <span key={c.slug}>
                  {i ? ' · ' : null}
                  {clientBySlug(c.slug) ? <a href={localePath(t.lang, clientPath(c.slug))}>{c.name}</a> : c.name}
                </span>
              ))}
            </p>
            <p className="t-body">{a.works.unclearNote}</p>
          </div>
          <p className="pz-fine pz-center-text">{a.works.note}</p>
        </div>
      </section>
      <section className="pz-sec" id="connect" aria-labelledby="connect-title">
        <div className="pz-container">
          <SectionHead id="connect-title" title={a.connect.title} sub={a.connect.sub} />
          <div className="pz-pair" data-stagger>
            <div className="pz-panel">
              <span className="pz-panel-n">1</span>
              <h3 className="t-h3">{a.connect.connectTitle}</h3>
              <p className="t-body">{a.connect.connectBody}</p>
              <Code t={t} label={a.connect.linkLabel} code="{api}/mcp-oauth-dynamic" />
            </div>
            <div className="pz-panel">
              <span className="pz-panel-n">2</span>
              <h3 className="t-h3">{a.connect.askTitle}</h3>
              <p className="t-body">{a.connect.askBody}</p>
              <AgentChat t={t} demo={a.connect.ask} compact />
              <p className="pz-fine">{a.connect.alsoTry}</p>
              <ul className="pz-chips">
                {a.connect.suggestions.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          </div>
          <ol className="pz-steps is-row" data-stagger>
            {a.connect.steps.map((s) => (
              <li key={s.title}>
                <strong>{s.title}</strong>
                <p>{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="pz-sec is-band" aria-labelledby="clients-title">
        <div className="pz-container">
          <SectionHead id="clients-title" title={a.connect.clientsTitle} sub={a.connect.clientsSub} />
          <div className="pz-clients" data-stagger>
            {a.connect.clients.map((c) => (
              <div key={c.name} className="pz-panel">
                <h3 className="t-h3">{c.name}</h3>
                <p className="t-body">{c.how}</p>
                <ol className="pz-mini-steps">
                  {c.steps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
                <Code t={t} label={c.codeLabel} code={c.code} />
                {c.guides.length ? (
                  <p className="pz-fine">
                    {a.connect.guide}{' '}
                    {c.guides.map((slug, i) => (
                      <span key={slug}>
                        {i ? ', ' : null}
                        <a href={localePath(t.lang, clientPath(slug))} lang="en" dir="ltr">
                          {clientBySlug(slug)!.name}
                        </a>
                      </span>
                    ))}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
          <p className="pz-note" data-reveal>
            <Icon name="key" size={18} />
            <span>{withApi(a.connect.keyNote)}</span>
          </p>
        </div>
      </section>
      <section className="pz-sec" aria-labelledby="inapp-title">
        <div className="pz-container">
          <SectionHead id="inapp-title" title={a.inApp.title} sub={a.inApp.sub} />
          <ul className="pz-checks is-centered" data-stagger>
            {a.inApp.points.map((p) => (
              <li key={p}>
                <strong>
                  <Icon name="check" size={18} />
                  {p}
                </strong>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className="pz-sec" aria-labelledby="can-title">
        <div className="pz-container">
          <SectionHead id="can-title" title={a.can.title} sub={a.can.sub} />
          <ul className="pz-checks" data-stagger>
            {a.can.items.map((c) => (
              <li key={c.title}>
                <span className="pz-tile-ic">
                  <Icon name={c.icon} size={20} />
                </span>
                <strong>{c.title}</strong>
                <p>{c.body}</p>
              </li>
            ))}
          </ul>
          <p className="pz-note" data-reveal>
            <Icon name="shield-check" size={18} />
            {a.cannot}
          </p>
        </div>
      </section>
      <section className="pz-sec is-tight" id="connectors" aria-labelledby="connectors-title">
        <div className="pz-container">
          <SectionHead id="connectors-title" title={a.connectors.title} sub={a.connectors.sub} eyebrow={<span className="pz-placeholder">{a.connectors.badge}</span>} />
          <ul className="pz-connectors" data-stagger>
            {a.connectors.items.map((c) => (
              <li key={c.title}>
                <span className="pz-tile-ic">
                  <Icon name={c.icon} size={18} />
                </span>
                <span>
                  <strong>{c.title}</strong>
                  <span>{c.body}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="pz-fine pz-center-text">{a.connectors.planNote}</p>
        </div>
      </section>
      <FaqSection id="faq" title={a.faqTitle} items={a.faq} />
      <CTA t={t} />
    </Shell>
  );
}

export async function ChannelsIndexPage({ t }: { t: Dict }) {
  const c = t.channels;
  // "Also supported" lists the networks customers can connect now (Admin → Providers)
  const on = connectable(await loadActiveProviders());
  const crumbs = trail(t, { name: t.footer.channelsTitle, href: localePath(t.lang, PATHS.channels) });
  return (
    <Shell t={t} path={PATHS.channels} jsonLd={[trailLd(crumbs)]}>
      <PageHead t={t} crumbs={crumbs} title={c.index.title} sub={c.index.sub} />
      <section className="pz-sec" aria-label={c.index.title}>
        <div className="pz-container pz-chgroups">
          <div>
            <h2 id="g-focus" className="t-h3 pz-group-title">
              {c.index.focus.title}
            </h2>
            <p className="t-body pz-group-sub">{c.index.focus.sub}</p>
            <ul className="pz-chcards" data-stagger aria-labelledby="g-focus">
              {CHANNELS.map((ch) => (
                <li key={ch.slug}>
                  <ChannelCard t={t} c={ch} />
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 id="g-more" className="t-h3 pz-group-title">
              {c.index.more.title}
            </h2>
            <p className="t-body pz-group-sub">{c.index.more.sub}</p>
            <ul className="pz-chgrid" aria-labelledby="g-more">
              {/* The networks with a slug keep it as the tile's id: their old pages redirect here. */}
              {OTHER_CHANNELS.filter(on).map((ch) => (
                <li key={ch.slug} id={ch.slug}>
                  <span className="pz-chtile">
                    <img src={ch.icon} width={28} height={28} alt="" loading="lazy" />
                    <span>{networkName(t, ch.slug)}</span>
                  </span>
                </li>
              ))}
              {MORE_CHANNELS.filter(on).map((m) => (
                <li key={m.name}>
                  <span className="pz-chtile">
                    <img src={m.icon} width={28} height={28} alt="" loading="lazy" />
                    <span lang="en" dir="ltr">
                      {m.name}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
      <CTA t={t} />
    </Shell>
  );
}

/** The two questions every channel page answers, filled in from the facts, then the
    network's own questions. */
function channelFaq(t: Dict, facts: ChannelFacts, copy: ChannelCopy) {
  const p = t.channels.page;
  const fill = fillChannel(t, facts);
  return [
    { title: fill(copy.limitQ ?? p.limitQ), content: [fill(p.limitA), copy.limitNote].filter(Boolean).join(' ') },
    { title: fill(p.scheduleQ), content: fill(p.scheduleA) },
    ...copy.faq,
  ];
}

export function ChannelPage({ t, slug }: { t: Dict; slug: string }) {
  const facts = channelBySlug(slug)!;
  const copy = t.channels.items[slug];
  const p = t.channels.page;
  const fmt = new Intl.NumberFormat(t.numberLocale);
  const crumbs = trail(t, { name: t.footer.channelsTitle, href: localePath(t.lang, PATHS.channels) }, { name: networkName(t, facts.slug), href: localePath(t.lang, channelPath(slug)) });
  const faq = channelFaq(t, facts, copy);
  const comments = facts.comments === true ? p.commentsValue.yes : facts.comments === 'text-only' ? p.commentsValue.text : p.commentsValue.no;
  // The guide that explains this network, in this language, when there is one (the first, if
  // several list it).
  const guide = GUIDES.find((g) => g.channels?.includes(slug) && g.lang === t.lang);
  const fill = fillChannel(t, facts);
  // "{agent}", "{claude}" and "{chatgpt}" in the shared reasons link to those pages.
  const agentLinks = {
    agent: <a href={localePath(t.lang, PATHS.agent)}>{p.agentName}</a>,
    claude: <a href={localePath(t.lang, clientPath('claude'))} lang="en" dir="ltr">Claude</a>,
    chatgpt: <a href={localePath(t.lang, clientPath('chatgpt'))} lang="en" dir="ltr">ChatGPT</a>,
  };
  return (
    <Shell t={t} path={channelPath(slug)} jsonLd={[faqPage(faq), trailLd(crumbs)]}>
      <PageHead
        t={t}
        crumbs={crumbs}
        title={copy.h1}
        sub={copy.intro}
        badge={
          <span className="pz-chbadge">
            <img src={facts.icon} width={44} height={44} alt="" />
          </span>
        }
      >
        <TrialButtons t={t} primary={p.start} />
      </PageHead>
      {CHANNEL_SHOT_SLUGS.has(slug) ? (
        <section className="pz-sec is-tight" aria-labelledby="preview-title">
          <div className="pz-container is-wide">
            {/* The first screen's largest picture (Largest Contentful Paint): loaded first and
                painted at once, so it doesn't fade in on scroll like the sections below it. */}
            <div className="pz-stage pz-zoomable" data-parallax>
              <figure className="pz-shot is-bare">
                <div className="pz-shot-zoom">
                  {(['light', 'dark'] as const).map((theme) => (
                    <img key={theme} className={`is-${theme}`} src={channelShotSrc(slug, t.lang, theme)} width={CHANNEL_SHOT.w} height={CHANNEL_SHOT.h} alt={fill(p.previewTitle)} loading="eager" fetchPriority="high" decoding="async" />
                  ))}
                </div>
              </figure>
            </div>
            <div className="pz-sec-head pz-caption-head" data-reveal>
              <h2 id="preview-title" className="t-h3">
                {fill(p.previewTitle)}
              </h2>
              <p className="t-body">{fill(p.previewSub)}</p>
            </div>
          </div>
        </section>
      ) : null}
      <section className="pz-sec" aria-labelledby="facts-title">
        <div className="pz-container">
          <SectionHead id="facts-title" title={p.factsTitle} />
          <dl className="pz-facts" data-stagger>
            <div>
              <dt>{p.limit}</dt>
              <dd className="metric">{fmt.format(facts.limit)}</dd>
            </div>
            <div>
              <dt>{p.editor}</dt>
              <dd>{p.editors[facts.editor]}</dd>
            </div>
            <div>
              <dt>{p.comments}</dt>
              <dd>{comments}</dd>
            </div>
          </dl>
          {copy.limitNote ? <p className="pz-fine pz-center-text">{copy.limitNote}</p> : null}
          {guide && t.guides ? (
            <p className="pz-center-text">
              <a className="pz-more-link" href={localePath(t.lang, guidePath(guide.slug))}>
                {t.guides.page.guideLink.replace('{title}', t.guides.items[guide.slug].h1)}
                <Icon name="arrow-right" className="pz-flip-rtl" />
              </a>
            </p>
          ) : null}
          <div className="pz-formats pz-formats-gap">
            <div data-reveal>
              <h3 className="t-h3">{p.formatsTitle}</h3>
              <CheckList items={copy.formats} />
            </div>
            <div data-reveal>
              <h3 className="t-h3">{p.mediaTitle}</h3>
              <p className="t-body">{copy.media}</p>
            </div>
          </div>
        </div>
      </section>
      <section className="pz-sec is-band" aria-labelledby="why-title">
        <div className="pz-container">
          <SectionHead id="why-title" title={p.featuresTitle} />
          <ul className="pz-checks" data-stagger>
            {copy.features.map((f) => (
              <li key={f.title}>
                <strong>
                  <Icon name="sparkles" size={18} />
                  {f.title}
                </strong>
                <p>{f.body}</p>
              </li>
            ))}
            {p.shared.map((f) => (
              <li key={f.title}>
                <strong>
                  <Icon name={f.icon} size={18} />
                  {f.title}
                </strong>
                <p>{fillAll(f.body, agentLinks)}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <FaqSection id="faq" title={p.faqTitle} items={faq} />
      <section className="pz-sec is-tight" aria-labelledby="related-title">
        <div className="pz-container">
          <h2 id="related-title" className="t-h3 pz-group-title">
            {p.relatedTitle}
          </h2>
          <ul className="pz-chcards">
            {facts.related.map((r) => (
              <li key={r}>
                <ChannelCard t={t} c={channelBySlug(r)!} />
              </li>
            ))}
          </ul>
          <p className="pz-center-text">
            <a className="pz-more-link" href={localePath(t.lang, PATHS.channels)}>
              {t.nav.allChannels}
              <Icon name="arrow-right" className="pz-flip-rtl" />
            </a>
          </p>
        </div>
      </section>
      <CTA t={t} title={fill(copy.ctaTitle ?? p.ctaTitle)} body={fill(p.ctaBody)} />
    </Shell>
  );
}

/** A link card to an AI client's page: the product's mark, its name and what it is. */
function ClientCard({ t, c }: { t: Dict; c: AiClientFacts }) {
  return (
    <a className="pz-chcard" href={localePath(t.lang, clientPath(c.slug))}>
      <span className="pz-tile-ic is-logo">
        <ClientMark c={c} size={20} />
      </span>
      <span>
        <strong lang="en" dir="ltr">
          {c.name}
        </strong>
        <span>{(t.aiClients.items[c.slug] ?? t.aiClients.status[c.slug]).blurb}</span>
      </span>
      <Icon name="chevron-right" className="pz-flip-rtl pz-muted" />
    </a>
  );
}

/** Every documented client's page, grouped by kind: the "Works with" grid on the AI agent page. */
function ClientsGrid({ t }: { t: Dict }) {
  const pages = AI_CLIENTS.filter((c) => c.tier === 'documented');
  return (
    <div className="pz-chgroups">
      {CLIENT_KINDS.filter((kind) => pages.some((c) => c.kind === kind)).map((kind) => (
        <div key={kind}>
          <h3 id={`k-${kind}`} className="t-h3 pz-group-title">
            {t.aiClients.kinds[kind]}
          </h3>
          <ul className="pz-chcards" data-stagger aria-labelledby={`k-${kind}`}>
            {pages
              .filter((c) => c.kind === kind)
              .map((c) => (
              <li key={c.slug}>
                <ClientCard t={t} c={c} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}


/** Where a network's tile links: its page, or its place on the channels overview. */
const netHref = (t: Dict, slug: string) => localePath(t.lang, channelBySlug(slug) ? channelPath(slug) : `${PATHS.channels}#${slug}`);

/** A network's icon. Without `alt` it is decorative (its name is written next to it or in a
    label); pass the name where the icon alone says which channel it is. */
function NetIcon({ slug, size = 20, alt = '' }: { slug: string; size?: number; alt?: string }) {
  return <img src={networkBySlug(slug)!.icon} width={size} height={size} alt={alt} loading="lazy" />;
}

/** The channels floating around the chat in an AI client's hero. */
const HERO_FLOAT = CHANNELS.map((c) => c.slug);

/** The orbit: the focus networks (the ones with a page) close in, the rest further out. */
const ORBIT_INNER = CHANNELS.map((c) => c.slug);
const ORBIT_OUTER = OTHER_CHANNELS.map((c) => c.slug);

/** Every network with an icon, linked ones first, for the channels grid. */
const ALL_NETS = [...CHANNELS.map((c) => c.slug), ...OTHER_CHANNELS.map((c) => c.slug)];

/** A ring of linked channel icons, placed around the centre by angle. */
function OrbitRing({ t, slugs, ring }: { t: Dict; slugs: string[]; ring: 'inner' | 'outer' }) {
  return (
    <ul className={`pz-orbit-ring is-${ring}`}>
      {slugs.map((slug, i) => (
        <li key={slug} style={{ ['--a' as string]: `${(360 / slugs.length) * i + (ring === 'outer' ? 15 : 0)}deg` }}>
          <a href={netHref(t, slug)} aria-label={networkName(t, slug)} title={networkName(t, slug)}>
            <NetIcon slug={slug} size={28} />
          </a>
        </li>
      ))}
    </ul>
  );
}

/** A step card's header: its number, its label and a note on the far side. */
function StepTop({ t, n, label, meta, live }: { t: Dict; n: number; label: string; meta: string; live?: boolean }) {
  return (
    <div className="pz-step-top">
      <span className="pz-panel-n">{new Intl.NumberFormat(t.numberLocale).format(n)}</span>
      <strong>{label}</strong>
      <span className={cx('pz-step-meta', live && 'is-live')}>
        {live ? <i aria-hidden="true" /> : <Icon name="clock" size={14} />}
        {meta}
      </span>
    </div>
  );
}

/** A table cell: addresses are code, always left to right. */
/** A comparison table: `head` names the columns, the first being the row labels. Used by the
    AI client pages and the /compare pages. */
function CompareTable({ head, rows }: { head: ReactNode[]; rows: { label: string; cells: ReactNode[] }[] }) {
  return (
    <div className="pz-compare-scroll" data-reveal>
      <table className="pz-compare-table is-text">
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label}>
              <th scope="row">{row.label}</th>
              {row.cells.map((c, i) => (
                <td key={i}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A link card with a title and one line, in the channel cards' style; `lang` marks a page in
    the other language. */
function LinkCard({ href, title, body, lang }: { href: string; title: string; body: string; lang?: Lang }) {
  return (
    <a className="pz-chcard" href={href} {...(lang ? { lang, dir: lang === 'ar' ? 'rtl' : 'ltr', hrefLang: lang } : {})}>
      <span>
        <strong>{title}</strong>
        <span>{body}</span>
      </span>
      <Icon name="chevron-right" className="pz-flip-rtl pz-muted" />
    </a>
  );
}

/** The steps of one way to connect, each with its snippet, under the method's label. */
function MethodPanel({ t, auth, steps, words, title }: { t: Dict; auth: ClientAuth; steps: (ClientCode | null)[]; words: { label: string; steps: string[] }; title: string }) {
  return (
    <div className="pz-panel pz-method-panel" data-reveal>
      <span className={cx('pz-method', auth !== 'oauth' && 'is-key')}>
        <Icon name={auth === 'key' ? 'key' : auth === 'api' ? 'globe' : 'shield-check'} size={14} />
        {words.label}
      </span>
      <h3 className="t-h3">{title}</h3>
      <ol className="pz-mini-steps is-code">
        {steps.map((code, i) => (
          <li key={i}>
            <div>
              <p>{words.steps[i]}</p>
              {code ? <Code t={t} label={code.label} code={code.code} /> : null}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** The foot of every client page: its related clients, then the links to the lists and the
    line that says when the vendor's docs were last read. */
function ClientRelated({ t, facts, updated }: { t: Dict; facts: AiClientFacts; updated: string }) {
  const p = t.aiClients.page;
  return (
    <section className="pz-sec is-tight" aria-labelledby="related-title">
      <div className="pz-container">
        <h2 id="related-title" className="t-h3 pz-group-title">
          {p.relatedTitle}
        </h2>
        <ul className="pz-chcards">
          {facts.related.map((r) => (
            <li key={r}>
              <ClientCard t={t} c={clientBySlug(r)!} />
            </li>
          ))}
        </ul>
        <p className="pz-fine pz-aifine">
          {p.relatedLabel} <a href={`${localePath(t.lang, PATHS.agent)}#clients`}>{p.allClients}</a>, <a href={localePath(t.lang, PATHS.channels)}>{t.nav.allChannels}</a>,{' '}
          <a href={localePath(t.lang, PATHS.pricing)}>{t.nav.pricing}</a>. {updated} {t.agentPage.works.note}
        </p>
      </div>
    </section>
  );
}

/** The day a client's vendor docs were last read, written out in the page's language. */
const checkedDate = (t: Dict, facts: AiClientFacts) => new Intl.DateTimeFormat(t.numberLocale, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(facts.checked));

/** The page of a client whose vendor documents no way to add Tidlly (tier `vague` or `none`):
    where things stand, with the vendor's own lines quoted, linked and dated, then what works
    today (a route the vendor does document, the closest documented client, and the MCP
    address), questions (FAQPage data), related pages and the call to action. It says nothing
    connects, so it shares none of the full page's "{name} works with" lines. */
function AiClientStatusPage({ t, facts }: { t: Dict; facts: AiClientFacts }) {
  const copy = t.aiClients.status[facts.slug];
  const p = t.aiClients.page;
  const s = t.aiClients.statusPage;
  const fill = (text: string) => text.replaceAll('{name}', facts.name).replaceAll('{date}', checkedDate(t, facts));
  const path = clientPath(facts.slug);
  const agentPath = localePath(t.lang, PATHS.agent);
  const crumbs = trail(t, { name: t.agentPage.eyebrow, href: agentPath }, { name: facts.name, href: localePath(t.lang, path) });
  const faq = copy.faq.map((f) => ({ title: f.title, content: withApi(f.content) }));
  const sibling = facts.sibling ? clientBySlug(facts.sibling) : undefined;
  return (
    <Shell t={t} path={path} jsonLd={[webPage({ path: localePath(t.lang, path), name: copy.h1, description: copy.description, lang: t.lang, updated: facts.checked }), faqPage(faq), trailLd(crumbs)]}>
      <div className="pz-aipage">
        <section className="pz-aihero" aria-labelledby="client-title">
          <div className="pz-container pz-hero-grid">
            <div className="pz-hero-copy">
              <nav className="pz-crumbs is-start" aria-label={t.nav.breadcrumb}>
                <ol>
                  {crumbs.map((c, i) => (
                    <li key={c.href}>{i < crumbs.length - 1 ? <a href={c.href}>{c.name}</a> : <span aria-current="page">{c.name}</span>}</li>
                  ))}
                </ol>
              </nav>
              <span className="pz-aichip" data-hero-in>
                <span className="pz-aichip-ic is-logo">
                  <ClientMark c={facts} size={16} />
                </span>
                {fill(s.eyebrow)}
              </span>
              <h1 id="client-title" className="display" data-hero-in="rise">
                {copy.h1}
              </h1>
              <ul className="pz-aibullets" data-hero-in="rise">
                {copy.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
              <div data-hero-in>
                <TrialButtons t={t} primary={s.start} secondaryHref="#status" secondary={s.standLink} />
              </div>
              <p className="pz-aismall" data-hero-in="rise">
                {fill(s.smallPrint)} <a href={`${agentPath}#clients`}>{s.smallPrintLink}</a>.
              </p>
            </div>
            <div className="pz-aihero-art" data-hero-in>
              <div className="pz-panel pz-status-card">
                <span className="pz-tile-ic is-logo">
                  <ClientMark c={facts} size={28} />
                </span>
                <span className="pz-method is-key">
                  <Icon name="circle-help" size={14} />
                  {s.tiers[facts.tier === 'none' ? 'none' : 'vague']}
                </span>
                <p className="t-body">{copy.stand.summary}</p>
                <p className="pz-fine">{fill(s.checked)}</p>
              </div>
            </div>
          </div>
        </section>

        <section className="pz-sec" id="status" aria-labelledby="status-title">
          <div className="pz-container">
            <SectionHead id="status-title" start title={s.standTitle} sub={fill(s.standSub)} />
            <div className="pz-pair" data-stagger>
              <div className="pz-panel">
                <h3 className="t-h3">{fill(s.documentedTitle)}</h3>
                <CheckList items={copy.stand.documented} />
              </div>
              <div className="pz-panel">
                <h3 className="t-h3">{fill(s.missingTitle)}</h3>
                <ul className="pz-client-notes">
                  {copy.stand.missing.map((m) => (
                    <li key={m}>
                      <Icon name="circle-help" size={16} />
                      <span>{m}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="pz-panel pz-quotes" data-reveal>
              <h3 className="t-h3">{fill(s.quotesTitle)}</h3>
              <ul lang="en" dir="ltr">
                {facts.docs.map((d) => (
                  <li key={d.quote}>
                    <blockquote cite={d.url}>“{d.quote}”</blockquote>
                    <a href={d.url} rel="noopener nofollow" target="_blank">
                      {d.label}
                    </a>
                  </li>
                ))}
              </ul>
              <p className="pz-fine">{fill(s.checked)}</p>
            </div>
          </div>
        </section>

        <section className="pz-sec is-ruled" id="today" aria-labelledby="today-title">
          <div className="pz-container">
            <SectionHead id="today-title" start title={s.todayTitle} sub={copy.today.body} />
            <div className="pz-panel" data-reveal>
              <CheckList items={copy.today.points} />
            </div>
            {facts.methods.map((m) => (
              <MethodPanel key={m.auth} t={t} auth={m.auth} steps={m.steps} words={copy.methods[m.auth]!} title={s.methodTitle} />
            ))}
            <div className={cx('pz-status-next', sibling && 'pz-pair')} data-stagger>
              {sibling ? (
                <div className="pz-panel">
                  <h3 className="t-h3">{fillAll(s.siblingTitle, { name: sibling.name })}</h3>
                  <ClientCard t={t} c={sibling} />
                </div>
              ) : null}
              <div className="pz-panel">
                <h3 className="t-h3">{s.addressTitle}</h3>
                <p className="t-body">{s.addressBody}</p>
                <Code t={t} label={s.addressLabel} code={MCP_ENDPOINTS.oauth} />
                <a className="pz-more-link" href={`${agentPath}#connect`}>
                  {s.addressLink}
                  <Icon name="arrow-right" className="pz-flip-rtl" />
                </a>
              </div>
            </div>
          </div>
        </section>

        <FaqSection id="faq" title={fill(p.faqTitle)} items={faq} wide className="is-ruled" />
        <ClientRelated t={t} facts={facts} updated={fill(s.checked)} />
        <CTA t={t} title={s.ctaTitle} body={s.ctaBody} visual={<Shot t={t} id="calendar-preview" />} />
      </div>
    </Shell>
  );
}

const CompareCell = ({ text }: { text: string }) =>
  text.startsWith('{api}') ? (
    <code dir="ltr" className="pz-inline-code">
      {withApi(text)}
    </code>
  ) : (
    <>{text}</>
  );

/** One AI client's page, in the same order as the reference layout studied in
    docs/tidlly/ai-pages-postiz-breakdown.md: a hero with the client chatting to Tidlly, the
    Connect and Ask cards with the numbered steps, the channel orbit, a comparison table, what it
    can do, the MCP server, example requests, every channel, the client beside its siblings,
    pricing, security and troubleshooting, questions (FAQPage data), related pages and the call
    to action. Each client shows its own mark next to its name. */
export async function AiClientPage({ t, slug }: { t: Dict; slug: string }) {
  const facts = clientBySlug(slug)!;
  // A client whose vendor documents no way in gets the status page, which claims no connection.
  if (facts.tier !== 'documented') return <AiClientStatusPage t={t} facts={facts} />;
  const copy = t.aiClients.items[slug];
  const p = t.aiClients.page;
  // The networks it can reach: those customers can connect now (Admin → Providers)
  const on = connectable(await loadActiveProviders());
  const updated = p.updated.replace('{date}', checkedDate(t, facts));
  const lead = facts.methods[0];
  const fill = (s: string) => s.replaceAll('{name}', facts.name).replaceAll('{n}', new Intl.NumberFormat(t.numberLocale).format(lead.steps.length));
  const path = clientPath(slug);
  const agentHref = `${localePath(t.lang, PATHS.agent)}#clients`;
  const crumbs = trail(t, { name: t.agentPage.eyebrow, href: localePath(t.lang, PATHS.agent) }, { name: facts.name, href: localePath(t.lang, path) });
  const faq = [...copy.faq, ...p.sharedFaq].map((f) => ({ title: fill(f.title), content: withApi(fill(f.content)) }));
  const leadCode = lead.steps.find((s) => s !== null);
  const leadWords = copy.methods[lead.auth]!;
  const versusHref = (href: string) => (href === 'self' ? null : href === 'agent' ? agentHref : localePath(t.lang, clientPath(href)));
  return (
    <Shell t={t} path={path} jsonLd={[webPage({ path: localePath(t.lang, path), name: copy.h1, description: copy.description, lang: t.lang, updated: facts.checked }), faqPage(faq), trailLd(crumbs)]}>
      <div className="pz-aipage">
        <section className="pz-aihero" aria-labelledby="client-title">
          <div className="pz-container pz-hero-grid">
            <div className="pz-hero-copy">
              <nav className="pz-crumbs is-start" aria-label={t.nav.breadcrumb}>
                <ol>
                  {crumbs.map((c, i) => (
                    <li key={c.href}>{i < crumbs.length - 1 ? <a href={c.href}>{c.name}</a> : <span aria-current="page">{c.name}</span>}</li>
                  ))}
                </ol>
              </nav>
              <span className="pz-aichip" data-hero-in>
                <span className="pz-aichip-ic is-logo">
                  <ClientMark c={facts} size={16} />
                </span>
                {fill(p.eyebrow)}
              </span>
              <h1 id="client-title" className="display" data-hero-in="rise">
                {copy.h1}
              </h1>
              {/* The largest text in the first screen: painted at once and only rises, like the H1 */}
              <ul className="pz-aibullets" data-hero-in="rise">
                {copy.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
              <div data-hero-in>
                <TrialButtons t={t} primary={p.start} secondaryHref="#connect" secondary={fill(p.stepsLink)} />
              </div>
              <p className="pz-aismall" data-hero-in="rise">
                {fill(p.smallPrint).replace('{updated}', updated)} <a href={agentHref}>{p.smallPrintLink}</a>.
              </p>
            </div>
            <div className="pz-aihero-art" data-hero-in>
              <ul className="pz-float" aria-hidden="true">
                {HERO_FLOAT.map((s) => (
                  <li key={s}>
                    <NetIcon slug={s} size={26} />
                  </li>
                ))}
              </ul>
              <AgentChat t={t} demo={copy.demo} frame={{ title: facts.name, online: fill(p.frameOnline), icon: KIND_ICON[facts.kind], logo: facts.logo, input: fill(p.frameInput) }} />
            </div>
          </div>
        </section>

        <section className="pz-sec" id="connect" aria-labelledby="connect-title">
          <div className="pz-container">
            <SectionHead id="connect-title" start title={fill(p.connectTitle)} sub={fill(p.connectSub)} />
            <div className="pz-pair" data-stagger>
              <div className="pz-panel pz-step-card">
                <StepTop t={t} n={1} label={p.connectLabel} meta={p.connectTime} />
                <h3 className="t-h3">{copy.connect.title}</h3>
                <p className="t-body">{copy.connect.body}</p>
                {leadCode ? <Code t={t} label={leadCode.label} code={leadCode.code} /> : null}
                <ul className="pz-client-notes">
                  {copy.notes.map((n) => (
                    <li key={n}>
                      <Icon name="circle-help" size={16} />
                      <span>{n}</span>
                    </li>
                  ))}
                  <li>
                    <Icon name="file-text" size={16} />
                    <span>
                      {fill(p.docs)}{' '}
                      {facts.docs.map((d, i) => (
                        <span key={d.url}>
                          {i ? ', ' : null}
                          <a href={d.url} rel="noopener nofollow" target="_blank" lang="en" dir="ltr">
                            {d.label}
                          </a>
                        </span>
                      ))}
                    </span>
                  </li>
                </ul>
              </div>
              <div className="pz-panel pz-step-card">
                <StepTop t={t} n={2} label={p.askLabel} meta={p.askLive} live />
                <h3 className="t-h3">{fill(p.askTitle)}</h3>
                <p className="t-body">{fill(p.askBody)}</p>
                <div className="pz-askchat" data-art>
                  <p className="pz-chat-msg" dir="auto">
                    {copy.ask.prompt}
                  </p>
                  <div className="pz-askchat-reply" data-step style={{ ['--d' as string]: '300ms' }}>
                    <span className="pz-tile-ic is-logo" aria-hidden="true">
                      <ClientMark c={facts} size={16} />
                    </span>
                    <div>
                      <p dir="auto">{copy.ask.reply}</p>
                      <span className="pz-via">
                        {p.via}
                        {copy.ask.nets.map((n) => (
                          <NetIcon key={n} slug={n} size={16} alt={networkName(t, n)} />
                        ))}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="pz-alsotry">
                  <span className="pz-fine">{p.alsoTry}</span>
                  <ul className="pz-chips">
                    {copy.alsoTry.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
            <ol className="pz-steps is-row is-flow" data-stagger aria-label={leadWords.how}>
              {leadWords.steps.map((s) => (
                <li key={s}>
                  <p>{s}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="pz-orbit-band" aria-labelledby="orbit-title">
          <div className="pz-container">
            <div className="pz-sec-head" data-reveal>
              <h2 id="orbit-title" className="t-h2">
                {p.orbitTitle}
              </h2>
              <p className="t-lead">{fill(p.orbitSub)}</p>
            </div>
            <div className="pz-orbit" data-reveal>
              <span className="pz-orbit-core">
                <img src="/logo.svg" width={64} height={64} alt="Tidlly" />
              </span>
              <OrbitRing t={t} slugs={ORBIT_INNER} ring="inner" />
              <OrbitRing t={t} slugs={ORBIT_OUTER} ring="outer" />
            </div>
          </div>
        </section>

        <section className="pz-sec" aria-labelledby="compare-title">
          <div className="pz-container">
            <SectionHead id="compare-title" start title={copy.compare.title} sub={copy.compare.sub} />
            <CompareTable head={copy.compare.head} rows={copy.compare.rows.map(([label, ...cells]) => ({ label, cells: cells.map((c) => <CompareCell text={c} />) }))} />
            <p className="pz-fine pz-aifine">{copy.compare.note}</p>
            {/* A second method that isn't the key (a client that leads with its key) takes its own line as the title */}
            {facts.methods.slice(1).map((m) => (
              <MethodPanel key={m.auth} t={t} auth={m.auth} steps={m.steps} words={copy.methods[m.auth]!} title={m.auth === 'key' ? p.otherMethod : copy.methods[m.auth]!.how} />
            ))}
          </div>
        </section>

        <section className="pz-sec is-ruled" aria-labelledby="can-title">
          <div className="pz-container">
            <SectionHead id="can-title" start title={fill(p.canTitle)} sub={p.canSub} />
            <ul className="pz-fcards" data-stagger>
              {t.agentPage.can.items.map((c) => (
                <li key={c.title}>
                  <span className="pz-tile-ic">
                    <Icon name={c.icon} size={20} />
                  </span>
                  <h3>{c.title}</h3>
                  <p>{c.body}</p>
                </li>
              ))}
            </ul>
            <p className="pz-note" data-reveal>
              <Icon name="shield-check" size={18} />
              {t.agentPage.cannot}
            </p>
          </div>
        </section>

        <section className="pz-sec is-ruled" aria-labelledby="mcp-title">
          <div className="pz-container">
            <SectionHead id="mcp-title" start title={p.mcpTitle} sub={fill(p.mcpSub)} />
            <div className="pz-panel pz-split" data-reveal>
              <div className="pz-split-copy">
                <h3 className="t-h3">{fill(p.mcpCardTitle)}</h3>
                <p className="t-body">{fill(p.mcpCardBody)}</p>
                <CheckList items={p.mcpPoints.map(fill)} />
              </div>
              <figure className="pz-code is-tools">
                <figcaption>
                  <span className="pz-shot-dots" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                  <span>{p.mcpCodeLabel}</span>
                </figcaption>
                <dl>
                  {facts.methods.map((m) =>
                    m.auth === 'api' ? null : (
                      <div key={m.auth} className="is-endpoint">
                        <dt dir="ltr">{withApi(MCP_ENDPOINTS[m.auth])}</dt>
                        <dd>{copy.methods[m.auth]!.label}</dd>
                      </div>
                    )
                  )}
                  {MCP_TOOLS.map((tool) => (
                    <div key={tool}>
                      <dt dir="ltr">{tool}</dt>
                      <dd>{p.mcpTools[tool]}</dd>
                    </div>
                  ))}
                </dl>
              </figure>
            </div>
          </div>
        </section>

        <section className="pz-sec is-ruled" aria-labelledby="prompts-title">
          <div className="pz-container">
            <SectionHead id="prompts-title" start title={fill(p.promptsTitle)} sub={fill(p.promptsSub)} />
            <ul className="pz-pcards" data-stagger>
              {copy.prompts.map((pr) => (
                <li key={pr.text}>
                  <div className="pz-pcard-top">
                    <span className="pz-kicker">{pr.tag}</span>
                    <span className="pz-pcard-nets">
                      {pr.nets.map((n) => (
                        <NetIcon key={n} slug={n} size={18} alt={networkName(t, n)} />
                      ))}
                    </span>
                  </div>
                  <h3>{pr.title}</h3>
                  <p className="pz-pcard-quote" lang={pr.lang} dir={pr.lang === 'ar' ? 'rtl' : 'ltr'}>
                    {pr.text}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="pz-sec is-ruled" aria-labelledby="nets-title">
          <div className="pz-container">
            <SectionHead id="nets-title" start title={fill(p.channelsTitle)} sub={fill(p.channelsSub)} />
            <ul className="pz-chgrid is-dense" data-stagger>
              {ALL_NETS.filter((s) => on(networkBySlug(s)!)).map((s) => (
                <li key={s}>
                  <a className="pz-chtile is-link" href={netHref(t, s)}>
                    <NetIcon slug={s} size={24} />
                    <span>{networkName(t, s)}</span>
                  </a>
                </li>
              ))}
              {MORE_CHANNELS.filter(on).map((c) => (
                <li key={c.name}>
                  <span className="pz-chtile">
                    <img src={c.icon} width={24} height={24} alt="" loading="lazy" />
                    <span lang="en" dir="ltr">
                      {c.name}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="pz-fine pz-aifine">{fill(p.channelsNote)}</p>
          </div>
        </section>

        <section className="pz-sec is-ruled" aria-labelledby="versus-title">
          <div className="pz-container">
            <SectionHead id="versus-title" start title={copy.versus.title} sub={copy.versus.sub} />
            <ul className="pz-fcards is-versus" data-stagger>
              {copy.versus.items.map((v) => {
                const href = versusHref(v.href);
                return (
                  <li key={v.name} className={cx(!href && 'is-current')}>
                    {href ? null : <span className="pz-vtag">{p.thisPage}</span>}
                    <h3>
                      <bdi lang="en">{href ? <a href={href}>{v.name}</a> : v.name}</bdi>
                    </h3>
                    <p>{v.body}</p>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <section className="pz-sec is-ruled" aria-labelledby="help-title">
          <div className="pz-container">
            <SectionHead id="help-title" start title={p.helpTitle} />
            <ul className="pz-fcards" data-stagger>
              <li>
                <h3>{p.costTitle}</h3>
                <p>{fill(p.costBody)}</p>
                <a className="pz-more-link" href={localePath(t.lang, PATHS.pricing)}>
                  {p.costLink}
                  <Icon name="arrow-right" className="pz-flip-rtl" />
                </a>
              </li>
              <li>
                <h3>{p.securityTitle}</h3>
                <p>{fill(p.securityBody)}</p>
              </li>
              <li>
                <h3>{p.troubleTitle}</h3>
                <CheckList items={copy.trouble} />
              </li>
            </ul>
          </div>
        </section>

        <FaqSection id="faq" title={fill(p.faqTitle)} items={faq} wide className="is-ruled" />

        <ClientRelated t={t} facts={facts} updated={updated} />
        <CTA t={t} title={fill(p.ctaTitle)} body={fill(p.ctaBody)} visual={<Shot t={t} id="calendar-preview" />} />
      </div>
    </Shell>
  );
}

/** Fills a legal text: {company} and the other company values from NEXT_PUBLIC_LEGAL_*
    (a marked placeholder until set), {email} as a mailto link, {date} as the last-updated
    date, and {terms}, {privacy}, {refund}, {contact}, the platform policies and {source} (the
    source code) as links. */
function legalText(t: Dict, s: string): ReactNode {
  return s.split(/\{(\w+)\}/).map((part, i) => {
    if (i % 2 === 0) return part;
    if (part === 'date') return new Intl.DateTimeFormat(t.numberLocale, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(LEGAL_UPDATED));
    if (Object.hasOwn(LEGAL, part)) {
      const key = part as LegalValueKey;
      const value = LEGAL[key];
      if (!value) return <bdi key={i} className="pz-placeholder">{t.legal.placeholders[key]}</bdi>;
      if (key === 'email') return <a key={i} href={`mailto:${value}`}><bdi>{value}</bdi></a>;
      if (key === 'refundDays') return new Intl.NumberFormat(t.numberLocale).format(Number(value));
      return <bdi key={i}>{value}</bdi>;
    }
    if ((LEGAL_PAGES as readonly string[]).includes(part)) {
      const key = part as LegalPageKey;
      return <a key={i} href={localePath(t.lang, PATHS[key])}>{t.legal.links[key]}</a>;
    }
    if (Object.hasOwn(POLICY_URLS, part)) {
      const key = part as keyof typeof POLICY_URLS;
      return <a key={i} href={POLICY_URLS[key]} rel="noopener" target="_blank">{t.legal.links[key]}</a>;
    }
    if (part === 'source') return <a key={i} href={SOURCE_URL} rel="noopener" target="_blank"><bdi>{t.legal.links.source}</bdi></a>;
    throw new Error(`Unknown token {${part}} in the legal copy.`);
  });
}

/** /terms, /privacy, /refund and /contact: a long-form document in the reading column, with
    its last-updated date and a table of contents (the Arabic pages also say the English text
    prevails). No motion on the text, so it reads and prints without scripts. */
/** The sections of a legal page or /about: a heading each, then paragraphs and lists. */
function DocSections({ t, sections, className }: { t: Dict; sections: LegalSection[]; className: string }) {
  return (
    <div className={className}>
      {sections.map((s) => (
        <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`}>
          <h2 id={`${s.id}-title`}>{s.title}</h2>
          {s.body.map((b, i) =>
            typeof b === 'string' ? (
              <p key={i}>{legalText(t, b)}</p>
            ) : 'text' in b ? (
              <p key={i}>{legalText(t, b.text)}</p>
            ) : (
              <ul key={i}>
                {b.list.map((item, j) => (
                  <li key={j}>{legalText(t, item)}</li>
                ))}
              </ul>
            ),
          )}
        </section>
      ))}
    </div>
  );
}

/** /about: what Tidlly is and the company behind it, laid out like /contact. */
export function AboutPage({ t }: { t: Dict }) {
  const doc = t.about;
  const crumbs = trail(t, { name: doc.title, href: localePath(t.lang, PATHS.about) });
  return (
    <Shell t={t} path={PATHS.about} jsonLd={[aboutPage(t), trailLd(crumbs)]}>
      <PageHead t={t} crumbs={crumbs} title={doc.title} sub={legalText(t, doc.sub)} />
      <section className="pz-sec" aria-label={doc.title}>
        <div className="pz-container is-narrow">
          <DocSections t={t} sections={doc.sections} className="pz-legal-body is-contact" />
        </div>
      </section>
    </Shell>
  );
}

export function LegalPage({ t, page }: { t: Dict; page: LegalPageKey }) {
  const doc = t.legal[page];
  const isDoc = page !== 'contact';
  const crumbs = trail(t, { name: doc.title, href: localePath(t.lang, PATHS[page]) });
  // The Refund Policy keeps only the blocks of the chosen refund wording.
  const keep = (b: LegalBlock) => typeof b === 'string' || !b.when || b.when === REFUND_MODE;
  const sections = doc.sections.map((s) => ({ ...s, body: s.body.filter(keep) })).filter((s) => s.body.length);
  return (
    <Shell t={t} path={PATHS[page]} jsonLd={[trailLd(crumbs)]}>
      <PageHead t={t} crumbs={crumbs} title={doc.title} sub={legalText(t, doc.sub)} />
      <section className="pz-sec" aria-label={doc.title}>
        <div className="pz-container is-narrow">
          {isDoc ? <p className="pz-legal-updated">{legalText(t, t.legal.updated)}</p> : null}
          {isDoc && t.legal.prevails ? <p className="pz-legal-note">{t.legal.prevails}</p> : null}
          {isDoc ? (
            <nav className="pz-legal-toc" aria-labelledby="legal-toc">
              <h2 id="legal-toc">{t.legal.toc}</h2>
              <ol>
                {sections.map((s) => (
                  <li key={s.id}>
                    <a href={`#${s.id}`}>{s.title}</a>
                  </li>
                ))}
              </ol>
            </nav>
          ) : null}
          <DocSections t={t} sections={sections} className={cx('pz-legal-body', !isDoc && 'is-contact')} />
        </div>
      </section>
    </Shell>
  );
}

/** A tool's icon on a white tile (lib/compare.ts `logo`), like an AI client's card. */
function CompetitorMark({ c }: { c: CompetitorFacts }) {
  return (
    <span className="pz-tile-ic is-logo" aria-hidden="true">
      <img src={c.logo} width={20} height={20} alt="" />
    </span>
  );
}

/** The price cells every comparison and the index share: Tidlly's cheapest plan for a size
    (its founder price while the offer is open) and the other tool's total at that size. */
function comparePrices(t: Dict, pricing: Pricing) {
  const p = t.compare.page;
  const fmt = new Intl.NumberFormat(t.numberLocale, { maximumFractionDigits: 0 });
  // To the cent when a price isn't whole (Tidlly's $9.99), like the pricing cards.
  const fmtCents = new Intl.NumberFormat(t.numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const usd = (n: number) => (
    <bdi dir="ltr" className="pz-usd">
      ${Number.isInteger(n) ? fmt.format(n) : fmtCents.format(n)}
    </bdi>
  );
  const founderOpen = pricing.founder.open && pricing.founder.cap > 0 && pricing.plans.some((plan) => plan.founderPrice);
  const limit = (plan: PlanView, key: 'channels' | 'team') => plan.featureItems.find((f) => f.key === key)?.value ?? 0;
  // The cheapest Tidlly plan with enough channels and people (team 0 = just you, -1 = unlimited).
  const tidllyPlan = (size: CompareSize) =>
    [...pricing.plans]
      .sort((a, b) => a.usd.monthly - b.usd.monthly)
      .find((plan) => {
        const channels = limit(plan, 'channels');
        const seats = limit(plan, 'team');
        return (channels < 0 || channels >= size.channels) && (size.people < 0 ? seats < 0 : seats < 0 || Math.max(seats, 1) >= size.people);
      });
  const tidlly = (size: CompareSize) => {
    const plan = tidllyPlan(size);
    return !plan
      ? '—'
      : plan.founderPrice && founderOpen
        ? fillAll(p.tidllyCell, { price: usd(plan.usd.monthly), plan: plan.name, regular: usd(plan.list.monthly), cap: fmt.format(pricing.founder.cap) })
        : fillAll(p.tidllyCellRegular, { price: usd(plan.usd.monthly), plan: plan.name });
  };
  const them = (facts: CompetitorFacts, size: CompareSize) => {
    const plan = theirPlan(facts, size);
    const total = plan?.monthlyTotals[size.channels];
    return !plan || total === undefined ? '—' : fillAll(p.themCell, { price: usd(total), plan: plan.name });
  };
  return { founderOpen, tidlly, them };
}

/** The /compare index: every tool in one table, Tidlly first, with its free plan, trial,
    Arabic interface, AI assistants, approvals and price at the comparisons' middle size; then
    a card per comparison (lib/compare.ts), listed for search engines as an ItemList. */
export async function CompareIndexPage({ t }: { t: Dict }) {
  const c = t.compare;
  const g = c.index.table;
  const pricing = await loadPricing();
  const prices = comparePrices(t, pricing);
  const crumbs = trail(t, { name: c.page.crumb, href: localePath(t.lang, PATHS.compare) });
  const fmt = new Intl.NumberFormat(t.numberLocale);
  const plural = new Intl.PluralRules(t.numberLocale);
  const days = (n: number | null) => (n === null ? g.notStated : n > 0 ? (g.days[plural.select(n)] ?? g.days.other).replace('{n}', fmt.format(n)) : g.noTrial);
  const freeChannels = pricing.free?.featureItems.find((f) => f.key === 'channels')?.value;
  // Tidlly's trial is its cheapest paid plan's (the plans come in the order Admin → Plans sets).
  const ourTrial = [...pricing.plans].sort((a, b) => a.usd.monthly - b.usd.monthly)[0]?.trialDays ?? 0;
  const size = COMPARE_SIZES[1];
  const pages = COMPETITORS.map((x) => ({ x, href: localePath(t.lang, comparePath(x.slug)), copy: c.items[x.slug] }));
  return (
    <Shell t={t} path={PATHS.compare} jsonLd={[itemList(pages.map((page) => ({ name: page.copy.h1, path: page.href }))), trailLd(crumbs)]}>
      <PageHead t={t} crumbs={crumbs} title={c.index.title} sub={c.index.sub} />
      <section className="pz-sec" aria-labelledby="glance-title">
        <div className="pz-container">
          <SectionHead id="glance-title" start title={g.title} sub={g.sub} />
          <div className="pz-compare-scroll" data-reveal>
            <table className="pz-compare-table is-text is-glance">
              <thead>
                <tr>
                  {g.head.map((h) => (
                    <th key={h} scope="col">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr className="is-us">
                  <th scope="row">
                    <a className="pz-glance-tool" href={localePath(t.lang, PATHS.pricing)}>
                      <Wordmark height={34} label={g.us.name} />
                    </a>
                  </th>
                  <td>{freeChannels ? g.us.free.replace('{n}', fmt.format(freeChannels)) : g.us.freeNo}</td>
                  <td>{days(ourTrial)}</td>
                  <td>{g.us.arabic}</td>
                  <td>{g.us.mcp}</td>
                  <td>{g.us.approvals}</td>
                  <td>{prices.tidlly(size)}</td>
                </tr>
                {pages.map(({ x, href, copy }) => (
                  <tr key={x.slug}>
                    <th scope="row">
                      <a className="pz-glance-tool" href={href}>
                        <CompetitorMark c={x} />
                        <span lang="en" dir="ltr">
                          {x.name}
                        </span>
                      </a>
                    </th>
                    <td>{copy.glance.free.replace('{freeChannels}', fmt.format(x.free?.channels ?? 0))}</td>
                    <td>{copy.glance.trial ?? days(x.trialDays)}</td>
                    <td>{copy.glance.arabic}</td>
                    <td>{copy.glance.mcp}</td>
                    <td>{copy.glance.approvals}</td>
                    <td>{prices.them(x, size)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="pz-fine pz-aifine">{g.note}</p>
        </div>
      </section>
      <section className="pz-sec" aria-labelledby="cards-title">
        <div className="pz-container">
          <SectionHead id="cards-title" start title={c.index.cards.title} sub={c.index.cards.sub} />
          <ul className="pz-chcards" data-stagger>
            {pages.map(({ x, href, copy }) => (
              <li key={x.slug}>
                <a className="pz-chcard" href={href}>
                  <CompetitorMark c={x} />
                  <span>
                    <strong>{copy.h1}</strong>
                    <span>{copy.blurb}</span>
                  </span>
                  <Icon name="chevron-right" className="pz-flip-rtl pz-muted" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <CTA t={t} />
    </Shell>
  );
}

/** One comparison: who should pick which, the features side by side, what each costs at the
    sizes in lib/compare.ts (Tidlly's prices from the live plans, the other tool's from its
    pricing page), the longer sections, the FAQ and where the facts came from. */
export async function ComparePage({ t, slug }: { t: Dict; slug: string }) {
  const facts = competitorBySlug(slug)!;
  const copy = t.compare.items[slug];
  const p = t.compare.page;
  const pricing = await loadPricing();
  const crumbs = trail(t, { name: p.crumb, href: localePath(t.lang, PATHS.compare) }, { name: facts.name, href: localePath(t.lang, comparePath(slug)) });
  const fmt = new Intl.NumberFormat(t.numberLocale, { maximumFractionDigits: 0 });
  const [cheapest, team] = [facts.plans[0], facts.plans[facts.plans.length - 1]];
  const freeChannels = pricing.free?.featureItems.find((f) => f.key === 'channels')?.value;
  const freePosts = pricing.free?.featureItems.find((f) => f.key === 'posts')?.value ?? -1;
  // "{n}" channels and "{posts}" a month of Tidlly's free plan
  const ourFree = (s: string) =>
    s
      .replace('{n}', fmt.format(freeChannels ?? 0))
      .replace('{posts}', freePosts < 0 ? p.freePostsUnlimited : p.freePosts.replace('{n}', fmt.format(freePosts)));
  // The other tool's numbers, typed once in lib/compare.ts.
  const fill = (s: string) =>
    Object.entries({
      name: facts.name,
      trial: facts.trialDays ?? 0,
      freeChannels: facts.free?.channels ?? 0,
      freePosts: facts.free?.scheduledPerChannel ?? 0,
      // per-channel prices, for a tool that charges per channel
      essentials: cheapest.perChannelMonthly ?? 0,
      essentialsYearly: cheapest.perChannelYearly ?? 0,
      teamYearly: team.perChannelYearly ?? 0,
      // per-user prices, for a tool that charges per user (seat)
      entryPerUser: cheapest.perUserMonthly ?? 0,
      teamPerUser: team.perUserMonthly ?? 0,
      teamPerUserYearly: team.perUserYearly ?? 0,
      extraChannel: cheapest.perExtraChannelMonthly ?? 0,
      // whole-plan prices, for a tool that prices whole plans or workspaces
      entryPlan: cheapest.perPlanMonthly ?? 0,
      teamPlan: team.perPlanMonthly ?? 0,
      // the first monthly total of the cheapest and of the team plan, for a tool that prices
      // tiers or bundles
      entryPrice: Object.values(cheapest.monthlyTotals)[0] ?? 0,
      teamPrice: Object.values(team.monthlyTotals)[0] ?? 0,
      discountAbove: facts.discountAbove ?? 0,
      // Tidlly's own free plan, from the live settings like its prices
      ourFree: freeChannels ? ourFree(p.freeYes) : p.freeNo,
      ourFreeAnswer: freeChannels ? ourFree(p.freeAnswerYes) : p.freeAnswerNo,
    }).reduce((out, [k, v]) => out.replaceAll(`{${k}}`, typeof v === 'number' ? fmt.format(v) : v), s);
  const prices = comparePrices(t, pricing);
  const faq = copy.faq.map((f) => ({ title: fill(f.title), content: fill(f.content) }));
  const date = new Intl.DateTimeFormat(t.numberLocale, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(facts.source.checked));
  return (
    <Shell t={t} path={comparePath(slug)} jsonLd={[webPage({ path: localePath(t.lang, comparePath(slug)), name: copy.h1, description: copy.description, lang: t.lang, updated: facts.source.checked }), faqPage(faq), trailLd(crumbs)]}>
      <PageHead t={t} crumbs={crumbs} title={copy.h1} sub={copy.intro}>
        <TrialButtons t={t} primary={p.start} />
      </PageHead>
      <section className="pz-sec" aria-label={`${copy.chooseThem.title} · ${copy.chooseUs.title}`}>
        <div className="pz-container">
          <div className="pz-formats">
            {[copy.chooseThem, copy.chooseUs].map((side) => (
              <div key={side.title} data-reveal>
                <h2 className="t-h3">{side.title}</h2>
                <CheckList items={side.items.map(fill)} />
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="pz-sec" aria-labelledby="compare-title">
        <div className="pz-container">
          <SectionHead id="compare-title" start title={copy.compare.title} sub={copy.compare.sub} />
          <CompareTable head={copy.compare.head} rows={copy.compare.rows.map(([label, ...cells]) => ({ label, cells: cells.map(fill) }))} />
          <p className="pz-fine pz-aifine">{copy.compare.note}</p>
        </div>
      </section>
      <section className="pz-sec" aria-labelledby="prices-title">
        <div className="pz-container">
          <SectionHead id="prices-title" start title={copy.pricing.title} sub={fill(copy.pricing.sub)} />
          <CompareTable
            head={p.pricingHead.map(fill)}
            rows={COMPARE_SIZES.map((size, i) => ({ label: copy.pricing.sizes[i], cells: [prices.tidlly(size), prices.them(facts, size)] }))}
          />
          <p className="pz-fine pz-aifine">
            {fill(copy.pricing.note)}
            {pricing.yearlyDiscountPercent > 0 ? ` ${p.yearlyNote.replace('{pct}', fmt.format(pricing.yearlyDiscountPercent))}` : null}
            {prices.founderOpen ? ` ${p.founderNote.replace('{cap}', fmt.format(pricing.founder.cap))}` : null}
          </p>
        </div>
      </section>
      {copy.sections.map((section, i) => (
        <section key={section.title} className="pz-sec is-tight" aria-labelledby={`compare-s${i}`}>
          <div className="pz-container is-narrow pz-row-copy" data-reveal>
            <h2 id={`compare-s${i}`} className="t-h3">
              {section.title}
            </h2>
            {section.body.map((para, j) => (
              <p key={j} className="t-body">
                {fill(para)}
              </p>
            ))}
          </div>
        </section>
      ))}
      <FaqSection id="faq" title={p.faqTitle} items={faq} />
      <section className="pz-sec is-tight" aria-label={p.about}>
        <div className="pz-container is-narrow">
          <p className="pz-fine">
            {fillAll(fill(p.disclosure), {
              date,
              source: (
                <a href={facts.source.url} rel="nofollow noopener" target="_blank">
                  {fill(p.sourceLabel)}
                </a>
              ),
              contact: <a href={localePath(t.lang, PATHS.contact)}>{p.contactLabel}</a>,
            })}
          </p>
        </div>
      </section>
      <CTA t={t} />
    </Shell>
  );
}

/** The English page about writing and scheduling in Arabic (no Arabic twin). */
export function ArabicSchedulerPage({ t, c }: { t: Dict; c: ArabicSchedulerCopy }) {
  const crumbs = trail(t, { name: c.crumb, href: ARABIC_SCHEDULER_PATH });
  return (
    <Shell t={t} path={ARABIC_SCHEDULER_PATH} langs={ARABIC_SCHEDULER_LANGS} jsonLd={[faqPage(c.faq), trailLd(crumbs)]}>
      <PageHead t={t} crumbs={crumbs} title={c.h1} sub={c.intro}>
        <TrialButtons t={t} />
      </PageHead>
      <section className="pz-sec" aria-labelledby="problems-title">
        <div className="pz-container">
          <SectionHead id="problems-title" title={c.problems.title} sub={c.problems.sub} />
          <ul className="pz-checks" data-stagger>
            {c.problems.items.map((item) => (
              <li key={item.title}>
                <span className="pz-tile-ic">
                  <Icon name="circle-alert" size={20} />
                </span>
                <strong>{item.title}</strong>
                <p>{item.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className="pz-sec is-band" aria-labelledby="how-title">
        <div className="pz-container pz-ar-band">
          <div className="pz-row-copy" data-reveal>
            <h2 id="how-title" className="t-h2">
              {c.how.title}
            </h2>
            <p className="t-body">{c.how.sub}</p>
            <CheckList items={c.how.points} />
          </div>
          <div className="pz-zoomable" data-reveal>
            <Shot t={t} id="composer-arabic" />
          </div>
        </div>
      </section>
      <section className="pz-sec" aria-labelledby="next-title">
        <div className="pz-container">
          <SectionHead id="next-title" title={c.next.title} sub={c.next.sub} />
          <ul className="pz-chcards" data-stagger>
            {c.next.links.map((link) => (
              <li key={link.href}>
                <LinkCard href={link.href} title={link.label} body={link.body} lang={link.lang} />
              </li>
            ))}
          </ul>
        </div>
      </section>
      <FaqSection id="faq" title={c.faqTitle} items={c.faq} />
      <CTA t={t} />
    </Shell>
  );
}

/** The sections of a guide or a blog post, in reading order. A section can hold paragraphs,
    numbered steps, a list, and a table whose first column labels the rows; `id` is its anchor. */
function ArticleSections({ sections }: { sections: GuideCopy['sections'] }) {
  return (
    <>
      {sections.map((s) => (
        <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`}>
          <h2 id={`${s.id}-title`}>{s.title}</h2>
          {s.body?.map((para) => (
            <p key={para}>{para}</p>
          ))}
          {s.steps ? (
            <ol>
              {s.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          ) : null}
          {s.points ? (
            <ul>
              {s.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          ) : null}
          {s.table ? <CompareTable head={s.table.head} rows={s.table.rows.map(([label, ...cells]) => ({ label, cells }))} /> : null}
        </section>
      ))}
    </>
  );
}

/** Anchors a post page already has, which a heading in a database post's body can't take. */
const POST_PAGE_IDS = ['main', 'site-sheet', 'gtm', 'crisp-chat', 'pz-consent-bite', 'post-takeaways', 'post-toc', 'post-more', 'sources', 'sources-title', 'faq', 'faq-title', 'cta-title'];
/** Links a database post may hold: the web, email and the site's own paths, with no spaces or
    control characters anywhere (not //host, /\host, or a tab or line break that browsers drop to
    read one). The API checks the same. */
const SAFE_HREF = /^(https?:\/\/|mailto:|\/(?![/\\]))[^\u0000- ]*$/i;

const str = (v: unknown) => (typeof v === 'string' ? v : '');
/** The words of a node and everything in it. */
const nodeText = (n: BlogNode): string => n.text ?? (n.content ?? []).map(nodeText).join('');
/** Whether a paragraph holds anything to show; an empty one renders nothing. */
const filled = (n: BlogNode): boolean => (n.type === 'text' ? !!n.text?.trim() : n.type === 'image' || !!n.content?.some(filled));

/** A database post's h2s and h3s with their anchors, in reading order: the heading's Latin words
    as a slug, or section-N (its place among the headings) when it has none, numbered on when the
    anchor is taken. The body and the contents list both read it, so their links match. */
function docHeadings(doc: BlogNode) {
  const used = new Set(POST_PAGE_IDS);
  const headings = new Map<BlogNode, { id: string; level: 2 | 3; text: string }>();
  const walk = (node: BlogNode) => {
    if (node.type !== 'heading') return node.content?.forEach(walk);
    const text = nodeText(node).trim();
    if (!text) return;
    const slug = text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 80).replace(/^-+|-+$/g, '');
    const base = /[a-z]/.test(slug) ? slug : `section-${headings.size + 1}`;
    let id = base;
    for (let i = 2; used.has(id); i++) id = `${base}-${i}`;
    used.add(id);
    headings.set(node, { id, level: node.attrs?.level === 3 ? 3 : 2, text });
  };
  walk(doc);
  return headings;
}

/** A run of text with its marks (bold, italic, code, a link); other marks are dropped. Links are
    plain ones that open in the same tab. */
function RichText({ node }: { node: BlogNode }) {
  let out: ReactNode = node.text;
  for (const mark of node.marks ?? []) {
    if (mark.type === 'bold') out = <strong>{out}</strong>;
    else if (mark.type === 'italic') out = <em>{out}</em>;
    else if (mark.type === 'code') out = <code>{out}</code>;
    else if (mark.type === 'link') {
      const href = str(mark.attrs?.href).trim();
      if (SAFE_HREF.test(href)) out = <a href={href}>{out}</a>;
    }
  }
  return out;
}

/** A database post's body (the admin editor's document) in the guides' article markup. Only the
    node types below are drawn, each as its own element, never as HTML; an unknown node shows its
    children, or nothing. Pictures must be https; headings take their anchors from docHeadings. */
function RichBody({ doc, headings }: { doc: BlogNode; headings: ReturnType<typeof docHeadings> }) {
  const draw = (nodes: BlogNode[] = []) => nodes.map((n, i) => <Fragment key={i}>{node(n)}</Fragment>);
  const node = (n: BlogNode): ReactNode => {
    switch (n.type) {
      case 'paragraph':
        return filled(n) ? <p>{draw(n.content)}</p> : null;
      case 'heading': {
        const h = headings.get(n);
        if (!h) return null;
        const H = h.level === 3 ? 'h3' : 'h2';
        return <H id={h.id}>{draw(n.content)}</H>;
      }
      case 'text':
        return <RichText node={n} />;
      case 'bulletList':
        return <ul>{draw(n.content)}</ul>;
      case 'orderedList': {
        const start = px(n.attrs?.start);
        return <ol start={start && start > 1 ? start : undefined}>{draw(n.content)}</ol>;
      }
      case 'listItem':
        return <li>{draw(n.content)}</li>;
      case 'blockquote':
        return <blockquote>{draw(n.content)}</blockquote>;
      case 'codeBlock':
        return (
          <pre dir="ltr">
            <code>{nodeText(n)}</code>
          </pre>
        );
      case 'horizontalRule':
        return <hr />;
      case 'hardBreak':
        return <br />;
      case 'image': {
        const src = webUrl(n.attrs?.src, true);
        if (!src) return null;
        const caption = str(n.attrs?.caption).trim();
        return (
          <figure>
            <img src={src} alt={str(n.attrs?.alt)} width={px(n.attrs?.width)} height={px(n.attrs?.height)} loading="lazy" decoding="async" />
            {caption ? <figcaption>{caption}</figcaption> : null}
          </figure>
        );
      }
      // the document itself, and any node this page doesn't know
      default:
        return draw(n.content);
    }
  };
  return node(doc);
}

/** The pages a guide or a blog post took its facts from, each with the date it was read
    (`checked` holds "{date}"). */
function SourceList({ title, checked, sources, day }: { title: string; checked: string; sources: { label: string; url: string; checked: string }[]; day: (d: string) => string }) {
  return (
    <section id="sources" aria-labelledby="sources-title">
      <h2 id="sources-title">{title}</h2>
      <ul>
        {sources.map((src) => (
          <li key={src.url}>
            <a href={src.url} rel="nofollow noopener" target="_blank" lang="en" dir="ltr">
              {src.label}
            </a>
            {' · '}
            {checked.replace('{date}', day(src.checked))}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The guides index for one language: a card per guide written in it. `g` is that language's
    guides copy (Dict.guides), passed in like the Arabic scheduler page's. */
export function GuidesIndexPage({ t, g }: { t: Dict; g: GuidesDict }) {
  const crumbs = trail(t, { name: g.page.crumb, href: localePath(t.lang, PATHS.resources) });
  return (
    <Shell t={t} path={PATHS.resources} langs={GUIDE_LANGS} jsonLd={[trailLd(crumbs)]}>
      <PageHead t={t} crumbs={crumbs} title={g.index.title} sub={g.index.sub} />
      <section className="pz-sec" aria-label={g.index.title}>
        <div className="pz-container">
          <ul className="pz-chcards" data-stagger>
            {guidesIn(t.lang).map((guide) => (
              <li key={guide.slug}>
                <LinkCard href={localePath(t.lang, guidePath(guide.slug))} title={g.items[guide.slug].h1} body={g.items[guide.slug].blurb} />
              </li>
            ))}
          </ul>
        </div>
      </section>
      <CTA t={t} />
    </Shell>
  );
}

/** One guide, in the legal pages' article layout: when it was updated, the short answer, the
    contents, the sections, its sources with the date each was read, the FAQ and a link to each
    channel page it explains. */
export function GuidePage({ t, g, slug }: { t: Dict; g: GuidesDict; slug: string }) {
  const facts = guideBySlug(slug)!;
  const copy = g.items[slug];
  const path = guidePath(slug);
  const crumbs = trail(t, { name: g.page.crumb, href: localePath(t.lang, PATHS.resources) }, { name: copy.h1, href: localePath(t.lang, path) });
  const day = (d: string) => new Intl.DateTimeFormat(t.numberLocale, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(d));
  const h1 = withYear(copy.h1, facts);
  const ld = article({ path: localePath(t.lang, path), headline: h1, description: copy.description, lang: facts.lang, published: facts.published, updated: facts.updated, image: `/og/guide-${slug}.png` });
  // The guide, from its heading to its questions, is the <article>; the links to related pages
  // are an <aside>, and the closing call to action sits outside both.
  return (
    <Shell t={t} path={path} langs={[facts.lang]} jsonLd={[ld, faqPage(copy.faq), trailLd(crumbs)]}>
      <article>
        <PageHead t={t} crumbs={crumbs} title={h1} sub={copy.intro}>
          <TrialButtons t={t} primary={g.page.start} />
        </PageHead>
        <section className="pz-sec" aria-label={copy.h1}>
          <div className="pz-container is-narrow">
            <p className="pz-legal-updated">{g.page.updated.replace('{date}', day(facts.updated))}</p>
            <p className="pz-legal-note">
              <strong>{g.page.summary}: </strong>
              {copy.summary}
            </p>
            <nav className="pz-legal-toc" aria-labelledby="guide-toc">
              <h2 id="guide-toc">{g.page.contents}</h2>
              <ol>
                {copy.sections.map((s) => (
                  <li key={s.id}>
                    <a href={`#${s.id}`}>{s.title}</a>
                  </li>
                ))}
              </ol>
            </nav>
            <div className="pz-legal-body">
              <ArticleSections sections={copy.sections} />
              <SourceList title={g.page.sources} checked={g.page.checked} sources={facts.sources} day={day} />
            </div>
            {facts.channels ? (
              <aside>
                {facts.channels.map((channel) => (
                  <p key={channel}>
                    <a className="pz-more-link" href={localePath(t.lang, channelPath(channel))}>
                      {t.channels.items[channel].h1}
                      <Icon name="arrow-right" className="pz-flip-rtl" />
                    </a>
                  </p>
                ))}
              </aside>
            ) : null}
          </div>
        </section>
        <FaqSection id="faq" title={g.page.faqTitle} items={copy.faq} />
      </article>
      <CTA t={t} />
    </Shell>
  );
}


/** The author line of a post: the founder's initials, name and role (linking to /about), and
    the day it was published. */
function PostByline({ t, b, post }: { t: Dict; b: PostsDict; post: PostFacts }) {
  const date = new Intl.DateTimeFormat(t.numberLocale, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(post.published));
  return (
    <p className="pz-post-byline">
      <span className="pz-post-avatar" aria-hidden="true">
        {FOUNDER.split(' ').map((w) => w[0]).join('')}
      </span>
      <span>
        <a href={localePath(t.lang, PATHS.about)}>{b.page.author}</a>
        {`, ${b.page.role}`}
      </span>
      <span aria-hidden="true">·</span>
      <time dateTime={post.published}>{date}</time>
    </p>
  );
}

/** A post's cover, drawn on the page in its colours (PostFacts.cover) with the copy's cover
    words, so an Arabic post's cover is in Arabic: the brand, the post's kind, the words set
    large, and a week of tiles like the Open Graph cards'. Decorative; the title is in the text.
    A database post with its own picture shows that instead, in the same frame, with its alt
    text; `lazy` for the cards further down a page. */
function PostCover({ t, b, post, lazy }: { t: Dict; b: PostsDict; post: BlogPost; lazy?: boolean }) {
  const { facts, copy } = post;
  if (facts.coverImage) {
    const { url, alt, width, height } = facts.coverImage;
    return <img className="pz-cover is-image" src={url} alt={alt} width={width} height={height} loading={lazy ? 'lazy' : undefined} decoding="async" />;
  }
  return (
    <div className={cx('pz-cover', `is-${facts.cover}`)} aria-hidden="true">
      <span className="pz-cover-brand">
        <Wordmark className="pz-cover-word" label={t.nav.crumbHome} />
      </span>
      <span className="pz-cover-kind">{b.page.kinds[facts.kind]}</span>
      <strong className="pz-cover-words">{copy.cover}</strong>
      <span className="pz-cover-week">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <i key={i} />
        ))}
      </span>
    </div>
  );
}

/** A post's card on the blog: its cover, title, author line and excerpt; the title's link
    covers the card. `feature` lays the newest post out wide, cover beside the words, under the
    blog's "latest" label; its title is the h2 of its section, the others' sit under one. */
function PostCard({ t, b, post, feature }: { t: Dict; b: PostsDict; post: BlogPost; feature?: boolean }) {
  const { facts, copy } = post;
  const Title = feature ? 'h2' : 'h3';
  return (
    <article className={cx('pz-post-card', feature && 'is-feature')}>
      <PostCover t={t} b={b} post={post} lazy={!feature} />
      <div className="pz-post-text">
        {feature ? <span className="pz-post-latest">{b.index.latest}</span> : null}
        <Title className={feature ? 't-h2' : 't-h3'}>
          <a href={localePath(t.lang, postPath(facts.slug))}>{copy.h1}</a>
        </Title>
        {feature ? <p className="pz-muted">{copy.excerpt}</p> : null}
        <PostByline t={t} b={b} post={facts} />
        {feature ? null : <p className="pz-muted">{copy.excerpt}</p>}
      </div>
    </article>
  );
}

/** The blog for one language: the newest post wide, the others in a grid, then the guides in
    that language. `b` is that language's posts copy, passed in like the guides'; `posts` are its
    posts, code and database, newest first (lib/blog.ts allPostsIn). */
export function BlogIndexPage({ t, b, g, posts }: { t: Dict; b: PostsDict; g: GuidesDict; posts: BlogPost[] }) {
  const crumbs = trail(t, { name: b.page.crumb, href: localePath(t.lang, PATHS.blog) });
  const [latest, ...rest] = posts;
  const guides = guidesIn(t.lang).slice(0, 6);
  const listed = posts.map((p) => ({ name: p.copy.h1, path: localePath(t.lang, postPath(p.facts.slug)) }));
  return (
    <Shell t={t} path={PATHS.blog} langs={BLOG_LANGS} jsonLd={[itemList(listed), trailLd(crumbs)]}>
      <PageHead t={t} crumbs={crumbs} title={b.index.title} sub={b.index.sub} />
      {latest ? (
        <section className="pz-sec is-tight" aria-label={b.index.latest}>
          <div className="pz-container" data-reveal>
            <PostCard t={t} b={b} post={latest} feature />
          </div>
        </section>
      ) : null}
      {rest.length ? (
        <section className="pz-sec is-tight" aria-labelledby="blog-all">
          <div className="pz-container">
            <h2 id="blog-all" className="pz-group-title t-h3">
              {b.index.all}
            </h2>
            <ul className="pz-posts" data-stagger>
              {rest.map((post) => (
                <li key={post.facts.slug}>
                  <PostCard t={t} b={b} post={post} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
      <section className="pz-sec is-tight" aria-labelledby="blog-guides">
        <div className="pz-container">
          <h2 id="blog-guides" className="pz-group-title t-h3">
            {b.index.guides.title}
          </h2>
          <p className="pz-group-sub pz-muted">{b.index.guides.sub}</p>
          <ul className="pz-chcards" data-stagger>
            {guides.map((guide) => (
              <li key={guide.slug}>
                <LinkCard href={localePath(t.lang, guidePath(guide.slug))} title={g.items[guide.slug].h1} body={g.items[guide.slug].blurb} />
              </li>
            ))}
          </ul>
          <p className="pz-post-all">
            <a className="pz-more-link" href={localePath(t.lang, PATHS.resources)}>
              {b.index.guides.all}
              <Icon name="arrow-right" className="pz-flip-rtl" />
            </a>
          </p>
        </div>
      </section>
      <CTA t={t} />
    </Shell>
  );
}

/** One blog post: its heading, author line and cover at the start of the reading column, then
    the key takeaways, the sections (or a database post's body) and any sources; beside it, a
    card about Tidlly and the contents, which stay in view as you read. Then its FAQ, and the
    other posts in its language (`posts`, newest first, as the blog lists them). */
export function PostPage({ t, b, post, posts }: { t: Dict; b: PostsDict; post: BlogPost; posts: BlogPost[] }) {
  const { facts, copy } = post;
  const slug = facts.slug;
  const path = postPath(slug);
  const twin = facts.translation && { lang: facts.translation.lang, path: postPath(facts.translation.slug) };
  const crumbs = trail(t, { name: b.page.crumb, href: localePath(t.lang, PATHS.blog) }, { name: copy.h1, href: localePath(t.lang, path) });
  const day = (d: string) => new Intl.DateTimeFormat(t.numberLocale, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(d));
  const others = posts.filter((p) => p.facts.slug !== slug).slice(0, 3);
  const headings = copy.doc ? docHeadings(copy.doc) : null;
  // the contents list: a database post's h2s, or a code post's sections
  const contents = headings ? [...headings.values()].filter((h) => h.level === 2).map((h) => ({ id: h.id, title: h.text })) : copy.sections.map((s) => ({ id: s.id, title: s.title }));
  const ld = article({ path: localePath(t.lang, path), headline: copy.h1, description: copy.description, lang: facts.lang, published: facts.publishedAt ?? facts.published, updated: facts.updatedAt ?? facts.updated, image: facts.coverImage?.url ?? `/og/${postCard(facts)}.png`, type: 'BlogPosting', author: { name: FOUNDER, path: localePath(t.lang, PATHS.about) } });
  return (
    <Shell t={t} path={path} langs={[facts.lang]} twin={twin} jsonLd={[ld, ...(copy.faq ? [faqPage(copy.faq)] : []), trailLd(crumbs)]}>
      <article>
        <div className="pz-container pz-post-layout">
          <div className="pz-post-main">
            <header className="pz-post-head">
              <nav className="pz-crumbs is-start" aria-label={t.nav.breadcrumb}>
                <ol>
                  {crumbs.map((c, i) => (
                    <li key={c.href}>{i < crumbs.length - 1 ? <a href={c.href}>{c.name}</a> : <span aria-current="page">{c.name}</span>}</li>
                  ))}
                </ol>
              </nav>
              <h1 className="display" data-hero-in="rise">
                {copy.h1}
              </h1>
              <p className="t-lead pz-muted" data-hero-in="rise">
                {copy.intro}
              </p>
              <div data-hero-in>
                <PostByline t={t} b={b} post={facts} />
              </div>
            </header>
            <div data-hero-in>
              <PostCover t={t} b={b} post={post} />
            </div>
            {facts.updated !== facts.published ? <p className="pz-legal-updated">{b.page.updated.replace('{date}', day(facts.updated))}</p> : null}
            {copy.takeaways ? (
              <section className="pz-post-takeaways" aria-labelledby="post-takeaways">
                <h2 id="post-takeaways">{b.page.takeaways}</h2>
                <CheckList items={copy.takeaways} />
              </section>
            ) : null}
            <div className="pz-legal-body pz-post-body">
              {copy.doc && headings ? <RichBody doc={copy.doc} headings={headings} /> : <ArticleSections sections={copy.sections} />}
              {facts.sources?.length ? <SourceList title={b.page.sources} checked={b.page.checked} sources={facts.sources} day={day} /> : null}
            </div>
          </div>
          <aside className="pz-post-side" aria-label={b.page.pitch.title}>
            <div className="pz-post-pitch">
              <LogoMark size={44} />
              <h2 className="t-h3">{b.page.pitch.title}</h2>
              <p>{b.page.pitch.sub}</p>
              <CheckList items={b.page.pitch.points} />
              <a className="pz-btn pz-btn-primary" href={SIGN_UP_URL}>
                {b.page.pitch.cta}
                <Icon name="arrow-right" className="pz-flip-rtl" />
              </a>
            </div>
            {contents.length > 2 ? (
              <nav className="pz-post-toc" aria-labelledby="post-toc">
                <h2 id="post-toc">{b.page.contents}</h2>
                <ol>
                  {contents.map((s) => (
                    <li key={s.id}>
                      <a href={`#${s.id}`}>{s.title}</a>
                    </li>
                  ))}
                </ol>
              </nav>
            ) : null}
          </aside>
        </div>
        {copy.faq ? <FaqSection id="faq" title={b.page.faqTitle} items={copy.faq} /> : null}
      </article>
      {others.length ? (
        <section className="pz-sec" aria-labelledby="post-more">
          <div className="pz-container">
            <h2 id="post-more" className="pz-group-title t-h3">
              {b.page.more}
            </h2>
            <ul className="pz-posts">
              {others.map((p) => (
                <li key={p.facts.slug}>
                  <PostCard t={t} b={b} post={p} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
      <CTA t={t} />
    </Shell>
  );
}
