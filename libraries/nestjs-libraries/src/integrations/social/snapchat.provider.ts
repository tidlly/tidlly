import {
  AuthTokenDetails,
  MediaContent,
  PostDetails,
  PostResponse,
  SocialProvider,
} from '@gitroom/nestjs-libraries/integrations/social/social.integrations.interface';
import { Integration } from '@prisma/client';
import { createCipheriv, randomBytes } from 'crypto';
import { makeSecureId } from '@gitroom/nestjs-libraries/services/make.secure.id';
import {
  BadBody,
  RefreshToken,
  SocialAbstract,
  ValidityMedia,
} from '@gitroom/nestjs-libraries/integrations/social.abstract';
import { SnapchatDto } from '@gitroom/nestjs-libraries/dtos/posts/providers-settings/snapchat.dto';
import { Rules } from '@gitroom/nestjs-libraries/chat/rules.description.decorator';
import { hasExtension } from '@gitroom/helpers/utils/has.extension';

const SNAP_API = 'https://businessapi.snapchat.com';

@Rules(
  [
    'Snapchat needs exactly one attachment per post.',
    'post_type "story" takes one MP4 video (5 to 300 seconds) or one picture, and the post text is not shown on the story.',
    'post_type "spotlight" takes one MP4 video (5 to 300 seconds), and the post text becomes the Spotlight description, up to 160 characters, hashtags allowed.',
  ].join(' ')
)
export class SnapchatProvider extends SocialAbstract implements SocialProvider {
  identifier = 'snapchat';
  name = 'Snapchat';
  isBetweenSteps = false;
  scopes = ['snapchat-profile-api'];
  // every upload holds a part of up to 32 MB in memory
  override maxConcurrentJob = 3;
  // pictures reach Snap as JPEG, whatever format they were uploaded in
  convertToJPEG = true;
  editor = 'normal' as const;
  dto = SnapchatDto;

  // Snap takes the encrypted media in parts of up to 32 MB, up to 1 GB in
  // total. The media is read in smaller ranges to keep memory low.
  private static readonly PART_SIZE = 32 * 1024 * 1024;
  private static readonly READ_SIZE = 8 * 1024 * 1024;
  private static readonly MAX_MEDIA_SIZE = 1024 * 1024 * 1024;

  defaultSettings() {
    return { post_type: 'story' };
  }

