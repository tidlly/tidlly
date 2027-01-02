import { HttpException, Injectable } from '@nestjs/common';
import { BlogPostDto } from '@gitroom/nestjs-libraries/dtos/tidlly/blog.dto';
import {
  BlogPostData,
  BlogPostRow,
  BlogPostSummaryRow,
  BlogRepository,
} from '@gitroom/nestjs-libraries/database/prisma/tidlly/blog.repository';

// A TipTap (ProseMirror) document node, as the editor sends it
interface BlogNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: BlogNode[];
  text?: string;
  marks?: { type: string; attrs?: Record<string, unknown> }[];
}

// What the landing site draws; anything else in a saved body is dropped
const NODES = new Set([
  'doc',
  'paragraph',
  'heading',
  'text',
  'bulletList',
  'orderedList',
  'listItem',
  'blockquote',
  'codeBlock',
  'horizontalRule',
  'hardBreak',
  'image',
]);
const MARKS = new Set(['bold', 'italic', 'code', 'link']);
// Under the 5mb JSON limit main.ts gives /admin/console/blog
const MAX_DOC = 4_000_000;

// Same rule as the landing site's renderer: no protocol-relative //host or
// /\host, no whitespace (browsers drop tabs and newlines inside a URL)
const safeHref = (href: unknown) =>
  typeof href === 'string' && /^(https?:\/\/\S+|mailto:\S+|\/(?![/\\])\S*)$/.test(href);
const safeSrc = (src: unknown) => typeof src === 'string' && /^https?:\/\/\S+$/.test(src);
const text = (value: unknown, max: number) => (typeof value === 'string' ? value.slice(0, max) : '');
const size = (value: unknown) => (Number.isInteger(value) && (value as number) > 0 ? (value as number) : null);

const sanitize = (node: BlogNode, depth = 0): BlogNode | null => {
  if (!node || typeof node !== 'object' || !NODES.has(node.type) || depth > 24) return null;
  if (node.type === 'text') {
    const value = text(node.text, 20000);
    if (!value) return null;
    const marks = (Array.isArray(node.marks) ? node.marks : [])
      .filter((m) => MARKS.has(m?.type) && (m.type !== 'link' || safeHref(m.attrs?.href)))
      .map((m) => (m.type === 'link' ? { type: 'link', attrs: { href: m.attrs!.href as string } } : { type: m.type }));
    return { type: 'text', text: value, ...(marks.length ? { marks } : {}) };
  }
  if (node.type === 'image') {
    if (!safeSrc(node.attrs?.src)) return null;
    return {
      type: 'image',
      attrs: {
        src: node.attrs!.src as string,
        alt: text(node.attrs?.alt, 300),
        caption: text(node.attrs?.caption, 300),
        width: size(node.attrs?.width),
        height: size(node.attrs?.height),
      },
    };
  }
  const attrs =
    node.type === 'heading'
      ? { level: node.attrs?.level === 3 ? 3 : 2 }
      : node.type === 'orderedList' && size(node.attrs?.start)
        ? { start: size(node.attrs?.start) }
        : undefined;
  const content = (Array.isArray(node.content) ? node.content : [])
    .map((child) => sanitize(child, depth + 1))
    .filter((child): child is BlogNode => !!child);
  return { type: node.type, ...(attrs ? { attrs } : {}), ...(content.length ? { content } : {}) };
};

const walk = (node: BlogNode | undefined, visit: (n: BlogNode) => void) => {
  if (!node) return;
  visit(node);
  node.content?.forEach((child) => walk(child, visit));
};

const words = (doc: BlogNode) => {
  let all = '';
  walk(doc, (n) => {
    all += n.type === 'text' ? n.text : ' ';
  });
  return all.trim() ? all.trim().split(/\s+/).length : 0;
};

export type BlogStatus = 'DRAFT' | 'SCHEDULED' | 'PUBLISHED';

@Injectable()
export class BlogService {
  constructor(private _blog: BlogRepository) {}

  // A PUBLISHED post whose time hasn't come is scheduled
  private statusOf(row: Pick<BlogPostRow, 'status' | 'publishAt'>, now = new Date()): BlogStatus {
    if (row.status === 'DRAFT' || !row.publishAt) return 'DRAFT';
    return row.publishAt > now ? 'SCHEDULED' : 'PUBLISHED';
  }

