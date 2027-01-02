'use client';

// The editor's side panel: SEO (how the post shows in Google, a focus
// keyphrase and checks on the draft), Social (the share card and the blog
// card) and Details (language, kind, the other-language version, sources,
// canonical link). Also the checks a post must pass before it can go live,
// and the schedule dialog.
import React, { FC, ReactNode, useMemo, useState } from 'react';
import {
  Button,
  Dialog,
  Icon,
  IconButton,
  Input,
  SegmentedControl,
  Select,
  Tabs,
  Textarea,
  cn,
} from './ui';
import { DatePicker } from './ui/date-picker';
import { AdminBlogPostSummary, BlogKind, BlogLang, BlogNode, BlogPostInput } from './admin.api';
import { BlogCoverArt, blogPath, langAttrs } from './admin.blog';
import { countWords, docText, walkDoc } from './admin.blog.body';

export const TITLE_MAX = 60;
export const DESCRIPTION_MAX = 160;
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ'’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/, '');

export interface BlogCheck {
  ok: boolean;
  label: string;
}

const nodeText = (n: BlogNode) => {
  let text = '';
  walkDoc(n, (c) => {
    if (c.type === 'text') text += c.text || '';
  });
  return text;
};

// What the document holds, for the checks
const outline = (doc: BlogNode) => {
  const headings: { level: number; text: string }[] = [];
  const images: { alt: string }[] = [];
  const links: string[] = [];
  walkDoc(doc, (n) => {
    if (n.type === 'heading') headings.push({ level: Number(n.attrs?.level) || 2, text: nodeText(n) });
    if (n.type === 'image') images.push({ alt: String(n.attrs?.alt || '').trim() });
    n.marks?.forEach((m) => m.type === 'link' && links.push(String(m.attrs?.href || '')));
  });
  return { headings, images, links };
};

export const slugError = (form: BlogPostInput, posts: AdminBlogPostSummary[] | undefined, selfId?: string) => {
  if (!form.slug) return undefined;
  if (!SLUG.test(form.slug)) return 'Lowercase letters, numbers and single hyphens only.';
  const taken = (posts || []).some((p) => p.id !== selfId && p.lang === form.lang && p.slug === form.slug);
  return taken ? 'Another post in this language uses this address.' : undefined;
};

// Must pass before the post can be published or scheduled
export const publishChecks = (form: BlogPostInput, slugProblem?: string): BlogCheck[] => {
  const { images } = outline(form.content);
  return [
    { ok: !!form.h1.trim(), label: 'Headline' },
    { ok: !!form.slug && !slugProblem, label: 'Web address' },
    { ok: !!form.intro.trim(), label: 'Intro' },
    { ok: countWords(docText(form.content)) >= 30, label: 'Body text (at least 30 words)' },
    { ok: !!form.description.trim(), label: 'Search description' },
    { ok: form.coverImage ? !!form.coverImage.alt.trim() : !!form.coverText.trim(), label: form.coverImage ? 'Alt text on the cover image' : 'Cover words' },
    { ok: images.every((i) => i.alt), label: 'Alt text on every image' },
    ...(form.lang === 'ar' && !form.coverImage
      ? [{ ok: !!form.ogTitle.trim(), label: 'English share title (Arabic post without a cover image)' }]
      : []),
  ];
};

