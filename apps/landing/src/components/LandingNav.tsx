import type { Dict } from '@/content/types';
import { DOCS_URL, REFERRAL_PROGRAM, SIGN_IN_URL, SIGN_UP_URL } from '@/lib/config';
import { FEATURES } from '@/lib/features';
import { ARABIC_SCHEDULER_LANGS, ARABIC_SCHEDULER_PATH, BLOG_LANGS, FEATURE_SLUGS, GUIDE_LANGS, PATHS, channelPath, clientHref, localePath } from '@/lib/routes';
import { ALL_AI_CLIENTS } from '@/lib/aiClients';
import { CHANNELS, MORE_CHANNELS, OTHER_CHANNELS, loadActiveProviders, networkName, providersOf } from '@/lib/channels';
import { Icon } from './Icon';
import type { IconName } from './icons';
import { Logo } from './Logo';
import { NavController } from './NavController';
import { ClientIcon } from './sections';
import { ThemeToggle } from './ThemeToggle';

/** A menu row with an icon tile, a title and a one-line description. */
function NavRow({ href, icon, title, blurb, current }: { href: string; icon: IconName; title: string; blurb: string; current?: 'page' | 'true' }) {
  return (
    <a className="pz-nav-row" href={href} aria-current={current}>
      <span className="pz-nav-tile">
        <Icon name={icon} size={20} />
      </span>
      <span>
        <strong>{title}</strong>
        <span>{blurb}</span>
      </span>
    </a>
  );
}

/** The site bar: logo, then Features, Channels, AI agent, Pricing and Resources; then Docs; each but
    Pricing and Docs is a link to its page that also opens a panel on hover or keyboard focus, with no script
    (Channels lists the networks customers can connect now, AI agent the agent's page and every AI
    tool, Resources Tidlly Partners when the program is on, the blog, guides, comparisons and the
    company pages). Then the language switch, theme, sign in and trial. Below 960px the links
    move into a full-height panel that the menu button opens (NavController), grouped under small
    labels. The bar is teal and neutrals only (.pz-cool). `altHref` is the same page in the other
    language (its home page when this page has no twin); `current` is this page's path. */
