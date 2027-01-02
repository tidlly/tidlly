import { Injectable } from '@nestjs/common';
import {
  PrismaRepository,
  PrismaTransaction,
} from '@gitroom/nestjs-libraries/database/prisma/prisma.service';
import { Prisma } from '@prisma/client';

// What the admin editor reads of a post (everything but who wrote it)
const BLOG_SELECT = {
  id: true,
  slug: true,
  lang: true,
  kind: true,
  status: true,
  publishAt: true,
  h1: true,
  intro: true,
  content: true,
  takeaways: true,
  faq: true,
  sources: true,
  coverImage: true,
  cover: true,
  coverText: true,
  title: true,
  description: true,
  focusKeyphrase: true,
  canonicalUrl: true,
  excerpt: true,
  ogTitle: true,
  ogDescription: true,
  translationId: true,
  updatedAt: true,
} satisfies Prisma.BlogPostSelect;

// The admin list: no bodies
const BLOG_LIST_SELECT = {
  id: true,
  slug: true,
  lang: true,
  kind: true,
  status: true,
  publishAt: true,
  h1: true,
  coverImage: true,
  cover: true,
  coverText: true,
  translationId: true,
  updatedAt: true,
} satisfies Prisma.BlogPostSelect;

// What the landing site may read of a live post: listed here on purpose, so a
// column added later stays private until it's added
const BLOG_PUBLIC_SELECT = {
  id: true,
  slug: true,
  lang: true,
  kind: true,
  publishAt: true,
  h1: true,
  intro: true,
  content: true,
  takeaways: true,
  faq: true,
  sources: true,
  coverImage: true,
  cover: true,
  coverText: true,
  title: true,
  description: true,
  canonicalUrl: true,
  excerpt: true,
  ogTitle: true,
  ogDescription: true,
  translationId: true,
  updatedAt: true,
} satisfies Prisma.BlogPostSelect;

export type BlogPostRow = Prisma.BlogPostGetPayload<{ select: typeof BLOG_SELECT }>;
export type BlogPostSummaryRow = Prisma.BlogPostGetPayload<{ select: typeof BLOG_LIST_SELECT }>;

export type BlogPostData = Omit<BlogPostRow, 'id' | 'updatedAt'>;

// The JSON columns as Prisma writes them; no cover image is a database null
const columns = (data: BlogPostData) => ({
  ...data,
  content: data.content as Prisma.InputJsonValue,
  takeaways: data.takeaways as Prisma.InputJsonValue,
  faq: data.faq as Prisma.InputJsonValue,
  sources: data.sources as Prisma.InputJsonValue,
  coverImage: data.coverImage === null ? Prisma.DbNull : (data.coverImage as Prisma.InputJsonValue),
});

// Blog posts written in the admin console. Every write returns the editor's
// fields only (BLOG_SELECT) or just the id.
@Injectable()
export class BlogRepository {
  constructor(
    private _post: PrismaRepository<'blogPost'>,
    private _transaction: PrismaTransaction
  ) {}

  list() {
    return this._post.model.blogPost.findMany({
      orderBy: { updatedAt: 'desc' },
      select: BLOG_LIST_SELECT,
    });
  }

  get(id: string) {
    return this._post.model.blogPost.findUnique({
      where: { id },
      select: BLOG_SELECT,
    });
  }

  getBySlug(lang: string, slug: string) {
    return this._post.model.blogPost.findUnique({
      where: { lang_slug: { lang, slug } },
      select: { id: true },
    });
  }

  // Live: published, and its time has come (a later one is scheduled)
  listLive(now: Date) {
    return this._post.model.blogPost.findMany({
      where: { status: 'PUBLISHED', publishAt: { lte: now } },
      orderBy: { publishAt: 'desc' },
      select: BLOG_PUBLIC_SELECT,
    });
  }

  // Creates or updates a post and keeps its language link going both ways, in
  // one transaction: the other post points back at this one, and any post
  // that pointed at either of them before lets go
  save(id: string | null, data: BlogPostData, userId: string) {
    return this._transaction.model.$transaction(async (tx) => {
      const saved = id
        ? await tx.blogPost.update({
            where: { id },
            data: { ...columns(data), updatedById: userId },
            select: BLOG_SELECT,
          })
        : await tx.blogPost.create({
            data: { ...columns(data), createdById: userId, updatedById: userId },
            select: BLOG_SELECT,
          });
      const other = data.translationId;
      await tx.blogPost.updateMany({
        where: { translationId: saved.id, ...(other ? { id: { not: other } } : {}) },
        data: { translationId: null },
      });
      if (other) {
        await tx.blogPost.updateMany({
          where: { translationId: other, id: { not: saved.id } },
          data: { translationId: null },
        });
        await tx.blogPost.update({
          where: { id: other },
          data: { translationId: saved.id },
          select: { id: true },
        });
      }
      return saved;
    });
  }

  delete(id: string) {
    return this._transaction.model.$transaction(async (tx) => {
      await tx.blogPost.updateMany({
        where: { translationId: id },
        data: { translationId: null },
      });
      return tx.blogPost.delete({ where: { id }, select: { id: true } });
    });
  }
}
