import { IsString, Matches, MaxLength } from 'class-validator';

// Tidlly analytics: one of a channel's posts on its network, by the
// network's id for it, for the post's detail view
export class GetPostInsightsDto {
  @IsString()
  @MaxLength(100)
  integration: string;

  // a network's post id (123_456, urn:li:ugcPost:1, dQw4w9WgXcQ): it goes
  // into the network's URLs
  @IsString()
  @MaxLength(200)
  @Matches(/^(?!\.+$)[\w.:-]+$/)
  post: string;
}
