'use client';

// Website › Blog › a post. The canvas in the middle is the post as readers
// see it on the site (cover, headline, intro, key takeaways, the body and the
// questions), written in place like Medium; the side panel holds SEO, the
// share card and the details (admin.blog.settings.tsx), in a sheet below
// 1300px. A post is a draft, scheduled (it goes live by itself at its time),
// or published.
import React, { FC, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useToaster } from '@gitroom/react/toaster/toaster';
import {
  Banner,
  Button,
  ConfirmDialog,
  Drawer,
  Icon,
  IconButton,
  Pill,
  Section,
  Skeleton,
  cn,
} from './ui';
import { Button as UiButton } from './ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/menus';
import { AdminPage } from './admin.shell';
import { blogHeadlineFont } from '@gitroom/frontend/app/fonts';
import {
  AdminBlogPost,
  BlogCover,
  BlogPostInput,
  date,
  useAdminBlogPost,
  useAdminBlogPosts,
  useAdminMutation,
} from './admin.api';
import { BlogCoverArt, COVERS, blogPath, blogTime, langAttrs, useSiteUrl } from './admin.blog';
import { BlogBodyEditor, countWords, docText, emptyDoc, useBlogImageUpload } from './admin.blog.body';
import {
  BlogSettings,
  CheckList,
  ScheduleDialog,
  publishChecks,
  seoChecks,
  slugError,
  slugify,
} from './admin.blog.settings';

const COVER_MAX = 28;

const emptyPost = (): BlogPostInput => ({
  slug: '',
  lang: 'en',
  kind: 'article',
  h1: '',
  intro: '',
  content: emptyDoc(),
  takeaways: [],
  faq: [],
  sources: [],
  coverImage: null,
  cover: 'green',
  coverText: '',
  title: '',
  description: '',
  focusKeyphrase: '',
  canonicalUrl: '',
  excerpt: '',
  ogTitle: '',
  ogDescription: '',
  translationId: null,
});

const toInput = ({ id, status, publishAt, updatedAt, ...rest }: AdminBlogPost): BlogPostInput => rest;

