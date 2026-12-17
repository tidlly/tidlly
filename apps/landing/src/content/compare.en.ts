import type { CompareDict } from './types';

// English copy for /compare. Numbers about the other tool are placeholders filled from
// lib/compare.ts (see CompareDict.page); its other facts must match that file's source page on
// the date there. Claims about tidlly follow the app, like the rest of the site, and never
// state plan limits, which Admin → Plans sets. Say what the other tool's page states, never what
// we assume it lacks.
export const compareEn: CompareDict = {
  meta: {
    title: 'Buffer, Hootsuite and Sprout Social alternatives compared | tidlly',
    description: 'tidlly vs Buffer, Hootsuite, Sprout Social, Metricool, SocialPilot, Post Araby and more: free plans, Arabic support, MCP and real prices, with sources.',
  },
  index: {
    title: 'tidlly vs other social media schedulers',
    sub: 'Free plans, Arabic support, AI assistants and what each tool costs, side by side. Every fact about another tool comes from its own pages, with the date we read them.',
    table: {
      title: 'Every tool at a glance',
      sub: 'What each tool offers, and what a team of 5 pays for 15 channels, billed monthly in US dollars.',
      head: ['Tool', 'Free plan', 'Free trial', 'Arabic interface', 'Claude and ChatGPT (MCP)', 'Approval workflows', '15 channels, a team of 5'],
      days: { one: '{n} day', other: '{n} days' },
      noTrial: 'None',
      notStated: 'Not stated',
      us: { name: 'tidlly', free: 'Yes, {n} channels', freeNo: 'No', arabic: 'Yes, and right-to-left writing', mcp: 'Yes, on every plan', approvals: 'Not yet' },
      note: 'Each row says only what the tool’s own pricing page and help center state; each comparison has the details, sources and dates. A dash means the tool’s page gives no price at that size.',
    },
    cards: {
      title: 'Read each comparison',
      sub: 'Who should pick which, the features side by side, prices at 5, 15 and 40 channels, and common questions.',
    },
  },
  page: {
    crumb: 'Compare',
    start: 'Start for free',
    faqTitle: 'Questions',
    about: 'About this comparison',
    pricingHead: ['Channels and people', 'tidlly', '{name}'],
    tadweenCell: '{price} a month on {plan} (founder price)',
    tadweenCellRegular: '{price} a month on {plan}',
    freeYes: 'Yes: {n} channels and {posts} for one person, no card needed',
    freeNo: 'No; every plan starts with 7 days free',
    freeAnswerYes: 'Yes. tidlly Free covers {n} channels and {posts} for one person and costs nothing for as long as you use it. Paid plans start with seven days free.',
    freeAnswerNo: 'No. Every plan starts with seven days free, and you only pay if you keep using tidlly.',
    freePosts: '{n} posts a month',
    freePostsUnlimited: 'unlimited posts',
    themCell: '{price} a month on {plan}',
    yearlyNote: 'tidlly’s yearly plans save {pct}%.',
    founderNote: 'tidlly’s founder prices are for the first {cap} customers, and you keep yours while you stay subscribed.',
    disclosure: 'The tidlly team wrote this comparison. {name}’s prices and features come from {source}, read on {date}; tidlly’s prices are live from our pricing. If something here is out of date, tell us through the {contact}.',
    sourceLabel: '{name}’s pricing page',
    contactLabel: 'contact page',
  },
  items: {
    buffer: {
      title: 'Buffer alternative with flat plans: tidlly vs Buffer',
      description: 'Buffer charges per channel, tidlly per plan. Prices at 5, 15 and 40 channels, right-to-left writing, AI tools, and when Buffer is the better pick.',
      h1: 'tidlly vs Buffer',
      intro: 'Both schedule posts across your networks and both work with AI tools. The differences are how you pay, what each says about right-to-left languages such as Arabic, and how long you can try them.',
      blurb: 'Per-channel pricing against flat plans, right-to-left writing and AI tools.',
      glance: { free: 'Yes, {freeChannels} channels', arabic: 'Not mentioned', mcp: 'Yes', approvals: 'Team plan' },
      chooseThem: {
        title: 'Choose Buffer if',
        items: [
          'You post to one or two channels: Buffer Essentials is ${essentials} a channel a month, billed monthly.',
          'You need approval workflows: Buffer’s Team plan has them, and tidlly doesn’t yet.',
          'You want a longer trial: Buffer’s is {trial} days, tidlly’s is 7.',
        ],
      },
      chooseUs: {
        title: 'Choose tidlly if',
        items: [
          'You write in a right-to-left language such as Arabic: the editor and the previews turn right to left, and the app can also run in Arabic.',
          'You run several channels: each plan has one price for all the channels it includes, where Buffer charges for each channel.',
          'You want an AI agent that writes and schedules your posts, in your language, inside the scheduler.',
        ],
      },
      compare: {
        title: 'Side by side',
        sub: 'What each one offers, from tidlly’s product and Buffer’s pricing page.',
        head: ['', 'tidlly', 'Buffer'],
        rows: [
          ['How you pay', 'One price per plan, for all the channels it includes', 'A price for each channel you connect'],
          ['Free plan', '{ourFree}', 'Yes: {freeChannels} channels, {freePosts} scheduled posts each'],
          ['Free trial', '7 days', '{trial} days'],
          ['Right-to-left languages', 'Right-to-left editing and previews, and a full Arabic interface', 'Not mentioned on Buffer’s pricing page'],
          ['AI in the app', 'An AI agent that writes and schedules posts', 'An AI Assistant that refines and repurposes posts'],
          ['AI tools you connect', 'An MCP server for Claude, ChatGPT, Cursor and other MCP clients, on every plan', 'Connects to Claude, ChatGPT, Codex and Cursor'],
        ],
        note: 'A row says only what each product states. Buffer’s side comes from its pricing page on the date below.',
      },
      pricing: {
        title: 'What you pay at 5, 15 and 40 channels',
        sub: 'Billed monthly on both sides, in US dollars. Buffer’s figure is the total its pricing page shows for that many channels: it charges per channel, and channels above {discountAbove} cost less.',
        sizes: ['5 channels, just you', '15 channels, a team of 5', '40 channels, any size of team'],
        note: 'Billed yearly, Buffer’s first {discountAbove} channels are ${essentialsYearly} (Essentials) or ${teamYearly} (Team) each a month.',
      },
      sections: [
        {
          title: 'Writing in Arabic and other right-to-left languages',
          body: [
            'When you type Arabic, Hebrew or another right-to-left language in tidlly, the editor and the previews switch to right to left on their own, and punctuation and numbers stay where Arabic readers expect them.',
            'Facebook, Instagram, LinkedIn and YouTube previews are drawn like their feeds, so you see an Arabic post the way it will publish. The whole app can run in Arabic too.',
            'Buffer’s pricing page doesn’t mention Arabic or right-to-left writing. If you post in a right-to-left language, try a few of your own posts on Buffer’s free plan before you decide.',
          ],
        },
        {
          title: 'AI tools',
          body: [
            'Buffer’s pricing page lists an AI Assistant that refines and repurposes your content, on every plan, and connections that let you manage your queue and draft posts from Claude, manage your content from ChatGPT and Codex, and automate Buffer from Cursor.',
            'tidlly has its own agent inside the app, which writes and schedules posts in your language, and an MCP server that Claude, ChatGPT, Cursor and other MCP clients connect to.',
          ],
        },
        {
          title: 'Moving from Buffer',
          body: [
            'There’s no importer for Buffer queues. Connect each network to tidlly with its own sign-in, then schedule your upcoming posts again, or paste them into a chat with the AI agent and ask it to schedule them.',
          ],
        },
      ],
      faq: [
        { title: 'Is tidlly cheaper than Buffer?', content: 'It depends on how many channels you run. For one or two channels, Buffer Essentials at ${essentials} a channel can cost less. The more channels you add, the more a flat tidlly plan saves; the table above has the numbers at 5, 15 and 40 channels.' },
        { title: 'Does Buffer cost less per channel as you add more?', content: 'Above {discountAbove} channels, yes. Buffer’s pricing page says channels 1 to {discountAbove} are priced at the standard rate and any channels above {discountAbove} cost less per channel. The table above uses the totals Buffer’s page shows for 15 and 40 channels.' },
        { title: 'Does Buffer support Arabic?', content: 'Buffer’s pricing page doesn’t say, and we haven’t tested Buffer’s editor with Arabic for this page. Try your own posts on its free plan.' },
        { title: 'Can I use tidlly from Claude or ChatGPT, like Buffer?', content: 'Yes. Every plan comes with the MCP server, so Claude, ChatGPT and Cursor can list your channels and schedule posts. tidlly also has its own agent inside the app.' },
        { title: 'Does tidlly have a free plan?', content: '{ourFreeAnswer}' },
      ],
    },
    hootsuite: {
      title: 'Hootsuite alternative with flat plans: tidlly vs Hootsuite',
      description: 'Hootsuite charges per user, tidlly per plan. Prices at 5, 15 and 40 channels, Arabic and right-to-left writing, AI tools, and when Hootsuite is the better pick.',
      h1: 'tidlly vs Hootsuite',
      intro: 'Both schedule posts across your networks, both can run in Arabic, and both connect to AI assistants. The differences are how you pay as your team grows, what each says about writing right to left, and what you get before you pay.',
      blurb: 'Per-user pricing against flat plans, Arabic writing and AI tools.',
      glance: { free: 'No', arabic: 'Yes', mcp: 'Yes, on every plan', approvals: 'Advanced and up' },
      chooseThem: {
        title: 'Choose Hootsuite if',
        items: [
          'You need approval workflows, social listening and a shared inbox for a large team: Hootsuite’s higher plans have them, and tidlly has no approvals yet.',
          'You want a longer trial: Hootsuite’s is {trial} days, tidlly’s is 7.',
          'You already work in Hootsuite from ChatGPT, Claude, Gemini or Copilot: its MCP connectors are on every plan.',
        ],
      },
      chooseUs: {
        title: 'Choose tidlly if',
        items: [
          'Your team is growing: Hootsuite Professional is ${teamPerUser} a user a month, billed monthly, while each tidlly plan has one price for the people it includes.',
          'You want to start for free: Hootsuite’s pricing page lists no free plan, and tidlly’s needs no card.',
          'You write in Arabic or another right-to-left language: tidlly’s editor and previews switch to right to left, and the previews show the post the way each network will publish it.',
        ],
      },
      compare: {
        title: 'Side by side',
        sub: 'What each one offers, from tidlly’s product and Hootsuite’s pricing page and help center.',
        head: ['', 'tidlly', 'Hootsuite'],
        rows: [
          ['How you pay', 'One price per plan, for the channels and people it includes', 'A price per user; Essentials is one user and 5 social accounts'],
          ['Free plan', '{ourFree}', 'None listed'],
          ['Free trial', '7 days', '{trial} days, with daily posting limits'],
          ['Arabic and right-to-left writing', 'Right-to-left editing and previews, and a full Arabic interface', 'An Arabic interface; its pricing page doesn’t mention right-to-left writing'],
          ['AI in the app', 'An AI agent that writes and schedules posts', 'Wisdom: ideas, captions and hashtags, with 100 AI credits a month'],
          ['AI tools you connect', 'An MCP server for Claude, ChatGPT, Cursor and other MCP clients, on every plan', 'MCP connectors for ChatGPT, Claude, Gemini and Copilot, on every plan'],
          ['Approval workflows', 'Not yet', 'On Advanced and Enterprise'],
        ],
        note: 'A row says only what each product states. Hootsuite’s side comes from its pricing page and help center on the date below.',
      },
      pricing: {
        title: 'What you pay at 5, 15 and 40 channels',
        sub: 'Billed monthly on both sides, in US dollars. Hootsuite charges per user: Essentials covers one user and 5 social accounts and Standard 10 accounts, so 15 channels need Professional.',
        sizes: ['5 channels, just you', '15 channels, a team of 5', '40 channels, any size of team'],
        note: 'Hootsuite Professional is ${teamPerUser} a user a month billed monthly (${teamPerUserYearly} billed yearly), so its price at 40 channels depends on how many people use it; Enterprise is priced on request.',
      },
      sections: [
        {
          title: 'Paying per user',
          body: [
            'Hootsuite’s pricing page sells Standard, Professional and Advanced per user, and Essentials is limited to one user. Five people on Professional pay five times the per-user price.',
            'A tidlly plan has one price for the channels and people it includes, so adding a teammate doesn’t change the bill until you need the next plan.',
          ],
        },
        {
          title: 'Writing in Arabic and other right-to-left languages',
          body: [
            'Hootsuite can run in Arabic: its help center lists Arabic among the languages you can use it in. Its pricing page doesn’t mention writing right to left.',
            'In tidlly, when you type Arabic or another right-to-left language, the editor and the previews switch to right to left on their own, and Facebook, Instagram, LinkedIn and YouTube previews show the post the way it will publish. The whole app can run in Arabic too.',
          ],
        },
        {
          title: 'AI tools',
          body: [
            'Hootsuite’s plans include Wisdom, its AI, with 100 AI credits a month for ideas, captions and hashtags, and MCP connectors that link Hootsuite to ChatGPT, Claude, Gemini and Copilot.',
            'tidlly has its own agent inside the app, which writes and schedules posts in your language, and an MCP server that Claude, ChatGPT, Cursor and other MCP clients connect to.',
          ],
        },
        {
          title: 'Moving from Hootsuite',
          body: [
            'There’s no importer for Hootsuite. Connect each network to tidlly with its own sign-in, then schedule your upcoming posts again, or paste them into a chat with the AI agent and ask it to schedule them.',
          ],
        },
      ],
      faq: [
        { title: 'Is tidlly cheaper than Hootsuite?', content: 'At the sizes in the table above, yes. Hootsuite charges per user: ${entryPerUser} a month billed monthly for one user and 5 social accounts on Essentials, and ${teamPerUser} a user on Professional. Each tidlly plan has one price for the channels and people it includes.' },
        { title: 'Does Hootsuite have a free plan?', content: 'Its pricing page lists none. It has a {trial}-day trial, with daily posting limits and no bulk scheduling.' },
        { title: 'Does Hootsuite support Arabic?', content: 'Its help center lists Arabic among the languages Hootsuite can run in. Its pricing page doesn’t mention writing right to left, and we haven’t tested Hootsuite’s editor with Arabic for this page.' },
        { title: 'Can I use tidlly from Claude or ChatGPT, like Hootsuite?', content: 'Yes. Every plan comes with the MCP server, so Claude, ChatGPT and Cursor can list your channels and schedule posts. tidlly also has its own agent inside the app.' },
        { title: 'Does tidlly have a free plan?', content: '{ourFreeAnswer}' },
      ],
    },
    'sprout-social': {
      title: 'Sprout Social alternative with flat plans: tidlly vs Sprout Social',
      description: 'Sprout Social charges per seat, tidlly per plan. Prices at 5, 15 and 40 channels, Arabic writing, AI tools and approvals, and when Sprout Social is the better pick.',
      h1: 'tidlly vs Sprout Social',
      intro: 'Both schedule posts across your networks and both have AI built in. The differences are how you pay for each person, what each offers in Arabic, and how each works with AI assistants.',
      blurb: 'Per-seat pricing against flat plans, Arabic writing and AI tools.',
      glance: { free: 'No', arabic: 'No; AI translation to Arabic', mcp: 'ChatGPT only, no posting', approvals: 'Professional and up' },
      chooseThem: {
        title: 'Choose Sprout Social if',
        items: [
          'You need approval workflows, including reviewers outside your team: Sprout’s Professional and Advanced plans have them, and tidlly has no approvals yet.',
          'You need listening, a shared inbox and deep reports for a large team.',
          'You want a longer trial: Sprout’s is {trial} days with no card, tidlly’s is 7.',
        ],
      },
      chooseUs: {
        title: 'Choose tidlly if',
        items: [
          'You pay for a team: Sprout Professional is ${teamPerUser} a seat a month, billed monthly, while each tidlly plan has one price for the people it includes.',
          'You want the app in Arabic: Sprout’s help center lists English, Spanish, French, Italian and Brazilian Portuguese, and tidlly runs fully in Arabic and writes right to left.',
          'You want AI that posts for you: tidlly’s agent writes and schedules, and its MCP server lets Claude, ChatGPT and Cursor schedule posts.',
        ],
      },
      compare: {
        title: 'Side by side',
        sub: 'What each one offers, from tidlly’s product and Sprout Social’s pricing page and help center.',
        head: ['', 'tidlly', 'Sprout Social'],
        rows: [
          ['How you pay', 'One price per plan, for the channels and people it includes', 'A price per seat; Essentials and Standard connect up to 5 social profiles'],
          ['Free plan', '{ourFree}', 'None listed'],
          ['Free trial', '7 days', '{trial} days, no card needed'],
          ['Arabic and right-to-left writing', 'Right-to-left editing and previews, and a full Arabic interface', 'AI translation that supports Arabic; the app runs in English, Spanish, French, Italian and Brazilian Portuguese'],
          ['AI in the app', 'An AI agent that writes and schedules posts', 'Trellis, its AI agent, with 100 credits per seat a month, and AI Assist for posts and replies'],
          ['AI tools you connect', 'An MCP server for Claude, ChatGPT, Cursor and other MCP clients, on every plan', 'An MCP server for ChatGPT on Professional and up, with TikTok data and no posting'],
          ['Approval workflows', 'Not yet', 'On Professional and Advanced; outside reviewers on Advanced'],
        ],
        note: 'A row says only what each product states. Sprout Social’s side comes from its pricing page and help center on the date below.',
      },
      pricing: {
        title: 'What you pay at 5, 15 and 40 channels',
        sub: 'Billed monthly on both sides, in US dollars. Sprout Social charges per seat: Essentials and Standard connect up to 5 social profiles, so 15 channels need Professional.',
        sizes: ['5 channels, just you', '15 channels, a team of 5', '40 channels, any size of team'],
        note: 'Sprout Professional is ${teamPerUser} a seat a month billed monthly (${teamPerUserYearly} billed yearly, paid upfront), so its price at 40 channels depends on how many seats you buy; Enterprise is priced on request.',
      },
      sections: [
        {
          title: 'Paying per seat',
          body: [
            'Every Sprout Social plan is priced per seat, and the yearly prices on its plan cards are paid upfront for the whole term. Five people on Professional are five seats.',
            'A tidlly plan has one price for the channels and people it includes, so adding a teammate doesn’t change the bill until you need the next plan.',
          ],
        },
        {
          title: 'Arabic and right-to-left writing',
          body: [
            'Sprout’s help center says the app runs in English, Spanish, French, Italian and Brazilian Portuguese, and that Translate by AI Assist supports Arabic among other languages. Its pricing page doesn’t mention writing right to left.',
            'tidlly runs fully in Arabic. When you type Arabic or another right-to-left language, the editor and the previews switch to right to left on their own, and the previews show the post the way each network will publish it.',
          ],
        },
        {
          title: 'AI tools',
          body: [
            'Sprout’s plans include Trellis, its AI agent, with 100 credits per seat a month and a paid add-on for more, and AI Assist enhances posts on Professional and up. Its MCP server connects to ChatGPT; Sprout’s help center says it currently provides TikTok data only and doesn’t create posts.',
            'tidlly has its own agent inside the app, which writes and schedules posts in your language, and an MCP server that Claude, ChatGPT, Cursor and other MCP clients use to list your channels and schedule posts.',
          ],
        },
        {
          title: 'Moving from Sprout Social',
          body: [
            'There’s no importer for Sprout Social. Connect each network to tidlly with its own sign-in, then schedule your upcoming posts again, or paste them into a chat with the AI agent and ask it to schedule them.',
          ],
        },
      ],
      faq: [
        { title: 'Is tidlly cheaper than Sprout Social?', content: 'At the sizes in the table above, yes. Sprout Social charges per seat: ${entryPerUser} a seat a month billed monthly on Essentials, which connects up to 5 social profiles, and ${teamPerUser} a seat on Professional. Each tidlly plan has one price for the channels and people it includes.' },
        { title: 'Does Sprout Social support Arabic?', content: 'Its AI translation supports Arabic, but its help center lists English, Spanish, French, Italian and Brazilian Portuguese as the app’s languages. We haven’t tested Sprout’s editor with Arabic for this page.' },
        { title: 'Can Claude or ChatGPT schedule posts in Sprout Social?', content: 'Sprout’s help center says its ChatGPT connection provides TikTok data only and doesn’t create posts, and that Sprout hasn’t built support for Claude. tidlly’s MCP server lets Claude, ChatGPT and Cursor schedule posts, on every plan.' },
        { title: 'Does tidlly have a free plan?', content: '{ourFreeAnswer}' },
      ],
    },
    metricool: {
      title: 'Metricool alternative with Arabic support: tidlly vs Metricool',
      description: 'Metricool prices by brand, tidlly by plan. Prices at 5, 15 and 40 channels, Arabic and right-to-left writing, AI agents and MCP, and when Metricool is the better pick.',
      h1: 'tidlly vs Metricool',
      intro: 'Both schedule posts across your networks, both have a free plan, and both connect to Claude and ChatGPT through MCP. The differences are how each counts what you pay for, what each offers in Arabic, and what the AI does inside the app.',
      blurb: 'Per-brand pricing against flat plans, Arabic writing and AI agents.',
      glance: { free: 'Yes, 1 brand', arabic: 'No', mcp: 'Yes, on every plan', approvals: 'Advanced and up' },
      chooseThem: {
        title: 'Choose Metricool if',
        items: [
          'You manage ads too: each Metricool brand can hold an ad account next to its social profiles.',
          'You need approval workflows: Metricool’s Advanced plan lets clients approve posts from an email link, and tidlly has no approvals yet.',
          'You post for one brand, a few times a month, and not to LinkedIn or X: Metricool’s free plan covers one brand and 20 posts a month.',
        ],
      },
      chooseUs: {
        title: 'Choose tidlly if',
        items: [
          'You write in Arabic: Metricool’s help center lists eleven languages for its app and Arabic isn’t one, while tidlly runs fully in Arabic and writes right to left.',
          'You want AI that does the work inside the scheduler: tidlly’s agent writes and schedules posts in your language, besides the MCP server.',
          'You work as a team on a small budget: Metricool’s team members start on Advanced, at ${teamPrice} a month; the table below shows what tidlly costs for a team of 5.',
        ],
      },
      compare: {
        title: 'Side by side',
        sub: 'What each one offers, from tidlly’s product and Metricool’s pricing page, product pages and help center.',
        head: ['', 'tidlly', 'Metricool'],
        rows: [
          ['How you pay', 'One price per plan, for the channels and people it includes', 'A price per tier of brands; each brand holds one profile per network'],
          ['Free plan', '{ourFree}', 'Yes: 1 brand and 20 posts a month, without LinkedIn and X'],
          ['Arabic and right-to-left writing', 'Right-to-left editing and previews, and a full Arabic interface', 'Arabic isn’t among its eleven interface languages; right-to-left writing isn’t mentioned'],
          ['AI in the app', 'An AI agent that writes and schedules posts', 'An AI assistant with 5 to 35 credits per brand a month, by plan'],
          ['AI tools you connect', 'An MCP server for Claude, ChatGPT, Cursor and other MCP clients, on every plan', 'An MCP server for Claude, ChatGPT, Cursor and others, on every plan'],
          ['Approval workflows', 'Not yet', 'On Advanced and Custom'],
        ],
        note: 'A row says only what each product states. Metricool’s side comes from its pricing page, product pages and help center on the date below.',
      },
      pricing: {
        title: 'What you pay at 5, 15 and 40 channels',
        sub: 'Billed monthly on both sides, in US dollars. Metricool charges by the number of brands, and a brand holds one profile on each network, so the brands you need are the most accounts you have on any one network. Team members start on Advanced.',
        sizes: ['5 channels, just you', '15 channels, a team of 5', '40 channels, any size of team'],
        note: 'Metricool’s free plan also covers one brand, so 5 channels on 5 different networks other than LinkedIn and X, for up to 20 posts a month. At 40 channels its price depends on how your accounts are spread: up to 15 brands stays at ${teamPrice} a month on Advanced, and more brands move to a higher tier. Each X account is an extra add-on.',
      },
      sections: [
        {
          title: 'Paying by brand',
          body: [
            'Metricool’s pricing page sells tiers of brands, and each brand holds one profile on each network. Five Instagram accounts are five brands, even with nothing else connected. Team members come with Advanced, so adding a teammate moves you from Starter to Advanced.',
            'A tidlly plan has one price for the channels and people it includes, whichever networks those channels are on.',
          ],
        },
        {
          title: 'Writing in Arabic and other right-to-left languages',
          body: [
            'Metricool’s help center lists eleven languages for its app, and Arabic isn’t among them. Its pricing page doesn’t mention writing right to left.',
            'tidlly runs fully in Arabic. When you type Arabic or another right-to-left language, the editor and the previews switch to right to left on their own, and the previews show the post the way each network will publish it.',
          ],
        },
        {
          title: 'AI tools',
          body: [
            'Metricool has an AI assistant with a monthly allowance of credits per brand, and an official MCP server that Claude, ChatGPT, Cursor and other tools connect to, on every plan including the free one.',
            'tidlly’s MCP server works the same way, on every plan. tidlly also has its own agent inside the app, which writes and schedules posts in your language, so you don’t need another AI tool to use it.',
          ],
        },
        {
          title: 'Moving from Metricool',
          body: [
            'There’s no importer for Metricool. Connect each network to tidlly with its own sign-in, then schedule your upcoming posts again, or paste them into a chat with the AI agent and ask it to schedule them.',
          ],
        },
      ],
      faq: [
        { title: 'Is tidlly cheaper than Metricool?', content: 'It depends on your size. For one brand on a few networks, Metricool’s free plan costs nothing, and Starter is ${entryPrice} a month for up to 5 brands. With a team, Metricool needs Advanced, from ${teamPrice} a month. Each tidlly plan has one price for the channels and people it includes; the table above compares them.' },
        { title: 'Does Metricool support Arabic?', content: 'Its help center lists eleven languages for the app, and Arabic isn’t one of them. We haven’t tested Metricool’s editor with Arabic posts for this page.' },
        { title: 'Can Claude or ChatGPT schedule posts with both?', content: 'Yes. Metricool and tidlly both have an MCP server that Claude, ChatGPT and Cursor connect to. tidlly also has its own agent inside the app.' },
        { title: 'Does tidlly have a free plan?', content: '{ourFreeAnswer}' },
      ],
    },
    later: {
      title: 'Later alternative with a free plan: tidlly vs Later',
      description: 'Later sells plans of social sets and users, tidlly one price per plan. Prices at 5, 15 and 40 channels, Arabic writing, AI tools, and when Later is the better pick.',
      h1: 'tidlly vs Later',
      intro: 'Both schedule posts across your networks and both help you write with AI. The differences are how each counts profiles and people, what each offers in Arabic, and whether you can start for free.',
      blurb: 'Social sets and per-user extras against flat plans, Arabic writing and AI.',
      glance: { free: 'No', arabic: 'No', mcp: 'Not mentioned', approvals: 'Growth and up' },
      chooseThem: {
        title: 'Choose Later if',
        items: [
          'You post to Snapchat: Later’s social sets include it.',
          'You need approval workflows: Later’s Growth and Scale plans have them, and tidlly has no approvals yet.',
          'You want a longer trial: Later’s is {trial} days, tidlly’s is 7.',
        ],
      },
      chooseUs: {
        title: 'Choose tidlly if',
        items: [
          'You want to start for free: Later’s pricing page lists no free plan, and tidlly’s needs no card.',
          'You write in Arabic: Later’s help center says its desktop app runs in English, Spanish, French and German, while tidlly runs fully in Arabic and writes right to left.',
          'You want AI that posts for you: tidlly’s agent writes and schedules posts, and its MCP server lets Claude, ChatGPT and Cursor schedule them.',
        ],
      },
      compare: {
        title: 'Side by side',
        sub: 'What each one offers, from tidlly’s product and Later’s pricing page, product pages and help center.',
        head: ['', 'tidlly', 'Later'],
        rows: [
          ['How you pay', 'One price per plan, for the channels and people it includes', 'Plans with set numbers of social sets and users; Growth and Scale sell extra sets and users'],
          ['Free plan', '{ourFree}', 'None listed'],
          ['Free trial', '7 days', '{trial} days'],
          ['Arabic and right-to-left writing', 'Right-to-left editing and previews, and a full Arabic interface', 'Desktop app in English, Spanish, French and German; right-to-left writing isn’t mentioned'],
          ['AI in the app', 'An AI agent that writes and schedules posts', 'Caption Writer and Ideas, with 5 to 100 AI credits a month, by plan'],
          ['AI tools you connect', 'An MCP server for Claude, ChatGPT, Cursor and other MCP clients, on every plan', 'Not mentioned on the pages we read'],
          ['Approval workflows', 'Not yet', 'On Growth and Scale'],
        ],
        note: 'A row says only what each product states. Later’s side comes from its pricing page, product pages and help center on the date below.',
      },
      pricing: {
        title: 'What you pay at 5, 15 and 40 channels',
        sub: 'Billed monthly on both sides, in US dollars. A Later social set is one profile on each network it supports, so the sets you need are the most accounts you have on one network. Later’s figures assume your channels are spread across networks.',
        sizes: ['5 channels, just you', '15 channels, a team of 5', '40 channels, any size of team'],
        note: 'Later’s figure at 15 channels is Growth with three extra users, for a team of 5. At 40 channels it depends on how your accounts are spread and how many people use it, since Later charges for each extra social set and each extra user.',
      },
      sections: [
        {
          title: 'Social sets and extra users',
          body: [
            'Later’s plans come with a set number of social sets, each one profile on each network Later supports, and a set number of users. On Growth and Scale you buy extra sets and extra users month by month; on Starter you can’t add either.',
            'A tidlly plan has one price for the channels and people it includes, whichever networks those channels are on.',
          ],
        },
        {
          title: 'Writing in Arabic and other right-to-left languages',
          body: [
            'Later’s help center says its desktop app is available in English, Spanish, French and German, and its mobile apps in English. Its pricing page doesn’t mention writing right to left.',
            'tidlly runs fully in Arabic. When you type Arabic or another right-to-left language, the editor and the previews switch to right to left on their own, and the previews show the post the way each network will publish it.',
          ],
        },
        {
          title: 'AI tools',
          body: [
            'Later lists Caption Writer and Ideas, which use a monthly allowance of AI credits. The pricing, AI and integrations pages we read don’t mention MCP, Claude or ChatGPT.',
            'tidlly has its own agent inside the app, which writes and schedules posts in your language, and an MCP server that Claude, ChatGPT, Cursor and other MCP clients use to list your channels and schedule posts.',
          ],
        },
        {
          title: 'Moving from Later',
          body: [
            'There’s no importer for Later. Connect each network to tidlly with its own sign-in, then schedule your upcoming posts again, or paste them into a chat with the AI agent and ask it to schedule them.',
          ],
        },
      ],
      faq: [
        { title: 'Is tidlly cheaper than Later?', content: 'At the sizes in the table above, yes. Later Starter is ${entryPrice} a month for one user and one social set, and a team of 5 on Growth is ${teamPrice} a month with the extra users. Each tidlly plan has one price for the channels and people it includes, and there’s a free plan.' },
        { title: 'Does Later have a free plan?', content: 'Its pricing page lists none. It has a {trial}-day trial.' },
        { title: 'Does Later support Arabic?', content: 'Its help center says the desktop app runs in English, Spanish, French and German, and the mobile apps in English. We haven’t tested Later’s editor with Arabic for this page.' },
        { title: 'Does tidlly have a free plan?', content: '{ourFreeAnswer}' },
      ],
    },
    agorapulse: {
      title: 'Agorapulse alternative with flat plans: tidlly vs Agorapulse',
      description: 'Agorapulse charges per user, tidlly per plan. Prices at 5, 15 and 40 channels, Arabic writing, Claude and ChatGPT, approvals, and when Agorapulse is the better pick.',
      h1: 'tidlly vs Agorapulse',
      intro: 'Both schedule posts across your networks, both have a free plan, and both connect to Claude and ChatGPT. The differences are how you pay for each person and each profile, what each offers in Arabic, and what the AI can do on its own.',
      blurb: 'Per-user pricing against flat plans, Arabic writing and AI assistants.',
      glance: { free: 'Yes, 10 scheduled posts at a time', arabic: 'No', mcp: 'Yes; posts wait in Agorapulse', approvals: 'Professional and up' },
      chooseThem: {
        title: 'Choose Agorapulse if',
        items: [
          'You need a shared inbox, listening and approval workflows for a team: Agorapulse’s Professional plan and up have approvals, and tidlly has none yet.',
          'You want a longer trial: Agorapulse’s is {trial} days with no card, tidlly’s is 7.',
          'You want posts written in Claude, ChatGPT or Copilot to go through your approvals first: Agorapulse’s MCP connector puts them in Agorapulse instead of publishing.',
        ],
      },
      chooseUs: {
        title: 'Choose tidlly if',
        items: [
          'Your team is growing: Agorapulse Standard is ${entryPerUser} a user a month, billed monthly, while each tidlly plan has one price for the people it includes.',
          'You write in Arabic: Agorapulse’s help center lists English, French, Spanish and German for its app, while tidlly runs fully in Arabic and writes right to left.',
          'You run many channels: an Agorapulse plan includes 10 social profiles, and each one above that is ${extraChannel} a month, billed monthly.',
        ],
      },
      compare: {
        title: 'Side by side',
        sub: 'What each one offers, from tidlly’s product and Agorapulse’s pricing page, MCP page and help center.',
        head: ['', 'tidlly', 'Agorapulse'],
        rows: [
          ['How you pay', 'One price per plan, for the channels and people it includes', 'A price per user; each plan includes 10 social profiles, and more cost extra'],
          ['Free plan', '{ourFree}', 'Yes, after the trial; it schedules up to 10 posts at a time'],
          ['Free trial', '7 days', '{trial} days, no card needed'],
          ['Arabic and right-to-left writing', 'Right-to-left editing and previews, and a full Arabic interface', 'App in English, French, Spanish and German; right-to-left writing isn’t mentioned'],
          ['AI in the app', 'An AI agent that writes and schedules posts', 'An AI Writing Assistant, AI alt text and AI report summaries'],
          ['AI tools you connect', 'An MCP server for Claude, ChatGPT, Cursor and other MCP clients, on every plan', 'An MCP connector for Claude, ChatGPT and Copilot, free for all users; posts land in Agorapulse, with no publish-now action'],
          ['Approval workflows', 'Not yet', 'On Professional and up; multi-step on Custom'],
        ],
        note: 'A row says only what each product states. Agorapulse’s side comes from its pricing page, MCP page and help center on the date below.',
      },
      pricing: {
        title: 'What you pay at 5, 15 and 40 channels',
        sub: 'Billed monthly on both sides, in US dollars. Agorapulse charges per user, and each plan includes 10 social profiles; each profile above that is ${extraChannel} a month, billed monthly.',
        sizes: ['5 channels, just you', '15 channels, a team of 5', '40 channels, any size of team'],
        note: 'Agorapulse’s figure at 15 channels is Standard for 5 users plus 5 extra profiles. At 40 channels it depends on how many people use it: Standard is ${entryPerUser} a user a month plus ${extraChannel} for each profile above 10, and Custom, with unlimited profiles, is priced on request.',
      },
      sections: [
        {
          title: 'Paying per user and per profile',
          body: [
            'Agorapulse’s pricing page sells every plan per user, and each plan includes 10 social profiles. Above that, each extra profile is ${extraChannel} a month billed monthly, and X is a separate add-on priced on request.',
            'A tidlly plan has one price for the channels and people it includes, so adding a teammate or a channel doesn’t change the bill until you need the next plan.',
          ],
        },
        {
          title: 'Writing in Arabic and other right-to-left languages',
          body: [
            'Agorapulse’s help center says the app is available in English, French, Spanish and German. It translates incoming messages in the inbox, and its AI Writing Assistant can translate a post, but its pages don’t mention writing right to left.',
            'tidlly runs fully in Arabic. When you type Arabic or another right-to-left language, the editor and the previews switch to right to left on their own, and the previews show the post the way each network will publish it.',
          ],
        },
        {
          title: 'AI tools',
          body: [
            'Agorapulse’s plans include an AI Writing Assistant, AI alt text and AI summaries in reports. Its MCP connector, free for all users, links Agorapulse to Claude, ChatGPT and Copilot; posts it creates land in Agorapulse and follow your approval workflow, since there’s no publish-now action.',
            'tidlly has its own agent inside the app, which writes and schedules posts in your language, and an MCP server that Claude, ChatGPT, Cursor and other MCP clients use to list your channels and schedule posts.',
          ],
        },
        {
          title: 'Moving from Agorapulse',
          body: [
            'There’s no importer for Agorapulse. Connect each network to tidlly with its own sign-in, then schedule your upcoming posts again, or paste them into a chat with the AI agent and ask it to schedule them.',
          ],
        },
      ],
      faq: [
        { title: 'Is tidlly cheaper than Agorapulse?', content: 'At the sizes in the table above, yes. Agorapulse Standard is ${entryPerUser} a user a month billed monthly, with 10 social profiles, and ${extraChannel} a month for each extra profile. Each tidlly plan has one price for the channels and people it includes.' },
        { title: 'Does Agorapulse have a free plan?', content: 'Its pricing page says you can keep using the free plan after the {trial}-day trial, and its help center says the free plan schedules up to 10 posts at a time.' },
        { title: 'Does Agorapulse support Arabic?', content: 'Its help center lists English, French, Spanish and German as the app’s languages. We haven’t tested Agorapulse’s editor with Arabic for this page.' },
        { title: 'Can Claude or ChatGPT post through Agorapulse?', content: 'Agorapulse’s MCP connector lets Claude, ChatGPT and Copilot create posts in Agorapulse, where they follow your approval workflow; it has no publish-now action. tidlly’s MCP server lets Claude, ChatGPT and Cursor schedule posts, on every plan.' },
        { title: 'Does tidlly have a free plan?', content: '{ourFreeAnswer}' },
      ],
    },
    publer: {
      title: 'Publer alternative with Arabic support: tidlly vs Publer',
      description: 'Publer prices each account and member, tidlly each plan. Prices at 5, 15 and 40 channels, Arabic writing, AI and MCP, and when Publer is the better pick.',
      h1: 'tidlly vs Publer',
      intro: 'Both schedule posts across your networks, both have a free plan, and both connect to Claude and ChatGPT. The differences are how each counts what you pay for, what each offers in Arabic, and which plan the AI tools need.',
      blurb: 'Per-account pricing against flat plans, Arabic writing and AI tools.',
      glance: { free: 'Yes, {freeChannels} accounts', arabic: 'No', mcp: 'Business plan and up', approvals: 'Professional and up' },
      chooseThem: {
        title: 'Choose Publer if',
        items: [
          'You need approval workflows, for your team or your clients: Publer’s Professional plan has them, and tidlly has none yet.',
          'You post to only a couple of accounts on your own: Publer prices each account, so a small setup costs little.',
          'You want a longer trial: Publer’s Business plan has 14 days, and tidlly’s trial is 7.',
        ],
      },
      chooseUs: {
        title: 'Choose tidlly if',
        items: [
          'You write in Arabic: Publer’s help center lists English, French, German, Italian, Albanian and Spanish for its app, while tidlly runs fully in Arabic and writes right to left.',
          'You want Claude or ChatGPT on any plan: Publer’s MCP server and API come with Business and Enterprise, while tidlly’s MCP server is on every plan.',
          'Your team is growing: Publer charges for each account and each extra member, while each tidlly plan has one price for the channels and people it includes.',
        ],
      },
      compare: {
        title: 'Side by side',
        sub: 'What each one offers, from tidlly’s product and Publer’s plans page, product pages and help center.',
        head: ['', 'tidlly', 'Publer'],
        rows: [
          ['How you pay', 'One price per plan, for the channels and people it includes', 'A price for each social account and each extra member; every 10th one is free'],
          ['Free plan', '{ourFree}', 'Yes: {freeChannels} accounts (not X), {freePosts} scheduled posts each, one user'],
          ['Free trial', '7 days', '{trial} days on Professional, 14 on Business'],
          ['Arabic and right-to-left writing', 'Right-to-left editing and previews, and a full Arabic interface', 'App in English, French, German, Italian, Albanian and Spanish; its AI writes in over 80 languages; right-to-left writing isn’t mentioned'],
          ['AI in the app', 'An AI agent that writes and schedules posts', 'AI Assist for captions, replies, hashtags and images; unlimited on Business and up'],
          ['AI tools you connect', 'An MCP server for Claude, ChatGPT, Cursor and other MCP clients, on every plan', 'An MCP server for ChatGPT, Claude and other AI tools, on Business and Enterprise'],
          ['Approval workflows', 'Not yet', 'On Professional and up'],
        ],
        note: 'A row says only what each product states. Publer’s side comes from its plans page, product pages and help center on the date below.',
      },
      pricing: {
        title: 'What you pay at 5, 15 and 40 channels',
        sub: 'Billed monthly on both sides, in US dollars. Publer’s figures are the totals its plans page calculator shows for Professional, with the owner included and every 10th account and member free.',
        sizes: ['5 channels, just you', '15 channels, a team of 5', '40 channels, any size of team'],
        note: 'Publer’s figure at 15 channels includes 4 extra members, for a team of 5. At 40 channels its price depends on how many members you add, since each one costs extra. Its MCP server and API need Business, from ${teamPrice} a month for 5 accounts.',
      },
      sections: [
        {
          title: 'Paying per account and per member',
          body: [
            'Publer’s plans page prices Professional and Business by the number of social accounts and additional members, with the owner included and every 10th account or member free. Each account or teammate you add raises the bill.',
            'A tidlly plan has one price for the channels and people it includes, so adding a teammate or a channel doesn’t change the bill until you need the next plan.',
          ],
        },
        {
          title: 'Writing in Arabic and other right-to-left languages',
          body: [
            'Publer’s help center lists English, French, German, Italian, Albanian and Spanish as the app’s languages, and its AI Assist writes in more than 80 languages. Its plans page doesn’t mention writing right to left.',
            'tidlly runs fully in Arabic. When you type Arabic or another right-to-left language, the editor and the previews switch to right to left on their own, and the previews show the post the way each network will publish it.',
          ],
        },
        {
          title: 'AI tools',
          body: [
            'Publer’s AI Assist writes captions, replies and hashtags and creates images; other plans get credits to try it, and unlimited use comes with Business. Its MCP server, for ChatGPT, Claude and other AI tools, and its API are on Business and Enterprise.',
            'tidlly has its own agent inside the app, which writes and schedules posts in your language, and an MCP server that Claude, ChatGPT, Cursor and other MCP clients use to list your channels and schedule posts, on every plan.',
          ],
        },
        {
          title: 'Moving from Publer',
          body: [
            'There’s no importer for Publer. Connect each network to tidlly with its own sign-in, then schedule your upcoming posts again, or paste them into a chat with the AI agent and ask it to schedule them.',
          ],
        },
      ],
      faq: [
        { title: 'Is tidlly cheaper than Publer?', content: 'At the sizes in the table above, yes. Publer Professional is ${entryPrice} a month for 5 accounts and one person, billed monthly, and the price rises with each account and member. Each tidlly plan has one price for the channels and people it includes.' },
        { title: 'Does Publer support Arabic?', content: 'Its AI Assist writes in more than 80 languages, but its help center lists English, French, German, Italian, Albanian and Spanish as the app’s languages. We haven’t tested Publer’s editor with Arabic for this page.' },
        { title: 'Can Claude or ChatGPT work with Publer?', content: 'Publer’s MCP server connects ChatGPT, Claude and other AI tools on its Business and Enterprise plans. tidlly’s MCP server lets Claude, ChatGPT and Cursor schedule posts, on every plan.' },
        { title: 'Does tidlly have a free plan?', content: '{ourFreeAnswer}' },
      ],
    },
    planable: {
      title: 'Planable alternative with Arabic support: tidlly vs Planable',
      description: 'Planable prices each workspace, tidlly each plan. Prices at 5, 15 and 40 channels, Arabic writing, approvals and MCP, and when Planable is the better pick.',
      h1: 'tidlly vs Planable',
      intro: 'Both schedule posts across your networks and both connect to Claude and ChatGPT. Planable is built around reviewing and approving posts as a team; tidlly around writing and scheduling in Arabic and English with an AI agent. The other differences are how you pay and how you try each one.',
      blurb: 'Per-workspace pricing and approvals against flat plans, Arabic writing and an AI agent.',
      glance: { free: 'No permanent free plan', trial: '50 posts, no time limit', arabic: 'No', mcp: 'Yes', approvals: 'Every plan; required on Pro' },
      chooseThem: {
        title: 'Choose Planable if',
        items: [
          'Approvals are the center of your work: Planable has them on every plan, required approvals on Pro and up to 10 levels on Enterprise, and tidlly has none yet.',
          'You want to try it at your own pace: Planable’s trial is your first 50 posts, with no time limit and no card.',
          'Many people review your posts: every Planable plan has unlimited users.',
        ],
      },
      chooseUs: {
        title: 'Choose tidlly if',
        items: [
          'You write in Arabic: Planable’s help center says its interface is English only, while tidlly runs fully in Arabic and writes right to left.',
          'You run many channels: a Planable Pro workspace holds 10 social pages, at ${teamPlan} a month each, while a tidlly plan has one price for all the channels it includes.',
          'You want AI that does the work inside the scheduler: tidlly’s agent writes and schedules posts in your language, besides the MCP server.',
        ],
      },
      compare: {
        title: 'Side by side',
        sub: 'What each one offers, from tidlly’s product and Planable’s pricing page, product pages and help center.',
        head: ['', 'tidlly', 'Planable'],
        rows: [
          ['How you pay', 'One price per plan, for the channels and people it includes', 'A price per workspace: Basic holds 4 social pages and Pro 10; users are unlimited'],
          ['Free plan', '{ourFree}', 'No permanent free plan, by its pricing page'],
          ['Free trial', '7 days', 'Your first 50 posts, with no time limit and no card'],
          ['Arabic and right-to-left writing', 'Right-to-left editing and previews, and a full Arabic interface', 'An English-only interface, with posts in any language; right-to-left writing isn’t mentioned'],
          ['AI in the app', 'An AI agent that writes and schedules posts', 'Planable AI for captions, hashtags, ideas, rewrites and alt text, on every plan'],
          ['AI tools you connect', 'An MCP server for Claude, ChatGPT, Cursor and other MCP clients, on every plan', 'An MCP server for Claude, ChatGPT, Gemini, Cursor and others, which creates drafts for your team to review'],
          ['Approval workflows', 'Not yet', 'On every plan; required approvals on Pro; up to 10 levels on Enterprise'],
        ],
        note: 'A row says only what each product states. Planable’s side comes from its pricing page, product pages and help center on the date below.',
      },
      pricing: {
        title: 'What you pay at 5, 15 and 40 channels',
        sub: 'Billed monthly on both sides, in US dollars. Planable charges per workspace, and a Pro workspace holds 10 social pages, so 15 channels take two workspaces and 40 take four. Users are unlimited.',
        sizes: ['5 channels, just you', '15 channels, a team of 5', '40 channels, any size of team'],
        note: 'Planable’s figures are Pro, at ${teamPlan} a workspace a month; Basic is ${entryPlan} a workspace for 4 pages. Enterprise holds more pages in one workspace and is priced on request.',
      },
      sections: [
        {
          title: 'Paying per workspace',
          body: [
            'Planable’s pricing page sells each workspace: Basic holds 4 social pages and Pro 10, and every plan has unlimited users. More channels than a workspace holds means another workspace.',
            'A tidlly plan has one price for the channels and people it includes, whichever networks those channels are on.',
          ],
        },
        {
          title: 'Writing in Arabic and other right-to-left languages',
          body: [
            'Planable’s help center says its interface is English only, though your posts can be in any language. Its pages don’t mention writing right to left.',
            'tidlly runs fully in Arabic. When you type Arabic or another right-to-left language, the editor and the previews switch to right to left on their own, and the previews show the post the way each network will publish it.',
          ],
        },
        {
          title: 'Approvals and AI',
          body: [
            'Planable is built around approvals: a post can skip them, be optionally approved, need approval on Pro, or go through up to 10 levels on Enterprise. Planable AI writes captions, hashtags and ideas on every plan, and its MCP server lets Claude, ChatGPT and other AI tools create drafts for your team to review.',
            'tidlly has no approval workflows yet. Its own agent writes and schedules posts in your language, and its MCP server lets Claude, ChatGPT, Cursor and other MCP clients list your channels and schedule posts.',
          ],
        },
        {
          title: 'Moving from Planable',
          body: [
            'There’s no importer for Planable. Connect each network to tidlly with its own sign-in, then schedule your upcoming posts again, or paste them into a chat with the AI agent and ask it to schedule them.',
          ],
        },
      ],
      faq: [
        { title: 'Is tidlly cheaper than Planable?', content: 'At the sizes in the table above, yes. Planable Pro is ${teamPlan} a workspace a month, billed monthly, and a workspace holds 10 social pages, so more channels mean more workspaces. Each tidlly plan has one price for the channels and people it includes.' },
        { title: 'Does Planable have a free plan?', content: 'Its pricing page says it has no permanent free plan. Its trial covers your first 50 posts, with no time limit and no card.' },
        { title: 'Does Planable support Arabic?', content: 'Its help center says the interface is English only, though posts can be in any language. We haven’t tested Planable’s editor with Arabic for this page.' },
        { title: 'Does tidlly have a free plan?', content: '{ourFreeAnswer}' },
      ],
    },
    'post-araby': {
      title: 'Post Araby alternative: tidlly vs Post Araby',
      description: 'Two Arabic schedulers with MCP side by side: prices at 5, 15 and 40 channels, team size, free plan, AI and approvals, and when Post Araby is the better pick.',
      h1: 'tidlly vs Post Araby',
      intro: 'Both are built for Arabic: a right-to-left interface, Arabic AI writing and an MCP server for Claude and ChatGPT on every plan. The differences are what each plan includes and costs, where each one publishes, and how each handles reviews.',
      blurb: 'Two Arabic schedulers: plan sizes, prices, networks and approvals.',
      glance: { free: 'Unclear; its pages disagree', arabic: 'Yes, right to left', mcp: 'Yes, on every plan', approvals: 'A client review link' },
      chooseThem: {
        title: 'Choose Post Araby if',
        items: [
          'You publish to WhatsApp Status, Viber or Discord: Post Araby publishes there as well as to social networks.',
          'You want AI that writes in a dialect: Post Araby’s AI writer writes in Gulf and Egyptian Arabic as well as Modern Standard Arabic and English.',
          'Your clients approve posts: Post Araby makes a private review link where a client approves each post or returns it with a comment, and tidlly has no approvals yet.',
        ],
      },
      chooseUs: {
        title: 'Choose tidlly if',
        items: [
          'You want to pay less as you grow: at every size in the table below tidlly costs less, and Post Araby’s largest plan, ${teamPlan} a month, stops at 15 channels.',
          'Your team is more than a few people: Post Araby’s plans include up to 3 team members besides the owner, and more are bought in the app at prices its pages don’t state.',
          'You want to start for free: Post Araby’s pricing page shows a 7-day trial, and tidlly’s free plan needs no card.',
        ],
      },
      compare: {
        title: 'Side by side',
        sub: 'What each one offers, from tidlly’s product and Post Araby’s pricing page, homepage and help pages.',
        head: ['', 'tidlly', 'Post Araby'],
        rows: [
          ['How you pay', 'One price per plan, for the channels and people it includes', 'One price per plan: from ${entryPlan} a month for 3 channels to ${teamPlan} for 15, with set team members'],
          ['Free plan', '{ourFree}', 'Its homepage mentions a free plan; its pricing page shows a trial'],
          ['Free trial', '7 days', '{trial} days, no card needed'],
          ['Arabic and right-to-left writing', 'Right-to-left editing and previews, and a full Arabic interface', 'A full right-to-left Arabic interface'],
          ['AI in the app', 'An AI agent that writes and schedules posts', 'An AI writer in Gulf, Egyptian and Modern Standard Arabic and English, with a monthly quota by plan, and an AI content plan'],
          ['AI tools you connect', 'An MCP server for Claude, ChatGPT, Cursor and other MCP clients, on every plan', 'An MCP server for ChatGPT, Claude, Gemini, Cursor and others, on every plan'],
          ['Approval workflows', 'Not yet', 'A private review link where a client approves or returns each post'],
        ],
        note: 'A row says only what each product states. Post Araby’s side comes from its pricing page, homepage and help pages on the date below.',
      },
      pricing: {
        title: 'What you pay at 5, 15 and 40 channels',
        sub: 'Billed monthly on both sides, in US dollars, the prices Post Araby shows outside Egypt. Each Post Araby plan includes set channels and team members: PRO has 6 channels and 2 team members, Enterprise 15 channels and 3, besides the owner.',
        sizes: ['5 channels, just you', '15 channels, a team of 5', '40 channels, any size of team'],
        note: 'Post Araby’s Enterprise plan, ${teamPlan} a month, covers 15 channels but 3 team members besides the owner. Extra members and channels are bought in the app at prices its pages don’t state, so the table can’t price a team of 5 or 40 channels. Inside Egypt its plans are priced in Egyptian pounds.',
      },
      sections: [
        {
          title: 'Two Arabic schedulers',
          body: [
            'Post Araby and tidlly both run in Arabic from right to left, write posts in Arabic with AI, and connect to Claude and ChatGPT through an MCP server on every plan.',
            'Where they differ is in the plans: what each includes, what it costs, and what you can add.',
          ],
        },
        {
          title: 'What each plan includes',
          body: [
            'Post Araby’s plans include 3, 6 or 15 channels and 1, 2 or 3 team members besides the owner, at one price per plan; more channels or members are bought from the subscription page in the app. Posts are unlimited, with a monthly cap on X.',
            'A tidlly plan has one price for the channels and people it includes; the table above shows which plan each size needs.',
          ],
        },
        {
          title: 'Where each one publishes, and reviews',
          body: [
            'Post Araby publishes to Facebook, Instagram, X, Threads, LinkedIn personal profiles, YouTube videos and Pinterest, and also to WhatsApp Status, Telegram, Viber and Discord channels and to blogs such as WordPress. Its pages say TikTok publishing is waiting for TikTok’s review. Clients can approve posts from a private review link.',
            'tidlly publishes to the networks on its channels page, and has no approval workflows yet.',
          ],
        },
        {
          title: 'Moving from Post Araby',
          body: [
            'There’s no importer for Post Araby. Connect each network to tidlly with its own sign-in, then schedule your upcoming posts again, or paste them into a chat with the AI agent and ask it to schedule them.',
          ],
        },
      ],
      faq: [
        { title: 'Is tidlly cheaper than Post Araby?', content: 'At the sizes in the table above, yes. Post Araby’s plans run from ${entryPlan} a month for 3 channels to ${teamPlan} a month for 15 channels and 3 team members besides the owner, billed monthly in US dollars. Each tidlly plan has one price for the channels and people it includes.' },
        { title: 'Do both support Arabic?', content: 'Yes. Both run in Arabic from right to left and write posts in Arabic with AI; Post Araby’s AI writer also writes in Gulf and Egyptian Arabic.' },
        { title: 'Does Post Araby have a free plan?', content: 'Its pages disagree: its homepage mentions a free plan, while its pricing page shows a {trial}-day trial with no card.' },
        { title: 'Does tidlly have a free plan?', content: '{ourFreeAnswer}' },
      ],
    },
    postilik: {
      title: 'Postilik alternative: tidlly vs Postilik',
      description: 'Two Arabic schedulers side by side: plans and prices, free plan and trial, AI, MCP and approvals, and when Postilik is the better pick.',
      h1: 'tidlly vs Postilik',
      intro: 'Both run in Arabic from right to left and write posts with AI. The differences are how each sizes its plans, whether you can try it first, and how each works with AI assistants.',
      blurb: 'Two Arabic schedulers: plans, trials and AI assistants.',
      glance: { free: 'No', arabic: 'Yes, right to left', mcp: 'Not mentioned', approvals: 'No' },
      chooseThem: {
        title: 'Choose Postilik if',
        items: [
          'You want AI that writes in a dialect: Postilik writes posts in Modern Standard Arabic, 9 dialects, French and English.',
          'You want the app in French: Postilik runs in Arabic, French and English.',
        ],
      },
      chooseUs: {
        title: 'Choose tidlly if',
        items: [
          'You want to try before you pay: Postilik’s FAQ says it has no free trial at the moment, and tidlly’s free plan needs no card.',
          'You want Claude or ChatGPT to schedule for you: Postilik’s pages don’t mention an MCP server, while tidlly’s is on every plan.',
          'You want an AI agent inside the scheduler: tidlly’s agent writes and schedules posts in your language.',
        ],
      },
      compare: {
        title: 'Side by side',
        sub: 'What each one offers, from tidlly’s product and Postilik’s pricing page, homepage and help pages.',
        head: ['', 'tidlly', 'Postilik'],
        rows: [
          ['How you pay', 'One price per plan, for the channels and people it includes', 'One price per plan, from ${entryPlan} to ${teamPlan} a month, sized by networks, “locations” and team members'],
          ['Free plan', '{ourFree}', 'None on its pricing page'],
          ['Free trial', '7 days', 'None at the moment, by its FAQ'],
          ['Arabic and right-to-left writing', 'Right-to-left editing and previews, and a full Arabic interface', 'A right-to-left Arabic interface, plus French and English'],
          ['AI in the app', 'An AI agent that writes and schedules posts', 'AI posts in Modern Standard Arabic, 9 dialects, French and English, with monthly quotas by plan'],
          ['AI tools you connect', 'An MCP server for Claude, ChatGPT, Cursor and other MCP clients, on every plan', 'Not mentioned on its pages'],
          ['Approval workflows', 'Not yet', 'Not yet, by its FAQ'],
        ],
        note: 'A row says only what each product states. Postilik’s side comes from its pricing page, homepage and help pages on the date below.',
      },
      pricing: {
        title: 'What you pay at 5, 15 and 40 channels',
        sub: 'Billed monthly on both sides, in US dollars. Postilik’s pricing page sizes its plans by networks, “locations” and team members rather than accounts, so the table can’t say which plan covers these sizes.',
        sizes: ['5 channels, just you', '15 channels, a team of 5', '40 channels, any size of team'],
        note: 'Postilik’s plans are Essential at ${entryPlan} a month, Growth, and Group at ${teamPlan}, billed monthly; a team of 5 needs Group, the only plan with more than one team member besides the owner. Extra profiles are an add-on.',
      },
      sections: [
        {
          title: 'Two Arabic schedulers',
          body: [
            'Postilik and tidlly both run in Arabic from right to left and write posts in Arabic with AI. Postilik also runs in French, and its AI writes in 9 dialects.',
            'tidlly also writes and previews in English, and its agent schedules the posts it writes.',
          ],
        },
        {
          title: 'Plans and trials',
          body: [
            'Postilik’s plans have one price each and are sized by networks, “locations” and team members. Its FAQ says there’s no free trial at the moment, and you add a card when you sign up.',
            'A tidlly plan has one price for the channels and people it includes, and the table above shows which plan each size needs.',
          ],
        },
        {
          title: 'AI assistants',
          body: [
            'Postilik’s pages don’t mention an MCP server or a way for Claude or ChatGPT to work with it.',
            'tidlly’s MCP server lets Claude, ChatGPT, Cursor and other MCP clients list your channels and schedule posts, on every plan.',
          ],
        },
        {
          title: 'Moving from Postilik',
          body: [
            'There’s no importer for Postilik. Connect each network to tidlly with its own sign-in, then schedule your upcoming posts again, or paste them into a chat with the AI agent and ask it to schedule them.',
          ],
        },
      ],
      faq: [
        { title: 'Is tidlly cheaper than Postilik?', content: 'It depends on what a Postilik plan covers for you: its plans run from ${entryPlan} to ${teamPlan} a month, billed monthly, but its pricing page sizes them by networks and “locations” rather than accounts. The table above shows tidlly’s plan for each size.' },
        { title: 'Does Postilik have a free trial?', content: 'Its FAQ says not at the moment.' },
        { title: 'Does Postilik support Arabic?', content: 'Yes: its interface runs in Arabic from right to left, as well as in French and English.' },
        { title: 'Does tidlly have a free plan?', content: '{ourFreeAnswer}' },
      ],
    },
    socialpilot: {
      title: 'SocialPilot alternative with Arabic support: tidlly vs SocialPilot',
      description: 'SocialPilot sells plans of set accounts and users, tidlly one price per plan. Prices at 5, 15 and 40 channels, Arabic writing, AI and MCP, and when SocialPilot is the better pick.',
      h1: 'tidlly vs SocialPilot',
      intro: 'Both schedule posts across your networks and both let Claude and ChatGPT work with them through an MCP server on every plan. The differences are what each plan includes, what each says about Arabic, and whether you can start for free.',
      blurb: 'Plans with set accounts and users against flat plans, Arabic writing and AI tools.',
      glance: { free: 'No', arabic: 'Not mentioned', mcp: 'Yes, on every plan', approvals: 'Standard and up' },
      chooseThem: {
        title: 'Choose SocialPilot if',
        items: [
          'You need approval workflows, including approvals by clients: SocialPilot’s Standard plan and up have them, and tidlly has none yet.',
          'You want a longer trial: SocialPilot’s is {trial} days with no card, tidlly’s is 7.',
          'You want Claude or ChatGPT to publish right away: SocialPilot’s MCP server publishes a post when you ask it to, on every plan.',
        ],
      },
      chooseUs: {
        title: 'Choose tidlly if',
        items: [
          'You want to start for free: SocialPilot’s help center says it has no free plan, and tidlly’s needs no card.',
          'You write in Arabic: SocialPilot’s pages don’t mention Arabic or right-to-left writing, and its AI Pilot lists ten languages without Arabic, while tidlly runs fully in Arabic and writes right to left.',
          'You want AI that does the work inside the scheduler: tidlly’s agent writes and schedules posts in your language, besides the MCP server.',
        ],
      },
      compare: {
        title: 'Side by side',
        sub: 'What each one offers, from tidlly’s product and SocialPilot’s plans page, product pages and help center.',
        head: ['', 'tidlly', 'SocialPilot'],
        rows: [
          ['How you pay', 'One price per plan, for the channels and people it includes', 'One price per plan with set accounts and users, from ${entryPlan} a month for 7 accounts and 1 user; extra accounts and users cost more'],
          ['Free plan', '{ourFree}', 'None, by its help center'],
          ['Free trial', '7 days', '{trial} days, no card needed'],
          ['Arabic and right-to-left writing', 'Right-to-left editing and previews, and a full Arabic interface', 'Not mentioned on its pages; its AI Pilot lists ten languages, without Arabic'],
          ['AI in the app', 'An AI agent that writes and schedules posts', 'AI Pilot rephrases, shortens, expands and translates posts, with monthly credits by plan'],
          ['AI tools you connect', 'An MCP server for Claude, ChatGPT, Cursor and other MCP clients, on every plan', 'An MCP server for Claude, ChatGPT, Cursor and others, on every plan; it can create, schedule and publish posts'],
          ['Approval workflows', 'Not yet', 'On Standard and up; client approvals on Premium and up'],
        ],
        note: 'A row says only what each product states. SocialPilot’s side comes from its plans page, product pages and help center on the date below.',
      },
      pricing: {
        title: 'What you pay at 5, 15 and 40 channels',
        sub: 'Billed monthly on both sides, in US dollars. SocialPilot’s plans include set accounts and users: Essentials 7 accounts and 1 user, Standard 15 and 3, Ultimate 50 and unlimited users. Extra accounts are ${extraChannel} each a month.',
        sizes: ['5 channels, just you', '15 channels, a team of 5', '40 channels, any size of team'],
        note: 'SocialPilot’s figure at 15 channels is Standard with 2 extra users, for a team of 5; at 40 channels it’s Ultimate, the plan with unlimited users. SocialPilot is testing its pricing, and some visitors see other plans; these figures are from its main plans page.',
      },
      sections: [
        {
          title: 'What each plan includes',
          body: [
            'SocialPilot’s plans have one price each, with a set number of social accounts and users: 7 and 1 on Essentials, 15 and 3 on Standard, 25 and 6 on Premium, and 50 with unlimited users on Ultimate. Extra accounts are ${extraChannel} each a month, and Standard and Premium can add users.',
            'A tidlly plan has one price for the channels and people it includes; the table above shows which plan each size needs.',
          ],
        },
        {
          title: 'Writing in Arabic and other right-to-left languages',
          body: [
            'SocialPilot’s pages don’t mention Arabic, right-to-left writing or the languages its interface comes in, and its AI Pilot lists ten languages that don’t include Arabic.',
            'tidlly runs fully in Arabic. When you type Arabic or another right-to-left language, the editor and the previews switch to right to left on their own, and the previews show the post the way each network will publish it.',
          ],
        },
        {
          title: 'AI tools',
          body: [
            'SocialPilot’s AI Pilot rephrases, shortens, expands and translates posts with monthly credits, and its MCP server, on every plan, lets Claude, ChatGPT, Cursor and other tools create, schedule and publish posts.',
            'tidlly has its own agent inside the app, which writes and schedules posts in your language, and an MCP server that Claude, ChatGPT, Cursor and other MCP clients use to list your channels and schedule posts, on every plan.',
          ],
        },
        {
          title: 'Moving from SocialPilot',
          body: [
            'There’s no importer for SocialPilot. Connect each network to tidlly with its own sign-in, then schedule your upcoming posts again, or paste them into a chat with the AI agent and ask it to schedule them.',
          ],
        },
      ],
      faq: [
        { title: 'Is tidlly cheaper than SocialPilot?', content: 'At the sizes in the table above, yes. SocialPilot Essentials is ${entryPlan} a month for 7 accounts and one user, billed monthly, and a team of 5 needs Standard with extra users. Each tidlly plan has one price for the channels and people it includes.' },
        { title: 'Does SocialPilot have a free plan?', content: 'Its help center says it doesn’t. It has a {trial}-day trial with no card.' },
        { title: 'Does SocialPilot support Arabic?', content: 'Its pages don’t mention Arabic or right-to-left writing, and its AI Pilot lists ten languages that don’t include Arabic. We haven’t tested SocialPilot’s editor with Arabic for this page.' },
        { title: 'Can Claude or ChatGPT post through SocialPilot?', content: 'Yes. SocialPilot’s MCP server, on every plan, lets Claude, ChatGPT and Cursor create, schedule and publish posts. tidlly’s MCP server lets Claude, ChatGPT and Cursor schedule posts, on every plan.' },
        { title: 'Does tidlly have a free plan?', content: '{ourFreeAnswer}' },
      ],
    },
    socialbee: {
      title: 'SocialBee alternative with Arabic support: tidlly vs SocialBee',
      description: 'SocialBee sells plans with add-on profiles and users, tidlly one price per plan. Prices at 5, 15 and 40 channels, Arabic writing, AI and MCP, and when SocialBee is the better pick.',
      h1: 'tidlly vs SocialBee',
      intro: 'Both schedule posts across your networks and both write posts with AI. The differences are how each counts profiles and people, what each offers in Arabic, and how each works with AI assistants.',
      blurb: 'Plans with add-on profiles and users against flat plans, Arabic writing and AI assistants.',
      glance: { free: 'No', arabic: 'No; right to left in the editor', mcp: 'Not mentioned', approvals: 'Accelerate and up' },
      chooseThem: {
        title: 'Choose SocialBee if',
        items: [
          'You need approval workflows: SocialBee’s Accelerate plan and up have them, and tidlly has none yet.',
          'You want a longer trial: SocialBee’s is {trial} days with no card, tidlly’s is 7.',
          'You want AI to plan your strategy: SocialBee’s Copilot builds a strategy, content categories and draft posts.',
        ],
      },
      chooseUs: {
        title: 'Choose tidlly if',
        items: [
          'You want the app in Arabic: SocialBee’s help center says its platform is in English only, while tidlly runs fully in Arabic; both can write posts right to left.',
          'You want Claude or ChatGPT to schedule for you: SocialBee’s pages don’t mention an MCP server and its help center says it has no public API yet, while tidlly’s MCP server is on every plan.',
          'You want to start for free: SocialBee’s account locks when the trial ends, and tidlly’s free plan needs no card.',
        ],
      },
      compare: {
        title: 'Side by side',
        sub: 'What each one offers, from tidlly’s product and SocialBee’s pricing page, product pages and help center.',
        head: ['', 'tidlly', 'SocialBee'],
        rows: [
          ['How you pay', 'One price per plan, for the channels and people it includes', 'One price per plan with set profiles and users, plus add-on profiles (in sets of 5), users and workspaces'],
          ['Free plan', '{ourFree}', 'None; the account locks after the trial'],
          ['Free trial', '7 days', '{trial} days, no card needed'],
          ['Arabic and right-to-left writing', 'Right-to-left editing and previews, and a full Arabic interface', 'An English-only interface; the post editor can be set to right to left'],
          ['AI in the app', 'An AI agent that writes and schedules posts', 'An AI post generator, and Copilot for strategy, categories and drafts, unlimited on every plan'],
          ['AI tools you connect', 'An MCP server for Claude, ChatGPT, Cursor and other MCP clients, on every plan', 'Not mentioned on its pages; no public API yet, by its help center'],
          ['Approval workflows', 'Not yet', 'On Accelerate and up'],
        ],
        note: 'A row says only what each product states. SocialBee’s side comes from its pricing page, product pages and help center on the date below.',
      },
      pricing: {
        title: 'What you pay at 5, 15 and 40 channels',
        sub: 'Billed monthly on both sides, in US dollars. SocialBee’s plans include set profiles and users, and every plan can add profiles in sets of 5 and extra users each month. Its figure at 15 channels is Bootstrap with 2 extra sets of profiles and 4 extra users, for a team of 5.',
        sizes: ['5 channels, just you', '15 channels, a team of 5', '40 channels, any size of team'],
        note: 'At 40 channels SocialBee’s price depends on how many people use it, since each extra user is an add-on. Bootstrap has no approval workflows; Pro, at ${teamPlan} a month, includes 25 profiles and 3 users per workspace.',
      },
      sections: [
        {
          title: 'Plans and add-ons',
          body: [
            'SocialBee’s plans have one price each with set profiles and users: Bootstrap 5 profiles, Accelerate 10 and Pro 25. Every plan can add profiles in sets of 5, users and workspaces, each for a monthly price.',
            'A tidlly plan has one price for the channels and people it includes; the table above shows which plan each size needs.',
          ],
        },
        {
          title: 'Writing in Arabic and other right-to-left languages',
          body: [
            'SocialBee’s help center says the platform is available in English only, and that you can set the post editor to write right to left from its Writing Direction menu.',
            'tidlly runs fully in Arabic, and the editor and the previews switch to right to left on their own when you type Arabic or another right-to-left language; the previews show the post the way each network will publish it.',
          ],
        },
        {
          title: 'AI tools',
          body: [
            'SocialBee’s AI post generator writes captions, images and hashtags, and its Copilot builds a strategy, content categories and draft posts, with unlimited use on every plan. Its pages don’t mention an MCP server, and its help center says it has no public API yet; it connects to Zapier, Make and similar tools.',
            'tidlly has its own agent inside the app, which writes and schedules posts in your language, and an MCP server that Claude, ChatGPT, Cursor and other MCP clients use to list your channels and schedule posts, on every plan.',
          ],
        },
        {
          title: 'Moving from SocialBee',
          body: [
            'There’s no importer for SocialBee. Connect each network to tidlly with its own sign-in, then schedule your upcoming posts again, or paste them into a chat with the AI agent and ask it to schedule them.',
          ],
        },
      ],
      faq: [
        { title: 'Is tidlly cheaper than SocialBee?', content: 'At the sizes in the table above, yes. SocialBee Bootstrap is ${entryPrice} a month for 5 profiles and one user, billed monthly, and more profiles and users are add-ons. Each tidlly plan has one price for the channels and people it includes.' },
        { title: 'Does SocialBee support Arabic?', content: 'Its help center says the platform is in English only, but you can set its post editor to write right to left. We haven’t tested SocialBee’s editor with Arabic for this page.' },
        { title: 'Does SocialBee have a free plan?', content: 'No. It has a {trial}-day trial with no card, and the account locks when the trial ends.' },
        { title: 'Does tidlly have a free plan?', content: '{ourFreeAnswer}' },
      ],
    },
    sendible: {
      title: 'Sendible alternative with Arabic support: tidlly vs Sendible',
      description: 'Sendible sizes plans by workspaces of social profiles, tidlly has one price per plan. Prices at 5, 15 and 40 channels, Arabic writing, AI and MCP, and when Sendible is the better pick.',
      h1: 'tidlly vs Sendible',
      intro: 'Both schedule posts across your networks, both price whole plans, and both write posts with AI. The differences are what each plan includes, what each offers in Arabic, and how each works with AI assistants today.',
      blurb: 'Plans by workspace against flat plans, Arabic writing and AI assistants.',
      glance: { free: 'No', arabic: 'No; removed in 2025', mcp: 'Not yet; in the works', approvals: 'Plus and up' },
      chooseThem: {
        title: 'Choose Sendible if',
        items: [
          'You need approval workflows for a team or clients: Sendible’s Plus plan and up have them, with custom workflows on Premium and up, and tidlly has none yet.',
          'You want a longer trial: Sendible’s is {trial} days with no card, tidlly’s is 7.',
          'You want the app under your own brand: Sendible sells white label on its Elite and Enterprise plans.',
        ],
      },
      chooseUs: {
        title: 'Choose tidlly if',
        items: [
          'You write in Arabic: Sendible’s dashboard languages don’t include Arabic, and its release notes say Arabic was removed in February 2025, while tidlly runs fully in Arabic and writes right to left.',
          'You want Claude or ChatGPT to schedule for you today: Sendible says its API and MCP connector are in the works, while tidlly’s MCP server is on every plan.',
          'You want to start for free: Sendible’s pricing page lists no free plan, and tidlly’s needs no card.',
        ],
      },
      compare: {
        title: 'Side by side',
        sub: 'What each one offers, from tidlly’s product and Sendible’s pricing page, product pages and help center.',
        head: ['', 'tidlly', 'Sendible'],
        rows: [
          ['How you pay', 'One price per plan, for the channels and people it includes', 'One price per plan, sized by workspaces of 6 social profiles, from ${entryPlan} a month; users are unlimited'],
          ['Free plan', '{ourFree}', 'None listed'],
          ['Free trial', '7 days', '{trial} days, no card needed'],
          ['Arabic and right-to-left writing', 'Right-to-left editing and previews, and a full Arabic interface', 'No Arabic dashboard; its release notes say Arabic was removed in February 2025; right-to-left writing isn’t mentioned'],
          ['AI in the app', 'An AI agent that writes and schedules posts', 'AI Assist writes and edits captions, text only, with no usage limit on every plan'],
          ['AI tools you connect', 'An MCP server for Claude, ChatGPT, Cursor and other MCP clients, on every plan', 'Not yet: its API and MCP connector are in the works'],
          ['Approval workflows', 'Not yet', 'On Plus and up; custom workflows on Premium and up'],
        ],
        note: 'A row says only what each product states. Sendible’s side comes from its pricing page, product pages and help center on the date below.',
      },
      pricing: {
        title: 'What you pay at 5, 15 and 40 channels',
        sub: 'Billed monthly on both sides, in US dollars. Sendible’s plans are sized by workspaces, each adding 6 social profiles, and every plan has unlimited users: Core holds 6 profiles, Plus 18 and Premium 42.',
        sizes: ['5 channels, just you', '15 channels, a team of 5', '40 channels, any size of team'],
        note: 'Sendible’s figures are Core at 5 channels, Plus at 15, and Premium, ${teamPlan} a month, at 40. Its help center describes a set number of users per plan, while its pricing page says users are unlimited; the figures follow the pricing page.',
      },
      sections: [
        {
          title: 'Plans by workspace',
          body: [
            'Sendible’s plans have one price each and are sized by workspaces: each adds 6 social profiles, and any plan can add workspaces. Its pricing page says every plan has unlimited users.',
            'A tidlly plan has one price for the channels and people it includes; the table above shows which plan each size needs.',
          ],
        },
        {
          title: 'Writing in Arabic and other right-to-left languages',
          body: [
            'Sendible’s pricing page lists English, Portuguese, Swedish, Chinese, German, Spanish, French, Dutch, Czech, Japanese and Italian for its dashboard, and its release notes say Arabic and other translations were removed in February 2025. Its pages don’t mention writing right to left.',
            'tidlly runs fully in Arabic. When you type Arabic or another right-to-left language, the editor and the previews switch to right to left on their own, and the previews show the post the way each network will publish it.',
          ],
        },
        {
          title: 'AI tools',
          body: [
            'Sendible’s AI Assist writes and edits captions and ideas, with no usage limit on every plan; it works with text only. Its pricing page says an API and MCP connector are in the works, and that it connects to Zapier, Canva and Google Drive in the meantime.',
            'tidlly has its own agent inside the app, which writes and schedules posts in your language, and an MCP server that Claude, ChatGPT, Cursor and other MCP clients use to list your channels and schedule posts, on every plan.',
          ],
        },
        {
          title: 'Moving from Sendible',
          body: [
            'There’s no importer for Sendible. Connect each network to tidlly with its own sign-in, then schedule your upcoming posts again, or paste them into a chat with the AI agent and ask it to schedule them.',
          ],
        },
      ],
      faq: [
        { title: 'Is tidlly cheaper than Sendible?', content: 'At the sizes in the table above, yes. Sendible Core is ${entryPlan} a month for 6 social profiles, billed monthly, and Premium is ${teamPlan} for 42. Each tidlly plan has one price for the channels and people it includes.' },
        { title: 'Does Sendible support Arabic?', content: 'Its dashboard isn’t available in Arabic: its release notes say the Arabic translation was removed in February 2025. We haven’t tested Sendible’s editor with Arabic for this page.' },
        { title: 'Can Claude or ChatGPT work with Sendible?', content: 'Not yet: Sendible’s pricing page says its API and MCP connector are in the works. tidlly’s MCP server lets Claude, ChatGPT and Cursor schedule posts, on every plan.' },
        { title: 'Does tidlly have a free plan?', content: '{ourFreeAnswer}' },
      ],
    },
    'vista-social': {
      title: 'Vista Social alternative: tidlly vs Vista Social',
      description: 'Vista Social sells plans with set profiles and users, tidlly one price per plan. Prices at 5, 15 and 40 channels, Arabic, AI and MCP, approvals, and when Vista Social is the better pick.',
      h1: 'tidlly vs Vista Social',
      intro: 'Both run in Arabic from right to left, both write posts with AI, and both let Claude and ChatGPT work with them through an MCP server. The differences are what each plan includes and costs, how many people each plan seats, and whether you can start for free.',
      blurb: 'Plans with set profiles and users against flat plans, both in Arabic, with AI and MCP.',
      glance: { free: 'No', arabic: 'Yes, right to left', mcp: 'Yes, on every plan', approvals: 'Every plan; multi-step on Advanced' },
      chooseThem: {
        title: 'Choose Vista Social if',
        items: [
          'You need approval workflows: every Vista Social plan has single-step approvals, Advanced and up have multi-step ones, and tidlly has none yet.',
          'You want a longer trial: Vista Social’s is {trial} days with no card, tidlly’s is 7.',
          'You want listening, employee advocacy or ads in the same tool: Vista Social offers them as add-ons or on its higher plans.',
        ],
      },
      chooseUs: {
        title: 'Choose tidlly if',
        items: [
          'You want to pay less: Vista Social Professional is ${entryPlan} a month for 15 profiles and 2 users, billed monthly; the table below shows tidlly at each size.',
          'Your team is 5 or more: Vista Social’s plans seat 2, 3 or 4 users, and more users need its custom Enterprise plan or its support team.',
          'You want to start for free: Vista Social’s pricing page lists no free plan, and tidlly’s needs no card.',
        ],
      },
      compare: {
        title: 'Side by side',
        sub: 'What each one offers, from tidlly’s product and Vista Social’s pricing page, product pages and help center.',
        head: ['', 'tidlly', 'Vista Social'],
        rows: [
          ['How you pay', 'One price per plan, for the channels and people it includes', 'One price per plan with set profiles and users: from ${entryPlan} a month for 15 profiles and 2 users, up to Scale for 70 and 4'],
          ['Free plan', '{ourFree}', 'None listed'],
          ['Free trial', '7 days', '{trial} days, no card needed'],
          ['Arabic and right-to-left writing', 'Right-to-left editing and previews, and a full Arabic interface', 'An Arabic interface laid out right to left, and right-to-left posts; its mobile app is in English'],
          ['AI in the app', 'An AI agent that writes and schedules posts', 'Ask Vista, an AI assistant that schedules, publishes, reports and engages, with monthly AI credits; agents on Advanced and up'],
          ['AI tools you connect', 'An MCP server for Claude, ChatGPT, Cursor and other MCP clients, on every plan', 'An MCP server for Claude, ChatGPT, Cursor, Copilot and others, on every plan; it drafts, schedules and edits posts'],
          ['Approval workflows', 'Not yet', 'Single-step on every plan; multi-step on Advanced and up'],
        ],
        note: 'A row says only what each product states. Vista Social’s side comes from its pricing page, product pages and help center on the date below.',
      },
      pricing: {
        title: 'What you pay at 5, 15 and 40 channels',
        sub: 'Billed monthly on both sides, in US dollars. Vista Social’s plans include set profiles and users: Professional 15 and 2, Advanced 30 and 3, Scale 70 and 4. More users on Scale come through its support team, at a price its pages don’t state.',
        sizes: ['5 channels, just you', '15 channels, a team of 5', '40 channels, any size of team'],
        note: 'No Vista Social plan seats a team of 5 at a published price, so the table shows dashes at 15 and 40 channels; Scale, ${teamPlan} a month, holds 70 profiles and 4 users. Each X profile is an extra add-on.',
      },
      sections: [
        {
          title: 'Two schedulers that run in Arabic',
          body: [
            'Vista Social’s help center lists Arabic among its interface languages, lays the interface out right to left, and lets you write posts right to left. Its mobile app is in English only.',
            'tidlly runs fully in Arabic too: when you type Arabic or another right-to-left language, the editor and the previews switch to right to left on their own, and the previews show the post the way each network will publish it.',
          ],
        },
        {
          title: 'Plans, profiles and users',
          body: [
            'Vista Social’s plans have one price each, with set profiles and users: 15 and 2 on Professional, 30 and 3 on Advanced, 70 and 4 on Scale. Professional and Advanced can’t add more, so you move up a plan; a larger team goes through its support team or the custom Enterprise plan.',
            'A tidlly plan has one price for the channels and people it includes; the table above shows which plan each size needs.',
          ],
        },
        {
          title: 'AI tools',
          body: [
            'Vista Social’s Ask Vista assistant schedules, publishes, reports and engages, with monthly AI credits, and its MCP server, on every plan, lets Claude, ChatGPT and other tools draft, schedule and edit posts. Agents come with Advanced and up.',
            'tidlly has its own agent inside the app, which writes and schedules posts in your language, and an MCP server that Claude, ChatGPT, Cursor and other MCP clients use to list your channels and schedule posts, on every plan.',
          ],
        },
        {
          title: 'Moving from Vista Social',
          body: [
            'There’s no importer for Vista Social. Connect each network to tidlly with its own sign-in, then schedule your upcoming posts again, or paste them into a chat with the AI agent and ask it to schedule them.',
          ],
        },
      ],
      faq: [
        { title: 'Is tidlly cheaper than Vista Social?', content: 'At the sizes in the table above, yes. Vista Social Professional is ${entryPlan} a month for 15 profiles and 2 users, billed monthly, and Scale is ${teamPlan} for 70 profiles and 4 users. Each tidlly plan has one price for the channels and people it includes.' },
        { title: 'Does Vista Social support Arabic?', content: 'Yes: its help center lists Arabic among its interface languages, with a right-to-left layout and right-to-left posts. Its mobile app is in English only.' },
        { title: 'Can Claude or ChatGPT post through Vista Social?', content: 'Yes. Vista Social’s MCP server, on every plan, lets Claude, ChatGPT and other tools draft, schedule and edit posts; it needs a paid Claude or ChatGPT account. tidlly’s MCP server lets Claude, ChatGPT and Cursor schedule posts, on every plan.' },
        { title: 'Does tidlly have a free plan?', content: '{ourFreeAnswer}' },
      ],
    },
  },
};
