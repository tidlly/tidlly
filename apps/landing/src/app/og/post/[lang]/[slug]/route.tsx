import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { dbPostsIn } from '@/lib/blog';

// The Open Graph card of a post from the admin editor (lib/blog.ts) that has no cover picture, at
// /og/post/<lang>/<slug>.png (postCard in lib/blog.ts): the language is in the path because a slug
// is unique only within its language. It's the card app/og/[card] draws (change both together),
// in English for both languages, with the post's kind and its English share title. Drawn on the
// first request and re-drawn at most every minute, like the post's page. A post that isn't live,
// or has no English words for the card (it shares the blog's card instead), is a 404.

export const revalidate = 60;
export const dynamicParams = true;
// none at build time: each card is drawn the first time it's asked for
export const generateStaticParams = () => [];

const asset = async (file: string, type: string) =>
  `data:${type};base64,${(await readFile(path.join(process.cwd(), 'public', file))).toString('base64')}`;

export async function GET(_req: Request, { params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { lang, slug: file } = await params;
  const slug = file.endsWith('.png') ? file.slice(0, -'.png'.length) : '';
  const post = (lang === 'en' || lang === 'ar') && slug ? (await dbPostsIn(lang)).find((p) => p.facts.slug === slug) : undefined;
  if (!post?.facts.og.title) return new Response('Not found', { status: 404 });
  const page = post.facts.og;
  // the Tidlly wordmark in deep teal (public/logo-wordmark.svg, viewBox 1789.45 × 782.62)
  const logo = await asset('logo-wordmark.svg', 'image/svg+xml');

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 72, background: '#FAF4E8', color: '#082527', fontFamily: 'sans-serif' }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <img src={logo} width={220} height={96} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 900 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span style={{ display: 'flex', padding: '8px 18px', borderRadius: 999, background: '#F2E3C6', color: '#0E3B3F', fontSize: 26, fontWeight: 600 }}>{page.eyebrow}</span>
          </div>
          <div style={{ fontSize: 68, lineHeight: 1.08, fontWeight: 700, letterSpacing: '-0.035em' }}>{page.title}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 24, color: 'rgba(8, 37, 39, 0.66)' }}>
          <span>Facebook, Instagram, LinkedIn, Threads, YouTube · AI agent</span>
          <div style={{ display: 'flex', gap: 8 }}>
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} style={{ width: 36, height: 24, borderRadius: 6, background: i === 3 ? '#94580a' : i % 2 ? '#0E3B3F' : '#F2E3C6' }} />
            ))}
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