// ── Cover: an uploaded image (1200×630 reads best) or the drawn cover ──────
const CoverEditor: FC<{ form: BlogPostInput; set: (p: Partial<BlogPostInput>) => void }> = ({ form, set }) => {
  const upload = useBlogImageUpload();
  const toast = useToaster();
  const picker = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const pick = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    try {
      const img = await upload(file);
      set({ coverImage: { ...img, alt: form.coverImage?.alt || '' } });
    } catch (e) {
      toast.show((e as Error).message, 'warning');
    } finally {
      setBusy(false);
    }
  };
  const ar = form.lang === 'ar';
  return (
    <div className="group grid gap-[10px]">
      <div
        className="relative"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          pick(e.dataTransfer.files[0]);
        }}
      >
        {form.coverImage ? (
          <img src={form.coverImage.url} alt={form.coverImage.alt} className="block aspect-[1200/630] w-full rounded-[14px] object-cover shadow-md" />
        ) : (
          <div className="shadow-md [&>div]:rounded-[14px]">
            <BlogCoverArt tone={form.cover} words={form.coverText} kind={form.kind} lang={form.lang} />
          </div>
        )}
        <div className="lbox absolute bottom-[12px] end-[12px] flex gap-[6px]">
          <button type="button" onClick={() => picker.current?.click()} className="inline-flex h-[32px] items-center gap-[6px] rounded-[8px] bg-black/65 px-[10px] text-[13px] text-white backdrop-blur hover:bg-black/80">
            <Icon name={busy ? 'loader-circle' : 'upload'} size={14} className={busy ? 'animate-spin' : undefined} />
            {form.coverImage ? 'Replace image' : 'Upload cover image'}
          </button>
          {form.coverImage ? (
            <button type="button" onClick={() => set({ coverImage: null })} className="inline-flex h-[32px] items-center gap-[6px] rounded-[8px] bg-black/65 px-[10px] text-[13px] text-white backdrop-blur hover:bg-black/80">
              <Icon name="palette" size={14} /> Use drawn cover
            </button>
          ) : null}
        </div>
        <input ref={picker} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
      {form.coverImage ? (
        <label className={cn('tdw-blog-alt', !form.coverImage.alt && 'is-missing')}>
          <Icon name={form.coverImage.alt ? 'eye' : 'triangle-alert'} size={13} />
          <input
            value={form.coverImage.alt}
            onChange={(e) => set({ coverImage: { ...form.coverImage!, alt: e.target.value } })}
            placeholder="Alt text: describe the cover for search and screen readers"
            aria-label="Cover alt text"
            dir="auto"
          />
          <span className="lbox shrink-0 text-[11px] text-[var(--paper-soft)]">
            {form.coverImage.width && form.coverImage.height ? `${form.coverImage.width}×${form.coverImage.height}` : ''}
          </span>
        </label>
      ) : (
        <div className="flex flex-wrap items-center gap-[10px] text-[13px] text-[var(--paper-muted)]">
          <input
            value={form.coverText}
            maxLength={COVER_MAX}
            onChange={(e) => set({ coverText: e.target.value })}
            placeholder={ar ? 'كلمات الغلاف، مثل: شهر في جلسة واحدة' : 'Cover words, like “New in January”'}
            aria-label="Cover words"
            className="h-[32px] min-w-[220px] flex-1 rounded-[8px] border border-[var(--paper-line)] bg-white px-[10px] text-[var(--paper-ink)] outline-none focus:border-[#0e3b3f]"
          />
          <span className="lbox inline-flex items-center gap-[6px]" role="radiogroup" aria-label="Cover colour">
            {(Object.keys(COVERS) as BlogCover[]).map((tone) => (
              <button
                key={tone}
                type="button"
                role="radio"
                aria-checked={form.cover === tone}
                aria-label={COVERS[tone].label}
                title={COVERS[tone].label}
                onClick={() => set({ cover: tone })}
                className={cn('size-[24px] rounded-full ring-offset-2 ring-offset-[#faf6ee]', form.cover === tone ? 'ring-2 ring-[#0e3b3f]' : 'ring-1 ring-black/10')}
                style={{ background: COVERS[tone].bg }}
              />
            ))}
          </span>
        </div>
      )}
    </div>
  );
};

// Key takeaways: the green box the site shows before the body
const Takeaways: FC<{ form: BlogPostInput; set: (p: Partial<BlogPostInput>) => void }> = ({ form, set }) => {
  const ar = form.lang === 'ar';
  if (!form.takeaways.length) {
    return (
      <button type="button" onClick={() => set({ takeaways: [''] })} className="inline-flex w-fit items-center gap-[6px] rounded-[8px] border border-dashed border-[#cfc7b5] px-[10px] py-[6px] text-[13px] text-[var(--paper-muted)] hover:border-[var(--paper-soft)] hover:text-[var(--paper-ink)]">
        <Icon name="plus" size={14} /> {ar ? 'أضف أهم ما في التدوينة' : 'Add key takeaways'} <span className="text-[var(--paper-soft)]">{ar ? '(اختياري)' : '(optional)'}</span>
      </button>
    );
  }
  return (
    <div className="grid gap-[8px] rounded-[14px] bg-[#e9efe8] px-[20px] py-[16px]">
      <span className="text-[15px] font-semibold">{ar ? 'أهم ما في التدوينة' : 'Key takeaways'}</span>
      {form.takeaways.map((t, i) => (
        <div key={i} className="flex items-start gap-[8px]">
          <Icon name="check" size={15} className="mt-[5px] shrink-0 text-[#1d7a3c]" />
          <textarea
            rows={1}
            value={t}
            onChange={(e) => set({ takeaways: form.takeaways.map((x, j) => (j === i ? e.target.value : x)) })}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                set({ takeaways: [...form.takeaways.slice(0, i + 1), '', ...form.takeaways.slice(i + 1)] });
              } else if (e.key === 'Backspace' && !t) {
                e.preventDefault();
                set({ takeaways: form.takeaways.filter((_, j) => j !== i) });
              }
            }}
            placeholder={ar ? 'ما الذي يجب أن يتذكره القارئ؟' : 'What should a reader remember? Enter adds another.'}
            aria-label={`Takeaway ${i + 1}`}
            className="flex-1 resize-none border-0 bg-transparent text-[16px] leading-[24px] outline-none [field-sizing:content]"
          />
        </div>
      ))}
    </div>
  );
};

