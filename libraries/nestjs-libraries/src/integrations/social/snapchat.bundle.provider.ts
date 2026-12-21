import {
  PostDetails,
  SocialProvider,
} from '@gitroom/nestjs-libraries/integrations/social/social.integrations.interface';
import { ValidityMedia } from '@gitroom/nestjs-libraries/integrations/social.abstract';
import { BundleSocialProvider } from '@gitroom/nestjs-libraries/integrations/social/bundle.social.provider';
import { SnapchatDto } from '@gitroom/nestjs-libraries/dtos/posts/providers-settings/snapchat.dto';
import { hasExtension } from '@gitroom/helpers/utils/has.extension';
import { Rules } from '@gitroom/nestjs-libraries/chat/rules.description.decorator';

// Snapchat (Public Profile) through bundle.social's approved Snap app, while
// our own app waits for Snap's allowlist
@Rules(
  [
    'Snapchat needs exactly one attachment per post, and the account must have a Snapchat Public Profile.',
    'post_type "story" takes one MP4 video (5 to 300 seconds, at least 540x960) or one portrait picture (at least 540x960, 9:16 works best), and the post text is not shown on the story.',
    'post_type "spotlight" takes one MP4 video (5 to 180 seconds, at least 540x960), and the post text becomes the Spotlight description, up to 160 characters, hashtags allowed.',
  ].join(' ')
)
export class SnapchatBundleProvider
  extends BundleSocialProvider
  implements SocialProvider
{
  identifier = 'snapchat-bundle';
  name = 'Snapchat';
  protected bundleType = 'SNAPCHAT' as const;
  // pictures reach Snap as JPEG, whatever format they were uploaded in
  convertToJPEG = true;
  dto = SnapchatDto;

  defaultSettings() {
    return { post_type: 'story' };
  }

  // A Spotlight description (the post text) holds 160 characters. A story
  // doesn't show the text, but the editor can't tell the post types apart, so
  // both keep the same limit.
  maxLength() {
    return 160;
  }

  protected override connectErrors = {
    'snapchat-no-public-profile':
      'Your Snapchat account needs a Public Profile. Create one in the Snapchat app, then connect again.',
    'snapchat-not-enough-permissions':
      'Please allow the Public Profile permissions Snapchat asks for, then connect again.',
  };

  override async checkValidity(
    [firstPost]: Array<ValidityMedia[]>,
    settings: any
  ): Promise<string | true> {
    if ((firstPost?.length ?? 0) !== 1) {
      return 'Snapchat needs exactly one video or picture';
    }
    const isMp4 = hasExtension(firstPost[0]?.path, 'mp4');
    if (settings?.post_type === 'spotlight' && !isMp4) {
      return 'Spotlight needs an MP4 video';
    }
    // a story takes a picture or an MP4 video, other video formats fail on Snap
    if (
      ['mov', 'webm', 'm4v', 'avi', 'mkv'].some((ext) =>
        hasExtension(firstPost[0]?.path, ext)
      )
    ) {
      return 'Snapchat needs the video as an MP4';
    }

    // a story picture needs at least 540x960 (video sizes are checked by Snap)
    if (!isMp4) {
      const { width, height } = await this.getImageDimensions(
        firstPost[0]?.path
      );
      if (width < 540 || height < 960) {
        return `The picture is ${width}x${height}, Snapchat needs a portrait picture of at least 540x960`;
      }
    }

    return true;
  }

  protected profileUrl(username: string) {
    return `https://www.snapchat.com/add/${username}`;
  }

  // Snap gives a story no link of its own: the profile stays its link
  protected resolveWithoutLink() {
    return undefined;
  }

  protected async buildData(
    teamId: string,
    firstPost: PostDetails<SnapchatDto>,
    uploadIds: string[]
  ) {
    const spotlight = firstPost.settings?.post_type === 'spotlight';

    return {
      type: spotlight ? 'SPOTLIGHT' : 'STORY',
      uploadIds,
      ...(spotlight && firstPost.message
        ? { description: firstPost.message.slice(0, 160) }
        : {}),
    };
  }
}