// Advice for search: none of these block publishing
export const seoChecks = (form: BlogPostInput, site: string): BlogCheck[] => {
  const title = (form.title || form.h1).trim();
  const description = form.description.trim();
  const key = form.focusKeyphrase.trim().toLowerCase();
  const words = countWords(`${form.intro} ${docText(form.content)}`);
  const { headings, images, links } = outline(form.content);
  const has = (text: string) => !!key && text.toLowerCase().includes(key);
  const h2 = headings.filter((h) => h.level === 2).length;
  const firstH2 = headings.findIndex((h) => h.level === 2);
  const firstH3 = headings.findIndex((h) => h.level === 3);
  const host = site.replace(/^https?:\/\//, '');
  const missingAlt = images.filter((i) => !i.alt).length;
  return [
    { ok: title.length >= 30 && title.length <= TITLE_MAX, label: `Search title is 30 to ${TITLE_MAX} characters (${title.length})` },
    { ok: description.length >= 120 && description.length <= DESCRIPTION_MAX, label: `Search description is 120 to ${DESCRIPTION_MAX} characters (${description.length})` },
    { ok: !!key, label: 'A focus keyphrase is set' },
    ...(key
      ? [
          { ok: has(title), label: 'The keyphrase is in the search title' },
          { ok: has(description), label: 'The keyphrase is in the search description' },
          { ok: has(form.intro), label: 'The keyphrase is in the intro' },
          { ok: headings.some((h) => has(h.text)), label: 'The keyphrase is in a heading' },
          ...(form.lang === 'en' ? [{ ok: form.slug.includes(slugify(key)), label: 'The keyphrase is in the web address' }] : []),
        ]
      : []),
    { ok: words >= 300, label: `At least 300 words (${words})` },
    { ok: h2 >= 2 && (firstH3 === -1 || firstH3 > firstH2), label: 'Two or more headings, subheadings under a heading' },
    { ok: links.some((l) => l.startsWith('/') || l.includes(host)), label: 'Links to another Tidlly page' },
    { ok: !missingAlt, label: missingAlt ? `${missingAlt} image${missingAlt > 1 ? 's' : ''} without alt text` : 'Every image has alt text' },
    { ok: !!form.coverImage, label: 'A cover image (also the share picture)' },
  ];
};

export const CheckList: FC<{ checks: BlogCheck[]; tone?: 'must' | 'advice' }> = ({ checks, tone = 'advice' }) => (
  <ul className="m-0 grid gap-[7px] p-0">
    {checks.map((c) => (
      <li key={c.label} className={cn('flex items-start gap-[8px] text-[13px] leading-[18px]', c.ok ? 'text-adm-muted-foreground' : 'text-adm-foreground')}>
        <Icon
          name={c.ok ? 'circle-check' : tone === 'must' ? 'circle-x' : 'circle-help'}
          size={15}
          className={cn('mt-[1px] shrink-0', c.ok ? 'text-adm-success' : tone === 'must' ? 'text-adm-destructive' : 'text-adm-warning')}
        />
        {c.label}
      </li>
    ))}
  </ul>
);

const Group: FC<{ title: string; description?: string; children: ReactNode }> = ({ title, description, children }) => (
  <div className="grid gap-[10px] border-t border-adm-border pt-[16px] first:border-t-0 first:pt-0">
    <div className="grid gap-[2px]">
      <span className="text-[13px] font-semibold">{title}</span>
      {description ? <span className="text-[12px] leading-[17px] text-adm-muted-foreground">{description}</span> : null}
    </div>
    {children}
  </div>
);

const count = (value: string, max: number) => `${value.length}/${max}`;

type Tab = 'seo' | 'social' | 'details';

export const BlogSettings: FC<{
  form: BlogPostInput;
  set: (patch: Partial<BlogPostInput>) => void;
  posts: AdminBlogPostSummary[] | undefined;
  selfId?: string;
  live: boolean;
  site: string;
  onSlugTyped: () => void;
}> = ({ form, set, posts, selfId, live, site, onSlugTyped }) => {
  const [tab, setTab] = useState<Tab>('seo');
  const seo = useMemo(() => seoChecks(form, site), [form, site]);
  const passed = seo.filter((c) => c.ok).length;
  const problem = slugError(form, posts, selfId);
  const host = site.replace(/^https?:\/\//, '');
  const title = form.title || form.h1;
  const other = (posts || []).filter((p) => p.lang !== form.lang && p.id !== selfId);

  return (
    <div className="grid content-start gap-[16px]">
      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'seo', label: `SEO ${passed}/${seo.length}`, icon: 'search' },
          { value: 'social', label: 'Social', icon: 'share-2' },
          { value: 'details', label: 'Details', icon: 'settings' },
        ]}
      />

      {tab === 'seo' ? (
        <div className="grid gap-[16px]">
          <Group title="Google result" description="Roughly how the post shows in search.">
            <div {...langAttrs(form.lang, 'grid gap-[2px] rounded-[10px] border border-adm-border bg-adm-background px-[14px] py-[12px]')}>
              <span className="lbox truncate text-[12px] text-adm-muted-foreground">
                {host}
                {blogPath(form.lang, form.slug || '…').replace(/\//g, ' › ')}
              </span>
              <span className="line-clamp-1 text-[17px] leading-[24px] text-[#1a0dab] dark:text-[#8ab4f8]">{title || 'Search title'}</span>
              <span className="line-clamp-2 text-[13px] leading-[19px] text-adm-muted-foreground">{form.description || 'The description under the title.'}</span>
            </div>
          </Group>
          <Group title="Search">
            <div className="adm-ltr-field">
            <Input
              label="Web address"
              value={form.slug}
              disabled={live}
              error={problem}
              placeholder={form.lang === 'ar' ? 'plan-a-month-of-posts' : 'set from the headline'}
              hint={live ? 'Fixed once live, so links keep working.' : `${host}${blogPath(form.lang, form.slug || '…')}`}
              onChange={(e) => {
                onSlugTyped();
                set({ slug: e.target.value.toLowerCase() });
              }}
            />
            </div>
            <Input
              label="Search title"
              dir="auto"
              value={form.title}
              placeholder={form.h1 || 'The headline is used when empty'}
              hint={`Optional. ${count(title, TITLE_MAX)}`}
              error={title.length > TITLE_MAX ? `Google cuts titles after about ${TITLE_MAX} characters.` : undefined}
              onChange={(e) => set({ title: e.target.value })}
            />
            <Textarea
              label="Search description"
              dir="auto"
              rows={3}
              value={form.description}
              hint={count(form.description, DESCRIPTION_MAX)}
              error={form.description.length > DESCRIPTION_MAX ? `Keep it under ${DESCRIPTION_MAX} characters.` : undefined}
              onChange={(e) => set({ description: e.target.value })}
            />
            <Input
              label="Focus keyphrase"
              dir="auto"
              value={form.focusKeyphrase}
              placeholder={form.lang === 'ar' ? 'جدولة المنشورات' : 'schedule social media posts'}
              hint="The search you want this post to rank for. Only used for the checks below."
              onChange={(e) => set({ focusKeyphrase: e.target.value })}
            />
          </Group>
          <Group title={`Checks: ${passed} of ${seo.length}`} description="Advice, not rules. None of these stop you publishing.">
            <CheckList checks={seo} />
          </Group>
          <Group title="Added by the site" description="You don’t need to do anything for these.">
            <ul className="m-0 grid gap-[5px] p-0 text-[12px] leading-[17px] text-adm-muted-foreground">
              <li>Article data for Google (author, dates, image), and FAQ data from the questions</li>
              <li>The sitemap, /llms.txt and the blog page, updated when the post goes live or changes</li>
              <li>Links between the English and Arabic versions (set in Details)</li>
            </ul>
          </Group>
        </div>
      ) : null}

      {tab === 'social' ? (
        <div className="grid gap-[16px]">
          <Group title="Share card" description="What people see when the link is posted on LinkedIn, X, WhatsApp or Slack.">
            <div className="overflow-hidden rounded-[10px] border border-adm-border bg-adm-background">
              {form.coverImage ? (
                <img src={form.coverImage.url} alt="" className="aspect-[1200/630] w-full object-cover" />
              ) : (
                <div className="[&>div]:rounded-none">
                  <BlogCoverArt tone={form.cover} words={form.ogTitle || (form.lang === 'en' ? form.h1 : '') || 'Share title'} kind={form.kind} lang="en" size="sm" />
                </div>
              )}
              <div {...langAttrs(form.lang, 'grid gap-[2px] px-[12px] py-[10px]')}>
                <span className="lbox text-[11px] uppercase tracking-[0.04em] text-adm-muted-foreground">{host}</span>
                <span className="line-clamp-2 text-[14px] font-semibold leading-[19px]">{form.ogTitle || title || 'Share title'}</span>
                <span className="line-clamp-2 text-[12px] leading-[17px] text-adm-muted-foreground">{form.ogDescription || form.description || 'Share description'}</span>
              </div>
            </div>
            <p className="m-0 text-[12px] leading-[17px] text-adm-muted-foreground">
              {form.coverImage ? 'Uses the cover image.' : 'No cover image, so the site draws a card. It’s drawn in English, so an Arabic post needs an English share title.'}
            </p>
          </Group>
          <Group title="Text">
            <div className={form.lang === 'ar' && !form.coverImage ? 'adm-ltr-field' : undefined}>
              <Input
                label={form.lang === 'ar' && !form.coverImage ? 'Share title (English)' : 'Share title'}
                value={form.ogTitle}
                placeholder={title || 'The search title is used when empty'}
                onChange={(e) => set({ ogTitle: e.target.value })}
              />
            </div>
            <Textarea
              label="Share description"
              dir="auto"
              rows={2}
              value={form.ogDescription}
              placeholder={form.description || 'The search description is used when empty'}
              onChange={(e) => set({ ogDescription: e.target.value })}
            />
            <Textarea
              label="Blog card text"
              dir="auto"
              rows={2}
              value={form.excerpt}
              placeholder={form.description || 'The search description is used when empty'}
              hint="One or two sentences under the title on the blog page."
              onChange={(e) => set({ excerpt: e.target.value })}
            />
          </Group>
        </div>
      ) : null}

      {tab === 'details' ? (
        <div className="grid gap-[16px]">
          <Group title="Post">
            <div className="flex flex-wrap gap-[16px]">
              <div className="grid gap-[6px]">
                <span className="text-[13px] font-medium">Language</span>
                <SegmentedControl<BlogLang>
                  label="Language"
                  size="sm"
                  value={form.lang}
                  onChange={(lang) => !live && set({ lang, translationId: null })}
                  options={[
                    { value: 'en', label: 'English' },
                    { value: 'ar', label: 'العربية' },
                  ]}
                />
              </div>
              <div className="grid gap-[6px]">
                <span className="text-[13px] font-medium">Kind</span>
                <SegmentedControl<BlogKind>
                  label="Kind"
                  size="sm"
                  value={form.kind}
                  onChange={(kind) => set({ kind })}
                  options={[
                    { value: 'article', label: 'Article' },
                    { value: 'news', label: 'News' },
                  ]}
                />
              </div>
            </div>
            <Select
              label={form.lang === 'en' ? 'Arabic version' : 'English version'}
              hint="Links the two posts both ways, so Google shows each reader their language."
              value={form.translationId || ''}
              onChange={(v) => set({ translationId: v || null })}
              options={[{ value: '', label: 'None' }, ...other.map((p) => ({ value: p.id, label: p.h1 || p.slug }))]}
            />
          </Group>
          <Group title="Sources" description="Pages the post takes facts about other products from, with the day you read each one. Listed at the end of the post.">
            {form.sources.map((s, i) => {
              const patch = (p: Partial<typeof s>) => set({ sources: form.sources.map((x, j) => (j === i ? { ...x, ...p } : x)) });
              return (
                <div key={i} className="grid gap-[8px] rounded-[10px] border border-adm-border p-[10px]">
                  <div className="flex items-center gap-[6px]">
                    <div className="min-w-0 flex-1">
                      <Input aria-label="Source name" value={s.label} placeholder="Buffer pricing" onChange={(e) => patch({ label: e.target.value })} />
                    </div>
                    <IconButton size="sm" icon="x" label="Remove source" onClick={() => set({ sources: form.sources.filter((_, j) => j !== i) })} />
                  </div>
                  <div className="adm-ltr-field">
                    <Input aria-label="Source link" type="url" value={s.url} placeholder="https://" onChange={(e) => patch({ url: e.target.value })} />
                  </div>
                  <DatePicker label="Read on" value={s.checked} onChange={(checked) => patch({ checked })} />
                </div>
              );
            })}
            <div>
              <Button size="sm" variant="ghost" icon="plus" onClick={() => set({ sources: [...form.sources, { label: '', url: '', checked: new Date().toISOString().slice(0, 10) }] })}>
                Add source
              </Button>
            </div>
          </Group>
          <Group title="Advanced">
            <div className="adm-ltr-field">
            <Input
              label="Canonical link"
              type="url"
              value={form.canonicalUrl}
              placeholder="https://"
              hint="Only if this post was first published on another site (an https link). Google then credits that page."
              onChange={(e) => set({ canonicalUrl: e.target.value })}
            />
            </div>
          </Group>
        </div>
      ) : null}
    </div>
  );
};

// ── Schedule ───────────────────────────────────────────────────────────────
const TIMES = Array.from({ length: 96 }, (_, i) => {
  const h = String(Math.floor(i / 4)).padStart(2, '0');
  const m = String((i % 4) * 15).padStart(2, '0');
  return { value: `${h}:${m}`, label: `${h}:${m}` };
});

const zoneName = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone.split('/').pop()!.replace(/_/g, ' ');
  } catch {
    return 'your time';
  }
};

const localDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const ScheduleDialog: FC<{
  open: boolean;
  onClose: () => void;
  current: string | null;
  address: string;
  onSchedule: (iso: string) => void | Promise<void>;
}> = ({ open, onClose, current, address, onSchedule }) => {
  const start = current ? new Date(current) : (() => {
    const d = new Date(Date.now() + 24 * 3600 * 1000);
    d.setHours(9, 0, 0, 0);
    return d;
  })();
  const [day, setDay] = useState(localDay(start));
  const [time, setTime] = useState(`${String(start.getHours()).padStart(2, '0')}:${String(Math.floor(start.getMinutes() / 15) * 15).padStart(2, '0')}`);
  const when = new Date(`${day}T${time}:00`);
  const past = when.getTime() <= Date.now();
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Schedule this post"
      description={`It goes live by itself at ${address} at the time you pick. You can change the time or publish it now until then.`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" icon="clock" disabled={past} onClick={() => onSchedule(when.toISOString())}>
            Schedule
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-[minmax(0,1fr)_140px] items-end gap-[10px]">
        <DatePicker label="Day" value={day} min={localDay(new Date())} onChange={setDay} />
        <Select label="Time" value={time} onChange={setTime} options={TIMES} />
      </div>
      <p className={cn('m-0 mt-[10px] text-[13px]', past ? 'text-adm-destructive' : 'text-adm-muted-foreground')}>
        {past
          ? 'Pick a time in the future.'
          : `${when.toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}, ${zoneName()} time.`}
      </p>
    </Dialog>
  );
};
