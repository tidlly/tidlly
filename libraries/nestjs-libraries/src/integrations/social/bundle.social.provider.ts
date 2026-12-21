import {
  AuthTokenDetails,
  AuthUrlContext,
  AutomationWebhookRequest,
  ClientInformation,
  PendingCheckResponse,
  PostDetails,
  PostResponse,
  ProviderWebhookEvent,
} from '@gitroom/nestjs-libraries/integrations/social/social.integrations.interface';
import dayjs from 'dayjs';
import { createHash, createHmac, timingSafeEqual } from 'crypto';
import { makeSecureId } from '@gitroom/nestjs-libraries/services/make.secure.id';
import { makeId } from '@gitroom/nestjs-libraries/services/make.is';
import {
  BadBody,
  Disconnect,
  RefreshToken,
  SocialAbstract,
} from '@gitroom/nestjs-libraries/integrations/social.abstract';
import { timer } from '@gitroom/helpers/utils/timer';
import { setHeartbeatDetails } from '@gitroom/nestjs-libraries/temporal/temporal.heartbeat';
import { Integration } from '@prisma/client';

const BUNDLE_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// A failed refresh or connection check that only a new login can fix
const DEAD_ACCOUNT_CODES = [
  'REMOTE_DISCONNECT_DELETION_SCHEDULED',
  'REMOTE_DISCONNECT_REAUTH_REQUIRED',
  'REMOTE_DISCONNECT_UNAUTHORIZED_WARNING',
];

// Shared by the channels that post through bundle.social (bundle.social), a
// posting API with approved TikTok and Snapchat apps: customers connect through
// bundle.social's OAuth and the posts go out with one server key
// (BUNDLE_SOCIAL_API_KEY). A bundle.social team holds one account per
// platform, so every channel gets a team of its own, named
// tidlly:<organizationId>:<type>:<id>. The channel id is the bundle.social
// account id, and its token is the team id.
export abstract class BundleSocialProvider extends SocialAbstract {
  abstract name: string;
  protected abstract bundleType: 'TIKTOK' | 'SNAPCHAT';
  isBetweenSteps = false;
  // bundle.social's OAuth asks the platform for the permissions
  scopes = [] as string[];
  editor = 'normal' as const;
  // a team takes one account per platform, so a reconnect goes through a new
  // team and gets a new account id
  newIdOnReconnect = true;
  // the organization's one bundle.social webhook reports every channel here
  webhookGroup = 'bundle-social';

  private baseUrl = 'https://api.bundle.social/api/v1';

  // The data.<type> of a bundle.social post for the first post and its uploads
  protected abstract buildData(
    teamId: string,
    firstPost: PostDetails,
    uploadIds: string[]
  ): Promise<Record<string, any>>;

  // The account's profile, opened while the platform has no link to the post
  protected abstract profileUrl(username: string): string;

  // A published post with no link yet: pending when the platform will still
  // give one, unavailable when it never will, undefined to keep the profile
  protected abstract resolveWithoutLink(
    settings: any
  ): { pending: true } | { unavailable: true } | undefined;

  // Messages for the `error` bundle.social adds to the callback
  protected connectErrors: Record<string, string> = {};

  // The platform's id of a published post
  protected platformPostId(external: any): string | undefined {
    return external?.id ? String(external.id) : undefined;
  }

  private expiresIn() {
    // the channel never expires: bundle.social keeps the login fresh itself
    return dayjs().add(100, 'years').unix() - dayjs().unix();
  }

  private headers(json = false) {
    return {
      'x-api-key': process.env.BUNDLE_SOCIAL_API_KEY!,
      ...(json ? { 'Content-Type': 'application/json' } : {}),
    };
  }

  protected async bundle(path: string, options: RequestInit = {}) {
    return (
      await this.fetch(
        `${this.baseUrl}${path}`,
        { ...options, headers: this.headers(!!options.body) },
        this.identifier
      )
    ).json();
  }

  private parse(body: string) {
    try {
      return JSON.parse(body);
    } catch (err) {
      return undefined;
    }
  }

