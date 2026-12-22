import { createOpenAPI } from 'fumadocs-openapi/server';
import { BASE_PATH } from '@/lib/config';

export const openapi = createOpenAPI({
  input: { tidlly: './openapi.yaml' },
  // the API only allows the app's own origin, so the playground goes through this server
  proxyUrl: `${BASE_PATH}/api/proxy`,
});
