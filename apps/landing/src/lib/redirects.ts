import { AI_CLIENTS, MORE_AI_CLIENTS } from './aiClients';
import { CHANNELS, OTHER_CHANNELS } from './channels';
import { FEATURE_SLUGS, PATHS, channelPath, clientPath, featurePath, postPath } from './routes';

// Permanent redirects for pages the site no longer has, built from the same lists that
// replaced them so they can't drift: each tool page is now a section of /features, the
// networks without a page are listed on /channels, and the AI tools without a page yet are
// named on /ai-agent. next.config.ts imports this file, so keep its imports relative.

// A slug with a page and a redirect would never show its page (Next redirects first), so a
// network or client moved to the page lists must leave its "other" list too.
for (const [pages, others] of [[CHANNELS, OTHER_CHANNELS], [AI_CLIENTS, MORE_AI_CLIENTS]] as const) {
  const both = others.find((o) => pages.some((p) => p.slug === o.slug));
  if (both) throw new Error(`"${both.slug}" has a page and a redirect; remove it from the list of those without a page.`);
}
// A related channel without a page would link to a redirect.
for (const c of CHANNELS) {
  const missing = c.related.find((r) => !CHANNELS.some((p) => p.slug === r));
  if (missing) throw new Error(`"${c.slug}" lists "${missing}" as related, but "${missing}" has no page.`);
}

const RETIRED: { source: string; destination: string }[] = [
  // The developers page was retired before; old links land on the features overview.
  { source: '/developers', destination: PATHS.features },
  ...FEATURE_SLUGS.map((slug) => ({ source: `${PATHS.features}/${slug}`, destination: featurePath(slug) })),
  ...OTHER_CHANNELS.map((c) => ({ source: channelPath(c.slug), destination: `${PATHS.channels}#${c.slug}` })),
  ...MORE_AI_CLIENTS.map((c) => ({ source: clientPath(c.slug), destination: `${PATHS.agent}#clients` })),
  // Perplexity Computer shares Perplexity's connectors, so its page is Perplexity's.
  { source: '/perplexity-computer', destination: clientPath('perplexity') },
  // The December news posts went out under the old name (Tadween); their first links still land.
  { source: postPath('whats-new-in-tadween-december-2026'), destination: postPath('whats-new-in-tidlly-december-2026') },
  { source: postPath('tadween-news-december-2026'), destination: postPath('tidlly-news-december-2026') },
];

/** Every retired URL in both languages, as 308s. */
export const retiredRedirects = () =>
  RETIRED.flatMap(({ source, destination }) => [
    { source, destination, permanent: true },
    { source: `/ar${source}`, destination: `/ar${destination}`, permanent: true },
  ]);
