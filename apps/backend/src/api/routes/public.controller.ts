import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpException,
  Param,
  Post,
  Query,
  RawBodyRequest,
  Req,
  Res,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiTags } from '@nestjs/swagger';
import { PostsService } from '@gitroom/nestjs-libraries/database/prisma/posts/posts.service';
import { TrackService } from '@gitroom/nestjs-libraries/track/track.service';
import { RealIP } from 'nestjs-real-ip';
import { UserAgent } from '@gitroom/nestjs-libraries/user/user.agent';
import { TrackEnum } from '@gitroom/nestjs-libraries/user/track.enum';
import { Request, Response } from 'express';
import {
  adTrackingAllowed,
  applyTrackCookies,
} from '@gitroom/nestjs-libraries/track/track.cookies';
import { AgentGraphInsertService } from '@gitroom/nestjs-libraries/agent/agent.graph.insert.service';
import { SubscriptionService } from '@gitroom/nestjs-libraries/database/prisma/subscriptions/subscription.service';
import { AuthService } from '@gitroom/helpers/auth/auth.service';
import { pricing } from '@gitroom/nestjs-libraries/database/prisma/subscriptions/pricing';
import { Readable, pipeline } from 'stream';
import { promisify } from 'util';
import { OnlyURL } from '@gitroom/nestjs-libraries/dtos/webhooks/webhooks.dto';
import { isSafePublicHttpsUrl } from '@gitroom/nestjs-libraries/dtos/webhooks/webhook.url.validator';
import { ssrfSafeDispatcher } from '@gitroom/nestjs-libraries/dtos/webhooks/ssrf.safe.dispatcher';
import { CreatePublicCommentDto } from '@gitroom/nestjs-libraries/dtos/comments/add.comment.dto';
import { UsersService } from '@gitroom/nestjs-libraries/database/prisma/users/users.service';
import { AuthService as AccountAuthService } from '@gitroom/backend/services/auth/auth.service';
import { ReviewAskLinkDto } from '@gitroom/nestjs-libraries/dtos/users/review-ask.dto';
import { DeletionLinkDto } from '@gitroom/nestjs-libraries/dtos/users/deletion-link.dto';
import { UploadFactory } from '@gitroom/nestjs-libraries/upload/upload.factory';
import { ThrottlerRealIpGuard } from '@gitroom/nestjs-libraries/throttler/throttler.provider';
import { PartnersService } from '@gitroom/nestjs-libraries/database/prisma/partners/partners.service';
import { ReferralClickParamsDto } from '@gitroom/nestjs-libraries/dtos/partners/partners.dto';
import { ProviderWebhookParamsDto } from '@gitroom/nestjs-libraries/dtos/integrations/provider.webhook.dto';

const pump = promisify(pipeline);

@ApiTags('Public')
@Controller('/public')
export class PublicController {
  private storage = UploadFactory.createStorage();
  constructor(
    private _trackService: TrackService,
    private _agentGraphInsertService: AgentGraphInsertService,
    private _postsService: PostsService,
    private _subscriptionService: SubscriptionService,
    private _usersService: UsersService,
    private _partnersService: PartnersService,
    private _accountAuthService: AccountAuthService
  ) {}
  @Post('/agent')
  async createAgent(@Body() body: { text: string; apiKey: string }) {
    if (
      !body.apiKey ||
      !process.env.AGENT_API_KEY ||
      body.apiKey !== process.env.AGENT_API_KEY
    ) {
      return;
    }
    return this._agentGraphInsertService.newPost(body.text);
  }

  // Sent by the page that the links of the review ask email open
  @Post('/review-ask/:action')
  async reviewAskLink(
    @Param('action') action: string,
    @Body() body: ReviewAskLinkDto
  ) {
    const opened = await this._usersService.reviewAskLinkOpened(action, body);
    if (!opened) {
      throw new HttpException('Not found', 404);
    }

    return opened;
  }

  // Partners program: a visit through a partner's link, sent by the website
  // with navigator.sendBeacon (no body, the answer is ignored). Counted per
  // partner and day; the same empty answer whether or not the code exists
  // (only a code longer than 64 characters is refused, by the DTO).
  @UseGuards(ThrottlerRealIpGuard)
  @Throttle({ default: { limit: 100, ttl: 3600000 } })
  @HttpCode(204)
  @Post('/r/:code/click')
  async referralClick(@Param() params: ReferralClickParamsDto) {
    await this._partnersService.recordClick(params.code);
  }

  // A platform's publishing webhook about one provider's posts and channels:
  // 200 once a signed delivery is applied, 503 when part of it must come
  // again later, 401 for a bad signature, 404 for a provider without one.
  // Platforms send in bursts from a few addresses, hence the high limit.
  @UseGuards(ThrottlerRealIpGuard)
  @Throttle({ default: { limit: 1000, ttl: 60000 } })
  @HttpCode(200)
  @Post('/integrations/:identifier/webhook')
  async providerWebhook(
    @Param() params: ProviderWebhookParamsDto,
    @Req() req: RawBodyRequest<Request>,
    @Res({ passthrough: true }) res: Response
  ) {
    const result = await this._postsService.providerWebhook(params.identifier, {
      method: req.method,
      query: req.query,
      headers: req.headers,
      body: req.body,
      rawBody: req.rawBody,
    });

    if (result !== 'accepted') {
      res.status(
        result === 'unknown' ? 404 : result === 'rejected' ? 401 : 503
      );
    }

    return { received: result === 'accepted' };
  }

  // Sent by the page of a deletion link, also once the account is gone
  @Post('/delete-account-link')
  async deletionLinkStatus(@Body() body: DeletionLinkDto) {
    return {
      deleted: await this._accountAuthService.isDeletionLinkAccountDeleted(
        body.token
      ),
    };
  }

