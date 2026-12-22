# Tidlly developer docs. Build from the repository root:
#   docker build -f apps/docs/Dockerfile -t tidlly-docs \
#     --build-arg NEXT_PUBLIC_SITE_URL=https://docs.example.com .
#   docker run -p 4400:4400 tidlly-docs
# NEXT_PUBLIC_* values are inlined at build time, so pass them as build args.

FROM node:22-alpine AS build
WORKDIR /docs
RUN corepack enable && corepack prepare pnpm@10.6.1 --activate
COPY apps/docs/package.json apps/docs/pnpm-lock.yaml apps/docs/pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --ignore-scripts
COPY apps/docs ./
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_BASE_PATH
ENV NEXT_TELEMETRY_DISABLED=1 BUILD_STANDALONE=1
RUN pnpm build

FROM node:22-alpine
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=4400 HOSTNAME=0.0.0.0
WORKDIR /app
COPY --from=build /docs/.next/standalone ./
COPY --from=build /docs/.next/static ./.next/static
COPY --from=build /docs/public ./public
USER node
EXPOSE 4400
CMD ["node", "server.js"]