export async function LandingNav({ t, altHref, current }: { t: Dict; altHref: string; current: string }) {
  const lp = (path: string) => localePath(t.lang, path);
  const here = (href: string) => (current === href ? 'page' : current.startsWith(`${href}/`) ? 'true' : undefined);
  /** A trigger is current on its own page, and marked "true" on any page its panel leads to. */
  const within = (href: string, panel: string[]) => here(href) ?? (panel.some((h) => here(h)) ? 'true' : undefined);
  const clients = ALL_AI_CLIENTS.map((c) => ({ slug: c.slug, href: lp(clientHref(c.slug)), name: c.name, icon: c.icon }));
  // The networks the Channels page lists, in its order, that customers can connect now
  // (Admin → Providers): those with a page link to it, the others to their tile on the
  // overview (the ones listed by name only, to their group). Without the app's list, only
  // the channel pages.
  const active = await loadActiveProviders();
  const on = (net: { icon: string; providers?: string[] }) => !!active && providersOf(net).some((id) => active.has(id));
  const pageNets = CHANNELS.filter((c) => !active || on(c)).map((c) => ({ href: lp(channelPath(c.slug)), name: networkName(t, c.slug), icon: c.icon, brand: false }));
  const nets = [
    ...pageNets,
    ...OTHER_CHANNELS.filter(on).map((c) => ({ href: `${lp(PATHS.channels)}#${c.slug}`, name: networkName(t, c.slug), icon: c.icon, brand: false })),
    ...MORE_CHANNELS.filter(on).map((c) => ({ href: `${lp(PATHS.channels)}#g-more`, name: c.name, icon: c.icon, brand: true })),
  ];
  const features = FEATURE_SLUGS.map((slug) => ({ href: `${lp(PATHS.features)}#${slug}`, icon: FEATURES[slug].icon, title: t.features[slug].nav.label, blurb: t.features[slug].nav.blurb }));
  // Resources: the first three as rich rows (Tidlly Partners first when the program is on), the
  // rest as compact links with the company pages
  const compare = { href: lp(PATHS.compare), icon: 'layers' as IconName, title: t.nav.rows.compareTitle, blurb: t.nav.rows.compare };
  const resources = [
    ...(REFERRAL_PROGRAM ? [{ href: lp(PATHS.partners), icon: 'gift' as IconName, title: t.referral.name, blurb: t.nav.rows.partners }] : []),
    ...(BLOG_LANGS.includes(t.lang) ? [{ href: lp(PATHS.blog), icon: 'rss' as IconName, title: t.nav.blog, blurb: t.nav.rows.blog }] : []),
    ...(GUIDE_LANGS.includes(t.lang) ? [{ href: lp(PATHS.resources), icon: 'file-text' as IconName, title: t.nav.rows.guidesTitle, blurb: t.nav.rows.guides }] : []),
    compare,
  ];
  const company = [
    { href: lp(PATHS.about), icon: 'users' as IconName, title: t.nav.rows.about },
    { href: lp(PATHS.contact), icon: 'mail' as IconName, title: t.nav.rows.contact },
    { href: lp(PATHS.terms), icon: 'file-text' as IconName, title: t.nav.rows.terms },
    { href: lp(PATHS.privacy), icon: 'shield-check' as IconName, title: t.nav.rows.privacy },
    ...(ARABIC_SCHEDULER_LANGS.includes(t.lang) && t.nav.rows.arabicScheduler ? [{ href: lp(ARABIC_SCHEDULER_PATH), icon: 'languages' as IconName, title: t.nav.rows.arabicScheduler }] : []),
  ];
  const compact = [...resources.slice(3), ...company];
  const resourcesHref = lp(PATHS.resources);
  const resourcesCurrent = within(resourcesHref, [...resources, ...company].map((r) => r.href));
  // The phone menu's Resources group: Tidlly Partners as a rich row, then the rest as compact rows
  const sheetResources = resources.filter((r) => r.href !== lp(PATHS.partners));
  const product = [
    { href: lp(PATHS.features), icon: 'layers' as IconName, title: t.nav.features, blurb: t.nav.rows.features },
    { href: lp(PATHS.channels), icon: 'globe' as IconName, title: t.nav.channels, blurb: t.nav.rows.channels },
    { href: lp(PATHS.agent), icon: 'sparkles' as IconName, title: t.nav.agent, blurb: t.nav.rows.agent },
    { href: lp(PATHS.pricing), icon: 'wallet' as IconName, title: t.nav.pricing, blurb: t.nav.rows.pricing },
  ];

  return (
    <header className="pz-nav pz-cool" data-nav>
      <div className="pz-container is-wide pz-nav-bar">
        <Logo href={t.base || '/'} label={t.nav.home} />
        <nav aria-label={t.nav.label}>
          <ul className="pz-nav-links">
            <li className="pz-nav-dd">
              <a className="pz-nav-link" href={lp(PATHS.features)} aria-current={here(lp(PATHS.features))} aria-haspopup="true">
                {t.nav.features}
                <Icon name="chevron-down" size={14} />
              </a>
              <div className="pz-nav-menu">
                <div className="pz-nav-pop is-features">
                  <ul className="pz-nav-card">
                    {features.map((f) => (
                      <li key={f.href}>
                        <NavRow {...f} />
                      </li>
                    ))}
                  </ul>
                  <p className="pz-nav-foot">
                    {t.nav.featuresFoot} <a href={lp(PATHS.features)}>{t.allFeatures.more}</a>
                  </p>
                </div>
              </div>
            </li>
            <li className="pz-nav-dd">
              <a className="pz-nav-link" href={lp(PATHS.channels)} aria-current={here(lp(PATHS.channels))} aria-haspopup="true">
                {t.nav.channels}
                <Icon name="chevron-down" size={14} />
              </a>
              <div className="pz-nav-menu">
                <div className="pz-nav-pop is-channels">
                  <ul className="pz-nav-card">
                    {nets.map((n) => (
                      <li key={n.href + n.name}>
                        <a className="pz-nav-item" href={n.href} aria-current={here(n.href)}>
                          <img src={n.icon} width={24} height={24} alt="" loading="lazy" />
                          {n.brand ? (
                            <span lang="en" dir="ltr">
                              {n.name}
                            </span>
                          ) : (
                            n.name
                          )}
                        </a>
                      </li>
                    ))}
                  </ul>
                  <p className="pz-nav-foot">
                    <a className="pz-nav-more" href={lp(PATHS.channels)}>
                      {t.nav.allChannels}
                      <Icon name="arrow-right" size={14} className="pz-flip-rtl" />
                    </a>
                  </p>
                </div>
              </div>
            </li>
            <li className="pz-nav-dd">
              <a className="pz-nav-link" href={lp(PATHS.agent)} aria-current={here(lp(PATHS.agent)) ?? (clients.some((c) => current === c.href) ? 'true' : undefined)} aria-haspopup="true">
                {t.nav.agent}
                <Icon name="chevron-down" size={14} />
              </a>
              <div className="pz-nav-menu">
                <div className="pz-nav-pop is-agent">
                  <ul className="pz-nav-card">
                    <li>
                      <a className="pz-nav-item" href={lp(PATHS.agent)} aria-current={here(lp(PATHS.agent))}>
                        <span className="pz-nav-menu-ic">
                          <Icon name="sparkles" size={16} />
                        </span>
                        {t.nav.agent}
                      </a>
                    </li>
                    {clients.map((c) => (
                      <li key={c.slug}>
                        <a className="pz-nav-item" href={c.href} aria-current={here(c.href)}>
                          <ClientIcon c={c} size={24} />
                          <span lang="en" dir="ltr">
                            {c.name}
                          </span>
                        </a>
                      </li>
                    ))}
                  </ul>
                  <p className="pz-nav-foot">
                    <a className="pz-nav-more" href={`${lp(PATHS.agent)}#clients`}>
                      {t.aiClients.page.allClients}
                      <Icon name="arrow-right" size={14} className="pz-flip-rtl" />
                    </a>
                  </p>
                </div>
              </div>
            </li>
            <li>
              <a className="pz-nav-link" href={lp(PATHS.pricing)} aria-current={here(lp(PATHS.pricing))}>
                {t.nav.pricing}
              </a>
            </li>
            <li className="pz-nav-dd">
              <a className="pz-nav-link" href={resourcesHref} aria-current={resourcesCurrent} aria-haspopup="true">
                {t.nav.resources}
                <Icon name="chevron-down" size={14} />
              </a>
              <div className="pz-nav-menu">
                <div className="pz-nav-pop is-resources">
                  <ul className="pz-nav-card">
                    {resources.slice(0, 3).map((r) => (
                      <li key={r.href}>
                        <NavRow {...r} current={here(r.href)} />
                      </li>
                    ))}
                  </ul>
                  <ul className="pz-nav-list">
                    {compact.map((c) => (
                      <li key={c.href}>
                        <a className="pz-nav-item" href={c.href} aria-current={here(c.href)}>
                          <Icon name={c.icon} size={16} />
                          {c.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </li>
            <li>
              <a className="pz-nav-link" href={DOCS_URL} hrefLang="en" title={t.nav.docsFull === t.nav.docs ? undefined : t.nav.docsFull}>
                {t.nav.docs}
              </a>
            </li>
          </ul>
        </nav>
        <span className="pz-grow" />
        <a className="pz-lang" href={altHref} lang={t.nav.switchTo.lang} hrefLang={t.nav.switchTo.lang} title={t.nav.switchTo.title} aria-label={t.nav.switchTo.title}>
          {t.nav.switchTo.label}
        </a>
        <ThemeToggle label={t.nav.theme} />
        <a className="pz-btn pz-btn-secondary pz-signin" href={SIGN_IN_URL}>
          {t.nav.signIn}
        </a>
        <a className="pz-btn pz-btn-primary" href={SIGN_UP_URL}>
          {t.nav.startTrial}
        </a>
        <button type="button" className="pz-theme pz-burger" data-sheet-trigger aria-expanded="false" aria-controls="site-sheet" aria-label={t.nav.menu} data-label-open={t.nav.menu} data-label-close={t.nav.close}>
          <Icon name="menu" size={20} className="is-menu" />
          <Icon name="x" size={20} className="is-close" />
        </button>
      </div>

      <div className="pz-sheet" id="site-sheet" data-sheet hidden>
        <p className="pz-sheet-label">{t.nav.groups.product}</p>
        <ul className="pz-sheet-rows" aria-label={t.nav.groups.product}>
          {product.map((r) => (
            <li key={r.href}>
              <NavRow {...r} current={here(r.href)} />
            </li>
          ))}
        </ul>
        <p className="pz-sheet-label">{t.nav.channels}</p>
        <ul className="pz-sheet-grid" aria-label={t.nav.channels}>
          {pageNets.map((n) => (
            <li key={n.href}>
              <a className="pz-nav-item" href={n.href} aria-current={here(n.href)}>
                <img src={n.icon} width={20} height={20} alt="" />
                {n.name}
              </a>
            </li>
          ))}
          <li>
            <a className="pz-nav-item is-more" href={lp(PATHS.channels)}>
              <Icon name="arrow-right" size={16} className="pz-flip-rtl" />
              {t.nav.allChannels}
            </a>
          </li>
        </ul>
        <p className="pz-sheet-label">{t.nav.aiClients}</p>
        <ul className="pz-sheet-grid" aria-label={t.nav.aiClients}>
          {clients.slice(0, 6).map((c) => (
            <li key={c.slug}>
              <a className="pz-nav-item" href={c.href} aria-current={here(c.href)}>
                <ClientIcon c={c} size={20} />
                <span lang="en" dir="ltr">
                  {c.name}
                </span>
              </a>
            </li>
          ))}
          <li>
            <a className="pz-nav-item is-more" href={`${lp(PATHS.agent)}#clients`}>
              <Icon name="arrow-right" size={16} className="pz-flip-rtl" />
              {t.aiClients.page.allClients}
            </a>
          </li>
        </ul>
        <p className="pz-sheet-label">{t.nav.groups.resources}</p>
        <ul className="pz-sheet-grid" aria-label={t.nav.groups.resources}>
          {REFERRAL_PROGRAM ? (
            <li className="is-wide">
              <NavRow href={lp(PATHS.partners)} icon="gift" title={t.referral.name} blurb={t.nav.rows.partners} current={here(lp(PATHS.partners))} />
            </li>
          ) : null}
          {[...sheetResources, ...company.slice(0, 2)].map((r) => (
            <li key={r.href}>
              <a className="pz-nav-item" href={r.href} aria-current={here(r.href)}>
                <Icon name={r.icon} size={16} />
                {r.title}
              </a>
            </li>
          ))}
          <li>
            <a className="pz-nav-item" href={DOCS_URL} hrefLang="en">
              <Icon name="terminal" size={16} />
              {t.nav.docsFull}
            </a>
          </li>
        </ul>
        {/* Small phones have no room for it in the bar */}
        <div className="pz-sheet-theme">
          <span>{t.nav.theme}</span>
          <ThemeToggle label={t.nav.theme} />
        </div>
        <div className="pz-sheet-cta">
          <a className="pz-btn pz-btn-primary pz-btn-lg" href={SIGN_UP_URL}>
            {t.nav.startTrial}
          </a>
          <a className="pz-btn pz-btn-secondary pz-btn-lg" href={SIGN_IN_URL}>
            {t.nav.signIn}
          </a>
        </div>
      </div>
      <NavController />
    </header>
  );
}
