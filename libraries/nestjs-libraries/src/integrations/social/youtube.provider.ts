import { brandNameFromEnv } from '@gitroom/nestjs-libraries/database/prisma/tidlly/tidlly.defaults';
import {
  AnalyticsData,
  CHANNEL_POSTS_CAP,
  ChannelPost,
  InsightShare,
  PostInsights,
  AuthTokenDetails,
  PendingCheckResponse,
  PostDetails,
  PostResponse,
  SocialProvider,
} from '@gitroom/nestjs-libraries/integrations/social/social.integrations.interface';
import { Integration } from '@prisma/client';
import { makeSecureId } from '@gitroom/nestjs-libraries/services/make.secure.id';
import { google } from 'googleapis';
import { OAuth2Client } from 'google-auth-library/build/src/auth/oauth2client';
import { YoutubeSettingsDto } from '@gitroom/nestjs-libraries/dtos/posts/providers-settings/youtube.settings.dto';
import {
  BadBody,
  NotEnoughScopes,
  PublishedWithError,
  RefreshToken,
  SocialAbstract,
  ValidityMedia,
  stripQuery,
} from '@gitroom/nestjs-libraries/integrations/social.abstract';
import * as process from 'node:process';
import dayjs from 'dayjs';
import { capitalize } from 'lodash';
import { createReadStream, statSync } from 'fs';
import { getSsrfSafeDispatcher } from '@gitroom/nestjs-libraries/dtos/webhooks/ssrf.safe.dispatcher';
import { setHeartbeatDetails } from '@gitroom/nestjs-libraries/temporal/temporal.heartbeat';
import { Rules } from '@gitroom/nestjs-libraries/chat/rules.description.decorator';
import { DashboardFunction } from '@gitroom/nestjs-libraries/integrations/dashboard.function.decorator';

// YouTube Analytics' traffic source types, as YouTube Studio names them
const YOUTUBE_SOURCES: Record<string, string> = {
  YT_SEARCH: 'YouTube search',
  RELATED_VIDEO: 'Suggested videos',
  SUBSCRIBER: 'Browse features',
  SHORTS: 'Shorts feed',
  SHORTS_CONTENT_LINKS: 'Shorts content links',
  EXT_URL: 'External',
  NO_LINK_OTHER: 'Direct or unknown',
  NO_LINK_EMBEDDED: 'Embedded players',
  PLAYLIST: 'Playlists',
  YT_PLAYLIST_PAGE: 'Playlist pages',
  YT_CHANNEL: 'Channel pages',
  YT_OTHER_PAGE: 'Other YouTube features',
  NOTIFICATION: 'Notifications',
  END_SCREEN: 'End screens',
  ANNOTATION: 'Cards',
  CAMPAIGN_CARD: 'Campaign cards',
  HASHTAGS: 'Hashtag pages',
  SOUND_PAGE: 'Sound pages',
  VIDEO_REMIXES: 'Remixes',
  LIVE_REDIRECT: 'Live redirects',
  PRODUCT_PAGE: 'Product pages',
  ADVERTISING: 'Ads',
  PROMOTED: 'Promoted',
};

// YouTube refuses custom thumbnails (403 forbidden) until the channel is
// phone-verified; postErrorCode points the app's verify guide at this text
const VERIFY_THUMBNAIL_ERROR =
  "Your video was uploaded to YouTube successfully, but we could not set the thumbnail: custom thumbnails require a phone-verified YouTube channel. Verify your channel at youtube.com/verify, and set this video's thumbnail manually in YouTube Studio.";

const clientAndYoutube = () => {
  const client = new google.auth.OAuth2({
    clientId: process.env.YOUTUBE_CLIENT_ID,
    clientSecret: process.env.YOUTUBE_CLIENT_SECRET,
    redirectUri: `${process.env.FRONTEND_URL}/integrations/social/youtube`,
  });

  const youtube = (newClient: OAuth2Client) =>
    google.youtube({
      version: 'v3',
      auth: newClient,
    });

  const youtubeAnalytics = (newClient: OAuth2Client) =>
    google.youtubeAnalytics({
      version: 'v2',
      auth: newClient,
    });

  const oauth2 = (newClient: OAuth2Client) =>
    google.oauth2({
      version: 'v2',
      auth: newClient,
    });

  return { client, youtube, oauth2, youtubeAnalytics };
};

@Rules(
  [
    'YouTube must have on video attachment, it cannot be empty.',
    'If the video was made or altered with AI, ask the user if they want to mark it as AI, and set made_with_ai to true only when they say yes. YouTube asks for it only when the content looks realistic, not for animation or clearly unrealistic content.',
  ].join(' ')
)
export class YoutubeProvider extends SocialAbstract implements SocialProvider {
  override maxConcurrentJob = 200; // YouTube has strict upload quotas
  identifier = 'youtube';
  directory = true;
  name = 'YouTube';
  isBetweenSteps = true;
  // The Analytics API has no lookback limit, so the previous period loads too
  analyticsPreviousPeriod = true;
  dto = YoutubeSettingsDto;
  scopes = [
    'https://www.googleapis.com/auth/userinfo.profile',
    'https://www.googleapis.com/auth/userinfo.email',
    'https://www.googleapis.com/auth/youtube.readonly',
    'https://www.googleapis.com/auth/youtube.upload',
    'https://www.googleapis.com/auth/yt-analytics.readonly',
  ];

  editor = 'normal' as const;
  maxLength() {
    return 5000;
  }

  override async checkValidity(
    items: Array<ValidityMedia[]>
  ): Promise<string | true> {
    const [firstItems] = items ?? [];
    if (items?.[0]?.length !== 1) {
      return 'You need one media';
    }
    if ((firstItems?.[0]?.path?.indexOf?.('mp4') ?? -1) === -1) {
      return 'Item must be a video';
    }
    return true;
  }