  private toAdmin<T extends BlogPostSummaryRow>(row: T) {
    return {
      ...row,
      status: this.statusOf(row),
      publishAt: row.publishAt ? row.publishAt.toISOString() : null,
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  async adminList() {
    return (await this._blog.list()).map((row) => this.toAdmin(row));
  }

  async adminGet(id: string) {
    const row = await this._blog.get(id);
    if (!row) throw new HttpException('Post not found', 404);
    return this.toAdmin(row);
  }

  create(userId: string, body: BlogPostDto) {
    return this.save(null, userId, body);
  }

  async update(userId: string, id: string, body: BlogPostDto) {
    const existing = await this._blog.get(id);
    if (!existing) throw new HttpException('Post not found', 404);
    return this.save(existing, userId, body);
  }

  async remove(id: string) {
    const existing = await this._blog.get(id);
    if (!existing) throw new HttpException('Post not found', 404);
    return this._blog.delete(id);
  }

  // What still stops the post going live (the editor shows the same list)
  private missing(data: BlogPostData) {
    const images: string[] = [];
    walk(data.content as unknown as BlogNode, (n) => n.type === 'image' && images.push(String(n.attrs?.alt || '').trim()));
    const cover = data.coverImage as { alt?: string } | null;
    return [
      !data.h1.trim() && 'a headline',
      !data.intro.trim() && 'an intro',
      words(data.content as unknown as BlogNode) < 30 && 'body text (at least 30 words)',
      !data.description.trim() && 'a search description',
      (cover ? !cover.alt?.trim() : !data.coverText.trim()) && (cover ? 'alt text on the cover image' : 'cover words'),
      images.some((alt) => !alt) && 'alt text on every image',
      data.lang === 'ar' && !cover && !data.ogTitle.trim() && 'an English share title',
    ].filter((x): x is string => !!x);
  }

  private async save(existing: BlogPostRow | null, userId: string, body: BlogPostDto) {
    const now = new Date();
    const root = body.content as unknown as BlogNode;
    const content = (root?.type === 'doc' && sanitize(root)) || { type: 'doc' };
    if (JSON.stringify(content).length > MAX_DOC) {
      throw new HttpException('The post is too long to save.', 400);
    }

    const live = !!existing && this.statusOf(existing, now) === 'PUBLISHED';
    let status = existing?.status ?? 'DRAFT';
    let publishAt = existing?.publishAt ?? null;
    if (body.status === 'DRAFT') {
      status = 'DRAFT';
      publishAt = null;
    } else if (body.status === 'PUBLISHED') {
      status = 'PUBLISHED';
      publishAt = live ? existing!.publishAt : now;
    } else if (body.status === 'SCHEDULED') {
      const at = new Date(body.publishAt!);
      if (!(at.getTime() > now.getTime() + 60_000)) {
        throw new HttpException('Pick a time at least a minute from now.', 400);
      }
      status = 'PUBLISHED';
      publishAt = at;
    }

    if (live && (body.slug !== existing!.slug || body.lang !== existing!.lang)) {
      throw new HttpException('The web address and language can’t change once a post is live.', 400);
    }
    const clash = await this._blog.getBySlug(body.lang, body.slug);
    if (clash && clash.id !== existing?.id) {
      throw new HttpException('Another post in this language uses this address.', 400);
    }

    // The other-language version must be another post, in the other language
    let translationId = body.translationId || null;
    if (translationId) {
      const other = await this._blog.get(translationId);
      if (!other || other.id === existing?.id || other.lang === body.lang) translationId = null;
    }

    const data: BlogPostData = {
      slug: body.slug,
      lang: body.lang,
      kind: body.kind,
      status,
      publishAt,
      h1: body.h1.trim(),
      intro: body.intro.trim(),
      content: content as unknown as BlogPostData['content'],
      takeaways: body.takeaways.map((t) => t.trim()).filter(Boolean),
      faq: body.faq
        .map((f) => ({ title: f.title.trim(), content: f.content.trim() }))
        .filter((f) => f.title && f.content),
      sources: body.sources
        .map((s) => ({ label: s.label.trim(), url: s.url.trim(), checked: s.checked }))
        .filter((s) => s.label && s.url),
      coverImage: body.coverImage
        ? {
            url: body.coverImage.url,
            alt: body.coverImage.alt.trim(),
            ...(body.coverImage.width ? { width: body.coverImage.width } : {}),
            ...(body.coverImage.height ? { height: body.coverImage.height } : {}),
          }
        : null,
      cover: body.cover,
      coverText: body.coverText.trim(),
      title: body.title.trim(),
      description: body.description.trim(),
      focusKeyphrase: body.focusKeyphrase.trim(),
      canonicalUrl: body.canonicalUrl.trim(),
      excerpt: body.excerpt.trim(),
      ogTitle: body.ogTitle.trim(),
      ogDescription: body.ogDescription.trim(),
      translationId,
    };

    if (status === 'PUBLISHED') {
      const missing = this.missing(data);
      if (missing.length) {
        throw new HttpException(`Before it can go live, add ${missing.join(', ')}.`, 400);
      }
    }

    return this.toAdmin(await this._blog.save(existing?.id ?? null, data, userId));
  }

  // The live posts for the landing site (GET /blog/posts), newest first. No
  // drafts, scheduled posts, keyphrases or authors.
  async publicList() {
    const rows = await this._blog.listLive(new Date());
    const live = new Map(rows.map((row) => [row.id, row]));
    return rows.map(({ id, publishAt, translationId, updatedAt, ...post }) => {
      const other = translationId ? live.get(translationId) : undefined;
      return {
        id,
        ...post,
        publishedAt: publishAt!.toISOString(),
        // a scheduled post edited before its time still changed when it went live
        updatedAt: (updatedAt > publishAt! ? updatedAt : publishAt!).toISOString(),
        translation: other ? { lang: other.lang, slug: other.slug } : null,
      };
    });
  }
}
