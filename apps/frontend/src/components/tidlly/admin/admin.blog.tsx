'use client';

// Website › Blog: the posts written here, newest first; each opens in the
// editor (admin.blog.editor.tsx). The posts written in the landing site's
// code aren't listed: they're edited in code.
import React, { FC } from 'react';
import { useRouter } from 'next/navigation';
import { DataTable, EmptyState, Icon, LinkButton, Pill, cn } from './ui';
import { AdminPage } from './admin.shell';
import {
  AdminBlogPostSummary,
  BlogCover,
  BlogKind,
  BlogLang,
  date,
  useAdminBlogPosts,
  useAdminSettings,
} from './admin.api';

export const BLOG_LANG_LABEL: Record<BlogLang, string> = { en: 'English', ar: 'Arabic' };
export const BLOG_KIND_LABEL: Record<BlogKind, string> = { news: 'News', article: 'Article' };
const KIND_AR: Record<BlogKind, string> = { news: 'أخبار', article: 'مقال' };

// Where a post lives on the public site: /blog/<slug>, /ar/blog/<slug> in Arabic
export const blogPath = (lang: BlogLang, slug: string) =>
  `${lang === 'ar' ? '/ar' : ''}/blog/${slug}`;

// A post's writing direction on an element. English uses global.scss's .lbox,
// because it flips dir="ltr" to right-to-left inside the Arabic app.
export const langAttrs = (lang: BlogLang, className?: string) =>
  lang === 'ar'
    ? { dir: 'rtl' as const, lang: 'ar', className }
    : { lang: 'en', className: cn('lbox', className) };

export const useSiteUrl = () => {
  const { data } = useAdminSettings();
  return (data?.branding.websiteUrl || 'https://tidlly.com').replace(/\/$/, '');
};

export const blogTime = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

// ── The drawn cover: the same drawing as the site's PostCover (landing.css
// .pz-cover), used when a post has no cover image ───────────────────────────
export const COVERS: Record<BlogCover, { bg: string; ink: string; tile: string; on: string; label: string }> = {
  green: { bg: 'linear-gradient(140deg, #0E3B3F 0%, #082527 100%)', ink: '#FAF4E8', tile: 'rgba(242, 227, 198, 0.18)', on: '#F2E3C6', label: 'Green' },
  gold: { bg: 'linear-gradient(140deg, #8a520a 0%, #6e4107 50%, #4a2b03 100%)', ink: '#fff8ec', tile: 'rgba(255, 255, 255, 0.2)', on: '#f2b54a', label: 'Gold' },
  ink: { bg: 'linear-gradient(140deg, #2a2a2e 0%, #161618 55%, #0b0b0c 100%)', ink: '#f5f5f7', tile: 'rgba(255, 255, 255, 0.12)', on: '#F2E3C6', label: 'Ink' },
};

export const BlogCoverArt: FC<{
  tone: BlogCover;
  words: string;
  kind: BlogKind;
  lang: BlogLang;
  size?: 'xs' | 'sm' | 'lg';
}> = ({ tone, words, kind, lang, size = 'lg' }) => {
  const c = COVERS[tone];
  const sm = size !== 'lg';
  return (
    <div
      aria-hidden="true"
      {...langAttrs(lang, cn(
        'relative isolate grid aspect-[1200/630] overflow-hidden',
        size === 'xs' ? 'gap-[2px] rounded-[5px] p-[6%]' : sm ? 'gap-[4px] rounded-[8px] p-[7%]' : 'gap-[10px] rounded-[14px] p-[6%]'
      ))}
      style={{ background: c.bg, color: c.ink, gridTemplateColumns: 'minmax(0,1fr) auto', gridTemplateRows: 'auto 1fr auto' }}
    >
      <span
        className="pointer-events-none absolute -z-10 aspect-square w-[70%] rounded-full"
        style={{ insetBlockStart: '-45%', insetInlineEnd: '-15%', background: 'radial-gradient(closest-side, rgba(255,255,255,0.2), transparent)' }}
      />
      <span className={cn('font-semibold tracking-[-0.02em]', size === 'xs' ? 'text-[5px]' : sm ? 'text-[9px]' : 'text-[17px]')} style={{ fontFamily: 'Georgia, serif' }}>
        tidlly
      </span>
      {size === 'xs' ? <span /> : (
        <span className={cn('self-center rounded-full bg-white/15 font-semibold', sm ? 'px-[5px] py-[1px] text-[7px]' : 'px-[10px] py-[3px] text-[12px]')}>
          {lang === 'ar' ? KIND_AR[kind] : BLOG_KIND_LABEL[kind]}
        </span>
      )}
      {size === 'xs' ? null : (
      <strong
        className={cn(
          'col-span-2 self-center font-bold [text-wrap:balance]',
          sm ? 'text-[15px] leading-[1] mobile:text-[10px]' : 'text-[44px] leading-[0.98] mobile:text-[30px]',
          lang === 'ar' ? 'leading-[1.3]' : 'max-w-[11ch] tracking-[-0.045em]'
        )}
      >
        {words || (lang === 'ar' ? 'كلمات الغلاف' : 'Cover words')}
      </strong>
      )}
      {size === 'xs' ? null : (
        <span className={cn('col-span-2 flex justify-self-end', sm ? 'gap-[2px]' : 'gap-[5px]')}>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <i key={i} className={sm ? 'h-[5px] w-[8px] rounded-[1.5px]' : 'h-[15px] w-[24px] rounded-[4px]'} style={{ background: i === 3 ? '#f2b54a' : i % 2 ? c.on : c.tile }} />
          ))}
        </span>
      )}
    </div>
  );
};

