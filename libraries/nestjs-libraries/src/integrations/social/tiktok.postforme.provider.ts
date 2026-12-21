import { SocialProvider } from '@gitroom/nestjs-libraries/integrations/social/social.integrations.interface';
import { PostForMeProvider } from '@gitroom/nestjs-libraries/integrations/social/postforme.provider';

// TikTok through Post for Me's audited TikTok app, while our own app waits
// for TikTok's audit. Switched off for the native "tiktok" channel later in
// Admin -> Channels.
export class TiktokPostForMeProvider
  extends PostForMeProvider
  implements SocialProvider
{
  identifier = 'tiktok-postforme';
  name = 'TikTok';
  protected platform = 'tiktok' as const;
}
