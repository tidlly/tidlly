import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { BlogService } from '@gitroom/nestjs-libraries/database/prisma/tidlly/blog.service';

// Public, unauthenticated: the blog posts written in the admin console that
// are live, for the landing site (apps/landing lib/blog.ts reads it every
// minute). Drafts and scheduled posts never leave the admin.
@ApiTags('Blog')
@Controller('/blog')
export class BlogController {
  constructor(private _blog: BlogService) {}

  @Get('/posts')
  posts() {
    return this._blog.publicList();
  }
}
