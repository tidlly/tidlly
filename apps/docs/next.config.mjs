import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMDX } from 'fumadocs-mdx/next';

const here = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
  outputFileTracingRoot: here,
  turbopack: { root: here },
  // `BUILD_STANDALONE=1` emits .next/standalone for the Docker image.
  output: process.env.BUILD_STANDALONE ? 'standalone' : undefined,
  // Read from disk by lib/openapi.ts
  outputFileTracingIncludes: { '/*': ['./openapi.yaml'] },
  // Paths the app's settings link to
  async redirects() {
    return [
      { source: '/public-api/oauth', destination: '/authentication', permanent: false },
      { source: '/public-api/:path*', destination: '/quickstart', permanent: false },
      { source: '/mcp/introduction', destination: '/mcp', permanent: false },
      { source: '/cli/:path*', destination: '/skill', permanent: false },
    ];
  },
  async rewrites() {
    return [
      { source: '/index.md', destination: '/llms.mdx' },
      { source: '/:path*.md', destination: '/llms.mdx/:path*' },
    ];
  },
};

export default createMDX()(nextConfig);
