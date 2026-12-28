import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

// Tidlly analytics: the channels' own posts on the networks, from `days` ago
// (for one channel, or every channel without `integration`)
export class GetChannelPostsDto {
  @IsOptional()
  @IsString()
  integration?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(366)
  days: number;
}