  @Get(`/posts/:id`)
  async getPreview(@Param('id') id: string) {
    // the batch only links the posts in the dashboard, it stays out of the
    // public preview
    return (await this._postsService.getPostsRecursively(id, true)).map(
      ({ childrenPost, batchId, ...p }) => ({
        ...p,
        ...(p.integration
          ? {
              integration: {
                id: p.integration.id,
                name: p.integration.name,
                picture: p.integration.picture,
                providerIdentifier: p.integration.providerIdentifier,
                profile: p.integration.profile,
              },
            }
          : {}),
      })
    );
  }

  @Get(`/posts/:id/comments`)
  async getComments(@Param('id') postId: string) {
    return { comments: await this._postsService.getComments(postId) };
  }

  @Post(`/posts/:id/comments`)
  async createComment(
    @Param('id') postId: string,
    @Body() body: CreatePublicCommentDto,
    @RealIP() ip: string
  ) {
    return this._postsService.createPublicComment(postId, body, null, ip);
  }

  @Post('/t')
  async trackEvent(
    @Res() res: Response,
    @Req() req: Request,
    @RealIP() ip: string,
    @UserAgent() userAgent: string,
    @Body()
    body: { fbclid?: string; tt: TrackEnum; additional: Record<string, any> }
  ) {
    // ads measurement refused, or not accepted yet in the consent region: no
    // cookies and no Conversions API event
    if (!adTrackingAllowed(req)) {
      res.status(200).json({
        track: null,
      });
      return;
    }

    const { uniqueId, fbc, fbp } = applyTrackCookies(req, res, body.fbclid);
    this._trackService
      .track(
        uniqueId,
        ip,
        userAgent,
        body.tt,
        body.additional,
        fbc,
        undefined,
        fbp
      )
      .catch((err) => {});

    res.status(200).json({
      track: uniqueId,
    });
  }

  @Post('/modify-subscription')
  async modifySubscription(@Body('params') params: string) {
    try {
      const load = AuthService.verifyJWT(params) as {
        orgId: string;
        billing: 'FREE' | 'STANDARD' | 'TEAM' | 'PRO' | 'ULTIMATE';
      };

      if (
        !load ||
        !load.orgId ||
        typeof load.orgId !== 'string' ||
        !load.billing ||
        !pricing[load.billing] ||
        'timeLimit' in load || // team invite token
        'providerName' in load || // login token (full User row)
        'expires' in load // password reset token
      ) {
        return { success: false };
      }

      const totalChannels = pricing[load.billing].channel || 0;

      await this._subscriptionService.modifySubscriptionByOrg(
        load.orgId,
        totalChannels,
        load.billing
      );

      return { success: true };
    } catch (err) {
      return { success: false };
    }
  }

  @Get('/stream')
  async streamFile(
    @Query() query: OnlyURL,
    @Res() res: Response,
    @Req() req: Request
  ) {
    const { url } = query;
    if (!url.endsWith('mp4')) {
      return res.status(400).send('Invalid video URL');
    }

    // Only the videos of this server's storage (the media settings read their
    // frames through here), any other URL would make it an open proxy
    if (!this.storage.isStoredUrl(url)) {
      return res.status(400).send('Invalid video URL');
    }

    const ac = new AbortController();
    const onClose = () => ac.abort();
    req.on('aborted', onClose);
    res.on('close', onClose);

    // Manually follow redirects so every hop is re-validated against
    // the SSRF blocklist (see GHSA-34w8-5j2v-h6ww). `fetch` defaults to
    // `redirect: 'follow'`, which bypasses the DTO-level URL check.
    const MAX_REDIRECTS = 5;
    let currentUrl = url;
    let r: globalThis.Response | undefined;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      if (!(await isSafePublicHttpsUrl(currentUrl))) {
        return res.status(400).send('Blocked URL');
      }

      r = await fetch(currentUrl, {
        signal: ac.signal,
        redirect: 'manual',
        headers: { 'accept-encoding': 'identity' },
        // @ts-ignore — undici option, not in lib.dom fetch types
        dispatcher: ssrfSafeDispatcher,
      });

      if (r.status >= 300 && r.status < 400) {
        const location = r.headers.get('location');
        if (!location) {
          return res.status(502).send('Redirect without Location');
        }
        try {
          currentUrl = new URL(location, currentUrl).toString();
        } catch {
          return res.status(400).send('Invalid redirect target');
        }
        continue;
      }

      break;
    }

    if (!r) {
      return res.status(502).send('No upstream response');
    }

    if (r.status >= 300 && r.status < 400) {
      return res.status(508).send('Too many redirects');
    }

    if (!r.ok && r.status !== 206) {
      res.status(r.status);
      throw new Error(`Upstream error: ${r.statusText}`);
    }

    // The URL is anyone's, so its server's content type can't be trusted: an
    // HTML answer would run as a page of this origin, with the visitor's
    // cookies. Only ever an mp4, never sniffed, never a document
    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");

    const contentRange = r.headers.get('content-range');
    if (contentRange) res.setHeader('Content-Range', contentRange);

    const encoding = r.headers.get('content-encoding');
    const len = r.headers.get('content-length');
    if (len && (!encoding || encoding.toLowerCase() === 'identity')) {
      res.setHeader('Content-Length', len);
    }

    const acceptRanges = r.headers.get('accept-ranges') ?? 'bytes';
    res.setHeader('Accept-Ranges', acceptRanges);

    if (r.status === 206) res.status(206); // Partial Content for range responses

    try {
      await pump(Readable.fromWeb(r.body as any), res);
    } catch (err) {}
  }
}
