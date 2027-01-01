import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ValidationPipe,
} from '@nestjs/common';
import { PostsRepository } from '@gitroom/nestjs-libraries/database/prisma/posts/posts.repository';
import { CreatePostDto } from '@gitroom/nestjs-libraries/dtos/posts/create.post.dto';
import dayjs from 'dayjs';
import { IntegrationManager } from '@gitroom/nestjs-libraries/integrations/integration.manager';
import {
  Integration,
  Post,
  Media,
  From,
  CreationMethod,
  State,
} from '@prisma/client';
import { GetPostsDto } from '@gitroom/nestjs-libraries/dtos/posts/get.posts.dto';
import { GetPostsListDto } from '@gitroom/nestjs-libraries/dtos/posts/get.posts.list.dto';
import { GetPublishedPostsDto } from '@gitroom/nestjs-libraries/dtos/analytics/get.published.posts.dto';
import { capitalize, chunk, groupBy, shuffle, uniqBy } from 'lodash';
import { v4 as uuidv4 } from 'uuid';
import { CreateGeneratedPostsDto } from '@gitroom/nestjs-libraries/dtos/generator/create.generated.posts.dto';
import { IntegrationService } from '@gitroom/nestjs-libraries/database/prisma/integrations/integration.service';
import { makeId } from '@gitroom/nestjs-libraries/services/make.is';
import utc from 'dayjs/plugin/utc';
import { MediaService } from '@gitroom/nestjs-libraries/database/prisma/media/media.service';
import { ShortLinkService } from '@gitroom/nestjs-libraries/short-linking/short.link.service';
import { CreateTagDto } from '@gitroom/nestjs-libraries/dtos/posts/create.tag.dto';
import {
  minifyPostsList,
  minifyPosts,
} from '@gitroom/helpers/utils/posts.list.minify';
import { getSsrfSafeAxios } from '@gitroom/nestjs-libraries/dtos/webhooks/ssrf.safe.dispatcher';
import sharp from 'sharp';
import { UploadFactory } from '@gitroom/nestjs-libraries/upload/upload.factory';
import { Readable } from 'stream';
import { resolve, sep } from 'path';
import { OpenaiService } from '@gitroom/nestjs-libraries/openai/openai.service';
dayjs.extend(utc);
import * as Sentry from '@sentry/nestjs';
import { TemporalService } from 'nestjs-temporal-core';
import { TypedSearchAttributes } from '@temporalio/common';
import {
  organizationId,
  postId as postIdSearchParam,
} from '@gitroom/nestjs-libraries/temporal/temporal.search.attribute';
import {
  AnalyticsData,
  AutomationWebhookRequest,
  CHANNEL_POSTS_CAP,
  ChannelPost,
  PostInsights,
  ProviderWebhookEvent,
  SocialProvider,
} from '@gitroom/nestjs-libraries/integrations/social/social.integrations.interface';
import { NotificationService } from '@gitroom/nestjs-libraries/database/prisma/notifications/notification.service';
import { timer } from '@gitroom/helpers/utils/timer';
import { ioRedis } from '@gitroom/nestjs-libraries/redis/redis.service';
import { RefreshToken } from '@gitroom/nestjs-libraries/integrations/social.abstract';
import { RefreshIntegrationService } from '@gitroom/nestjs-libraries/integrations/refresh.integration.service';
import { hasExtension } from '@gitroom/helpers/utils/has.extension';
import { stripLinks } from '@gitroom/helpers/utils/strip.links';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { stripHtmlValidation } from '@gitroom/helpers/utils/strip.html.validation';
import { postContentPlainText } from '@gitroom/helpers/utils/sanitize.post.content';
import { CreatePublicCommentDto } from '@gitroom/nestjs-libraries/dtos/comments/add.comment.dto';
import { countLength } from '@gitroom/helpers/utils/count.length';
import { SubscriptionService } from '@gitroom/nestjs-libraries/database/prisma/subscriptions/subscription.service';
import {
  AuthorizationActions,
  Sections,
  SubscriptionException,
} from '@gitroom/backend/services/auth/permissions/permission.exception.class';

// A channel's posts list is read from its network at most once a day
const CHANNEL_POSTS_FRESH_SECONDS =
  Number(process.env.CHANNEL_POSTS_CACHE_SECONDS) || 24 * 60 * 60;

// Tidlly analytics (getPublishedPostsSummary): the longest range, the most
// dated rows and the newest posts with text one request returns
const PUBLISHED_MAX_DAYS = 366;
const PUBLISHED_DATES_LIMIT = 5000;
const PUBLISHED_POSTS_LIMIT = 10;

type PostWithConditionals = Post & {
  integration?: Integration;
  childrenPost: Post[];
};

@Injectable()
export class PostsService {
  private storage = UploadFactory.createStorage();
  constructor(
    private _postRepository: PostsRepository,
    private _integrationManager: IntegrationManager,
    private _integrationService: IntegrationService,
    private _mediaService: MediaService,
    private _shortLinkService: ShortLinkService,
    private _openaiService: OpenaiService,
    private _temporalService: TemporalService,
    private _refreshIntegrationService: RefreshIntegrationService,
    private _subscriptionService: SubscriptionService,
    private _notificationService: NotificationService
  ) {}

  searchForMissingThreeHoursPosts() {
    return this._postRepository.searchForMissingThreeHoursPosts();
  }

  getPostState(id: string) {
    return this._postRepository.getPostState(id);
  }

  updatePost(id: string, postId: string, releaseURL: string) {
    return this._postRepository.updatePost(id, postId, releaseURL);
  }

  // true when no other post of the channel has a note yet: checked before
  // saving, so two posts noted at once both count as first rather than none
  async setNote(id: string, note: string) {
    const first = !(await this._postRepository.channelHasOtherNote(id));
    await this._postRepository.setNote(id, note);
    return first;
  }

  updateResolvedRelease(
    id: string,
    orgId: string,
    releaseId: string,
    releaseURL: string
  ) {
    return this._postRepository.updateResolvedRelease(
      id,
      orgId,
      releaseId,
      releaseURL
    );
  }

  async getMissingContent(
    orgId: string,
    postId: string,
    forceRefresh = false
  ): Promise<{ id: string; url: string }[]> {
    const post = await this._postRepository.getPostById(postId, orgId);
    if (!post || post.releaseId !== 'missing') {
      return [];
    }

    const integrationProvider = this._integrationManager.getSocialIntegration(
      post.integration.providerIdentifier
    );

    if (!integrationProvider.missing) {
      return [];
    }

    const getIntegration = post.integration!;

    if (
      dayjs(getIntegration?.tokenExpiration).isBefore(dayjs()) ||
      forceRefresh
    ) {
      const data = await this._refreshIntegrationService.refresh(
        getIntegration
      );
      if (!data) {
        return [];
      }

      const { accessToken } = data;

      if (accessToken) {
        getIntegration.token = accessToken;

        if (integrationProvider.refreshWait) {
          await timer(10000);
        }
      } else {
        await this._integrationService.disconnectChannel(orgId, getIntegration);
        return [];
      }
    }

    try {
      return await integrationProvider.missing(
        getIntegration.internalId,
        getIntegration.token
      );
    } catch (e) {
      console.log(e);
      if (e instanceof RefreshToken) {
        return this.getMissingContent(orgId, postId, true);
      }
    }

    return [];
  }

  async getPostById(postId: string, orgId: string) {
    return this._postRepository.getPostById(postId, orgId);
  }

  async getPostTimeline(postId: string, orgId: string) {
    return this._postRepository.getPostTimeline(postId, orgId);
  }

  async updateReleaseId(orgId: string, postId: string, releaseId: string) {
    const post = await this._postRepository.getPostById(postId, orgId);

    // the URL is a bonus: connecting must not fail when it cannot be fetched
    let releaseURL: string | undefined;
    if (post?.releaseId === 'missing') {
      try {
        releaseURL = await this._integrationManager
          .getSocialIntegration(post.integration.providerIdentifier)
          .releaseUrl?.(
            post.integration.token,
            String(releaseId),
            post.integration
          );
      } catch (e) {
        console.log(e);
      }
    }

    return this._postRepository.updateReleaseId(
      postId,
      orgId,
      releaseId,
      releaseURL
    );
  }

  async resolveRelease(
    orgId: string,
    post: {
      id: string;
      releaseId: string;
      releaseURL: string;
      settings: string;
      integration: Integration;
    }
  ) {
    const integrationProvider = this._integrationManager.getSocialIntegration(
      post.integration.providerIdentifier
    );

    const resolved = await integrationProvider.resolveReleaseId?.(
      post.integration.token,
      post.releaseId,
      post.integration,
      JSON.parse(post.settings || '{}'),
      post.releaseURL
    );
    if (
      !resolved ||
      !('postId' in resolved) ||
      resolved.postId === post.releaseId
    ) {
      return {
        releaseId: post.releaseId,
        releaseURL: post.releaseURL,
        pending: !!resolved && 'pending' in resolved,
        unavailable: !!resolved && 'unavailable' in resolved,
      };
    }

    await this._postRepository.updateResolvedRelease(
      post.id,
      orgId,
      resolved.postId,
      resolved.releaseURL
    );
    return {
      releaseId: resolved.postId,
      releaseURL: resolved.releaseURL,
      pending: false,
      unavailable: false,
    };
  }