  override handleErrors(body: string):
    | {
        type: 'refresh-token' | 'bad-body';
        value: string;
      }
    | undefined {
    if (body.includes('invalidTags')) {
      return {
        type: 'bad-body',
        value: 'The maximum allowed is 500 characters in total.',
      };
    }

    if (body.includes('invalidTitle')) {
      return {
        type: 'bad-body',
        value:
          'We have uploaded your video but we could not set the title. Title is too long.',
      };
    }

    if (body.includes('invalidDescription')) {
      return {
        type: 'bad-body',
        value:
          'Your video description is invalid, it may contain disallowed characters such as < or >.',
      };
    }

    if (body.includes('invalidCategoryId')) {
      return {
        type: 'bad-body',
        value: 'The selected video category is invalid.',
      };
    }

    if (body.includes('invalidPublishAt')) {
      return {
        type: 'bad-body',
        value: 'The scheduled publishing time is invalid.',
      };
    }

    if (body.includes('invalidRecordingDetails')) {
      return {
        type: 'bad-body',
        value: 'The recording details for the video are invalid.',
      };
    }

    if (body.includes('invalidVideoGameRating')) {
      return {
        type: 'bad-body',
        value: 'The video game rating is invalid.',
      };
    }

    if (body.includes('invalidFilename')) {
      return {
        type: 'bad-body',
        value: 'The video file name is invalid.',
      };
    }

    if (body.includes('defaultLanguageNotSet')) {
      return {
        type: 'bad-body',
        value:
          'We could not set the localized video details because no default language is set.',
      };
    }

    if (body.includes('invalidVideoMetadata')) {
      return {
        type: 'bad-body',
        value:
          'Some of the video details are invalid, please review the title, description and tags.',
      };
    }

    if (body.includes('mediaBodyRequired')) {
      return {
        type: 'bad-body',
        value:
          'The video file is missing or could not be read, please re-upload the video.',
      };
    }

    if (body.includes('imageFormatUnsupported')) {
      return {
        type: 'bad-body',
        value:
          'We have uploaded your video but the thumbnail format is not supported, please use JPEG or PNG.',
      };
    }

    if (body.includes('imageTooTall')) {
      return {
        type: 'bad-body',
        value:
          'We have uploaded your video but the thumbnail image is too tall.',
      };
    }

    if (body.includes('imageTooWide')) {
      return {
        type: 'bad-body',
        value:
          'We have uploaded your video but the thumbnail image is too wide.',
      };
    }

    if (body.includes('defaultVideoInsertPerDayPerProject')) {
      return {
        type: 'bad-body',
        value:
          "YouTube's daily upload quota is exhausted for today, please reschedule this post for a later time.",
      };
    }

    if (body.includes('rateLimitExceeded')) {
      return {
        type: 'bad-body',
        value:
          'You are sending requests too quickly, please wait a little while and try again.',
      };
    }

    if (body.includes('failedPrecondition')) {
      return {
        type: 'bad-body',
        value:
          'We have uploaded your video but we could not set the thumbnail. Thumbnail size is too large.',
      };
    }

    if (body.includes('uploadLimitExceeded')) {
      return {
        type: 'bad-body',
        value:
          'You have reached your daily upload limit, please try again tomorrow.',
      };
    }

    if (body.includes('youtubeSignupRequired')) {
      return {
        type: 'bad-body',
        value:
          'You have to link your youtube account to your google account first.',
      };
    }

    if (body.includes('youtube.thumbnail')) {
      return {
        type: 'bad-body',
        value: VERIFY_THUMBNAIL_ERROR,
      };
    }

    if (body.includes('Unauthorized')) {
      return {
        type: 'refresh-token',
        value:
          'Token expired or invalid, please reconnect your YouTube account.',
      };
    }

    if (body.includes('UNAUTHENTICATED') || body.includes('invalid_grant')) {
      return {
        type: 'refresh-token',
        value: 'Please re-authenticate your YouTube account',
      };
    }

    return undefined;
  }

  postErrorCode(error: string) {
    return error === VERIFY_THUMBNAIL_ERROR ? ('verify-account' as const) : undefined;
  }

  refreshErrorMessage(err: any): string | undefined {
    const data = err?.response?.data || {};
    const text = `${data.error_subtype || ''} ${data.error_description || ''} ${
      err?.message || ''
    }`;

    if (text.includes('invalid_rapt')) {
      return `because your organization's Google Workspace session policy invalidated its access. Ask your Google Workspace admin to mark ${brandNameFromEnv()} as a trusted app and turn on "Exempt trusted apps" (https://support.google.com/a/answer/9368756) to prevent this from happening again`;
    }

    return undefined;
  }

  async refreshToken(refresh_token: string): Promise<AuthTokenDetails> {
    const { client, oauth2 } = clientAndYoutube();
    client.setCredentials({ refresh_token });
    const { credentials } = await client.refreshAccessToken();
    const user = oauth2(client);
    const expiryDate = new Date(credentials.expiry_date!);
    const unixTimestamp =
      Math.floor(expiryDate.getTime() / 1000) -
      Math.floor(new Date().getTime() / 1000);

    const { data } = await user.userinfo.get();

    return {
      accessToken: credentials.access_token!,
      expiresIn: unixTimestamp!,
      refreshToken: credentials.refresh_token ?? refresh_token,
      id: data.id!,
      name: data.name!,
      picture: data?.picture || '',
      username: '',
    };
  }

  async generateAuthUrl() {
    const state = makeSecureId(7);
    const { client } = clientAndYoutube();
    return {
      url: client.generateAuthUrl({
        access_type: 'offline',
        prompt: 'consent',
        state,
        redirect_uri: `${process.env.FRONTEND_URL}/integrations/social/youtube`,
        scope: this.scopes.slice(0),
      }),
      codeVerifier: makeSecureId(11),
      state,
    };
  }

