import {
  MediaContent,
  PostDetails,
  SocialProvider,
} from '@gitroom/nestjs-libraries/integrations/social/social.integrations.interface';
import { ValidityMedia } from '@gitroom/nestjs-libraries/integrations/social.abstract';
import { BundleSocialProvider } from '@gitroom/nestjs-libraries/integrations/social/bundle.social.provider';
import { TikTokDto } from '@gitroom/nestjs-libraries/dtos/posts/providers-settings/tiktok.dto';
import { hasExtension } from '@gitroom/helpers/utils/has.extension';
import { Integration } from '@prisma/client';
import { Rules } from '@gitroom/nestjs-libraries/chat/rules.description.decorator';
import { Tool } from '@gitroom/nestjs-libraries/integrations/tool.decorator';

// TikTok through bundle.social's approved TikTok app, while our own app waits
// for TikTok's audit. Switched off for the native "tiktok" channel later in
// Admin -> Channels.
@Rules(
  [
    'TikTok can have one video or one picture or multiple pictures (up to 35), it cannot be without an attachment.',
    'content_posting_method=DIRECT_POST publishes the post to the account. content_posting_method=UPLOAD does NOT publish: it only sends the media to the user inbox of the TikTok app as a draft, where the user must manually complete and publish it. Use DIRECT_POST unless the user explicitly asks to review or edit the post inside the TikTok app first.',
    'With content_posting_method=UPLOAD, TikTok ignores every setting except the title / post content. Never tell the user that video_made_with_ai, privacy_level, duet, stitch, comment, autoAddMusic, brand_content_toggle or brand_organic_toggle will be applied in UPLOAD mode. If the user asks for any of those settings, tell them it requires DIRECT_POST.',
    'privacy_level must be one of the levels the creatorInfo function returns.',
    'video_made_with_ai, duet and stitch apply to video posts only, autoAddMusic to photo posts only.',
  ].join(' ')
)
export class TiktokBundleProvider
  extends BundleSocialProvider
  implements SocialProvider
{
  identifier = 'tiktok-bundle';
  directory = true;
  name = 'TikTok';
  protected bundleType = 'TIKTOK' as const;
  // TikTok photo posts take JPG or WebP only
  convertToJPEG = true;
  dto = TikTokDto;
  maxLength() {
    // video caption limit (photo captions allow 4,000)
    return 2200;
  }

  protected override connectErrors = {
    'tiktok-not-enough-permissions':
      'Please allow every permission TikTok asks for, then connect again.',
  };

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

    // oversized pictures are scaled down by bundle.social (autoScale)
    return true;
  }

  protected profileUrl(username: string) {
    return `https://www.tiktok.com/@${username}`;
  }

  // the TikTok video id is in the link: bundle.social's own id field holds
  // the publish id (v_pub_...) until the post is public
  protected override platformPostId(external: any) {
    return external?.permalink?.match(/\/(?:video|photo)\/(\d+)/)?.[1];
  }

  protected resolveWithoutLink(settings: any) {
    // a draft nobody posted publicly yet keeps the profile
    if (settings?.content_posting_method === 'UPLOAD') {
      return undefined;
    }

    // TikTok gives no public link to a private post
    if (
      ['SELF_ONLY', 'MUTUAL_FOLLOW_FRIENDS'].includes(settings?.privacy_level)
    ) {
      return { unavailable: true as const };
    }

    return { pending: true as const };
  }

  // What TikTok lets this creator do now: the composer only offers these
  @Tool({
    description:
      'Load the TikTok creator info: the account name, the privacy levels this account may use and which interactions (comments, duet, stitch) are turned off in the creator settings',
    dataSchema: [],
  })
  async creatorInfo(
    accessToken: string,
    data?: any,
    id?: string,
    integration?: Integration
  ) {
    const settings = await this.bundle(
      `/misc/tiktok/post-settings?teamId=${encodeURIComponent(accessToken)}`
    );

    return {
      nickname: integration?.name || '',
      username: integration?.profile || '',
      privacyLevelOptions: (settings?.privacyLevelOptions || []) as string[],
      commentDisabled: !!settings?.commentDisabled,
      duetDisabled: !!settings?.duetDisabled,
      stitchDisabled: !!settings?.stitchDisabled,
    };
  }

  // A custom cover must be a bundle.social upload, a frame offset otherwise.
  // A cover that can't be uploaded falls back to TikTok's default frame.
  private async cover(teamId: string, video?: MediaContent) {
    if (video?.thumbnail) {
      try {
        const upload = await this.upload(teamId, video.thumbnail);
        if (upload.url) {
          return { thumbnail: upload.url };
        }
      } catch (err) {
        console.log(
          'Could not upload the TikTok cover, posting without it:',
          err
        );
      }
    }

    return video?.thumbnailTimestamp
      ? { thumbnailOffset: video.thumbnailTimestamp }
      : {};
  }

  protected async buildData(
    teamId: string,
    firstPost: PostDetails<TikTokDto>,
    uploadIds: string[]
  ) {
    const settings = firstPost.settings || ({} as TikTokDto);
    const isPhoto = !hasExtension(firstPost.media?.[0]?.path, 'mp4');
    // UPLOAD does not publish, it sends a draft to the TikTok inbox: only an
    // explicit UPLOAD selects it
    const draft = settings.content_posting_method === 'UPLOAD';

    return {
      type: isPhoto ? 'IMAGE' : 'VIDEO',
      ...(firstPost.message ? { text: firstPost.message } : {}),
      uploadIds,
      privacy: settings.privacy_level || 'PUBLIC_TO_EVERYONE',
      disableComments: !this.assetBoolean(settings.comment),
      isBrandContent: this.assetBoolean(settings.brand_content_toggle),
      isOrganicBrandContent: this.assetBoolean(settings.brand_organic_toggle),
      uploadToDraft: draft,
      ...(isPhoto
        ? {
            ...(settings.title ? { title: settings.title.slice(0, 90) } : {}),
            photoCoverIndex: 0,
            autoAddMusic: !draft && settings.autoAddMusic === 'yes',
            // pictures over 1080x1920 are refused unless scaled down
            autoScale: true,
          }
        : {
            disableDuet: !this.assetBoolean(settings.duet),
            disableStitch: !this.assetBoolean(settings.stitch),
            isAiGenerated: this.assetBoolean(settings.video_made_with_ai),
            ...(await this.cover(teamId, firstPost.media?.[0])),
          }),
    };
  }
}
