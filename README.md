<p align="center">
  <a href="https://tadween.app">
    <img src="apps/landing/public/logo.svg" alt="Tadween" width="96">
  </a>
</p>

<h1 align="center">Tadween · تدوين</h1>

<p align="center">
  Plan, schedule and publish your social media posts from one calendar, in Arabic and English.
</p>

<p align="center">
  <a href="https://tadween.app">Website</a> ·
  <a href="https://studio.tadween.app">Open the app</a> ·
  <a href="mailto:support@xerk.io">Support</a>
</p>

## What you can do

- **Calendar and scheduling:** write once, adjust per channel, and publish at the time you choose.
- **Channels:** Facebook, Instagram, LinkedIn, Threads, YouTube, TikTok and more.
- **Media library:** keep images and videos in one place and reuse them.
- **Analytics:** follow how your channels and posts perform.
- **Teams:** invite people to your workspace.
- **API and AI assistants:** a public API and an MCP server to create and schedule posts.

## Repository layout

| Folder | What it holds |
|---|---|
| `apps/frontend` | The web app (Next.js, React) |
| `apps/backend` | The API (NestJS) |
| `apps/orchestrator` | Background jobs and publishing workflows (Temporal) |
| `apps/landing` | The tadween.app website |
| `libraries` | Code shared between the apps |

Data is stored in PostgreSQL through Prisma, with Redis and Temporal beside it.

## Run it locally

You need Node 22, pnpm 10 and Docker.

```bash
pnpm install
cp .env.example .env        # then fill in the values you need
pnpm run dev:docker         # PostgreSQL, Redis, Temporal
pnpm run prisma-db-push
pnpm run dev
```

The app opens on http://localhost:4200.

## Versions

Releases are named `<base version>-tadween.<number>`, for example `v2.26.1-tadween.1`. See [Releases](https://github.com/tidlly/tidlly/releases).

## Security

Please report security problems privately. See [SECURITY.md](SECURITY.md).

## License and origin

Tadween is run by Xerk LLC and released under the [GNU AGPL-3.0](LICENSE).

It is a modified version of [Postiz](https://github.com/gitroomhq/postiz-app), also AGPL-3.0, changed by Xerk LLC since 2026. Copyright in the original code stays with its authors.
