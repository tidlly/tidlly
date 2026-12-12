import type { Dict } from '@/content/types';
import { SIGN_IN_URL, SIGN_UP_URL } from '@/lib/config';
import { PATHS, channelPath, clientHref, localePath } from '@/lib/routes';
import { ALL_AI_CLIENTS } from '@/lib/aiClients';
import { CHANNELS, MORE_CHANNELS, OTHER_CHANNELS, loadActiveProviders, networkName, providersOf } from '@/lib/channels';
import { Icon } from './Icon';
import { Logo } from './Logo';
import { NavController } from './NavController';
import { ClientIcon } from './sections';
import { ThemeToggle } from './ThemeToggle';

/** The site bar: logo, the four main pages (Channels opens a menu of the networks customers
    can connect now, in three columns; AI agent a menu of the agent's page and every AI tool,
    with their app icons, each to its own page or to the agent page's list until it has one), the
    language switch, theme, sign in and trial.
    Below 960px the links move into a sheet that the menu button opens (NavController).
    `altHref` is the same page in the other language (its home page when this page has no
    twin); `current` is this page's path. */
export async function LandingNav({ t, altHref, current }: { t: Dict; altHref: string; current: string }) {
  const lp = (path: string) => localePath(t.lang, path);
  const here = (href: string) => (current === href ? 'page' : current.startsWith(`${href}/`) ? 'true' : undefined);
  const links = [
    { href: lp(PATHS.features), label: t.nav.features },
    { href: lp(PATHS.channels), label: t.nav.channels },
    { href: lp(PATHS.agent), label: t.nav.agent },
    { href: lp(PATHS.pricing), label: t.nav.pricing },
    { href: lp(PATHS.blog), label: t.nav.blog },
  ];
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

  return (
    <header className="pz-nav" data-nav>
      <div className="pz-container is-wide pz-nav-bar">
        <Logo href={t.base || '/'} label={t.nav.home} />
        <nav aria-label={t.nav.label}>
          <ul className="pz-nav-links">
            {links.map((l) =>
              l.href === lp(PATHS.channels) ? (
                <li key={l.href} className="pz-nav-dd">
                  <a className="pz-nav-link" href={l.href} aria-current={here(l.href)} aria-haspopup="true">
                    {l.label}
                    <Icon name="chevron-down" size={14} />
                  </a>
                  <div className="pz-nav-menu is-mega">
                    <ul>
                      {nets.map((n) => (
                        <li key={n.href + n.name}>
                          <a href={n.href} aria-current={here(n.href)}>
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
                    <a className="pz-nav-mega-all" href={l.href}>
                      {t.nav.allChannels}
                      <Icon name="arrow-right" size={14} className="pz-flip-rtl" />
                    </a>
                  </div>
                </li>
              ) : l.href === lp(PATHS.agent) ? (
                <li key={l.href} className="pz-nav-dd">
                  <a className="pz-nav-link" href={l.href} aria-current={here(l.href) ?? (clients.some((c) => current === c.href) ? 'true' : undefined)} aria-haspopup="true">
                    {l.label}
                    <Icon name="chevron-down" size={14} />
                  </a>
                  <div className="pz-nav-menu is-mega">
                    <ul>
                      <li>
                        <a href={l.href} aria-current={here(l.href)}>
                          <span className="pz-nav-menu-ic">
                            <Icon name="sparkles" size={16} />
                          </span>
                          {l.label}
                        </a>
                      </li>
                      {clients.map((c) => (
                        <li key={c.slug}>
                          <a href={c.href} aria-current={here(c.href)}>
                            <ClientIcon c={c} size={24} />
                            <span lang="en" dir="ltr">
                              {c.name}
                            </span>
                          </a>
                        </li>
                      ))}
                    </ul>
                    <a className="pz-nav-mega-all" href={`${l.href}#clients`}>
                      {t.aiClients.page.allClients}
                      <Icon name="arrow-right" size={14} className="pz-flip-rtl" />
                    </a>
                  </div>
                </li>
              ) : (
                <li key={l.href}>
                  <a className="pz-nav-link" href={l.href} aria-current={here(l.href)}>
                    {l.label}
                  </a>
                </li>
              )
            )}
          </ul>
        </nav>
        <span className="pz-grow" />
        <a className="pz-lang" href={altHref} lang={t.nav.switchTo.lang} hrefLang={t.nav.switchTo.lang} title={t.nav.switchTo.title} aria-label={t.nav.switchTo.title}>
          {t.nav.switchTo.label}
        </a>
        <ThemeToggle label={t.nav.theme} />
        <a className="pz-btn pz-btn-ghost pz-signin" href={SIGN_IN_URL}>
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
        {links.map((l) => (
          <div key={l.href} className="pz-sheet-group">
            <a href={l.href} aria-current={here(l.href)}>
              {l.label}
            </a>
            {l.href === lp(PATHS.agent) ? (
              <>
                {/* As many tools as the footer lists, then the agent page's list of all of them */}
                {clients.slice(0, CHANNELS.length).map((c) => (
                  <a key={c.slug} className="pz-sheet-sub" href={c.href} aria-current={here(c.href)}>
                    <ClientIcon c={c} size={18} />
                    <span lang="en" dir="ltr">
                      {c.name}
                    </span>
                  </a>
                ))}
                <a className="pz-sheet-sub is-all" href={`${l.href}#clients`}>
                  <Icon name="arrow-right" size={18} className="pz-flip-rtl" />
                  {t.aiClients.page.allClients}
                </a>
              </>
            ) : l.href === lp(PATHS.channels) ? (
              pageNets.map((n) => (
                <a key={n.href} className="pz-sheet-sub" href={n.href} aria-current={here(n.href)}>
                  <img src={n.icon} width={18} height={18} alt="" />
                  {n.name}
                </a>
              ))
            ) : null}
          </div>
        ))}
        <div className="pz-sheet-cta">
          <a className="pz-btn pz-btn-primary pz-btn-lg" href={SIGN_UP_URL}>
            {t.nav.startTrial}
          </a>
          <a className="pz-btn pz-btn-secondary pz-btn-lg" href={SIGN_IN_URL}>
            {t.nav.signIn}
          </a>
        </div>
        {/* Small phones have no room for it in the bar */}
        <div className="pz-sheet-theme">
          <span>{t.nav.theme}</span>
          <ThemeToggle label={t.nav.theme} />
        </div>
      </div>
      <NavController />
    </header>
  );
}
