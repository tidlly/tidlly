// Tidlly services registered in the global DatabaseModule (one spread there
// keeps the upstream file diff to two lines).
import { PlatformSettingsRepository } from '@gitroom/nestjs-libraries/database/prisma/tidlly/platform-settings.repository';
import { PlatformSettingsService } from '@gitroom/nestjs-libraries/database/prisma/tidlly/platform-settings.service';
import { ProviderSettingsRepository } from '@gitroom/nestjs-libraries/database/prisma/tidlly/provider-settings.repository';
import { ProviderSettingsService } from '@gitroom/nestjs-libraries/database/prisma/tidlly/provider-settings.service';
import { PlansRepository } from '@gitroom/nestjs-libraries/database/prisma/tidlly/plans.repository';
import { PlansService } from '@gitroom/nestjs-libraries/database/prisma/tidlly/plans.service';
import { AdminConsoleRepository } from '@gitroom/nestjs-libraries/database/prisma/tidlly/admin-console.repository';
import { AdminConsoleService } from '@gitroom/nestjs-libraries/database/prisma/tidlly/admin-console.service';
import { ProviderCredentialsRepository } from '@gitroom/nestjs-libraries/database/prisma/tidlly/provider-credentials.repository';
import { ProviderCredentialsService } from '@gitroom/nestjs-libraries/database/prisma/tidlly/provider-credentials.service';
import { PartnersRepository } from '@gitroom/nestjs-libraries/database/prisma/partners/partners.repository';
import { PartnersService } from '@gitroom/nestjs-libraries/database/prisma/partners/partners.service';
import { AccessRepository } from '@gitroom/nestjs-libraries/database/prisma/tidlly/access.repository';
import { AccessService } from '@gitroom/nestjs-libraries/database/prisma/tidlly/access.service';
import { BlogRepository } from '@gitroom/nestjs-libraries/database/prisma/tidlly/blog.repository';
import { BlogService } from '@gitroom/nestjs-libraries/database/prisma/tidlly/blog.service';

export const TIDLLY_DATABASE_PROVIDERS = [
  PlatformSettingsRepository,
  PlatformSettingsService,
  ProviderSettingsRepository,
  ProviderSettingsService,
  PlansRepository,
  PlansService,
  AdminConsoleRepository,
  AdminConsoleService,
  ProviderCredentialsRepository,
  ProviderCredentialsService,
  PartnersRepository,
  PartnersService,
  AccessRepository,
  AccessService,
  BlogRepository,
  BlogService,
];
