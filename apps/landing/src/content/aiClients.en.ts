import type { AiClientsDict } from './types';

// English copy for the AI client pages (/chatgpt, /claude-code, /cue and the rest). The steps,
// snippets and vendor docs are in lib/aiClients.ts; each method's `steps` here has one line per
// step there, in the same order. Every step restates the vendor's current documentation.
// `items` are the documented clients' pages; `status` the pages of clients whose vendors
// document no way to add tidlly, which say only what those vendors' pages say. What the
// clients can do is the agent page's list, which follows the MCP tools the backend registers.
// Client names are their owners' trademarks, written as text.
export const aiClientsEn: AiClientsDict = {
  page: {
    eyebrow: '{name} + tidlly',
    start: 'Start for free',
    stepsLink: 'See the {n} steps',
    smallPrint:
      'tidlly is a social media scheduler for Facebook, Instagram, LinkedIn, Threads and YouTube. {name} works with it through tidlly’s MCP server, using the same tools as the agent inside the app. Read what it schedules before it goes out. {updated}',
    smallPrintLink: 'Every AI tool that works with tidlly',
    connectTitle: 'Set up {name} with tidlly: {n} steps',
    connectSub: 'tidlly is not an app in any AI directory, so you add it to {name} yourself as a remote MCP server. It takes about a minute, and you can remove it at any time.',
    frameOnline: 'tidlly connected',
    frameInput: 'Reply to {name}…',
    connectLabel: 'Connect',
    connectTime: 'about a minute',
    askLabel: 'Ask',
    askLive: 'Connected',
    askTitle: 'Ask {name} in plain words',
    askBody: 'From then on {name} reaches for tidlly’s tools whenever a request needs them. tidlly keeps what it schedules and publishes it on time, whether the chat is open or not.',
    via: 'Sent through tidlly',
    alsoTry: 'More to try',
    docs: '{name}’s own documentation for these steps:',
    otherMethod: 'With an API key instead',
    orbitTitle: 'Connect once, reach all your channels',
    orbitSub: 'Your Facebook, Instagram, LinkedIn, Threads and YouTube accounts live in tidlly. {name} uses the ones you name, and tidlly sends each post at its time.',
    canTitle: '{name}’s tools in tidlly',
    canSub: 'The same tools the agent inside tidlly uses, on the channels you connected.',
    mcpTitle: 'The tidlly MCP server, in short',
    mcpSub: 'MCP, the Model Context Protocol, is the open standard AI tools use to plug into other apps. tidlly’s MCP server gives {name} a set of tools for your workspace, so it can read your channels and calendar and schedule posts without you opening the dashboard.',
    mcpCardTitle: 'What happens when you ask',
    mcpCardBody: 'With tidlly added, {name} finds its tools by itself and picks the ones a request calls for.',
    mcpPoints: [
      'It looks up the channels in your workspace',
      'It reads each channel’s rules and settings before it writes',
      'It saves a draft, schedules, or publishes now: whichever you asked for',
      'It checks your calendar for what is already planned',
      'Your other {name} connectors keep working beside it',
    ],
    mcpCodeLabel: 'Main tidlly MCP tools',
    mcpTools: {
      integrationList: 'your connected channels',
      groupList: 'your customers, for agencies',
      integrationSchema: 'each channel’s rules and settings',
      triggerTool: 'live data a channel’s settings need',
      integrationSchedulePostTool: 'draft, schedule or publish a post',
      postsListTool: 'the posts in a date range',
      postSettingsTool: 'change a waiting post’s settings, not its text or time',
      uploadFromUrlTool: 'bring in an image or video from a public link',
      generateImageTool: 'make an image, with your AI credits',
      generateVideoTool: 'make a short video, with your AI credits',
    },
    promptsTitle: 'Example requests for {name}',
    promptsSub: 'Write them in plain words in your own language, with the channel, the day and the tone. Four to start with:',
    channelsTitle: 'Channels {name} can reach through tidlly',
    channelsSub: 'Facebook, Instagram, LinkedIn, Threads and YouTube first, then every other network tidlly publishes to. Once an account is connected in tidlly, {name} can use it.',
    channelsNote: 'Profiles, pages and channels all connect the same way. Each network keeps its own limits and settings, and {name} reads them before it posts.',
    thisPage: 'This page',
    helpTitle: 'Cost, safety and fixes',
    costTitle: 'What it costs',
    costBody: 'Connecting {name} costs nothing extra. The MCP connection comes with every tidlly plan, Free included, and paid plans start with seven days free. Images and videos the agent makes use your plan’s AI credits.',
    costLink: 'Compare plans',
    securityTitle: 'Keeping your workspace safe',
    securityBody: 'Where {name} signs in, it opens a tidlly window and nothing connects until you approve it; no password is shared. A key, where a client takes one, goes in a header or an environment variable, never in a URL. Revoke an app under Settings, Approved apps, or rotate your key under Settings, API & MCP.',
    troubleTitle: 'If it doesn’t connect',
    faqTitle: '{name} and tidlly: your questions',
    relatedTitle: 'More AI tools for tidlly',
    allClients: 'See every AI tool',
    relatedLabel: 'Related:',
    updated: 'Steps last checked against the vendor’s documentation on {date}.',
    ctaTitle: 'Let {name} plan your social week',
    ctaBody: 'Start for free, connect your accounts, then connect {name} and ask.',
    sharedFaq: [
      {
        title: 'Is there an official tidlly app for {name}?',
        content: 'No. tidlly isn’t listed in any AI app directory. You add it to {name} yourself as a remote MCP server, with the steps on this page, and {name} uses the same tools as the agent inside tidlly.',
      },
      {
        title: 'Will {name} post without asking me?',
        content: '{name} calls tidlly only when you ask it to, and many clients ask you to confirm each action. It can delete a post when you ask, but it can’t rewrite the text of one that is already scheduled. Every post it schedules is on your calendar, where you can edit or remove it.',
      },
      {
        title: 'Will posts go out if I close {name}?',
        content: 'Yes. When {name} schedules a post, tidlly keeps it and publishes it at its time, whether or not the chat is open.',
      },
      {
        title: 'Does {name} see my social media passwords?',
        content: 'No. Your social accounts are connected in tidlly, and {name} only talks to tidlly. It never sees your Facebook, Instagram, LinkedIn or other social logins.',
      },
      {
        title: 'How do I disconnect {name}?',
        content: 'If {name} signed in, revoke it in tidlly under Settings, Approved apps. If it uses your API key, rotate the key under Settings, API & MCP; the old key stops working right away.',
      },
      {
        title: 'Which tidlly plan do I need?',
        content: 'The MCP connection comes with every plan, Free included, and paid plans start with seven days free. Images and videos the agent generates use your plan’s AI credits.',
      },
    ],
  },
  statusPage: {
    eyebrow: '{name} and tidlly',
    start: 'Start for free',
    standLink: 'See where things stand',
    smallPrintLink: 'Every AI tool tidlly lists',
    smallPrint: 'tidlly is a social media scheduler for Facebook, Instagram, LinkedIn, Threads and YouTube, with an MCP server for AI tools. This page says only what the vendor’s own documentation says about {name}, as read on {date}.',
    tiers: { vague: 'Steps not documented', none: 'No documented way' },
    standTitle: 'Where things stand',
    standSub: 'What the vendor’s own documentation says about adding tidlly to {name}, and what it leaves out, as read on {date}.',
    documentedTitle: 'What is documented',
    missingTitle: 'What isn’t',
    quotesTitle: 'In the vendor’s own words',
    checked: 'Vendor documentation read on {date}.',
    todayTitle: 'What you can do today',
    methodTitle: 'The documented route',
    siblingTitle: 'The closest documented tool: {name}',
    addressTitle: 'tidlly’s MCP address',
    addressBody: 'Any tool whose vendor documents adding a remote MCP server over HTTP can use this address and sign in to tidlly. The AI agent page has the general steps.',
    addressLabel: 'MCP server URL',
    addressLink: 'How to connect',
    ctaTitle: 'Plan your social week in tidlly',
    ctaBody: 'Start for free, connect your accounts, and schedule with the agent inside tidlly or an AI tool that documents a way in.',
  },
  kinds: { assistant: 'Chat assistants', coding: 'Coding agents and editors', agent: 'Agents' },
  items: {
    chatgpt: {
      title: 'ChatGPT MCP: schedule social posts from ChatGPT | tidlly',
      description: 'Add tidlly to ChatGPT as a custom MCP server from Plugins, sign in, and ask ChatGPT to write and schedule your social posts. Steps, plans and example prompts.',
      h1: 'Schedule social posts with ChatGPT',
      bullets: ['A custom MCP server, added from Plugins in ChatGPT on the web', 'Draft, check and schedule social posts by asking', 'OpenAI documents it for ChatGPT Business, Enterprise and Edu'],
      blurb: 'Custom MCP server from Plugins, sign in with tidlly',
      methods: {
        oauth: {
          label: 'Sign in (OAuth)',
          how: 'A custom MCP server in ChatGPT on the web',
          steps: [
            'In ChatGPT on the web, go to Plugins (chatgpt.com/plugins).',
            'Select the plus button, then Add custom MCP server.',
            'Enter a name, for example tidlly, and optionally a description. Under Connection, enter the Server URL above.',
            'For authentication, choose OAuth. ChatGPT registers itself with tidlly (dynamic client registration).',
            'Review the risk warning and select I understand and want to continue.',
            'Select Create as a plugin, then review the tools ChatGPT discovered.',
            'Install the plugin. In a new conversation, type @, select the plugin, and sign in to tidlly when ChatGPT asks.',
          ],
        },
      },
      connect: {
        title: 'Add tidlly from Plugins in ChatGPT',
        body: 'In Plugins, add a custom MCP server with this address and OAuth, create it as a plugin, then sign in to tidlly when ChatGPT asks.',
      },
      demo: {
        lang: 'en',
        prompt: 'Draft a Facebook post for Nile Studio about our open studio night on the 22nd and schedule it for Sunday at 9:00.',
        tools: [
          { tool: 'integrationList', label: 'Found Nile Studio on Facebook' },
          { tool: 'integrationSchedulePostTool', label: 'Scheduled 1 post' },
        ],
        reply: 'Done. It goes out on Nile Studio on Sunday at 09:00. Open it in tidlly to change anything before then.',
        posts: [{ net: 'facebook', name: 'Nile Studio', text: 'Nile Studio opens its doors on the 22nd…', when: 'Sun 09:00' }],
      },
      ask: {
        prompt: 'What is scheduled this week?',
        reply: 'Three posts: Monday at 08:30 on Instagram, Wednesday at 08:30 on your LinkedIn page, and Thursday at 12:00 on YouTube. Want me to draft one for Friday?',
        nets: ['instagram', 'linkedin-page', 'youtube'],
      },
      alsoTry: ['List my tidlly channels', 'Save a draft for Thursday', 'Turn this article into a post'],
      compare: {
        title: 'Which ChatGPT plans can add tidlly?',
        sub: 'OpenAI’s help center names the plans where custom MCP servers are available, and who in a workspace can add one.',
        head: ['ChatGPT plan', 'Custom MCP servers', 'Who can add tidlly'],
        rows: [
          ['Business', 'Yes, on ChatGPT web', 'Workspace admins and owners'],
          ['Enterprise and Edu', 'Yes, on ChatGPT web', 'Admins and owners, and members an admin gives the “Create plugins with MCPs” permission (off by default on Enterprise)'],
          ['Free, Go, Plus and Pro', 'OpenAI’s help center doesn’t say', 'Not documented'],
        ],
        note: 'From OpenAI’s help center, linked above. Plans change, so check it for the current list.',
      },
      prompts: [
        { tag: 'Repurpose', nets: ['linkedin-page'], title: 'Turn an article into a post', text: 'Turn this article into a LinkedIn post for my company page and schedule it for Tuesday at 9:00.', lang: 'en' },
        { tag: 'Check the week', nets: ['instagram', 'youtube'], title: 'See what is scheduled', text: 'What is scheduled on Instagram and YouTube this week?', lang: 'en' },
        { tag: 'Draft first', nets: ['threads'], title: 'Save a draft to review', text: 'Save a Threads draft about our new hire for Thursday. Don’t schedule it yet.', lang: 'en' },
        { tag: 'In Arabic', nets: ['facebook'], title: 'Write in Egyptian Arabic', text: 'اكتب بوست فيسبوك عن الويبينار بتاعنا وجدوله يوم الحد الساعة ١٠ الصبح.', lang: 'ar' },
      ],
      versus: {
        title: 'ChatGPT, Codex or a dot: which is this page for?',
        sub: 'All three are OpenAI products. This page is for ChatGPT, the chat assistant.',
        items: [
          { name: 'ChatGPT', body: 'OpenAI’s chat assistant on chatgpt.com. Add tidlly as a custom MCP server from Plugins, sign in, and ask in the chat.', href: 'self' },
          { name: 'Codex', body: 'OpenAI’s coding agent for the terminal and your editor. It connects to tidlly as a remote MCP server, with sign-in or an API key.', href: 'codex' },
          { name: 'OpenAI dots', body: 'OpenAI’s always-on agent inside ChatGPT. A dot uses the plugins on your account, but OpenAI doesn’t say whether a custom MCP plugin counts.', href: 'openai-dots' },
        ],
      },
      notes: [
        'OpenAI’s help center says custom MCP server connections are available for ChatGPT Business and Enterprise/Edu, on ChatGPT web. It doesn’t say whether Free, Go, Plus or Pro accounts can add one.',
        'On Business, only workspace admins and owners can create a custom MCP plugin. On Enterprise and Edu, an admin can also give members the “Create plugins with MCPs” permission.',
        'Adding the server is web only. By default ChatGPT asks you to confirm write actions, such as scheduling.',
      ],
      trouble: [
        'There is no Add custom MCP server option: your plan or your role in the workspace may not allow it. OpenAI documents it for Business, Enterprise and Edu, on the web.',
        'tidlly isn’t in the chat: type @ and select the plugin.',
        'The plugin won’t connect: check that you chose OAuth and used the address that ends in /mcp-oauth-dynamic. ChatGPT can’t send an API key.',
      ],
      faq: [
        {
          title: 'How do I connect tidlly to ChatGPT?',
          content: 'In ChatGPT on the web, go to Plugins, select the plus button, then Add custom MCP server. Name it tidlly, enter {api}/mcp-oauth-dynamic as the Server URL, choose OAuth, and select Create as a plugin. Install it, then sign in to tidlly when ChatGPT asks.',
        },
        {
          title: 'Which ChatGPT plans can add tidlly?',
          content: 'OpenAI’s help center says custom MCP server connections are available for ChatGPT Business and Enterprise/Edu, on ChatGPT web. It doesn’t say whether Free, Go, Plus or Pro can add one, so check the help center, linked above, for the current list.',
        },
        {
          title: 'Do I need an API key for ChatGPT?',
          content: 'No. ChatGPT’s options are OAuth or no authentication, and OpenAI says it can’t present custom API keys. You sign in to tidlly in a window and approve it.',
        },
        {
          title: 'How is ChatGPT different from Codex?',
          content: 'ChatGPT is the chat assistant; Codex is OpenAI’s coding agent for the terminal and your editor. Both can connect to tidlly, and Codex can also use an API key.',
        },
      ],
    },
    codex: {
      title: 'Codex MCP: schedule social posts from Codex | tidlly',
      description: 'Add tidlly to OpenAI’s Codex with one codex mcp add command, sign in or name an API key variable, and schedule posts about what you ship from the terminal.',
      h1: 'Schedule LinkedIn and social posts with Codex',
      bullets: ['One codex mcp add command adds tidlly to Codex', 'Sign in with codex mcp login, or name the environment variable that holds your key', 'The CLI, the IDE extension and Codex in the ChatGPT desktop app share the setup'],
      blurb: 'One command for the CLI, IDE and desktop app',
      methods: {
        oauth: {
          label: 'Sign in (OAuth)',
          how: 'Add the server, then log in',
          steps: [
            'Run the command above in a terminal. It adds tidlly as a Streamable HTTP server.',
            'Run codex mcp login tadween and finish the sign-in to tidlly in your browser. tidlly doesn’t advertise CIMD, so Codex uses dynamic client registration (DCR).',
            'Start codex and type /mcp to see your active MCP servers. The IDE extension and Codex in the ChatGPT desktop app share this configuration.',
          ],
        },
        key: {
          label: 'API key',
          how: 'A bearer token from an environment variable',
          steps: [
            'Copy your key from tidlly (Settings, API & MCP) and put it in an environment variable, in the shell that starts Codex:',
            'Add the server, naming that variable:',
            'Or add it to ~/.codex/config.toml instead:',
            'Start codex and type /mcp to check that the server is connected. Codex sends the key as Authorization: Bearer.',
          ],
        },
      },
      connect: {
        title: 'Add tidlly with one command',
        body: 'Run this in a terminal. Then run codex mcp login tadween and sign in to tidlly in your browser.',
      },
      demo: {
        lang: 'en',
        prompt: 'We just merged the Arabic export feature. Write a LinkedIn post about it for Nile Studio and schedule it for Monday at 10:00.',
        tools: [
          { tool: 'integrationList', label: 'Found Nile Studio on LinkedIn' },
          { tool: 'integrationSchedulePostTool', label: 'Scheduled 1 post' },
        ],
        reply: 'Scheduled for Monday at 10:00 on Nile Studio.',
        posts: [{ net: 'linkedin-page', name: 'Nile Studio', text: 'You can now export every report in Arabic…', when: 'Mon 10:00' }],
      },
      ask: {
        prompt: 'Summarise this pull request as a LinkedIn post and save it as a draft.',
        reply: 'Saved as a draft on your LinkedIn page. It’s on your tidlly calendar to review.',
        nets: ['linkedin-page'],
      },
      alsoTry: ['List my tidlly channels', 'What is scheduled next week?', 'Turn the release notes into a post'],
      compare: {
        title: 'Sign in or API key: which should I use?',
        sub: 'Both reach the same tidlly tools. Sign-in leaves no key to store; with a key, Codex reads it from a variable you name.',
        head: ['Method', 'Sign in (OAuth)', 'API key'],
        rows: [
          ['Address', '{api}/mcp-oauth-dynamic', '{api}/mcp'],
          ['What you run', 'codex mcp add with --url, then codex mcp login tadween', 'codex mcp add with --url and --bearer-token-env-var, or a block in ~/.codex/config.toml'],
          ['Where the secret lives', 'There is no key: you approve Codex in a tidlly window', 'In an environment variable. The configuration holds the variable’s name, not the key'],
          ['How to switch it off', 'Revoke Codex under Settings, Approved apps', 'Rotate the key under Settings, API & MCP'],
        ],
        note: 'Either way the server is saved in ~/.codex/config.toml, or in a trusted project’s .codex/config.toml, and the CLI, the IDE extension and Codex in the ChatGPT desktop app all use it.',
      },
      prompts: [
        { tag: 'From a pull request', nets: ['linkedin'], title: 'Turn a pull request into a post', text: 'Summarise this pull request as a LinkedIn post and save it as a draft.', lang: 'en' },
        { tag: 'Release notes', nets: ['linkedin-page', 'threads'], title: 'Announce a release', text: 'Write a release note post from the latest tag for our LinkedIn page and a short one for Threads, both Tuesday at 9:00.', lang: 'en' },
        { tag: 'Check the week', nets: ['linkedin-page'], title: 'See what is scheduled', text: 'Which posts are scheduled on our LinkedIn page next week?', lang: 'en' },
        { tag: 'In Arabic', nets: ['linkedin'], title: 'Write in Egyptian Arabic', text: 'اكتب بوست لينكدإن عن الميزة اللي لسه عاملينها merge واحفظه مسودة.', lang: 'ar' },
      ],
      versus: {
        title: 'Codex, ChatGPT or Claude Code?',
        sub: 'Codex and ChatGPT are both from OpenAI. This page is for Codex, the coding agent.',
        items: [
          { name: 'Codex', body: 'OpenAI’s coding agent: the Codex CLI, an IDE extension and Codex in the ChatGPT desktop app. One command adds tidlly, with sign-in or an API key.', href: 'self' },
          { name: 'ChatGPT', body: 'OpenAI’s chat assistant on chatgpt.com. Add tidlly there as a custom MCP server from Plugins and sign in. It doesn’t read Codex’s configuration.', href: 'chatgpt' },
          { name: 'Claude Code', body: 'Anthropic’s coding agent in the terminal. One claude mcp add command adds tidlly, then you sign in from /mcp.', href: 'claude-code' },
        ],
      },
      notes: [
        'The server is saved in ~/.codex/config.toml, or in a trusted project’s .codex/config.toml. The Codex CLI, the IDE extension and Codex in the ChatGPT desktop app all use it.',
        'bearer_token_env_var takes the variable’s name, not the key. The variable must be set in the environment Codex starts from.',
        'ChatGPT on the web doesn’t read local Codex configuration, and Codex cloud tasks use plugins instead.',
      ],
      trouble: [
        'tadween isn’t signed in: run codex mcp login tadween again and finish the sign-in in your browser.',
        'With a key: TADWEEN_API_KEY must be set in the environment Codex starts from. Check too that the key wasn’t rotated.',
        'Codex sees no channels: connect your social accounts in tidlly first, then ask it to list your channels.',
      ],
      faq: [
        {
          title: 'How do I connect tidlly to Codex?',
          content: 'Run codex mcp add tadween --url {api}/mcp-oauth-dynamic in a terminal, then codex mcp login tadween, and sign in to tidlly in your browser. Start codex and type /mcp to see the server.',
        },
        {
          title: 'Can I add it from the ChatGPT desktop app or the IDE extension instead?',
          content: 'Yes. In the ChatGPT desktop app, open Settings → MCP servers → Add server, choose Streamable HTTP, enter the URL and save, then Restart, and Authenticate to sign in. In the IDE extension, open the gear menu, then MCP servers, and restart the extension afterwards.',
        },
        {
          title: 'Why an environment variable for the key?',
          content: 'bearer_token_env_var and --bearer-token-env-var take the name of a variable, not the key itself, so the key stays out of config.toml. Codex sends it as Authorization: Bearer.',
        },
        {
          title: 'Is Codex the same as ChatGPT?',
          content: 'No. Codex is OpenAI’s coding agent; ChatGPT is the chat assistant. ChatGPT on the web doesn’t read Codex’s configuration, so each is set up on its own. Codex can sign in or use an API key; ChatGPT signs in.',
        },
      ],
    },
    'claude-cowork': {
      title: 'Claude Cowork MCP: schedule social posts | tidlly',
      description: 'Add tidlly as a custom connector in Claude, and Cowork loads it when a task starts. Turn notes into drafts and scheduled social posts. Steps and plans.',
      h1: 'Schedule social posts with Claude Cowork',
      bullets: ['The same custom connector you add in Claude', 'Cowork loads it when a task starts, on desktop, web and mobile', 'Sign in with tidlly, or use an API key'],
      blurb: 'Claude’s custom connector, loaded in Cowork tasks',
      methods: {
        oauth: {
          label: 'Sign in (OAuth)',
          how: 'A custom connector on your Claude account',
          steps: [
            'Go to Customize → Connectors (claude.ai/customize/connectors), on the web or in Claude Desktop.',
            'Click + Add, then Add custom connector.',
            'Enter the remote MCP server URL above, then click Continue.',
            'Check the name Claude filled in, for example tidlly.',
            'Under Sign-in method, choose OAuth.',
            'For how Claude identifies itself, choose Automatic registration (DCR). Some dialogs call it Register automatically.',
            'Click Add.',
            'If the connector shows Connect, click it and sign in to tidlly.',
            'Start a Cowork task. Cowork loads the connectors enabled for your claude.ai account when the session starts.',
          ],
        },
        key: {
          label: 'API key',
          how: 'The same connector, with your key',
          steps: [
            'Go to Customize → Connectors (claude.ai/customize/connectors), on the web or in Claude Desktop.',
            'Click + Add, then Add custom connector.',
            'Enter this remote MCP server URL, then click Continue:',
            'Check the name Claude filled in, for example tidlly.',
            'Under Sign-in method, choose API key.',
            'Paste your tidlly API key (Settings, API & MCP). Under Send as, choose Authorization: Bearer. Claude adds “Bearer” for you, so enter the key alone:',
            'Click Add.',
            'Start a Cowork task. Cowork loads the connectors enabled for your claude.ai account when the session starts.',
          ],
        },
      },
      connect: {
        title: 'Add tidlly once, then start a task',
        body: 'Paste this address in Claude under Customize → Connectors → Add custom connector, choose OAuth and sign in to tidlly. Cowork loads the connector when a task starts.',
      },
      demo: {
        lang: 'en',
        prompt: 'From the launch notes in this task, write two LinkedIn posts for Maadi Lane Homes and save both as drafts for next week.',
        tools: [
          { tool: 'integrationList', label: 'Found Maadi Lane Homes on LinkedIn' },
          { tool: 'integrationSchedulePostTool', label: 'Saved 2 drafts' },
        ],
        reply: 'Two drafts are in tidlly for Monday and Thursday. Each one quotes the figures from your notes.',
        posts: [
          { net: 'linkedin-page', name: 'Maadi Lane Homes', text: 'Phase two opens for viewings…', when: 'Draft · Mon' },
          { net: 'linkedin-page', name: 'Maadi Lane Homes', text: 'What buyers asked us most this quarter…', when: 'Draft · Thu' },
        ],
      },
      ask: {
        prompt: 'Check what is scheduled next week, then draft a post for each day that has none. Save them as drafts.',
        reply: 'Tuesday and Thursday had nothing, so I saved a draft for each, on your LinkedIn page and on Instagram. They’re on your tidlly calendar to review.',
        nets: ['linkedin-page', 'instagram'],
      },
      alsoTry: ['List my tidlly channels', 'Put this week’s posts in a table', 'Save it as a draft instead'],
      compare: {
        title: 'Which Claude plans can use tidlly in Cowork?',
        sub: 'Anthropic lists Cowork on Pro, Max, Ultra, Team and Enterprise. Who adds the connector depends on the plan.',
        head: ['Claude plan', 'Cowork', 'Who adds tidlly'],
        rows: [
          ['Free', 'No', 'You can add the connector in Claude, but Cowork isn’t on this plan'],
          ['Pro, Max and Ultra', 'Yes', 'You, under Customize → Connectors'],
          ['Team', 'Yes', 'An owner or primary owner, under Organization settings → Connectors; then each member clicks Connect'],
          ['Enterprise', 'Yes', 'An owner, a primary owner or a custom role that manages Libraries, under Organization settings → Connectors; then each member clicks Connect'],
        ],
        note: 'Claude reaches tidlly from Anthropic’s cloud, not from your computer, so the connector works in Cowork on desktop, web and mobile. Claude’s docs, linked above, have the current plans.',
      },
      prompts: [
        { tag: 'From notes', nets: ['linkedin-page'], title: 'Turn notes into drafts', text: 'From these launch notes, write two LinkedIn posts for our page and save both as drafts for next week.', lang: 'en' },
        { tag: 'Fill the gaps', nets: ['instagram', 'facebook'], title: 'Fill the empty days', text: 'Check what is scheduled next week on Instagram and Facebook, then draft a post for each day that has none.', lang: 'en' },
        { tag: 'Weekly review', nets: ['linkedin-page', 'youtube'], title: 'Review the week in a table', text: 'List everything going out this week, by day and channel, in a table.', lang: 'en' },
        { tag: 'In Arabic', nets: ['threads'], title: 'Write in Egyptian Arabic', text: 'من ملاحظات الإطلاق دي اكتب بوستين على ثريدز واحفظهم مسودات للأسبوع الجاي.', lang: 'ar' },
      ],
      versus: {
        title: 'Cowork, Claude or Claude Code?',
        sub: 'They are three Anthropic products, and each can connect to tidlly. This page is for Cowork.',
        items: [
          { name: 'Claude Cowork', body: 'Claude’s workspace for multi-step tasks, on desktop, web and mobile. It loads the connectors on your claude.ai account when a task starts.', href: 'self' },
          { name: 'Claude', body: 'The chat assistant on claude.ai and Claude Desktop. The custom connector you add there is the one Cowork uses.', href: 'claude' },
          { name: 'Claude Code', body: 'Anthropic’s coding agent in the terminal. One claude mcp add command adds tidlly, then you sign in from /mcp.', href: 'claude-code' },
        ],
      },
      notes: [
        'Cowork is available on Pro, Max, Ultra, Team and Enterprise plans, not Free.',
        'Claude reaches tidlly from Anthropic’s cloud, not from your computer. Only local connectors need Claude Desktop open, and tidlly is a remote one.',
        'With an API key on a Team or Enterprise plan, everyone who uses the connector shares that one key and its access. Use sign-in when each person should use their own tidlly account.',
        'You can’t edit a custom connector’s address or credentials. To change them, remove it and add it again.',
        'On some accounts chat and Cowork share one message box; on others you select Cowork first.',
      ],
      trouble: [
        'Cowork doesn’t see tidlly: it loads connectors when a session starts, so start a new task after you add the connector.',
        'The connector shows Connect: open Customize → Connectors, click Connect on tidlly and sign in.',
        'Cowork sees no channels: connect your social accounts in tidlly first, then ask it to list your channels.',
      ],
      faq: [
        {
          title: 'Do I set up tidlly separately for Cowork?',
          content: 'No. Cowork loads the connectors enabled for your claude.ai account when a session starts. Add tidlly once as a custom connector in Claude, with the steps on this page, then start a Cowork task.',
        },
        {
          title: 'Which Claude plans include Cowork?',
          content: 'Anthropic lists Cowork on Pro, Max, Ultra, Team and Enterprise plans. Custom connectors are on the Free plan too, but Cowork isn’t.',
        },
        {
          title: 'Does Claude Desktop need to be open?',
          content: 'Not for tidlly. Claude reaches a remote connector from Anthropic’s cloud, so it works in Cowork on desktop, web and mobile. Only local connectors need Claude Desktop open.',
        },
        {
          title: 'Do I need an API key for Cowork?',
          content: 'Not with sign-in. Custom connectors also take an API key, with {api}/mcp as the address and Authorization: Bearer as the way to send it. On a Team or Enterprise plan everyone who uses that connector shares the one key, so sign-in is the better choice there.',
        },
      ],
    },
    vscode: {
      title: 'VS Code MCP: schedule social posts with Copilot | tidlly',
      description: 'Add tidlly to GitHub Copilot in VS Code from Chat: Open Customizations, sign in or read an API key from your environment, and schedule posts from the editor.',
      h1: 'Schedule social posts from VS Code with GitHub Copilot',
      bullets: ['Add tidlly from MCP Servers in Chat: Open Customizations', 'Sign in with tidlly, or read an API key from your environment', 'Copilot Global shares the server with Copilot CLI on the same machine'],
      blurb: 'An HTTP server in Copilot’s MCP Servers',
      methods: {
        oauth: {
          label: 'Sign in (OAuth)',
          how: 'Add the server, then sign in',
          steps: [
            'In VS Code, select Copilot in the Session Target dropdown of a chat session.',
            'Run Chat: Open Customizations from the Command Palette and select MCP Servers. Then select Add Server (+) in the User group.',
            'Choose HTTP (HTTP or Server-Sent Events) and enter the Server URL above.',
            'Enter a unique server ID, such as tadween.',
            'Select Global, then Copilot Global.',
            'Review the server trust request, then finish the sign-in to tidlly in your browser when VS Code asks. If it doesn’t ask, use Authenticate in the session’s server actions.',
          ],
        },
        key: {
          label: 'API key',
          how: 'A key read from your environment',
          steps: [
            'Copy your key from tidlly (Settings, API & MCP) and set TADWEEN_API_KEY in the environment of the machine where Copilot runs, then restart VS Code:',
            'Add tidlly to your personal Copilot configuration, ~/.copilot/mcp-config.json (or $COPILOT_HOME/mcp-config.json if COPILOT_HOME is set):',
            'Run Chat: Open Customizations and select MCP Servers to check that tadween is listed, then ask Copilot to use it.',
          ],
        },
      },
      connect: {
        title: 'Add tidlly as an HTTP server',
        body: 'Under Chat: Open Customizations → MCP Servers, add an HTTP server with this address and save it to Copilot Global. Then sign in to tidlly when VS Code asks.',
      },
      demo: {
        lang: 'en',
        prompt: 'Draft a LinkedIn post for Qolla about the open-source library we released today and save it as a draft for Sunday.',
        tools: [
          { tool: 'integrationList', label: 'Found Qolla on LinkedIn' },
          { tool: 'integrationSchedulePostTool', label: 'Saved 1 draft' },
        ],
        reply: 'The draft is in tidlly for Sunday. Open it there to add an image before you schedule it.',
        posts: [{ net: 'linkedin-page', name: 'Qolla', text: 'We just open-sourced our Arabic date parser…', when: 'Draft · Sun' }],
      },
      ask: {
        prompt: 'Write a LinkedIn post about the changes in this workspace and save it as a draft.',
        reply: 'Saved as a draft on your LinkedIn page. It’s on your tidlly calendar to review.',
        nets: ['linkedin-page'],
      },
      alsoTry: ['List my tidlly channels', 'Show next week’s posts', 'Schedule the release post for Thursday'],
      compare: {
        title: 'Sign in or API key: which should I pick?',
        sub: 'Both reach the same tidlly tools. Sign-in leaves no key to store; a key is read from your environment.',
        head: ['Method', 'Sign in (OAuth)', 'API key'],
        rows: [
          ['Address', '{api}/mcp-oauth-dynamic', '{api}/mcp'],
          ['Where you add it', 'Chat: Open Customizations → MCP Servers → Add Server (+), saved to Copilot Global', 'An mcpServers block in ~/.copilot/mcp-config.json'],
          ['Where the secret lives', 'There is no key: you approve the sign-in in a tidlly window', 'In an environment variable. The file holds ${TADWEEN_API_KEY}, not the key'],
          ['How to switch it off', 'Revoke the app under Settings, Approved apps', 'Rotate the key under Settings, API & MCP'],
        ],
        note: 'These steps use the Copilot harness. The older .vscode/mcp.json format, with servers and inputs prompts, belongs to the deprecated Local harness, and servers that use ${input:…} aren’t forwarded to Copilot sessions.',
      },
      prompts: [
        { tag: 'From the workspace', nets: ['linkedin'], title: 'Post about what changed', text: 'Write a LinkedIn post about the changes in this workspace and save it as a draft.', lang: 'en' },
        { tag: 'Release', nets: ['linkedin-page', 'threads'], title: 'Schedule a release post', text: 'Schedule the release post on our LinkedIn page and a short version on Threads for Thursday at 10:00.', lang: 'en' },
        { tag: 'Check the week', nets: ['linkedin-page', 'youtube'], title: 'See what is going out', text: 'Show me next week’s posts, by day.', lang: 'en' },
        { tag: 'In Arabic', nets: ['linkedin'], title: 'Write in Egyptian Arabic', text: 'اكتب بوست لينكدإن عن المكتبة اللي نزلناها النهارده واحفظه مسودة.', lang: 'ar' },
      ],
      versus: {
        title: 'VS Code, Cursor or Claude Code?',
        sub: 'All three can post to tidlly while you code. This page is for GitHub Copilot in VS Code.',
        items: [
          { name: 'GitHub Copilot in VS Code', body: 'GitHub’s Copilot coding agent inside Microsoft’s VS Code editor. Add tidlly as an HTTP server from MCP Servers, with sign-in or an API key.', href: 'self' },
          { name: 'Cursor', body: 'An AI code editor. Add tidlly to mcp.json and ask its agent from the editor, with sign-in or an API key.', href: 'cursor' },
          { name: 'Claude Code', body: 'Anthropic’s coding agent in the terminal. One claude mcp add command adds tidlly, then you sign in from /mcp.', href: 'claude-code' },
        ],
      },
      notes: [
        'On Copilot Business and Enterprise, the “MCP servers in Copilot” policy is disabled by default, and an organization or enterprise admin must enable it. Copilot Free, Pro, Pro+ and Max aren’t governed by it.',
        'Copilot Global is shared with Copilot CLI on the same machine, but it doesn’t sync across machines. For remote hosts and dev containers, set the server up where Copilot runs.',
        'Don’t commit a key in a shared .mcp.json. VS Code’s docs say a personal config file isn’t a secret store either.',
      ],
      trouble: [
        'VS Code didn’t ask you to sign in: use Authenticate in the session’s server actions.',
        'It doesn’t work on a work account: on Copilot Business and Enterprise, an admin must enable the “MCP servers in Copilot” policy.',
        'With a key: TADWEEN_API_KEY must be set in the environment where Copilot runs. Restart VS Code after you set it, and check that the key wasn’t rotated.',
      ],
      faq: [
        {
          title: 'How do I connect tidlly to GitHub Copilot in VS Code?',
          content: 'With Copilot selected in a chat session, run Chat: Open Customizations, select MCP Servers, then Add Server (+) in the User group. Choose HTTP, enter {api}/mcp-oauth-dynamic and the ID tadween, select Global then Copilot Global, and sign in to tidlly when VS Code asks.',
        },
        {
          title: 'Can I still use .vscode/mcp.json with inputs?',
          content: 'VS Code’s docs now treat the servers format with inputs prompts as the deprecated Local harness format, and servers that use ${input:…} aren’t forwarded to Copilot sessions. Use the steps on this page instead.',
        },
        {
          title: 'Can I keep the key out of the file?',
          content: 'Yes. The key method writes ${TADWEEN_API_KEY} in the header, so the file holds a reference and the key stays in your environment. With sign-in there is no key at all.',
        },
        {
          title: 'My company uses Copilot Business. Will it work?',
          content: 'Only after an organization or enterprise admin enables the “MCP servers in Copilot” policy, which is disabled by default on Business and Enterprise. Copilot Free, Pro, Pro+ and Max aren’t governed by it.',
        },
      ],
    },
    'grok-build': {
      title: 'Grok Build MCP: schedule social posts | tidlly',
      description: 'Add tidlly to Grok Build with one grok mcp add command, sign in in your browser or pass an API key header, and schedule posts about your work from the terminal.',
      h1: 'Schedule social posts with Grok Build',
      bullets: ['One grok mcp add command adds tidlly', 'A browser sign-in on first use, or an API key in a header', 'Post about today’s commits without leaving the terminal'],
      blurb: 'One grok mcp add command in the terminal',
      methods: {
        oauth: {
          label: 'Sign in (OAuth)',
          how: 'Add the server, then sign in',
          steps: [
            'Run the command above in a terminal to add tidlly.',
            'Start grok in your project. tidlly requires OAuth, so a browser sign-in opens on first use; sign in to tidlly and approve access.',
            'To sign in again later, type /mcps, select tadween and press i to authenticate.',
          ],
        },
        key: {
          label: 'API key',
          how: 'A key passed as a header',
          steps: [
            'Copy your key from tidlly (Settings, API & MCP) and put it in an environment variable:',
            'Add tidlly with the key as a header. Inside double quotes your shell fills in the key when the command runs, so the key itself is saved in ~/.grok/config.toml:',
            'Check the configuration and the connection:',
          ],
        },
      },
      connect: {
        title: 'Add tidlly with one command',
        body: 'Run this in a terminal, then start grok. A browser sign-in to tidlly opens the first time Grok Build uses it.',
      },
      demo: {
        lang: 'en',
        prompt: 'Look at today’s commits and schedule a short LinkedIn update for Sett for 17:00.',
        tools: [
          { tool: 'integrationList', label: 'Found Sett on LinkedIn' },
          { tool: 'integrationSchedulePostTool', label: 'Scheduled 1 post' },
        ],
        reply: 'Scheduled for 17:00 today on Sett.',
        posts: [{ net: 'linkedin-page', name: 'Sett', text: 'Shipped today: faster invoices in Arabic…', when: 'Today 17:00' }],
      },
      ask: {
        prompt: 'Write a LinkedIn post from today’s commits and save it as a draft.',
        reply: 'Saved as a draft on your LinkedIn page. It’s on your tidlly calendar to review.',
        nets: ['linkedin-page'],
      },
      alsoTry: ['List my tidlly channels', 'What is scheduled this week?', 'Schedule the launch post for Monday'],
      compare: {
        title: 'Sign in or API key: which should I use?',
        sub: 'Both reach the same tidlly tools. Sign-in stores a token; the key method saves the key itself in Grok Build’s configuration.',
        head: ['Method', 'Sign in (OAuth)', 'API key'],
        rows: [
          ['Address', '{api}/mcp-oauth-dynamic', '{api}/mcp'],
          ['What you run', 'grok mcp add, then start grok and sign in on first use', 'grok mcp add with an Authorization header, then grok mcp doctor tadween'],
          ['Where the secret lives', 'OAuth tokens are stored in ~/.grok/mcp_credentials.json', 'The key is saved in ~/.grok/config.toml when the command runs'],
          ['How to switch it off', 'Revoke Grok Build under Settings, Approved apps', 'Rotate the key under Settings, API & MCP'],
        ],
        note: 'Servers go in ~/.grok/config.toml by default. Add --scope project to write .grok/config.toml in the current folder instead.',
      },
      prompts: [
        { tag: 'From commits', nets: ['linkedin'], title: 'Turn today’s commits into a post', text: 'Write a LinkedIn post from today’s commits and save it as a draft.', lang: 'en' },
        { tag: 'Release note', nets: ['linkedin-page', 'threads'], title: 'Post a release note', text: 'Write a release note post from the last tag and schedule it on our LinkedIn page and Threads for Monday at 9:00.', lang: 'en' },
        { tag: 'Check the week', nets: ['linkedin-page'], title: 'See what is scheduled', text: 'What is scheduled on our LinkedIn page this week?', lang: 'en' },
        { tag: 'In Arabic', nets: ['linkedin'], title: 'Write in Egyptian Arabic', text: 'اكتب بوست لينكدإن قصير عن اللي خلصناه النهارده واحفظه مسودة.', lang: 'ar' },
      ],
      versus: {
        title: 'Grok Build, Cursor or Claude Code?',
        sub: 'Grok Build has a terminal and a desktop app, the Agents Window, which is the former Cursor. This page is for the terminal.',
        items: [
          { name: 'Grok Build', body: 'xAI’s coding agent, run in the terminal as the grok command. One grok mcp add command adds tidlly, with sign-in or an API key.', href: 'self' },
          { name: 'Cursor', body: 'The desktop app, which Grok Build’s docs call the Agents Window. It reads ~/.cursor/mcp.json, and its page has those steps.', href: 'cursor' },
          { name: 'Claude Code', body: 'Anthropic’s coding agent in the terminal. One claude mcp add command adds tidlly, then you sign in from /mcp.', href: 'claude-code' },
        ],
      },
      notes: [
        'You sign in to Grok Build itself with a SpaceXSI account, or with an XAI_API_KEY for CI.',
        'The terminal also loads servers from ~/.claude.json, .cursor/mcp.json and .mcp.json, so a tidlly server set up for Claude Code or Cursor may appear without being added again. grok inspect shows where each came from.',
        'OAuth tokens are stored in ~/.grok/mcp_credentials.json.',
        'Enterprise admins can restrict which MCP servers run, with an MCP allowlist.',
      ],
      trouble: [
        'You need to sign in again: type /mcps, select tadween and press i to authenticate.',
        'With a key: run grok mcp doctor tadween to check the configuration and the connection, and check that the key wasn’t rotated.',
        'Grok Build sees no channels: connect your social accounts in tidlly first, then ask it to list your channels.',
      ],
      faq: [
        {
          title: 'How do I connect tidlly to Grok Build?',
          content: 'Run grok mcp add --transport http tadween {api}/mcp-oauth-dynamic in a terminal, then start grok in your project. A browser sign-in opens on first use; sign in to tidlly and approve access.',
        },
        {
          title: 'Is Grok Build the same as Cursor?',
          content: 'Grok Build’s docs cover two surfaces. The terminal, run as the grok command, is the one on this page. The desktop app, the Agents Window, is the former Cursor and uses ~/.cursor/mcp.json; the Cursor page has its steps.',
        },
        {
          title: 'Where does my API key end up?',
          content: 'Grok Build’s own examples put the header in double quotes, so your shell replaces ${TADWEEN_API_KEY} with the key when the command runs, and the key itself is saved in ~/.grok/config.toml. Keep that file private, or use sign-in, which needs no key.',
        },
        {
          title: 'I already added tidlly to Claude Code or Cursor. Do I add it again?',
          content: 'Maybe not. Grok Build’s terminal also loads servers from ~/.claude.json, .cursor/mcp.json and .mcp.json. Run grok inspect to see where each server came from.',
        },
      ],
    },
    perplexity: {
      title: 'Perplexity MCP connector: schedule social posts | tidlly',
      description: 'Add tidlly to Perplexity as a custom MCP connector from Plugins, sign in, then research a topic and schedule the post. It works in Perplexity Computer too.',
      h1: 'Schedule social posts with Perplexity',
      bullets: ['A custom remote MCP connector, added from Plugins', 'Sign in with tidlly: no Client ID and no API key', 'One connector for Perplexity and Perplexity Computer'],
      blurb: 'Custom MCP connector from Plugins, sign in',
      methods: {
        oauth: {
          label: 'Sign in (OAuth)',
          how: 'A custom remote MCP connector',
          steps: [
            'Open Plugins in the sidebar.',
            'Open Add custom → Add MCP connector, then select Remote in the dialog. In the Mac app it is Add custom → Connector → Add MCP connector.',
            'Enter a Name, for example tidlly, and the MCP server URL above.',
            'Under Advanced, set Authentication to OAuth and Transport to Streamable HTTP. Leave Network access on Public.',
            'Select the acknowledgement checkbox, then select Add.',
            'Select the connector card to start the authentication flow, then sign in to tidlly and approve access. tidlly supports dynamic client registration, so no Client ID or Client Secret is needed.',
            'To use it, select + in the search bar and choose Use a plugin, or mention it with @ in your prompt.',
          ],
        },
      },
      connect: {
        title: 'Add tidlly from Plugins in Perplexity',
        body: 'In Plugins, add a remote MCP connector with this address, OAuth and Streamable HTTP. Then select its card and sign in to tidlly.',
      },
      demo: {
        lang: 'en',
        prompt: 'Summarise this week’s news on fintech rules in Egypt into a LinkedIn post for Rakeeza and schedule it for Thursday at 10:00.',
        tools: [
          { tool: 'integrationList', label: 'Found Rakeeza on LinkedIn' },
          { tool: 'integrationSchedulePostTool', label: 'Scheduled 1 post' },
        ],
        reply: 'Scheduled for Thursday at 10:00, with the three sources listed at the end of the post.',
        posts: [{ net: 'linkedin-page', name: 'Rakeeza', text: 'Three changes to fintech rules this week…', when: 'Thu 10:00' }],
      },
      ask: {
        prompt: 'Turn your last answer into a LinkedIn post for our page and schedule it for tomorrow at 9:00.',
        reply: 'Done. It’s scheduled on your LinkedIn page for 09:00 tomorrow, with the sources at the end.',
        nets: ['linkedin-page'],
      },
      alsoTry: ['List my tidlly channels', 'What’s on my calendar next week?', 'Save it as a draft instead'],
      compare: {
        title: 'Who can add tidlly in Perplexity?',
        sub: 'Perplexity’s help center says who can add a custom connector. It is less exact about plans.',
        head: ['Account', 'Custom connectors', 'Who adds tidlly'],
        rows: [
          ['Your own account', 'Perplexity says some custom MCP servers are limited to Pro, Max or Enterprise, and doesn’t say which', 'You, from Plugins → Add custom'],
          ['A member of an Enterprise organization', 'Off by default', 'You, once an administrator turns on Allow members to add custom connectors'],
          ['A whole Enterprise organization', 'Yes. New ones start turned off', 'An administrator, under Organization settings → Connectors → Custom connector'],
        ],
        note: 'From Perplexity’s help center, linked above. Plans change, so check it for the current list.',
      },
      prompts: [
        { tag: 'Research, then post', nets: ['linkedin'], title: 'Research a topic into a post', text: 'Research what changed in fintech rules in Egypt this week and draft a LinkedIn post for my profile, with the sources.', lang: 'en' },
        { tag: 'From an answer', nets: ['linkedin-page', 'facebook'], title: 'Turn an answer into posts', text: 'Turn your last answer into a post for our LinkedIn page and our Facebook page, and schedule both for tomorrow at 9:00.', lang: 'en' },
        { tag: 'Weekly digest', nets: ['linkedin-page'], title: 'Draft a weekly digest', text: 'Find this week’s five biggest stories in our industry and save a digest post as a draft for Sunday.', lang: 'en' },
        { tag: 'In Arabic', nets: ['linkedin'], title: 'Write in Egyptian Arabic', text: 'ابحث عن أخبار السوق الأسبوع ده واكتب منها بوست لينكدإن بالعربي.', lang: 'ar' },
      ],
      versus: {
        title: 'Perplexity, ChatGPT or Claude?',
        sub: 'This page is for Perplexity, and for Perplexity Computer, which shares its Plugins page.',
        items: [
          { name: 'Perplexity', body: 'Perplexity’s AI answer engine and its Perplexity Computer agent, on web, desktop and mobile. They share one Plugins page: add tidlly there as a custom remote connector and sign in.', href: 'self' },
          { name: 'ChatGPT', body: 'OpenAI’s chat assistant. Add tidlly there as a custom MCP server from Plugins in ChatGPT on the web, and sign in.', href: 'chatgpt' },
          { name: 'Claude', body: 'The chat assistant on claude.ai and Claude Desktop. Add tidlly there as a custom connector and ask in the chat.', href: 'claude' },
        ],
      },
      notes: [
        'A connector you connect is connected for your account everywhere, including in Perplexity Computer.',
        'Perplexity says some custom MCP servers are limited to Pro, Max or Enterprise, but doesn’t say which plans include them.',
        'In an Enterprise organization, members can add their own connectors only after an administrator turns on Allow members to add custom connectors, which is off by default.',
        'The form’s API Key option doesn’t document how the key is sent, and the form has no field for custom headers. Use OAuth.',
      ],
      trouble: [
        'You can’t add a custom connector: your plan may not include custom MCP servers, or your Enterprise administrator hasn’t allowed members to add them.',
        'The connector won’t connect: check that the address ends in /mcp-oauth-dynamic, that Authentication is OAuth and that Transport is Streamable HTTP.',
        'Perplexity doesn’t use tidlly: select + in the search bar and choose Use a plugin, or mention the connector with @.',
      ],
      faq: [
        {
          title: 'How do I connect tidlly to Perplexity?',
          content: 'Open Plugins, then Add custom → Add MCP connector, and select Remote. Enter a name and {api}/mcp-oauth-dynamic, set Authentication to OAuth and Transport to Streamable HTTP under Advanced, select the acknowledgement checkbox and Add. Then select the connector card and sign in to tidlly.',
        },
        {
          title: 'Does it work in Perplexity Computer?',
          content: 'Yes. Connectors are on the Plugins page in Perplexity Computer, and a connector you connect is connected for your account everywhere, including there.',
        },
        {
          title: 'Do I need an API key or a Client ID?',
          content: 'No. Choose OAuth. tidlly supports dynamic client registration, so Perplexity needs no Client ID or Client Secret. The form has an API Key option too, but Perplexity doesn’t document how that key is sent, so this page doesn’t use it.',
        },
        {
          title: 'Which Perplexity plan do I need?',
          content: 'Perplexity’s help center says some connectors and custom MCP servers are limited to Pro, Max or Enterprise, and doesn’t say which. Check the help center, linked above, for your plan.',
        },
      ],
    },
    claude: {
      title: 'Claude MCP connector: schedule social posts | tidlly',
      description: 'Add tidlly to Claude as a custom connector on the web or desktop, sign in, and ask Claude to write and schedule social posts. Steps and example prompts.',
      h1: 'Schedule social posts with Claude',
      bullets: ['A custom connector on claude.ai and Claude Desktop', 'Plan, write and schedule social posts by asking', 'Sign in with tidlly, or use an API key'],
      blurb: 'Custom connector on the web and desktop',
      methods: {
        oauth: {
          label: 'Sign in (OAuth)',
          how: 'A custom connector, on the web or desktop',
          steps: [
            'Go to Customize → Connectors (claude.ai/customize/connectors), on the web or in Claude Desktop.',
            'Click + Add, then Add custom connector.',
            'Enter the remote MCP server URL above, then click Continue.',
            'Check the name Claude filled in, for example tidlly.',
            'Under Sign-in method, choose OAuth.',
            'For how Claude identifies itself, choose Automatic registration (DCR). Some dialogs call it Register automatically.',
            'Click Add.',
            'If the connector shows Connect, click it and sign in to tidlly.',
            'In a chat, click + then Connectors, and turn tidlly on for that conversation.',
          ],
        },
        key: {
          label: 'API key',
          how: 'The same connector, with your key',
          steps: [
            'Go to Customize → Connectors (claude.ai/customize/connectors), on the web or in Claude Desktop.',
            'Click + Add, then Add custom connector.',
            'Enter this remote MCP server URL, then click Continue:',
            'Check the name Claude filled in, for example tidlly.',
            'Under Sign-in method, choose API key.',
            'Paste your tidlly API key (Settings, API & MCP). Under Send as, choose Authorization: Bearer. Claude adds “Bearer” for you, so enter the key alone:',
            'Click Add.',
            'In a chat, click + then Connectors, and turn tidlly on for that conversation.',
          ],
        },
      },
      connect: {
        title: 'Paste one address into Claude',
        body: 'Paste this address in Claude under Customize → Connectors → Add custom connector, choose OAuth, then sign in to tidlly when Claude asks.',
      },
      demo: {
        lang: 'en',
        prompt: 'Plan three posts for Cairo Coffee Co. next week on Facebook, Instagram and LinkedIn, one in Arabic, and schedule them Monday, Wednesday and Friday at 8:30.',
        tools: [
          { tool: 'integrationList', label: 'Found Cairo Coffee Co. on Facebook, Instagram and LinkedIn' },
          { tool: 'integrationSchedulePostTool', label: 'Scheduled 3 posts' },
        ],
        reply: 'All three are on your calendar. The Wednesday post, on Instagram, is in Arabic.',
        posts: [
          { net: 'facebook', name: 'Cairo Coffee Co.', text: 'New single origin from Sidamo…', when: 'Mon 08:30' },
          { net: 'instagram', name: 'Cairo Coffee Co.', text: 'جلسة تذوق يوم الخميس الساعة ٦…', when: 'Wed 08:30' },
          { net: 'linkedin-page', name: 'Cairo Coffee Co.', text: 'Meet the team behind our new roastery…', when: 'Fri 08:30' },
        ],
      },
      ask: {
        prompt: 'Schedule a post to our LinkedIn page for tomorrow at 9:00 welcoming Mona to the team. Keep it warm and short.',
        reply: 'Done. I found your LinkedIn page and scheduled it for 09:00 tomorrow. Want an Arabic version for Thursday too?',
        nets: ['linkedin-page'],
      },
      alsoTry: ['List my tidlly channels', 'Plan next week on Instagram', 'Save it as a draft instead'],
      compare: {
        title: 'Which Claude plans can add tidlly?',
        sub: 'tidlly connects to Claude as a custom connector. Free, Pro, Max, Ultra, Team and Enterprise can all add one; who adds it depends on the plan.',
        head: ['Claude plan', 'Custom connectors', 'Who adds tidlly'],
        rows: [
          ['Free', 'Yes, one custom connector', 'You, under Customize → Connectors'],
          ['Pro, Max and Ultra', 'Yes', 'You, under Customize → Connectors'],
          ['Team', 'Yes', 'An owner or primary owner, under Organization settings → Connectors; then each member clicks Connect'],
          ['Enterprise', 'Yes', 'An owner, a primary owner or a custom role that manages Libraries, under Organization settings → Connectors; then each member clicks Connect'],
        ],
        note: 'Claude connects from Anthropic’s servers, not from your computer, so a connector you add works on claude.ai and Claude Desktop, and in Cowork where your plan includes it. Claude’s help center, linked above, has the current plans.',
      },
      prompts: [
        { tag: 'Plan a week', nets: ['facebook', 'instagram', 'linkedin'], title: 'Plan your social week', text: 'Plan three posts for next week from these notes, one each on Facebook, Instagram and LinkedIn, and schedule them Monday, Wednesday and Friday at 8:30.', lang: 'en' },
        { tag: 'From notes', nets: ['linkedin'], title: 'Turn notes into a post', text: 'Write a LinkedIn post from these meeting notes and save it as a draft for Monday.', lang: 'en' },
        { tag: 'Check the calendar', nets: ['instagram', 'youtube'], title: 'See what is going out', text: 'Show every post scheduled for next week, by day.', lang: 'en' },
        { tag: 'In Arabic', nets: ['threads'], title: 'Write in Egyptian Arabic', text: 'اكتب بوست على ثريدز عن العرض الجديد وحطه مسودة يوم الخميس.', lang: 'ar' },
      ],
      versus: {
        title: 'Claude, Claude Code or Cowork: which one is this?',
        sub: 'They are three Anthropic products, and each can connect to tidlly. This page is for Claude, the chat assistant.',
        items: [
          { name: 'Claude', body: 'The chat assistant on claude.ai and Claude Desktop. Add tidlly as a custom connector and ask in the chat. No terminal and no key.', href: 'self' },
          { name: 'Claude Code', body: 'Anthropic’s coding agent in the terminal. One claude mcp add command adds tidlly, then you sign in from /mcp.', href: 'claude-code' },
          { name: 'Cowork', body: 'Claude’s workspace for multi-step tasks, on the web, desktop and mobile. Once you add tidlly in Claude, the same connector is available in Cowork.', href: 'claude-cowork' },
        ],
      },
      notes: [
        'Custom connectors work on Claude’s Free, Pro, Max, Ultra, Team and Enterprise plans. The Free plan allows one custom connector.',
        'Claude connects from Anthropic’s servers, so the same connector works on claude.ai and Claude Desktop, and in Cowork where your plan includes it.',
        'You can’t edit a custom connector’s address or credentials. To change them, remove it and add it again.',
      ],
      trouble: [
        'Claude sees no channels: connect your social accounts in tidlly first, then ask Claude to list your channels.',
        'tidlly isn’t in the chat: click + → Connectors and turn tidlly on for this chat.',
        'Claude asks you to sign in again: open Customize → Connectors, click Connect on tidlly and approve your workspace once more.',
      ],
      faq: [
        {
          title: 'How do I connect tidlly to Claude?',
          content: 'In Claude, go to Customize → Connectors, click + Add, then Add custom connector. Enter {api}/mcp-oauth-dynamic and click Continue, choose OAuth as the sign-in method and Automatic registration (DCR), click Add, and sign in to tidlly to approve your workspace.',
        },
        {
          title: 'Do I need an API key for Claude?',
          content: 'Not with sign-in: you sign in to tidlly in a window and approve it. Claude’s custom connectors also take an API key, with {api}/mcp as the address and Authorization: Bearer as the way to send it. On a Team or Enterprise plan everyone who uses that connector shares the one key, so sign-in is the better choice there.',
        },
        {
          title: 'Which OAuth client option should I pick?',
          content: 'Choose Automatic registration (DCR), which some dialogs call Register automatically. tidlly supports dynamic client registration, so Claude registers itself the first time it connects.',
        },
        {
          title: 'What’s the difference between Claude, Claude Code and Cowork?',
          content: 'Claude is the chat assistant on the web, desktop and mobile. Cowork is Claude’s workspace for multi-step tasks, and it can use the same connector. Claude Code is the coding agent in your terminal, with its own one-line setup.',
        },
      ],
    },
    gemini: {
      title: 'Gemini MCP: schedule social posts from Gemini | tidlly',
      description: 'Add tidlly to the Gemini app as a custom app, sign in, and ask Gemini to write and schedule social posts. For personal Google Accounts in the US, in English.',
      h1: 'Schedule social posts with Gemini',
      bullets: ['A custom app, added under Connected Apps in the Gemini web app', 'Draft, check and schedule social posts by asking', 'Only in the US, for people 18 or over, with a personal Google Account, in English, with History on'],
      blurb: 'Custom app in the Gemini web app, in the US only',
      methods: {
        oauth: {
          label: 'Sign in (OAuth)',
          how: 'A custom app in the Gemini web app',
          steps: [
            'On your computer, go to gemini.google.com.',
            'At the bottom, click Settings, then Connected Apps. If you don’t find Connected Apps, first click Personal Intelligence, then Connected Apps.',
            'Under Custom apps, use the Add a custom app link to get started field, or click Add a custom app if you’ve already connected one.',
            'Enter the MCP server URL above. tidlly supports Dynamic Client Registration, so you don’t need to open Advanced features or enter credentials.',
            'Click Next and follow the on-screen instructions to sign in to tidlly and approve access.',
            'In a chat, type @ and select the tidlly app to make sure Gemini uses it.',
          ],
        },
      },
      connect: {
        title: 'Paste one address into Gemini',
        body: 'In the Gemini web app, open Settings, then Connected Apps, and add a custom app with this address. Click Next, then sign in to tidlly.',
      },
      demo: {
        lang: 'en',
        prompt: 'Write an Instagram post for Sahel Bakery about our weekend brunch menu and schedule it for Friday at 10:00.',
        tools: [
          { tool: 'integrationList', label: 'Found Sahel Bakery on Instagram' },
          { tool: 'integrationSchedulePostTool', label: 'Scheduled 1 post' },
        ],
        reply: 'Scheduled, once you confirmed it. It goes out on Sahel Bakery on Friday at 10:00.',
        posts: [{ net: 'instagram', name: 'Sahel Bakery', text: 'Weekend brunch is back: shakshuka, fresh simit…', when: 'Fri 10:00' }],
      },
      ask: {
        prompt: 'What is going out on our Facebook page this week?',
        reply: 'Two posts: Tuesday at 09:00 and Thursday at 18:30. Want me to draft one for Saturday?',
        nets: ['facebook'],
      },
      alsoTry: ['List my tidlly channels', 'Save a draft for Thursday', 'Turn this note into a post'],
      compare: {
        title: 'Who can add tidlly to Gemini today?',
        sub: 'Google’s help page lists what custom apps in Gemini need. tidlly is a custom app, so all of it applies.',
        head: ['Requirement', 'Google’s help page says', 'What that means'],
        rows: [
          ['Country and age', 'You must be 18 or over and in the US', 'Outside the US, Gemini doesn’t offer custom apps'],
          ['Google Account', 'A personal account; not a work or school account for now', 'Add tidlly from a personal account'],
          ['Language and History', 'English only for now, and History must be on', 'Custom apps are unavailable while History is off'],
          ['Where you add it', 'Only in the Gemini web app', 'Once connected, tidlly also works in the Gemini mobile app'],
          ['Sign-in', 'Dynamic Client Registration, or OAuth credentials you enter yourself', 'Gemini registers itself with tidlly; there is no API-key option'],
        ],
        note: 'From Google’s help page, linked above. It marks the account and language limits “for now”, so check it for the current list.',
      },
      prompts: [
        { tag: 'Plan a week', nets: ['facebook', 'instagram'], title: 'Plan your social week', text: 'Plan three posts for next week from these notes, on Facebook and Instagram, and schedule them Monday, Wednesday and Friday at 9:00.', lang: 'en' },
        { tag: 'Check the week', nets: ['instagram', 'youtube'], title: 'See what is scheduled', text: 'What is scheduled on Instagram and YouTube this week?', lang: 'en' },
        { tag: 'Draft first', nets: ['linkedin-page'], title: 'Save a draft to review', text: 'Save a draft for our LinkedIn page about the new branch for Thursday. Don’t schedule it yet.', lang: 'en' },
        { tag: 'An Arabic post', nets: ['facebook'], title: 'Ask for a post in Arabic', text: 'Write a Facebook post in Egyptian Arabic about our Ramadan opening hours and save it as a draft.', lang: 'en' },
      ],
      versus: {
        title: 'Gemini, ChatGPT or Claude?',
        sub: 'Three chat assistants that can add tidlly as a remote MCP server. This page is for Gemini, Google’s assistant.',
        items: [
          { name: 'Gemini', body: 'Google’s chat assistant on gemini.google.com and in the Gemini mobile app. Add tidlly as a custom app on the web, then type @ to use it. In the US only.', href: 'self' },
          { name: 'ChatGPT', body: 'OpenAI’s chat assistant. Add tidlly as a custom MCP server from Plugins; OpenAI documents it for Business, Enterprise and Edu.', href: 'chatgpt' },
          { name: 'Claude', body: 'Anthropic’s chat assistant. Add tidlly as a custom connector on the web or desktop, with sign-in or an API key.', href: 'claude' },
        ],
      },
      notes: [
        'Google offers custom apps in Gemini only if you are 18 or over and in the US, with a personal Google Account, in English. Work and school accounts can’t use them for now.',
        'History must be on. Custom apps are unavailable when it’s off.',
        'You can connect a custom app only in the Gemini web app. Once connected, it also works in the Gemini mobile app.',
        'Gemini asks you to confirm before any write action, such as scheduling a post.',
      ],
      trouble: [
        'There is no Connected Apps: click Personal Intelligence first. Custom apps need a personal Google Account, in the US, in English, with History on.',
        'Gemini doesn’t use tidlly: type @ in the chat and select the tidlly app.',
        'The sign-in doesn’t start: check that the address ends in /mcp-oauth-dynamic and leave Advanced features closed. Gemini can’t send an API key.',
        'Gemini sees no channels: connect your social accounts in tidlly first, then ask it to list your channels.',
      ],
      faq: [
        {
          title: 'How do I connect tidlly to Gemini?',
          content: 'On your computer, go to gemini.google.com, click Settings, then Connected Apps. Under Custom apps, add a custom app with the address {api}/mcp-oauth-dynamic, click Next, and sign in to tidlly to approve access. In a chat, type @ and select the tidlly app.',
        },
        {
          title: 'Who can use custom apps in Gemini?',
          content: 'Google’s help page says you must be 18 or over and in the US, with a personal Google Account, and that custom apps are English only for now. Work and school accounts can’t use them yet, and History must be on.',
        },
        {
          title: 'Do I need an API key for Gemini?',
          content: 'No. Google’s help page offers two ways to sign in, Dynamic Client Registration or OAuth credentials you enter yourself, and no custom header, so Gemini can’t send a tidlly API key. tidlly supports Dynamic Client Registration, so you only sign in and approve.',
        },
        {
          title: 'Does it work in the Gemini mobile app?',
          content: 'You add tidlly in the Gemini web app. Once it is connected, it also works in the Gemini mobile app.',
        },
        {
          title: 'Is this page about Gemini CLI?',
          content: 'No. It is about the Gemini app. Google’s notice for Gemini Code Assist for individuals says those accounts can no longer use the Login with Google option to access Gemini CLI, so this page gives no steps for it.',
        },
      ],
    },
    'grok-bot': {
      title: 'Grok Bot MCP: schedule social posts with Grok Bot | tidlly',
      description: 'Add tidlly to Grok Bot as a custom connector in the desktop app, sign in or send an API key in a header, and ask your Bot to write and schedule social posts.',
      h1: 'Schedule social posts with Grok Bot',
      bullets: ['A custom connector, added from Connect apps in the Grok Bot desktop app', 'Sign in with tidlly, or send an API key in a header', 'Grok Bot comes with Premium, Super and Ultra on The X Subscription, not Plus'],
      blurb: 'Custom connector in the desktop app',
      methods: {
        oauth: {
          label: 'Sign in (OAuth)',
          how: 'A custom connector in the desktop app',
          steps: [
            'In the Grok Bot desktop app, open Connect apps from the sidebar and choose Add a custom connector at the bottom.',
            'Enter a Name, such as tidlly, and pick the Type Remote HTTPS.',
            'Enter the address above as the Server URL. Leave the OAuth Client ID empty: tidlly supports Dynamic Client Registration.',
            'Choose Add plugin to save it.',
            'When Grok Bot asks you to Authorize or Authenticate, finish the tidlly sign-in in your browser. If the app shows Needs auth, open it and choose Authenticate.',
            'Confirm tidlly appears under Installed. In a chat, type @ to attach it to a task.',
          ],
        },
        key: {
          label: 'API key',
          how: 'The same connector, with your key in a header',
          steps: [
            'In the Grok Bot desktop app, open Connect apps and choose Add a custom connector at the bottom.',
            'Enter a Name, pick the Type Remote HTTPS, and enter this address as the Server URL:',
            'Under HTTP headers, add an Authorization header whose value is Bearer followed by your tidlly API key (Settings, API & MCP):',
            'Choose Add plugin to save it.',
          ],
        },
      },
      connect: {
        title: 'Add tidlly as a custom connector',
        body: 'In the Grok Bot desktop app, open Connect apps and choose Add a custom connector. Pick Remote HTTPS, paste this address as the Server URL, then sign in to tidlly when Grok Bot asks.',
      },
      demo: {
        lang: 'en',
        prompt: 'Write this week’s product digest as a LinkedIn post for the Rakeeza page and schedule it for Monday at 9:00.',
        tools: [
          { tool: 'integrationList', label: 'Found Rakeeza on LinkedIn' },
          { tool: 'integrationSchedulePostTool', label: 'Scheduled 1 post' },
        ],
        reply: 'Scheduled for Monday at 09:00 on the Rakeeza page. It opens with this week’s three updates.',
        posts: [{ net: 'linkedin-page', name: 'Rakeeza', text: 'This week at Rakeeza: three updates…', when: 'Mon 09:00' }],
      },
      ask: {
        prompt: 'Save a Threads draft about Thursday’s webinar. Don’t schedule it yet.',
        reply: 'Saved as a draft for Thursday on Threads. It’s on your tidlly calendar to review.',
        nets: ['threads'],
      },
      alsoTry: ['List my tidlly channels', 'What is scheduled next week?', 'Post the digest to Facebook too'],
      compare: {
        title: 'Sign in or API key: which should I use?',
        sub: 'Both reach the same tidlly tools, from the same Add a custom connector form. Sign-in leaves no key to store.',
        head: ['Method', 'Sign in (OAuth)', 'API key'],
        rows: [
          ['Address', '{api}/mcp-oauth-dynamic', '{api}/mcp'],
          ['What you fill in', 'A Name, the Type Remote HTTPS and the Server URL; the OAuth Client ID stays empty', 'A Name, the Type Remote HTTPS, the Server URL and an Authorization header under HTTP headers'],
          ['Where the secret lives', 'There is no key: you approve Grok Bot in a tidlly window', 'In the connector’s HTTP headers'],
          ['How to switch it off', 'Revoke Grok Bot under Settings, Approved apps', 'Rotate the key under Settings, API & MCP'],
        ],
        note: 'A connected app is account-wide: every Bot you run can use it. On a team, the team’s connector policy decides whether the server is allowed.',
      },
      prompts: [
        { tag: 'Weekly digest', nets: ['linkedin-page'], title: 'Post the week’s digest', text: 'Write this week’s product digest as a LinkedIn post for our company page and schedule it for Monday at 9:00.', lang: 'en' },
        { tag: 'Check the week', nets: ['facebook', 'instagram'], title: 'See what is going out', text: 'List everything scheduled on Facebook and Instagram next week, by day.', lang: 'en' },
        { tag: 'Draft first', nets: ['threads'], title: 'Save a draft to review', text: 'Save a Threads draft about Thursday’s webinar. Don’t schedule it yet.', lang: 'en' },
        { tag: 'In Arabic', nets: ['facebook'], title: 'Write in Egyptian Arabic', text: 'اكتب بوست فيسبوك عن ملخص الأسبوع وجدوله يوم الحد الساعة ١٠ الصبح.', lang: 'ar' },
      ],
      versus: {
        title: 'Grok Bot, Grok Build or an OpenAI dot?',
        sub: 'Grok Bot and Grok Build are both from xAI. This page is for Grok Bot, the always-on agent.',
        items: [
          { name: 'Grok Bot', body: 'xAI’s always-on agent that works on its own cloud computer. You reach it from a desktop app, mobile, Slack, Microsoft Teams or X, and add tidlly as a custom connector.', href: 'self' },
          { name: 'Grok Build', body: 'xAI’s coding agent, run in the terminal as the grok command; its desktop app is the former Cursor. It connects to tidlly as a remote MCP server.', href: 'grok-build' },
          { name: 'OpenAI dots', body: 'OpenAI’s always-on agent inside ChatGPT. OpenAI doesn’t say whether a dot can use a custom MCP plugin, so its page says where things stand.', href: 'openai-dots' },
        ],
      },
      notes: [
        'Grok Bot is included on The X Subscription’s Premium, Super and Ultra plans, not Plus. Legacy Grok Build paid plans, self-serve Teams and linked SuperGrok or X Premium+ subscriptions also give access.',
        'The custom connector form is in the desktop app. A Bot can also add an MCP server by URL if you ask it in chat.',
        'On a team, Grok Bot inherits the team’s connector policy. A blocked server shows Disabled by team admin, and Enterprise teams can use an MCP allowlist.',
        'A connected app is account-wide: every Bot you run can use it.',
        'xAI’s docs say the OAuth Client ID is optional and that Dynamic Client Registration is supported, and they name the HTTP headers field without showing its layout. The sign-in prompts in step 5 are the ones they describe for apps from the catalog.',
      ],
      trouble: [
        'tidlly shows Needs auth: open it, choose Authenticate and finish the sign-in in your browser.',
        'tidlly shows Disabled by team admin: your team’s connector policy blocks the server. Ask an admin to allow it.',
        'With a key: the Authorization header’s value must be Bearer, a space, then the key, and the key must not have been rotated.',
        'Grok Bot sees no channels: connect your social accounts in tidlly first, then ask it to list your channels.',
      ],
      faq: [
        {
          title: 'How do I connect tidlly to Grok Bot?',
          content: 'In the Grok Bot desktop app, open Connect apps and choose Add a custom connector. Enter a Name, pick the Type Remote HTTPS, enter {api}/mcp-oauth-dynamic as the Server URL and choose Add plugin. Then finish the tidlly sign-in in your browser when Grok Bot asks.',
        },
        {
          title: 'Which plans include Grok Bot?',
          content: 'xAI’s docs say Grok Bot is included on The X Subscription’s Premium, Super and Ultra plans, and that the Plus plan doesn’t include it. Legacy Grok Build paid plans, self-serve Teams and linked SuperGrok or X Premium+ subscriptions also give access.',
        },
        {
          title: 'Sign in or API key: which should I use?',
          content: 'Sign in is simpler and there is no key to store. Grok Bot’s custom connectors also take custom HTTP headers, so you can use {api}/mcp with an Authorization header that carries your tidlly API key.',
        },
        {
          title: 'Do I add tidlly to every Bot?',
          content: 'No. A connected app is account-wide, so every Bot you run can use it. In a chat, type @ to attach tidlly to a task.',
        },
      ],
    },
    'kimi-code': {
      title: 'Kimi Code MCP: schedule LinkedIn posts | tidlly',
      description: 'Add tidlly to Kimi Code in ~/.kimi-code/mcp.json, with an API key read from your environment or a browser sign-in, and schedule posts about what you ship.',
      h1: 'Schedule LinkedIn and social posts with Kimi Code',
      bullets: ['One entry in ~/.kimi-code/mcp.json', 'An API key read from your environment, or a sign-in with /mcp-config login', 'Turn a changelog or a release into posts without leaving the terminal'],
      blurb: 'One entry in mcp.json',
      methods: {
        key: {
          label: 'API key',
          how: 'A key read from your environment',
          steps: [
            'Create an API key in tidlly (Settings, API & MCP) and add the entry above to ~/.kimi-code/mcp.json. bearerTokenEnvVar names the environment variable that holds the key.',
            'Set the variable in the shell you start Kimi Code from: export TADWEEN_API_KEY=<your-api-key>. Then run kimi to start a new session.',
            'Run /mcp to check that tadween is connected.',
          ],
        },
        oauth: {
          label: 'Sign in (OAuth)',
          how: 'With a browser sign-in instead',
          steps: [
            'Add tidlly to your user-level config, ~/.kimi-code/mcp.json, or run /mcp-config in Kimi Code to add it interactively. An entry with a url and no transport is an HTTP server:',
            'Start a new Kimi Code session, then authorize in the browser:',
            'Run /mcp to check that tadween is connected.',
          ],
        },
      },
      connect: {
        title: 'Add tidlly to mcp.json',
        body: 'Add this to ~/.kimi-code/mcp.json, set TADWEEN_API_KEY in your shell and start a new Kimi Code session. Only the variable’s name is in the file, never the key.',
      },
      demo: {
        lang: 'en',
        prompt: 'Read CHANGELOG.md, write a LinkedIn post about v3.1 for the Daftar page and schedule it for Tuesday at 10:00.',
        tools: [
          { tool: 'integrationList', label: 'Found Daftar on LinkedIn' },
          { tool: 'integrationSchedulePostTool', label: 'Scheduled 1 post' },
        ],
        reply: 'Scheduled for Tuesday at 10:00 on the Daftar page. It covers the three biggest changes in 3.1.',
        posts: [{ net: 'linkedin-page', name: 'Daftar', text: 'Daftar 3.1 is out: offline invoices…', when: 'Tue 10:00' }],
      },
      ask: {
        prompt: 'Summarise what changed since the last tag as a Threads post and save it as a draft.',
        reply: 'Saved as a draft on Threads. It’s on your tidlly calendar to review.',
        nets: ['threads'],
      },
      alsoTry: ['List my tidlly channels', 'What is scheduled this week?', 'Turn the release notes into a post'],
      compare: {
        title: 'API key or sign-in: which should I use?',
        sub: 'Both reach the same tidlly tools. Kimi Code’s documentation spells out the key entry in full, so this page leads with it.',
        head: ['Method', 'API key', 'Sign in (OAuth)'],
        rows: [
          ['Address', '{api}/mcp', '{api}/mcp-oauth-dynamic'],
          ['What goes in mcp.json', 'The address and bearerTokenEnvVar, the name of the variable that holds the key', 'The address only'],
          ['How you authorize', 'Set TADWEEN_API_KEY in the shell you start Kimi Code from', 'Run /mcp-config login tadween and approve in the browser'],
          ['How to switch it off', 'Rotate the key under Settings, API & MCP', 'Revoke Kimi Code under Settings, Approved apps'],
        ],
        note: 'Kimi Code’s documentation doesn’t say how it registers itself for OAuth, and tidlly’s sign-in address relies on dynamic client registration. If /mcp-config login doesn’t complete, use the key.',
      },
      prompts: [
        { tag: 'Release note', nets: ['linkedin-page'], title: 'Turn a release into a post', text: 'Read CHANGELOG.md and write a LinkedIn post about the newest release for our company page. Schedule it for tomorrow at 9:00.', lang: 'en' },
        { tag: 'Since the last tag', nets: ['threads'], title: 'Summarise what changed', text: 'Summarise what changed since the last tag as a Threads post and save it as a draft.', lang: 'en' },
        { tag: 'Check the week', nets: ['linkedin-page', 'facebook'], title: 'See what is scheduled', text: 'What is scheduled on our LinkedIn page and on Facebook this week?', lang: 'en' },
        { tag: 'In Arabic', nets: ['linkedin'], title: 'Write in Egyptian Arabic', text: 'اقرا CHANGELOG.md واكتب بوست لينكدإن بالعربي عن الإصدار الجديد واحفظه مسودة.', lang: 'ar' },
      ],
      versus: {
        title: 'Kimi Code, Claude Code or Cursor?',
        sub: 'Three coding agents that can post to tidlly while you work. This page is for Kimi Code, from Moonshot AI.',
        items: [
          { name: 'Kimi Code', body: 'Moonshot AI’s terminal coding agent, Kimi Code CLI. Add tidlly to ~/.kimi-code/mcp.json, with a key read from your environment or a browser sign-in.', href: 'self' },
          { name: 'Claude Code', body: 'Anthropic’s coding agent in the terminal. One claude mcp add command adds tidlly, then you sign in from /mcp.', href: 'claude-code' },
          { name: 'Cursor', body: 'An AI code editor. Add tidlly to mcp.json and ask its agent from the editor, with sign-in or an API key.', href: 'cursor' },
        ],
      },
      notes: [
        'Kimi Code needs a Kimi membership at Plus or above (the Go tier has no coding quota), or a Kimi Platform API key chosen at /login.',
        'Instead of bearerTokenEnvVar, the entry can carry "headers": { "Authorization": "Bearer <your-api-key>" }, which writes the key in the file.',
        'Editing mcp.json applies only to sessions started afterwards.',
        'A project-level .kimi-code/mcp.json is enabled only in trusted workspaces.',
      ],
      trouble: [
        'tadween isn’t listed under /mcp: mcp.json is read when a session starts, so start a new one.',
        'With a key: TADWEEN_API_KEY must be set in the shell you start Kimi Code from, and the key must not have been rotated.',
        'The browser sign-in doesn’t complete: use the key method. Kimi Code’s documentation doesn’t say how it registers itself for OAuth.',
        'Kimi Code sees no channels: connect your social accounts in tidlly first, then ask it to list your channels.',
      ],
      faq: [
        {
          title: 'How do I connect tidlly to Kimi Code?',
          content: 'Add a tadween entry to ~/.kimi-code/mcp.json with the url {api}/mcp and bearerTokenEnvVar set to TADWEEN_API_KEY. Set that variable to your tidlly API key in the shell you start Kimi Code from, start a new session, and run /mcp to check that tadween is connected.',
        },
        {
          title: 'Why does this page lead with the API key?',
          content: 'Kimi Code’s documentation gives the key entry in full. It also documents an OAuth sign-in, /mcp-config login, but not how Kimi Code registers itself with the server. tidlly’s sign-in address is expected to work; it isn’t confirmed in Moonshot AI’s docs, so the key comes first.',
        },
        {
          title: 'Can I keep the key out of mcp.json?',
          content: 'Yes. With bearerTokenEnvVar the file holds only the variable’s name, and Kimi Code reads the key from your environment. With the browser sign-in there is no key at all.',
        },
        {
          title: 'Does this work in the Kimi app?',
          content: 'These steps are for Kimi Code. The Kimi app’s Plugin Builder, in Kimi Work, can turn an MCP server into a personal plugin from a chat prompt, but Moonshot AI documents no exact steps or credential format for it.',
        },
      ],
    },
    'deepseek-harness': {
      title: 'DeepSeek Harness MCP: schedule social posts | tidlly',
      description: 'Add tidlly to DeepSeek Harness (dsh) with one overlay file and an API key, then schedule social posts from a session. A developer preview, with a key only.',
      h1: 'Schedule social posts with DeepSeek Harness',
      bullets: ['One overlay file adds tidlly as a remote MCP server', 'A developer preview: DeepSeek warns that the config may change', 'API key only: there is no sign-in for a server you add yourself'],
      blurb: 'One overlay file and an API key (developer preview)',
      methods: {
        key: {
          label: 'API key',
          how: 'An overlay file, with your key in the environment',
          steps: [
            'Create an API key in tidlly (Settings, API & MCP). Save the overlay above as tadween.cordis.yml. It inserts one MCP client entry for a remote Streamable HTTP server.',
            'Put your key in the environment and start the DSH web UI with the overlay: export TADWEEN_API_KEY=<your-api-key>, then npx @deepseek-ai/dsh web --patch "$PWD/tadween.cordis.yml".',
            'Wait for the mcp__tadween__… tools to appear, then use them in a session. To keep the server across runs, merge the insert patch into $DSH_HOME/cordis.patch.yml (every profile) or $DSH_HOME/profiles/<name>/cordis.patch.yml (one profile).',
          ],
        },
      },
      connect: {
        title: 'Add tidlly with one overlay file',
        body: 'Save this as tadween.cordis.yml, set TADWEEN_API_KEY in your shell and start the DSH web UI with --patch. The key is read from your environment, so it is never written in the file.',
      },
      demo: {
        lang: 'en',
        prompt: 'Write a LinkedIn post about our open-source release for the Mada Labs page and schedule it for Wednesday at 9:00.',
        tools: [
          { tool: 'integrationList', label: 'Found Mada Labs on LinkedIn' },
          { tool: 'integrationSchedulePostTool', label: 'Scheduled 1 post' },
        ],
        reply: 'Scheduled for Wednesday at 09:00 on the Mada Labs page.',
        posts: [{ net: 'linkedin-page', name: 'Mada Labs', text: 'Our tokenizer is now open source…', when: 'Wed 09:00' }],
      },
      ask: {
        prompt: 'What is scheduled on our LinkedIn page this week?',
        reply: 'One post: Wednesday at 09:00, about the open-source release. Want a draft for Friday too?',
        nets: ['linkedin-page'],
      },
      alsoTry: ['List my tidlly channels', 'Save it as a draft instead', 'Schedule the same post on Threads'],
      compare: {
        title: 'Where does the overlay go?',
        sub: 'DeepSeek Harness takes the same insert patch in three places. Try it for one run first, then keep it once it works.',
        head: ['Scope', 'Where the patch goes', 'How long it lasts'],
        rows: [
          ['One run', 'tadween.cordis.yml, passed with --patch when you start dsh web', 'That launch only'],
          ['Every profile', '$DSH_HOME/cordis.patch.yml', 'Across runs, for every profile'],
          ['One profile', '$DSH_HOME/profiles/<name>/cordis.patch.yml', 'Across runs, for that profile'],
        ],
        note: 'These steps use the dsh web launcher from a terminal. DeepSeek’s docs don’t confirm whether the Desktop app reads the same home-level patch file.',
      },
      prompts: [
        { tag: 'Release', nets: ['linkedin-page'], title: 'Announce a release', text: 'Write a LinkedIn post about our open-source release for the company page and schedule it for Wednesday at 9:00.', lang: 'en' },
        { tag: 'Check the week', nets: ['linkedin-page', 'threads'], title: 'See what is scheduled', text: 'What is scheduled on our LinkedIn page and on Threads this week?', lang: 'en' },
        { tag: 'Draft first', nets: ['facebook'], title: 'Save a draft to review', text: 'Save a Facebook draft about Saturday’s community meetup. Don’t schedule it yet.', lang: 'en' },
        { tag: 'In Arabic', nets: ['threads'], title: 'Write in Egyptian Arabic', text: 'اكتب بوست على ثريدز عن الإصدار الجديد واحفظه مسودة ليوم الخميس.', lang: 'ar' },
      ],
      versus: {
        title: 'DeepSeek Harness, Kimi Code or Claude Code?',
        sub: 'Three tools you run yourself that take a remote MCP server from a file or a command. This page is for DeepSeek Harness.',
        items: [
          { name: 'DeepSeek Harness', body: 'DeepSeek’s open-source agent harness (dsh), a desktop and local web app in developer preview. Add tidlly with an overlay file and an API key. It is not the DeepSeek chat app.', href: 'self' },
          { name: 'Kimi Code', body: 'Moonshot AI’s terminal coding agent. Add tidlly to ~/.kimi-code/mcp.json, with a key read from your environment or a browser sign-in.', href: 'kimi-code' },
          { name: 'Claude Code', body: 'Anthropic’s coding agent in the terminal. One claude mcp add command adds tidlly, with sign-in or an API key.', href: 'claude-code' },
        ],
      },
      notes: [
        'DeepSeek Harness is a developer preview. DeepSeek warns of compatibility-breaking changes, so this config may change.',
        'API key only. The harness offers OAuth sign-in only for servers that plugins register, or through an experimental Connectors tab that shipped profiles leave off. No browser screen authorizes a server you add yourself.',
        'DSH itself needs a DeepSeek API key, entered under Settings → Models.',
        'This is not the DeepSeek chat app (chat.deepseek.com and the mobile apps). We found no DeepSeek documentation for adding a custom MCP server to the chat app.',
      ],
      trouble: [
        'No mcp__tadween__… tools appear: check that TADWEEN_API_KEY is set in the shell you ran npx from, and that --patch has the full path to tadween.cordis.yml.',
        'The tools stop working: your key may have been rotated. Set the new key and start dsh web again.',
        'The config is rejected: DeepSeek Harness is a developer preview, so check DeepSeek’s docs, linked above, for the current format.',
        'DeepSeek Harness sees no channels: connect your social accounts in tidlly first, then ask it to list your channels.',
      ],
      faq: [
        {
          title: 'How do I connect tidlly to DeepSeek Harness?',
          content: 'Save the overlay on this page as tadween.cordis.yml: it inserts an MCP client entry with the transport streamable-http, the url {api}/mcp and an Authorization header. Set TADWEEN_API_KEY to your tidlly API key, then start the web UI with npx @deepseek-ai/dsh web --patch and the path to the file.',
        },
        {
          title: 'Can I sign in instead of using an API key?',
          content: 'No. DeepSeek’s docs say no browser surface authorizes a server you add yourself: OAuth sign-in runs only for servers that plugins register, or through an experimental Connectors tab that shipped profiles leave off. So tidlly connects with an API key.',
        },
        {
          title: 'Is DeepSeek Harness ready for daily use?',
          content: 'DeepSeek calls it a developer preview that is iterating rapidly, and warns of compatibility-breaking changes. The overlay on this page follows DeepSeek’s docs as they read on the date at the foot of the page, and may need changes later.',
        },
        {
          title: 'Does this work with the DeepSeek chat app?',
          content: 'No. This page is for DeepSeek Harness, the open-source agent harness. We found no DeepSeek documentation for adding a custom MCP server to the chat app at chat.deepseek.com or to the mobile apps.',
        },
        {
          title: 'How do I keep tidlly across runs?',
          content: 'Merge the insert patch into $DSH_HOME/cordis.patch.yml to have it in every profile, or into $DSH_HOME/profiles/<name>/cordis.patch.yml for one profile.',
        },
      ],
    },
    'claude-code': {
      title: 'Claude Code MCP: schedule LinkedIn posts | tidlly',
      description: 'Connect tidlly to Claude Code with one command, sign in or use an API key, and schedule LinkedIn posts from your terminal: changelogs, launches, release notes.',
      h1: 'Schedule LinkedIn and social posts with Claude Code',
      bullets: ['One command adds tidlly to Claude Code', 'Sign in from /mcp, or pass an API key in a header', 'Turn a changelog, a README or a release into posts without leaving the terminal'],
      blurb: 'One command in the terminal',
      methods: {
        oauth: {
          label: 'Sign in (OAuth)',
          how: 'Add the server, then sign in',
          steps: [
            'Run the command above in a terminal. Add --scope user to use tidlly in every project.',
            'Start Claude Code and type /mcp to open the MCP panel.',
            'Select tadween from the list, press Enter, and choose Authenticate. Your browser opens; sign in to tidlly and approve access.',
            'Or sign in from your shell instead of the /mcp panel: run claude mcp login tadween.',
          ],
        },
        key: {
          label: 'API key',
          how: 'Add the server with your key',
          steps: [
            'Copy your key from tidlly (Settings, API & MCP) and run this in a terminal, with the key in place of <your-api-key>:',
            'Start Claude Code and type /mcp to check that tadween is connected.',
          ],
        },
      },
      connect: {
        title: 'Add tidlly with one command',
        body: 'Run this in a terminal. Then start Claude Code, type /mcp and choose Authenticate to sign in to tidlly.',
      },
      demo: {
        lang: 'en',
        prompt: 'Read CHANGELOG.md, write a LinkedIn post about v2.4 for the Rakeeza page and schedule it for tomorrow at 9:00.',
        tools: [
          { tool: 'integrationList', label: 'Found Rakeeza on LinkedIn' },
          { tool: 'integrationSchedulePostTool', label: 'Scheduled 1 post' },
        ],
        reply: 'Scheduled for tomorrow at 09:00. It covers the three biggest changes in 2.4.',
        posts: [{ net: 'linkedin-page', name: 'Rakeeza', text: 'Rakeeza 2.4 is out: bilingual exports…', when: 'Sat 09:00' }],
      },
      ask: {
        prompt: 'Write a LinkedIn post from the last five commits and save it as a draft.',
        reply: 'Saved as a draft on your LinkedIn page. It’s on your tidlly calendar to review.',
        nets: ['linkedin-page'],
      },
      alsoTry: ['List my tidlly channels', 'What is scheduled this week?', 'Turn README.md into a launch post'],
      compare: {
        title: 'Sign in or API key: which should I use?',
        sub: 'Both reach the same tidlly tools. Sign-in leaves no key to store; a key suits scripts and CI, where no browser can open.',
        head: ['Method', 'Sign in (OAuth)', 'API key'],
        rows: [
          ['Address', '{api}/mcp-oauth-dynamic', '{api}/mcp'],
          ['What you run', 'claude mcp add, then Authenticate from /mcp, or claude mcp login tadween', 'claude mcp add with an Authorization header'],
          ['Where the secret lives', 'There is no key: you approve Claude Code in a tidlly window', 'In the header you pass on the command line'],
          ['How to switch it off', 'Revoke Claude Code under Settings, Approved apps', 'Rotate the key under Settings, API & MCP'],
        ],
        note: 'A claude -p run has no /mcp panel, so sign in first, in an interactive session or with claude mcp login tadween.',
      },
      prompts: [
        { tag: 'From commits', nets: ['linkedin'], title: 'Turn commits into a post', text: 'Write a LinkedIn post from the last five commits and save it as a draft.', lang: 'en' },
        { tag: 'Launch', nets: ['linkedin-page', 'threads'], title: 'Turn a README into a launch post', text: 'Turn README.md into a launch post for our LinkedIn page and a short one for Threads, both tomorrow at 9:00.', lang: 'en' },
        { tag: 'Check the week', nets: ['linkedin-page'], title: 'See what is scheduled', text: 'What is scheduled on our LinkedIn page this week?', lang: 'en' },
        { tag: 'In Arabic', nets: ['linkedin'], title: 'Write in Egyptian Arabic', text: 'اقرا CHANGELOG.md واكتب بوست لينكدإن بالعربي عن الإصدار الجديد.', lang: 'ar' },
      ],
      versus: {
        title: 'Claude Code, Claude or Cursor?',
        sub: 'Claude Code and Claude are both from Anthropic. This page is for Claude Code, the coding agent in your terminal.',
        items: [
          { name: 'Claude Code', body: 'Anthropic’s coding agent that runs in the terminal. One command adds tidlly, with sign-in or an API key.', href: 'self' },
          { name: 'Claude', body: 'The chat assistant on claude.ai and Claude Desktop. Add tidlly there as a custom connector and ask in the chat.', href: 'claude' },
          { name: 'Cursor', body: 'An AI code editor. Add tidlly to mcp.json and ask its agent from the editor, with sign-in or an API key.', href: 'cursor' },
        ],
      },
      notes: [
        'Claude Code needs a Pro, Max, Ultra, Team, Enterprise or Console account. The free claude.ai plan doesn’t include it.',
        'By default claude mcp add saves the server for you, in the current project. Add --scope user to use tidlly in every project.',
        'An organization’s managed MCP policy can block a server you add.',
        'Keep the key out of shared scripts and repositories. Use the sign-in method on shared machines.',
      ],
      trouble: [
        'tadween isn’t connected: type /mcp, select tadween and choose Authenticate, or run claude mcp login tadween.',
        'With a key: check that the key has no extra spaces and wasn’t rotated.',
        'Claude Code sees no channels: connect your social accounts in tidlly first, then ask it to list your channels.',
      ],
      faq: [
        {
          title: 'How do I connect tidlly to Claude Code?',
          content: 'Run claude mcp add --transport http tadween {api}/mcp-oauth-dynamic in a terminal. Start Claude Code, type /mcp, select tadween and choose Authenticate, then sign in to tidlly in your browser.',
        },
        {
          title: 'Sign in or API key: which should I use?',
          content: 'Sign in is simpler and there is no key to store. Use the API key for scripts and CI, where no browser can open; keep it in a secret, never in a URL.',
        },
        {
          title: 'Can I use it in every project?',
          content: 'Yes. Add --scope user to the claude mcp add command and tidlly is available in all your projects.',
        },
        {
          title: 'The tools don’t show up. What should I check?',
          content: 'Type /mcp in Claude Code and check that tadween is connected. If it isn’t, choose Authenticate again, or check that the key has no extra spaces and wasn’t rotated.',
        },
      ],
    },
    openclaw: {
      title: 'OpenClaw MCP: schedule social posts from your agent | tidlly',
      description: 'Add tidlly to your self-hosted OpenClaw Gateway as a Streamable HTTP MCP server, sign in or use an API key, and message your agent to schedule social posts.',
      h1: 'Schedule social posts with OpenClaw',
      bullets: ['One command saves tidlly on your OpenClaw Gateway', 'Sign in with openclaw mcp login, or send an API key in a header', 'Message your agent from the chat app you already use, and it schedules the post'],
      blurb: 'One command on your own Gateway',
      methods: {
        oauth: {
          label: 'Sign in (OAuth)',
          how: 'Save the server, then sign in',
          steps: [
            'On the machine that runs your OpenClaw Gateway, run the command above. It saves tidlly as a Streamable HTTP server that signs in with OAuth.',
            'With the Gateway running, run openclaw mcp login tadween. OpenClaw prints a sign-in link; open it, sign in to tidlly and approve access until the page says You’re connected.',
            'Run openclaw mcp doctor tadween --probe to check that the server connects and lists its tools.',
            'Send your agent a new message. No Gateway restart is needed after sign-in.',
          ],
        },
        key: {
          label: 'API key',
          how: 'Save the server with your key',
          steps: [
            'Copy your key from tidlly (Settings, API & MCP) and run this on the Gateway host, with the key in place of <your-api-key>. It saves tidlly as a Streamable HTTP server with an Authorization header:',
            'Check that the server connects and lists its tools:',
          ],
        },
      },
      connect: {
        title: 'Save tidlly on your Gateway',
        body: 'Run this on the machine that runs your OpenClaw Gateway. Then run openclaw mcp login tadween and open the sign-in link it prints.',
      },
      demo: {
        lang: 'en',
        prompt: 'Write this week’s roundup for the Nile Studio LinkedIn page from my notes and schedule it for Sunday at 9:00.',
        tools: [
          { tool: 'integrationList', label: 'Found Nile Studio on LinkedIn' },
          { tool: 'integrationSchedulePostTool', label: 'Scheduled 1 post' },
        ],
        reply: 'Scheduled for Sunday at 09:00. It covers the three things you noted this week.',
        posts: [{ net: 'linkedin-page', name: 'Nile Studio', text: 'This week at Nile Studio: three new…', when: 'Sun 09:00' }],
      },
      ask: {
        prompt: 'What is scheduled on our channels this week? Send me the list.',
        reply: 'Four posts this week: two on LinkedIn, one on Facebook and one on Threads. Thursday has nothing yet.',
        nets: ['linkedin-page', 'facebook', 'threads'],
      },
      alsoTry: ['List my tidlly channels', 'Draft Friday’s roundup and save it as a draft', 'What goes out tomorrow?'],
      compare: {
        title: 'Sign in or API key: which should I use?',
        sub: 'Both reach the same tidlly tools. Sign-in leaves no key in your OpenClaw config; a key needs no browser at all.',
        head: ['Method', 'Sign in (OAuth)', 'API key'],
        rows: [
          ['Address', '{api}/mcp-oauth-dynamic', '{api}/mcp'],
          ['What you run', 'openclaw mcp set with "auth":"oauth", then openclaw mcp login tadween', 'openclaw mcp set with an Authorization header'],
          ['Where the secret lives', 'There is no key: you approve OpenClaw in a tidlly window', 'In the header of the saved entry, or in an environment variable the Gateway reads'],
          ['How to switch it off', 'Revoke OpenClaw under Settings, Approved apps', 'Rotate the key under Settings, API & MCP'],
        ],
        note: 'Keep the two methods apart: OpenClaw ignores a static Authorization header while auth is "oauth".',
      },
      prompts: [
        { tag: 'Weekly digest', nets: ['linkedin-page'], title: 'A roundup every week', text: 'Every Friday, turn my notes from the week into a LinkedIn roundup for our page and schedule it for Sunday at 9:00.', lang: 'en' },
        { tag: 'When it happens', nets: ['facebook', 'instagram'], title: 'Post when something happens', text: 'When I send you a photo from the shop, write a caption and save it as a draft for Facebook and Instagram.', lang: 'en' },
        { tag: 'Check the week', nets: ['linkedin-page', 'threads'], title: 'See what is scheduled', text: 'What is scheduled on our channels this week? Tell me which days are empty.', lang: 'en' },
        { tag: 'In Arabic', nets: ['facebook'], title: 'Write in Egyptian Arabic', text: 'كل يوم خميس اكتب بوست فيسبوك بملخص الأسبوع واحفظه مسودة أراجعها.', lang: 'ar' },
      ],
      versus: {
        title: 'OpenClaw, Hermes Agent or Rakazo?',
        sub: 'All three are open-source agents you can run on your own machine or server. This page is for OpenClaw.',
        items: [
          { name: 'OpenClaw', body: 'A self-hosted, always-on assistant that runs as a Gateway on your machine or server and talks to you through chat apps. One command saves tidlly.', href: 'self' },
          { name: 'Hermes Agent', body: 'Nous Research’s self-hosted agent, run from the terminal, a desktop app or a messaging gateway. One hermes mcp add command adds tidlly.', href: 'hermes-agent' },
          { name: 'Rakazo', body: 'An always-on bot platform, hosted or self-hosted. Add tidlly from Connect apps as a remote MCP server, with no terminal.', href: 'rakazo' },
        ],
      },
      notes: [
        'OpenClaw is self-hosted: you run the Gateway yourself, and these commands run on the Gateway host.',
        'Keep "transport":"streamable-http" in the entry. When a URL entry has no transport, OpenClaw uses SSE.',
        'An administrator can sign in from the Control UI instead of openclaw mcp login: Settings → MCP, then Sign in on the tadween server.',
        'MCP tools are exposed in the coding and messaging tool profiles, not in the minimal profile.',
      ],
      trouble: [
        'The server doesn’t connect: run openclaw mcp doctor tadween --probe, and check that the entry says "transport":"streamable-http".',
        'The key seems ignored: a static Authorization header is ignored while auth is "oauth". Save the key entry without auth.',
        'The agent has no tidlly tools: check that it uses the coding or messaging tool profile, not minimal.',
        'OpenClaw sees no channels: connect your social accounts in tidlly first, then ask it to list your channels.',
      ],
      faq: [
        {
          title: 'How do I connect tidlly to OpenClaw?',
          content:
            'On the Gateway host, run openclaw mcp set tadween with the address {api}/mcp-oauth-dynamic, "transport":"streamable-http" and "auth":"oauth", as shown on this page. Then run openclaw mcp login tadween, open the link it prints and sign in to tidlly.',
        },
        {
          title: 'Do I have to restart the Gateway?',
          content: 'No. OpenClaw’s docs say no Gateway restart is needed after sign-in. Send your agent a new message and it can use tidlly.',
        },
        {
          title: 'Can I keep the API key out of the config?',
          content: 'Yes. Set the header value to "Bearer ${TADWEEN_API_KEY}" and set TADWEEN_API_KEY for the Gateway process. openclaw mcp doctor warns about literal keys in headers.',
        },
        {
          title: 'Can each person on my Gateway sign in with their own tidlly account?',
          content: 'OpenClaw documents per-person accounts (oauth.identity "per-requester"). They need gateway.publicOrigin set to the Gateway’s public HTTPS address, and signing in from Settings → MCP needs an administrator connection.'
        },
      ],
    },
    'hermes-agent': {
      title: 'Hermes Agent MCP: schedule social posts | tidlly',
      description: 'Add tidlly to Hermes Agent with one hermes mcp add command, sign in with OAuth or paste an API key, pick the tools it may see, and ask it to schedule social posts.',
      h1: 'Schedule social posts with Hermes Agent',
      bullets: ['One hermes mcp add command on the machine that runs Hermes', 'Sign in in your browser, or paste an API key as a bearer token', 'Pick which tidlly tools the agent can see'],
      blurb: 'One command, then pick the tools',
      methods: {
        oauth: {
          label: 'Sign in (OAuth)',
          how: 'Add the server and sign in',
          steps: [
            'On the machine that runs Hermes, run the command above. It adds tidlly with browser OAuth, and Hermes runs the sign-in before it lists the tools.',
            'Approve access in the browser window that opens. If the browser is on another device, open the printed authorize URL there and paste the address the browser ends on back at the prompt.',
            'Pick which tidlly tools the agent can see from the checklist. Hermes saves the server to ~/.hermes/config.yaml.',
            'Start a new session, or run /reload mcp in a running session, to load the server.',
          ],
        },
        key: {
          label: 'API key',
          how: 'Add the server, then paste your key',
          steps: [
            'Copy your key from tidlly (Settings, API & MCP), then add the server without OAuth:',
            'When Hermes asks whether the server needs authentication, answer yes and paste your tidlly API key as the bearer token. Hermes stores it in ~/.hermes/.env as MCP_<NAME>_API_KEY and keeps only a ${VAR} reference in config.yaml.',
            'Start a new session, or run /reload mcp, to load the server.',
          ],
        },
      },
      connect: {
        title: 'Add tidlly with one command',
        body: 'Run this on the machine that runs Hermes. Your browser opens; sign in to tidlly and approve access, then pick the tools Hermes may see.',
      },
      demo: {
        lang: 'en',
        prompt: 'Summarize what we published on the Rakeeza page this week and schedule a recap post for Friday at 17:00.',
        tools: [
          { tool: 'postsListTool', label: 'Read 5 posts from this week' },
          { tool: 'integrationSchedulePostTool', label: 'Scheduled 1 post' },
        ],
        reply: 'Scheduled for Friday at 17:00. The recap links the five posts from this week.',
        posts: [{ net: 'linkedin-page', name: 'Rakeeza', text: 'This week at Rakeeza: five updates…', when: 'Fri 17:00' }],
      },
      ask: {
        prompt: 'Draft a Threads post about today’s release and save it as a draft.',
        reply: 'Saved as a draft on Threads. It’s on your tidlly calendar to review.',
        nets: ['threads'],
      },
      alsoTry: ['List my tidlly channels', 'What is scheduled this week?', 'Write Friday’s recap and save it as a draft'],
      compare: {
        title: 'Sign in or API key: which should I use?',
        sub: 'Both reach the same tidlly tools. Sign-in leaves no key to store; a key suits a server where no browser can reach Hermes.',
        head: ['Method', 'Sign in (OAuth)', 'API key'],
        rows: [
          ['Address', '{api}/mcp-oauth-dynamic', '{api}/mcp'],
          ['What you run', 'hermes mcp add with --auth oauth, then approve in the browser', 'hermes mcp add, then paste the key when Hermes asks'],
          ['Where the secret lives', 'There is no key: you approve Hermes in a tidlly window', 'In ~/.hermes/.env; config.yaml keeps only a ${VAR} reference'],
          ['How to switch it off', 'Revoke Hermes under Settings, Approved apps', 'Rotate the key under Settings, API & MCP'],
        ],
        note: 'The sign-in listens on a local port on the machine that runs Hermes, so the browser that approves must reach that machine, or you paste the final address back at the prompt.',
      },
      prompts: [
        { tag: 'Weekly recap', nets: ['linkedin-page'], title: 'Recap the week', text: 'Read what we published this week and schedule a recap for our LinkedIn page on Friday at 17:00.', lang: 'en' },
        { tag: 'Release', nets: ['threads', 'linkedin'], title: 'Announce a release', text: 'Version 2.4 is out. Write a short post for Threads and LinkedIn and save both as drafts.', lang: 'en' },
        { tag: 'Check the week', nets: ['linkedin-page'], title: 'See what is scheduled', text: 'What is scheduled on our LinkedIn page this week?', lang: 'en' },
        { tag: 'In Arabic', nets: ['linkedin'], title: 'Write in Egyptian Arabic', text: 'اكتب بوست لينكدإن بملخص اللي نشرناه الأسبوع ده واحفظه مسودة.', lang: 'ar' },
      ],
      versus: {
        title: 'Hermes Agent, OpenClaw or Paperclip?',
        sub: 'All three are open source and run on your own machine or server. This page is for Hermes Agent.',
        items: [
          { name: 'Hermes Agent', body: 'Nous Research’s self-improving agent, run from the terminal, the Hermes Desktop app or a messaging gateway. One command adds tidlly.', href: 'self' },
          { name: 'OpenClaw', body: 'An always-on assistant that runs as a Gateway and talks to you through chat apps. One openclaw mcp set command saves tidlly.', href: 'openclaw' },
          { name: 'Paperclip', body: 'A control plane for a team of agents, which can run on Hermes. There, add tidlly on the Plugins page, not in Hermes’ own config.', href: 'paperclip' },
        ],
      },
      notes: [
        'Hermes is self-hosted: it runs on your machine or server, and these commands run there.',
        'The OAuth callback listens on a local loopback port (27890 to 27894 on a first sign-in). On a remote host, use hermes mcp login over SSH port-forwarding, or the paste-back prompt.',
        'For a headless messaging gateway, add the entry and then run hermes mcp login tadween from a terminal; the in-session auto-reload waits only 30 seconds.',
        'Keep the key out of shared scripts and repositories. Hermes stores it in ~/.hermes/.env, not in config.yaml.',
      ],
      trouble: [
        'The sign-in never finishes: the approving browser must reach the machine that runs Hermes. Open the printed authorize URL and paste the address the browser ends on back at the prompt.',
        'The tools don’t show up: start a new session, or run /reload mcp in the running one.',
        'With a key: check that the key has no extra spaces and wasn’t rotated.',
        'Hermes sees no channels: connect your social accounts in tidlly first, then ask it to list your channels.',
      ],
      faq: [
        {
          title: 'How do I connect tidlly to Hermes Agent?',
          content: 'Run hermes mcp add tadween --url {api}/mcp-oauth-dynamic --auth oauth on the machine that runs Hermes. Approve access in the browser, pick the tools from the checklist, then start a new session or run /reload mcp.',
        },
        {
          title: 'Hermes runs on a server with no browser. How do I sign in?',
          content: 'Open the authorize URL Hermes prints on another device and paste the address the browser ends on back at the prompt, or run hermes mcp login over SSH port-forwarding. With an API key there is no browser step at all.',
        },
        {
          title: 'Can I write the server into config.yaml by hand?',
          content:
            'Yes. Under mcp_servers in ~/.hermes/config.yaml, add tadween with the url {api}/mcp and a headers entry Authorization: "Bearer ${TADWEEN_API_KEY}", then put TADWEEN_API_KEY=<your-api-key> in ~/.hermes/.env.',
        },
        {
          title: 'Can I limit which tidlly tools Hermes sees?',
          content: 'Yes. When you add the server, Hermes shows a checklist of tidlly’s tools and you pick the ones the agent can see.',
        },
      ],
    },
    paperclip: {
      title: 'Paperclip MCP: let your agent team schedule posts | tidlly',
      description: 'Add tidlly to Paperclip from the Plugins page as an MCP server URL, sign in or use an API key, and choose which agents may schedule your social posts.',
      h1: 'Schedule social posts with Paperclip',
      bullets: ['Add tidlly from Plugins as an MCP server URL', 'Sign in with tidlly, or send an API key as an Authorization header', 'Choose which agents can use it, and set each action to Allowed, Ask first or Off'],
      blurb: 'An MCP server URL on the Plugins page',
      methods: {
        oauth: {
          label: 'Sign in (OAuth)',
          how: 'A connector on the Plugins page',
          steps: [
            'In Paperclip, open Plugins in the sidebar, then select Add > MCP server URL.',
            'Paste the address above, select Continue, and then select Check link. Leave sign-in on the default, Let Paperclip check (“Paperclip asks the server how to sign in.”).',
            'tidlly advertises OAuth, so Paperclip registers a client and takes you to tidlly’s sign-in. Sign in and approve access.',
            'On the connection’s Permissions tab, choose which agents can use it and set each action to Allowed, Ask first or Off.',
          ],
        },
        key: {
          label: 'API key',
          how: 'The same connector, with your key',
          steps: [
            'Copy your key from tidlly (Settings, API & MCP). In Paperclip, open Plugins in the sidebar, then select Add > MCP server URL.',
            'Paste this address and select Continue:',
            'Select Change beside the sign-in line, choose Key or token (“Paperclip sends your key as an Authorization header.”), enter your key, and select Done:',
            'Select Check link, then set agent access and action permissions on the connection’s Permissions tab.',
          ],
        },
      },
      connect: {
        title: 'Add tidlly from Plugins',
        body: 'In Paperclip, open Plugins, select Add > MCP server URL and paste this address. Paperclip asks tidlly how to sign in, then takes you to tidlly to approve.',
      },
      demo: {
        lang: 'en',
        prompt: 'Write a LinkedIn post for the Rakeeza page about the tasks we closed this week and schedule it for Monday at 10:00.',
        tools: [
          { tool: 'integrationList', label: 'Found Rakeeza on LinkedIn' },
          { tool: 'integrationSchedulePostTool', label: 'Scheduled 1 post' },
        ],
        reply: 'Scheduled for Monday at 10:00. It covers the four tasks closed this week.',
        posts: [{ net: 'linkedin-page', name: 'Rakeeza', text: 'What the Rakeeza team shipped this week…', when: 'Mon 10:00' }],
      },
      ask: {
        prompt: 'Draft next week’s three posts for our Facebook page and save them as drafts for me to approve.',
        reply: 'Three drafts are saved on your Facebook page. They’re on your tidlly calendar to review.',
        nets: ['facebook'],
      },
      alsoTry: ['List our tidlly channels', 'What is scheduled this week?', 'Save it as a draft, don’t publish'],
      compare: {
        title: 'Sign in or API key: which should I use?',
        sub: 'Both reach the same tidlly tools, and both are added from the Plugins page. Sign-in leaves no key to store in Paperclip.',
        head: ['Method', 'Sign in (OAuth)', 'API key'],
        rows: [
          ['Address', '{api}/mcp-oauth-dynamic', '{api}/mcp'],
          ['What you choose', 'Let Paperclip check, the default', 'Change, then Key or token'],
          ['Where the secret lives', 'There is no key: you approve Paperclip in a tidlly window', 'In the connection, sent as an Authorization header'],
          ['How to switch it off', 'Revoke Paperclip under Settings, Approved apps', 'Rotate the key under Settings, API & MCP'],
        ],
        note: 'Either way, the Permissions tab decides which agents can use tidlly and which actions run without asking.',
      },
      prompts: [
        { tag: 'Weekly digest', nets: ['linkedin-page'], title: 'What the team shipped', text: 'Write a LinkedIn post for our page about the tasks closed last week and schedule it for Monday at 10:00.', lang: 'en' },
        { tag: 'Launch', nets: ['linkedin-page', 'threads'], title: 'Announce a finished task', text: 'The launch task is done. Write an announcement for our LinkedIn page and Threads and save both as drafts.', lang: 'en' },
        { tag: 'Check the week', nets: ['facebook', 'instagram'], title: 'See what is scheduled', text: 'What is scheduled on Facebook and Instagram this week? List it by day.', lang: 'en' },
        { tag: 'In Arabic', nets: ['facebook'], title: 'Write in Egyptian Arabic', text: 'اكتب 3 بوستات لصفحتنا على فيسبوك للأسبوع الجاي واحفظهم مسودات أوافق عليهم.', lang: 'ar' },
      ],
      versus: {
        title: 'Paperclip, Claude Code or Hermes Agent?',
        sub: 'Paperclip runs a team of agents; Claude Code and Hermes Agent are runtimes those agents can run on. This page is for Paperclip.',
        items: [
          { name: 'Paperclip', body: 'An open-source, self-hosted control plane for a team of AI agents, with an org chart, a task board and budgets. Add tidlly on the Plugins page.', href: 'self' },
          { name: 'Claude Code', body: 'Anthropic’s coding agent in the terminal. Used by itself, one claude mcp add command adds tidlly.', href: 'claude-code' },
          { name: 'Hermes Agent', body: 'Nous Research’s self-hosted agent. Used by itself, one hermes mcp add command adds tidlly.', href: 'hermes-agent' },
        ],
      },
      notes: [
        'Paperclip is self-hosted: it runs locally or on a server you control.',
        'Add tidlly on the Plugins page. A server added to a runtime’s own config (claude mcp add, ~/.hermes/config.yaml) doesn’t reach agents on Paperclip Runner.',
        'Paperclip labels tidlly Unverified server, because it isn’t in Paperclip’s reviewed catalog. The label is about review, not about whether it works.',
        'Active actions start as Allowed, including writes. Paperclip recommends turning writes Off and allowing them deliberately.',
      ],
      trouble: [
        'An agent can’t use tidlly: open the connection’s Permissions tab and check that the agent has access and the action isn’t Off.',
        'Paperclip reads the sign-in wrong with a key: use the Custom headers option, with Authorization: Bearer and your key.',
        'You added tidlly with claude mcp add or in ~/.hermes/config.yaml: agents on Paperclip Runner don’t see it. Add it on the Plugins page.',
        'Paperclip sees no channels: connect your social accounts in tidlly first, then ask an agent to list your channels.',
      ],
      faq: [
        {
          title: 'How do I connect tidlly to Paperclip?',
          content: 'Open Plugins in the sidebar, select Add > MCP server URL, paste {api}/mcp-oauth-dynamic, select Continue and then Check link. Paperclip takes you to tidlly to sign in; then set who can use it on the Permissions tab.',
        },
        {
          title: 'Why does Paperclip say Unverified server?',
          content: 'tidlly isn’t in Paperclip’s reviewed catalog, so Paperclip labels it Unverified server. The label is about review, not about whether the connection works.',
        },
        {
          title: 'Can I stop an agent from publishing by itself?',
          content: 'Yes. On the connection’s Permissions tab, set each action to Allowed, Ask first or Off. Active actions start as Allowed, including writes, and Paperclip recommends turning writes Off and allowing them deliberately.',
        },
        {
          title: 'Do I type “Bearer” before the key?',
          content: 'Paperclip’s docs don’t say whether Key or token adds it. tidlly accepts the key with or without “Bearer”, so enter the key alone.',
        },
      ],
    },
    rakazo: {
      title: 'Rakazo MCP: schedule social posts from your bot | tidlly',
      description: 'Add tidlly to Rakazo from Connect apps as a remote MCP server, connect with OAuth or a Bearer token, choose Use in this bot, and ask your bot to schedule posts.',
      h1: 'Schedule social posts with Rakazo',
      bullets: ['Add tidlly from Connect apps as a remote MCP server', 'Connect with OAuth, or paste an API key as a Bearer token', 'Choose Use in this bot, then ask in the chat'],
      blurb: 'A remote MCP server from Connect apps',
      methods: {
        oauth: {
          label: 'Sign in (OAuth)',
          how: 'A remote MCP server in Integrations',
          steps: [
            'On web or desktop, choose Connect apps at the bottom of the sidebar to open Integrations.',
            'Choose +, then MCP server, and add tidlly’s remote MCP server at the HTTPS address above.',
            'Choose Connect OAuth for the server (it’s listed under Manage MCP servers), then sign in to tidlly and approve access. Rakazo registers itself with tidlly on the first Connect OAuth, so no client ID is needed.',
            'To give it to the bot you’re chatting with, open the server in Integrations and choose Use in this bot. If a bot asks first, choose Approve.',
          ],
        },
        key: {
          label: 'API key (Bearer token)',
          how: 'The same server, with a Bearer token',
          steps: [
            'Copy your key from tidlly (Settings, API & MCP).',
            'In Rakazo, choose Connect apps at the bottom of the sidebar to open Integrations.',
            'Choose +, then MCP server, and enter this HTTPS address:',
            'Choose Bearer token as the authentication method, paste your key, then choose Verify and add:',
            'Open the server in Integrations and choose Use in this bot.',
          ],
        },
      },
      connect: {
        title: 'Add tidlly from Connect apps',
        body: 'In Rakazo, choose Connect apps, then + and MCP server, and add this address. Then choose Connect OAuth and sign in to tidlly.',
      },
      demo: {
        lang: 'en',
        prompt: 'Write this week’s roundup for Nile Studio on Facebook and Instagram and schedule both for Friday at 18:00.',
        tools: [
          { tool: 'integrationList', label: 'Found Nile Studio on Facebook and Instagram' },
          { tool: 'integrationSchedulePostTool', label: 'Scheduled 2 posts' },
        ],
        reply: 'Both are scheduled for Friday at 18:00, one for Facebook and a shorter one for Instagram.',
        posts: [
          { net: 'facebook', name: 'Nile Studio', text: 'This week at Nile Studio: the new…', when: 'Fri 18:00' },
          { net: 'instagram', name: 'Nile Studio', text: 'A week at the studio, in four photos…', when: 'Fri 18:00' },
        ],
      },
      ask: {
        prompt: 'What goes out on our channels tomorrow?',
        reply: 'Two posts tomorrow: Facebook at 10:00 and Instagram at 18:00. Both are on your tidlly calendar.',
        nets: ['facebook', 'instagram'],
      },
      alsoTry: ['List my tidlly channels', 'What is scheduled this week?', 'Draft Sunday’s post and save it as a draft'],
      compare: {
        title: 'OAuth or Bearer token: which should I use?',
        sub: 'Both reach the same tidlly tools. Rakazo’s docs give the Bearer token steps in full; the OAuth steps have one choice the docs don’t name.',
        head: ['Method', 'Sign in (OAuth)', 'API key (Bearer token)'],
        rows: [
          ['Address', '{api}/mcp-oauth-dynamic', '{api}/mcp'],
          ['What you choose', 'Add the server, then Connect OAuth', 'Bearer token, then Verify and add'],
          ['Where the secret lives', 'There is no key: you approve Rakazo in a tidlly window', 'In the server you saved in Rakazo'],
          ['How to switch it off', 'Revoke Rakazo under Settings, Approved apps', 'Rotate the key under Settings, API & MCP'],
        ],
        note: 'Rakazo’s Connect apps page lists No auth, Bearer token and API key header for a new server, and doesn’t say which to pick before Connect OAuth. If that step is unclear in your version, use the Bearer token method.',
      },
      prompts: [
        { tag: 'Weekly roundup', nets: ['facebook', 'instagram'], title: 'A roundup every Friday', text: 'Every Friday at 16:00, write a roundup of our week for Facebook and Instagram and schedule both for 18:00.', lang: 'en' },
        { tag: 'Morning check', nets: ['linkedin-page', 'threads'], title: 'Tell me what goes out today', text: 'Every morning, tell me what is scheduled on our channels today and which have nothing.', lang: 'en' },
        { tag: 'When it happens', nets: ['linkedin'], title: 'Post when something happens', text: 'When I send you a customer review, turn it into a LinkedIn post and save it as a draft.', lang: 'en' },
        { tag: 'In Arabic', nets: ['instagram'], title: 'Write in Egyptian Arabic', text: 'كل خميس اكتب بوست إنستغرام عن عروض الويك إند وجدوله الساعة 8 بالليل.', lang: 'ar' },
      ],
      versus: {
        title: 'Rakazo, OpenClaw or Hermes Agent?',
        sub: 'All three are open-source agents you can run yourself; Rakazo also comes hosted. This page is for Rakazo.',
        items: [
          { name: 'Rakazo', body: 'An always-on bot platform from Inbox Zero Inc., hosted at app.rakazo.com or self-hosted. Each bot has its own memory, routines and computer. Add tidlly from Connect apps.', href: 'self' },
          { name: 'OpenClaw', body: 'A self-hosted assistant that runs as a Gateway and talks to you through chat apps. One command in a terminal saves tidlly.', href: 'openclaw' },
          { name: 'Hermes Agent', body: 'Nous Research’s self-hosted agent, run from the terminal, a desktop app or a messaging gateway. One command adds tidlly.', href: 'hermes-agent' },
        ],
      },
      notes: [
        'The OAuth steps have a gap in Rakazo’s docs: they don’t say which authentication method to pick before Connect OAuth. The Bearer token method is documented end to end.',
        'Hosted Rakazo is a paid plan with a 7-day free trial; self-hosting is free.',
        'A custom MCP server must be at a public HTTPS address, which tidlly’s is. Custom servers work on any Rakazo server, including self-hosted ones without an app catalog.',
        'A tool call stops after six minutes with no answer or progress from the server.',
      ],
      trouble: [
        'You can’t find Connect OAuth: the server is listed under Manage MCP servers. If the OAuth route is unclear in your version, use the Bearer token method.',
        'The bot doesn’t use tidlly: open the server in Integrations and choose Use in this bot. If the bot asks first, choose Approve.',
        'With a Bearer token: check that the key has no extra spaces and wasn’t rotated.',
        'Rakazo sees no channels: connect your social accounts in tidlly first, then ask the bot to list your channels.',
      ],
      faq: [
        {
          title: 'How do I connect tidlly to Rakazo?',
          content:
            'On web or desktop, choose Connect apps, then + and MCP server, and add {api}/mcp-oauth-dynamic. Choose Connect OAuth, sign in to tidlly, then choose Use in this bot. With an API key, use {api}/mcp and choose Bearer token instead.',
        },
        {
          title: 'OAuth or Bearer token: which should I use?',
          content: 'OAuth leaves no key to store, and Rakazo registers itself with tidlly on the first Connect OAuth. The Bearer token steps are the ones Rakazo’s docs give in full, so use them if the OAuth route is unclear in your version.',
        },
        {
          title: 'Does it work on a self-hosted Rakazo?',
          content: 'Yes. Custom MCP servers work on any Rakazo server, including self-hosted ones without an app catalog. tidlly is at a public HTTPS address, so MCP_ALLOW_PRIVATE_ENDPOINT, the setting that allows private addresses, isn’t needed.',
        },
        {
          title: 'Do I need a paid Rakazo plan?',
          content: 'Hosted Rakazo is a paid plan with a 7-day free trial, and self-hosting is free. On the tidlly side the MCP connection comes with every plan.',
        },
      ],
    },
    cursor: {
      title: 'Cursor MCP: schedule social posts from Cursor | tidlly',
      description: 'Add tidlly to Cursor’s mcp.json, sign in or read an API key from your environment, and ask Cursor’s agent to schedule social posts about what you build.',
      h1: 'Schedule social posts from Cursor',
      bullets: ['One block in Cursor’s mcp.json', 'Sign in with tidlly, or read an API key from your environment', 'Post about what you built without leaving the editor'],
      blurb: 'A few lines in mcp.json',
      methods: {
        oauth: {
          label: 'Sign in (OAuth)',
          how: 'Add the server, then log in',
          steps: [
            'Open ~/.cursor/mcp.json in your home folder (create it if it doesn’t exist) and add the block above. For one project only, use .cursor/mcp.json in that project.',
            'Save the file and restart the app.',
            'The app signs in with OAuth. Finish the sign-in to tidlly in your browser when it asks.',
            'Check the server under Customize → MCPs in the sidebar, where you can also turn it on or off.',
          ],
        },
        key: {
          label: 'API key',
          how: 'A key read from your environment',
          steps: [
            'Copy your key from tidlly (Settings, API & MCP) and set TADWEEN_API_KEY in your shell profile, so the app can read it:',
            'Add this to ~/.cursor/mcp.json. Cursor reads the key from the variable, so it is never written in the file:',
            'Save the file and restart the app, then check the server under Customize → MCPs.',
          ],
        },
      },
      connect: {
        title: 'Add tidlly to mcp.json',
        body: 'Paste this into ~/.cursor/mcp.json, save and restart the app. It asks you to sign in to tidlly in your browser.',
      },
      demo: {
        lang: 'en',
        prompt: 'Write a LinkedIn post announcing the dark mode we just finished and schedule it on my profile for Wednesday at 11:00.',
        tools: [
          { tool: 'integrationList', label: 'Found your LinkedIn profile' },
          { tool: 'integrationSchedulePostTool', label: 'Scheduled 1 post' },
        ],
        reply: 'Scheduled for Wednesday at 11:00 on your profile.',
        posts: [{ net: 'linkedin', name: 'Omar Hassan', text: 'Dark mode is live, and it follows your system…', when: 'Wed 11:00' }],
      },
      ask: {
        prompt: 'Write a LinkedIn post about the feature in this branch and save it as a draft for Wednesday.',
        reply: 'Saved as a draft for Wednesday on your LinkedIn profile. It’s on your tidlly calendar to review.',
        nets: ['linkedin'],
      },
      alsoTry: ['List my tidlly channels', 'What goes out tomorrow?', 'Post this release to Threads too'],
      compare: {
        title: 'Sign in or API key: which should I pick?',
        sub: 'Both reach the same tidlly tools. Sign-in keeps every secret out of your files; a key is read from your environment.',
        head: ['Method', 'Sign in (OAuth)', 'API key'],
        rows: [
          ['Address', '{api}/mcp-oauth-dynamic', '{api}/mcp'],
          ['What goes in mcp.json', 'The address only', 'The address and an Authorization header that reads ${env:TADWEEN_API_KEY}'],
          ['Where the secret lives', 'Nowhere in your files: you approve Cursor in a tidlly window', 'In an environment variable in your shell profile'],
          ['How to switch it off', 'Revoke Cursor under Settings, Approved apps', 'Rotate the key under Settings, API & MCP'],
        ],
        note: 'Sign-in is the simpler choice. Either one works in every project from ~/.cursor/mcp.json, or in one project from .cursor/mcp.json.',
      },
      prompts: [
        { tag: 'Ship it', nets: ['linkedin'], title: 'Announce what you built', text: 'Write a LinkedIn post about the feature in this branch and save it as a draft.', lang: 'en' },
        { tag: 'Release notes', nets: ['linkedin', 'threads'], title: 'One release, two channels', text: 'Schedule a LinkedIn post and a thread on Threads about this release for Monday at 9:00.', lang: 'en' },
        { tag: 'Check tomorrow', nets: ['facebook', 'instagram'], title: 'See what goes out', text: 'What’s going out tomorrow?', lang: 'en' },
        { tag: 'In Arabic', nets: ['facebook'], title: 'Write in Egyptian Arabic', text: 'اكتب بوست فيسبوك عن الميزة اللي في البرانش ده بالعربي.', lang: 'ar' },
      ],
      versus: {
        title: 'Cursor, Claude Code or Codex?',
        sub: 'All three are coding agents that can post to tidlly while you work. This page is for Cursor, the editor.',
        items: [
          { name: 'Cursor', body: 'An AI code editor. Add tidlly to mcp.json and ask its agent from the editor, with sign-in or an API key.', href: 'self' },
          { name: 'Claude Code', body: 'Anthropic’s agent in the terminal. One claude mcp add command adds tidlly, then you sign in from /mcp.', href: 'claude-code' },
          { name: 'Codex', body: 'OpenAI’s coding agent for the terminal and editor. It connects as a remote MCP server, with sign-in or a key.', href: 'codex' },
        ],
      },
      notes: [
        'Cursor’s own site now calls the app Grok Build. These steps are unchanged, and the file is still ~/.cursor/mcp.json.',
        'On Enterprise, an admin can limit which MCP servers run, with an allowlist.',
        'Cloud agents don’t read ~/.cursor/mcp.json. They use the servers set up in the web app and for your team.',
      ],
      trouble: [
        'The server doesn’t appear: save the file, restart the app and look under Customize → MCPs.',
        'With a key: TADWEEN_API_KEY must be set where the app starts. Restart the app after you edit your shell profile, and check that the key wasn’t rotated.',
        'tidlly is off: open Customize → MCPs in the sidebar and turn tadween on.',
      ],
      faq: [
        {
          title: 'How do I connect tidlly to Cursor?',
          content: 'Add a tadween server with the address {api}/mcp-oauth-dynamic to ~/.cursor/mcp.json, save and restart the app. Finish the sign-in to tidlly in your browser when it asks, then check the server under Customize → MCPs.',
        },
        {
          title: 'Global or per-project config?',
          content: '~/.cursor/mcp.json makes tidlly available in every project. .cursor/mcp.json in a project limits it to that project.',
        },
        {
          title: 'Can I keep the key out of mcp.json?',
          content: 'Yes. The key method above uses ${env:TADWEEN_API_KEY}, so only the variable name is in the file. With sign-in there is no key at all.',
        },
        {
          title: 'The tools don’t show up. What should I check?',
          content: 'Check that the address is exact, save the file and restart the app, then look under Customize → MCPs. With a key, TADWEEN_API_KEY must be set where the app starts, and the key must not have been rotated.',
        },
      ],
    },
  },
  status: {
    'openai-dots': {
      title: 'OpenAI dots and tidlly: what OpenAI documents today | tidlly',
      description: 'Can an OpenAI dot schedule posts through tidlly? OpenAI documents custom MCP servers for ChatGPT, not for dots. What its docs say, and what works today.',
      h1: 'OpenAI dots and tidlly',
      bullets: ['A dot uses the plugins installed on your ChatGPT account', 'OpenAI doesn’t say whether a custom MCP plugin is one of them', 'ChatGPT itself has documented steps for tidlly'],
      blurb: 'What OpenAI documents, and what it doesn’t',
      stand: {
        summary: 'OpenAI documents adding your own MCP server to ChatGPT, where it becomes a plugin. It doesn’t say whether a dot can use a plugin made that way, so this page can’t tell you that tidlly works inside a dot.',
        documented: [
          'You can add a custom MCP server in ChatGPT. It becomes a plugin, in your personal plugins or in your workspace.',
          'A dot can use supported plugins that are installed and enabled for your account.',
          'A dot’s Plugins screen uses the shared ChatGPT settings.',
        ],
        missing: [
          'Whether a custom MCP plugin, one that isn’t in OpenAI’s directory, counts as a supported plugin for a dot.',
          'Which apps a dot can use: OpenAI says the available apps may differ.',
          'Any steps for adding an MCP server to a dot itself.',
        ],
      },
      today: {
        body: 'Nothing here is a claim about dots. These are the routes that are documented today.',
        points: [
          'Use ChatGPT. Adding tidlly there as a custom MCP server is documented, and the ChatGPT page has the steps. OpenAI documents it for Business, Enterprise and Edu, on the web.',
          'Use the agent inside tidlly. It writes, schedules and lists posts, with nothing to connect.',
          'Use another AI tool whose vendor documents adding a remote MCP server, with the address below.',
        ],
      },
      methods: {},
      faq: [
        {
          title: 'Can an OpenAI dot schedule posts in tidlly?',
          content: 'OpenAI’s documentation doesn’t say. A dot can use supported plugins installed on your ChatGPT account, but no OpenAI page says whether a custom MCP plugin, which is how tidlly is added to ChatGPT, is one of them. So tidlly doesn’t list dots as a way to connect.',
        },
        {
          title: 'What works today?',
          content: 'ChatGPT. OpenAI documents adding a custom MCP server from Plugins on ChatGPT web, for Business, Enterprise and Edu, and the ChatGPT page has the steps. The agent inside tidlly needs no setup at all.',
        },
        {
          title: 'Is there a tidlly plugin in OpenAI’s directory?',
          content: 'No. tidlly isn’t listed in any AI app directory. Where a tool documents adding your own remote MCP server, you add tidlly yourself.',
        },
        {
          title: 'Does my ChatGPT plan matter?',
          content: 'OpenAI says access to dots depends on your plan, region and workspace settings. Separately, it documents adding a custom MCP server in ChatGPT for Business, Enterprise and Edu only. Neither page says a dot can use that server.',
        },
      ],
    },
    'claude-duet': {
      title: 'Claude Duet and tidlly: what Anthropic documents today | tidlly',
      description: 'Can Claude Duet schedule posts through tidlly? Anthropic says Duet carries over your Claude connectors, but not whether a custom one is among them.',
      h1: 'Claude Duet and tidlly',
      bullets: ['Claude Duet runs on your Claude account, with the connectors you set up there', 'Anthropic doesn’t say whether a custom connector is one of them', 'Claude itself has documented steps for tidlly'],
      blurb: 'What Anthropic documents, and what it doesn’t',
      stand: {
        summary:
          'Anthropic says Claude Duet runs on your Claude account, so the connectors you set up in Claude are there from your first message. It also says some connectors work with limits in Duet or aren’t available yet, and its custom connector article names Claude, Cowork and Claude Desktop, not Duet. So this page can’t tell you that tidlly works inside Claude Duet.',
        documented: [
          'Claude Duet runs on your Claude account, so the memory, skills and connectors you set up in Claude carry over.',
          'You can add tidlly to Claude as a custom connector. Anthropic documents that for Claude, Cowork and Claude Desktop.',
          'Claude Duet is available on Pro, Max, Ultra and Team plans in supported countries. It isn’t on the Free plan, or where the paid plan is billed in the UK, Switzerland or the EEA.',
          'On a Team plan, an owner turns Claude Duet on under Organization settings → Products → Claude Duet.',
        ],
        missing: [
          'Whether a custom connector, one that isn’t in Anthropic’s directory, is available in Claude Duet.',
          'Which connectors are limited or missing in Duet. Anthropic says some are, and names Slack as one with limited features.',
          'Any steps for adding an MCP server to Claude Duet itself.',
        ],
      },
      today: {
        body: 'Nothing here is a claim about Claude Duet. These are the routes that are documented today.',
        points: [
          'Use Claude. Adding tidlly there as a custom connector is documented, and the Claude page has the steps. Anthropic doesn’t say whether Claude Duet can then use it.',
          'Use the agent inside tidlly. It writes, schedules and lists posts, with nothing to connect.',
          'Use another AI tool whose vendor documents adding a remote MCP server, with the address below.',
        ],
      },
      methods: {},
      faq: [
        {
          title: 'Can Claude Duet schedule posts in tidlly?',
          content: 'Anthropic’s documentation doesn’t say. Claude Duet carries over the connectors on your Claude account, but no Duet page mentions custom connectors, which is how tidlly is added to Claude. So tidlly doesn’t list Claude Duet as a way to connect.',
        },
        {
          title: 'If I add tidlly to Claude, will Claude Duet see it?',
          content: 'It isn’t stated. Anthropic says the connectors you set up in Claude are there in Duet, and also that some connectors work with limits in Duet or aren’t available yet. Its custom connector article lists Claude, Cowork and Claude Desktop, not Duet.',
        },
        {
          title: 'Which Claude plans have Claude Duet?',
          content:
            'Anthropic lists Pro, Max, Ultra and Team, in supported countries. It isn’t available on Free, or where the paid plan is billed in the UK, Switzerland or the EEA, and Enterprise can request a private beta. On Team plans an owner has to turn it on; Anthropic says it turns on by default on December 17, 2026 unless the owner keeps it disabled. Duet uses the same plan usage limits as the rest of Claude, including for its background checks.',
        },
        {
          title: 'What works today?',
          content: 'Claude. Anthropic documents adding tidlly as a custom connector, and the Claude page has the steps. The agent inside tidlly needs no setup at all.',
        },
      ],
    },
    nanoclaw: {
      title: 'NanoClaw and tidlly: what NanoClaw documents today | tidlly',
      description: 'NanoClaw documents adding a remote MCP server by URL, but not a sign-in or the header a key is sent in. What its docs say, and what works with tidlly today.',
      h1: 'NanoClaw and tidlly',
      bullets: ['NanoClaw documents adding a remote MCP server to an agent group by URL', 'It documents no sign-in for that server, and no exact way to send a key', 'So there are no complete steps for tidlly yet'],
      blurb: 'The URL is documented, the credential isn’t',
      stand: {
        summary:
          'NanoClaw’s docs show how to add a remote Streamable HTTP MCP server to an agent group by its URL. They document no OAuth sign-in for a server you add, and they say a credential belongs in the credential gateway’s vault without saying which header it is sent in. tidlly’s MCP server needs a sign-in or a key, so the steps can’t be written without guessing.',
        documented: [
          'You add a remote Streamable HTTP MCP server to an agent group with ncl groups config add-mcp-server and --url, then restart the group.',
          'A remote server accepts --headers, a JSON object, for non-secret headers. NanoClaw says to keep real credentials in the vault.',
          'The credential gateway (OneCLI Agent Vault by default, or Iron Proxy) holds a secret with a name and a host pattern, and injects it into requests to that host.',
          'A remote MCP URL must be HTTPS. URLs with embedded credentials or secret-looking query parameters are rejected.',
        ],
        missing: [
          'An OAuth sign-in for an MCP server you add yourself.',
          'Which header a secret in the vault is sent in for a host of your own, such as tidlly’s.',
          'A remote MCP server with a key injected from the vault, shown from start to finish.',
        ],
      },
      today: {
        body: 'There are no complete NanoClaw steps to give. These are the routes that are documented today.',
        points: [
          'Use the agent inside tidlly. It writes, schedules and lists posts, with nothing to connect.',
          'Use an AI tool whose vendor documents adding a remote MCP server, such as Claude Code, ChatGPT or Claude. Each has a page with the exact steps.',
          'If you try NanoClaw anyway, keep your tidlly key in the gateway’s vault. NanoClaw says values given with --env are written to the agent’s container.json, which the agent can read.',
        ],
      },
      methods: {},
      faq: [
        {
          title: 'Can NanoClaw schedule posts in tidlly?',
          content: 'Not with documented steps. NanoClaw documents adding a remote MCP server by URL, but not a sign-in for it or the header its vault sends a key in, and tidlly’s server needs one of the two. So tidlly doesn’t list NanoClaw as a way to connect.',
        },
        {
          title: 'What does NanoClaw document for a remote MCP server?',
          content:
            'A command: ncl groups config add-mcp-server --id <group-id> --name tadween --url {api}/mcp, then ncl groups restart --id <group-id>. That adds the server by its address. It doesn’t send your tidlly key, and NanoClaw’s docs don’t show how the vault would.',
        },
        {
          title: 'Can I put my tidlly key in --headers?',
          content: 'NanoClaw says --headers is for non-secret headers and that real credentials belong in the vault. It also warns that values given with --env end up in the agent’s container.json, which the agent can read. So this page gives no key steps.',
        },
        {
          title: 'Is NanoClaw a hosted service?',
          content: 'No. NanoClaw is open source and self-hosted: you run it and its credential gateway yourself, and each agent runs in its own container.',
        },
        {
          title: 'How can I schedule with AI in tidlly today?',
          content: 'Use the agent inside tidlly, or connect a tool whose vendor documents adding a remote MCP server. Claude Code, ChatGPT and Claude each have a page with the steps.',
        },
      ],
    },
    muse: {
      title: 'Muse and tidlly: what Meta documents today | tidlly',
      description: 'Meta documents custom connectors that Muse builds in chat, but never mentions MCP, a server address or a sign-in. What its help pages say, and what works today.',
      h1: 'Muse and tidlly',
      bullets: ['Muse can build a custom connector when you ask it in chat', 'Meta’s help page never mentions MCP or a server address', 'tidlly isn’t listed in Muse’s Connectors'],
      blurb: 'Custom connectors in chat, no MCP steps',
      stand: {
        summary:
          'Meta documents one way to reach a service that isn’t in Muse’s Connector list: ask Muse to create a custom connector in conversation. Its help page never mentions MCP, a server URL, OAuth sign-in or a header format, so there are no exact steps for adding tidlly.',
        documented: [
          'When a service isn’t in the Connector list, you can ask Muse to create a custom connector.',
          'Muse can write its own custom connectors for services that have their own APIs or CLIs.',
          'Building one can involve retrieving API information from the service, and Muse keeps the credentials in its Secure Credentials Store.',
          'Connectors approved on the Muse Connector Platform are discoverable in Settings → Connectors.',
        ],
        missing: [
          'Any mention of MCP, or of adding a server by its URL. There is no settings form for one.',
          'A sign-in to a server you add, or the header a key is sent in.',
          'Steps that can be repeated: a custom connector is built in conversation, and Meta says it doesn’t review custom connectors.',
        ],
      },
      today: {
        body: 'There are no Muse steps to give. These are the routes that are documented today.',
        points: [
          'Use the agent inside tidlly. It writes, schedules and lists posts, with nothing to connect.',
          'Use an AI tool whose vendor documents adding a remote MCP server, such as ChatGPT, Claude or Claude Code. Each has a page with the exact steps.',
          'From your own code, call tidlly’s public API with the key from Settings, API & MCP.',
        ],
      },
      methods: {},
      faq: [
        {
          title: 'Can Muse schedule posts in tidlly?',
          content: 'Not in a documented way. Meta’s help page covers custom connectors that Muse builds in chat, and never mentions MCP, a server address or a sign-in. So tidlly doesn’t list Muse as a way to connect.',
        },
        {
          title: 'Can I ask Muse to build a custom connector for tidlly?',
          content: 'Meta says Muse can write a custom connector for a service that has its own API, and that it keeps the credentials in its Secure Credentials Store. It gives no steps that can be repeated here, and it says it doesn’t review custom connectors. So there are no Muse steps on this page.',
        },
        {
          title: 'Is tidlly in Muse’s Connectors list?',
          content: 'No. Meta says connectors approved on the Muse Connector Platform are discoverable in Settings → Connectors, and tidlly has no such listing.',
        },
        {
          title: 'How can I schedule with AI in tidlly today?',
          content: 'Use the agent inside tidlly, or connect a tool whose vendor documents adding a remote MCP server. ChatGPT, Claude and Claude Code each have a page with the steps.',
        },
      ],
    },
    manus: {
      title: 'Manus and tidlly: what Manus documents today | tidlly',
      description: 'Manus documents adding an MCP server by URL, but not where a key or sign-in goes. Its Custom API route to tidlly’s public API, in four steps.',
      h1: 'Manus and tidlly',
      bullets: ['Manus documents adding an MCP server by URL, with no field for a credential', 'It also documents saving an API key as a Custom API', 'The steps here use that route, to tidlly’s public API'],
      blurb: 'MCP steps unclear, a Custom API route is documented',
      stand: {
        summary:
          'Manus documents adding your own MCP server by URL, but the form it shows has only a server name and a server URL, and its developer page mentions authentication without saying where it goes. So the MCP route to tidlly can’t be written without guessing. Manus does document a Custom API, a saved key with a note, and this page gives those steps for tidlly’s public API. Manus doesn’t say how it sends the key, so treat them as unverified.',
        documented: [
          'Adding an MCP server by URL: open Connectors, choose Create, then Add MCP by URL, and enter a name and server URL.',
          'A custom MCP server may require an API key, a Bearer token or other credentials.',
          'Saving an API key as a Custom API: a secret name and value, and an optional note about how Manus should use the API.',
        ],
        missing: [
          'Where a key or a sign-in goes when you add an MCP server by URL. The form shows no authentication, header or transport field.',
          'A single menu path. Another Manus page gives Settings → Integrations → Custom MCP Servers → Add Server.',
          'The JSON that “Import MCP by JSON” expects. Manus names the option without describing it.',
          'How a Custom API secret is sent to the API.',
        ],
      },
      today: {
        body: 'The MCP route isn’t documented well enough to write down. The Custom API route is, so the steps below call tidlly’s public API instead of its MCP server.',
        points: [
          'Save your tidlly key in Manus as a Custom API, with the steps below. Manus doesn’t document how it sends the secret, so the note tells it to use the Authorization header. Treat this route as unverified until you have tested it.',
          'Manus says some connectors depend on your account, plan or region.',
          'Use the agent inside tidlly. It writes, schedules and lists posts, with nothing to connect.',
          'Use an AI tool whose vendor documents adding a remote MCP server, such as ChatGPT, Claude or Claude Code. Each has a page with the exact steps.',
        ],
      },
      methods: {
        api: {
          label: 'Public API',
          how: 'A Custom API with your key',
          steps: [
            'In tidlly, open Settings, API & MCP and copy your API key.',
            'In Manus, open Connectors, choose Create, then Custom API.',
            'Give it a name, add a secret name and value for the key, and add a note about how Manus should use the API:',
            'Once it’s added, name tidlly in a task, for example: “Using tidlly, list my channels.”',
          ],
        },
      },
      faq: [
        {
          title: 'Can Manus schedule posts in tidlly?',
          content: 'Manus documents a route to tidlly’s public API: save your key as a Custom API, with a note on how to use it. Manus doesn’t document how the key is sent, so that route is unverified until you test it. Its MCP route isn’t documented exactly, so tidlly doesn’t list Manus as an MCP connection.',
        },
        {
          title: 'Why not add tidlly’s MCP server by URL?',
          content: 'Manus’s Add MCP by URL form shows only a server name and a server URL. tidlly’s MCP server needs a sign-in or a key, and Manus doesn’t document where either goes, so the steps would be a guess.',
        },
        {
          title: 'Does the key need a “Bearer” prefix?',
          content: 'No. tidlly’s public API, at {publicApi}/public/v1, takes the key as it is in the Authorization header. The note in the steps says so, because Manus doesn’t document how it sends a Custom API secret.',
        },
        {
          title: 'Is tidlly in Manus’s connector list?',
          content: 'No. tidlly isn’t listed in any AI app directory. In Manus you add it yourself, as a Custom API.',
        },
      ],
    },
    n8n: {
      title: 'n8n and tidlly: what n8n documents today | tidlly',
      description: 'n8n’s MCP Client Tool docs still name only an SSE endpoint, so there are no exact MCP steps. Its HTTP Request node reaches tidlly’s public API in five steps.',
      h1: 'n8n and tidlly',
      bullets: ['n8n’s MCP Client Tool docs name only an “SSE Endpoint”', 'Its HTTP Request node is documented, with header auth', 'The steps here use that node with tidlly’s public API'],
      blurb: 'MCP steps unclear, the HTTP Request route is documented',
      stand: {
        summary:
          'n8n documents an MCP Client Tool for its AI Agent node, with Bearer, header and OAuth2 authentication. But its docs list only an “SSE Endpoint” parameter and name no streamable HTTP option, so exact MCP steps would mean guessing labels. The HTTP Request node is documented in full, and this page gives its steps for tidlly’s public API.',
        documented: [
          'The MCP Client Tool node supports Bearer, generic header, multiple headers and OAuth2 authentication.',
          'With OAuth2, n8n Cloud registers itself by Dynamic Client Registration (DCR).',
          'The HTTP Request node queries any app or service that has a REST API.',
          'A header auth credential takes the header’s name and its value.',
        ],
        missing: [
          'A streamable HTTP option for the MCP Client Tool. Its docs list only an “SSE Endpoint”.',
          'The choices under Server Transport on the MCP Client node. The docs name the setting, not its options.',
          'Field labels that match the current node, which exact MCP steps would need.',
        ],
      },
      today: {
        body: 'The MCP route isn’t documented well enough to write down. The HTTP Request node is, so the steps below call tidlly’s public API instead of its MCP server.',
        points: [
          'Call tidlly’s public API from an HTTP Request node, with the steps below. The key goes in the Authorization header as it is, with no “Bearer” prefix.',
          'If you try the MCP Client Tool anyway, first check that your node shows a Server Transport set to HTTP Streamable. n8n’s docs still describe an “SSE Endpoint” field.',
          'Use the agent inside tidlly. It writes, schedules and lists posts, with nothing to connect.',
          'Use an AI tool whose vendor documents adding a remote MCP server, such as Claude Code or ChatGPT. Each has a page with the exact steps.',
        ],
      },
      methods: {
        api: {
          label: 'Public API',
          how: 'An HTTP Request node with your key',
          steps: [
            'In tidlly, open Settings, API & MCP and copy your API key.',
            'In n8n, add an HTTP Request node.',
            'Set Method to GET and URL to the tidlly endpoint that lists your channels:',
            'Set Authentication to Generic Credential Type, choose Header auth, and create the credential with this header Name and Value:',
            'Run the node. It returns your connected channels. Call the other /public/v1 endpoints (posts, media) the same way.',
          ],
        },
      },
      faq: [
        {
          title: 'Can n8n schedule posts in tidlly?',
          content: 'Yes, through tidlly’s public API. An HTTP Request node with your key in a header auth credential calls {publicApi}/public/v1, and the same credential works for the posts and media endpoints. This is the public API, not the MCP server.',
        },
        {
          title: 'Can I use n8n’s MCP Client Tool with tidlly?',
          content: 'There are no exact steps to give. n8n’s docs for that node list only an “SSE Endpoint” and name no streamable HTTP option. If you try it, first check that your node shows a Server Transport set to HTTP Streamable.',
        },
        {
          title: 'Does the key need a “Bearer” prefix?',
          content: 'No. tidlly’s public API takes the key as it is in the Authorization header, so the credential’s Name is Authorization and its Value is the key alone.',
        },
        {
          title: 'Where do I get the key?',
          content: 'In tidlly, under Settings, API & MCP. If you rotate it there, the old key stops working right away, so update the credential in n8n.',
        },
      ],
    },
    cue: {
      title: 'Cue and tidlly: what Cue documents today | tidlly',
      description: 'Cue connects only to the apps in its own catalog, and tidlly isn’t one of them. What Cue’s help center says, and how to schedule with AI in tidlly today.',
      h1: 'Cue and tidlly',
      bullets: ['Cue connects to the apps in its own catalog', 'tidlly isn’t listed there', 'Cue’s help center documents no way to add your own MCP server'],
      blurb: 'Only apps from Cue’s own catalog',
      stand: {
        summary: 'Cue connects only to the apps in its own catalog. tidlly isn’t listed there, and Cue’s help center documents no way to add your own MCP server or API key. So there is no documented way to use tidlly from Cue.',
        documented: [
          'You connect an app from Apps in Cue, or from Explore apps on Cue Desktop, and complete that app’s authorization.',
          'Cue is a personal AI agent app from Manus, and it uses the same account as Manus.',
        ],
        missing: [
          'Adding your own MCP server by its address.',
          'Saving a custom API key, or building a custom connector.',
          'Whether the custom connectors Manus documents are available inside Cue.',
        ],
      },
      today: {
        body: 'There are no Cue steps to give. These are the routes that are documented today.',
        points: [
          'Use the agent inside tidlly. It writes, schedules and lists posts, with nothing to connect.',
          'Use an AI tool whose vendor documents adding a remote MCP server, such as ChatGPT, Claude or Claude Code. Each has a page with the exact steps.',
          'From your own code, call tidlly’s public API with the key from Settings, API & MCP.',
        ],
      },
      methods: {},
      faq: [
        {
          title: 'Can Cue schedule posts in tidlly?',
          content: 'Not in a documented way. Cue’s help center covers connecting apps from its own catalog only, and tidlly isn’t in that catalog.',
        },
        {
          title: 'Can I add tidlly’s MCP server to Cue myself?',
          content: 'Cue’s help center has no article about adding your own MCP server, a custom API key or a custom connector. Without one, there are no steps to give.',
        },
        {
          title: 'Is Cue the same as Manus?',
          content: 'Cue is a personal AI agent app from Manus, and the two use the same account. Manus documents custom connectors; Cue’s help center doesn’t say they are available in Cue.',
        },
        {
          title: 'How can I schedule with AI in tidlly today?',
          content: 'Use the agent inside tidlly, or connect a tool whose vendor documents adding a remote MCP server. ChatGPT, Claude and Claude Code each have a page with the steps.',
        },
      ],
    },
  },
};
