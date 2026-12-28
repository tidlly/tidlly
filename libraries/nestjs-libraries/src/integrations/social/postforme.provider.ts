import {
  AnalyticsData,
  AuthTokenDetails,
  CHANNEL_POSTS_CAP,
  ChannelPost,
  InsightShare,
  PostInsights,
  AuthUrlContext,
  AutomationWebhookRequest,
  ClientInformation,
  PendingCheckResponse,
  PostDetails,
  PostResponse,
  WebhookDelivery,
} from '@gitroom/nestjs-libraries/integrations/social/social.integrations.interface';
import dayjs from 'dayjs';
import { capitalize } from 'lodash';
import { createHash, timingSafeEqual } from 'crypto';
import { makeSecureId } from '@gitroom/nestjs-libraries/services/make.secure.id';
import { makeId } from '@gitroom/nestjs-libraries/services/make.is';
import {
  BadBody,
  Disconnect,
  SocialAbstract,
  ValidityMedia,
} from '@gitroom/nestjs-libraries/integrations/social.abstract';
import { TikTokDto } from '@gitroom/nestjs-libraries/dtos/posts/providers-settings/tiktok.dto';
import { timer } from '@gitroom/helpers/utils/timer';
import { hasExtension } from '@gitroom/helpers/utils/has.extension';
import { setHeartbeatDetails } from '@gitroom/nestjs-libraries/temporal/temporal.heartbeat';
import { Integration } from '@prisma/client';
import { Context } from '@temporalio/activity';
import { ioRedis } from '@gitroom/nestjs-libraries/redis/redis.service';
import { Rules } from '@gitroom/nestjs-libraries/chat/rules.description.decorator';
import { Tool } from '@gitroom/nestjs-libraries/integrations/tool.decorator';

// The privacy levels of our TikTok settings, as Post for Me names them
const PRIVACY: Record<string, string> = {
  PUBLIC_TO_EVERYONE: 'public',
  MUTUAL_FOLLOW_FRIENDS: 'friends',
  FOLLOWER_OF_CREATOR: 'followers',
  SELF_ONLY: 'private',
};

// Opened while TikTok has no link to the post: the account's `username` is
// its display name, so no profile link can be built from it
const NO_LINK_URL = 'https://www.tiktok.com/';

// A webhook result may come a day after the post was created
const POST_MAP_SECONDS = 3 * 24 * 60 * 60;
// a post's numbers are kept six hours: the API allows 40 calls a minute for the
// whole project (publishing included), and the feed and the statistics ask
// for them often. No numbers (an account without `feeds`, a read that failed,
// a post just out) are asked again sooner.
const POST_METRICS_SECONDS = 6 * 60 * 60;
const NO_METRICS_SECONDS = 10 * 60;
// a post without a public link (private, or a draft in the TikTok app)
const NO_LINK_SECONDS = 60 * 60;

// Shared by the TikTok channels that post through Post for Me
// (postforme.dev): customers connect through Post for Me's TikTok apps and the
// posts go out with one server key (POSTFORME_API_KEY). Every account is
// connected with external_id = organization id: Post for Me refuses to attach
// an account that already carries another external_id, so a TikTok account
// belongs to one workspace at a time. The channel id and its token are the
// Post for Me account id. The project sends every connect back to one fixed
// URL without our state (statelessCallback), with the account ids in
// `accountIds`.
@Rules(
  [
    'TikTok can have one video or one picture or multiple pictures (up to 35), it cannot be without an attachment.',
    'content_posting_method=DIRECT_POST publishes the post to the account. content_posting_method=UPLOAD does NOT publish: it only sends the media to the user inbox of the TikTok app as a draft, where the user must manually complete and publish it. Use DIRECT_POST unless the user explicitly asks to review or edit the post inside the TikTok app first.',
    'With content_posting_method=UPLOAD, TikTok ignores every setting except the title / post content. Never tell the user that video_made_with_ai, privacy_level, duet, stitch, comment, autoAddMusic, brand_content_toggle or brand_organic_toggle will be applied in UPLOAD mode.',
    'video_made_with_ai, duet and stitch apply to video posts only, autoAddMusic to photo posts only.',
  ].join(' ')
)
export abstract class PostForMeProvider extends SocialAbstract {
  abstract name: string;
  protected abstract platform: 'tiktok' | 'tiktok_business';
  directory = true;
  isBetweenSteps = false;
  // Post for Me's OAuth asks TikTok for the permissions
  scopes = [] as string[];
  editor = 'normal' as const;
  dto = TikTokDto;
  // TikTok photo posts take JPG or WebP only
  convertToJPEG = true;
  // one fixed redirect URL for the project, carrying the connected ids, or
  // only isSuccess=false and the error
  statelessCallback = {
    codeParam: 'accountIds',
    markerParams: ['accountIds', 'isSuccess', 'error'],
  };
  // the project's one webhook reports both TikTok channels
  webhookGroup = 'postforme';
  maxLength() {
    // video caption limit (photo captions allow 4,000)
    return 2200;
  }

