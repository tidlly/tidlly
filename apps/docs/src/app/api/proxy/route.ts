import { openapi } from '@/lib/openapi';
import { API_ORIGIN, API_PREFIX } from '@/lib/config';

// The playground's way to the API. Only the public API, and only the three headers it needs:
// the app's login cookie is shared across tidlly.com, so a forwarded cookie would let a
// request made here act as whoever is signed in to the app.
const FORWARDED = ['authorization', 'content-type', 'accept'];
// Super admin routes, left out of the reference
const BLOCKED = /^(users|debug|credits)(\/|$)/i;
// The proxy holds the body in memory
const MAX_BODY = 11 * 1024 * 1024;

const isPublicApi = (url: string) => {
  const { origin, pathname } = new URL(url);
  return (
    origin === API_ORIGIN &&
    pathname.startsWith(API_PREFIX) &&
    !pathname.includes('%') &&
    !pathname.includes('//') &&
    !BLOCKED.test(pathname.slice(API_PREFIX.length))
  );
};

const proxy = openapi.createProxy({
  allowedOrigins: [API_ORIGIN],
  filterRequest: (request) => isPublicApi(request.url),
  overrides: {
    request: (request) => {
      const headers = new Headers();
      for (const name of FORWARDED) {
        const value = request.headers.get(name);
        if (value) headers.set(name, value);
      }
      return new Request(request, { headers });
    },
    response: (response) => {
      const headers = new Headers(response.headers);
      headers.delete('set-cookie');
      return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
    },
  },
});

export async function POST(request: Request) {
  const length = request.headers.get('content-length');
  if (length === null || Number(length) > MAX_BODY) {
    return Response.json({ msg: 'The playground takes up to 10 MB. Call the API directly for larger files.' }, { status: 413 });
  }
  return proxy.POST(request);
}
