import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PlatformSettingsService } from '@gitroom/nestjs-libraries/database/prisma/tidlly/platform-settings.service';
import { PlansService } from '@gitroom/nestjs-libraries/database/prisma/tidlly/plans.service';
import { AuthService } from '@gitroom/backend/services/auth/auth.service';
import { AccessService } from '@gitroom/nestjs-libraries/database/prisma/tidlly/access.service';

// Public, unauthenticated instance settings the app reads on load: registration
// mode (sign-up page), feature switches (navigation), branding, the plans
// the pricing page shows, and which social sign-in buttons to show (keys set
// and not switched off in /admin, booleans). Nothing secret or per-user is
// returned.
@ApiTags('Instance')
@Controller('/instance')
export class InstanceController {
  constructor(
    private _settings: PlatformSettingsService,
    private _plans: PlansService,
    private _authService: AuthService,
    private _access: AccessService
  ) {}

  @Get('/settings')
  async settings() {
    const [
      settings,
      plans,
      pricing,
      founder,
      paymentsEnabled,
      freePlan,
      login,
    ] = await Promise.all([
      this._settings.getPublicSettings(),
      this._plans.getPublicPlans(),
      this._plans.getPricing(),
      this._plans.getFounderOffer(),
      this._access.paymentsEnabled(),
      this._access.publicFreePlan(),
      this._authService.loginProviders(),
    ]);
    // `founder`: whether founder prices are charged now and how many spots
    // are left, for the pricing page's offer line. `billing.enabled`: payments
    // are on (Stripe keys and the /admin switch); the app hides all billing
    // UI otherwise. `freePlan`: the free plan's limits for the pricing page's
    // Free card (null: no free plan).
    return {
      ...settings,
      plans,
      pricing,
      founder,
      freePlan,
      billing: { enabled: paymentsEnabled },
      login,
    };
  }
}
