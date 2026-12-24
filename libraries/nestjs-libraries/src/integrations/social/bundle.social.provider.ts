import {
  AnalyticsData,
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
import { Context } from '@temporalio/activity';
import { ioRedis } from '@gitroom/nestjs-libraries/redis/redis.service';

const BUNDLE_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The platforms of the channels here: a team holds one account of each
const BUNDLE_TYPES = ['TIKTOK', 'SNAPCHAT'] as const;

// A connect holds its team's slot for its platform as long as its state lives
const RESERVATION_SECONDS = 60 * 60;

// A failed refresh or connection check that only a new login can fix
const DEAD_ACCOUNT_CODES = [
  'REMOTE_DISCONNECT_DELETION_SCHEDULED',
  'REMOTE_DISCONNECT_REAUTH_REQUIRED',
  'REMOTE_DISCONNECT_UNAUTHORIZED_WARNING',
];

// A post's numbers and the field of a bundle.social analytics snapshot that
// holds each
const METRICS: Array<[string, string]> = [
  ['Views', 'views'],
  ['Likes', 'likes'],
  ['Comments', 'comments'],
  ['Shares', 'shares'],
  ['Saves', 'saves'],
];

// Shared by the channels that post through bundle.social (bundle.social), a
// posting API with approved TikTok and Snapchat apps: customers connect through
// bundle.social's OAuth and the posts go out with one server key
// (BUNDLE_SOCIAL_API_KEY). A bundle.social team holds one account of each
// platform, so a workspace's teams (named tidlly:<organizationId>:<id>) are
// shared by its channels: a connect takes a team with no account of its
// platform yet. The channel id is the bundle.social account id, and its token
// is the team id.
export abstract class BundleSocialProvider extends SocialAbstract {
  abstract name: string;
  protected abstract bundleType: (typeof BUNDLE_TYPES)[number];
  isBetweenSteps = false;
  // bundle.social's OAuth asks the platform for the permissions
  scopes = [] as string[];
  editor = 'normal' as const;
  // a team takes one account per platform, so a reconnect goes through a team
  // without this channel's account and gets a new account id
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

    // the bundle.social plan is out of teams ("Social sets limit reached"):
    // only an admin can raise it, the user is told to ask and the raw answer
    // is logged for us
    if (status === 403 && /sets? limit/i.test(String(json?.message || ''))) {
      console.log(
        `bundle.social limit reached for ${this.identifier}, raise the bundle.social plan: ${body}`
      );
      return {
        type: 'bad-body',
        value: `${this.name} connections are full right now. Please contact support.`,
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

  // older teams carry the platform too (tidlly:<organizationId>:<type>:<id>)
  // and match the same prefix
  private teamPrefix(organizationId: string) {
    return `tidlly:${organizationId}:`;
  }

  private liveAccounts(team: any): any[] {
    return (team?.socialAccounts || []).filter(
      (p: any) => p?.type === this.bundleType && !p?.deletedAt
    );
  }

  private getTeam(teamId: string) {
    return this.bundle(`/team/${encodeURIComponent(teamId)}`);
  }

  private reservationKey(teamId: string, type: string = this.bundleType) {
    return `bundle-social:connect:${teamId}:${type}`;
  }

  // Holds the team's slot for this platform for one connect: a parallel
  // connect of the same platform takes another team. `takeOver` replaces
  // the hold of an unfinished connect.
  private async reserve(teamId: string, takeOver = false) {
    const key = this.reservationKey(teamId);
    return !!(await (takeOver
      ? ioRedis.set(key, '1', 'EX', RESERVATION_SECONDS)
      : ioRedis.set(key, '1', 'EX', RESERVATION_SECONDS, 'NX')));
  }

  private async release(teamId: string) {
    await ioRedis.del(this.reservationKey(teamId));
  }

  // A team for a new connect: a team of this workspace with no account of
  // this platform (it may hold the other platform's) that no other connect
  // holds, or a new team when none is left
  private async teamFor(organizationId: string): Promise<string> {
    const prefix = this.teamPrefix(organizationId);
    // free slots another connect of this workspace holds
    const held: string[] = [];

    for (let offset = 0, total = 1; offset < total; offset += 100) {
      const page = await this.bundle(
        `/team/?offset=${offset}&limit=100&search=${encodeURIComponent(prefix)}`
      );
      total = page?.total || 0;

      for (const team of page?.items || []) {
        if (
          !team?.name?.startsWith(prefix) ||
          team.deletedAt ||
          this.liveAccounts(team).length
        ) {
          continue;
        }
        if (await this.reserve(team.id)) {
          return team.id;
        }
        held.push(team.id);
      }

      if (!page?.items?.length) {
        break;
      }
    }

    // No team can be created (the plan is full): take over a slot an
    // unfinished connect of this workspace holds, like a consent tab closed
    // before the end. A connect still in progress there gets bundle.social's
    // error back, which releases it.
    const created = await this.bundle('/team/', {
      method: 'POST',
      body: JSON.stringify({ name: `${prefix}${makeId(10)}` }),
    }).catch(async (err) => {
      if (!held.length) {
        throw err;
      }
      return { takeOver: held[0] };
    });

    if (created?.takeOver) {
      await this.reserve(created.takeOver, true);
      return created.takeOver;
    }

    if (!created?.id) {
      throw new BadBody(
        this.identifier,
        JSON.stringify(created || {}),
        '{}',
        `Could not prepare the ${this.name} connection, please try again`
      );
    }

    await this.reserve(created.id);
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
    }).catch(async (err) => {
      await this.release(teamId);
      throw err;
    });

    if (!url) {
      await this.release(teamId);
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
    try {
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
    } finally {
      // the connect is over: a rejected one left the slot empty for an
      // immediate retry, a connected one filled it
      if (params.codeVerifier) {
        await this.release(params.codeVerifier).catch((): void => undefined);
      }
    }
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

  // Disconnects this channel's account (revoking the grant), then removes the
  // team once nothing is left in it: no other channel's account and no
  // connect in progress. A team that holds another account of this platform
  // now (it was reused after this one was disconnected) keeps it.
  async channelDeleted(integration: Integration) {
    const team = await this.getTeam(integration.token);
    if (!team?.name?.startsWith(this.teamPrefix(integration.organizationId))) {
      return;
    }

    if (this.liveAccounts(team).some((p) => p.id === integration.internalId)) {
      await this.bundle('/social-account/disconnect', {
        method: 'DELETE',
        body: JSON.stringify({ type: this.bundleType, teamId: team.id }),
      });
    }

    // read again: a connect of the other platform may have finished meanwhile
    const current = await this.getTeam(team.id);
    const others = (current?.socialAccounts || []).filter(
      (p: any) => !p?.deletedAt && p?.id !== integration.internalId
    );
    const connecting = await Promise.all(
      BUNDLE_TYPES.map((type) =>
        ioRedis.get(this.reservationKey(team.id, type))
      )
    );
    if (others.length || connecting.some(Boolean)) {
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

  // The referenceKey of one publish attempt: our post id (the webhook finds
  // the post by it) and the post workflow's run, which stays the same across
  // the activity's retries and changes when the post is published again
  private referenceKey(postId: string) {
    let run = '';
    try {
      run = Context.current().info.workflowExecution.runId;
    } catch (err) {
      /**empty - not inside an activity**/
    }

    return `${postId}:${run || makeId(10)}`;
  }

  // Plain fetch: a retried create of the same attempt carries the same key,
  // so the 409 (which this.fetch would turn into an error) leads to the post
  // that attempt already created instead of a second one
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
      referenceKey: this.referenceKey(firstPost.id),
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

  // The bundle.social post behind a stored platform id: bundle.social reads
  // analytics by its own post id only, so the post is looked up among the
  // team's 100 latest published posts (an older one gives no numbers)
  private async bundlePostId(teamId: string, platformPostId: string) {
    const page = await this.bundle(
      `/post/?teamId=${encodeURIComponent(
        teamId
      )}&status=POSTED&orderBy=postedDate&order=DESC&limit=100`
    );
    return (page?.items || []).find(
      (p: any) =>
        this.platformPostId(p?.externalData?.[this.bundleType]) ===
        platformPostId
    )?.id as string | undefined;
  }

  // The analytics snapshots of a bundle.social post, newest first. Plain
  // fetch: this.fetch would turn the 404 of an unknown post into an error.
  // Any other failure throws, so it is not kept as an empty answer.
  private async snapshots(bundlePostId: string): Promise<any[] | undefined> {
    const response = await fetch(
      `${this.baseUrl}/analytics/post?postId=${encodeURIComponent(
        bundlePostId
      )}&platformType=${this.bundleType}`,
      { headers: this.headers() }
    );
    if (response.status === 404) {
      return undefined;
    }

    const text = await response.text();
    if (!response.ok) {
      throw new BadBody(
        this.identifier,
        text,
        '{}',
        `${this.name} did not return the numbers of this post`
      );
    }

    return this.parse(text)?.items || [];
  }

  // bundle.social collects a post's numbers itself (about once a day). The
  // stored id is bundle.social's while the post has no link and the
  // platform's after, and a platform's id can look like bundle.social's: an
  // id bundle.social doesn't know is looked up as the platform's.
  async postAnalytics(
    integrationId: string,
    accessToken: string,
    postId: string,
    date: number
  ): Promise<AnalyticsData[]> {
    const today = dayjs().format('YYYY-MM-DD');
    let items = BUNDLE_ID.test(postId)
      ? await this.snapshots(postId)
      : undefined;
    if (!items) {
      const bundlePostId = await this.bundlePostId(accessToken, postId);
      items = bundlePostId ? await this.snapshots(bundlePostId) : undefined;
    }

    const [latest] = items || [];
    if (!latest) {
      return [];
    }

    return METRICS.flatMap(([label, field]) =>
      latest[field] === undefined || latest[field] === null
        ? []
        : [
            {
              label,
              percentageChange: 0,
              data: [{ total: String(latest[field]), date: today }],
            },
          ]
    );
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
      console.log(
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

    // a post of this platform that this provider created: our post id leads
    // its referenceKey (the account list may be empty once it was removed)
    const account = (data?.socialAccounts || []).find(
      (p: any) => p?.socialAccount?.type === this.bundleType
    )?.socialAccount;
    const postId = String(data?.referenceKey || '').split(':')[0];
    if (
      type !== 'post.published' ||
      !data?.id ||
      !postId ||
      (!account && !data.data?.[this.bundleType])
    ) {
      return { deliveryId, events: [] };
    }

    if (data.status === 'POSTED') {
      const external = data.externalData?.[this.bundleType];
      // no link and no account to fall back to: nothing to record
      if (!external?.permalink && !account?.username) {
        return { deliveryId, events: [] };
      }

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
              external?.permalink || this.profileUrl(account.username),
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
