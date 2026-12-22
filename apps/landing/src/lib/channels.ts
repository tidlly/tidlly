// The networks Tidlly publishes to, as facts that don't change with the language.
// Every number here comes from the app's provider code, so the site never promises more
// than the app does:
//   limit    → maxLength() in libraries/nestjs-libraries/src/integrations/social/<provider>.provider.ts
//   comments → the provider implements comment() (and the editor doesn't switch comments off)
//   settings → the provider's settings DTO in libraries/nestjs-libraries/src/dtos/posts/providers-settings
// The words (titles, rules, FAQ) live in content/channels.en.ts and content/channels.ar.ts.

import type { Dict } from '@/content/types';
import { API_URL } from './config';

/** How the page's mini preview draws a post on this network. */
export type PreviewKind = 'linkedin' | 'feed' | 'photo' | 'video' | 'short' | 'chat' | 'article';

export type ChannelGroup = 'professional' | 'social' | 'video';

export interface ChannelFacts {
  slug: string;
  /** Provider identifiers in the app that this page covers. */
  providers: string[];
  name: string;
  /** In /public/channels. */
  icon: string;
  group: ChannelGroup;
  /** Characters per post (the common case; the copy explains any variants). */
  limit: number;
  /** The editor the app gives this network: plain text, Markdown or HTML. */
  editor: 'normal' | 'markdown' | 'html';
  /** Follow-up comments or thread posts after the main post. */
  comments: boolean | 'text-only';
  preview: PreviewKind;
  /** The network's own accent for the preview chrome (a preview shows the destination). */
  accent: string;
  related: string[];
}

const P = (slug: string) => `/channels/${slug}.png`;

/** The networks with their own page under /channels: the five Tidlly focuses on, as equals
    in alphabetical order (LinkedIn profile and company pages are two pages). Every `related`
    slug must be one of these (lib/redirects.ts checks). */
export const CHANNELS: ChannelFacts[] = [
  { slug: 'facebook', providers: ['facebook'], name: 'Facebook', icon: P('facebook'), group: 'social', limit: 63206, editor: 'normal', comments: true, preview: 'feed', accent: '#0866ff', related: ['instagram', 'linkedin-page', 'threads'] },
  { slug: 'instagram', providers: ['instagram', 'instagram-standalone'], name: 'Instagram', icon: P('instagram'), group: 'social', limit: 2200, editor: 'normal', comments: 'text-only', preview: 'photo', accent: '#d62976', related: ['facebook', 'threads', 'youtube'] },
  { slug: 'linkedin', providers: ['linkedin'], name: 'LinkedIn', icon: P('linkedin'), group: 'professional', limit: 3000, editor: 'normal', comments: true, preview: 'linkedin', accent: '#0a66c2', related: ['linkedin-page', 'facebook', 'youtube'] },
  { slug: 'linkedin-page', providers: ['linkedin-page'], name: 'LinkedIn Page', icon: P('linkedin-page'), group: 'professional', limit: 3000, editor: 'normal', comments: true, preview: 'linkedin', accent: '#0a66c2', related: ['linkedin', 'facebook', 'instagram'] },
  { slug: 'threads', providers: ['threads'], name: 'Threads', icon: P('threads'), group: 'social', limit: 500, editor: 'normal', comments: true, preview: 'feed', accent: '#000000', related: ['instagram', 'linkedin', 'youtube'] },
  { slug: 'youtube', providers: ['youtube'], name: 'YouTube', icon: P('youtube'), group: 'video', limit: 5000, editor: 'normal', comments: false, preview: 'video', accent: '#ff0000', related: ['threads', 'linkedin', 'linkedin-page'] },
];

/** Networks the overview lists under "Also supported", with no page of their own. Their old
    pages redirect to their tile on /channels (lib/redirects.ts). `name` is the brand spelling;
    content/channels.<lang>.ts `others` gives a local spelling where there is one. */
