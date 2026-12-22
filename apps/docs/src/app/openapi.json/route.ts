import { openapi } from '@/lib/openapi';

export const dynamic = 'force-static';

export async function GET() {
  return Response.json((await openapi.getSchema('tidlly')).bundled);
}
