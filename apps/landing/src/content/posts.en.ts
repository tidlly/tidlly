import type { PostsDict } from './types';

// English posts under /blog. A post says what Tadween does on the day it was published (the
// app and its live plans); facts about another product need a source in lib/posts.ts. No stats
// or claims without one.
export const postsEn: PostsDict = {
  meta: {
    title: 'Blog: news and articles on social media scheduling | Tadween',
    description: 'What’s new in Tadween, and articles on planning and scheduling social media posts in English and Arabic.',
  },
  index: {
    title: 'The Tadween blog',
    sub: 'What’s new in Tadween, and what we learn building a social media scheduler for English and Arabic.',
    latest: 'Latest post',
    all: 'All posts',
    guides: {
      title: 'Guides',
      sub: 'Step-by-step guides and comparisons, with the source and date of every fact.',
      all: 'All guides',
    },
  },
  page: {
    crumb: 'Blog',
    author: 'Ahmed Mamdouh',
    role: 'founder',
    updated: 'Updated {date}',
    kinds: { news: 'News', article: 'Article' },
    takeaways: 'Key takeaways',
    contents: 'In this post',
    sources: 'Sources',
    checked: 'read {date}',
    faqTitle: 'Questions',
    more: 'More from the blog',
    pitch: {
      title: 'Plan your posts in English and Arabic',
      sub: 'Write, schedule and publish to all your accounts from one calendar, with an AI agent that drafts posts for you.',
      points: ['Facebook, Instagram, LinkedIn, Threads, YouTube and more', 'An AI agent that writes and schedules posts', 'Arabic that reads right to left in the editor and previews', 'A free plan, no card needed'],
      cta: 'Start for free',
    },
  },
  items: {
    'whats-new-in-tadween-december-2026': {
      title: 'What’s new in Tadween, December 2026',
      description: 'December in Tadween: founder prices to the cent, 30 posts a month on the free plan, TikTok settings that follow TikTok’s rules, and 14 schedulers compared.',
      h1: 'What’s new in Tadween: December 2026',
      intro: 'This month we changed how plans are priced, gave the free plan a monthly post count, reworked the TikTok post settings and compared Tadween with 14 other schedulers. All of it is live as of 12 December 2026.',
      excerpt: 'Founder prices to the cent, 30 posts a month on the free plan, TikTok settings that follow TikTok’s rules, and 14 schedulers compared.',
      cover: 'New in December',
      takeaways: [
        'Founder prices start at $9.99 a month for Creator, or $7.99 a month billed yearly, for the first 1,000 customers.',
        'The free plan includes 30 posts a month, counted the same way however you post. Drafts don’t count.',
        'TikTok posts show the labels TikTok asks for, and can’t go out until the required settings are filled in.',
        'tadween.app now compares Tadween with 14 other schedulers, with the source and date of every fact.',
      ],
      sections: [
        {
          id: 'prices',
          title: 'Prices to the cent, with yearly billing first',
          body: [
            'Paid plans are now priced to the cent. The founder prices are $9.99 a month for Creator, $19.99 for Business and $39.99 for Agency. The first 1,000 customers get them, and keep them while they stay subscribed. After that, the plans cost $19.99, $39.99 and $79.99 a month.',
            'Paying yearly takes 20% off, so Creator comes to $7.99 a month, billed $95.88 a year. The pricing page and the billing screens in the app now open on yearly. Every paid plan still starts with seven days free.',
          ],
        },
        {
          id: 'free-plan',
          title: 'The free plan: 30 posts a month',
          body: [
            'The free plan now includes 30 posts a month, along with its 3 channels and 20 AI credits. The count is the same however you post: from the calendar, the AI agent, Claude or ChatGPT through MCP, the public API or an RSS feed.',
            'A thread counts once per channel, and drafts don’t count, so you can keep writing after you reach the limit. On the free plan the count starts again on the first of each month. Paid plans have no post limit.',
          ],
        },
        {
          id: 'tiktok',
          title: 'TikTok settings that follow TikTok’s rules',
          body: ['TikTok asks apps that publish to it to show certain labels and choices before a post goes out. The TikTok settings in the composer now do that:'],
          points: [
            'Tick Branded content and the post shows the "Paid partnership" label. Tick only Your brand and it shows "Promotional content".',
            '"Self only" stays in the privacy list but can’t be picked while Branded content is ticked, because TikTok doesn’t let branded content be private.',
            'Until the required settings are filled in, Schedule and Post now stay off, and hovering them says what’s missing.',
          ],
        },
        {
          id: 'app',
          title: 'Smaller changes in the app',
          points: [
            'Menus open from the button you pressed, and a highlight follows your pointer and the arrow keys.',
            'The sidebar has a workspace switcher.',
            'On the billing page, every plan’s price sits on one line, and the checkout stacks on narrow screens instead of squeezing the plan cards.',
            'If a run of the AI agent fails, the chat now tells you.',
          ],
        },
        {
          id: 'cookies',
          title: 'Cookie choices in Europe',
          body: ['Visitors in the EEA, the UK and Switzerland are now asked before ads measurement and analytics run, on tadween.app and in the app. One answer covers both, and "Cookie settings" in the site’s footer changes it. Nothing changes for visitors anywhere else.'],
        },
        {
          id: 'compare',
          title: 'Comparisons and guides',
          body: [
            'The site now compares Tadween with 14 other schedulers, among them Buffer, Hootsuite, Sprout Social, Metricool, Post Araby and Postilik, in English and Arabic. Every fact about another tool comes from that tool’s own pages, with the date we read them.',
            'New guides cover choosing a scheduler for Arabic content, scheduling posts from Claude and ChatGPT, and tools for teams and agencies. Tadween’s MCP server is also listed on mcpservers.org.',
          ],
        },
      ],
    },
  },
};