  override handleErrors(
    body: string,
    status: number
  ):
    | {
        type: 'refresh-token' | 'bad-body' | 'retry' | 'disconnect';
        value: string;
      }
    | undefined {
    const json = this.parse(body);

    // the account or its team is gone: a new connect is the only fix
    if (
      json?.type === 'RECONNECT_REQUIRED' ||
      (status === 404 && /team/i.test(String(json?.message || '')))
    ) {
      return {
        type: 'disconnect',
        value: `Your ${this.name} account needs to be connected again`,
      };
    }

    // about our server key, never the customer's login: a token refresh
    // can't fix it and would only flag every channel for a reconnect
    if (status === 401 || status === 403) {
      return {
        type: 'bad-body',
        value: `${this.name} could not be reached right now, please try again later`,
      };
    }

    // rate limits and server errors are retried by this.fetch
    if (status === 429 || status >= 500) {
      return undefined;
    }

    return typeof json?.message === 'string' && json.message
      ? { type: 'bad-body', value: json.message }
      : undefined;
  }

  private teamPrefix(organizationId: string) {
    return `tidlly:${organizationId}:${this.bundleType}:`;
  }

  private liveAccounts(team: any): any[] {
    return (team?.socialAccounts || []).filter(
      (p: any) => p?.type === this.bundleType && !p?.deletedAt
    );
  }

  private getTeam(teamId: string) {
    return this.bundle(`/team/${encodeURIComponent(teamId)}`);
  }

  // A team for a new connect: an empty team of this workspace and platform
  // left by a connect that was never finished, or a new one. A team touched
  // in the last hour may belong to a connect still in progress (the state
  // lives an hour), and a reused team is renamed to mark it taken.
  private async teamFor(organizationId: string): Promise<string> {
    const prefix = this.teamPrefix(organizationId);
    const hourAgo = Date.now() - 60 * 60 * 1000;

    for (let offset = 0, total = 1; offset < total; offset += 100) {
      const page = await this.bundle(
        `/team/?offset=${offset}&limit=100&search=${encodeURIComponent(prefix)}`
      );
      total = page?.total || 0;

      const free = (page?.items || []).find(
        (p: any) =>
          p?.name?.startsWith(prefix) &&
          !p.deletedAt &&
          !(p.socialAccounts || []).some((a: any) => !a?.deletedAt) &&
          new Date(p.updatedAt || p.createdAt || 0).getTime() < hourAgo
      );

      if (free) {
        const taken = await this.bundle(
          `/team/${encodeURIComponent(free.id)}`,
          {
            method: 'PATCH',
            body: JSON.stringify({ name: `${prefix}${makeId(10)}` }),
          }
        ).catch((): undefined => undefined);
        if (taken?.id) {
          return taken.id;
        }
        break;
      }

      if (!page?.items?.length) {
        break;
      }
    }

    const created = await this.bundle('/team/', {
      method: 'POST',
      body: JSON.stringify({ name: `${prefix}${makeId(10)}` }),
    });
    if (!created?.id) {
      throw new BadBody(
        this.identifier,
        JSON.stringify(created || {}),
        '{}',
        `Could not prepare the ${this.name} connection, please try again`
      );
    }

    return created.id;
  }

  async generateAuthUrl(
    clientInformation?: ClientInformation,
    context?: AuthUrlContext
  ) {
    if (!context?.organizationId) {
      throw new Error(`${this.name} needs the workspace to connect`);
    }

    const teamId = await this.teamFor(context.organizationId);
    const state = makeSecureId(16);

    // bundle.social keeps our query and adds success=<platform>-callback, or
    // error=<key>: code_param tells the callback page to send `success` as
    // the code
    const redirectUrl = `${process.env.FRONTEND_URL}/integrations/social/${this.identifier}?state=${state}&code_param=success`;

    const { url } = await this.bundle('/social-account/connect', {
      method: 'POST',
      body: JSON.stringify({ type: this.bundleType, teamId, redirectUrl }),
    });

    if (!url) {
      throw new Error(
        `bundle.social did not return a ${this.name} connect URL`
      );
    }

    // the team is kept server-side with the state, so authenticate only reads
    // the team this connect prepared, never one named by the browser
    return { url, codeVerifier: teamId, state };
  }

  private tokenDetails(account: any, teamId: string): AuthTokenDetails {
    return {
      id: account.id,
      name: account.displayName || account.username || '',
      username: account.username || '',
      picture: account.avatarUrl || '',
      // posts go out with the server key and the team
      accessToken: teamId,
      refreshToken: teamId,
      expiresIn: this.expiresIn(),
    };
  }

