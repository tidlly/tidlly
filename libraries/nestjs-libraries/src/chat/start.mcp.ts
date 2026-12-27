import { brandNameFromEnv } from '@gitroom/nestjs-libraries/database/prisma/tidlly/tidlly.defaults';
import { INestApplication } from '@nestjs/common';
import { Request, Response } from 'express';
import { MastraService } from '@gitroom/nestjs-libraries/chat/mastra.service';
import { LoadToolsService } from '@gitroom/nestjs-libraries/chat/load.tools.service';
import { AppResource, MCPServer, MCPServerResources } from '@mastra/mcp';
import { OrganizationService } from '@gitroom/nestjs-libraries/database/prisma/organizations/organization.service';
import {
  OAuthService,
  selfHostedRelayEnabled,
} from '@gitroom/nestjs-libraries/database/prisma/oauth/oauth.service';
import { runWithContext } from './async.storage';
import { createOAuthMiddleware } from './oauth-middleware';
import { UPLOAD_WIDGET_URI, uploadWidgetHtml } from '@gitroom/nestjs-libraries/chat/ui/upload.widget';
import { CLIPPING_WIDGET_URI, clippingWidgetHtml } from '@gitroom/nestjs-libraries/chat/ui/clipping.widget';
import { ANALYTICS_WIDGET_URI, analyticsWidgetHtml } from '@gitroom/nestjs-libraries/chat/ui/analytics.widget';
import { POSTS_WIDGET_URI, postsWidgetHtml } from '@gitroom/nestjs-libraries/chat/ui/posts.widget';
import { UploadFactory } from '@gitroom/nestjs-libraries/upload/upload.factory';
import { McpRelayService } from '@gitroom/nestjs-libraries/chat/mcp.relay.service';
import { AccessService } from '@gitroom/nestjs-libraries/database/prisma/tidlly/access.service';
import { cloneDeep, get } from 'lodash';
const fixAcceptHeader = (req: Request) => {
  const value = 'application/json, text/event-stream';
  req.headers.accept = value;
  const idx = req.rawHeaders.findIndex((h) => h.toLowerCase() === 'accept');
  if (idx !== -1) {
    req.rawHeaders[idx + 1] = value;
  } else {
    req.rawHeaders.push('Accept', value);
  }
};

// 2026-07-28 clients hold a subscriptions/listen stream open for the whole
// session, and the tool list never changes - the stream ends once the
// subscription had time to be acknowledged
const endListenStream = (req: Request, res: Response) => {
  if (req.headers['mcp-method'] !== 'subscriptions/listen') {
    return;
  }

  const timer = setTimeout(() => res.end(), 10000);
  res.on('close', () => clearTimeout(timer));
};

const openAiOAuthClientId = process.env.OPENAI_OAUTH_CLIENT_ID?.trim();
const enableOidcEmailClaims = Boolean(openAiOAuthClientId);
// The static app HubSpot agents connect with, see OAuthService
const hubspotOAuthClientId = process.env.HUBSPOT_OAUTH_CLIENT_ID?.trim();
const oauthScopes = [
  ...(enableOidcEmailClaims ? ['openid', 'email'] : []),
  'mcp:read',
  'mcp:write',
];

// A widget without preferredDisplayMode stays in the conversation. Claude
// reads it from _meta.ui (its own extension: the widget moves to the side
// panel), ChatGPT from _meta["openai/ui"], see withOpenAiMeta
type WidgetMeta = NonNullable<AppResource['meta']> & {
  preferredDisplayMode?: 'fullscreen';
};