// Questions at the end of the post (and FAQ data for Google)
const Questions: FC<{ form: BlogPostInput; set: (p: Partial<BlogPostInput>) => void }> = ({ form, set }) => {
  const ar = form.lang === 'ar';
  const patch = (i: number, p: Partial<{ title: string; content: string }>) =>
    set({ faq: form.faq.map((x, j) => (j === i ? { ...x, ...p } : x)) });
  return (
    <div className="grid gap-[10px] border-t border-[var(--paper-line)] pt-[24px]">
      {form.faq.length ? <span className="text-[24px] font-semibold">{ar ? 'أسئلة شائعة' : 'Questions'}</span> : null}
      {form.faq.map((f, i) => (
        <div key={i} className="grid gap-[4px] rounded-[10px] border border-[var(--paper-line)] bg-white px-[14px] py-[10px]">
          <div className="flex items-start gap-[6px]">
            <input value={f.title} onChange={(e) => patch(i, { title: e.target.value })} placeholder={ar ? 'السؤال' : 'Question'} aria-label="Question" className="flex-1 border-0 bg-transparent text-[16px] font-semibold outline-none" />
            <button type="button" aria-label="Remove question" onClick={() => set({ faq: form.faq.filter((_, j) => j !== i) })} className="text-[var(--paper-soft)] hover:text-[var(--paper-ink)]">
              <Icon name="x" size={15} />
            </button>
          </div>
          <textarea rows={1} value={f.content} onChange={(e) => patch(i, { content: e.target.value })} placeholder={ar ? 'الجواب' : 'Answer'} aria-label="Answer" className="resize-none border-0 bg-transparent text-[15px] leading-[23px] text-[#4d4a44] outline-none [field-sizing:content]" />
        </div>
      ))}
      <button type="button" onClick={() => set({ faq: [...form.faq, { title: '', content: '' }] })} className="inline-flex w-fit items-center gap-[6px] rounded-[8px] border border-dashed border-[#cfc7b5] px-[10px] py-[6px] text-[13px] text-[var(--paper-muted)] hover:border-[var(--paper-soft)] hover:text-[var(--paper-ink)]">
        <Icon name="plus" size={14} /> {ar ? 'أضف سؤالاً' : 'Add a question'} <span className="text-[var(--paper-soft)]">{ar ? '(اختياري، يظهر في Google كأسئلة شائعة)' : '(optional, shown to Google as FAQ)'}</span>
      </button>
    </div>
  );
};

