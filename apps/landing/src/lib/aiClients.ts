import type { IconName } from '@/components/icons';

// The AI tools the site names, as facts that don't change with the language: how each one
// connects, the exact snippets, and the vendor's own docs (with the line that backs each
// claim). Steps follow the vendor's current docs, checked on CLIENTS_CHECKED, and the same
// snippets as Settings → API & MCP in the app; where the app's wording is older, the notes
// file lists the differences. The words for each step live in content/aiClients.en.ts and
// content/aiClients.ar.ts, in the same order.
//
// Every tool is listed, in one of three tiers, and a page may claim only what the tool's
// vendor documents today:
//   documented  the vendor documents adding your own remote MCP server (OAuth sign-in or a
//               URL with a header): the full page, with the steps;
//   vague       the vendor says custom servers are supported but not how, exactly: a status
//               page that says so and gives the nearest documented route;
//   none        only apps in the vendor's own catalog, where tidlly isn't listed: a status
//               page that says so.
// AI_CLIENTS have a page; MORE_AI_CLIENTS are named in the menu, the footer and on /ai-agent
// until their copy is written. docs/tadween/ai-client-pages-notes.md has the doc checks.
//
// In code, {api} is the MCP base (NEXT_PUBLIC_MCP_URL or NEXT_PUBLIC_API_URL, else a placeholder) and the key is
// always a placeholder in a header or an environment variable, never in a URL.

export type ClientKind = 'assistant' | 'coding' | 'agent';
export type ClientTier = 'documented' | 'vague' | 'none';
/** `api` is tidlly's public REST API, for tools whose documented route is an HTTP request. */
export type ClientAuth = 'oauth' | 'key' | 'api';

/** A snippet a step shows under its text, with the label on its window. */
export interface ClientCode {
  label: string;
  code: string;
}

export interface ClientMethod {
  auth: ClientAuth;
  /** One entry per step: the snippet that step shows, or null when it is text only. */
  steps: (ClientCode | null)[];
}

/** A page of the vendor's documentation, and the line on it (25 words or fewer, verbatim)
    that backs what the client's page says. */
export interface ClientDoc {
  label: string;
  url: string;
  quote: string;
}

/** What the menu, the footer and the lists need of every tool, page or not. */
export interface AiClientListing {
  slug: string;
  /** The product's own name, always shown as text in its own spelling. */
  name: string;
  /** The product's mark (Simple Icons, CC0 SVG, unmodified, in the brand's colour) in
      public/logos. Used to say "works with"; the footer carries the trademark notice.
      Without one (no openly licensed mark), the tool shows its initial on a tile. */
  logo?: string;
  /** The product's app icon, as the vendor's own site serves it (public/ai-icons; a mark from
      public/logos for a tool without one), shown as a rounded square in the site bar's menu
      and the footer. `plate` sets a mark with no background of its own on white, so dark
      marks stay visible in the dark theme. */
  icon: { src: string; plate?: boolean };
  /** The brand's colour, where a mark drawn as a mask takes it on hover. Near-black brands
      leave it out and keep the text colour. */
  brand?: string;
  /** Always-on, self-hosted and desktop agents are `agent`. */
  kind: ClientKind;
  tier: ClientTier;
}

export interface AiClientFacts extends AiClientListing {
  /** The first method is the one a documented client's page leads with ("Connect in N
      steps"). A status page shows the methods the vendor does document, if any. */
  methods: ClientMethod[];
  /** The vendor's documentation, the first being the page the steps or the status rest on. */
  docs: ClientDoc[];
  /** The day the docs were last read (ISO), shown on the page and in the sitemap. */
  checked: string;
  /** Slugs of other clients with a page. */
  related: string[];
  /** On a status page: the slug of the closest client with documented steps. */
  sibling?: string;
}

/** The day every vendor's documentation below was last read. */
export const CLIENTS_CHECKED = '2026-12-10';

const OAUTH_URL = '{api}/mcp-oauth-dynamic';
const MCP_URL = '{api}/mcp';
const KEY = '<your-api-key>';
/** The public REST API, for `api` methods. {publicApi} is its own base (NEXT_PUBLIC_API_URL),
    which can be another host than {api}. */
const PUBLIC_API_URL = '{publicApi}/public/v1';

const json = (value: object) => JSON.stringify(value, null, 2);
/** Puts the key in an environment variable, in the shell profile, for clients that read it. */
const EXPORT_KEY = { label: 'Shell profile', code: `export TADWEEN_API_KEY="${KEY}"` };

/** A neutral glyph per kind of client, for places that draw a client's window. */
export const KIND_ICON: Record<ClientKind, IconName> = { assistant: 'message-circle', coding: 'terminal', agent: 'bot' };

/** The MCP tools a client sees on {api}/mcp-oauth-dynamic and {api}/mcp, as the backend names
    them (libraries/nestjs-libraries/src/chat/tools): the ones a reader needs to know, not the
    full set. Helper tools (video status and options, upload widgets) and clipping, which depends
    on the server's configuration, are left out. What each one does is in the copy (page.mcpTools). */
export const MCP_TOOLS = [
  'integrationList',
  'groupList',
  'integrationSchema',
  'triggerTool',
  'integrationSchedulePostTool',
  'postsListTool',
  'postSettingsTool',
  'uploadFromUrlTool',
  'generateImageTool',
  'generateVideoTool',
] as const;
export type McpTool = (typeof MCP_TOOLS)[number];

/** The MCP addresses the code window lists: sign-in for every client, a key in a header for
    clients that take one. */
export const MCP_ENDPOINTS: Record<Exclude<ClientAuth, 'api'>, string> = { oauth: OAUTH_URL, key: MCP_URL };

/** The command that adds tidlly to Claude Code: on its page, and in the power grid's terminal. */
export const CLAUDE_CODE_ADD = `claude mcp add --transport http tadween ${OAUTH_URL}`;

/** The clients with a page, each with its copy in both languages (lib/clientRoutes.ts fails the
    build otherwise): `items` for a documented client, `status` for the others. */