  private baseUrl = 'https://api.postforme.dev/v1';

  private expiresIn() {
    // the channel never expires: Post for Me keeps the TikTok login fresh
    return dayjs().add(100, 'years').unix() - dayjs().unix();
  }

  private headers(json = false) {
    return {
      Authorization: `Bearer ${process.env.POSTFORME_API_KEY}`,
      ...(json ? { 'Content-Type': 'application/json' } : {}),
    };
  }

  private async postForMe(path: string, options: RequestInit = {}) {
    return (
      await this.fetch(
        `${this.baseUrl}${path}`,
        { ...options, headers: this.headers(!!options.body) },
        this.identifier
      )
    ).json();
  }

  // A call that waits on a 429's Retry-After (capped) and retries a server
  // error, for the reads before a post is created: nothing was sent yet, so
  // waiting is better than failing the post on the shared quota
  private async call(
    path: string,
    retries = 0
  ): Promise<{ status: number; json: any; text: string }> {
    setHeartbeatDetails(`fetch ${this.baseUrl}${path.split('?')[0]}`);
    const response = await fetch(`${this.baseUrl}${path}`, {
      headers: this.headers(),
    });
    const text = await response.text();

    if ((response.status === 429 || response.status >= 500) && retries < 2) {
      await timer(
        Math.min(Number(response.headers.get('retry-after')) || 5, 30) * 1000
      );
      return this.call(path, retries + 1);
    }

    return { status: response.status, json: this.parse(text), text };
  }