  async authenticate(params: {
    code: string;
    codeVerifier: string;
    refresh?: string;
    error?: string;
  }) {
    if (params.error) {
      return (
        this.connectErrors[params.error] ||
        `${this.name} was not connected, please try again`
      );
    }

    if (!params.code) {
      return `${this.name} did not finish connecting, please try again`;
    }

    if (!params.codeVerifier) {
      return `This connection link expired, please connect ${this.name} again`;
    }

    const team = await this.getTeam(params.codeVerifier);
    const accounts = this.liveAccounts(team);
    if (accounts.length !== 1) {
      return `${this.name} was not connected, please try again`;
    }

    return this.tokenDetails(accounts[0], team.id);
  }

  async refreshToken(refreshToken: string): Promise<AuthTokenDetails> {
    const team = await this.getTeam(refreshToken);
    const [account] = this.liveAccounts(team);
    if (!account) {
      throw new BadBody(
        this.identifier,
        JSON.stringify({ teamId: refreshToken }),
        '{}',
        `The ${this.name} account must be connected again`
      );
    }

    return this.tokenDetails(account, team.id);
  }

  // Disconnects the account (revoking the grant) and removes the team. A team
  // that holds another channel's account now (it was reused after this one
  // was disconnected) is left alone.
  async channelDeleted(integration: Integration) {
    const team = await this.getTeam(integration.token);
    if (!team?.name?.startsWith(this.teamPrefix(integration.organizationId))) {
      return;
    }

    const accounts = this.liveAccounts(team);
    if (accounts.some((p) => p.id === integration.internalId)) {
      await this.bundle('/social-account/disconnect', {
        method: 'DELETE',
        body: JSON.stringify({ type: this.bundleType, teamId: team.id }),
      });
    } else if (accounts.length) {
      return;
    }

    await this.bundle(`/team/${encodeURIComponent(team.id)}`, {
      method: 'DELETE',
    });
  }

  // The team must still hold this channel's account: a team reused by another
  // connect after this account was disconnected would post to someone else
  private async checkTeam(teamId: string, integration: Integration) {
    const team = await this.getTeam(teamId);
    if (!this.liveAccounts(team).some((p) => p.id === integration.internalId)) {
      throw new Disconnect(
        this.identifier,
        JSON.stringify({ teamId }),
        '{}',
        `Your ${this.name} account needs to be connected again`
      );
    }
  }

  // bundle.social downloads the media from our public URL
  protected async upload(teamId: string, url: string) {
    const upload = await this.bundle('/upload/from-url', {
      method: 'POST',
      body: JSON.stringify({ teamId, url }),
    });
    if (!upload?.id) {
      throw new BadBody(
        this.identifier,
        JSON.stringify(upload || {}),
        '{}',
        `${this.name} could not read the media of this post`
      );
    }

    return upload as { id: string; url?: string };
  }

  // Plain fetch: the key a create carries (unique for each publish) makes a
  // retry after an unknown outcome find the post it already created, from
  // the 409 this.fetch would turn into an error
  private async createPost(
    body: { referenceKey: string } & Record<string, unknown>,
    totalRetries = 0
  ): Promise<any> {
    setHeartbeatDetails(`fetch ${this.baseUrl}/post/`);
    const response = await fetch(`${this.baseUrl}/post/`, {
      method: 'POST',
      headers: this.headers(true),
      body: JSON.stringify(body),
    });
    const text = await response.text();
    const json = this.parse(text);

    if (response.ok && json?.id) {
      return json;
    }

    if (response.status === 409 && json?.type !== 'RECONNECT_REQUIRED') {
      const existing = await this.bundle(
        `/post/reference-key/${encodeURIComponent(body.referenceKey)}`
      ).catch((): undefined => undefined);
      if (existing?.id) {
        return existing;
      }
    }

    if (
      (response.status === 429 || response.status >= 500) &&
      totalRetries < 2
    ) {
      await timer(5000);
      return this.createPost(body, totalRetries + 1);
    }

    const handleError = this.handleErrors(text, response.status);
    if (handleError?.type === 'disconnect') {
      throw new Disconnect(
        this.identifier,
        text,
        JSON.stringify(body),
        handleError.value
      );
    }

    throw new BadBody(
      this.identifier,
      text,
      JSON.stringify(body),
      handleError?.value || `${this.name} refused the post`
    );
  }

  private failureMessage(post: any) {
    return (
      post?.errorsVerbose?.[this.bundleType]?.userFacingMessage ||
      post?.errors?.[this.bundleType] ||
      post?.error ||
      `${this.name} refused to publish your post`
    );
  }

