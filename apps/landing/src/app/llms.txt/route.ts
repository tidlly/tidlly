import { ar } from '@/content/ar';
import { arabicSchedulerEn } from '@/content/arabicScheduler.en';
import { guidesAr } from '@/content/guides.ar';
import { guidesEn } from '@/content/guides.en';
import { postsAr } from '@/content/posts.ar';
import { postsEn } from '@/content/posts.en';
import { en } from '@/content/en';
import type { Dict } from '@/content/types';
import { AI_CLIENTS } from '@/lib/aiClients';
import { allPostsIn } from '@/lib/blog';
import { CHANNELS } from '@/lib/channels';
import { COMPETITORS } from '@/lib/compare';
import { APP_URL } from '@/lib/config';
import { guidesIn } from '@/lib/guides';
import { ARABIC_SCHEDULER_PATH, LEGAL_PAGES, PATHS, channelPath, clientPath, comparePath, guidePath, localePath, postPath, siteUrl } from '@/lib/routes';

// /llms.txt (llmstxt.org): a short map of the site for AI assistants and agents, built from
// the same page titles and routes as the pages themselves. No prices: those change in
// Admin → Plans. The blog lists the posts in code and the live ones from the admin editor
// (lib/blog.ts), so the file is re-made at most every minute (BLOG_REVALIDATE).
export const revalidate = 60;

const url = (t: Dict, path: string) => siteUrl(localePath(t.lang, path));
/** A page title without its brand: the " | Tidlly" or " — Tidlly" suffix, or the home page's "Tidlly: " prefix (the word after it gets a capital). */
const name = (title: string) => {
  const bare = title.replace(/\s*[|—]\s*Tidlly\s*$/, '');
  const rest = bare.replace(/^Tidlly:\s*/, '');
  return rest === bare ? bare : rest.charAt(0).toUpperCase() + rest.slice(1);
};
const link = (label: string, href: string, note?: string) => `- [${label}](${href})${note ? `: ${note}` : ''}`;
/** A post's words on one line: a title or description typed in the admin editor can break lines. */
const line = (s: string) => s.replace(/\s*[\r\n]+\s*/g, ' ');

export async function GET() {
  const [enPosts, arPosts] = await Promise.all([allPostsIn('en'), allPostsIn('ar')]);
  const body = [
    '# Tidlly',
    '',
    `> ${en.hero.sub}`,
    '',
    `${en.hero.fine}. The app is at ${APP_URL}.`,
    '',
    '## Product',
    '',
    link(name(en.meta.title), url(en, PATHS.home), en.meta.description),
    link(name(en.meta.features.title), url(en, PATHS.features), en.meta.features.description),
    link(name(en.channels.meta.title), url(en, PATHS.channels), en.channels.meta.description),
    link(name(en.meta.agent.title), url(en, PATHS.agent), en.meta.agent.description),
    link(name(en.meta.pricingTitle), url(en, PATHS.pricing), en.meta.pricingDescription),
    link(name(arabicSchedulerEn.meta.title), url(en, ARABIC_SCHEDULER_PATH), arabicSchedulerEn.meta.description),
    link(en.about.title, url(en, PATHS.about), en.about.metaDescription),
    '',
    '## Compare',
    '',
    ...COMPETITORS.map((c) => link(name(en.compare.items[c.slug].title), url(en, comparePath(c.slug)), en.compare.items[c.slug].description)),
    ...guidesIn('en').map((g) => link(name(guidesEn.items[g.slug].title), url(en, guidePath(g.slug)), guidesEn.items[g.slug].description)),
    '',
    '## Blog',
    '',
    link(name(postsEn.meta.title), url(en, PATHS.blog), postsEn.meta.description),
    ...enPosts.map((p) => link(name(line(p.copy.title)), url(en, postPath(p.facts.slug)), line(p.copy.description))),
    '',
    '## Connect an AI tool',
    '',
    ...AI_CLIENTS.filter((c) => c.tier === 'documented').map((c) => link(name(en.aiClients.items[c.slug].title), url(en, clientPath(c.slug)))),
    '',
    '## AI tools with no documented connection',
    '',
    ...AI_CLIENTS.filter((c) => c.tier !== 'documented').map((c) => link(name(en.aiClients.status[c.slug].title), url(en, clientPath(c.slug)), en.aiClients.status[c.slug].description)),
    '',
    '## Networks',
    '',
    ...CHANNELS.map((c) => link(name(en.channels.items[c.slug].title), url(en, channelPath(c.slug)), en.channels.items[c.slug].description)),
    '',
    '## العربية',
    '',
    link(name(ar.meta.title), url(ar, PATHS.home)),
    link(name(ar.meta.features.title), url(ar, PATHS.features)),
    link(name(ar.channels.meta.title), url(ar, PATHS.channels)),
    link(name(ar.meta.agent.title), url(ar, PATHS.agent)),
    link(name(ar.meta.pricingTitle), url(ar, PATHS.pricing)),
    ...COMPETITORS.map((c) => link(name(ar.compare.items[c.slug].title), url(ar, comparePath(c.slug)))),
    ...guidesIn('ar').map((g) => link(name(guidesAr.items[g.slug].title), url(ar, guidePath(g.slug)))),
    link(name(postsAr.meta.title), url(ar, PATHS.blog)),
    ...arPosts.map((p) => link(name(line(p.copy.title)), url(ar, postPath(p.facts.slug)))),
    '',
    '## Optional',
    '',
    ...LEGAL_PAGES.map((key) => link(en.legal.links[key], url(en, PATHS[key]))),
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
