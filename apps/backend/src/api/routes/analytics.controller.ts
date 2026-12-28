import { Controller, Get, Param, Query } from '@nestjs/common';
import { Organization } from '@prisma/client';
import { GetOrgFromRequest } from '@gitroom/nestjs-libraries/user/org.from.request';
import { ApiTags } from '@nestjs/swagger';
import { IntegrationService } from '@gitroom/nestjs-libraries/database/prisma/integrations/integration.service';
import { PostsService } from '@gitroom/nestjs-libraries/database/prisma/posts/posts.service';
import { GetPublishedPostsDto } from '@gitroom/nestjs-libraries/dtos/analytics/get.published.posts.dto';
import { GetChannelPostsDto } from '@gitroom/nestjs-libraries/dtos/analytics/get.channel.posts.dto';
import { GetPostInsightsDto } from '@gitroom/nestjs-libraries/dtos/analytics/get.post.insights.dto';

@ApiTags('Analytics')
@Controller('/analytics')
export class AnalyticsController {
  constructor(
    private _integrationService: IntegrationService,
    private _postsService: PostsService
  ) {}

  @Get('/posts/published')
  async getPublishedPosts(
    @GetOrgFromRequest() org: Organization,
    @Query() query: GetPublishedPostsDto
  ) {
    return this._postsService.getPublishedPostsSummary(org.id, query);
  }

  @Get('/channel-posts')
  async getChannelPosts(
    @GetOrgFromRequest() org: Organization,
    @Query() query: GetChannelPostsDto
  ) {
    return this._postsService.channelPosts(
      org.id,
      query.days,
      query.integration
    );
  }

  @Get('/channel-posts/insights')
  async getChannelPostInsights(
    @GetOrgFromRequest() org: Organization,
    @Query() query: GetPostInsightsDto
  ) {
    return this._postsService.channelPostInsights(
      org.id,
      query.integration,
      query.post
    );
  }

  @Get('/:integration')
  async getIntegration(
    @GetOrgFromRequest() org: Organization,
    @Param('integration') integration: string,
    @Query('date') date: string
  ) {
    return this._integrationService.checkAnalytics(org, integration, date);
  }

  @Get('/post/:postId')
  async getPostAnalytics(
    @GetOrgFromRequest() org: Organization,
    @Param('postId') postId: string,
    @Query('date') date: string
  ) {
    return this._postsService.checkPostAnalytics(org.id, postId, +date);
  }
}
