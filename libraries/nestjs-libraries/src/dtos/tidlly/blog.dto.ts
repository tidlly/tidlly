import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsISO8601,
  IsObject,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

// ── Website: blog posts (admin console, Website › Blog) ─────────────────────
export class BlogImageDto {
  @IsString()
  @Matches(/^https?:\/\/\S+$/)
  @MaxLength(1000)
  url: string;

  @IsString()
  @MaxLength(300)
  alt: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  width?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  height?: number;
}

export class BlogFaqDto {
  @IsString()
  @MaxLength(300)
  title: string;

  @IsString()
  @MaxLength(3000)
  content: string;
}

export class BlogSourceDto {
  @IsString()
  @MaxLength(200)
  label: string;

  @IsUrl({ require_protocol: true, protocols: ['http', 'https'] })
  @MaxLength(1000)
  url: string;

  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  checked: string;
}

// A post as the editor saves it. `status` moves it: DRAFT takes it off the
// site, PUBLISHED puts it live now, SCHEDULED puts it live at `publishAt`.
// Without `status` the post keeps its state and only its content changes.
export class BlogPostDto {
  @IsString()
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  @MaxLength(80)
  slug: string;

  @IsIn(['en', 'ar'])
  lang: 'en' | 'ar';

  @IsIn(['news', 'article'])
  kind: 'news' | 'article';

  @IsString()
  @MinLength(1)
  @MaxLength(200)
  h1: string;

  @IsString()
  @MaxLength(2000)
  intro: string;

  // A TipTap document; the service keeps only the nodes the site draws
  @IsObject()
  content: Record<string, unknown>;

  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MaxLength(300, { each: true })
  takeaways: string[];

  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => BlogFaqDto)
  faq: BlogFaqDto[];

  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => BlogSourceDto)
  sources: BlogSourceDto[];

  @IsOptional()
  @ValidateNested()
  @Type(() => BlogImageDto)
  coverImage?: BlogImageDto | null;

  @IsIn(['green', 'gold', 'ink'])
  cover: 'green' | 'gold' | 'ink';

  @IsString()
  @MaxLength(40)
  coverText: string;

  @IsString()
  @MaxLength(120)
  title: string;

  @IsString()
  @MaxLength(320)
  description: string;

  @IsString()
  @MaxLength(100)
  focusKeyphrase: string;

  // The page this post was first published on; the landing site only links https
  @IsString()
  @ValidateIf((o) => o.canonicalUrl !== '')
  @IsUrl({ require_protocol: true, protocols: ['https'] })
  @MaxLength(1000)
  canonicalUrl: string;

  @IsString()
  @MaxLength(400)
  excerpt: string;

  @IsString()
  @MaxLength(120)
  ogTitle: string;

  @IsString()
  @MaxLength(320)
  ogDescription: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  translationId?: string | null;

  @IsOptional()
  @IsIn(['DRAFT', 'PUBLISHED', 'SCHEDULED'])
  status?: 'DRAFT' | 'PUBLISHED' | 'SCHEDULED';

  @ValidateIf((o) => o.status === 'SCHEDULED')
  @IsISO8601({ strict: true })
  publishAt?: string;
}