  async authenticate(params: {
    code: string;
    codeVerifier: string;
    refresh?: string;
  }) {
    const { client, oauth2 } = clientAndYoutube();
    const { tokens } = await client.getToken(params.code);
    client.setCredentials(tokens);
    const { scopes } = await client.getTokenInfo(tokens.access_token!);
    this.checkScopes(this.scopes, scopes);

    const user = oauth2(client);
    const { data } = await user.userinfo.get();

    const expiryDate = new Date(tokens.expiry_date!);
    const unixTimestamp =
      Math.floor(expiryDate.getTime() / 1000) -
      Math.floor(new Date().getTime() / 1000);

    return {
      accessToken: tokens.access_token!,
      expiresIn: unixTimestamp,
      refreshToken: tokens.refresh_token!,
      id: data.id!,
      name: data.name!,
      picture: data?.picture || '',
      username: '',
    };
  }

  @DashboardFunction()
  async pages(accessToken: string) {
    const { client, youtube } = clientAndYoutube();
    client.setCredentials({ access_token: accessToken });
    const youtubeClient = youtube(client);

    try {
      // Get all channels the user has access to
      const response = await youtubeClient.channels.list({
        part: ['snippet', 'contentDetails', 'statistics'],
        mine: true,
      });

      const channels = response.data.items || [];
      if (!channels.length) {
        throw new NotEnoughScopes(
          'This Google account has no YouTube channel, please create one or connect the Google account that owns your channel'
        );
      }

      return channels.map((channel) => ({
        id: channel.id!,
        name: channel.snippet?.title || 'Unnamed Channel',
        picture: {
          data: {
            url: channel.snippet?.thumbnails?.default?.url || '',
          },
        },
        username: channel.snippet?.customUrl || '',
        subscriberCount: channel.statistics?.subscriberCount || '0',
      }));
    } catch (error) {
      console.error('Failed to fetch YouTube channels:', error);
      const body = JSON.stringify((error as any)?.response?.data || {});
      if (body.includes('youtubeSignupRequired')) {
        throw new NotEnoughScopes(
          'This Google account has no YouTube channel, please create one or connect the Google account that owns your channel'
        );
      }
      if (body.includes('authenticatedUserAccountSuspended')) {
        throw new NotEnoughScopes(
          'YouTube reports the account of this channel as suspended, please check its status in YouTube Studio and try again once it is resolved'
        );
      }
      throw error;
    }
  }

  async fetchPageInformation(accessToken: string, data: { id: string }) {
    const { client, youtube } = clientAndYoutube();
    client.setCredentials({ access_token: accessToken });
    const youtubeClient = youtube(client);

    try {
      const response = await youtubeClient.channels.list({
        part: ['snippet', 'contentDetails', 'statistics'],
        id: [data.id],
      });

      const channel = response.data.items?.[0];

      if (!channel) {
        throw new Error('Channel not found');
      }

      return {
        id: channel.id!,
        name: channel.snippet?.title || 'Unnamed Channel',
        access_token: accessToken,
        picture: channel.snippet?.thumbnails?.default?.url || '',
        username: channel.snippet?.customUrl || '',
      };
    } catch (error) {
      console.error('Failed to fetch YouTube channel information:', error);
      throw error;
    }
  }

  async reConnect(
    id: string,
    requiredId: string,
    accessToken: string
  ): Promise<Omit<AuthTokenDetails, 'refreshToken' | 'expiresIn'>> {
    const { client, youtube } = clientAndYoutube();
    client.setCredentials({ access_token: accessToken });

    // don't go through pages() here, it reports an empty list as an account
    // without a channel
    const { data } = await youtube(client).channels.list({
      part: ['id'],
      mine: true,
    });

    if (!(data.items || []).some((p) => p.id === requiredId)) {
      throw new Error('Channel not found');
    }

    const information = await this.fetchPageInformation(accessToken, {
      id: requiredId,
    });

    return {
      id: information.id,
      name: information.name,
      accessToken: information.access_token,
      picture: information.picture,
      username: information.username,
    };
  }

  // ---------------------------------------------------------------------------
  // RESUMABLE UPLOAD (no more videos.insert): YouTube only creates the video
  // resource when the final byte of the session is received, so a failed or
  // retried upload can never leave a video behind - and the session URI can
  // always be asked whether the video was created (the "unknown outcome" cure).
  // ---------------------------------------------------------------------------
  // YouTube requires chunk sizes to be a multiple of 256KB (except the last).
  private static readonly YOUTUBE_CHUNK_SIZE = 8 * 1024 * 1024;
  // Keep each upload batch well below the 10-minute activity timeout, the
  // workflow calls finalizePost again for the remaining bytes.
  private static readonly YOUTUBE_UPLOAD_BATCH_MS = 4 * 60 * 1000;
  // YouTube only applies a custom thumbnail to a Short once the video finished
  // processing. Past this wait the thumbnail is set anyway, like before, so a
  // slow (long) video never holds its post back for more.
  private static readonly YOUTUBE_PROCESSING_WAIT_MS = 10 * 60 * 1000;

  // Resolves the total byte size of the media without loading it into memory:
  // a HEAD request for remote URLs, statSync for local files.
  private async youtubeMediaSize(path: string): Promise<number> {
    if (path.indexOf('http') === 0) {
      // the media path is user-influenced, keep the SSRF-safe dispatcher that
      // this.fetch applies to every other outbound request. identity encoding
      // so content-length matches the bytes a later GET actually streams
      // (fetch transparently decompresses encoded bodies).
      setHeartbeatDetails(`youtube: media size ${stripQuery(path)}`);
      const head = await fetch(path, {
        method: 'HEAD',
        headers: { 'accept-encoding': 'identity' },
        dispatcher: getSsrfSafeDispatcher(),
      } as any);
      const length = head.headers.get('content-length');
      if (!length) {
        throw new BadBody(
          this.identifier,
          '{}',
          '{}',
          'Could not determine the video size for the YouTube upload'
        );
      }
      return Number(length);
    }

    return statSync(this.localMediaPath(path, this.identifier)).size;
  }