  // One read with no retry and no wait: the API allows 40 calls a minute for
  // the whole project, so a status check that meets a 429 or an error just
  // reports pending and the next check asks again
  private async read(path: string) {
    setHeartbeatDetails(`fetch ${this.baseUrl}${path.split('?')[0]}`);
    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        headers: this.headers(),
      });
      return response.ok ? await response.json() : undefined;
    } catch (err) {
      return undefined;
    }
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
    const message = String(json?.message || json?.error?.message || '');

    // the account is gone from the project: a new connect is the only fix
    if (status === 404 && /account/i.test(message)) {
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

    // retried by this.fetch, the message is the one left when it gives up
    if (status === 429) {
      return {
        type: 'retry',
        value: `${this.name} is busy right now, please try again in a few minutes`,
      };
    }

    // server errors are retried by this.fetch
    if (status >= 500) {
      return undefined;
    }

    return message ? { type: 'bad-body', value: message } : undefined;
  }

  override async checkValidity(
    items: Array<ValidityMedia[]>
  ): Promise<string | true> {
    const [firstItems] = items ?? [];
    if ((firstItems?.length ?? 0) === 0) {
      return 'No video / images selected';
    }
    if (
      (firstItems?.length ?? 0) > 1 &&
      firstItems?.some((p) => hasExtension(p?.path, 'mp4'))
    ) {
      return 'Only pictures are supported when selecting multiple items';
    }
    if ((firstItems?.length ?? 0) > 35) {
      return 'You can select up to 35 pictures';
    }
    return true;
  }

  async generateAuthUrl(
    clientInformation?: ClientInformation,
    context?: AuthUrlContext
  ) {
    if (!context?.organizationId) {
      throw new Error(`${this.name} needs the workspace to connect`);
    }

    const { url } = await this.postForMe('/social-accounts/auth-url', {
      method: 'POST',
      body: JSON.stringify({
        platform: this.platform,
        external_id: context.organizationId,
        // feeds: a post's numbers (postAnalytics). Posts only is the default
        permissions: ['posts', 'feeds'],
      }),
    });

    if (!url) {
      throw new Error(`Post for Me did not return a ${this.name} connect URL`);
    }

    // the workspace is kept server-side with the state: authenticate only
    // accepts an account connected for it
    return {
      url,
      codeVerifier: context.organizationId,
      state: makeSecureId(16),
    };
  }

  // Only the fields we keep: an account also carries its TikTok tokens
  private tokenDetails(account: any): AuthTokenDetails {
    return {
      id: account.id,
      name: account.metadata?.display_name || account.username || '',
      username: account.username || '',
      picture: account.profile_photo_url || '',
      // posts go out with the server key and the account id
      accessToken: account.id,
      refreshToken: account.id,
      expiresIn: this.expiresIn(),
    };
  }

  // A connected account of this platform that belongs to this workspace
  private ownAccount(account: any, organizationId: string) {
    return (
      !!account?.id &&
      account.external_id === organizationId &&
      account.platform === this.platform &&
      account.status === 'connected'
    );
  }

  // The account ids of a callback (comma separated)
  private accountIds(code: string) {
    return String(code || '')
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);
  }

  // The accounts of this platform among `ids`
  private accountsPath(ids: string[]) {
    return `/social-accounts?${ids
      .map((id) => `id=${encodeURIComponent(id)}`)
      .join('&')}&platform=${this.platform}`;
  }

  // The workspace a callback's accounts were connected for: Post for Me keeps
  // our external_id (the workspace id) on each account. Only a connected
  // account of this platform counts, so the other TikTok channel's callback
  // is never taken for this one's. One read without a retry (read): the
  // route that asks is public
  async statelessOrganization(code: string) {
    const ids = this.accountIds(code);
    if (!ids.length) {
      return undefined;
    }

    const data = (await this.read(this.accountsPath(ids)))?.data;
    const account = (data || []).find(
      (p: any) =>
        ids.includes(p?.id) &&
        !!p?.external_id &&
        this.ownAccount(p, p.external_id)
    );
    return account?.external_id as string | undefined;
  }

  // code holds the connected account ids from the callback, which the user
  // can edit: an id is only accepted when Post for Me lists it as this
  // workspace's account of this platform
  async authenticate(params: {
    code: string;
    codeVerifier: string;
    refresh?: string;
    error?: string;
  }) {
    if (!params.codeVerifier) {
      return `This connection link expired, please connect ${this.name} again`;
    }

    const ids = this.accountIds(params.code);

    if (ids.length) {
      const { data } = await this.postForMe(
        `${this.accountsPath(ids)}&external_id=${encodeURIComponent(
          params.codeVerifier
        )}`
      );
      const account = (data || []).find(
        (p: any) =>
          ids.includes(p?.id) && this.ownAccount(p, params.codeVerifier)
      );
      if (account) {
        return this.tokenDetails(account);
      }
    }

    // the error is free text: only known causes get their own message
    if (/external id already exists/i.test(params.error || '')) {
      return `This ${this.name} account is already connected in another workspace. Remove it there, then connect it here.`;
    }

    return ids.length || params.error
      ? `${this.name} was not connected, please try again`
      : `${this.name} did not finish connecting, please try again`;
  }

  async refreshToken(refreshToken: string): Promise<AuthTokenDetails> {
    const account = await this.postForMe(
      `/social-accounts/${encodeURIComponent(refreshToken)}`
    );
    if (account?.status !== 'connected') {
      throw new BadBody(
        this.identifier,
        JSON.stringify({ id: refreshToken, status: account?.status }),
        '{}',
        `The ${this.name} account must be connected again`
      );
    }

    return this.tokenDetails(account);
  }

  // Removes the tokens; the account can be connected again, by any workspace
  async channelDeleted(integration: Integration) {
    await this.postForMe(
      `/social-accounts/${encodeURIComponent(
        integration.internalId
      )}/disconnect`,
      { method: 'POST' }
    );
  }

  // The account must still be this workspace's and connected: an account
  // disconnected and connected again by another workspace is not ours
  private async checkAccount(integration: Integration) {
    const {
      status,
      json: account,
      text,
    } = await this.call(
      `/social-accounts/${encodeURIComponent(integration.internalId)}`
    );
    const handled =
      status >= 200 && status < 300
        ? undefined
        : this.handleErrors(text, status);

    // the account read failed for another reason (an error body, no tokens)
    if (handled && handled.type !== 'disconnect') {
      throw new BadBody(this.identifier, text, '{}', handled.value);
    }
    if (!handled && (status < 200 || status >= 300)) {
      throw new BadBody(
        this.identifier,
        text,
        '{}',
        `${this.name} could not be reached right now, please try again later`
      );
    }

    if (!this.ownAccount(account, integration.organizationId)) {
      throw new Disconnect(
        this.identifier,
        JSON.stringify({ id: integration.internalId, status: account?.status }),
        '{}',
        `Your ${this.name} account needs to be connected again`
      );
    }
  }

  // What TikTok lets this creator do: Post for Me exposes no creator info, so
  // every privacy level is offered
  @Tool({
    description:
      'Load the TikTok creator info: the account name and the privacy levels this account may use',
    dataSchema: [],
  })
  async creatorInfo(
    accessToken: string,
    data?: any,
    id?: string,
    integration?: Integration
  ) {
    return {
      nickname: integration?.name || '',
      username: integration?.profile || '',
      privacyLevelOptions: Object.keys(PRIVACY),
      commentDisabled: false,
      duetDisabled: false,
      stitchDisabled: false,
    };
  }

  private activityInfo() {
    try {
      return Context.current().info;
    } catch (err) {
      return undefined;
    }
  }

  // Our post id and the post workflow's run: the same across the activity's
  // retries, new when the post is published again
  private externalId(postId: string) {
    return `${postId}:${
      this.activityInfo()?.workflowExecution?.runId || makeId(10)
    }`;
  }

  private async findPost(externalId: string) {
    const { status, json } = await this.call(
      `/social-posts?external_id=${encodeURIComponent(externalId)}&limit=1`
    );
    return status >= 200 && status < 300
      ? (json?.data || []).find((p: any) => p?.external_id === externalId)
      : undefined;
  }

  // Plain fetch to honor Retry-After (capped) on a 429. Nothing marks a
  // create as done twice, so before trying again the post the failed try may
  // have created is looked up by its external_id.
  private async createPost(
    body: { external_id: string } & Record<string, unknown>,
    retries = 0
  ): Promise<any> {
    setHeartbeatDetails(`fetch ${this.baseUrl}/social-posts`);
    const response = await fetch(`${this.baseUrl}/social-posts`, {
      method: 'POST',
      headers: this.headers(true),
      body: JSON.stringify(body),
    });
    const text = await response.text();
    const json = this.parse(text);

    if (response.ok && json?.id) {
      return json;
    }

    if ((response.status === 429 || response.status >= 500) && retries < 2) {
      await timer(
        Math.min(Number(response.headers.get('retry-after')) || 5, 30) * 1000
      );
      const existing = await this.findPost(body.external_id).catch(
        (): undefined => undefined
      );
      return existing || this.createPost(body, retries + 1);
    }

    throw new BadBody(
      this.identifier,
      text,
      JSON.stringify(body),
      this.handleErrors(text, response.status)?.value ||
        `${this.name} refused the post`
    );
  }

  private buildBody(
    accountId: string,
    firstPost: PostDetails<TikTokDto>,
    externalId: string
  ) {
    const settings = firstPost.settings || ({} as TikTokDto);
    const isPhoto = !hasExtension(firstPost.media?.[0]?.path, 'mp4');
    // UPLOAD does not publish, it sends a draft to the TikTok inbox: only an
    // explicit UPLOAD selects it
    const draft = settings.content_posting_method === 'UPLOAD';

    return {
      caption: firstPost.message || '',
      social_accounts: [accountId],
      media: (firstPost.media || []).map((p) => ({
        url: p.path,
        ...(p.thumbnail ? { thumbnail_url: p.thumbnail } : {}),
        ...(p.thumbnailTimestamp
          ? { thumbnail_timestamp_ms: p.thumbnailTimestamp }
          : {}),
      })),
      // no scheduled_at: posted at once, the workflow already waited
      external_id: externalId,
      platform_configurations: {
        // every boolean is sent: Post for Me turns most of them on by default
        [this.platform]: {
          ...(isPhoto && settings.title
            ? { title: settings.title.slice(0, 90) }
            : {}),
          privacy_status: PRIVACY[settings.privacy_level] || 'public',
          allow_comment: this.assetBoolean(settings.comment),
          allow_duet: !isPhoto && this.assetBoolean(settings.duet),
          allow_stitch: !isPhoto && this.assetBoolean(settings.stitch),
          disclose_your_brand: this.assetBoolean(settings.brand_organic_toggle),
          disclose_branded_content: this.assetBoolean(
            settings.brand_content_toggle
          ),
          is_ai_generated:
            !isPhoto && this.assetBoolean(settings.video_made_with_ai),
          is_draft: draft,
          auto_add_music: isPhoto && !draft && settings.autoAddMusic === 'yes',
        },
      },
    };
  }

  private postMapKey(postForMeId: string) {
    return `postforme:post:${postForMeId}`;
  }

  async postPending(
    id: string,
    accessToken: string,
    postDetails: PostDetails<TikTokDto>[],
    integration: Integration
  ): Promise<PostResponse[]> {
    const [firstPost] = postDetails;
    await this.checkAccount(integration);

    const externalId = this.externalId(firstPost.id);
    // a retried activity may have created the post already
    const existing =
      (this.activityInfo()?.attempt || 1) > 1
        ? await this.findPost(externalId)
        : undefined;
    const post =
      existing ||
      (await this.createPost(this.buildBody(id, firstPost, externalId)));

    // the webhook result names Post for Me's post id only
    await ioRedis
      .set(this.postMapKey(post.id), firstPost.id, 'EX', POST_MAP_SECONDS)
      .catch((): void => undefined);

    return [
      {
        id: firstPost.id,
        postId: '',
        releaseURL: '',
        status: 'pending',
        pendingData: { postId: post.id, checks: 0 },
      },
    ];
  }

  private errorMessage(error: any) {
    return typeof error === 'string' && error
      ? error
      : typeof error?.message === 'string' && error.message
      ? error.message
      : `${this.name} refused to publish your post`;
  }

  // TikTok's video id is in the link of a public post
  private tiktokId(url?: string) {
    return url?.match(/\/(?:video|photo)\/(\d+)/)?.[1];
  }

  // A post result as a status check result, throws when the post failed
  private async resultStatus(
    postId: string,
    result: any,
    integration: Integration
  ): Promise<PendingCheckResponse> {
    if (result.success) {
      const url = result.platform_data?.url;
      const releaseId = this.tiktokId(url);
      return releaseId
        ? { status: 'completed', postId: releaseId, releaseURL: url }
        : // private posts and drafts have no link: Post for Me's id stays
          { status: 'completed', postId, releaseURL: url || NO_LINK_URL };
    }

    const message = this.errorMessage(result.error);
    const account = await this.postForMe(
      `/social-accounts/${encodeURIComponent(integration.internalId)}`
    ).catch((): undefined => undefined);

    // Post for Me could not refresh the login
    if (account && account.status !== 'connected') {
      throw new Disconnect(
        this.identifier,
        JSON.stringify({ error: message }),
        '{}',
        `Your ${this.name} account needs to be connected again`
      );
    }

    throw new BadBody(
      this.identifier,
      JSON.stringify({ error: message }),
      '{}',
      message
    );
  }

  private async readResult(postId: string, integration: Integration) {
    const results = await this.read(
      `/social-post-results?post_id=${encodeURIComponent(
        postId
      )}&social_account_id=${encodeURIComponent(integration.internalId)}`
    );
    return (results?.data || []).find(
      (p: any) =>
        p?.post_id === postId && p?.social_account_id === integration.internalId
    );
  }

  // The workflow checks every 20 seconds: after the first minute only one
  // check a minute reaches the API (the project's quota is shared by every
  // channel), the webhook reports results without waiting
  override async checkPostStatus(
    accessToken: string,
    pendingData: { postId: string; checks?: number },
    integration: Integration
  ): Promise<PendingCheckResponse> {
    const checks = (pendingData?.checks || 0) + 1;
    const next = { ...pendingData, checks };
    if (checks > 3 && checks % 3 !== 0) {
      return { status: 'pending', pendingData: next };
    }

    const result = await this.readResult(pendingData.postId, integration);
    if (!result) {
      return { status: 'pending', pendingData: next };
    }

    return this.resultStatus(pendingData.postId, result, integration);
  }

  // Old blocking behavior, kept for workflow versions before v1.0.6 that don't
  // resolve a `pending` response
  async post(
    id: string,
    accessToken: string,
    postDetails: PostDetails<TikTokDto>[],
    integration: Integration
  ): Promise<PostResponse[]> {
    const [response] = await this.postPending(
      id,
      accessToken,
      postDetails,
      integration
    );

    const started = Date.now();
    let pendingData = response.pendingData;

    for (const _ of Array(27).keys()) {
      // ~9 minutes at 20s interval
      const check = await this.checkPostStatus(
        accessToken,
        pendingData,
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
      pendingData = check.pendingData;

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

  // A post stored without a TikTok link keeps Post for Me's id: the result
  // is read again for a link that may have come later
  async resolveReleaseId(
    accessToken: string,
    releaseId: string,
    integration: Integration,
    settings: any,
    releaseURL: string
  ) {
    if (/^\d+$/.test(releaseId || '') || releaseURL !== NO_LINK_URL) {
      return undefined;
    }

    // TikTok gives no public link to a private post
    const noLink = () =>
      settings?.content_posting_method !== 'UPLOAD' &&
      ['SELF_ONLY', 'MUTUAL_FOLLOW_FRIENDS'].includes(settings?.privacy_level)
        ? { unavailable: true as const }
        : undefined;

    // a post read without a link (private, or a draft in the TikTok app) is
    // read again in an hour, not on every statistics view or feed card
    const noLinkKey = `postforme:nolink:${releaseId}`;
    if (await ioRedis.get(noLinkKey).catch((): null => null)) {
      return noLink();
    }

    const result = await this.readResult(releaseId, integration);
    const url = result?.platform_data?.url;
    const publicPostId = this.tiktokId(url);
    if (publicPostId) {
      return { postId: publicPostId, releaseURL: url };
    }

    if (result) {
      await ioRedis
        .set(noLinkKey, '1', 'EX', NO_LINK_SECONDS)
        .catch((): null => null);
    }
    return noLink();
  }

  analyticsDays() {
    return [];
  }

  // A published post's numbers, from its account's feed (`expand=metrics`),
  // by TikTok's id for it (our releaseId). TikTok Business sends the most,
  // watch times in seconds; TikTok sends views, likes, comments and shares
  // under other names. An account connected before it granted `feeds` gets
  // none until it reconnects. Only an item with this id counts: the docs
  // don't say what an unmatched platform_post_id filter returns.
  async postAnalytics(
    integrationId: string,
    accessToken: string,
    postId: string
  ): Promise<AnalyticsData[]> {
    // a private post or a draft keeps Post for Me's own id: TikTok has no
    // public numbers for it
    if (!/^\d+$/.test(postId || '')) {
      return [];
    }

    const key = `postforme:metrics:${integrationId}:${postId}`;
    const kept = await ioRedis.get(key).catch((): null => null);
    if (kept) {
      return this.parse(kept) || [];
    }

    const feed = await this.read(
      `/social-account-feeds/${encodeURIComponent(
        integrationId
      )}?expand=metrics&limit=1&platform_post_id=${encodeURIComponent(postId)}`
    );

    const result = this.feedMetrics(
      (feed?.data || []).find(
        (item: any) => String(item?.platform_post_id) === String(postId)
      )?.metrics
    );

    await ioRedis
      .set(
        key,
        JSON.stringify(result),
        'EX',
        result.length ? POST_METRICS_SECONDS : NO_METRICS_SECONDS
      )
      .catch((): null => null);
    return result;
  }

  // The account's own posts on TikTok (any posted through Post for Me or in
  // the app), newest first, each with its numbers: feed reads with
  // `expand=metrics` (a page can hold fewer than asked, the next one is
  // `meta.cursor`), three pages at most for the shared quota. An account
  // without `feeds` lists its posts without numbers. A failed read throws, so
  // it isn't taken for an empty account.
  async channelPosts(
    integration: Integration,
    since: Date
  ): Promise<ChannelPost[]> {
    const items: any[] = [];
    let cursor: string | undefined;
    for (let page = 0; page < 3 && items.length < CHANNEL_POSTS_CAP; page++) {
      const feed = await this.read(
        `/social-account-feeds/${encodeURIComponent(
          integration.internalId
        )}?expand=metrics&limit=${CHANNEL_POSTS_CAP}${
          cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''
        }`
      );
      if (!feed) {
        throw new Error('Post for Me feed unavailable');
      }
      const data = (feed.data || []).filter(
        (item: any) => item?.platform_post_id && item?.posted_at
      );
      const recent = data.filter(
        (item: any) => !dayjs(item.posted_at).isBefore(since)
      );
      items.push(...recent);
      cursor = recent.length === data.length ? feed.meta?.cursor : undefined;
      if (!cursor) {
        break;
      }
    }

    return items.slice(0, CHANNEL_POSTS_CAP).map((item: any) => {
      const media = item.media?.[0] || {};
      return {
        id: String(item.platform_post_id),
        // a post not yet resolved keeps Post for Me's id with us
        ...(item.social_post_id ? { ids: [String(item.social_post_id)] } : {}),
        url: item.platform_url || undefined,
        text: item.caption || undefined,
        thumbnail: media.thumbnail_url || undefined,
        publishedAt: dayjs(item.posted_at).toISOString(),
        // a video comes with a cover image
        video: hasExtension(media.url, 'mp4') || !!media.thumbnail_url,
        metrics: this.feedMetrics(item.metrics),
      };
    });
  }

  // One post's detail from its feed item: its numbers and, from TikTok
  // Business, how long people watched (retention by second), where views
  // came from, and its audience (countries, genders, types). Shares come as
  // 0-1 or as percentages; both read as percentages.
  async postInsights(
    integration: Integration,
    postId: string
  ): Promise<PostInsights> {
    // a private post or a draft keeps Post for Me's own id
    if (!/^\d+$/.test(postId || '')) {
      return { metrics: [] };
    }
    const feed = await this.read(
      `/social-account-feeds/${encodeURIComponent(
        integration.internalId
      )}?expand=metrics&limit=1&platform_post_id=${encodeURIComponent(postId)}`
    );
    if (!feed) {
      throw new Error('Post for Me feed unavailable');
    }
    const metrics =
      (feed.data || []).find(
        (item: any) => String(item?.platform_post_id) === String(postId)
      )?.metrics || {};

    // a list's label is its one text field (impression_source, country…),
    // without TikTok's suffixes (male_vv, follower_percent)
    const shares = (list: any): InsightShare[] => {
      const items = (Array.isArray(list) ? list : []).filter((item: any) =>
        Number.isFinite(Number(item?.percentage))
      );
      const scale = items.every((item: any) => Number(item.percentage) <= 1)
        ? 100
        : 1;
      return items.map((item: any) => {
        const label = String(
          Object.entries(item).find(
            ([key, value]) => key !== 'percentage' && typeof value === 'string'
          )?.[1] || ''
        );
        return {
          label: capitalize(
            label
              .replace(/_(vv|percent)$/i, '')
              .replace(/_/g, ' ')
              .toLowerCase()
          ),
          value: Math.round(Number(item.percentage) * scale * 10) / 10,
          ...(/^[A-Z]{2}$/.test(label) ? { country: label } : {}),
        };
      });
    };
    const retention = (
      Array.isArray(metrics.video_view_retention)
        ? metrics.video_view_retention
        : []
    ).filter((point: any) => Number.isFinite(Number(point?.percentage)));
    const retentionScale = retention.every(
      (point: any) => Number(point.percentage) <= 1
    )
      ? 100
      : 1;

    // followers vs others and new vs returning viewers come in one list
    const types = shares(metrics.audience_types);

    return {
      metrics: this.feedMetrics(metrics),
      retention: retention.map((point: any) => ({
        at: Number(point.second) || 0,
        value: Math.round(Number(point.percentage) * retentionScale * 10) / 10,
      })),
      sources: shares(metrics.impression_sources),
      countries: shares(metrics.audience_countries),
      genders: shares(metrics.audience_genders),
      followers: types
        .filter((share) => /follower/i.test(share.label))
        .map((share) => ({
          ...share,
          label: /non/i.test(share.label) ? 'Non-followers' : 'Followers',
        })),
      viewers: types
        .filter((share) => /viewer/i.test(share.label))
        .map((share) => ({
          ...share,
          label: /new/i.test(share.label) ? 'New viewers' : 'Returning viewers',
        })),
      audienceScope: 'post',
    };
  }

  // A feed item's numbers: TikTok Business sends the most, watch times in
  // seconds; TikTok sends views, likes, comments and shares under other names
  private feedMetrics(metrics: any = {}): AnalyticsData[] {
    metrics = metrics || {};
    const today = dayjs().format('YYYY-MM-DD');
    const count = (value: unknown) =>
      value === undefined || value === null || value === ''
        ? undefined
        : Number(value);
    const rows: Array<[string, number | undefined, boolean?]> = [
      ['Views', count(metrics.video_views ?? metrics.view_count)],
      ['Reach', count(metrics.reach)],
      ['Likes', count(metrics.likes ?? metrics.like_count)],
      ['Comments', count(metrics.comments ?? metrics.comment_count)],
      ['Shares', count(metrics.shares ?? metrics.share_count)],
      // watch times come in seconds, shown only when there are some
      [
        'Average Seconds Watched',
        Math.round(Number(metrics.average_time_watched) || 0) || undefined,
      ],
      [
        'Minutes Watched',
        Math.round((Number(metrics.total_time_watched) || 0) / 60) || undefined,
      ],
      // a 0-1 share (0.0118 is 1.18%), though the docs call it a percentage:
      // sent as a percentage so every client shows it right
      [
        'Full Video Watched Rate',
        metrics.full_video_watched_rate === undefined ||
        metrics.full_video_watched_rate === null
          ? undefined
          : Math.round(Number(metrics.full_video_watched_rate) * 10000) / 100,
        true,
      ],
    ];
    return rows
      .filter(([, value]) => value !== undefined && Number.isFinite(value))
      .map(([label, value, average]) => ({
        label,
        percentageChange: 0,
        ...(average ? { average } : {}),
        data: [{ total: String(value), date: today }],
      }));
  }

  // Post-For-Me-Webhook-Secret carries the webhook's secret itself. Without a
  // secret nothing is accepted.
  async webhookVerification(request: AutomationWebhookRequest) {
    const secret = process.env.POSTFORME_WEBHOOK_SECRET;
    const received = String(
      request.headers?.['post-for-me-webhook-secret'] || ''
    );
    if (!secret || !received) {
      return false;
    }

    // digests have the same length, which timingSafeEqual requires
    return timingSafeEqual(
      createHash('sha256').update(secret).digest(),
      createHash('sha256').update(received).digest()
    );
  }

  // Our post id behind a Post for Me post: kept when the post was created,
  // or read from its external_id
  private async ourPostId(postForMeId: string) {
    const kept = await ioRedis
      .get(this.postMapKey(postForMeId))
      .catch((): null => null);
    if (kept) {
      return kept;
    }

    const post = await this.read(
      `/social-posts/${encodeURIComponent(postForMeId)}`
    );
    return String(post?.external_id || '').split(':')[0] || undefined;
  }

  // The project's webhook reports both TikTok channels: each provider reads
  // the accounts of its own platform, and the results of posts of its
  // channels (the applier skips posts of the other)
  async webhookEvents(
    request: AutomationWebhookRequest
  ): Promise<WebhookDelivery> {
    const { event_type, data } = request.body || {};
    // no event id is sent, a retry repeats the same body
    const deliveryId = request.rawBody
      ? createHash('sha256').update(request.rawBody).digest('hex')
      : undefined;

    // not deduped: a later disconnect (after a reconnect) can repeat the same
    // body, and flagging the channel again is harmless
    if (event_type === 'social.account.updated') {
      return {
        events:
          data?.id &&
          data?.platform === this.platform &&
          data?.status === 'disconnected'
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

    if (
      event_type !== 'social.post.result.created' ||
      !data?.post_id ||
      !data?.social_account_id
    ) {
      return { deliveryId, events: [] };
    }

    const postId = await this.ourPostId(String(data.post_id));
    if (!postId) {
      return { deliveryId, events: [] };
    }

    const base = {
      postId,
      publishId: String(data.post_id),
      accountId: String(data.social_account_id),
    };

    if (data.success) {
      const url = data.platform_data?.url;
      return {
        deliveryId,
        events: [
          {
            type: 'published',
            ...base,
            releaseId: this.tiktokId(url) || base.publishId,
            releaseURL: url || NO_LINK_URL,
          },
        ],
      };
    }

    return {
      deliveryId,
      events: [
        { type: 'failed', ...base, error: this.errorMessage(data.error) },
      ],
    };
  }
}