  async getReleaseURL(
    orgId: string,
    postId: string,
    forceRefresh = false
  ): Promise<{
    releaseURL: string;
    pending?: boolean;
    unavailable?: boolean;
    reconnect?: boolean;
  }> {
    const post = await this._postRepository.getPostById(postId, orgId);
    if (!post || !post.releaseURL) {
      return { releaseURL: '' };
    }

    const integrationProvider = this._integrationManager.getSocialIntegration(
      post.integration.providerIdentifier
    );

    if (!integrationProvider.resolveReleaseId) {
      return { releaseURL: post.releaseURL };
    }

    const getIntegration = post.integration!;

    // only refreshed once the platform rejects the token, so a post that is
    // already resolved never reaches the platform
    if (forceRefresh) {
      const data = await this._refreshIntegrationService.refresh(
        getIntegration
      );
      if (!data) {
        return { releaseURL: post.releaseURL, reconnect: true };
      }

      const { accessToken } = data;

      if (accessToken) {
        getIntegration.token = accessToken;

        if (integrationProvider.refreshWait) {
          await timer(10000);
        }
      } else {
        await this._integrationService.disconnectChannel(orgId, getIntegration);
        return { releaseURL: post.releaseURL, reconnect: true };
      }
    }

    try {
      const { releaseURL, pending, unavailable } = await this.resolveRelease(
        orgId,
        post
      );
      return { releaseURL, pending, unavailable };
    } catch (e) {
      console.log(e);
      if (e instanceof RefreshToken && !forceRefresh) {
        return this.getReleaseURL(orgId, postId, true);
      }
    }

    return { releaseURL: post.releaseURL, pending: true };
  }

  // A platform's publishing webhook (POST /public/integrations/:identifier/webhook):
  // the provider checks the signature, then it (or each provider of its
  // webhookGroup) reads the delivery as generic events. They are applied
  // before the answer: 'retry' (an error status) makes the platform send the
  // delivery again when an event could not be applied yet. Never throws, a
  // failure is only logged.
  async providerWebhook(
    identifier: string,
    request: AutomationWebhookRequest
  ): Promise<'unknown' | 'rejected' | 'accepted' | 'retry'> {
    const provider = this._integrationManager.getSocialIntegration(identifier);
    if (!provider?.webhookVerification || !provider?.webhookEvents) {
      return 'unknown';
    }

    try {
      if (!(await provider.webhookVerification(request))) {
        return 'rejected';
      }
    } catch (err) {
      console.log(`Could not verify a ${identifier} webhook:`, err);
      return 'rejected';
    }

    const applied = await Promise.all(
      this._integrationManager
        .getWebhookProviders(identifier)
        .map((reader) => this.applyProviderWebhook(reader, request))
    );

    return applied.every(Boolean) ? 'accepted' : 'retry';
  }

  // Whether the delivery is done for this provider: false when an event must
  // be applied again on the platform's next try
  private async applyProviderWebhook(
    provider: SocialProvider,
    request: AutomationWebhookRequest
  ) {
    try {
      const { deliveryId, events } = await provider.webhookEvents!(request);
      const key = deliveryId
        ? `provider-webhook:${provider.identifier}:${deliveryId}`
        : '';

      // the platform may send a delivery it isn't sure arrived again
      if (key && (await ioRedis.get(key))) {
        return true;
      }

      let done = true;
      for (const event of events) {
        try {
          if (
            !(await this.applyProviderWebhookEvent(provider.identifier, event))
          ) {
            done = false;
          }
        } catch (err) {
          console.log(
            `Could not apply a ${provider.identifier} webhook event:`,
            JSON.stringify(event),
            err
          );
          done = false;
        }
      }

      // marked only once every event is applied, so the platform's next try
      // applies what was left
      if (done && key) {
        await ioRedis.set(key, '1', 'EX', 7 * 24 * 3600);
      }

      return done;
    } catch (err) {
      console.log(`Could not apply a ${provider.identifier} webhook:`, err);
      return false;
    }
  }

  // Whether the event is applied (or never will be: not a post of this
  // provider, or about another publish), false to apply it again later
  private async applyProviderWebhookEvent(
    identifier: string,
    event: ProviderWebhookEvent
  ): Promise<boolean> {
    if (event.type === 'disconnected') {
      const channels = await this._integrationService.getChannelsByInternalId(
        identifier,
        event.accountId
      );
      for (const channel of channels) {
        // only the event that flags the channel tells the workspace
        if (
          await this._integrationService.refreshNeeded(
            channel.organizationId,
            channel.id
          )
        ) {
          await this._integrationService.informAboutRefreshError(
            channel.organizationId,
            channel,
            event.error
          );
        }
      }
      return true;
    }

    const post = await this._postRepository.getPostById(event.postId);

    // only a post of this provider, published through the account it names
    if (
      !post ||
      post.deletedAt ||
      post.integration?.providerIdentifier !== identifier ||
      (event.accountId && post.integration.internalId !== event.accountId)
    ) {
      return true;
    }

    // still publishing: the post workflow records the outcome itself, and the
    // platform's next try finds the post done
    if (post.state === 'QUEUE') {
      return false;
    }

    if (post.state !== 'PUBLISHED' && post.state !== 'ERROR') {
      return true;
    }

    // about another publish of this post (an earlier attempt), or the post
    // already has its final id
    if (post.releaseId && post.releaseId !== event.publishId) {
      console.log(
        `${identifier} webhook skipped for post ${post.id}: stored release ${post.releaseId}, event about ${event.publishId}`
      );
      return true;
    }

    const provider = capitalize(identifier);

    if (event.type === 'published') {
      if (post.state === 'PUBLISHED') {
        await this.updateResolvedRelease(
          post.id,
          post.organizationId,
          event.releaseId,
          event.releaseURL
        );
        return true;
      }

      // the platform published it after the workflow stopped waiting, or
      // after it reported a failure: the post is live
      await this.updatePost(post.id, event.releaseId, event.releaseURL);
      await this._notificationService.inAppNotification(
        post.organizationId,
        `Your post has been published on ${provider}`,
        `Your post has been published on ${provider} at ${event.releaseURL}`,
        true,
        true
      );
      return true;
    }

    // the same failed state the post workflow records
    await this.changeState(post.id, 'ERROR', event.error, event);

    // an ERROR post was already reported to the user by the workflow
    if (post.state === 'PUBLISHED') {
      await this._notificationService.inAppNotification(
        post.organizationId,
        `Error posting on ${identifier} for ${post.integration.name}`,
        `An error occurred while posting on ${identifier}: ${event.error}`,
        true,
        false,
        'fail'
      );
    }

    return true;
  }

  async checkPostAnalytics(
    orgId: string,
    postId: string,
    date: number,
    forceRefresh = false
  ): Promise<AnalyticsData[] | { missing: true }> {
    const post = await this._postRepository.getPostById(postId, orgId);
    if (!post || !post.releaseId) {
      return [];
    }

    if (post.releaseId === 'missing') {
      return { missing: true };
    }

    const integrationProvider = this._integrationManager.getSocialIntegration(
      post.integration.providerIdentifier
    );

    if (!integrationProvider.postAnalytics) {
      return [];
    }

    // kept an hour for a post out less than a day (its numbers move fast),
    // half a day after: the statistics and the mobile feed ask often. No
    // numbers (a read that failed, a post just out) are asked again in 10
    // minutes
    const cacheKey = `integration:${orgId}:${post.id}:${post.releaseId}:${date}`;
    const kept = forceRefresh
      ? null
      : await ioRedis.get(cacheKey).catch((): null => null);
    if (kept) {
      return JSON.parse(kept);
    }

    const getIntegration = post.integration!;

    if (
      dayjs(getIntegration?.tokenExpiration).isBefore(dayjs()) ||
      forceRefresh
    ) {
      const data = await this._refreshIntegrationService.refresh(
        getIntegration
      );
      if (!data) {
        return [];
      }

      const { accessToken } = data;

      if (accessToken) {
        getIntegration.token = accessToken;

        if (integrationProvider.refreshWait) {
          await timer(10000);
        }
      } else {
        await this._integrationService.disconnectChannel(orgId, getIntegration);
        return [];
      }
    }

    try {
      const { releaseId } = await this.resolveRelease(orgId, post);

      const loadAnalytics = await integrationProvider.postAnalytics(
        getIntegration.internalId,
        getIntegration.token,
        releaseId,
        date
      );
      await ioRedis
        .set(
          cacheKey,
          JSON.stringify(loadAnalytics),
          'EX',
          !loadAnalytics?.length
            ? 600
            : dayjs().diff(dayjs(post.publishDate), 'hour') < 24
            ? 3600
            : 43200
        )
        .catch((): null => null);
      return loadAnalytics;
    } catch (e) {
      // Retry once with a refreshed token
      if (e instanceof RefreshToken && !forceRefresh) {
        return this.checkPostAnalytics(orgId, postId, date, true);
      }
      console.log(e);
    }

    return [];
  }