// The post's cover as a small picture: its image, or the drawn cover
export const BlogThumb: FC<{ post: AdminBlogPostSummary }> = ({ post }) =>
  post.coverImage ? (
    <img src={post.coverImage.url} alt="" className="aspect-[1200/630] w-full rounded-[5px] object-cover" />
  ) : (
    <BlogCoverArt size="xs" tone={post.cover} words={post.coverText} kind={post.kind} lang={post.lang} />
  );

const StatusPill: FC<{ post: AdminBlogPostSummary }> = ({ post }) =>
  post.status === 'PUBLISHED' ? (
    <Pill tone="ok" icon="globe">Published</Pill>
  ) : post.status === 'SCHEDULED' ? (
    <Pill tone="warn" icon="clock">Scheduled</Pill>
  ) : (
    <Pill tone="neutral" icon="pencil">Draft</Pill>
  );

export const AdminBlogPage = () => {
  const router = useRouter();
  const { data, error, isLoading, refetch } = useAdminBlogPosts();
  const rows = data || [];

  return (
    <AdminPage
      title="Blog"
      action={
        <LinkButton href="/admin/blog/new" variant="primary" icon="plus">
          New post
        </LinkButton>
      }
    >
      <DataTable
        id="admin-blog"
        mode="client"
        loading={isLoading}
        error={error?.message}
        onRetry={refetch}
        rowKey={(p) => p.id}
        rows={rows}
        paginate={false}
        searchable
        searchPlaceholder="Search posts"
        searchText={(p) => `${p.h1} ${p.slug}`}
        filters={[
          {
            key: 'lang',
            label: 'Language',
            options: [
              { value: 'en', label: 'English' },
              { value: 'ar', label: 'Arabic' },
            ],
            match: (p, v) => p.lang === v,
          },
          {
            key: 'status',
            label: 'Status',
            options: [
              { value: 'PUBLISHED', label: 'Published' },
              { value: 'SCHEDULED', label: 'Scheduled' },
              { value: 'DRAFT', label: 'Draft' },
            ],
            match: (p, v) => p.status === v,
          },
        ]}
        onRowClick={(p) => router.push(`/admin/blog/${p.id}`)}
        empty={
          <EmptyState
            icon="file-text"
            title="No posts yet"
            body="Write a post here and publish it to the blog on your site."
            action={
              <LinkButton href="/admin/blog/new" variant="primary" icon="plus">
                New post
              </LinkButton>
            }
          />
        }
        columns={[
          {
            key: 'h1',
            label: 'Post',
            title: 'Post',
            sortable: true,
            sortValue: (p) => p.h1,
            csv: (p) => p.h1,
            render: (p) => (
              <span className="flex min-w-0 items-center gap-[12px]">
                <span className="w-[64px] shrink-0">
                  <BlogThumb post={p} />
                </span>
                <span className="grid min-w-0 gap-[2px]">
                  <span className="truncate font-medium" dir="auto">
                    {p.h1 || 'Untitled post'}
                  </span>
                  <span className="lbox truncate text-[12px] text-adm-muted-foreground">
                    {blogPath(p.lang, p.slug)}
                  </span>
                </span>
              </span>
            ),
          },
          {
            key: 'lang',
            label: 'Language',
            width: 120,
            csv: (p) => BLOG_LANG_LABEL[p.lang],
            render: (p) => (
              <span className="inline-flex items-center gap-[6px] text-[13px]">
                <Icon name="languages" size={14} className="text-adm-muted-foreground" />
                {BLOG_LANG_LABEL[p.lang]}
              </span>
            ),
          },
          {
            key: 'kind',
            label: 'Kind',
            width: 100,
            csv: (p) => BLOG_KIND_LABEL[p.kind],
            render: (p) => <span className="text-[13px]">{BLOG_KIND_LABEL[p.kind]}</span>,
          },
          {
            key: 'status',
            label: 'Status',
            width: 130,
            csv: (p) => p.status,
            render: (p) => <StatusPill post={p} />,
          },
          {
            key: 'publishAt',
            label: 'Goes live',
            title: 'Goes live',
            width: 150,
            sortable: true,
            sortValue: (p) => p.publishAt || '9999',
            csv: (p) => p.publishAt || '',
            render: (p) => (
              <span className="text-[13px] tabular-nums">
                {p.status === 'SCHEDULED' && p.publishAt ? blogTime(p.publishAt) : date(p.publishAt)}
              </span>
            ),
          },
          {
            key: 'updatedAt',
            label: 'Last edited',
            width: 120,
            sortable: true,
            sortValue: (p) => p.updatedAt,
            csv: (p) => p.updatedAt,
            render: (p) => (
              <span className="text-[13px] tabular-nums text-adm-muted-foreground">{date(p.updatedAt)}</span>
            ),
          },
        ]}
      />
    </AdminPage>
  );
};