  // A Spotlight description (the post text) holds 160 characters. A story
  // doesn't show the text, but the editor can't tell the post types apart, so
  // both keep the same limit.
  maxLength() {
    return 160;
  }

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
    return true;
  }

  public override handleErrors(
    body: string,
    status: number
  ):
    | {
        type: 'refresh-token' | 'bad-body';
        value: string;
      }
    | undefined {
    // Snap names no error code for an expired token, the status tells it
    if (status === 401) {
      return {
        type: 'refresh-token' as const,
        value: 'Your Snapchat login expired, please reconnect the channel',
      };
    }

    // The app isn't allowlisted for the Public Profile API, or the profile
    // didn't authorize it: a new token can't change that
    if (
      status === 403 ||
      body.indexOf('AUTHORIZATION_PERMISSION_DENIED') > -1
    ) {
      return {
        type: 'bad-body' as const,
        value:
          "Snapchat hasn't allowed this app to post yet, or this Public Profile hasn't authorized it. Please try again later or reconnect the channel.",
      };
    }

    // A repeated publish of the same media: Snap completes the first one on
    // its own, so it must never be sent again
    if (body.indexOf('MEDIA_POSTING_ALREADY_IN_PROGRESS') > -1) {
      return {
        type: 'bad-body' as const,
        value:
          'Snapchat is already publishing this post, it will appear on your profile shortly',
      };
    }

    if (body.indexOf('MEDIA_EXPIRED') > -1) {
      return {
        type: 'bad-body' as const,
        value:
          'The upload expired on Snapchat before it was posted, please post it again',
      };
    }

    if (body.indexOf('MEDIA_INVALID') > -1) {
      return {
        type: 'bad-body' as const,
        value:
          'Snapchat could not use this media. Use an MP4 video of 5 to 300 seconds, or a picture of up to 4320x7680 pixels.',
      };
    }

    return undefined;
  }

  async generateAuthUrl() {
    const state = makeSecureId(16);
    return {
      url:
        'https://accounts.snapchat.com/login/oauth2/authorize' +
        '?response_type=code' +
        `&client_id=${process.env.SNAPCHAT_CLIENT_ID}` +
        `&redirect_uri=${encodeURIComponent(
          `${process.env.FRONTEND_URL}/integrations/social/snapchat`
        )}` +
        `&scope=${encodeURIComponent(this.scopes.join(' '))}` +
        `&state=${state}`,
      codeVerifier: state,
      state,
    };
  }

  async authenticate(params: {
    code: string;
    codeVerifier: string;
    refresh?: string;
  }) {
    const { access_token, refresh_token, expires_in } = await (
      await fetch('https://accounts.snapchat.com/login/oauth2/access_token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          client_id: process.env.SNAPCHAT_CLIENT_ID!,
          client_secret: process.env.SNAPCHAT_CLIENT_SECRET!,
          code: params.code,
          redirect_uri: `${process.env.FRONTEND_URL}/integrations/social/snapchat`,
        }),
      })
    ).json();

    if (!access_token) {
      return 'Snapchat did not accept the login, please try again';
    }

    // v1 posts to the one Public Profile of this Snapchat login
    const response = await fetch(`${SNAP_API}/v1/public_profiles/my_profile`, {
      headers: {
        Authorization: `Bearer ${access_token}`,
      },
    });
    const profile = await response.json().catch((): any => ({}));

    if (response.status === 403) {
      return "Snapchat hasn't allowed this app to use Public Profiles yet, please try again later";
    }

    if (
      profile?.request_status !== 'SUCCESS' ||
      !profile?.public_profile?.id
    ) {
      return "We couldn't find a Public Profile for this Snapchat account. Create one in the Snapchat app, then connect again.";
    }

    const { id, display_name, snap_user_name, logo_urls } =
      profile.public_profile;

    return {
      id,
      name: display_name || snap_user_name,
      accessToken: access_token,
      refreshToken: refresh_token,
      // Snap's access tokens last an hour
      expiresIn: Math.min(Number(expires_in) || 3600, 3600),
      picture: logo_urls?.original_logo_url || '',
      username: snap_user_name,
    };
  }

  // The refresh only replaces the tokens, the channel keeps its own id, name
  // and picture, so the profile isn't read again
  async refreshToken(refreshToken: string): Promise<AuthTokenDetails> {
    const { access_token, refresh_token, expires_in } = await (
      await fetch('https://accounts.snapchat.com/login/oauth2/access_token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          grant_type: 'refresh_token',
          refresh_token: refreshToken,
          client_id: process.env.SNAPCHAT_CLIENT_ID!,
          client_secret: process.env.SNAPCHAT_CLIENT_SECRET!,
        }),
      })
    ).json();

    return {
      id: '',
      name: '',
      picture: '',
      username: '',
      accessToken: access_token,
      refreshToken: refresh_token || refreshToken,
      expiresIn: Math.min(Number(expires_in) || 3600, 3600),
    };
  }

  async post(
    id: string,
    accessToken: string,
    postDetails: PostDetails<SnapchatDto>[],
    integration: Integration
  ): Promise<PostResponse[]> {
    const [firstPost] = postDetails;
    const mediaId = await this.uploadMedia(
      id,
      accessToken,
      firstPost.id,
      firstPost.media![0]
    );
    const profileUrl = `https://www.snapchat.com/add/${integration.profile}`;

    if (firstPost.settings?.post_type === 'spotlight') {
      const { spotlight_id } = await this.publish(
        `${SNAP_API}/v1/public_profiles/${id}/spotlights`,
        accessToken,
        {
          media_id: mediaId,
          ...(firstPost.message ? { description: firstPost.message } : {}),
          // Snap only documents en_US, a locale it doesn't take would fail
          // the post
          locale: 'en_US',
        }
      );

      return [
        {
          id: firstPost.id,
          postId: spotlight_id || mediaId,
          releaseURL: spotlight_id
            ? `https://www.snapchat.com/spotlight/${spotlight_id}`
            : profileUrl,
          status: 'success',
        },
      ];
    }

    // A story returns no id: the media id stands for it, and it shows on the
    // profile. The text is not sent as a caption (captions take no Arabic or
    // emoji and force 9:16).
    await this.publish(
      `${SNAP_API}/v1/public_profiles/${id}/stories`,
      accessToken,
      { media_id: mediaId }
    );

    return [
      {
        id: firstPost.id,
        postId: mediaId,
        releaseURL: profileUrl,
        status: 'success',
      },
    ];
  }

  // Snap wants the whole file encrypted with AES-256-CBC (the same bytes as
  // `openssl enc -aes-256-cbc -nosalt`, Node pads with PKCS#7 by default) and
  // the ciphertext uploaded in parts. The cipher runs over ranged reads, so the
  // whole file is never in memory.
  private async uploadMedia(
    profileId: string,
    accessToken: string,
    name: string,
    { path, type }: MediaContent
  ): Promise<string> {
    const { PART_SIZE, READ_SIZE, MAX_MEDIA_SIZE } = SnapchatProvider;
    const size = await this.mediaSize(path, 'snapchat');
    // the padding adds 1 to 16 bytes
    if (size + 16 - (size % 16) > MAX_MEDIA_SIZE) {
      throw new BadBody(
        'snapchat',
        JSON.stringify({ size }),
        '{}',
        'Snapchat takes media of up to 1 GB'
      );
    }

    const key = randomBytes(32);
    const iv = randomBytes(16);
    const { media_id, add_path, finalize_path } = await this.snapRequest(
      `${SNAP_API}/v1/public_profiles/${profileId}/media`,
      accessToken,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: type === 'video' ? 'VIDEO' : 'IMAGE',
          name,
          key: key.toString('base64'),
          iv: iv.toString('base64'),
        }),
      }
    );

    const cipher = createCipheriv('aes-256-cbc', key, iv);
    let encrypted = Buffer.alloc(0);
    let partNumber = 0;
    for (let start = 0; start < size; start += READ_SIZE) {
      const end = Math.min(start + READ_SIZE, size) - 1;
      const last = end === size - 1;
      encrypted = Buffer.concat([
        encrypted,
        cipher.update(await this.mediaChunk(path, start, end, 'snapchat')),
        ...(last ? [cipher.final()] : []),
      ]);

      // a full part goes as soon as it's ready, the rest after the last read
      while (
        encrypted.length >= PART_SIZE ||
        (last && encrypted.length > 0)
      ) {
        const form = new FormData();
        form.append('action', 'ADD');
        form.append(
          'file',
          new Blob([encrypted.subarray(0, PART_SIZE)]),
          `${name}.part${++partNumber}`
        );
        form.append('part_number', String(partNumber));
        // the paths carry Snap's region prefix (/us/...), used as returned
        await this.snapRequest(`${SNAP_API}${add_path}`, accessToken, {
          method: 'POST',
          body: form,
        });
        encrypted = encrypted.subarray(PART_SIZE);
      }
    }

    const finalize = new FormData();
    finalize.append('action', 'FINALIZE');
    await this.snapRequest(`${SNAP_API}${finalize_path}`, accessToken, {
      method: 'POST',
      body: finalize,
    });

    return media_id;
  }

  // this.fetch sends a publish that answered 500 or 429 again, with the same
  // media_id. When the first one went through, Snap refuses the repeat with
  // MEDIA_POSTING_ALREADY_IN_PROGRESS and completes the first on its own, so
  // the post is published and must not fail (the user would post it twice).
  private async publish(url: string, accessToken: string, body: object) {
    try {
      return await this.snapRequest(url, accessToken, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });
    } catch (err) {
      if (
        err instanceof BadBody &&
        JSON.stringify(err.details || []).indexOf(
          'MEDIA_POSTING_ALREADY_IN_PROGRESS'
        ) > -1
      ) {
        return {};
      }
      if (err instanceof BadBody || err instanceof RefreshToken) {
        throw err;
      }
      // The connection dropped with the publish already sent: Snap may have
      // posted it. A retry would upload new media and post it a second time,
      // so this fails without a retry.
      throw new BadBody(
        'snapchat',
        JSON.stringify({ error: String((err as Error)?.message || err) }),
        Buffer.from('{}'),
        "We couldn't confirm that Snapchat published this post. Check your Snapchat profile before posting it again."
      );
    }
  }

  // Snap reports a failure in the body (request_status ERROR with an
  // error_code and a display_message), at times with a 200 that this.fetch
  // lets through. Only a 401 is treated as an expired login: Snap documents no
  // error code for it in the body.
  private async snapRequest(
    url: string,
    accessToken: string,
    init: RequestInit
  ) {
    const response = await this.fetch(
      url,
      {
        ...init,
        headers: {
          ...(init.headers as Record<string, string>),
          Authorization: `Bearer ${accessToken}`,
        },
      },
      'snapchat'
    );
    const text = await response.text();
    let json: any = {};
    try {
      json = JSON.parse(text);
    } catch (err) {
      // not JSON: fails the request_status check below
    }

    if (json?.request_status !== 'SUCCESS') {
      throw new BadBody(
        'snapchat',
        text,
        '{}',
        this.handleErrors(text, response.status)?.value ||
          json?.display_message ||
          'Snapchat did not accept the post'
      );
    }

    return json;
  }
}