export const AI_CLIENTS: AiClientFacts[] = [
  {
    slug: 'chatgpt',
    icon: { src: '/ai-icons/chatgpt.png' },
    logo: '/logos/chatgpt.svg',
    brand: '#10a37f',
    name: 'ChatGPT',
    kind: 'assistant',
    tier: 'documented',
    methods: [{ auth: 'oauth', steps: [null, null, { label: 'Server URL', code: OAUTH_URL }, null, null, null, null] }],
    docs: [
      { label: 'OpenAI Developers: Add custom MCP server', url: 'https://developers.openai.com/api/docs/guides/custom-mcp-server', quote: 'Select the plus button, then Add custom MCP server.' },
      { label: 'OpenAI Developers: Authenticate users', url: 'https://developers.openai.com/plugins/build/auth', quote: 'If you include registration_endpoint, ChatGPT can register dynamically when the plugin builder chooses DCR or CIMD is not available.' },
      {
        label: 'OpenAI Help Center: Connecting custom MCP servers in ChatGPT',
        url: 'https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt',
        quote: 'Custom MCP server connections and full MCP support are available for ChatGPT Business and Enterprise/Edu customers on ChatGPT web.',
      },
      { label: 'OpenAI Help Center: Plugins in ChatGPT', url: 'https://help.openai.com/en/articles/20001256-plugins-in-chatgpt', quote: 'Create plugins with MCPs: Allows members to create plugins that use MCP servers. Off by default for Enterprise.' },
    ],
    checked: CLIENTS_CHECKED,
    related: ['claude', 'claude-code', 'openai-dots'],
  },
  {
    slug: 'codex',
    icon: { src: '/ai-icons/codex.png' },
    logo: '/logos/chatgpt.svg',
    brand: '#10a37f',
    name: 'Codex',
    kind: 'coding',
    tier: 'documented',
    methods: [
      { auth: 'oauth', steps: [{ label: 'Terminal', code: `codex mcp add tadween --url ${OAUTH_URL}` }, { label: 'Terminal', code: 'codex mcp login tadween' }, null] },
      {
        auth: 'key',
        steps: [
          { label: 'Terminal', code: EXPORT_KEY.code },
          { label: 'Terminal', code: `codex mcp add tadween --url ${MCP_URL} --bearer-token-env-var TADWEEN_API_KEY` },
          { label: '~/.codex/config.toml', code: `[mcp_servers.tadween]\nurl = "${MCP_URL}"\nbearer_token_env_var = "TADWEEN_API_KEY"` },
          null,
        ],
      },
    ],
    // One entry per page: the CLI page also has the lines for codex mcp login and bearer_token_env_var.
    docs: [
      { label: 'ChatGPT docs: Model Context Protocol (Codex CLI)', url: 'https://learn.chatgpt.com/docs/extend/mcp?surface=cli', quote: 'OAuth authentication, including Client ID Metadata Documents (CIMD) and Dynamic Client Registration (DCR)' },
      { label: 'ChatGPT docs: Codex CLI command line options', url: 'https://learn.chatgpt.com/docs/developer-commands?surface=cli', quote: 'Register a streamable HTTP server instead of stdio. Mutually exclusive with COMMAND....' },
      { label: 'ChatGPT docs: Model Context Protocol (ChatGPT desktop app)', url: 'https://learn.chatgpt.com/docs/extend/mcp?surface=app', quote: "Enter a name, choose STDIO or Streamable HTTP, and provide the server's command or URL." },
      { label: 'ChatGPT docs: Model Context Protocol (IDE extension)', url: 'https://learn.chatgpt.com/docs/extend/mcp?surface=ide', quote: 'Open the gear menu, then select MCP servers.' },
    ],
    checked: CLIENTS_CHECKED,
    related: ['chatgpt', 'claude-code', 'cursor'],
  },
  {
    // The same custom connector as Claude's, so the same steps up to the last one.
    slug: 'claude-cowork',
    icon: { src: '/ai-icons/claude-orange.png' },
    logo: '/logos/claude.svg',
    brand: '#d97757',
    name: 'Claude Cowork',
    kind: 'agent',
    tier: 'documented',
    methods: [
      { auth: 'oauth', steps: [null, null, { label: 'Server URL', code: OAUTH_URL }, null, null, null, null, null, null] },
      { auth: 'key', steps: [null, null, { label: 'Server URL', code: MCP_URL }, null, null, { label: 'API key', code: KEY }, null, null] },
    ],
    docs: [
      {
        label: 'Claude Help Center: Get started with custom connectors using remote MCP',
        url: 'https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp',
        quote: 'Custom connectors using remote MCP are available on Claude, Cowork, and Claude Desktop for users on Free, Pro, Max, Ultra, Team, and Enterprise plans.',
      },
      { label: 'Claude Docs: Cowork overview', url: 'https://claude.com/docs/cowork/overview', quote: 'Cowork loads the ones enabled for your claude.ai account, synced at session start' },
      { label: 'Claude Docs: Use Cowork on web, desktop, and mobile', url: 'https://claude.com/docs/cowork/surfaces', quote: 'Cowork is available on Pro, Max, Ultra, Team, and Enterprise plans.' },
      {
        label: 'Claude Docs: Add a connector that isn’t in the directory',
        url: 'https://claude.com/docs/connectors/custom/add-unlisted',
        quote: 'Automatic registration (DCR) or Register automatically: Claude registers OAuth clients with the server as users connect, using Dynamic Client Registration.',
      },
    ],
    checked: CLIENTS_CHECKED,
    related: ['claude', 'claude-code', 'chatgpt'],
  },
  {
    // Octicons' Copilot mark (MIT, notice in the file); Simple Icons has no VS Code mark.
    slug: 'vscode',
    icon: { src: '/ai-icons/vscode.png', plate: true },
    logo: '/logos/github-copilot.svg',
    name: 'GitHub Copilot in VS Code',
    kind: 'coding',
    tier: 'documented',
    methods: [
      { auth: 'oauth', steps: [null, null, { label: 'Server URL', code: OAUTH_URL }, null, null, null] },
      {
        auth: 'key',
        steps: [
          EXPORT_KEY,
          {
            label: '~/.copilot/mcp-config.json',
            code: ['{', '  "mcpServers": {', '    "tadween": {', '      "type": "http",', `      "url": "${MCP_URL}",`, '      "headers": {', '        "Authorization": "Bearer ${TADWEEN_API_KEY}"', '      },', '      "tools": ["*"]', '    }', '  }', '}'].join('\n'),
          },
          null,
        ],
      },
    ],
    docs: [
      { label: 'VS Code docs: Add and use MCP servers', url: 'https://code.visualstudio.com/docs/agent-customization/mcp-servers', quote: 'With Copilot selected, run Chat: Open Customizations and select MCP Servers. Select Add Server (+) in the User group.' },
      { label: 'VS Code docs: MCP configuration reference', url: 'https://code.visualstudio.com/docs/agents/reference/mcp-configuration', quote: "Use Authenticate in the session's server actions when offered." },
      { label: 'VS Code docs: Migrate customizations', url: 'https://code.visualstudio.com/docs/agent-customization/migrate-customizations', quote: 'Create the corresponding portable entry with ${SERVICE_API_KEY} instead:' },
      { label: 'VS Code docs: MCP developer guide, Authorization', url: 'https://code.visualstudio.com/api/extension-guides/ai/mcp', quote: "If your authorization server doesn't support CIMD, use Dynamic Client Registration (DCR)" },
      { label: 'GitHub Docs: About Model Context Protocol (MCP)', url: 'https://docs.github.com/en/copilot/concepts/context/mcp', quote: 'with the MCP servers in Copilot policy. The policy is disabled by default.' },
    ],
    checked: CLIENTS_CHECKED,
    related: ['cursor', 'claude-code', 'codex'],
  },
  {
    // The terminal (the grok command). Its desktop app, the Agents Window, is the former
    // Cursor and has the cursor page. No openly licensed mark, so it shows its initial.
    slug: 'grok-build',
    icon: { src: '/ai-icons/grok.png' },
    name: 'Grok Build',
    kind: 'coding',
    tier: 'documented',
    methods: [
      { auth: 'oauth', steps: [{ label: 'Terminal', code: `grok mcp add --transport http tadween ${OAUTH_URL}` }, { label: 'Terminal', code: 'grok' }, null] },
      {
        auth: 'key',
        steps: [
          { label: 'Terminal', code: EXPORT_KEY.code },
          // Double quotes, as the vendor's examples have them: the shell fills in the key.
          { label: 'Terminal', code: `grok mcp add --transport http tadween ${MCP_URL} --header "Authorization: Bearer \${TADWEEN_API_KEY}"` },
          { label: 'Terminal', code: 'grok mcp doctor tadween' },
        ],
      },
    ],
    docs: [
      { label: 'Grok Build docs: MCP servers (Terminal UI)', url: 'https://docs.grok.com/build/features/mcp-servers', quote: 'Servers that require OAuth trigger a browser flow on first use; tokens are stored under ~/.grok/mcp_credentials.json.' },
      { label: 'Grok Build docs: Terminal UI', url: 'https://docs.grok.com/build/overview', quote: 'The Grok Build TUI runs Grok Build in your terminal as the grok command.' },
      { label: 'Grok Build docs: The new Grok Build CLI', url: 'https://docs.grok.com/build/whats-new', quote: 'The new Grok Build CLI combines the best of the two CLIs, the Grok CLI and the agent CLI.' },
      { label: 'Grok Build docs: Model context protocol (MCP), Agents Window', url: 'https://docs.grok.com/build/agents-window/mcp', quote: 'With dynamic client registration, Grok Build registers as a public client with no client secret.' },
    ],
    checked: CLIENTS_CHECKED,
    related: ['cursor', 'claude-code', 'codex'],
  },
  {
    // Also covers Perplexity Computer, which shares the Plugins page and its connectors.
    slug: 'perplexity',
    icon: { src: '/ai-icons/perplexity.png' },
    logo: '/logos/perplexity.svg',
    brand: '#1fb8cd',
    name: 'Perplexity',
    kind: 'assistant',
    tier: 'documented',
    methods: [{ auth: 'oauth', steps: [null, null, { label: 'MCP server URL', code: OAUTH_URL }, null, null, null, null] }],
    // One entry per page: the first article also has the lines on dynamic client registration
    // and on Enterprise members.
    docs: [
      {
        label: 'Perplexity Help Center: Adding Custom Remote Connectors',
        url: 'https://www.perplexity.ai/help-center/en/articles/13915507-adding-custom-remote-connectors',
        quote: 'Under Advanced, set Authentication to OAuth, API Key, or None (see Authentication options), Transport to Streamable HTTP or SSE',
      },
      {
        label: 'Perplexity Help Center: Where did Connectors and Skills go?',
        url: 'https://www.perplexity.ai/help-center/en/articles/2026100703-where-did-connectors-and-skills-go',
        quote: 'Connectors and Skills are now on the Plugins page in Perplexity Computer.',
      },
      {
        label: 'Perplexity Help Center: Local and Remote MCPs for Perplexity',
        url: 'https://www.perplexity.ai/help-center/en/articles/11502712-local-and-remote-mcps-for-perplexity',
        quote: 'Select Add custom → Connector → Add MCP connector.',
      },
      {
        label: 'Perplexity Help Center: Troubleshooting connectors',
        url: 'https://www.perplexity.ai/help-center/en/articles/2026091802-troubleshooting-connectors',
        quote: 'Some connectors and Custom MCP servers are limited to Pro, Max, or Enterprise.',
      },
      {
        label: 'Perplexity Help Center: Why can’t I see focus mode on my search bar?',
        url: 'https://www.perplexity.ai/help-center/en/articles/10354759-why-can-t-i-see-focus-mode-on-my-search-bar',
        quote: 'Select + in the search bar and choose Use a plugin, or mention a connected plugin with @ in your prompt.',
      },
    ],
    checked: CLIENTS_CHECKED,
    related: ['chatgpt', 'claude', 'claude-cowork'],
  },
  {
    slug: 'claude',
    icon: { src: '/ai-icons/claude.png' },
    logo: '/logos/claude.svg',
    brand: '#d97757',
    name: 'Claude',
    kind: 'assistant',
    tier: 'documented',
    methods: [
      { auth: 'oauth', steps: [null, null, { label: 'Server URL', code: OAUTH_URL }, null, null, null, null, null, null] },
      { auth: 'key', steps: [null, null, { label: 'Server URL', code: MCP_URL }, null, null, { label: 'API key', code: KEY }, null, null] },
    ],
    docs: [
      {
        label: 'Claude Help Center: Get started with custom connectors using remote MCP',
        url: 'https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp',
        quote: 'Custom connectors using remote MCP are available on Claude, Cowork, and Claude Desktop for users on Free, Pro, Max, Ultra, Team, and Enterprise plans.',
      },
      {
        label: 'Claude Docs: Add a connector that isn’t in the directory',
        url: 'https://claude.com/docs/connectors/custom/add-unlisted',
        quote: 'Automatic registration (DCR) or Register automatically: Claude registers OAuth clients with the server as users connect, using Dynamic Client Registration.',
      },
      { label: 'Claude Docs: Build an MCP server for Claude', url: 'https://claude.com/docs/connectors/building', quote: 'Use Streamable HTTP, which the MCP specification defines for remote servers.' },
      {
        label: 'Claude Help Center: Use connectors to extend Claude’s capabilities',
        url: 'https://support.claude.com/en/articles/11176164-use-connectors-to-extend-claude-s-capabilities',
        quote: 'Installing connectors on mobile is currently in beta—Claude Desktop and web remain the primary path for custom connectors.',
      },
    ],
    checked: CLIENTS_CHECKED,
    related: ['chatgpt', 'claude-code', 'cursor'],
  },
  {
    // The Gemini app (gemini.google.com), not Gemini CLI: Google's help page documents custom
    // apps for it, in the US only (see the page's notes).
    slug: 'gemini',
    icon: { src: '/ai-icons/gemini.png', plate: true },
    logo: '/logos/gemini.svg',
    brand: '#8e75b2',
    name: 'Gemini',
    kind: 'assistant',
    tier: 'documented',
    methods: [{ auth: 'oauth', steps: [null, null, null, { label: 'MCP server URL', code: OAUTH_URL }, null, null] }],
    docs: [
      {
        label: 'Gemini Apps Help: Connect & manage custom apps for Gemini Apps',
        url: 'https://support.google.com/gemini/answer/17209137?hl=en',
        quote: 'If the server doesn’t support Dynamic Client Registration, next to “Advanced features,” click Show more, then enter your credentials.',
      },
      {
        label: 'Google Connected Apps Platform: MCP connected app integration standards',
        url: 'https://developers.google.com/connected-apps/mcp/server-optimization',
        quote: 'The Connected Apps Platform strictly supports the Streamable HTTP transport',
      },
      {
        label: 'Gemini Code Assist: consumer accounts',
        url: 'https://developers.google.com/gemini-code-assist/docs/deprecations/code-assist-individuals?hl=en',
        quote: 'you can no longer use the Login with Google option to access the IDE extensions or Gemini CLI.',
      },
    ],
    checked: CLIENTS_CHECKED,
    related: ['chatgpt', 'claude', 'grok-bot'],
  },
  {
    slug: 'grok-bot',
    icon: { src: '/ai-icons/grok.png' },
    name: 'Grok Bot',
    kind: 'agent',
    tier: 'documented',
    methods: [
      { auth: 'oauth', steps: [null, null, { label: 'Server URL', code: OAUTH_URL }, null, null, null] },
      { auth: 'key', steps: [null, { label: 'Server URL', code: MCP_URL }, { label: 'HTTP header', code: `Authorization: Bearer ${KEY}` }, null] },
    ],
    docs: [
      { label: 'Grok Bot docs: Use the computer and apps', url: 'https://docs.grok.com/grok-bot/computer-and-apps', quote: 'To add one yourself in the desktop app, choose Add a custom connector at the bottom of Connect apps.' },
      { label: 'Grok Bot docs: MCP support', url: 'https://docs.grok.com/grok-bot/mcp', quote: 'Supports both pre-registered OAuth clients (Client ID / Client Secret) and Dynamic Client Registration (DCR).' },
      { label: 'Grok Bot on The X Subscription', url: 'https://docs.grok.com/x-subscription/grok-bot', quote: "The Plus plan doesn't include Grok Bot." },
    ],
    checked: CLIENTS_CHECKED,
    related: ['cursor', 'openai-dots', 'gemini'],
  },
  {
    // Key first: Kimi Code's doc gives the bearer-key entry in full, and doesn't say how its
    // OAuth sign-in registers a client.
    slug: 'kimi-code',
    icon: { src: '/ai-icons/kimi.png' },
    logo: '/logos/kimi.svg',
    name: 'Kimi Code',
    kind: 'coding',
    tier: 'documented',
    methods: [
      {
        auth: 'key',
        steps: [
          { label: '~/.kimi-code/mcp.json', code: json({ mcpServers: { tadween: { url: MCP_URL, bearerTokenEnvVar: 'TADWEEN_API_KEY' } } }) },
          { label: 'Terminal', code: `export TADWEEN_API_KEY=${KEY}\nkimi` },
          null,
        ],
      },
      { auth: 'oauth', steps: [{ label: '~/.kimi-code/mcp.json', code: json({ mcpServers: { tadween: { url: OAUTH_URL } } }) }, { label: 'Kimi Code', code: '/mcp-config login tadween' }, null] },
    ],
    docs: [
      {
        label: 'Kimi Code CLI docs: Model Context Protocol',
        url: 'https://moonshotai.github.io/kimi-code/en/customization/mcp.html',
        quote: 'Pass static credentials with headers or bearerTokenEnvVar. For OAuth, run /mcp-config login <server-name> to authorize in the browser.',
      },
      {
        label: 'Kimi Code CLI docs: Model Context Protocol (kimi.com)',
        url: 'https://www.kimi.com/code/docs/en/kimi-code-cli/customization/mcp.html',
        quote: 'Entries with command are stdio servers; entries with url and no transport are HTTP servers; SSE servers require transport: "sse".',
      },
      { label: 'Kimi help: Membership Benefits', url: 'https://www.kimi.com/en/help/kimi-code/benefits', quote: 'The Go tier has no coding quota; Plus and above can use Kimi Code.' },
      {
        label: 'Kimi help: How to Create a Personal Plugin',
        url: 'https://www.kimi.ai/help/plugins-and-skills/create',
        quote: "only the information that can't be inferred, like an MCP server URL or an icon, will be confirmed with you.",
      },
    ],
    checked: CLIENTS_CHECKED,
    related: ['claude-code', 'cursor', 'deepseek-harness'],
  },
  {
    // DeepSeek Harness (dsh), not the DeepSeek chat app. A developer preview, and key only: the
    // harness has no browser sign-in for a server you add yourself.
    slug: 'deepseek-harness',
    icon: { src: '/logos/deepseek.svg', plate: true },
    logo: '/logos/deepseek.svg',
    brand: '#5786fe',
    name: 'DeepSeek Harness',
    kind: 'agent',
    tier: 'documented',
    methods: [
      {
        auth: 'key',
        steps: [
          {
            label: 'tadween.cordis.yml',
            code: [
              '- insert:',
              '    - id: mcp-tadween',
              "      name: '@deepseek-ai/dsh-mcp-client'",
              '      config:',
              '        serverName: tadween',
              '        transport: streamable-http',
              `        url: ${MCP_URL}`,
              '        headers:',
              "          Authorization: !!js '`Bearer ${process.env.TADWEEN_API_KEY}`'",
            ].join('\n'),
          },
          { label: 'Terminal', code: `export TADWEEN_API_KEY=${KEY}\nnpx @deepseek-ai/dsh web --patch "$PWD/tadween.cordis.yml"` },
          null,
        ],
      },
    ],
    docs: [
      {
        label: 'DeepSeek Harness docs: Connect a third-party memory MCP server',
        url: 'https://deepseek-harness.github.io/deepseek-harness/en/guide/mcp-memory.html',
        quote: 'For a remote server, use transport: streamable-http, url, and headers instead.',
      },
      {
        label: 'DeepSeek Harness: @deepseek-ai/dsh-mcp-client README',
        url: 'https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/mcp/mcp-client/README.md',
        quote: 'Choose stdio for a local program and Streamable HTTP for a service',
      },
      {
        label: 'DeepSeek Harness: @deepseek-ai/dsh-mcp-manager README',
        url: 'https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/mcp/mcp-manager/README.md',
        quote: 'no browser surface authorizes any other server, because authorization runs only through Host callers.',
      },
      { label: 'DeepSeek Harness repository README', url: 'https://github.com/deepseek-ai/deepseek-harness', quote: 'DeepSeek Harness is in developer preview and iterating rapidly.' },
    ],
    checked: CLIENTS_CHECKED,
    related: ['kimi-code', 'claude-code', 'cursor'],
  },
  {
    slug: 'claude-code',
    icon: { src: '/logos/claude-code.svg', plate: true },
    logo: '/logos/claude-code.svg',
    brand: '#d97757',
    name: 'Claude Code',
    kind: 'coding',
    tier: 'documented',
    methods: [
      { auth: 'oauth', steps: [{ label: 'Terminal', code: CLAUDE_CODE_ADD }, { label: 'Claude Code', code: '/mcp' }, null, { label: 'Terminal', code: 'claude mcp login tadween' }] },
      { auth: 'key', steps: [{ label: 'Terminal', code: `claude mcp add --transport http tadween ${MCP_URL} \\\n  --header "Authorization: Bearer ${KEY}"` }, null] },
    ],
    docs: [
      { label: 'Claude Code docs: Connect Claude Code to tools via MCP', url: 'https://code.claude.com/docs/en/mcp', quote: "Some MCP servers don't support automatic OAuth setup via Dynamic Client Registration." },
      { label: 'Claude Code docs: MCP quickstart', url: 'https://code.claude.com/docs/en/mcp-quickstart', quote: 'Select sentry from the list, press Enter, and choose Authenticate.' },
      { label: 'Claude Code docs: Set up Claude Code', url: 'https://code.claude.com/docs/en/setup', quote: 'Claude Code requires a Pro, Max, Ultra, Team, Enterprise, or Console account.' },
    ],
    checked: CLIENTS_CHECKED,
    related: ['claude', 'cursor', 'chatgpt'],
  },
  {
    // Self-hosted: the commands run on the machine that runs the OpenClaw Gateway. The entry
    // names its transport, because a URL entry without one uses SSE.
    slug: 'openclaw',
    icon: { src: '/ai-icons/openclaw.png', plate: true },
    name: 'OpenClaw',
    kind: 'agent',
    tier: 'documented',
    methods: [
      {
        auth: 'oauth',
        steps: [
          { label: 'Terminal', code: `openclaw mcp set tadween '${JSON.stringify({ url: OAUTH_URL, transport: 'streamable-http', auth: 'oauth' })}'` },
          { label: 'Terminal', code: 'openclaw mcp login tadween' },
          { label: 'Terminal', code: 'openclaw mcp doctor tadween --probe' },
          null,
        ],
      },
      {
        auth: 'key',
        steps: [
          { label: 'Terminal', code: `openclaw mcp set tadween '${JSON.stringify({ url: MCP_URL, transport: 'streamable-http', headers: { Authorization: `Bearer ${KEY}` } })}'` },
          { label: 'Terminal', code: 'openclaw mcp doctor tadween --probe' },
        ],
      },
    ],
    docs: [
      {
        label: 'OpenClaw docs: Transports and OAuth',
        url: 'https://docs.openclaw.ai/cli/mcp/transports',
        quote: "When a server has no client registration for OpenClaw yet, OpenClaw registers itself with the server's authorization server as OpenClaw MCP",
      },
      { label: 'OpenClaw docs: Connect MCP servers', url: 'https://docs.openclaw.ai/tools/mcp', quote: 'Give it a unique name and pick a transport: Streamable HTTP, SSE, or Stdio.' },
      { label: 'OpenClaw docs: Configuration (MCP, skills, and plugins)', url: 'https://docs.openclaw.ai/gateway/config-extensions', quote: 'Remote entries use transport: "streamable-http" or transport: "sse";' },
    ],
    checked: CLIENTS_CHECKED,
    related: ['hermes-agent', 'rakazo', 'claude-code'],
  },
  {
    // Self-hosted. Hermes offers a CIMD client ID first and falls back to DCR, which is what
    // tidlly serves. A URL entry with no transport uses Streamable HTTP.
    slug: 'hermes-agent',
    icon: { src: '/ai-icons/hermes-agent.png' },
    name: 'Hermes Agent',
    kind: 'agent',
    tier: 'documented',
    methods: [
      { auth: 'oauth', steps: [{ label: 'Terminal', code: `hermes mcp add tadween --url ${OAUTH_URL} --auth oauth` }, null, null, null] },
      { auth: 'key', steps: [{ label: 'Terminal', code: `hermes mcp add tadween --url ${MCP_URL}` }, null, null] },
    ],
    docs: [
      { label: 'Hermes Agent docs: MCP (Model Context Protocol)', url: 'https://hermesagent.com/docs/user-guide/features/mcp', quote: 'Otherwise an HTTP server asks whether it needs authentication; yes prompts for a bearer token' },
      {
        label: 'Hermes Agent docs: MCP Config Reference',
        url: 'https://hermesagent.com/docs/reference/mcp-config-reference',
        quote: 'and otherwise registers via DCR exactly as before. DCR is deprecated in the MCP spec but still what almost every deployed server uses today.',
      },
    ],
    checked: CLIENTS_CHECKED,
    related: ['openclaw', 'paperclip', 'claude-code'],
  },
  {
    // Self-hosted. The connector on the Plugins page is the documented path on every runner;
    // agents never speak MCP themselves, Paperclip attaches the connector to their runs.
    slug: 'paperclip',
    icon: { src: '/ai-icons/paperclip.svg' },
    name: 'Paperclip',
    kind: 'agent',
    tier: 'documented',
    methods: [
      { auth: 'oauth', steps: [null, { label: 'MCP server URL', code: OAUTH_URL }, null, null] },
      { auth: 'key', steps: [null, { label: 'MCP server URL', code: MCP_URL }, { label: 'Key or token', code: KEY }, null] },
    ],
    docs: [
      {
        label: 'Paperclip docs: Connect a custom MCP server',
        url: 'https://docs.paperclip.ing/connectors/custom-mcp-servers/',
        quote: 'Select Add > MCP server URL, paste the full http or https address, select Continue, and then select Check link.',
      },
      { label: 'Paperclip docs: Add an MCP server to an agent’s toolkit', url: 'https://docs.paperclip.ing/how-to/add-mcp-server-to-agent/', quote: 'The supported path on every runner is a connector.' },
    ],
    checked: CLIENTS_CHECKED,
    related: ['hermes-agent', 'claude-code', 'openclaw'],
  },
  {
    // Hosted at app.rakazo.com or self-hosted. The docs leave one gap in the OAuth steps (which
    // authentication choice comes before Connect OAuth); the Bearer token steps are exact.
    slug: 'rakazo',
    icon: { src: '/ai-icons/rakazo.png' },
    name: 'Rakazo',
    kind: 'agent',
    tier: 'documented',
    methods: [
      { auth: 'oauth', steps: [null, { label: 'MCP server URL', code: OAUTH_URL }, null, null] },
      { auth: 'key', steps: [null, null, { label: 'MCP server URL', code: MCP_URL }, { label: 'Bearer token', code: KEY }, null] },
    ],
    docs: [
      { label: 'Rakazo Docs: Connect apps', url: 'https://rakazo.com/docs/integrations', quote: 'Choose an authentication method (No auth, Bearer token or API key header) and then Verify and add.' },
      { label: 'Rakazo Docs: Tools and integrations', url: 'https://rakazo.com/docs/self-host-integrations', quote: 'Remote MCP servers that use OAuth normally register Rakazo with their provider on the first Connect OAuth.' },
      { label: 'Rakazo Docs: Build a plugin', url: 'https://rakazo.com/docs/build-a-plugin', quote: 'streamable-http and sse are supported.' },
    ],
    checked: CLIENTS_CHECKED,
    related: ['openclaw', 'hermes-agent', 'claude'],
  },
  {
    // Cursor's own site now calls the app Grok Build; its config file and this page's steps
    // are unchanged, so the page keeps the name people search for.
    slug: 'cursor',
    icon: { src: '/ai-icons/cursor.png' },
    logo: '/logos/cursor.svg',
    name: 'Cursor',
    kind: 'coding',
    tier: 'documented',
    methods: [
      { auth: 'oauth', steps: [{ label: '~/.cursor/mcp.json', code: json({ mcpServers: { tadween: { url: OAUTH_URL } } }) }, null, null, null] },
      {
        auth: 'key',
        steps: [EXPORT_KEY, { label: '~/.cursor/mcp.json', code: json({ mcpServers: { tadween: { url: MCP_URL, headers: { Authorization: 'Bearer ${env:TADWEEN_API_KEY}' } } } }) }, null],
      },
    ],
    docs: [
      { label: 'Grok Build docs: Model context protocol (MCP), Agents Window', url: 'https://docs.grok.com/build/agents-window/mcp', quote: 'With dynamic client registration, Grok Build registers as a public client with no client secret.' },
      { label: 'Grok Build help: MCP integrations', url: 'https://docs.grok.com/build/agents-window/help/customization/mcp', quote: 'Global (personal, all projects): ~/.cursor/mcp.json in your home directory' },
      { label: 'cursor.com homepage', url: 'https://cursor.com/', quote: 'Cursor is now Grok Build.' },
    ],
    checked: CLIENTS_CHECKED,
    related: ['claude-code', 'claude', 'chatgpt'],
  },
  {
    slug: 'openai-dots',
    icon: { src: '/ai-icons/chatgpt.png' },
    logo: '/logos/chatgpt.svg',
    brand: '#10a37f',
    name: 'OpenAI dots',
    kind: 'agent',
    tier: 'vague',
    methods: [],
    docs: [
      { label: 'ChatGPT docs: Connect computers and apps to your dot', url: 'https://learn.chatgpt.com/docs/dots/computers-and-apps', quote: 'Your dot can use supported plugins installed and enabled for your account.' },
      { label: 'OpenAI Help Center: Getting started with your dot', url: 'https://help.openai.com/en/articles/20001530-getting-started-with-your-dot', quote: 'The Plugins screen uses shared ChatGPT settings. Available apps may differ.' },
      {
        label: 'OpenAI Help Center: Managing dots in ChatGPT workspaces',
        url: 'https://help.openai.com/en/articles/20001554-managing-dots-in-chatgpt-workspaces',
        quote: 'Supported app connections that a member already uses in ChatGPT may be available to their dot.',
      },
      { label: 'ChatGPT docs: Meet dots', url: 'https://learn.chatgpt.com/docs/dots', quote: 'Access depends on your plan, region, and workspace settings.' },
      { label: 'OpenAI Developers: Add custom MCP server', url: 'https://developers.openai.com/api/docs/guides/custom-mcp-server', quote: 'Find the resulting plugin in your personal plugins or the workspace where you created it.' },
    ],
    checked: CLIENTS_CHECKED,
    related: ['chatgpt', 'claude', 'claude-code'],
    sibling: 'chatgpt',
  },
  {
    slug: 'claude-duet',
    icon: { src: '/ai-icons/claude.png' },
    logo: '/logos/claude.svg',
    brand: '#d97757',
    name: 'Claude Duet',
    kind: 'agent',
    tier: 'vague',
    methods: [],
    docs: [
      {
        label: 'Claude Help Center: Get started with Claude Duet',
        url: 'https://support.claude.com/en/articles/17631495-get-started-with-claude-duet',
        quote: "Claude Duet runs on your Claude account, so the memory, skills, and connectors you've set up in Claude are there from your first message.",
      },
      { label: 'Claude Help Center: Get started with Claude Duet (limitations)', url: 'https://support.claude.com/en/articles/17631495-get-started-with-claude-duet', quote: 'Some connectors, such as Slack, have limited features in Claude Duet.' },
      { label: 'Claude Help Center: Get started with Claude Duet (plans)', url: 'https://support.claude.com/en/articles/17631495-get-started-with-claude-duet', quote: 'Claude Duet is available on Pro, Max, Ultra, and Team plans in supported countries.' },
      { label: 'Claude Academy: Use Claude Duet', url: 'https://academy.claude.com/tutorials/use-claude-duet', quote: "Some connectors work with limits in Claude Duet or aren't available yet." },
      { label: 'Claude blog: Introducing Claude Duet', url: 'https://claude.com/resources/articles/claude-duet', quote: 'Claude Duet carries over your memory, skills, and connected apps from your Claude account, so setting it up requires minimal work.' },
      {
        label: 'Claude Help Center: Get started with custom connectors using remote MCP',
        url: 'https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp',
        quote: 'Custom connectors using remote MCP are available on Claude, Cowork, and Claude Desktop for users on Free, Pro, Max, Ultra, Team, and Enterprise plans.',
      },
    ],
    checked: CLIENTS_CHECKED,
    related: ['claude', 'claude-code', 'openai-dots'],
    sibling: 'claude',
  },
  {
    slug: 'nanoclaw',
    icon: { src: '/ai-icons/nanoclaw.png', plate: true },
    name: 'NanoClaw',
    kind: 'agent',
    tier: 'vague',
    methods: [],
    docs: [
      { label: 'NanoClaw docs: Give agents tools', url: 'https://docs.nanoclaw.dev/extend/tools', quote: 'Remote Streamable HTTP servers work too — pass --url instead of --command:' },
      { label: 'NanoClaw docs: Give agents tools (credentials)', url: 'https://docs.nanoclaw.dev/extend/tools', quote: 'Remote servers also accept --headers as a JSON object for non-secret headers; keep real credentials in the vault.' },
      { label: 'NanoClaw docs: Credentials', url: 'https://docs.nanoclaw.dev/operate/credentials', quote: 'Register a secret with a name and a host pattern — the host the gateway should inject it for.' },
    ],
    checked: CLIENTS_CHECKED,
    related: ['claude-code', 'n8n', 'manus'],
  },
  {
    slug: 'muse',
    icon: { src: '/ai-icons/muse.svg', plate: true },
    name: 'Muse',
    kind: 'agent',
    tier: 'vague',
    methods: [],
    docs: [
      {
        label: 'Meta Help Center: How Muse works with Connectors',
        url: 'https://www.meta.com/help/artificial-intelligence/1687253048996149/',
        quote: 'If you want to connect to a service not yet available in the Connector list, you can ask Muse to create a Custom Connector.',
      },
      {
        label: 'Muse blog: How we built safety into Muse',
        url: 'https://muse.ai/blog/security-and-safety-for-ai-agents-our-approach-with-muse',
        quote: 'Muse can also write its own custom connectors for other services you care about if they have their own APIs or CLIs.',
      },
      { label: 'Muse Connector Platform: Connector Guidelines', url: 'https://platform.muse.ai/docs', quote: 'Approved Connectors are discoverable by the Muse agent and in Settings > Connectors.' },
    ],
    checked: CLIENTS_CHECKED,
    related: ['manus', 'cue', 'openai-dots'],
  },
  {
    // The MCP route is the unclear one. The Custom API route to the public API is documented,
    // but not how Manus sends the secret, so the note tells it which header to use.
    slug: 'manus',
    icon: { src: '/ai-icons/manus.png' },
    name: 'Manus',
    kind: 'agent',
    tier: 'vague',
    methods: [
      {
        auth: 'api',
        steps: [
          null,
          null,
          {
            label: 'Custom API',
            code: `Name: tidlly\nSecret name: TADWEEN_API_KEY\nValue: ${KEY}\nNote: tidlly's public API is at ${PUBLIC_API_URL}.\nSend the key as the Authorization header with no "Bearer" prefix.\nStart with GET /integrations to list my channels.`,
          },
          null,
        ],
      },
    ],
    docs: [
      { label: 'Manus Docs: Custom MCP Servers', url: 'https://manus.im/docs/integrations/custom-mcp', quote: 'Authentication: API key, Bearer token, or other credentials required' },
      { label: 'Manus Docs: Connectors (FAQ)', url: 'https://manus.im/docs/integrations/connectors', quote: 'Open Connectors, select Create, and add an MCP server by URL, add a command-based Custom MCP, or save an API key as a Custom API.' },
      { label: 'Manus: Connectors feature page (custom MCP)', url: 'https://manus.im/features/connectors', quote: 'Open Connectors, choose Create, then Add MCP by URL. Enter a name and server URL.' },
      { label: 'Manus: Connectors feature page (Custom API)', url: 'https://manus.im/features/connectors', quote: 'add a secret name and value for the key or token, and optionally add a note about how Manus should use the API' },
    ],
    checked: CLIENTS_CHECKED,
    related: ['cue', 'n8n', 'muse'],
  },
  {
    // The MCP Client Tool docs still name only an "SSE Endpoint", so the page gives the HTTP
    // Request node's route to the public API. The key goes in the header as it is.
    slug: 'n8n',
    icon: { src: '/ai-icons/n8n.png' },
    logo: '/logos/n8n.svg',
    brand: '#ea4b71',
    name: 'n8n',
    kind: 'agent',
    tier: 'vague',
    methods: [{ auth: 'api', steps: [null, null, { label: 'URL', code: `${PUBLIC_API_URL}/integrations` }, { label: 'Header Auth credential', code: `Name: Authorization\nValue: ${KEY}` }, null] }],
    docs: [
      {
        label: 'n8n Docs: MCP Client Tool node',
        url: 'https://docs.n8n.io/integrations/builtin/cluster-nodes/sub-nodes/n8n-nodes-langchain.toolmcp/',
        quote: 'SSE Endpoint: The SSE endpoint for the MCP server you want to connect to.',
      },
      {
        label: 'n8n Docs: MCP Client Tool node (credentials)',
        url: 'https://docs.n8n.io/integrations/builtin/cluster-nodes/sub-nodes/n8n-nodes-langchain.toolmcp/',
        quote: 'The MCP Client Tool node supports Bearer, generic header, multiple headers, and OAuth2 authentication methods.',
      },
      {
        label: 'n8n Docs: MCP Client node',
        url: 'https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-langchain.mcpclient/',
        quote: 'Server Transport: The transport protocol used by the MCP Server endpoint you want to connect to.',
      },
      { label: 'n8n Docs: MCP credentials (OAuth2)', url: 'https://docs.n8n.io/integrations/builtin/credentials/mcp/', quote: 'n8n Cloud and earlier versions always use DCR.' },
      { label: 'n8n Docs: HTTP Request node', url: 'https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.httprequest/', quote: 'Use the HTTP Request node to query data from any app or service with a REST API.' },
      {
        label: 'n8n Docs: HTTP Request credentials (header auth)',
        url: 'https://docs.n8n.io/integrations/builtin/credentials/httprequest/',
        quote: 'The header Name you need to pass to the app or service your HTTP request is targeting',
      },
    ],
    checked: CLIENTS_CHECKED,
    related: ['manus', 'claude-code', 'chatgpt'],
  },
  {
    slug: 'cue',
    icon: { src: '/ai-icons/cue.svg', plate: true },
    name: 'Cue',
    kind: 'agent',
    tier: 'none',
    methods: [],
    docs: [
      {
        label: 'Cue Help Center: How can I connect and manage apps in Cue?',
        url: 'https://help.cue.im/en/articles/18457320-how-can-i-connect-and-manage-apps-in-cue',
        quote: 'Choose the app you need and complete its connection and authorization flow.',
      },
      { label: 'Cue home page', url: 'https://cue.im', quote: 'Cue AI is a personal AI agent app from Manus.' },
    ],
    checked: CLIENTS_CHECKED,
    related: ['chatgpt', 'claude', 'claude-code'],
  },
];

