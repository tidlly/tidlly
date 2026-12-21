import { IsDefined, IsIn } from 'class-validator';
import { JSONSchema } from 'class-validator-jsonschema';

export class SnapchatDto {
  @IsIn(['story', 'spotlight'])
  @IsDefined()
  @JSONSchema({
    description:
      '"story" posts one video or one picture to the Public Profile story and does not show the post text. "spotlight" posts one MP4 video to Spotlight with the post text as its description (up to 160 characters).',
  })
  post_type: 'story' | 'spotlight';
}