  // A bundle.social post as a status check result, throws when it failed
  private publishResult(
    post: any,
    integration: Integration
  ): PendingCheckResponse {
    if (post?.status === 'POSTED') {
      const external = post.externalData?.[this.bundleType];
      const releaseId = external?.permalink
        ? this.platformPostId(external)
        : undefined;

      if (external?.permalink) {
        return {
          status: 'completed',
          postId: releaseId || post.id,
          releaseURL: external.permalink,
        };
      }

      // no link yet (or never, for a private post or a draft): the
      // bundle.social id stays the releaseId until resolveReleaseId or the
      // webhook finds the link
      return {
        status: 'completed',
        postId: post.id,
        releaseURL: this.profileUrl(integration.profile || ''),
      };
    }

    // bundle.social turns a post back into a draft when its account is removed
    if (post?.status === 'DRAFT') {
      throw new Disconnect(
        this.identifier,
        JSON.stringify(post),
        '{}',
        `Your ${this.name} account needs to be connected again`
      );
    }

    if (post?.status === 'ERROR' || post?.status === 'DELETED') {
      throw new BadBody(
        this.identifier,
        JSON.stringify({
          errors: post.errors,
          errorsVerbose: post.errorsVerbose,
        }),
        '{}',
        this.failureMessage(post)
      );
    }

    // SCHEDULED, PROCESSING, REVIEW or RETRYING
    return { status: 'pending', pendingData: { postId: post?.id } };
  }

  async postPending(
    id: string,
    accessToken: string,
    postDetails: PostDetails[],
    integration: Integration
  ): Promise<PostResponse[]> {
    const [firstPost] = postDetails;
    await this.checkTeam(accessToken, integration);

    const uploadIds: string[] = [];
    for (const media of firstPost.media || []) {
      uploadIds.push((await this.upload(accessToken, media.path)).id);
    }

    const post = await this.createPost({
      teamId: accessToken,
      title: `tidlly:${firstPost.id}`,
      // our post id first, so the webhook finds the post
      referenceKey: `${firstPost.id}:${makeId(10)}`,
      postDate: new Date().toISOString(),
      status: 'SCHEDULED',
      socialAccountTypes: [this.bundleType],
      data: {
        [this.bundleType]: await this.buildData(
          accessToken,
          firstPost,
          uploadIds
        ),
      },
    });

    const result = this.publishResult(post, integration);
    return [
      result.status === 'completed'
        ? {
            id: firstPost.id,
            postId: result.postId,
            releaseURL: result.releaseURL,
            status: 'success',
          }
        : {
            id: firstPost.id,
            postId: '',
            releaseURL: '',
            status: 'pending',
            pendingData: result.pendingData,
          },
    ];
  }

  // Single read-only status check, the post workflow polls it with durable
  // timers so a stuck check can never publish the post again
  override async checkPostStatus(
    accessToken: string,
    pendingData: { postId: string },
    integration: Integration
  ): Promise<PendingCheckResponse> {
    let post: any;
    try {
      post = await this.bundle(
        `/post/${encodeURIComponent(pendingData.postId)}`
      );
    } catch (err) {
      if (err instanceof RefreshToken || err instanceof Disconnect) {
        throw err;
      }

      // transient API error: the post may be live already, keep polling
      return { status: 'pending', pendingData };
    }

    return this.publishResult(post, integration);
  }

  // Old blocking behavior, kept for workflow versions before v1.0.6 that don't
  // resolve a `pending` response
  async post(
    id: string,
    accessToken: string,
    postDetails: PostDetails[],
    integration: Integration
  ): Promise<PostResponse[]> {
    const [response] = await this.postPending(
      id,
      accessToken,
      postDetails,
      integration
    );

    if (response.status !== 'pending') {
      return [response];
    }

    const started = Date.now();

    for (const _ of Array(27).keys()) {
      // ~9 minutes at 20s interval
      const check = await this.checkPostStatus(
        accessToken,
        response.pendingData,
        integration
      );

      if (check.status === 'completed') {
        return [
          {
            id: response.id,
            releaseURL: check.releaseURL,
            postId: String(check.postId),
            status: 'success',
          },
        ];
      }

      // below the 10-minute activity timeout of the old workflows: a retried
      // activity would publish the post again
      if (Date.now() - started > 8 * 60 * 1000) {
        break;
      }

      await timer(20000);
    }

    throw new BadBody(
      this.identifier,
      JSON.stringify({}),
      Buffer.from(JSON.stringify({})),
      `${this.name} did not confirm your post in time, please check your account before posting again`
    );
  }