  // Returns a streaming body for the [start, end] byte range of the media so we
  // never hold the whole file in memory: a ranged GET for remote URLs, a ranged
  // read stream for local files.
  private async youtubeChunkStream(path: string, start: number, end: number) {
    if (path.indexOf('http') === 0) {
      // identity encoding so the store keeps content-length and can answer
      // with the requested range: a transformed (compressed) response loses
      // its length, and a length-less object is answered with the full body.
      setHeartbeatDetails(
        `youtube: read media ${start}-${end} ${stripQuery(path)}`
      );
      const response = await fetch(path, {
        headers: {
          Range: `bytes=${start}-${end}`,
          'accept-encoding': 'identity',
        },
        dispatcher: getSsrfSafeDispatcher(),
      } as any);

      // A store that ignores Range (200 with the full file) or answers with an
      // error page would corrupt the upload at this offset.
      if (response.status !== 206) {
        throw new BadBody(
          this.identifier,
          '{}',
          '{}',
          'The media storage did not return the requested byte range, please try again'
        );
      }

      return response.body;
    }

    return createReadStream(this.localMediaPath(path, this.identifier), {
      start,
      end,
    });
  }

  // Asks the upload session for the truth: the created video when the upload
  // completed, or the exact byte offset to resume from. We use the global fetch
  // because the probe answers with 308 (Resume Incomplete), which this.fetch
  // would treat as an error.
  private async probeUploadSession(
    accessToken: string,
    uploadUri: string,
    videoSize: number
  ): Promise<{ videoId: string } | { uploadedBytes: number }> {
    setHeartbeatDetails('youtube: probe resumable session');
    const probe = await fetch(uploadUri, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Range': `bytes */${videoSize}`,
      },
    });

    if (probe.status === 200 || probe.status === 201) {
      const { id } = await probe.json();
      return { videoId: String(id) };
    }

    if (probe.status === 308) {
      const range = probe.headers.get('range');
      return {
        uploadedBytes: range ? Number(range.split('-')[1]) + 1 : 0,
      };
    }

    const text = await probe.text().catch(() => '{}');

    // Transient Google-side errors: the session stays resumable, so throw a
    // plain error - the caller treats it as "probe again later" instead of
    // permanently failing a resumable upload.
    if (probe.status === 429 || probe.status >= 500) {
      throw new Error(
        `YouTube upload status check failed with ${probe.status}`
      );
    }

    const handleError = this.handleErrors(text);

    // this.fetch has the same 401 fallback: Google 401 bodies don't always
    // match the handleErrors strings
    if (probe.status === 401 || handleError?.type === 'refresh-token') {
      throw new RefreshToken(this.identifier, text, '{}');
    }

    throw new BadBody(
      this.identifier,
      text,
      '{}',
      probe.status === 404 || probe.status === 410
        ? 'The upload session expired before the video was uploaded, please post again'
        : handleError?.value || 'Failed to check the video upload status'
    );
  }

  // The uploaded video exists, only its thumbnail is left: YouTube ignores a
  // custom thumbnail set on a Short before processing finished, so stay
  // pending until processingDetails says it is done (or the wait runs out).
  private async youtubeProcessingStatus(
    accessToken: string,
    pendingData: {
      videoId?: string;
      processingSince?: number;
    }
  ): Promise<PendingCheckResponse> {
    const next = {
      ...pendingData,
      processingSince: pendingData.processingSince || Date.now(),
    };

    if (
      Date.now() - next.processingSince >=
      YoutubeProvider.YOUTUBE_PROCESSING_WAIT_MS
    ) {
      return { status: 'ready', pendingData: next };
    }

    try {
      const { items } = await (
        await this.fetch(
          `https://www.googleapis.com/youtube/v3/videos?part=processingDetails&id=${next.videoId}`,
          {
            headers: { Authorization: `Bearer ${accessToken}` },
          }
        )
      ).json();

      // not listed yet right after the upload, check again later
      if (!items?.length) {
        return { status: 'pending', pendingData: next };
      }

      // succeeded, failed or terminated: waiting more changes nothing
      if (items[0].processingDetails?.processingStatus !== 'processing') {
        return { status: 'ready', pendingData: next };
      }
    } catch (err) {
      if (err instanceof RefreshToken) {
        throw err;
      }

      // the video is already live, never fail the post over this read: check
      // again later, the wait above bounds it
    }

    return { status: 'pending', pendingData: next };
  }

  async postPending(
    id: string,
    accessToken: string,
    postDetails: PostDetails[],
    integration: Integration
  ): Promise<PostResponse[]> {
    const [firstPost, ...comments] = postDetails;

    const { settings }: { settings: YoutubeSettingsDto } = firstPost;
    const path = firstPost?.media?.[0]?.path!;
    const videoSize = await this.youtubeMediaSize(path);

    // Start a resumable upload session: nothing exists on the channel until
    // the final byte is received, so nothing here is irreversible yet - the
    // bytes themselves are streamed by finalizePost, outside this activity.
    const session = await this.fetch(
      'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=id,snippet,status&notifySubscribers=true',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json; charset=UTF-8',
          'X-Upload-Content-Type': 'video/mp4',
          'X-Upload-Content-Length': String(videoSize),
        },
        body: JSON.stringify({
          snippet: {
            title: settings.title,
            description: firstPost?.message,
            ...(settings?.tags?.length
              ? { tags: settings.tags.map((p) => p.label) }
              : {}),
          },
          status: {
            privacyStatus: settings.type,
            selfDeclaredMadeForKids: settings.selfDeclaredMadeForKids === 'yes',
            ...(this.assetBoolean(settings.made_with_ai)
              ? { containsSyntheticMedia: true }
              : {}),
          },
        }),
      }
    );

    const uploadUri = session.headers.get('location');
    if (!uploadUri) {
      throw new BadBody(
        this.identifier,
        '{}',
        '{}',
        'Could not start the video upload, please try again'
      );
    }

    return [
      {
        id: firstPost.id,
        releaseURL: '',
        postId: '',
        status: 'pending',
        pendingData: {
          uploadUri,
          videoSize,
          path,
          uploadedBytes: 0,
          // the YouTube setting wins, so posts that set both keep publishing
          // with the one they always had
          thumbnail:
            settings?.thumbnail?.path || firstPost?.media?.[0]?.thumbnail || '',
          postDbId: firstPost.id,
        },
      },
    ];
  }

  override async checkPostStatus(
    accessToken: string,
    pendingData: {
      uploadUri: string;
      videoSize: number;
      path: string;
      uploadedBytes: number;
      thumbnail: string;
      videoId?: string;
      postDbId?: string;
      processingSince?: number;
    },
    integration: Integration
  ): Promise<PendingCheckResponse> {
    // the upload is done, only the thumbnail is waiting for processing
    if (pendingData.videoId) {
      return this.youtubeProcessingStatus(accessToken, pendingData);
    }

    let probe: { videoId: string } | { uploadedBytes: number };
    try {
      probe = await this.probeUploadSession(
        accessToken,
        pendingData.uploadUri,
        pendingData.videoSize
      );
    } catch (err) {
      if (err instanceof RefreshToken || err instanceof BadBody) {
        throw err;
      }

      // transient network error, the workflow will check again
      return { status: 'pending', pendingData };
    }

    // the upload completed: the video exists, only the thumbnail may be left
    if ('videoId' in probe) {
      if (pendingData.thumbnail) {
        return this.youtubeProcessingStatus(accessToken, {
          ...pendingData,
          videoId: probe.videoId,
        });
      }

      return {
        status: 'completed',
        postId: probe.videoId,
        releaseURL: `https://www.youtube.com/watch?v=${probe.videoId}`,
      };
    }

    // bytes are still missing, finalizePost resumes from the exact offset
    return {
      status: 'ready',
      pendingData: { ...pendingData, uploadedBytes: probe.uploadedBytes },
    };
  }

  override async finalizePost(
    accessToken: string,
    pendingData: {
      uploadUri: string;
      videoSize: number;
      path: string;
      uploadedBytes: number;
      thumbnail: string;
      videoId?: string;
      postDbId?: string;
      processingSince?: number;
    },
    integration: Integration
  ): Promise<PendingCheckResponse> {
    let videoId = pendingData.videoId;

    if (!videoId) {
      // ask the session for the truth before sending anything - a previous
      // run may have died mid-chunk, or even completed without us knowing
      const probe = await this.probeUploadSession(
        accessToken,
        pendingData.uploadUri,
        pendingData.videoSize
      );

      if ('uploadedBytes' in probe) {
        const started = Date.now();
        let uploaded = probe.uploadedBytes;

        while (uploaded < pendingData.videoSize) {
          // batch budget exhausted: hand back to the workflow, the next
          // finalizePost resumes from the offset the session reports
          if (Date.now() - started > YoutubeProvider.YOUTUBE_UPLOAD_BATCH_MS) {
            return {
              status: 'pending',
              pendingData: { ...pendingData, uploadedBytes: uploaded },
            };
          }

          const end =
            Math.min(
              uploaded + YoutubeProvider.YOUTUBE_CHUNK_SIZE,
              pendingData.videoSize
            ) - 1;
          const body = await this.youtubeChunkStream(
            pendingData.path,
            uploaded,
            end
          );

          setHeartbeatDetails('youtube: upload chunk to google');
          const upload = await fetch(pendingData.uploadUri, {
            method: 'PUT',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'video/mp4',
              'Content-Length': String(end - uploaded + 1),
              'Content-Range': `bytes ${uploaded}-${end}/${pendingData.videoSize}`,
            },
            body,
            // Required by undici when streaming a request body.
            duplex: 'half',
          } as any);

          // more bytes expected, resume from the offset the session reports
          if (upload.status === 308) {
            const range = upload.headers.get('range');
            if (!range) {
              // no committed range reported: don't guess the offset, let the
              // next probe find the truth
              return {
                status: 'pending',
                pendingData: { ...pendingData, uploadedBytes: uploaded },
              };
            }
            uploaded = Number(range.split('-')[1]) + 1;
            continue;
          }

          // final chunk received: the video now exists on the channel
          if (upload.status === 200 || upload.status === 201) {
            const { id } = await upload.json();
            videoId = String(id);
            break;
          }

          const text = await upload.text().catch(() => '{}');

          // Transient Google-side errors: the session stays resumable, a plain
          // error makes the workflow probe and resume instead of failing the
          // whole upload.
          if (upload.status === 429 || upload.status >= 500) {
            throw new Error(
              `YouTube chunk upload failed with ${upload.status}`
            );
          }

          const handleError = this.handleErrors(text);

          if (upload.status === 401 || handleError?.type === 'refresh-token') {
            throw new RefreshToken(this.identifier, text, '{}');
          }

          throw new BadBody(
            this.identifier,
            text,
            '{}',
            handleError?.value || 'Failed to upload the video to YouTube'
          );
        }

        if (!videoId) {
          // all bytes sent without a confirmation, the next check asks the session
          return {
            status: 'pending',
            pendingData: { ...pendingData, uploadedBytes: uploaded },
          };
        }
      } else {
        videoId = probe.videoId;
      }

      // the video was just created and is still processing: the status check
      // waits for it before the thumbnail is set
      if (pendingData.thumbnail) {
        return {
          status: 'pending',
          pendingData: { ...pendingData, videoId },
        };
      }
    }

    const releaseURL = `https://www.youtube.com/watch?v=${videoId}`;

    if (pendingData.thumbnail) {
      const { client, youtube } = clientAndYoutube();
      client.setCredentials({ access_token: accessToken });
      const youtubeClient = youtube(client);

      try {
        await this.runInConcurrent(async () => {
          try {
            return await youtubeClient.thumbnails.set({
              videoId,
              media: {
                body: (
                  await this.getSsrfSafeAxios()({
                    url: pendingData.thumbnail,
                    method: 'GET',
                    responseType: 'stream',
                  })
                ).data,
              },
            });
          } catch (err: any) {
            const data = err?.response?.data;
            console.error(
              'YouTube thumbnail set failed:',
              videoId,
              err?.response?.status,
              typeof data?.pipe === 'function'
                ? err?.message
                : JSON.stringify(data || err?.message || {})
            );
            throw err;
          }
        });
      } catch (err) {
        // the video is already live: a rejected thumbnail must not lose its id
        // and URL (a token problem is left to the refresh + retry path, the
        // thumbnail call is idempotent)
        if (err instanceof BadBody && pendingData.postDbId) {
          throw new PublishedWithError(
            this.identifier,
            pendingData.postDbId,
            videoId,
            releaseURL,
            err.message
          );
        }
        throw err;
      }
    }

    return {
      status: 'completed',
      postId: videoId,
      releaseURL,
    };
  }

  // Old blocking behavior, kept for workflow versions before v1.0.6 that still
  // run and don't know how to resolve a `pending` response - they upload and
  // set the thumbnail inside the activity like before.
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

    let pendingData = response.pendingData;
    const started = Date.now();

    // eslint-disable-next-line no-constant-condition
    while (true) {
      // Cap below the 10-minute activity timeout of the old workflows using
      // this method, leaving room for one more full upload batch: failing here
      // is safe (no video exists until the upload completes and the abandoned
      // session just expires), timing the activity out is not. Once the video
      // exists only the quick thumbnail call is left, never fail it here.
      if (
        !pendingData.videoId &&
        Date.now() - started >
          8 * 60 * 1000 - YoutubeProvider.YOUTUBE_UPLOAD_BATCH_MS
      ) {
        throw new BadBody(
          this.identifier,
          '{}',
          '{}',
          'The video upload took too long, please try a smaller video'
        );
      }

      const finalize = await this.finalizePost(
        accessToken,
        pendingData,
        integration
      );

      if (finalize.status === 'completed') {
        return [
          {
            id: response.id,
            releaseURL: finalize.releaseURL,
            postId: finalize.postId,
            status: 'success',
          },
        ];
      }

      pendingData = finalize.pendingData;
    }
  }

  analyticsDays() {
    return [7, 30, 90];
  }

  async analytics(
    id: string,
    accessToken: string,
    date: number,
    offset = 0
  ): Promise<AnalyticsData[]> {
    try {
      // offset moves the window back, its length stays `date` days. Both
      // dates are inclusive, so an earlier window ends the day before.
      const end = dayjs().subtract(offset ? offset + 1 : 0, 'day');
      const endDate = end.format('YYYY-MM-DD');
      const startDate = end.subtract(date, 'day').format('YYYY-MM-DD');

      const { client, youtubeAnalytics } = clientAndYoutube();
      client.setCredentials({ access_token: accessToken });

      const youtubeClient = youtubeAnalytics(client);
      const { data } = await youtubeClient.reports.query({
        ids: 'channel==MINE',
        startDate,
        endDate,
        metrics:
          'views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,subscribersGained,likes,subscribersLost',
        dimensions: 'day',
        sort: 'day',
      });

      const columns = data?.columnHeaders?.map((p) => p.name)!;
      const mappedData = data?.rows?.map((p) => {
        return columns.reduce((acc, curr, index) => {
          acc[curr!] = p[index];
          return acc;
        }, {} as any);
      });

      const acc = [] as any[];
      acc.push({
        label: 'Estimated Minutes Watched',
        aggregation: 'sum',
        data: mappedData?.map((p: any) => ({
          total: p.estimatedMinutesWatched,
          date: p.day,
        })),
      });

      acc.push({
        label: 'Average View Duration',
        average: true,
        unit: 'seconds',
        perView: true,
        data: mappedData?.map((p: any) => ({
          total: p.averageViewDuration,
          date: p.day,
        })),
      });

      acc.push({
        label: 'Average View Percentage',
        average: true,
        perView: true,
        data: mappedData?.map((p: any) => ({
          total: p.averageViewPercentage,
          date: p.day,
        })),
      });

      acc.push({
        label: 'Subscribers Gained',
        aggregation: 'sum',
        data: mappedData?.map((p: any) => ({
          total: p.subscribersGained,
          date: p.day,
        })),
      });

      acc.push({
        label: 'Subscribers Lost',
        aggregation: 'sum',
        data: mappedData?.map((p: any) => ({
          total: p.subscribersLost,
          date: p.day,
        })),
      });

      acc.push({
        label: 'Likes',
        aggregation: 'sum',
        data: mappedData?.map((p: any) => ({
          total: p.likes,
          date: p.day,
        })),
      });

      return acc;
    } catch (err) {
      return [];
    }
  }

  async postAnalytics(
    integrationId: string,
    accessToken: string,
    postId: string,
    date: number
  ): Promise<AnalyticsData[]> {
    const today = dayjs().format('YYYY-MM-DD');

    try {
      const { client, youtube, youtubeAnalytics } = clientAndYoutube();
      client.setCredentials({ access_token: accessToken });
      const youtubeClient = youtube(client);

      // Fetch video statistics
      const response = await youtubeClient.videos.list({
        part: ['statistics', 'snippet'],
        id: [postId],
      });

      const video = response.data.items?.[0];

      if (!video || !video.statistics) {
        return [];
      }

      const stats = video.statistics;
      const result: AnalyticsData[] = [];

      if (stats.viewCount !== undefined) {
        result.push({
          label: 'Views',
          percentageChange: 0,
          data: [{ total: String(stats.viewCount), date: today }],
        });
      }

      if (stats.likeCount !== undefined) {
        result.push({
          label: 'Likes',
          percentageChange: 0,
          data: [{ total: String(stats.likeCount), date: today }],
        });
      }

      if (stats.commentCount !== undefined) {
        result.push({
          label: 'Comments',
          percentageChange: 0,
          data: [{ total: String(stats.commentCount), date: today }],
        });
      }

      if (stats.favoriteCount !== undefined) {
        result.push({
          label: 'Favorites',
          percentageChange: 0,
          data: [{ total: String(stats.favoriteCount), date: today }],
        });
      }

      return [
        ...result,
        ...(await this.videoWatchTime(
          youtubeAnalytics(client),
          postId,
          video.snippet?.publishedAt,
          today
        )),
      ];
    } catch (err: any) {
      // Expired or revoked token, checkPostAnalytics refreshes it and retries once
      if (err?.response?.status === 401) {
        throw new RefreshToken(
          this.identifier,
          JSON.stringify(err.response.data || {}),
          '{}'
        );
      }
      console.error(
        'Error fetching YouTube post analytics:',
        err?.message || err
      );
      return [];
    }
  }

  // The channel's own videos (its uploads playlist, newest first) since a
  // day, posted from Tidlly or in YouTube, with their numbers: counts for 50
  // videos a request, and watch time for all of them in one YouTube Analytics
  // report by video. A failed report keeps the counts.
  async channelPosts(
    integration: Integration,
    since: Date
  ): Promise<ChannelPost[]> {
    const { client, youtube, youtubeAnalytics } = clientAndYoutube();
    client.setCredentials({ access_token: integration.token });
    const youtubeClient = youtube(client);

    try {
      const channel = await youtubeClient.channels.list({
        part: ['contentDetails'],
        mine: true,
      });
      const uploads =
        channel.data.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
      if (!uploads) {
        return [];
      }

      const videos: { id: string; title: string; thumbnail?: string; at: string }[] =
        [];
      let pageToken: string | undefined;
      do {
        const { data } = await youtubeClient.playlistItems.list({
          part: ['snippet', 'contentDetails', 'status'],
          playlistId: uploads,
          maxResults: 50,
          pageToken,
        });
        pageToken = data.nextPageToken || undefined;
        for (const item of data.items || []) {
          const id = item.contentDetails?.videoId;
          const at =
            item.contentDetails?.videoPublishedAt || item.snippet?.publishedAt;
          if (!id || !at) continue;
          // the playlist runs in upload order: an upload older than the day
          // ends it (one published long after its upload is missed)
          if (dayjs(item.snippet?.publishedAt || at).isBefore(since)) {
            pageToken = undefined;
            break;
          }
          // drafts and scheduled videos aren't out yet
          if (item.status?.privacyStatus === 'private') continue;
          videos.push({
            id,
            title: item.snippet?.title || '',
            thumbnail:
              item.snippet?.thumbnails?.medium?.url ||
              item.snippet?.thumbnails?.default?.url ||
              undefined,
            at,
          });
        }
      } while (pageToken && videos.length < CHANNEL_POSTS_CAP);
      videos.splice(CHANNEL_POSTS_CAP);
      if (!videos.length) {
        return [];
      }

      const today = dayjs().format('YYYY-MM-DD');
      const stats: Record<string, any> = {};
      for (let i = 0; i < videos.length; i += 50) {
        const { data } = await youtubeClient.videos.list({
          part: ['statistics'],
          id: videos.slice(i, i + 50).map((video) => video.id),
        });
        for (const item of data.items || []) {
          stats[item.id!] = item.statistics || {};
        }
      }

      const watched: Record<string, Record<string, number>> = {};
      try {
        const { data } = await youtubeAnalytics(client).reports.query({
          ids: 'channel==MINE',
          // a day early: YouTube counts days in Pacific time
          startDate: dayjs(videos[videos.length - 1].at)
            .subtract(1, 'day')
            .format('YYYY-MM-DD'),
          endDate: today,
          dimensions: 'video',
          filters: `video==${videos.map((video) => video.id).join(',')}`,
          metrics:
            'estimatedMinutesWatched,averageViewDuration,averageViewPercentage',
          sort: '-estimatedMinutesWatched',
          maxResults: 200,
        });
        const columns = data?.columnHeaders?.map((p) => p.name!) || [];
        for (const row of data?.rows || []) {
          watched[row[0]] = Object.fromEntries(
            columns.map((name, index) => [name, Number(row[index]) || 0])
          );
        }
      } catch (err: any) {
        console.warn('YouTube channel watch time unavailable:', {
          channel: integration.internalId,
          error: err?.message || err,
        });
        // the report by video refused: the newest 10, one report each
        for (const video of videos.slice(0, 10)) {
          const rows = await this.videoWatchTime(
            youtubeAnalytics(client),
            video.id,
            video.at,
            today
          );
          const value = (label: string) =>
            Number(rows.find((row) => row.label === label)?.data[0]?.total) ||
            0;
          watched[video.id] = {
            estimatedMinutesWatched: value('Minutes Watched'),
            averageViewDuration: value('Average Seconds Watched'),
            averageViewPercentage: value('Average Percentage Watched'),
          };
        }
      }

      const metric = (label: string, total: number, average?: boolean) => ({
        label,
        percentageChange: 0,
        ...(average ? { average } : {}),
        data: [{ total: String(total), date: today }],
      });

      return videos.map((video) => {
        const count = stats[video.id] || {};
        const watch = watched[video.id] || {};
        const minutes = Math.round(watch.estimatedMinutesWatched || 0);
        const seconds = Math.round(watch.averageViewDuration || 0);
        const percentage = watch.averageViewPercentage || 0;
        return {
          id: video.id,
          url: `https://www.youtube.com/watch?v=${video.id}`,
          text: video.title,
          thumbnail: video.thumbnail,
          publishedAt: dayjs(video.at).toISOString(),
          video: true,
          metrics: [
            ...(count.viewCount !== undefined
              ? [metric('Views', Number(count.viewCount))]
              : []),
            ...(count.likeCount !== undefined
              ? [metric('Likes', Number(count.likeCount))]
              : []),
            ...(count.commentCount !== undefined
              ? [metric('Comments', Number(count.commentCount))]
              : []),
            ...(minutes ? [metric('Minutes Watched', minutes)] : []),
            ...(seconds ? [metric('Average Seconds Watched', seconds)] : []),
            ...(percentage
              ? [metric('Average Percentage Watched', percentage, true)]
              : []),
          ],
        };
      });
    } catch (err: any) {
      // Expired or revoked token: the service refreshes it and retries once
      if (err?.response?.status === 401) {
        throw new RefreshToken(
          this.identifier,
          JSON.stringify(err.response.data || {}),
          '{}'
        );
      }
      throw err;
    }
  }

  // One video's detail: its numbers (postAnalytics) and, from YouTube
  // Analytics over its life, how long people watched (audience retention by
  // share of the video), where views came from, the top countries, and the
  // viewers' ages and genders. Each report is asked on its own and a refused
  // one is left out. YouTube Analytics lags a day or two.
  async postInsights(
    integration: Integration,
    videoId: string
  ): Promise<PostInsights> {
    const { client, youtubeAnalytics } = clientAndYoutube();
    client.setCredentials({ access_token: integration.token });
    const analytics = youtubeAnalytics(client);
    const report = async (query: Record<string, any>) => {
      try {
        const { data } = await analytics.reports.query({
          ids: 'channel==MINE',
          // a video's whole life: YouTube keeps data from the channel's start
          startDate: '2006-01-01',
          endDate: dayjs().format('YYYY-MM-DD'),
          filters: `video==${videoId}`,
          ...query,
        });
        return (data?.rows || []) as any[][];
      } catch (err: any) {
        console.warn('YouTube video report unavailable:', {
          videoId,
          dimensions: query.dimensions,
          error: err?.message || err,
        });
        return [];
      }
    };
    const shares = (rows: any[][], label: (key: string) => string) => {
      const total = rows.reduce((sum, row) => sum + (Number(row[1]) || 0), 0);
      return total
        ? rows.map((row) => ({
            label: label(String(row[0])),
            value: Math.round(((Number(row[1]) || 0) / total) * 1000) / 10,
          }))
        : [];
    };

    const [metrics, retention, sources, countries, demographics] =
      await Promise.all([
        this.postAnalytics(
          integration.internalId,
          integration.token,
          videoId,
          30
        ),
        report({
          dimensions: 'elapsedVideoTimeRatio',
          metrics: 'audienceWatchRatio',
        }),
        report({
          dimensions: 'insightTrafficSourceType',
          metrics: 'views',
          sort: '-views',
        }),
        // every country: the shares are of all views, the top ten shown
        report({
          dimensions: 'country',
          metrics: 'views',
          sort: '-views',
          maxResults: 250,
        }),
        report({ dimensions: 'ageGroup,gender', metrics: 'viewerPercentage' }),
      ]);

    // viewerPercentage is split by age and gender at once: each is the sum
    const sum = (index: number, label: (key: string) => string) =>
      Object.entries(
        demographics.reduce((all, row) => {
          all[row[index]] = (all[row[index]] || 0) + (Number(row[2]) || 0);
          return all;
        }, {} as Record<string, number>)
      ).map(([key, value]) => ({
        label: label(key),
        value: Math.round(value * 10) / 10,
      }));

    return {
      metrics,
      // a share of viewers still watching, more than 100% where people rewatch
      retention: retention.map((row) => ({
        at: Number(row[0]) || 0,
        value: Math.round((Number(row[1]) || 0) * 1000) / 10,
      })),
      retentionShare: true,
      sources: shares(
        sources,
        (key) =>
          YOUTUBE_SOURCES[key] ||
          capitalize(key.replace(/_/g, ' ').toLowerCase())
      ),
      countries: shares(countries, (key) => key)
        .slice(0, 10)
        .map((share): InsightShare => ({ ...share, country: share.label })),
      // age13-17 … age65-
      ages: sum(0, (key) => key.replace('age', '').replace(/-$/, '+')),
      genders: sum(1, (key) => capitalize(key.replace(/_/g, ' '))),
      audienceScope: 'post',
    };
  }

  // How long people watched one video over its whole life (YouTube Analytics,
  // the yt-analytics.readonly scope every channel already granted). Asked on
  // its own, so a failure here keeps the counts postAnalytics already has.
  // YouTube Analytics lags a day or two, so a new video has none yet.
  private async videoWatchTime(
    analytics: ReturnType<typeof google.youtubeAnalytics>,
    videoId: string,
    publishedAt: string | null | undefined,
    today: string
  ): Promise<AnalyticsData[]> {
    try {
      const { data } = await analytics.reports.query({
        ids: 'channel==MINE',
        filters: `video==${videoId}`,
        // a day early: YouTube counts days in Pacific time
        startDate: dayjs(publishedAt || undefined)
          .subtract(1, 'day')
          .format('YYYY-MM-DD'),
        endDate: today,
        metrics:
          'estimatedMinutesWatched,averageViewDuration,averageViewPercentage',
      });
      const row = data?.rows?.[0];
      const columns = data?.columnHeaders?.map((p) => p.name) || [];
      const value = (name: string) => Number(row?.[columns.indexOf(name)]) || 0;

      const result: AnalyticsData[] = [];
      const minutes = Math.round(value('estimatedMinutesWatched'));
      // averageViewDuration is in seconds
      const seconds = Math.round(value('averageViewDuration'));
      const percentage = value('averageViewPercentage');

      if (minutes) {
        result.push({
          label: 'Minutes Watched',
          percentageChange: 0,
          data: [{ total: String(minutes), date: today }],
        });
      }
      if (seconds) {
        result.push({
          label: 'Average Seconds Watched',
          percentageChange: 0,
          data: [{ total: String(seconds), date: today }],
        });
      }
      if (percentage) {
        result.push({
          label: 'Average Percentage Watched',
          percentageChange: 0,
          average: true,
          data: [{ total: String(percentage), date: today }],
        });
      }
      return result;
    } catch (err: any) {
      console.warn('YouTube video watch time unavailable:', {
        videoId,
        error: err?.message || err,
      });
      return [];
    }
  }
}
