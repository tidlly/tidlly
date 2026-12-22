import { SITE_URL } from '@/lib/config';

export const dynamic = 'force-static';

export function GET() {
  return new Response(`User-Agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${SITE_URL}/sitemap.xml\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