  // A post published before the platform had a link keeps the bundle.social
  // id and the profile URL: resolved to the platform's id and link
  async resolveReleaseId(
    accessToken: string,
    releaseId: string,
    integration: Integration,
    settings: any,
    releaseURL: string
  ) {
    if (
      !BUNDLE_ID.test(releaseId || '') ||
      releaseURL !== this.profileUrl(integration.profile || '')
    ) {
      return undefined;
    }

    const post = await this.bundle(`/post/${encodeURIComponent(releaseId)}`);
    const external = post?.externalData?.[this.bundleType];
    const publicPostId = external?.permalink
      ? this.platformPostId(external)
      : undefined;

    if (external?.permalink && publicPostId && publicPostId !== releaseId) {
      return { postId: publicPostId, releaseURL: external.permalink };
    }

    return this.resolveWithoutLink(settings);
  }

  analyticsDays() {
    return [];
  }

  // x-signature is the lowercase hex HMAC-SHA256 of the raw body with the
  // webhook's signing secret. Without a secret nothing is accepted.
  async webhookVerification(request: AutomationWebhookRequest) {
    const secret = process.env.BUNDLE_SOCIAL_WEBHOOK_SECRET;
    const signature = String(request.headers?.['x-signature'] || '');
    if (!secret || !signature || !request.rawBody) {
      return false;
    }

    const expected = Buffer.from(
      createHmac('sha256', secret).update(request.rawBody).digest('hex')
    );
    const received = Buffer.from(signature.toLowerCase());

    return (
      expected.length === received.length && timingSafeEqual(expected, received)
    );
  }

  // The organization's webhook reports every platform: each provider reads
  // only the events of its own
  webhookEvents(request: AutomationWebhookRequest): {
    deliveryId?: string;
    events: ProviderWebhookEvent[];
  } {
    const { type, data } = request.body || {};
    // no event id is sent, a retry repeats the same body
    const deliveryId = request.rawBody
      ? createHash('sha256').update(request.rawBody).digest('hex')
      : undefined;

    if (type === 'post-quota.low' || type === 'post-quota.exhausted') {
      console.warn(
        `bundle.social ${type}: ${data?.used}/${data?.limit} posts used this month, ${data?.remaining} left until ${data?.resetsAt}. ${this.identifier} posts fail once it is exhausted.`
      );
      return { deliveryId, events: [] };
    }

    if (
      (type === 'social-account.deleted' ||
        type === 'social-account.updated') &&
      data?.type === this.bundleType &&
      data?.id
    ) {
      const details = data.socialAction?.details;
      const dead =
        type === 'social-account.deleted' ||
        !!data.deletedAt ||
        details?.errorCategory === 'UNAUTHORIZED' ||
        DEAD_ACCOUNT_CODES.includes(details?.code) ||
        details?.providerError?.type === 'DEAD_TOKEN';

      return {
        deliveryId,
        events: dead
          ? [
              {
                type: 'disconnected',
                accountId: String(data.id),
                error: `${this.name} disconnected the account`,
              },
            ]
          : [],
      };
    }

    // a post this provider created: our post id leads its referenceKey
    const account = (data?.socialAccounts || []).find(
      (p: any) => p?.socialAccount?.type === this.bundleType
    )?.socialAccount;
    const postId = String(data?.referenceKey || '').split(':')[0];
    if (type !== 'post.published' || !data?.id || !account || !postId) {
      return { deliveryId, events: [] };
    }

    if (data.status === 'POSTED') {
      const external = data.externalData?.[this.bundleType];
      return {
        deliveryId,
        events: [
          {
            type: 'published',
            postId,
            publishId: String(data.id),
            releaseId:
              (external?.permalink && this.platformPostId(external)) ||
              String(data.id),
            releaseURL:
              external?.permalink || this.profileUrl(account.username || ''),
          },
        ],
      };
    }

    if (data.status === 'ERROR') {
      return {
        deliveryId,
        events: [
          {
            type: 'failed',
            postId,
            publishId: String(data.id),
            error: this.failureMessage(data),
          },
        ],
      };
    }

    return { deliveryId, events: [] };
  }
}