  // The channels' own posts on the networks, whoever posted them, each with
  // its lifetime numbers and whether it was sent from Tidlly: what the
  // analytics Overview counts, so posts made in the apps count too. Read for
  // a 30, 90 or 365-day window (every range inside shares one read) at most
  // once a day; never stored as posts. Channels whose network can't list its
  // posts are left out, and the client counts their Tidlly posts instead.
  async channelPosts(orgId: string, days: number, integrationId?: string) {
    const window = days <= 30 ? 30 : days <= 90 ? 90 : 365;
    const channels = (
      await this._integrationService.getIntegrationsList(orgId)
    ).filter(
      (channel) =>
        channel.type === 'social' &&
        !channel.disabled &&
        !channel.refreshNeeded &&
        !channel.inBetweenSteps &&
        (!integrationId || channel.id === integrationId) &&
        !!this._integrationManager.getSocialIntegration(
          channel.providerIdentifier
        )?.channelPosts
    );

    // a few channels at a time: each read is several requests to its network
    const result: Awaited<ReturnType<PostsService['channelPostsFor']>>[] = [];
    const stale: string[] = [];
    for (let i = 0; i < channels.length; i += 4) {
      result.push(
        ...(await Promise.all(
          channels
            .slice(i, i + 4)
            .map((channel) =>
              this.channelPostsFor(orgId, channel.id, window, stale)
            )
        ))
      );
    }

    // lists older than a day were shown as they are: read again behind, a
    // few channels at a time as well
    if (stale.length) {
      (async () => {
        for (const batch of chunk(stale, 4)) {
          await Promise.all(
            batch.map((id) => this.refreshChannelPosts(orgId, id, window))
          );
        }
      })().catch(() => undefined);
    }

    return { window, cap: CHANNEL_POSTS_CAP, channels: result };
  }