export const AdminBlogEditor: FC<{ id: string }> = ({ id }) => {
  const isNew = id === 'new';
  const router = useRouter();
  const toast = useToaster();
  const site = useSiteUrl();
  const save = useAdminMutation();
  const { data, error, setData, isFetchedAfterMount } = useAdminBlogPost(isNew ? null : id);
  const { data: posts, refetch: refetchList } = useAdminBlogPosts();
  const [form, setForm] = useState<BlogPostInput | null>(isNew ? emptyPost() : null);
  // The address follows the headline until it's typed, and is fixed once live
  const [slugTyped, setSlugTyped] = useState(!isNew);
  const [panel, setPanel] = useState(false);
  const [busy, setBusy] = useState('');
  const [dialog, setDialog] = useState<'' | 'publish' | 'schedule' | 'unpublish' | 'draft' | 'delete'>('');
  const [err, setErr] = useState('');

  // Filled from a fresh fetch, never a cached copy: saving a stale form would
  // undo changes made since (the language link, above all)
  useEffect(() => {
    if (data && !form && isFetchedAfterMount) setForm(toInput(data));
  }, [data, isFetchedAfterMount]);

  const status = data?.status || 'DRAFT';
  const live = status === 'PUBLISHED';
  const problem = form ? slugError(form, posts, data?.id) : undefined;
  const must = useMemo(() => (form ? publishChecks(form, problem) : []), [form, problem]);
  const seo = useMemo(() => (form ? seoChecks(form, site) : []), [form, site]);

  if (error) {
    return (
      <AdminPage title="Blog post">
        <Banner tone="error" title="Couldn’t load this post.">
          {error.message}
        </Banner>
      </AdminPage>
    );
  }
  if (!form) {
    return (
      <AdminPage title="Blog post">
        <Skeleton height={620} radius={14} />
      </AdminPage>
    );
  }

  const set = (patch: Partial<BlogPostInput>) =>
    setForm((f) => ({ ...f!, ...patch, ...(patch.h1 !== undefined && !slugTyped ? { slug: slugify(patch.h1) } : {}) }));
  const ready = must.every((c) => c.ok);
  const seoPassed = seo.filter((c) => c.ok).length;
  const ar = form.lang === 'ar';
  const words = countWords(`${form.intro} ${docText(form.content)}`);
  const address = `${site.replace(/^https?:\/\//, '')}${blogPath(form.lang, form.slug)}`;

  const persist = async (action: 'save' | 'publish' | 'schedule' | 'draft', publishAt?: string) => {
    setBusy(action);
    setErr('');
    try {
      const saved = await save<AdminBlogPost>(
        isNew ? '/admin/console/blog' : `/admin/console/blog/${id}`,
        isNew ? 'POST' : 'PUT',
        {
          ...form,
          takeaways: form.takeaways.map((t) => t.trim()).filter(Boolean),
          faq: form.faq.filter((f) => f.title.trim() && f.content.trim()),
          sources: form.sources.filter((s) => s.label.trim() && s.url.trim()),
          ...(action === 'publish' ? { status: 'PUBLISHED' } : {}),
          ...(action === 'schedule' ? { status: 'SCHEDULED', publishAt } : {}),
          ...(action === 'draft' ? { status: 'DRAFT' } : {}),
        }
      );
      refetchList();
      toast.show(
        action === 'publish' ? 'Post published' : action === 'schedule' ? `Scheduled for ${blogTime(publishAt!)}` : action === 'draft' ? 'Back to draft' : 'Saved'
      );
      // The form stays as it is: what was typed while saving is kept
      if (isNew) router.replace(`/admin/blog/${saved.id}`);
      else setData(saved);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  const remove = async () => {
    try {
      await save(`/admin/console/blog/${id}`, 'DELETE');
      refetchList();
      toast.show('Post deleted');
      router.push('/admin/blog');
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  const settings = (
    <div className="grid content-start gap-[16px]">
      {live ? null : (
        <Section title={ready ? 'Ready to publish' : 'Before publishing'} description={ready ? 'Everything the post page needs is filled in.' : 'The post needs these to go live or be scheduled.'}>
          {ready ? null : <CheckList checks={must} tone="must" />}
        </Section>
      )}
      <Section title="Post settings">
        <BlogSettings form={form} set={set} posts={posts} selfId={data?.id} live={live} site={site} onSlugTyped={() => setSlugTyped(true)} />
      </Section>
    </div>
  );

  return (
    <AdminPage title={form.h1 || 'New post'}>
      <div className="flex flex-wrap items-center justify-between gap-[12px]">
        <div className="flex min-w-0 items-center gap-[10px]">
          <IconButton icon="arrow-left" label="All posts" className="rtl:-scale-x-100" onClick={() => router.push('/admin/blog')} />
          <span className="truncate text-[15px] font-semibold" dir="auto">
            {form.h1 || 'New post'}
          </span>
          {live ? (
            <Pill tone="ok" icon="globe">Published {date(data?.publishAt || null)}</Pill>
          ) : status === 'SCHEDULED' && data?.publishAt ? (
            <Pill tone="warn" icon="clock">Scheduled for {blogTime(data.publishAt)}</Pill>
          ) : (
            <Pill tone="neutral" icon="pencil">Draft</Pill>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-[8px]">
          <span className="hidden tablet:inline-flex">
            <Button icon="settings" onClick={() => setPanel(true)}>
              Settings · SEO {seoPassed}/{seo.length}
            </Button>
          </span>
          {isNew ? null : (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <UiButton variant="outline" size="icon" aria-label="More">
                  <Icon name="ellipsis" size={16} />
                </UiButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {live ? (
                  <DropdownMenuItem onSelect={() => window.open(site + blogPath(form.lang, form.slug), '_blank', 'noopener')}>
                    <Icon name="external-link" size={14} /> View on site
                  </DropdownMenuItem>
                ) : null}
                {status === 'SCHEDULED' ? (
                  <>
                    <DropdownMenuItem disabled={!ready} onSelect={() => setDialog('publish')}>
                      <Icon name="send" size={14} /> Publish now
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => setDialog('draft')}>
                      <Icon name="pencil" size={14} /> Back to draft
                    </DropdownMenuItem>
                  </>
                ) : null}
                {live ? (
                  <DropdownMenuItem onSelect={() => setDialog('unpublish')}>
                    <Icon name="eye-off" size={14} /> Unpublish
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => setDialog('delete')} className="text-adm-destructive">
                  <Icon name="trash-2" size={14} /> Delete post
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {live ? (
            <Button variant="primary" loading={busy === 'save'} loadingLabel="Saving…" disabled={!ready} onClick={() => persist('save')}>
              Save and update site
            </Button>
          ) : status === 'SCHEDULED' ? (
            <>
              <Button loading={busy === 'save'} loadingLabel="Saving…" disabled={!ready} onClick={() => persist('save')}>
                Save changes
              </Button>
              <Button variant="primary" icon="clock" disabled={!ready} onClick={() => setDialog('schedule')}>
                Change time
              </Button>
            </>
          ) : (
            <>
              <Button loading={busy === 'save'} loadingLabel="Saving…" disabled={!form.h1.trim() || !form.slug || !!problem} onClick={() => persist('save')}>
                Save draft
              </Button>
              <div className="flex">
                <Button variant="primary" icon="send" disabled={!ready} onClick={() => setDialog('publish')}>
                  Publish
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <UiButton variant="default" size="icon" aria-label="More ways to publish" disabled={!ready} className="ms-[2px]">
                      <Icon name="chevron-down" size={15} />
                    </UiButton>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => setDialog('publish')}>
                      <Icon name="send" size={14} /> Publish now
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => setDialog('schedule')}>
                      <Icon name="clock" size={14} /> Schedule for later…
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </>
          )}
        </div>
      </div>

      {err ? (
        <Banner tone="error" title="Couldn’t save the post.">
          {err}
        </Banner>
      ) : null}

      <div className="grid grid-cols-[minmax(0,1fr)_380px] items-start gap-[16px] tablet:grid-cols-[minmax(0,1fr)]">
        <article {...langAttrs(form.lang, cn('tdw-blog-paper', blogHeadlineFont.className))}>
          <div className="tdw-blog-column">
            <CoverEditor form={form} set={set} />
            <textarea
              rows={1}
              className="tdw-blog-h1"
              value={form.h1}
              onChange={(e) => set({ h1: e.target.value.replace(/\n/g, ' ') })}
              placeholder={ar ? 'العنوان' : 'Title'}
              aria-label="Headline"
            />
            <textarea
              rows={1}
              className="tdw-blog-intro"
              value={form.intro}
              onChange={(e) => set({ intro: e.target.value })}
              placeholder={ar ? 'المقدمة: الفقرة الأولى تحت العنوان' : 'Intro: the opening paragraph under the title'}
              aria-label="Intro"
            />
            <p className="m-0 flex items-center gap-[8px] text-[14px] text-[var(--paper-muted)]">
              <span className="inline-grid size-[28px] place-items-center rounded-full bg-[#f1e6cf] text-[11px] font-bold text-[#0e3b3f]">AM</span>
              <span>
                <b className="font-medium text-[var(--paper-ink)]">{ar ? 'أحمد ممدوح' : 'Ahmed Mamdouh'}</b>
                {ar ? '، مؤسس Tidlly' : ', founder'} · {words} {ar ? 'كلمة' : 'words'} · {Math.max(1, Math.round(words / 220))} {ar ? 'دقيقة قراءة' : 'min read'}
              </span>
            </p>
            <Takeaways form={form} set={set} />
            <BlogBodyEditor
              value={form.content}
              onChange={(content) => set({ content })}
              dir={ar ? 'rtl' : 'ltr'}
              placeholder={ar ? 'اكتب التدوينة… اضغط + لإضافة صورة أو عنوان أو قائمة' : 'Write your post… Press + for an image, heading or list, or type ## for a heading'}
              shortHint={ar ? 'اكتب، أو اضغط + لصورة أو قائمة' : 'Type, or press + for an image or block'}
            />
            <Questions form={form} set={set} />
          </div>
        </article>
        <div className="sticky top-[16px] max-h-[calc(100vh-32px)] overflow-y-auto tablet:hidden">{settings}</div>
      </div>

      <Drawer open={panel} onClose={() => setPanel(false)} title="Post settings" size="md">
        {settings}
      </Drawer>

      <ConfirmDialog
        open={dialog === 'publish'}
        onClose={() => setDialog('')}
        onConfirm={async () => {
          setDialog('');
          await persist('publish');
        }}
        title="Publish this post now?"
        description={`It goes live at ${address} within a couple of minutes, and is added to the blog page and the sitemap. The web address can’t change after this.`}
        confirmLabel="Publish"
        tone="primary"
      />
      {dialog === 'schedule' ? (
        <ScheduleDialog
          open
          onClose={() => setDialog('')}
          current={status === 'SCHEDULED' ? data?.publishAt || null : null}
          address={address}
          onSchedule={async (iso) => {
            setDialog('');
            await persist('schedule', iso);
          }}
        />
      ) : null}
      <ConfirmDialog
        open={dialog === 'draft'}
        onClose={() => setDialog('')}
        onConfirm={async () => {
          setDialog('');
          await persist('draft');
        }}
        title="Move back to draft?"
        description="The schedule is cleared and the post won’t go live until you publish or schedule it again."
        confirmLabel="Back to draft"
      />
      <ConfirmDialog
        open={dialog === 'unpublish'}
        onClose={() => setDialog('')}
        onConfirm={async () => {
          setDialog('');
          await persist('draft');
        }}
        title="Unpublish this post?"
        description="It leaves the site and the sitemap within a couple of minutes and goes back to being a draft. If you publish it again, keep its web address so links people shared still work."
        confirmLabel="Unpublish"
      />
      <ConfirmDialog
        open={dialog === 'delete'}
        onClose={() => setDialog('')}
        onConfirm={async () => {
          setDialog('');
          await remove();
        }}
        title="Delete this post?"
        description={live ? 'It leaves the site within a couple of minutes and can’t be brought back.' : 'The post is deleted and can’t be brought back.'}
        confirmLabel="Delete post"
        tone="destructive"
      />
    </AdminPage>
  );
};