export const OTHER_CHANNELS: { slug: string; name: string; icon: string }[] = [
  { slug: 'x', name: 'X', icon: P('x') },
  { slug: 'tiktok', name: 'TikTok', icon: P('tiktok') },
  { slug: 'pinterest', name: 'Pinterest', icon: P('pinterest') },
  { slug: 'bluesky', name: 'Bluesky', icon: P('bluesky') },
  { slug: 'mastodon', name: 'Mastodon', icon: P('mastodon') },
  { slug: 'reddit', name: 'Reddit', icon: P('reddit') },
  { slug: 'telegram', name: 'Telegram', icon: P('telegram') },
  { slug: 'discord', name: 'Discord', icon: P('discord') },
  { slug: 'slack', name: 'Slack', icon: P('slack') },
  { slug: 'google-business', name: 'Google Business Profile', icon: P('gmb') },
  { slug: 'medium', name: 'Medium', icon: P('medium') },
  { slug: 'devto', name: 'Dev.to', icon: P('devto') },
  { slug: 'hashnode', name: 'Hashnode', icon: P('hashnode') },
  { slug: 'wordpress', name: 'WordPress', icon: P('wordpress') },
];

/** More networks the app publishes to, listed by name on the overview. */
export const MORE_CHANNELS: { name: string; icon: string }[] = [
  { name: 'Tumblr', icon: P('tumblr') },
  { name: 'Lemmy', icon: P('lemmy') },
  { name: 'Dribbble', icon: P('dribbble') },
  { name: 'VK', icon: P('vk') },
  { name: 'Nostr', icon: P('nostr') },
  { name: 'Farcaster', icon: P('wrapcast') },
  { name: 'Twitch', icon: P('twitch') },
  { name: 'Kick', icon: P('kick') },
  { name: 'Whop', icon: P('whop') },
  { name: 'Skool', icon: P('skool') },
  { name: 'MeWe', icon: P('mewe') },
  { name: 'Listmonk', icon: P('listmonk') },
  { name: 'Moltbook', icon: P('moltbook') },
];

/** The five focus networks, one mark each, in the same order as CHANNELS. */
export const FOCUS_NETS = ['facebook', 'instagram', 'linkedin', 'threads', 'youtube'] as const;

export const channelBySlug = (slug: string) => CHANNELS.find((c) => c.slug === slug);

/** Any network with a slug, with or without a page: for icons and names. */
export const networkBySlug = (slug: string) => channelBySlug(slug) ?? OTHER_CHANNELS.find((c) => c.slug === slug);

/** How often the site bar re-reads which networks are switched on, in seconds. */
const ACTIVE_REVALIDATE = 300;

/** The app's provider identifiers for a network in the lists above: a page's `providers`,
    otherwise its icon's name (public/channels names each icon after the provider). */
export const providersOf = (net: { icon: string; providers?: string[] }) => net.providers ?? [net.icon.slice(net.icon.lastIndexOf('/') + 1, -'.png'.length)];

/** Whether customers can connect a network now, by the list from loadActiveProviders. While
    that list can't be read (null), every network counts, so a page still lists them all. */
export const connectable = (active: Set<string> | null) => (net: { icon: string; providers?: string[] }) => !active || providersOf(net).some((id) => active.has(id));

/** A network's name in a language: its page's name, the local spelling of one without a page, or
    the brand spelling. */
export const networkName = (t: Dict, slug: string) => t.channels.items[slug]?.name ?? t.channels.others[slug]?.name ?? networkBySlug(slug)!.name;

/** The networks beyond the five that customers can connect now, by name, joined for the home FAQ's
    "{networks}" (its `networksSep`). */
export const otherNetworks = (t: Dict, active: Set<string> | null) => OTHER_CHANNELS.filter(connectable(active)).map((c) => networkName(t, c.slug)).join(t.homeFaq.networksSep);

/** The networks customers can connect now (switched on in Admin → Providers, with the app's
    keys set), as provider identifiers, from the app's public GET /integrations (the list the
    app's own "add channel" dialog shows), re-read at most every five minutes. null when the
    API isn't set or can't be reached, and the server logs why. */
export async function loadActiveProviders(): Promise<Set<string> | null> {
  if (!API_URL) return null;
  try {
    const res = await fetch(`${API_URL}/integrations`, {
      next: { revalidate: ACTIVE_REVALIDATE },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) throw new Error(`GET /integrations returned ${res.status}`);
    const body = ((await res.json()) ?? {}) as { social?: { identifier?: unknown }[] };
    const ids = (body.social ?? []).map((p) => p.identifier).filter((id): id is string => typeof id === 'string');
    if (!ids.length) throw new Error('GET /integrations listed no networks');
    return new Set(ids);
  } catch (e) {
    console.warn(`[channels] no live network list (the site bar lists only the channel pages, other lists every network): ${(e as Error).message}`);
    return null;
  }
}