  // One channel's posts: the network's list, read at most once a day (kept
  // a week: a list older than a day shows as it is and joins `stale`, read
  // again behind), plus its posts sent from Tidlly the list didn't return (a
  // story, past the cap, sent since), read fresh each time.
  private async channelPostsFor(
    orgId: string,
    integrationId: string,
    window: number,
    stale: string[]
  ): Promise<{
    integration: string;
    capped: boolean;
    failed?: boolean;
    updatedAt?: string;
    posts: (ChannelPost & { fromTidlly: boolean })[];
  }> {
    const failed = {
      integration: integrationId,
      capped: false,
      failed: true,
      posts: [] as [],
    };
    const since = dayjs().subtract(window, 'day').toDate();

    try {
      const kept = await this.keptChannelPosts(orgId, integrationId, window);
      if (kept && Date.now() - kept.at > CHANNEL_POSTS_FRESH_SECONDS * 1000) {
        stale.push(integrationId);
      }
      // a first read waits up to 20 seconds (the rest is kept when it ends)
      const listed =
        kept ||
        (await this.refreshChannelPosts(orgId, integrationId, window, 20000));
      if (!listed) {
        return failed;
      }

      const known = new Set(
        listed.posts.flatMap((post) => [post.id, ...(post.ids || [])])
      );
      const missing = (
        await this._postRepository.getChannelReleases(
          orgId,
          integrationId,
          since
        )
      ).filter((post) => !known.has(post.releaseId!));

      return {
        integration: integrationId,
        capped: listed.capped,
        updatedAt: new Date(listed.at).toISOString(),
        posts: [
          ...listed.posts,
          ...missing.map((post) => ({
            id: post.releaseId!,
            url: post.releaseURL || undefined,
            text: postContentPlainText(post.content).trim().slice(0, 280),
            publishedAt: post.publishDate.toISOString(),
            metrics: [],
            unmeasured: true,
            fromTidlly: true,
          })),
        ].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)),
      };
    } catch (e) {
      console.warn('Channel posts unavailable:', {
        integrationId,
        error: (e as Error)?.message || e,
      });
      return failed;
    }
  }

  private channelPostsKey(
    orgId: string,
    integrationId: string,
    window: number
  ) {
    return `integration:${orgId}:${integrationId}:channel-posts:${window}`;
  }

  private async keptChannelPosts(
    orgId: string,
    integrationId: string,
    window: number
  ): Promise<{
    at: number;
    capped: boolean;
    posts: (ChannelPost & { fromTidlly: boolean })[];
  } | null> {
    const raw = await ioRedis
      .get(this.channelPostsKey(orgId, integrationId, window))
      .catch((): null => null);
    const kept = raw ? JSON.parse(raw) : null;
    // a list kept before it carried its read time is read again
    return typeof kept?.at === 'number' ? kept : null;
  }

  // Reads one channel's list from its network and keeps it for a week, one
  // read at a time per channel (a lock). With `wait`, answers within that
  // many milliseconds: the read goes on and keeps its list when it ends, and
  // a read already running is waited for. A failed read keeps what was kept
  // and is tried again in 10 minutes.
  private async refreshChannelPosts(
    orgId: string,
    integrationId: string,
    window: number,
    wait?: number
  ): ReturnType<PostsService['keptChannelPosts']> {
    const key = this.channelPostsKey(orgId, integrationId, window);
    const lock = `${key}:reading`;
    if (
      !(await ioRedis.set(lock, '1', 'EX', 1800, 'NX').catch((): null => null))
    ) {
      for (let waited = 0; wait && waited < wait; waited += 1000) {
        await timer(1000);
        const kept = await this.keptChannelPosts(orgId, integrationId, window);
        if (kept) {
          return kept;
        }
        // the running read failed, or ended without a list
        if ((await ioRedis.get(lock).catch((): null => null)) !== '1') {
          return null;
        }
      }
      return null;
    }

    const reading = this.readChannelPosts(
      orgId,
      integrationId,
      dayjs().subtract(window, 'day').toDate()
    )
      .then(async (read) => {
        const kept = { at: Date.now(), ...read };
        await ioRedis
          .set(key, JSON.stringify(kept), 'EX', 7 * 24 * 60 * 60)
          .catch((): null => null);
        await ioRedis.del(lock).catch((): null => null);
        return kept;
      })
      .catch(async (e) => {
        console.warn('Channel posts unavailable:', {
          integrationId,
          error: (e as Error)?.message || e,
        });
        await ioRedis.set(lock, 'failed', 'EX', 600).catch((): null => null);
        return null;
      });

    return wait
      ? Promise.race([reading, timer(wait).then((): null => null)])
      : reading;
  }

  // A channel and its provider, with a fresh token (as checkPostAnalytics)
  private async channelWithToken(
    orgId: string,
    integrationId: string,
    forceRefresh = false
  ) {
    const integration = await this._integrationService.getIntegrationById(
      orgId,
      integrationId
    );
    const provider = integration
      ? this._integrationManager.getSocialIntegration(
          integration.providerIdentifier
        )
      : undefined;
    // a paused, deleted or reconnect-needed channel isn't read (as the
    // channels channelPosts lists)
    if (
      !integration ||
      !provider ||
      integration.deletedAt ||
      integration.disabled ||
      integration.refreshNeeded ||
      integration.inBetweenSteps
    ) {
      throw new Error('channel not found');
    }

    if (dayjs(integration.tokenExpiration).isBefore(dayjs()) || forceRefresh) {
      const data = await this._refreshIntegrationService.refresh(integration);
      if (!data || !data.accessToken) {
        throw new Error('token refresh failed');
      }
      integration.token = data.accessToken;
      if (provider.refreshWait) {
        await timer(10000);
      }
    }

    return { integration, provider };
  }

  // The network's list for one channel, retried once after a token refresh
  private async readChannelPosts(
    orgId: string,
    integrationId: string,
    since: Date,
    forceRefresh = false
  ): Promise<{
    capped: boolean;
    posts: (ChannelPost & { fromTidlly: boolean })[];
  }> {
    const { integration, provider } = await this.channelWithToken(
      orgId,
      integrationId,
      forceRefresh
    );
    if (!provider.channelPosts) {
      throw new Error('channel lists no posts');
    }

    try {
      const posts = await provider.channelPosts(integration, since);
      const sent = new Set(
        await this._postRepository.releasedIds(
          orgId,
          integrationId,
          posts.flatMap((post) => [post.id, ...(post.ids || [])])
        )
      );
      return {
        capped: posts.length >= CHANNEL_POSTS_CAP,
        posts: posts.map((post) => ({
          ...post,
          text: post.text?.trim().slice(0, 280),
          fromTidlly: [post.id, ...(post.ids || [])].some((id) => sent.has(id)),
        })),
      };
    } catch (e) {
      // Retry once with a refreshed token
      if (e instanceof RefreshToken && !forceRefresh) {
        return this.readChannelPosts(orgId, integrationId, since, true);
      }
      throw e;
    }
  }

  // One post's detail (a channel's post from the network, by its network
  // id): the provider's postInsights. A network without it answers no extra
  // numbers (the post's list already has them) without asking it. Kept six
  // hours (as channel analytics); no numbers are asked again in 10 minutes.
  // A read past 20 seconds is `failed` and kept when it ends.
  async channelPostInsights(
    orgId: string,
    integrationId: string,
    postId: string
  ): Promise<PostInsights & { failed?: boolean }> {
    const key = `integration:${orgId}:${integrationId}:post-insights:${postId}`;
    const kept = await ioRedis.get(key).catch((): null => null);
    if (kept) {
      return JSON.parse(kept);
    }

    const read = async (forceRefresh = false): Promise<PostInsights> => {
      const { integration, provider } = await this.channelWithToken(
        orgId,
        integrationId,
        forceRefresh
      );
      if (!provider.postInsights) {
        return { metrics: [] };
      }
      try {
        return await provider.postInsights(integration, postId);
      } catch (e) {
        // Retry once with a refreshed token
        if (e instanceof RefreshToken && !forceRefresh) {
          return read(true);
        }
        throw e;
      }
    };

    const reading = read()
      .then(async (insights) => {
        await ioRedis
          .set(
            key,
            JSON.stringify(insights),
            'EX',
            insights.metrics?.length
              ? Number(process.env.ANALYTICS_CACHE_SECONDS) || 21600
              : 600
          )
          .catch((): null => null);
        return insights as PostInsights & { failed?: boolean };
      })
      .catch((e) => {
        console.warn('Post insights unavailable:', {
          integrationId,
          postId,
          error: (e as Error)?.message || e,
        });
        return { metrics: [], failed: true };
      });

    return Promise.race([
      reading,
      timer(20000).then(() => ({ metrics: [], failed: true })),
    ]);
  }

  async getStatistics(orgId: string, id: string) {
    const getPost = await this.getPostsRecursively(id, true, orgId, true);
    const content = getPost.map((p) => p.content);
    const shortLinksTracking = await this._shortLinkService.getStatistics(
      content
    );

    return {
      clicks: shortLinksTracking,
    };
  }

  async mapTypeToPost(
    body: CreatePostDto,
    organization: string,
    replaceDraft: boolean = false
  ): Promise<CreatePostDto> {
    if (!body?.posts?.every((p) => p?.integration?.id)) {
      throw new BadRequestException('All posts must have an integration id');
    }

    const mappedValues = {
      ...body,
      type: replaceDraft ? 'schedule' : body?.type,
      posts: await Promise.all(
        body?.posts?.map(async (post) => {
          const integration = await this._integrationService.getIntegrationById(
            organization,
            post.integration.id
          );

          if (!integration || integration.deletedAt) {
            throw new BadRequestException(
              `Integration with id ${post.integration.id} not found`
            );
          }

          return {
            type: replaceDraft ? 'schedule' : body?.type,
            ...post,
            settings: {
              ...(post.settings || ({} as any)),
              __type: integration.providerIdentifier,
            },
          };
        }) || []
      ),
    };

    const validationPipe = new ValidationPipe({
      skipMissingProperties: false,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    });

    return await validationPipe.transform(mappedValues, {
      type: 'body',
      metatype: CreatePostDto,
    });
  }

  async getPostsRecursively(
    id: string,
    includeIntegration = false,
    orgId?: string,
    isFirst?: boolean
  ): Promise<PostWithConditionals[]> {
    const post = await this._postRepository.getPost(
      id,
      includeIntegration,
      orgId,
      isFirst
    );

    if (!post) {
      return [];
    }

    return [
      post!,
      ...(post?.childrenPost?.length
        ? await this.getPostsRecursively(
            post?.childrenPost?.[0]?.id,
            false,
            orgId,
            false
          )
        : []),
    ];
  }

  async getPosts(orgId: string, query: GetPostsDto) {
    return this._postRepository.getPosts(orgId, query);
  }

  // Tidlly: a failed post whose provider has a guide for its error gets that
  // guide's code (postErrorCode), so the app can show a button that opens it.
  // Only the app's calendar reads it; the public API keeps the fixed codes.
  async getPostsMinified(orgId: string, query: GetPostsDto) {
    const posts = await this._postRepository.getPosts(orgId, query);
    return minifyPosts({
      posts: posts.map((post) =>
        post.errorCode || !post.error
          ? post
          : {
              ...post,
              errorCode:
                this._integrationManager
                  .getSocialIntegration(post.integration?.providerIdentifier)
                  ?.postErrorCode?.(post.error) || null,
            }
      ),
    });
  }

  async getPostsList(orgId: string, query: GetPostsListDto) {
    return minifyPostsList(
      await this._postRepository.getPostsList(orgId, query)
    );
  }

  // Tidlly analytics: what the organisation published between `from` and
  // `to` (the client's local day boundaries) and how many posts the same
  // length of time before had, so the page can show "posts published" with a
  // delta even for networks whose API has no analytics. `published` carries
  // each post's date and channel for the per-day and per-network counts,
  // `posts` the newest few with their text and live link.
  async getPublishedPostsSummary(orgId: string, query: GetPublishedPostsDto) {
    const from = dayjs.utc(query.from);
    const to = dayjs.utc(query.to);
    if (!from.isBefore(to) || to.diff(from, 'day') > PUBLISHED_MAX_DAYS) {
      throw new BadRequestException(
        `from must be before to, at most ${PUBLISHED_MAX_DAYS} days apart`
      );
    }
    const previousFrom = from.subtract(to.diff(from), 'millisecond');

    const [published, posts, total, previous] = await Promise.all([
      this._postRepository.getPublishedPostDates(
        orgId,
        from.toDate(),
        to.toDate(),
        PUBLISHED_DATES_LIMIT,
        query.integration
      ),
      this._postRepository.getPublishedPosts(
        orgId,
        from.toDate(),
        to.toDate(),
        PUBLISHED_POSTS_LIMIT,
        query.integration
      ),
      this._postRepository.countPublishedPosts(
        orgId,
        from.toDate(),
        to.toDate(),
        query.integration
      ),
      this._postRepository.countPublishedPosts(
        orgId,
        previousFrom.toDate(),
        from.toDate(),
        query.integration
      ),
    ]);

    return {
      total,
      previous,
      published,
      posts: posts.map(({ content, ...post }) => ({
        ...post,
        excerpt: postContentPlainText(content).trim().slice(0, 280),
      })),
    };
  }

  async updateMedia(id: string, imagesList: any[], convertToJPEG = false) {
    try {
      let imageUpdateNeeded = false;
      const getImageList = await Promise.all(
        (
          await Promise.all(
            (imagesList || []).map(async (p: any) => {
              if (!p.id) {
                return p;
              }

              if (!p.path) {
                imageUpdateNeeded = true;
                return this._mediaService.getMediaById(p.id);
              }

              // the normalizer may have replaced the file after the post was
              // composed; a record still processing publishes the original
              const fresh = await this._mediaService.getMediaById(p.id);
              if (fresh?.status === 'ready' && fresh.path !== p.path) {
                imageUpdateNeeded = true;
                return { ...p, name: fresh.name, path: fresh.path };
              }

              return p;
            })
          )
        )
          .filter((m) => this.isAllowedMediaPath(m?.path))
          .map((m) => {
            return {
              ...m,
              url:
                m.path.indexOf('http') === -1
                  ? process.env.FRONTEND_URL +
                    '/' +
                    process.env.NEXT_PUBLIC_UPLOAD_STATIC_DIRECTORY +
                    m.path
                  : m.path,
              type: 'image',
              path:
                m.path.indexOf('http') === -1
                  ? process.env.UPLOAD_DIRECTORY + m.path
                  : m.path,
            };
          })
          .map(async (m) => {
            if (!convertToJPEG) {
              return m;
            }

            if (hasExtension(m.path, 'png')) {
              imageUpdateNeeded = true;
              // the media url is user-influenced, so it goes through the same
              // SSRF-safe client as the providers' media reads
              const response = await getSsrfSafeAxios().get(m.url, {
                responseType: 'arraybuffer',
              });

              const imageBuffer = Buffer.from(response.data);

              // Use sharp to get the metadata of the image
              const buffer = await sharp(imageBuffer)
                .jpeg({ quality: 100 })
                .toBuffer();

              const { path, originalname } = await this.storage.uploadFile({
                buffer,
                mimetype: 'image/jpeg',
                size: buffer.length,
                path: '',
                fieldname: '',
                destination: '',
                stream: new Readable(),
                filename: '',
                originalname: '',
                encoding: '',
              });

              return {
                ...m,
                name: originalname,
                url:
                  path.indexOf('http') === -1
                    ? process.env.FRONTEND_URL +
                      '/' +
                      process.env.NEXT_PUBLIC_UPLOAD_STATIC_DIRECTORY +
                      path
                    : path,
                type: 'image',
                path:
                  path.indexOf('http') === -1
                    ? process.env.UPLOAD_DIRECTORY + path
                    : path,
              };
            }

            return m;
          })
      );

      if (imageUpdateNeeded) {
        await this._postRepository.updateImages(
          id,
          JSON.stringify(getImageList)
        );
      }

      return getImageList;
    } catch (err: any) {
      return (imagesList || []).filter((m) =>
        this.isAllowedMediaPath(m?.path)
      );
    }
  }

  // a media path that isn't a remote url is read straight from the worker's
  // disk, so it has to resolve inside UPLOAD_DIRECTORY
  private isAllowedMediaPath(path: unknown) {
    if (typeof path !== 'string' || /^https?:\/\//.test(path)) {
      return true;
    }

    // containing "http" anywhere skips the UPLOAD_DIRECTORY prefix, and the
    // providers would then read it relative to the working directory
    if (path.indexOf('http') > -1) {
      return false;
    }

    const base = resolve(String(process.env.UPLOAD_DIRECTORY));
    const filePath = resolve(process.env.UPLOAD_DIRECTORY + path);
    return filePath.startsWith(base + sep);
  }

  async getPostGroupDebugExport(orgId: string, group: string) {
    const loadAll = await this._postRepository.getPostsByGroup(orgId, group);
    const errors = await this._postRepository.getErrorsByPostIds(
      loadAll.map((p) => p.id)
    );
    const posts = this.arrangePostsByGroup(loadAll, undefined);
    const rootPost = posts[0] as any;

    return {
      type: 'draft' as const,
      shortLink: false,
      date: rootPost.publishDate.toISOString(),
      tags:
        rootPost.tags?.map((t: any) => ({
          value: t.tag.id,
          label: t.tag.name,
        })) || [],
      posts: [
        {
          integration: { id: 'REPLACE_WITH_LOCAL_INTEGRATION_ID' },
          group: rootPost.group,
          settings: JSON.parse(rootPost.settings || '{}'),
          value: posts.map((post) => ({
            content: post.content,
            image: JSON.parse(post.image || '[]'),
            delay: post.delay || 0,
          })),
        },
      ],
      _debug: {
        providerIdentifier: rootPost.integration?.providerIdentifier,
        providerName: rootPost.integration?.name,
        state: rootPost.state,
        error: rootPost.error,
        errors: errors.map((e) => ({
          message: e.message,
          platform: e.platform,
          body: e.body,
          createdAt: e.createdAt,
        })),
        originalGroup: group,
        originalPublishDate: rootPost.publishDate,
        exportedAt: new Date().toISOString(),
      },
    };
  }

  async getPostsByGroup(orgId: string, group: string) {
    const loadAll = await this._postRepository.getPostsByGroup(orgId, group);
    const posts = this.arrangePostsByGroup(loadAll, undefined);
    if (!posts.length) {
      throw new NotFoundException('Post not found');
    }

    const batch = posts[0].batchId
      ? await this._postRepository.getPostsByBatch(
          orgId,
          posts[0].batchId,
          group
        )
      : [];

    // the other channels the post was created with, the editor holds one
    // post per channel, and a channel that repeats differently is its own post
    const siblings = uniqBy(
      Object.values(groupBy(batch, (post) => post.group))
        .map((batchPosts) => this.arrangePostsByGroup(batchPosts, undefined))
        .filter(
          (batchPosts) =>
            batchPosts.length &&
            batchPosts[0].integrationId !== posts[0].integrationId &&
            batchPosts[0].intervalInDays === posts[0].intervalInDays
        ),
      (batchPosts) => batchPosts[0].integrationId
    );

    return {
      ...(await this.groupForEditor(posts)),
      siblings: await Promise.all(
        siblings.map((batchPosts) => this.groupForEditor(batchPosts))
      ),
    };
  }

  // the post as the editor loads it, its channel without the tokens
  private async groupForEditor(
    posts: PostWithConditionals[],
    convertToJPEG = false
  ) {
    return {
      group: posts?.[0]?.group,
      posts: await Promise.all(
        (posts || []).map(async ({ integration, ...post }) => ({
          ...post,
          ...(integration
            ? {
                integration: {
                  id: integration.id,
                  name: integration.name,
                  picture: integration.picture,
                  providerIdentifier: integration.providerIdentifier,
                  profile: integration.profile,
                },
              }
            : {}),
          image: await this.updateMedia(
            post.id,
            JSON.parse(post.image || '[]'),
            convertToJPEG
          ),
        }))
      ),
      integrationPicture: posts[0]?.integration?.picture,
      integration: posts[0].integrationId,
      settings: JSON.parse(posts[0].settings || '{}'),
    };
  }

  arrangePostsByGroup(all: any, parent?: string): PostWithConditionals[] {
    const findAll = all
      .filter((p: any) =>
        !parent ? !p.parentPostId : p.parentPostId === parent
      )
      .map(({ integration, ...all }: any) => ({
        ...all,
        ...(!parent ? { integration } : {}),
      }));

    return [
      ...findAll,
      ...(findAll.length
        ? findAll.flatMap((p: any) => this.arrangePostsByGroup(all, p.id))
        : []),
    ];
  }

  async getPost(orgId: string, id: string, convertToJPEG = false) {
    const posts = await this.getPostsRecursively(id, true, orgId, true);
    if (!posts?.[0]) {
      throw new NotFoundException('Post not found');
    }

    return this.groupForEditor(posts, convertToJPEG);
  }

  // The streak popover asks for a year; never read more than 13 months
  async getPublishedDates(orgId: string, query: GetPostsDto) {
    const earliest = dayjs.utc(query.endDate).subtract(13, 'month');
    const list = await this._postRepository.getPublishedDates(orgId, {
      ...query,
      startDate: dayjs.utc(query.startDate).isBefore(earliest)
        ? earliest.format()
        : query.startDate,
    });
    return list.map((p) => p.publishDate);
  }

  async getOldPosts(orgId: string, date: string) {
    return this._postRepository.getOldPosts(orgId, date);
  }

  public async updateTags(orgId: string, post: Post[]): Promise<Post[]> {
    const plainText = JSON.stringify(post);
    const extract = Array.from(
      plainText.match(/\(post:[a-zA-Z0-9-_]+\)/g) || []
    );
    if (!extract.length) {
      return post;
    }

    const ids = (extract || []).map((e) =>
      e.replace('(post:', '').replace(')', '')
    );
    const urls = await this._postRepository.getPostUrls(orgId, ids);
    const replaceTags = (text: string, escape = (url: string) => url) =>
      ids.reduce((acc, value) => {
        const findUrl = urls?.find?.((u) => u.id === value)?.releaseURL || '';
        return acc.replace(new RegExp(`\\(post:${value}\\)`, 'g'), () =>
          escape(findUrl.split(',')[0])
        );
      }, text);

    // the release url is whatever the platform answered, so it only goes where
    // a tag is written, the content and the settings (escaped for their json),
    // and never into the media list, which was validated before this runs
    return post.map((p) => ({
      ...p,
      content: p.content && replaceTags(p.content),
      settings:
        p.settings &&
        replaceTags(p.settings, (url) => JSON.stringify(url).slice(1, -1)),
    }));
  }

  public async checkInternalPlug(
    integration: Integration,
    orgId: string,
    id: string,
    settings: any
  ) {
    const plugs = Object.entries(settings).filter(([key]) => {
      return key.indexOf('plug-') > -1;
    });

    if (plugs.length === 0) {
      return [];
    }

    const parsePlugs = plugs.reduce((all, [key, value]) => {
      const [_, name, identifier] = key.split('--');
      all[name] = all[name] || { name };
      all[name][identifier] = value;
      return all;
    }, {} as any);

    const list: {
      name: string;
      integrations: { id: string }[];
      delay: string;
      active: boolean;
    }[] = Object.values(parsePlugs);

    return (list || []).flatMap((trigger) => {
      return (trigger?.integrations || []).flatMap((int) => ({
        type: 'internal-plug',
        post: id,
        originalIntegration: integration.id,
        integration: int.id,
        plugName: trigger.name,
        orgId: orgId,
        delay: +trigger.delay,
        information: trigger,
      }));
    });
  }

  public async checkPlugs(
    orgId: string,
    providerName: string,
    integrationId: string
  ) {
    const loadAllPlugs = this._integrationManager.getAllPlugs();
    const getPlugs = await this._integrationService.getPlugs(
      orgId,
      integrationId
    );

    const currentPlug = loadAllPlugs.find((p) => p.identifier === providerName);

    return getPlugs
      .filter((plug) => {
        return currentPlug?.plugs?.some(
          (p: any) => p.methodName === plug.plugFunction
        );
      })
      .map((plug) => {
        const runPlug = currentPlug?.plugs?.find(
          (p: any) => p.methodName === plug.plugFunction
        )!;
        return {
          type: 'global',
          plugId: plug.id,
          delay: runPlug.runEveryMilliseconds,
          totalRuns: runPlug.totalRuns,
        };
      });
  }

  // `unpublish` is only set by the explicit "delete this post" endpoints:
  // removing a whole channel also deletes its posts here, and that must not
  // take the published content down from the platform.
  async deletePost(orgId: string, group: string, unpublish = false) {
    if (unpublish) {
      await this.unpublishGroup(orgId, group);
    }

    const post = await this._postRepository.deletePost(orgId, group);

    if (post?.id) {
      try {
        const workflows = this._temporalService.client
          .getRawClient()
          ?.workflow.list({
            query: `postId="${post.id}" AND ExecutionStatus="Running"`,
          });

        for await (const executionInfo of workflows) {
          try {
            const workflow =
              await this._temporalService.client.getWorkflowHandle(
                executionInfo.workflowId
              );
            if (
              workflow &&
              (await workflow.describe()).status.name !== 'TERMINATED'
            ) {
              await workflow.terminate();
            }
          } catch (err) {}
        }
      } catch (err) {}

      return { id: post.id };
    }

    return { error: true };
  }

  // Best effort: asks each provider that supports it to remove the published
  // post. A failure never blocks deleting the post here; a rejected token
  // flags the channel for reconnection like a failed publish does.
  private async unpublishGroup(orgId: string, group: string) {
    const posts = await this._postRepository.getPostsByGroup(orgId, group);

    for (const post of posts) {
      if (
        post.state !== 'PUBLISHED' ||
        !post.releaseId ||
        !post.integration ||
        post.integration.deletedAt
      ) {
        continue;
      }

      const provider = this._integrationManager.getSocialIntegration(
        post.integration.providerIdentifier
      );
      if (!provider?.deletePost) {
        continue;
      }

      try {
        await provider.deletePost(
          post.integration.token,
          post.integration,
          post.releaseId,
          post.id
        );
      } catch (err) {
        console.log(
          `Could not unpublish post ${post.id} from ${post.integration.providerIdentifier}`,
          err instanceof Error ? err.message : err
        );
        if (err instanceof RefreshToken) {
          await this._integrationService
            .refreshNeeded(orgId, post.integration.id)
            .catch(() => {});
        }
      }
    }
  }

  // Posts (one per channel) the workspace may still schedule this month under
  // its plan's posts a month (Infinity: no limit)
  async postsLeftThisMonth(orgId: string) {
    const window = await this._subscriptionService.postsWindow(orgId);
    if (!window) {
      return Infinity;
    }
    return Math.max(
      0,
      window.limit -
        (await this._postRepository.countPostsFromDay(orgId, window.from))
    );
  }

  // Refuses (402, the posts-a-month paywall) when saving these posts would
  // take the workspace past its plan's posts a month. Only posts that start
  // counting do: new ones and drafts being scheduled. A draft, a settings
  // update and a re-save of a scheduled or published post never count, so
  // they still work at the limit. `exempt`: a super admin acting as themselves.
  async assertPostsLeft(orgId: string, body: CreatePostDto, exempt = false) {
    if (exempt || (body.type !== 'schedule' && body.type !== 'now')) {
      return;
    }
    const left = await this.postsLeftThisMonth(orgId);
    if (left === Infinity) {
      return;
    }
    const ids = body.posts
      .map((p) => p.value?.[0]?.id)
      .filter((id): id is string => !!id);
    const counted = new Set(
      ids.length
        ? (await this._postRepository.getCountedPosts(orgId, ids)).map(
            (p) => p.id
          )
        : []
    );
    const adding = body.posts.filter(
      (p) => !counted.has(p.value?.[0]?.id as string)
    ).length;
    if (adding > left) {
      throw new SubscriptionException({
        action: AuthorizationActions.Create,
        section: Sections.POSTS_PER_MONTH,
      });
    }
  }

  getPostByForWebhookId(id: string, integrationId: string) {
    return this._postRepository.getPostByForWebhookId(id, integrationId);
  }

  async startWorkflow(
    taskQueue: string,
    postId: string,
    orgId: string,
    state: State
  ) {
    try {
      const workflows = this._temporalService.client
        .getRawClient()
        ?.workflow.list({
          query: `postId="${postId}" AND ExecutionStatus="Running"`,
        });

      for await (const executionInfo of workflows) {
        try {
          const workflow = await this._temporalService.client.getWorkflowHandle(
            executionInfo.workflowId
          );
          if (
            workflow &&
            (await workflow.describe()).status.name !== 'TERMINATED'
          ) {
            await workflow.terminate();
          }
        } catch (err) {}
      }
    } catch (err) {}

    if (state === 'DRAFT') {
      return;
    }

    try {
      await this._temporalService.client
        .getRawClient()
        ?.workflow.start('postWorkflowV113', {
          workflowId: `post_${postId}`,
          taskQueue: 'main',
          workflowIdConflictPolicy: 'TERMINATE_EXISTING',
          args: [
            {
              taskQueue: taskQueue,
              postId: postId,
              organizationId: orgId,
            },
          ],
          typedSearchAttributes: new TypedSearchAttributes([
            {
              key: postIdSearchParam,
              value: postId,
            },
            {
              key: organizationId,
              value: orgId,
            },
          ]),
        });
    } catch (err) {}
  }

  /**
   * Server-side validation that used to live on the client (`checkValidity` +
   * the manage modal loop). Runs the provider's settings DTO validation, the
   * provider `checkValidity` (media rules) and the empty-content / too-long
   * character checks. Returns one result per post so the frontend can show the
   * same toasts it did before — and so `/posts` can refuse to create invalid
   * posts.
   */
  async validatePosts(
    orgId: string,
    posts: Array<{
      integration: { id: string };
      value: Array<{
        content?: string;
        image?: Array<{ path: string; thumbnail?: string }>;
      }>;
      settings?: any;
    }>
  ) {
    return Promise.all(
      (posts || []).map(async (post) => {
        const integration = await this._integrationService.getIntegrationById(
          orgId,
          post?.integration?.id
        );

        if (!integration || integration.deletedAt) {
          throw new BadRequestException(
            `Integration with id ${post?.integration?.id} not found`
          );
        }

        const provider = this._integrationManager.getSocialIntegration(
          integration.providerIdentifier
        );

        let additionalSettings: any[] = [];
        try {
          additionalSettings = JSON.parse(
            integration.additionalSettings || '[]'
          );
        } catch {
          additionalSettings = [];
        }

        const settings = post.settings || {};
        const media = (post.value || []).map((p) => p.image || []);

        // Settings DTO validation — mirrors the client `form.trigger()`.
        let valid = true;
        let settingsError = '';
        if (provider?.dto) {
          const instance = plainToInstance(provider.dto, settings, {
            enableImplicitConversion: false,
          });
          const validationErrors = await validate(instance as object, {
            skipMissingProperties: false,
          });
          settingsError = this.firstValidationError(validationErrors);
          valid = validationErrors.length === 0;
        }

        // Provider-specific media validation (the old client `checkValidity`).
        let errors: string | true = true;
        try {
          errors = await provider.checkValidity(
            media,
            settings,
            additionalSettings
          );
        } catch (err: any) {
          errors = err?.message || 'Invalid media';
        }

        const maximumCharacters = provider.maxLength(
          additionalSettings,
          settings
        );

        const emptyContent = (post.value || []).some((a) => {
          const strip = stripHtmlValidation('normal', a.content || '', true);
          const length = countLength(integration.providerIdentifier, strip);
          return length === 0 && (a.image || []).length === 0;
        });

        const tooLong = (post.value || []).some((a) => {
          const strip = stripHtmlValidation('normal', a.content || '', true);
          const counted = countLength(integration.providerIdentifier, strip);
          return counted > (maximumCharacters || 1000000);
        });

        return {
          id: integration.id,
          identifier: integration.providerIdentifier,
          name: integration.name,
          valid,
          settingsError,
          errors,
          emptyContent,
          tooLong,
          maximumCharacters,
        };
      })
    );
  }

  /** Returns the first class-validator message (incl. nested children), or ''. */
  private firstValidationError(errors: any[]): string {
    for (const e of errors || []) {
      if (e?.constraints) {
        return Object.values(e.constraints as Record<string, string>)[0] || '';
      }
      const child = e?.children?.length
        ? this.firstValidationError(e.children)
        : '';
      if (child) {
        return child;
      }
    }
    return '';
  }

  // A schedule-type save targeting an already-PUBLISHED post republishes it to
  // the platform: require the explicit `republish` opt-in instead. The message
  // doubles as the confirmation dialog for API/MCP automation.
  private guardAgainstRepublish(
    post: {
      state: State;
      publishDate: Date;
      integration?: { providerIdentifier: string };
    } | null,
    source: 'createPost' | 'changeDate'
  ) {
    if (post?.state !== 'PUBLISHED') {
      return;
    }

    const howToUpdate =
      source === 'createPost' ? `use type 'update'` : `use action 'update'`;

    throw new BadRequestException(
      `This post was already published on ${dayjs
        .utc(post.publishDate)
        .format(
          'YYYY-MM-DD HH:mm'
        )} UTC. Saving it this way would publish it again to ${
        post.integration?.providerIdentifier || 'the channel'
      }. To edit without republishing, ${howToUpdate}. To intentionally publish again, pass republish: true.`
    );
  }

  async createPost(
    orgId: string,
    body: CreatePostDto,
    creationMethod: CreationMethod,
    keepGroup = false
  ): Promise<any[]> {
    const postList = [];
    const batchId = uuidv4();
    for (const post of body.posts) {
      // the posts to update can't belong to another organization, an id that
      // doesn't exist yet is a new post (the editor makes one for every post)
      const postIds = [
        ...new Set((post.value || []).map((p) => p.id).filter(Boolean)),
      ];
      if (
        postIds.length &&
        (await this._postRepository.countPostsOfOtherOrganizations(
          orgId,
          postIds
        ))
      ) {
        throw new NotFoundException('Post not found');
      }
      if (
        (body.type === 'schedule' || body.type === 'now') &&
        !body.republish &&
        post.value?.[0]?.id
      ) {
        this.guardAgainstRepublish(
          await this._postRepository.getPostById(post.value[0].id, orgId),
          'createPost'
        );
      }
      const provider = this._integrationManager.getSocialIntegration(
        (post.settings as any)?.__type
      );
      const removeLinks = !!provider?.stripLinks?.(post.settings);

      const messages = (post.value || []).map((p) => p.content);
      // No point shortlinking links on platforms that strip them out anyway
      const updateContent =
        !body.shortLink || removeLinks
          ? messages
          : await this._shortLinkService.convertTextToShortLinks(
              orgId,
              messages
            );

      post.value = (post.value || []).map((p, i) => ({
        ...p,
        content: removeLinks ? stripLinks(updateContent[i]) : updateContent[i],
      }));

      const { posts } = await this._postRepository.createOrUpdatePost(
        body.type,
        orgId,
        body.type === 'now'
          ? dayjs().format('YYYY-MM-DDTHH:mm:00')
          : post.date || body.date,
        post,
        body.tags,
        creationMethod,
        body.inter,
        keepGroup,
        batchId
      );

      if (!posts?.length) {
        return [] as any[];
      }

      const existingIds = (post.value || []).map((p) => p.id).filter(Boolean);
      await this.detachStaleAnchors(
        posts.filter((p) => existingIds.includes(p.id))
      );

      if (body.type !== 'update') {
        this.startWorkflow(
          post.settings.__type.split('-')[0].toLowerCase(),
          posts[0].id,
          orgId,
          posts[0].state
        ).catch((err) => {});
      }

      Sentry.metrics.count('post_created', 1);
      postList.push({
        postId: posts[0].id,
        integration: post.integration.id,
      });
    }

    return postList;
  }

  // Update ONLY the provider settings of a not-yet-published post (scheduled or
  // draft). The passed keys are merged into the existing settings; content and
  // publish date stay as they are, so the running publish workflow is left
  // untouched (type "update"). Shared by the agent/MCP tool and the public API
  // PUT /posts/:id/settings so both go through one path.
  async updatePostSettings(
    orgId: string,
    postId: string,
    settings: Record<string, any>,
    creationMethod: CreationMethod
  ): Promise<{ postId: string; publishDate: string }> {
    // Ordered as post -> comments, root includes integration and tags.
    const ordered = await this.getPostsRecursively(postId, true, orgId, true);

    const [root] = ordered;
    if (!root) {
      throw new NotFoundException('Post not found');
    }

    if (root.parentPostId) {
      throw new BadRequestException(
        'This id belongs to a comment, pass the id of the main post'
      );
    }

    if (root.state !== 'QUEUE' && root.state !== 'DRAFT') {
      throw new BadRequestException(
        'Only scheduled posts that were not published yet (or drafts) can be updated'
      );
    }

    if (
      root.state === 'QUEUE' &&
      dayjs.utc(root.publishDate).isBefore(dayjs.utc())
    ) {
      throw new BadRequestException(
        'The publish time of this post already passed, it cannot be updated'
      );
    }

    const integration = (root as any).integration;

    let existingSettings: Record<string, any>;
    try {
      existingSettings = JSON.parse(root.settings || '{}');
    } catch (err) {
      existingSettings = {};
    }

    // Merge: only the passed keys change, everything else stays.
    const mergedSettings = {
      ...existingSettings,
      ...(settings || {}),
      __type: integration.providerIdentifier,
    };

    // Keep the existing content/ids so the posts are updated in place (the
    // workflow identity is preserved) - only the settings differ.
    const value = ordered.map((p) => {
      let image = [];
      try {
        image = JSON.parse(p.image || '[]');
      } catch (err) {}
      return {
        id: p.id,
        content: p.content,
        delay: p.delay || 0,
        image,
      };
    });

    // Same server-side validation as the dashboard / public create route.
    const [validation] = await this.validatePosts(orgId, [
      {
        integration: { id: integration.id },
        settings: mergedSettings,
        value: value.map((p) => ({ content: p.content, image: p.image })),
      },
    ]);

    if (validation.emptyContent) {
      throw new BadRequestException(
        `${validation.name}: Your post should have at least one character or one image.`
      );
    }

    if (root.state !== 'DRAFT') {
      if (!validation.valid) {
        throw new BadRequestException(
          `${validation.name}: ${
            validation.settingsError || 'Please fix your settings'
          }`
        );
      }

      if (validation.errors !== true) {
        throw new BadRequestException(
          `${validation.name}: ${validation.errors}`
        );
      }

      if (validation.tooLong) {
        throw new BadRequestException(
          `${validation.name}: The maximum characters is ${validation.maximumCharacters}`
        );
      }
    }

    const date = dayjs.utc(root.publishDate).format('YYYY-MM-DDTHH:mm:ss');

    const [output] = await this.createPost(
      orgId,
      {
        date,
        // Settings-only update: keep the current state and leave the running
        // publish workflow alone.
        type: 'update',
        shortLink: false,
        tags: ((root as any).tags || []).map((t: any) => ({
          value: t.tag.name,
          label: t.tag.name,
        })),
        posts: [
          {
            integration,
            group: root.group,
            settings: mergedSettings,
            value,
          },
        ],
      } as any,
      creationMethod,
      // Keep the group stable: a client may have the calendar open while the
      // settings are updated out of band, and the calendar links posts by group.
      true
    );

    if (!output) {
      throw new BadRequestException('Failed to update the post');
    }

    return {
      postId: output.postId,
      publishDate: date,
    };
  }

  async separatePosts(content: string, len: number) {
    return this._openaiService.separatePosts(content, len);
  }

  async changeState(id: string, state: State, err?: any, body?: any) {
    return this._postRepository.changeState(id, state, err, body);
  }

  async changePostStatus(
    orgId: string,
    id: string,
    status: 'draft' | 'schedule',
    republish = false
  ) {
    const getPostById = await this._postRepository.getPostById(id, orgId);
    if (!getPostById) {
      throw new BadRequestException('Post not found');
    }

    // A published post that was moved back to draft keeps its release (some
    // networks give no URL): scheduling it would publish it again too. A queued
    // post is already set to publish.
    const published =
      getPostById.state === 'PUBLISHED' ||
      (getPostById.state !== 'QUEUE' &&
        !!(getPostById.releaseId || getPostById.releaseURL));

    if (status === 'schedule' && published && !republish) {
      throw new BadRequestException(
        `This post was already published. Scheduling it would publish it again to ${
          getPostById.integration?.providerIdentifier || 'the channel'
        }. To intentionally publish again, pass republish: true.`
      );
    }

    const state: State = status === 'draft' ? 'DRAFT' : 'QUEUE';
    if (status === 'schedule' && published) {
      // same date, but the old release is cleared like in a reschedule
      await this._postRepository.changeDate(
        orgId,
        id,
        getPostById.publishDate.toISOString(),
        false
      );
    } else {
      await this._postRepository.changeState(id, state);
    }

    try {
      await this.startWorkflow(
        getPostById.integration.providerIdentifier.split('-')[0].toLowerCase(),
        getPostById.id,
        orgId,
        state
      );
    } catch (err) {}

    return { id, state };
  }

  async changeDate(
    orgId: string,
    id: string,
    date: string,
    action: 'schedule' | 'update' = 'schedule',
    republish = false
  ) {
    const getPostById = await this._postRepository.getPostById(id, orgId);
    const queued = getPostById.state === 'QUEUE';

    if (queued && action !== 'schedule' && dayjs(date).isBefore(dayjs())) {
      throw new BadRequestException(
        'A scheduled post cannot be moved to a date that already passed'
      );
    }

    if (action === 'schedule' && !republish) {
      this.guardAgainstRepublish(getPostById, 'changeDate');
    }

    // schedule: Set status to QUEUE and change date (reschedule the post)
    // update: Just change the date without changing the status
    const newDate = await this._postRepository.changeDate(
      orgId,
      id,
      date,
      getPostById.state === 'DRAFT',
      action
    );

    // A scheduled post always waits for its new date
    if (action === 'schedule' || queued) {
      try {
        await this.startWorkflow(
          getPostById.integration.providerIdentifier
            .split('-')[0]
            .toLowerCase(),
          getPostById.id,
          orgId,
          getPostById.state === 'DRAFT' ? 'DRAFT' : 'QUEUE'
        );
      } catch (err) {}
    }

    return newDate;
  }

  async generatePostsDraft(orgId: string, body: CreateGeneratedPostsDto) {
    const getAllIntegrations = (
      await this._integrationService.getIntegrationsList(orgId)
    ).filter((f) => !f.disabled && f.providerIdentifier !== 'reddit');

    // const posts = chunk(body.posts, getAllIntegrations.length);
    const allDates = dayjs()
      .isoWeek(body.week)
      .year(body.year)
      .startOf('isoWeek');

    const dates = [...new Array(7)].map((_, i) => {
      return allDates.add(i, 'day').format('YYYY-MM-DD');
    });

    const findTime = (): string => {
      const totalMinutes = Math.floor(Math.random() * 144) * 10;

      // Convert total minutes to hours and minutes
      const hours = Math.floor(totalMinutes / 60);
      const minutes = totalMinutes % 60;

      // Format hours and minutes to always be two digits
      const formattedHours = hours.toString().padStart(2, '0');
      const formattedMinutes = minutes.toString().padStart(2, '0');
      const randomDate =
        shuffle(dates)[0] + 'T' + `${formattedHours}:${formattedMinutes}:00`;

      if (dayjs(randomDate).isBefore(dayjs())) {
        return findTime();
      }

      return randomDate;
    };

    for (const integration of getAllIntegrations) {
      for (const toPost of body.posts) {
        const group = makeId(10);
        const randomDate = findTime();

        await this.createPost(
          orgId,
          {
            type: 'draft',
            date: randomDate,
            order: '',
            shortLink: false,
            tags: [],
            posts: [
              {
                group,
                integration: {
                  id: integration.id,
                },
                settings: {
                  __type: integration.providerIdentifier as any,
                  title: '',
                  tags: [],
                  subreddit: [],
                },
                value: [
                  ...toPost.list.map((l) => ({
                    id: '',
                    content: l.post,
                    delay: 0,
                    image: [],
                  })),
                  {
                    id: '',
                    delay: 0,
                    content: `Check out the full story here:\n${
                      body.postId || body.url
                    }`,
                    image: [],
                  },
                ],
              },
            ],
          },
          'WEB'
        );
      }
    }
  }

  findAllExistingCategories() {
    return this._postRepository.findAllExistingCategories();
  }

  findAllExistingTopicsOfCategory(category: string) {
    return this._postRepository.findAllExistingTopicsOfCategory(category);
  }

  findPopularPosts(category: string, topic?: string) {
    return this._postRepository.findPopularPosts(category, topic);
  }

  async findFreeDateTime(orgId: string, integrationId?: string) {
    const findTimes = await this._integrationService.findFreeDateTime(
      orgId,
      integrationId
    );
    return this.findFreeDateTimeRecursive(
      orgId,
      findTimes.length ? findTimes : [120, 400, 700],
      dayjs.utc().startOf('day'),
      0
    );
  }

  async createPopularPosts(post: {
    category: string;
    topic: string;
    content: string;
    hook: string;
  }) {
    return this._postRepository.createPopularPosts(post);
  }

  private async findFreeDateTimeRecursive(
    orgId: string,
    times: number[],
    date: dayjs.Dayjs,
    daysChecked: number
  ): Promise<string> {
    // stop searching after a year so an empty times list can never recurse forever
    if (daysChecked > 365) {
      return date
        .clone()
        .add(times[0] || 0, 'minutes')
        .format('YYYY-MM-DDTHH:mm:00');
    }

    const list = await this._postRepository.getPostsCountsByDates(
      orgId,
      times,
      date
    );

    if (!list.length) {
      return this.findFreeDateTimeRecursive(
        orgId,
        times,
        date.add(1, 'day'),
        daysChecked + 1
      );
    }

    const num = list.reduce<null | number>((prev, curr) => {
      if (prev === null || prev > curr) {
        return curr;
      }
      return prev;
    }, null) as number;

    return date.clone().add(num, 'minutes').format('YYYY-MM-DDTHH:mm:00');
  }

  async getComments(previewId: string) {
    const posts = await this.getPostsRecursively(previewId, false);
    const comments = await this._postRepository.getCommentsForPosts(
      posts.map((p) => p.id)
    );

    return comments.map((comment) => ({
      id: comment.id,
      postId: comment.postId,
      parentId: comment.parentId,
      content: comment.content,
      anchorStart: comment.anchorStart,
      anchorEnd: comment.anchorEnd,
      anchorQuote: comment.anchorQuote,
      resolvedAt: comment.resolvedAt,
      createdAt: comment.createdAt,
      name: comment.userId
        ? [comment.user?.name, comment.user?.lastName]
            .filter(Boolean)
            .join(' ')
            .trim() || null
        : comment.displayName,
    }));
  }

  async createPublicComment(
    previewId: string,
    body: CreatePublicCommentDto,
    userId: string | null,
    ip: string,
    orgId?: string
  ) {
    const posts = await this.getPostsRecursively(previewId, false, orgId);
    if (!posts.length) {
      throw new NotFoundException('Post not found');
    }

    let post = body.postId ? posts.find((p) => p.id === body.postId) : posts[0];
    if (!post) {
      throw new BadRequestException('Post does not belong to this preview');
    }

    if (!userId) {
      if (!body.displayName?.trim()) {
        throw new BadRequestException('Name is required');
      }
      await this.verifyRecaptcha(body.recaptchaToken, ip);
    }

    const hasStart = typeof body.anchorStart === 'number';
    const hasEnd = typeof body.anchorEnd === 'number';
    if (hasStart !== hasEnd) {
      throw new BadRequestException('Both anchor offsets are required');
    }

    if (body.parentId) {
      const parent = await this._postRepository.getCommentById(body.parentId);
      if (!parent || !posts.some((p) => p.id === parent.postId)) {
        throw new BadRequestException('Parent comment not found');
      }
      if (parent.parentId) {
        throw new BadRequestException(
          'Replies can only be added to a root comment'
        );
      }
      if (hasStart || body.anchorQuote) {
        throw new BadRequestException('Replies cannot be anchored');
      }
      post = posts.find((p) => p.id === parent.postId)!;
    }

    if (hasStart) {
      const plainText = postContentPlainText(post.content);
      if (
        body.anchorStart! < 0 ||
        body.anchorStart! >= body.anchorEnd! ||
        body.anchorEnd! > plainText.length
      ) {
        throw new BadRequestException('Anchor is out of range');
      }
      if (
        body.anchorQuote !== plainText.slice(body.anchorStart!, body.anchorEnd!)
      ) {
        throw new BadRequestException('Anchor does not match the post text');
      }
    }

    return this._postRepository.createComment(
      post.organizationId,
      userId,
      post.id,
      body.content,
      {
        displayName: userId ? undefined : body.displayName!.trim(),
        parentId: body.parentId,
        anchorStart: hasStart ? body.anchorStart : undefined,
        anchorEnd: hasStart ? body.anchorEnd : undefined,
        anchorQuote: hasStart ? body.anchorQuote : undefined,
      }
    );
  }

  private async verifyRecaptcha(token: string | undefined, ip: string) {
    if (!process.env.RECAPTCHA_SECRET_KEY) {
      return;
    }

    if (!token) {
      throw new BadRequestException('Captcha verification failed');
    }

    const result = await (
      await fetch('https://www.google.com/recaptcha/api/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          secret: process.env.RECAPTCHA_SECRET_KEY,
          response: token,
          remoteip: ip,
        }),
      })
    ).json();

    if (!result?.success) {
      throw new BadRequestException('Captcha verification failed');
    }
  }

  async resolveComment(orgId: string, commentId: string, resolved: boolean) {
    const comment = await this._postRepository.getCommentById(commentId);
    if (!comment || comment.post.organizationId !== orgId) {
      throw new NotFoundException('Comment not found');
    }
    if (comment.parentId) {
      throw new BadRequestException('Only root comments can be resolved');
    }

    return this._postRepository.setCommentResolved(
      commentId,
      resolved ? new Date() : null
    );
  }

  // A comment anchored to a span of text keeps its quote but loses the
  // highlight once the span no longer reads the same on the new content.
  async detachStaleAnchors(posts: { id: string; content: string }[]) {
    for (const post of posts) {
      const anchored = await this._postRepository.getAnchoredCommentsForPost(
        post.id
      );
      if (!anchored.length) {
        continue;
      }

      const plainText = postContentPlainText(post.content);
      const stale = anchored
        .filter(
          (c) => c.anchorQuote !== plainText.slice(c.anchorStart!, c.anchorEnd!)
        )
        .map((c) => c.id);

      if (stale.length) {
        await this._postRepository.detachAnchorsForPost(post.id, stale);
      }
    }
  }

  getTags(orgId: string) {
    return this._postRepository.getTags(orgId);
  }

  createTag(orgId: string, body: CreateTagDto) {
    return this._postRepository.createTag(orgId, body);
  }

  editTag(id: string, orgId: string, body: CreateTagDto) {
    return this._postRepository.editTag(id, orgId, body);
  }

  deleteTag(id: string, orgId: string) {
    return this._postRepository.deleteTag(id, orgId);
  }
}
