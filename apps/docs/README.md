# Tidlly developer docs

The API, MCP and agent skill docs, built with [Fumadocs](https://fumadocs.dev) (MIT) on Next.js. A separate app: it has its own lockfile and is left out of the root workspace, so its packages can't change the versions the main app uses.

```bash
cd apps/docs
pnpm install --ignore-scripts
pnpm dev        # http://localhost:4400
pnpm typecheck
pnpm build
```

## Where things are

| Path | What |
| --- | --- |
| `content/docs` | The guides, in MDX. The menu order is in `meta.json`. |
| `openapi.yaml` | The API reference and playground. Written by hand: change it together with `apps/backend/src/public-api/routes/v1`. |
| `public/.well-known/agent-skills/tidlly/SKILL.md` | The agent skill, installed with `npx skills add <site url>`. Change it together with the MCP tools. |
| `src/app/api/proxy` | The playground's way to the API. It forwards only the public API and three headers, never cookies. |

`/llms.txt`, `/llms-full.txt`, `/<page>.md` and `/openapi.json` are generated.

## Settings

Both are read at build time.

- `NEXT_PUBLIC_SITE_URL`: the public address, such as `https://docs.tidlly.com`
- `NEXT_PUBLIC_BASE_PATH`: only when the site is served under a path

Left out of the reference on purpose: super admin routes, video generation, clipping and upload `adjust`, which are not available on tidlly.com yet.
