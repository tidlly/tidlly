import type { Dict, Faq } from '@/content/types';
import { BRAND_PROFILES, BUILT_ON, FOUNDED, FOUNDER, LEGAL, LEGAL_PHONE, SITE_URL } from './config';
import { PATHS, localePath, siteUrl } from './routes';

// schema.org objects for <script type="application/ld+json">. Only facts the page itself
// shows go in here: no ratings, reviews or counts that don't exist.

const ORG_ID = `${SITE_URL}/#organization`;

/** The brand, with the company and support contact the footer and legal pages show (each
    left out while its env value is unset), and its own profiles (BRAND_PROFILES, also in the
    footer) as sameAs. */
export function organization(t: Dict) {
  const contact = LEGAL.email || LEGAL_PHONE;
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': ORG_ID,
    name: 'tidlly',
    // the brand's former name, in English and Arabic, so search engines tie it to tidlly
    alternateName: ['Tadween', 'تدوين'],
    url: SITE_URL,
    logo: `${SITE_URL}/apple-icon.png`,
    description: t.meta.organization,
    foundingDate: FOUNDED,
    founder: { '@type': 'Person', name: FOUNDER },
    // the company and its US address, as /about and /contact show them
    ...(LEGAL.company ? { parentOrganization: { '@type': 'Organization', name: LEGAL.company, ...(LEGAL.address ? { address: LEGAL.address } : {}) } } : {}),
    ...(BRAND_PROFILES.length ? { sameAs: BRAND_PROFILES.map((p) => p.url) } : {}),
    ...(contact
      ? {
          contactPoint: {
            '@type': 'ContactPoint',
            contactType: 'customer support',
            ...(LEGAL.email ? { email: LEGAL.email } : {}),
            ...(LEGAL_PHONE ? { telephone: LEGAL_PHONE } : {}),
            availableLanguage: ['English', 'Arabic'],
            url: siteUrl(localePath(t.lang, PATHS.contact)),
          },
        }
      : {}),
  };
}

/** The site itself, so search engines tie the site's host and the former names (Tadween, تدوين) to tidlly. */
export function website() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: 'tidlly',
    alternateName: ['Tadween', 'تدوين', new URL(SITE_URL).host],
    url: siteUrl('/'),
    inLanguage: ['en', 'ar'],
    publisher: { '@id': ORG_ID },
  };
}

/** No offers: prices are edited in the app (Admin → Plans) and the page follows them within
    a minute, so structured data carries no prices that could go stale. One @id for both
    languages and the site's root URL, so the English and Arabic pages describe the same app.
    dateModified is the day of the build, the last day this description could have changed. */
export function softwareApplication(t: Dict) {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    '@id': `${SITE_URL}/#software`,
    name: 'tidlly',
    // the brand's former name, in English and Arabic, so search engines tie it to tidlly
    alternateName: ['Tadween', 'تدوين'],
    url: siteUrl('/'),
    description: t.meta.description,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    inLanguage: ['en', 'ar'],
    ...(BUILT_ON ? { dateModified: BUILT_ON } : {}),
    publisher: { '@id': ORG_ID },
  };
}

export function faqPage(items: Faq[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((f) => ({
      '@type': 'Question',
      name: f.title,
      acceptedAnswer: { '@type': 'Answer', text: f.content },
    })),
  };
}

/** A page about one subject, with the day its facts were last checked. `path` is the page's
    own URL path (already prefixed with /ar for Arabic). */
export function webPage({ path, name, description, lang, updated }: { path: string; name: string; description: string; lang: string; updated: string }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name,
    description,
    inLanguage: lang,
    url: siteUrl(path),
    dateModified: updated,
    isPartOf: { '@id': `${SITE_URL}/#website` },
    publisher: { '@id': ORG_ID },
  };
}

/** /about: a page about the organization itself, in its language. */
export function aboutPage(t: Dict) {
  return {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: t.about.title,
    description: t.about.metaDescription,
    inLanguage: t.lang,
    url: siteUrl(localePath(t.lang, PATHS.about)),
    isPartOf: { '@id': `${SITE_URL}/#website` },
    mainEntity: { '@id': ORG_ID },
  };
}

/** A guide or a blog post, in one language. `path` is the page's own URL path; `image` its Open
    Graph card. A guide is written by the organization; a blog post (`type: 'BlogPosting'`) names
    its `author`, a person whose page is at `author.path`. */
export function article({ path, headline, description, lang, published, updated, image, type = 'Article', author }: { path: string; headline: string; description: string; lang: string; published: string; updated: string; image: string; type?: 'Article' | 'BlogPosting'; author?: { name: string; path: string } }) {
  return {
    '@context': 'https://schema.org',
    '@type': type,
    headline,
    description,
    inLanguage: lang,
    datePublished: published,
    dateModified: updated,
    url: siteUrl(path),
    mainEntityOfPage: siteUrl(path),
    image: siteUrl(image),
    // The page's Organization node has the full details; these name it by @id.
    author: author ? { '@type': 'Person', name: author.name, url: siteUrl(author.path) } : { '@type': 'Organization', '@id': ORG_ID, name: 'tidlly', url: SITE_URL },
    publisher: { '@type': 'Organization', '@id': ORG_ID, name: 'tidlly', url: SITE_URL },
  };
}

/** The pages an index links to, in the order it shows them; each `path` is already prefixed
    with /ar for Arabic. */
export function itemList(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, url: siteUrl(it.path) })),
  };
}

/** `path` is the page's own URL path (already prefixed with /ar for Arabic). */
export function breadcrumbs(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: siteUrl(it.path) })),
  };
}
