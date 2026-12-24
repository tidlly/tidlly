import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { arabicSchedulerEn } from '@/content/arabicScheduler.en';
import { en } from '@/content/en';
import { AI_CLIENTS, clientBySlug } from '@/lib/aiClients';
import { CHANNELS, channelBySlug } from '@/lib/channels';
import { COMPETITORS, competitorBySlug } from '@/lib/compare';
import { GUIDES, guideBySlug } from '@/lib/guides';
import { POSTS, postBySlug } from '@/lib/posts';

// Open Graph cards, one per page, drawn at build time (1200×630 PNG at /og/<card>.png).
// The text is English for both languages: the image renderer can't shape Arabic script,
// and a card with broken Arabic would be worse than a clean English one. A blog post's card
// is also its cover on the blog.

export const dynamic = 'force-static';
export const dynamicParams = false;

const PAGES: Record<string, { eyebrow: string; title: string }> = {
  home: { eyebrow: 'Social media scheduling', title: en.hero.title },
  pricing: { eyebrow: 'Pricing', title: 'Plans for creators, brands and agencies. Seven days free.' },
  features: { eyebrow: 'Features', title: en.featuresIndex.title },
  'ai-agent': { eyebrow: 'AI agent', title: en.agentPage.title },
  channels: { eyebrow: 'Channels', title: en.channels.index.title },
  terms: { eyebrow: 'Legal', title: en.legal.terms.title },
  privacy: { eyebrow: 'Legal', title: en.legal.privacy.title },
  refund: { eyebrow: 'Legal', title: en.legal.refund.title },
  contact: { eyebrow: 'Contact', title: en.legal.contact.sub },
  about: { eyebrow: 'About', title: 'A social media scheduler with an AI agent, made by a US company with its team in Riyadh' },
  'delete-account': { eyebrow: 'Account', title: en.legal.deleteAccount.title },
  partners: { eyebrow: en.referral.name, title: en.referral.title },
  compare: { eyebrow: en.compare.page.crumb, title: en.compare.index.title },
  resources: { eyebrow: 'Guides', title: 'Step-by-step guides to scheduling social media posts' },
  blog: { eyebrow: 'Blog', title: 'News and articles from the Tidlly team' },
  'arabic-social-media-scheduler': { eyebrow: 'Arabic', title: arabicSchedulerEn.h1 },
};

export function generateStaticParams() {
  return [...Object.keys(PAGES), ...CHANNELS.map((c) => `channel-${c.slug}`), ...AI_CLIENTS.map((c) => `client-${c.slug}`), ...COMPETITORS.map((c) => `compare-${c.slug}`), ...GUIDES.map((g) => `guide-${g.slug}`), ...POSTS.map((p) => `post-${p.slug}`)].map((card) => ({ card: `${card}.png` }));
}

const asset = async (file: string, type: string) =>
  `data:${type};base64,${(await readFile(path.join(process.cwd(), 'public', file))).toString('base64')}`;

export async function GET(_req: Request, { params }: { params: Promise<{ card: string }> }) {
  const card = (await params).card.replace(/\.png$/, '');
  // the home card is the designed cover (public/og-cover.png): the wordmark, the headline and
  // the calendar screen, like the cards other schedulers share
  if (card === 'home') {
    return new Response(await readFile(path.join(process.cwd(), 'public', 'og-cover.png')), {
      headers: { 'Content-Type': 'image/png' },
    });
  }
  const channel = card.startsWith('channel-') ? channelBySlug(card.slice('channel-'.length)) : undefined;
  const client = card.startsWith('client-') ? clientBySlug(card.slice('client-'.length)) : undefined;
  const competitor = card.startsWith('compare-') ? competitorBySlug(card.slice('compare-'.length)) : undefined;
  const guide = card.startsWith('guide-') ? guideBySlug(card.slice('guide-'.length)) : undefined;
  const post = card.startsWith('post-') ? postBySlug(card.slice('post-'.length)) : undefined;
  const page = channel
    ? { eyebrow: channel.name, title: en.channels.items[channel.slug].h1 }
    : client
      ? client.tier === 'documented'
        ? { eyebrow: en.aiClients.page.eyebrow.replaceAll('{name}', client.name), title: en.aiClients.items[client.slug].h1 }
        : { eyebrow: en.aiClients.statusPage.eyebrow.replaceAll('{name}', client.name), title: en.aiClients.status[client.slug].h1 }
      : competitor
        ? { eyebrow: en.compare.page.crumb, title: en.compare.items[competitor.slug].h1 }
        : guide
          ? guide.og
          : post
            ? post.og
            : PAGES[card];
  // the Tidlly wordmark in deep teal (public/logo-wordmark.svg, viewBox 1789.45 × 782.62)
  const logo = await asset('logo-wordmark.svg', 'image/svg+xml');
  const icon = channel ? await asset(channel.icon.replace(/^\//, ''), 'image/png') : null;

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 72, background: '#FAF4E8', color: '#082527', fontFamily: 'sans-serif' }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <img src={logo} width={220} height={96} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 900 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            {icon ? <img src={icon} width={44} height={44} style={{ borderRadius: 10 }} /> : null}
            <span style={{ display: 'flex', padding: '8px 18px', borderRadius: 999, background: '#F2E3C6', color: '#0E3B3F', fontSize: 26, fontWeight: 600 }}>{page.eyebrow}</span>
          </div>
          <div style={{ fontSize: 68, lineHeight: 1.08, fontWeight: 700, letterSpacing: '-0.035em' }}>{page.title}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 24, color: 'rgba(8, 37, 39, 0.66)' }}>
          <span>Facebook, Instagram, LinkedIn, Threads, YouTube · AI agent</span>
          <div style={{ display: 'flex', gap: 8 }}>
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} style={{ width: 36, height: 24, borderRadius: 6, background: i === 3 ? '#94580a' : i % 2 ? '#0E3B3F' : '#F2E3C6' }} />
            ))}
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
