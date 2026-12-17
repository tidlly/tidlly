import type { ArabicSchedulerCopy } from './types';

// The English page for people looking for an Arabic social media scheduler. It goes deeper than
// the home page's Arabic section; every claim about tidlly is one the site already makes (the
// composer FAQ, the Arabic section, the signatures FAQ, the agent FAQ). English only: Arabic
// speakers search for a scheduler in Arabic, which is what /ar is for.
export const arabicSchedulerEn: ArabicSchedulerCopy = {
  meta: {
    title: 'Arabic social media scheduler with RTL previews | tidlly',
    description: 'Write Arabic posts right to left, see them as Facebook, Instagram, LinkedIn and YouTube will show them, and schedule Arabic and English from one calendar.',
  },
  crumb: 'Arabic scheduler',
  faqTitle: 'Questions',
  h1: 'Schedule social media posts in Arabic, right to left',
  intro: 'tidlly is a social media scheduler built for Arabic as well as English. The editor and the previews turn right to left as soon as you write Arabic, and the whole app can run in Arabic.',
  problems: {
    title: 'Where Arabic posts break',
    sub: 'An editor built for left-to-right text gets a few things wrong with Arabic, and you often find out only after the post is live.',
    items: [
      { title: 'The editor stays left to right', body: 'Arabic lines start on the wrong side, so a full stop or a question mark lands at the start of the sentence instead of the end.' },
      { title: 'Mixed text changes order', body: 'Brand names, numbers and links inside an Arabic sentence can show in a different order from the one you typed.' },
      { title: 'The preview doesn’t match the feed', body: 'If the preview stays left-aligned, you can’t tell how the post will look to Arabic readers until it publishes.' },
    ],
  },
  how: {
    title: 'How tidlly handles Arabic',
    sub: 'Built right to left from the start, not translated afterwards.',
    points: [
      'The editor and the previews switch to right to left on their own when you write Arabic.',
      'Punctuation and numbers stay where Arabic readers expect them.',
      'Facebook, Instagram, LinkedIn and YouTube previews are drawn like their feeds, and so are Pinterest and TikTok.',
      'A full Arabic interface, in Tajawal, with English one switch away.',
      'An English post and an Arabic post for the same moment, on the same calendar.',
      'A signature in Arabic and one in English; insert the one that matches the post.',
      'An AI agent that writes and schedules posts in Arabic or English.',
    ],
  },
  next: {
    title: 'Read next',
    sub: 'More on how tidlly works, and how it compares.',
    links: [
      { href: '/features#composer', label: 'The composer and previews', body: 'Write once, adjust the post for each network and preview every version.' },
      { href: '/channels', label: 'Channels', body: 'The networks tidlly publishes to, with each one’s limits.' },
      { href: '/compare/buffer', label: 'tidlly vs Buffer', body: 'Prices at 5, 15 and 40 channels, and Arabic writing in tidlly.' },
      { href: '/ar', label: 'tidlly بالعربية', body: 'The tidlly site in Arabic.', lang: 'ar' },
    ],
  },
  faq: [
    { title: 'Which networks show an Arabic preview the way they publish?', content: 'Facebook, Instagram, LinkedIn and YouTube have previews drawn like their feeds, and so do Pinterest and TikTok. Every other network, Threads included, shows a general preview of the text and media, right to left for Arabic.' },
    { title: 'Can I use the app in Arabic?', content: 'Yes. The whole interface is in Arabic, in Tajawal, and you can switch to English at any time.' },
    { title: 'Can I post in Arabic and English for the same moment?', content: 'Yes. Write an English post and an Arabic post for the same time, or one post with a version for each network, and schedule them on the same calendar.' },
    { title: 'Can the AI agent write in Arabic?', content: 'Yes. Ask it in Arabic or English and say which language the post should be in.' },
    { title: 'Is Arabic on every plan?', content: 'Yes. Right-to-left writing, the previews and the Arabic interface are part of every plan, and every paid plan starts with seven days free.' },
  ],
};
