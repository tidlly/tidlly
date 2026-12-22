import { SocialProvider } from '@gitroom/nestjs-libraries/integrations/social/social.integrations.interface';
import { PostForMeProvider } from '@gitroom/nestjs-libraries/integrations/social/postforme.provider';

// TikTok Business accounts through Post for Me's TikTok for Business app
export class TiktokBusinessPostForMeProvider
  extends PostForMeProvider
  implements SocialProvider
{
  identifier = 'tiktok-business-postforme';
  name = 'TikTok\n(Business)';
  protected platform = 'tiktok_business' as const;
}