/** The tools without a page yet: the menu, the footer and /ai-agent name them, and their URLs
    redirect to /ai-agent#clients (lib/redirects.ts). To give one a page, move it to AI_CLIENTS
    with its methods and docs and add its copy in both languages; its redirect goes away. */
export const MORE_AI_CLIENTS: AiClientListing[] = [
];

/** The order lists take: chat assistants, coding tools, then agents. */
export const CLIENT_KINDS: ClientKind[] = ['assistant', 'coding', 'agent'];
const CLIENT_TIERS: ClientTier[] = ['documented', 'vague', 'none'];

/** Every tool, for the menu and the footer: by kind, the documented ones first. */
export const ALL_AI_CLIENTS: AiClientListing[] = CLIENT_KINDS.flatMap((kind) => CLIENT_TIERS.flatMap((tier) => [...AI_CLIENTS, ...MORE_AI_CLIENTS].filter((c) => c.kind === kind && c.tier === tier)));

/** The cards of the home page's power grid, in order: the slug of the tool that gives the
    card its mark, brand colour and link. Their words are in content (power.cards). */
export const POWER_CLIENTS = { chatgpt: 'chatgpt', claude: 'claude', claudeCode: 'claude-code', cursor: 'cursor', n8n: 'n8n' } as const;

/** The request the power grid's API and n8n cards show: the public API's create-post route
    (apps/backend public.integrations.controller.ts) with the body of CreatePostDto, one post
    to one channel. The key is a placeholder in a header, like every snippet here. */
export const API_POST_REQUEST = {
  method: 'POST',
  path: '/public/v1/posts',
  headers: [`Authorization: Bearer ${KEY}`, 'Content-Type: application/json'],
  body: (content: string) =>
    [
      '{',
      '  "type": "schedule",',
      '  "date": "2027-01-17T09:00:00.000Z",',
      '  "shortLink": false,',
      '  "tags": [],',
      '  "posts": [{',
      '    "integration": { "id": "<channel-id>" },',
      `    "value": [{ "content": ${JSON.stringify(content)}, "image": [] }],`,
      '    "settings": { "__type": "linkedin-page" }',
      '  }]',
      '}',
    ].join('\n'),
};

export const clientBySlug = (slug: string) => AI_CLIENTS.find((c) => c.slug === slug);
/** Any listed tool, page or not. */
export const listedClient = (slug: string) => ALL_AI_CLIENTS.find((c) => c.slug === slug);
