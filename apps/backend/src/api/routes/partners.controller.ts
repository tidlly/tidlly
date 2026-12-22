import { Body, Controller, Get, Post, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Organization, User } from '@prisma/client';
import { GetOrgFromRequest } from '@gitroom/nestjs-libraries/user/org.from.request';
import { GetUserFromRequest } from '@gitroom/nestjs-libraries/user/user.from.request';
import { PartnersService } from '@gitroom/nestjs-libraries/database/prisma/partners/partners.service';
import {
  ClaimReferralDto,
  PartnerApplicationDto,
  PartnerPayoutSettingsDto,
} from '@gitroom/nestjs-libraries/dtos/partners/partners.dto';

// Tidlly partners program for the current workspace (one program for every
// workspace): Invite & earn and the partner dashboard (/partners). 404 while
// the `affiliate` feature switch is off.
@ApiTags('Partners')
@Controller('/partners')
export class PartnersController {
  constructor(private _partners: PartnersService) {}

  @Get('/me')
  me(@GetOrgFromRequest() org: Organization, @GetUserFromRequest() user: User) {
    // @ts-ignore
    return this._partners.getMine(org, user.id, org?.users?.[0]?.role);
  }

  // Clicks, sign-ups and first payments per day, last 30 days
  @Get('/activity')
  activity(@GetOrgFromRequest() org: Organization) {
    return this._partners.activity(org.id);
  }

  // Top partners by commission earned, under made-up names
  @Get('/leaderboard')
  leaderboard(@GetOrgFromRequest() org: Organization) {
    return this._partners.leaderboard(org.id);
  }

  // The longer free trial of a workspace a partner brought (billing)
  @Get('/invited')
  invited(@GetOrgFromRequest() org: Organization) {
    return this._partners.invitedTrial(org.id);
  }

  // "Who invited you?" during the first days after sign-up
  @Post('/claim')
  claim(
    @GetOrgFromRequest() org: Organization,
    @GetUserFromRequest() user: User,
    @Body() body: ClaimReferralDto
  ) {
    return this._partners.claim(org, user.id, body.code);
  }

  // "Become a partner": a no-op now that every workspace is a partner; the
  // body is still checked for the screens that send it
  @Post('/apply')
  apply(
    @GetOrgFromRequest() org: Organization,
    @GetUserFromRequest() user: User,
    @Body() body: PartnerApplicationDto
  ) {
    return this._partners.apply(org, user);
  }

  // The workspace owner or an admin only (403 for other members)
  @Put('/payout')
  payout(
    @GetOrgFromRequest() org: Organization,
    @Body() body: PartnerPayoutSettingsDto
  ) {
    return this._partners.updatePayoutSettings(
      org.id,
      // @ts-ignore
      org?.users?.[0]?.role,
      body
    );
  }
}