export const startMcp = async (app: INestApplication) => {
  const mastraService = app.get(MastraService, { strict: false });
  const organizationService = app.get(OrganizationService, { strict: false });
  const oauthService = app.get(OAuthService, { strict: false });
  const loadToolsService = app.get(LoadToolsService, { strict: false });
  const mcpRelayService = app.get(McpRelayService, { strict: false });
  const accessService = app.get(AccessService, { strict: false });

  const resolveOrg = async (token: string) => {
    if (token.startsWith('pos_')) {
      const authorization = await oauthService.getOrgByOAuthToken(token);
      if (!authorization) return null;
      // Tidlly: nothing for a waitlisted workspace yet
      if (authorization.organization.waitlistedAt) return null;
      return authorization.organization;
    }
    return organizationService.getOrgByApiKey(token);
  };
  // Tidlly: nor for a workspace created from another one that the plan
  // doesn't cover (paused, AccessService)
  const resolveAuth = async (token: string) => {
    const org = await resolveOrg(token);
    if (org?.parentId && (await accessService.forOrganizationId(org.id))?.paused) {
      return null;
    }
    return org;
  };

  // PublicAuthMiddleware refuses a workspace without any plan (Tidlly: the
  // free plan and early access count, AccessService). The keyed endpoints
  // below take the same API key and also serve the agent (ask_tidlly), so
  // they refuse it too
  const noSubscription = async (org: { id: string }) =>
    !(await accessService.canPublish(org.id));

  // psh_ tokens: a self-hosted upstream this server relays to (McpRelayService)
  const resolveSelfHosted = (token: string) =>
    oauthService.getSelfHostedByAccessToken(token);

  const mastra = await mastraService.mastra();
  const agent = mastra.getAgent('tidlly');
  const agentTools = await agent.listTools();
  const tools = {
    ...agentTools,
    // tools that only make sense inside an MCP host (ui:// widgets)
    ...(await loadToolsService.loadTools(true)),
  };

  // The Claude connector directory does not accept AI media generation tools,
  // so the directory-facing endpoint hides them. Direct connections
  // (/mcp, /mcp/:id, /sse/:id) and the ChatGPT app keep the full toolset.
  const claudeHiddenTools = [
    'generateImageTool',
    'generateVideoTool',
    'videoStatusTool',
    'generateVideoOptions',
    'videoFunctionTool',
    // clipping renders new videos (AI picked cuts, burned-in captions)
    'clippingTool',
    'clippingStatusTool',
    'clippingWidgetTicketTool',
  ];
  const withoutClaudeHidden = <T extends Record<string, unknown>>(source: T) =>
    Object.fromEntries(
      Object.entries(source).filter(([name]) => !claudeHiddenTools.includes(name))
    ) as T;

  // The Claude connector directory does not accept descriptions that instruct
  // the model (call a tool first, ask the user, wait and call again) or point
  // at other tools and products, which the descriptions every other endpoint
  // and the in-app agent get do on purpose. The directory-facing endpoint
  // describes each tool plainly instead. `input` / `output` are paths into the
  // listed JSON Schema of the tool whose description is replaced
  const claudeDescriptions: Record<
    string,
    { description: string; input?: Record<string, string>; output?: Record<string, string> }
  > = {
    deletePostTool: {
      description:
        'Deletes a post on one channel by id, together with its comments (or the rest of its thread on platforms that publish threads). A post created for several channels has a separate id on each channel, and deleting one leaves the others in place. A repeating post is deleted with all its repetitions. Works on scheduled, draft, published and errored posts. A deleted scheduled post is not published. A deleted published post is removed from the workspace only and stays live on the social network. Cannot be undone. Returns the post id, or output.errors when the post is not found or the id belongs to a comment.',
    },
    groupList: {
      description:
        "Lists the groups (customers) the workspace's channels are organized in, with the id and name of each.",
    },
    integrationList: {
      description:
        'Lists the social media channels connected to the workspace, with the id, name, platform identifier and picture of each. Can be filtered by group (customer) id.',
      input: {
        'properties.group': 'Optional group (customer) id to filter the channels by',
      },
    },
    integrationSchedulePostTool: {
      description:
        "Creates posts on connected channels: a draft (saved, not published), a post scheduled for a date (UTC), or a post published right away. Each socialPost item is one post on one channel. In postsAndComments the first item is the post and every other item is a comment, or the next post of the thread on platforms that publish threads. Scheduled and immediate posts are checked against each platform's settings, media rules and character limit, and against the plan's monthly post limit, before anything is created. Returns each created post with its id, channel, content, media and a public preview URL, or output.errors describing what failed. Does not edit or delete existing posts.",
      input: {
        'properties.socialPost.items.properties.isPremium':
          'Whether the channel is an X account with Premium (false for any other channel)',
        'properties.socialPost.items.properties.shortLink':
          'Whether the links in the post are replaced with short links',
        'properties.socialPost.items.properties.type':
          'draft: saved, not published. schedule: published at the date. now: published right away, with the current date as the date',
        'properties.socialPost.items.properties.postsAndComments.items.properties.content':
          'The content of the post as HTML, each line wrapped in <p>. Allowed tags: h1, h2, h3, u, strong, li, ul and p (u and strong not together), img (<img src="...">) only when the platform rules say pictures go inside the content, and span only for a mention, in the format the platform\'s mention lookup returns',
        'properties.socialPost.items.properties.postsAndComments.items.properties.attachments':
          'The media of the post: either a media library URL, or { path, alt?, thumbnail?, thumbnailTimestamp? } where path is the media library URL, alt its alt text, thumbnail the media library URL of a jpeg/png used as the video cover, and thumbnailTimestamp the video frame used as the cover, in milliseconds',
        'properties.socialPost.items.properties.settings':
          'The platform settings of the post, as key / value pairs',
        'properties.socialPost.items.properties.settings.items.properties.value':
          'Value of the key: for a setting that takes an id, the id rather than its display label',
      },
      output: {
        'properties.output.anyOf[0].items.properties.previewUrl':
          'Public preview page of the created post',
      },
    },
    integrationSchema: {
      description:
        "Returns the posting rules of a platform: its rules text, the maximum length of a post or comment, the settings a post on that platform accepts, and the platform's helper functions that look up values for those settings (such as ids, tags, locations or people to mention). Returns empty values for an unknown platform.",
      input: {
        'properties.isPremium':
          'Whether the account is premium on that platform, which can raise its maximum post length',
      },
      output: {
        'properties.output.properties.tools':
          "The platform's helper functions that look up values for settings, like ids, tags or mentions",
        'properties.output.properties.tools.items.properties.methodName':
          'Name of the helper function',
        'properties.output.properties.tools.items.properties.dataSchema':
          'The inputs the helper function takes',
      },
    },
    mediaListTool: {
      description:
        "Lists the images and videos in the workspace's media library, newest first, 18 per page, optionally filtered by original filename. Each item has its id, name, original filename, path (its hosted URL, usable as a post attachment) and upload date, and the result gives the number of pages. Media still being processed are not listed until they are ready.",
    },
    mediaStatusTool: {
      description:
        'Returns the status of an uploaded media by its id: "processing" while it is being adjusted to the platforms\' limits, "ready" once the adjusted file is in place, with its current path (the same path, or a new one when the format changed, such as .mov to .mp4), "ready" with a warning when the adjustment failed and the original file was kept, or "failed" with an error when the original file cannot be used either. Only media uploaded with adjust enabled go through processing. A post published while its media is processing uses the original, unadjusted file. Returns an error when the media is not found.',
    },
    postSettingsTool: {
      description:
        'Updates the platform settings of a scheduled post or draft that was not published yet, by post id. Only the settings change: the content and the publish date stay as they are. The given keys are merged into the existing settings, keys that are not given are kept. Returns the post id and publish date, or output.errors when the post is not found, was already published or is past its publish time, or the settings are invalid.',
      input: {
        'properties.settings': 'Settings keys to change, merged into the existing settings',
        'properties.settings.items.properties.value':
          'New value of the key: for a setting that takes an id, the id rather than its display label',
      },
    },
    postsListTool: {
      description:
        "Lists the workspace's posts with a publish date between a start and an end date (UTC), in every state (scheduled, draft, published or errored), optionally filtered by group (customer). Each item has the post id, publish date, state, error message (for errored posts), content, current platform settings, group, and the channel's id, platform, name and picture. A repeating post appears once per repetition, with the same id.",
    },
    triggerTool: {
      description:
        "Runs one of a platform's helper functions on a connected channel and returns its result, for example a search for the ids, tags, locations or people to mention that a post setting needs. Some helper functions take inputs, like a word to search for. When the channel's access token has expired it is refreshed. When the refresh fails, the channel is disconnected, the workspace is notified and the channel has to be reconnected in the app.",
      input: {
        'properties.methodName': 'The name of the platform helper function to run',
      },
    },
    uploadFromUrlTool: {
      description:
        'Uploads an image or video from a public http(s) URL to the workspace\'s media library. Returns the media { id, path, status }, where path is the hosted URL usable as a post attachment, or { error } on failure. Local files and private hosts cannot be fetched. With adjust set to true the media is then adjusted to the platforms\' limits: videos get their short side scaled to 1080 px (up or down, long side at most 1920 px) and are re-encoded to H.264 MP4 with AAC audio at up to 60 fps; images are only scaled down (short side at most 1080 px, long side at most 1920 px) and keep their format; GIF, AVIF, BMP and TIFF files are stored as uploaded. Without adjust the status is "ready" right away. With adjust it is "processing" until the adjusted file replaces the original, usually within seconds, and a post published before that uses the original, unadjusted file. The adjusted file keeps the same path unless its format changed (such as .mov to .mp4), in which case the media gets a new path.',
      input: {
        'properties.url':
          'The public http(s) URL of the image or video to upload. Local files and private hosts are not supported',
      },
    },
    uploadWidgetStatusTool: {
      description:
        'Lists the media uploaded in one upload widget session, by session id, with the id, path and status of each file: "processing" while it is being prepared, "ready" once it can be used as a post attachment, "ready" with a warning when the adjustment failed and the original file was kept, or "failed" with an error. Covers only the files of that session, not the whole media library, and is empty until a file is uploaded.',
      input: {
        'properties.sessionId': 'The session id of the upload widget',
      },
    },
    uploadWidgetTicketTool: {
      description:
        'Returns a short-lived upload ticket for an upload widget session. Used by the upload widget itself to upload files.',
      input: {
        'properties.sessionId': 'The session id of the upload widget',
      },
    },
    uploadWidgetTool: {
      description:
        'Opens a widget to upload an image or video from the device to the media library. Returns the session id of the widget, and the files uploaded in it are reported in the conversation. The widget is only shown by clients that display interactive widgets.',
    },
  };

  // Only the listing changes: the schema keeps its own validation
  // (~standard.validate) and a copy of the JSON Schema it lists gets the new
  // descriptions, the way Mastra's toStandardSchema wraps a zod schema
  const describeSchema = (schema: any, descriptions?: Record<string, string>) => {
    if (!schema || !descriptions) {
      return schema;
    }

    const standard = schema['~standard'];
    const describe = (jsonSchema: Record<string, any>) => {
      const copy = cloneDeep(jsonSchema);
      for (const [path, description] of Object.entries(descriptions)) {
        const node = get(copy, path);
        if (!node) {
          console.error(`The Claude directory description of ${path} has no field to replace, it is listed with its default one`);
          continue;
        }
        node.description = description;
      }
      return copy;
    };

    return Object.create(schema, {
      '~standard': {
        enumerable: true,
        value: {
          ...standard,
          jsonSchema: {
            input: (options: unknown) => describe(standard.jsonSchema.input(options)),
            output: (options: unknown) => describe(standard.jsonSchema.output(options)),
          },
        },
      },
    });
  };

  // a copy of each tool, the ones the other endpoints and the agent share keep
  // their descriptions
  const withClaudeDescriptions = <T extends Record<string, any>>(source: T) =>
    Object.fromEntries(
      Object.entries(source).map(([name, tool]) => {
        const claude = claudeDescriptions[name];
        if (!claude) {
          console.error(`${name} has no Claude directory description, it is listed with its default one`);
          return [name, tool];
        }

        return [
          name,
          {
            ...tool,
            description: claude.description,
            inputSchema: describeSchema(tool.inputSchema, claude.input),
            outputSchema: describeSchema(tool.outputSchema, claude.output),
          },
        ];
      })
    ) as T;
  const claudeTools = withClaudeDescriptions(withoutClaudeHidden(tools));

  const backendUrl = process.env.NEXT_PUBLIC_OVERRIDE_BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL;
  // this runs before the backend listens: a bucket url that doesn't parse only
  // costs the widget its thumbnails, never the boot
  let storageOrigin: string | undefined;
  try {
    storageOrigin = new URL(UploadFactory.createStorage().publicUrl!('')).origin;
  } catch (err) {}
  // the platform icons are served by the app
  const frontendOrigin = new URL(process.env.FRONTEND_URL!).origin;

  // MCP Apps widgets (ui:// resources). They run in the host's sandboxed iframe,
  // which can only reach the domains listed in the csp
  const appResources: Record<string, AppResource & { html: string; meta: WidgetMeta }> = {
    [UPLOAD_WIDGET_URI]: {
      name: 'Upload Media',
      description: 'Upload an image or video from the device to the media library',
      html: uploadWidgetHtml(backendUrl!),
      meta: {
        csp: { connectDomains: [new URL(backendUrl!).origin] },
        // the "Copy link" button of the uploaded media
        permissions: { clipboardWrite: {} },
        prefersBorder: true,
        preferredDisplayMode: 'fullscreen',
      },
    },
    [ANALYTICS_WIDGET_URI]: {
      name: 'Analytics',
      description: 'The analytics of a channel or of a post, as tiles and a chart',
      html: analyticsWidgetHtml(process.env.FRONTEND_URL!),
      meta: {
        // the platform icon of a post comes from the app
        csp: { resourceDomains: [frontendOrigin] },
        prefersBorder: true,
        preferredDisplayMode: 'fullscreen',
      },
    },
    [POSTS_WIDGET_URI]: {
      name: 'Posts',
      description: 'Posts listed or just created, by day, with a link to their preview',
      html: postsWidgetHtml(process.env.FRONTEND_URL!),
      meta: {
        // the platform icons come from the app, the pictures of the posts and
        // of the channels from wherever the storage serves files; a channel
        // picture on Cloudflare Images is kept there (IntegrationService)
        csp: {
          resourceDomains: [
            frontendOrigin,
            ...(storageOrigin && storageOrigin !== frontendOrigin ? [storageOrigin] : []),
            'https://imagedelivery.net',
          ],
        },
        // no frame: the widget is transparent and its tiles take the host's
        // colors, so it sits in the conversation like the host's own cards
        prefersBorder: false,
        // created posts open big; postsListTool shares the widget, so a list
        // opens big too, also the lookup before an edit or post analytics
        preferredDisplayMode: 'fullscreen',
      },
    },
    ...(UploadFactory.clippingEnabled()
      ? {
          [CLIPPING_WIDGET_URI]: {
            name: 'Video Clipping',
            description: 'Progress of a video clipping and the clips it made',
            html: clippingWidgetHtml(backendUrl!),
            meta: {
              csp: {
                connectDomains: [new URL(backendUrl!).origin],
                // the thumbnails of the clips live wherever the storage serves files
                ...(storageOrigin ? { resourceDomains: [storageOrigin] } : {}),
              },
              // the "Copy link" button of a clip
              permissions: { clipboardWrite: {} },
              prefersBorder: true,
              preferredDisplayMode: 'fullscreen',
            },
          },
        }
      : {}),
  };

  // ChatGPT reads its own widget settings from _meta["openai/ui"] of the
  // resources/read item, and appResources can only write _meta.ui. The same
  // widgets are registered again as plain resources with both keys: Mastra
  // serves a uri from `resources` before the one from `appResources` (which
  // stays: it is what advertises the MCP Apps extension).
  // Without an openai/ui ChatGPT opens a widget inline; with one it picks
  // fullscreen unless the preference says otherwise, so a widget that stays
  // in the conversation gets none
  const withOpenAiMeta = (widgets: typeof appResources): MCPServerResources => ({
    listResources: async () =>
      Object.entries(widgets).map(([uri, widget]) => ({
        uri,
        name: widget.name,
        description: widget.description,
        // the MCP Apps mime type appResources uses
        mimeType: 'text/html;profile=mcp-app',
        _meta: {
          ui: widget.meta,
          ...(widget.meta.preferredDisplayMode
            ? { 'openai/ui': { preferredDisplayMode: widget.meta.preferredDisplayMode } }
            : {}),
        },
      })),
    getResourceContent: async ({ uri }) => ({ text: widgets[uri].html }),
  });
  const openAiResources = withOpenAiMeta(appResources);

  const serverConfig = {
    name: `${brandNameFromEnv()} MCP`,
    version: '1.0.0',
    tools,
    agents: { tidlly: agent },
    appResources,
    resources: openAiResources,
  };

  const server = new MCPServer({ ...serverConfig, protocolVersion: '2026-07-28' });

  // The directory-facing servers don't register the agent - it would be
  // exposed as an annotation-less catch-all ask_tidlly tool, which the
  // ChatGPT and Claude directory reviews reject
  const oauthServer = new MCPServer({
    name: `${brandNameFromEnv()} MCP`,
    version: '1.0.0',
    protocolVersion: '2026-07-28',
    tools,
    appResources,
    resources: openAiResources,
  });

  // a widget of a hidden tool is hidden with it, and ChatGPT never connects
  // here, so the widgets keep only their _meta.ui (no openAiResources)
  const { [CLIPPING_WIDGET_URI]: hiddenWidget, ...claudeAppResources } = appResources;

  const claudeOauthServer = new MCPServer({
    name: `${brandNameFromEnv()} MCP`,
    version: '1.0.0',
    protocolVersion: '2026-07-28',
    tools: claudeTools,
    appResources: claudeAppResources,
  });

  // ChatGPT plugin directory submission: only explicit tools, each with its own
  // schema and annotations - no "discover, then call by name" tool and no
  // free-form key / value settings (see AgentToolInterface.directory). It has
  // no self-hosted relay: an instance only has the key / value tools
  // The schemas are built from the provider DTOs at startup: if that fails,
  // only this endpoint is off, every other one still starts
  let openaiOauthServer: MCPServer | undefined;
  try {
    openaiOauthServer = new MCPServer({
      name: `${brandNameFromEnv()} MCP`,
      version: '1.0.0',
      protocolVersion: '2026-07-28',
      tools: await loadToolsService.loadDirectoryTools(),
      appResources,
    });
  } catch (err) {
    console.error('The ChatGPT directory toolset failed to build, /mcp-oauth-openai is off:', err);
  }

  // Self-hosted connections, built from the agent tools so the ui:// widgets
  // (which upload to this server) are left out
  let selfHostedServer: MCPServer | undefined;
  let claudeSelfHostedServer: MCPServer | undefined;
  if (selfHostedRelayEnabled()) {
    const selfHostedTools = mcpRelayService.tools(agentTools);
    selfHostedServer = new MCPServer({
      name: `${brandNameFromEnv()} MCP`,
      version: '1.0.0',
      protocolVersion: '2026-07-28',
      tools: selfHostedTools,
    });
    claudeSelfHostedServer = new MCPServer({
      name: `${brandNameFromEnv()} MCP`,
      version: '1.0.0',
      protocolVersion: '2026-07-28',
      tools: withClaudeDescriptions(withoutClaudeHidden(selfHostedTools)),
    });
  }

  // Two RFC 8414 path-based issuers backed by the same endpoints and code.
  // /mcp-oauth-chatgpt is what the ChatGPT app submission points at: it does
  // not advertise a registration_endpoint, so the OpenAI builder defaults to
  // the pre-defined client credentials instead of DCR (a fresh path, because
  // OpenAI kept serving its cached copy of the old /mcp-oauth metadata).
  // /mcp-oauth-dynamic keeps DCR for Claude, Cursor and every other
  // self-registering client.
  // HubSpot agents follow the 2025-03-26 MCP authorization spec: they read the
  // metadata from the domain root of the MCP url (no path issuer), connect with
  // a pre-registered client instead of DCR and require the refresh_token
  // grant, so the root is answered only when that client is configured
  const authorizationServers: Record<string, { issuer: string; registration: boolean; refresh: boolean }> = {
    '/mcp-oauth-chatgpt': {
      issuer: new URL('/mcp-oauth-chatgpt', process.env.NEXT_PUBLIC_BACKEND_URL!).toString(),
      registration: false,
      refresh: false,
    },
    '/mcp-oauth-dynamic': {
      issuer: new URL('/mcp-oauth-dynamic', process.env.NEXT_PUBLIC_BACKEND_URL!).toString(),
      registration: true,
      refresh: false,
    },
    ...(hubspotOAuthClientId
      ? {
          '/': {
            issuer: new URL(process.env.NEXT_PUBLIC_BACKEND_URL!).origin,
            registration: false,
            refresh: true,
          },
        }
      : {}),
  };

  const authorizationServerMetadata = (server: { issuer: string; registration: boolean; refresh: boolean }) => ({
    // RFC 8414: metadata served at /.well-known/oauth-authorization-server/<path>
    // belongs to the path-based issuer <backend>/<path>
    issuer: server.issuer,
    authorization_endpoint: `${process.env.FRONTEND_URL}/oauth/authorize`,
    token_endpoint: `${backendUrl}/oauth/token`,
    ...(server.registration && {
      registration_endpoint: `${backendUrl}/oauth/register`,
    }),
    ...(enableOidcEmailClaims && {
      userinfo_endpoint: `${backendUrl}/oauth/userinfo`,
    }),
    response_types_supported: ['code'],
    grant_types_supported: server.refresh
      ? ['authorization_code', 'refresh_token']
      : ['authorization_code'],
    token_endpoint_auth_methods_supported: ['client_secret_basic', 'client_secret_post', 'none'],
    code_challenge_methods_supported: ['S256'],
    authorization_response_iss_parameter_supported: true,
    scopes_supported: oauthScopes,
  });

  // Every OAuth-protected MCP path is its own RFC 9728 protected resource
  // (the token endpoint ignores the RFC 8707 resource param, so the issuers
  // above cover all of them)
  const createResourceMiddleware = (mcpPath: string, authorizationServer: string) =>
    createOAuthMiddleware({
      oauth: {
        resource: new URL(mcpPath, process.env.NEXT_PUBLIC_BACKEND_URL!).toString(),
        authorizationServers: [authorizationServers[authorizationServer].issuer],
        scopesSupported: oauthScopes,
        validateToken: async (token: string) => {
          const org = token.startsWith('psh_')
            ? await resolveSelfHosted(token)
            : await resolveAuth(token);
          if (!org) {
            return { valid: false, error: 'invalid_token', errorDescription: 'Invalid API Key or OAuth token' };
          }
          return { valid: true, subject: token };
        },
      },
      mcpPath,
    });

  const oauthResources: Record<
    string,
    {
      middleware: ReturnType<typeof createOAuthMiddleware>;
      mcpServer: MCPServer;
      selfHostedServer?: MCPServer;
    }
  > = {
    // ChatGPT app submission (pre-defined client credentials, no DCR)
    '/mcp-oauth-chatgpt': { middleware: createResourceMiddleware('/mcp-oauth-chatgpt', '/mcp-oauth-chatgpt'), mcpServer: oauthServer, selfHostedServer },
    // Former ChatGPT path, kept for connectors that were created against it
    '/mcp-oauth': { middleware: createResourceMiddleware('/mcp-oauth', '/mcp-oauth-dynamic'), mcpServer: oauthServer, selfHostedServer },
    // Claude connector directory submission
    '/mcp-oauth-claude': { middleware: createResourceMiddleware('/mcp-oauth-claude', '/mcp-oauth-dynamic'), mcpServer: claudeOauthServer, selfHostedServer: claudeSelfHostedServer },
    // ChatGPT plugin directory submission (DCR, the explicit toolset)
    ...(openaiOauthServer
      ? { '/mcp-oauth-openai': { middleware: createResourceMiddleware('/mcp-oauth-openai', '/mcp-oauth-dynamic'), mcpServer: openaiOauthServer } }
      : {}),
    // Clients that register themselves through DCR (/oauth/register) - not
    // directory-reviewed, so they get the full toolset (media generation included)
    '/mcp-oauth-dynamic': { middleware: createResourceMiddleware('/mcp-oauth-dynamic', '/mcp-oauth-dynamic'), mcpServer: oauthServer, selfHostedServer },
  };

  if (process.env.OPENAI_APP_CHALLANGE) {
    app.use('/.well-known/openai-apps-challenge', (req: Request, res: Response) => {
      res.setHeader('Content-Type', 'text/plain');
      res.send(process.env.OPENAI_APP_CHALLANGE);
    });
  }

  app.use('/.well-known/oauth-protected-resource', async (req: Request, res: Response, next: () => void) => {
    // Only the paths in oauthResources are OAuth-protected.
    // Answering discovery on any other path (including the root, which clients
    // fall back to) makes them demand OAuth for /mcp/:id too
    const resource = oauthResources[req.path];
    if (!resource) {
      next();
      return;
    }

    const url = new URL('/.well-known/oauth-protected-resource', process.env.NEXT_PUBLIC_BACKEND_URL);
    await resource.middleware(req, res, url);
  });

  app.use('/.well-known/oauth-authorization-server', async (req: Request, res: Response, next: () => void) => {
    const server = authorizationServers[req.path];
    if (!server) {
      next();
      return;
    }

    res.setHeader('Access-Control-Allow-Origin', '*');
    if (req.method === 'OPTIONS') {
      res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.writeHead(204);
      res.end();
      return;
    }
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'max-age=3600');
    res.json(authorizationServerMetadata(server));
  });

  app.use('/.well-known/openid-configuration', async (req: Request, res: Response, next: () => void) => {
    const server = authorizationServers[req.path];
    // the root issuer is HubSpot's, which never gets email claims
    if (!server || !enableOidcEmailClaims || req.path === '/') {
      next();
      return;
    }

    res.setHeader('Access-Control-Allow-Origin', '*');
    if (req.method === 'OPTIONS') {
      res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.writeHead(204);
      res.end();
      return;
    }
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'max-age=3600');
    res.json({
      ...authorizationServerMetadata(server),
      subject_types_supported: ['public'],
      claims_supported: ['sub', 'email', 'email_verified'],
    });
  });

  app.use(Object.keys(oauthResources), async (req: Request, res: Response, next: () => void) => {
    // Skip if this is the /mcp/:id route
    if (req.path !== '/' && req.path !== '') {
      next();
      return;
    }

    // baseUrl is the mount path that matched, e.g. /mcp-oauth-claude
    const { middleware, mcpServer, selfHostedServer } = oauthResources[req.baseUrl];
    const url = new URL(req.baseUrl, process.env.NEXT_PUBLIC_BACKEND_URL);

    const result = await middleware(req, res, url);
    if (!result.proceed) return;

    const token = result.tokenValidation?.subject;
    // a self-hosted connection has no organization here
    const selfHosted = token!.startsWith('psh_');
    const relay = selfHosted ? await resolveSelfHosted(token!) : undefined;
    const auth = selfHosted ? undefined : await resolveAuth(token!);
    if (!auth && !(relay && selfHostedServer)) {
      res.status(401).json({ error: 'invalid_token', error_description: 'Could not resolve organization' });
      return;
    }

    endListenStream(req, res);
    fixAcceptHeader(req);
    await runWithContext({ requestId: token!, auth, relay: relay || undefined }, async () => {
      await (relay ? selfHostedServer! : mcpServer).startHTTP({
        url: url,
        httpPath: url.pathname,
        options: {
          serverless: true,
        },
        req,
        res,
      });
    });
  });

  app.use('/mcp', async (req: Request, res: Response, next: () => void) => {
    // Skip if this is the /mcp/:id route
    if (req.path !== '/' && req.path !== '') {
      next();
      return;
    }

    // @ts-ignore
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', '*');
    res.setHeader('Access-Control-Allow-Headers', '*');
    res.setHeader('Access-Control-Expose-Headers', '*');

    if (req.method === 'OPTIONS') {
      res.sendStatus(200);
      return;
    }

    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      res.status(401).send('Missing Authorization header');
      return;
    }

    // @ts-ignore
    req.auth = await resolveAuth(token);
    // @ts-ignore
    if (!req.auth) {
      res.status(401).send('Invalid API Key or OAuth token');
      return;
    }

    // @ts-ignore
    if (await noSubscription(req.auth)) {
      res.status(402).send('No subscription found');
      return;
    }

    const url = new URL('/mcp', process.env.NEXT_PUBLIC_BACKEND_URL);

    endListenStream(req, res);
    fixAcceptHeader(req);
    // @ts-ignore
    await runWithContext({ requestId: token, auth: req.auth }, async () => {
      await server.startHTTP({
        url,
        httpPath: url.pathname,
        options: {
          serverless: true,
        },
        req,
        res,
      });
    });
  });

  app.use('/mcp/:id', async (req: Request, res: Response) => {
    // @ts-ignore
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', '*');
    res.setHeader('Access-Control-Allow-Headers', '*');
    res.setHeader('Access-Control-Expose-Headers', '*');

    if (req.method === 'OPTIONS') {
      res.sendStatus(200);
      return;
    }

    // @ts-ignore
    req.auth = await organizationService.getOrgByApiKey(req.params.id);
    // @ts-ignore
    if (!req.auth) {
      res.status(400).send('Invalid API Key');
      return;
    }

    // @ts-ignore
    if (await noSubscription(req.auth)) {
      res.status(402).send('No subscription found');
      return;
    }

    const url = new URL(
      `/mcp/${req.params.id}`,
      process.env.NEXT_PUBLIC_BACKEND_URL
    );

    endListenStream(req, res);
    fixAcceptHeader(req);
    await runWithContext(
      // @ts-ignore
      { requestId: req.params.id, auth: req.auth },
      async () => {
        await server.startHTTP({
          url,
          httpPath: url.pathname,
          options: {
            serverless: true,
          },
          req,
          res,
        });
      }
    );
  });

  app.use(['/sse/:id', '/message/:id'], async (req: Request, res: Response) => {
    // @ts-ignore
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', '*');
    res.setHeader('Access-Control-Allow-Headers', '*');
    res.setHeader('Access-Control-Expose-Headers', '*');

    if (req.method === 'OPTIONS') {
      res.sendStatus(200);
      return;
    }

    // @ts-ignore
    req.auth = await organizationService.getOrgByApiKey(req.params.id);
    // @ts-ignore
    if (!req.auth) {
      res.status(400).send('Invalid API Key');
      return;
    }

    // @ts-ignore
    if (await noSubscription(req.auth)) {
      res.status(402).send('No subscription found');
      return;
    }

    const url = new URL(req.originalUrl, process.env.NEXT_PUBLIC_BACKEND_URL);

    await runWithContext(
      // @ts-ignore
      { requestId: req.params.id, auth: req.auth },
      async () => {
        await new MCPServer(serverConfig).startSSE({
          url,
          ssePath: `/sse/${req.params.id}`,
          messagePath: `/message/${req.params.id}`,
          req,
          res,
        });
      }
    );
  });
};
