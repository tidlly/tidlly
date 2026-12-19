# npm packages

tidlly publishes the same packages Postiz does, renamed. Each one is a fork of
the Postiz package that keeps its code layout, so upstream changes can be
merged in.

| tidlly package | Postiz package | Source | License | Publish |
|---|---|---|---|---|
| `tidlly` (CLI, command `tidlly`, agent skill `tidlly`) | `postiz` | [tidlly/tidlly-agent](https://github.com/tidlly/tidlly-agent) (fork of gitroomhq/postiz-agent) | AGPL-3.0 | tag `v<version>` |
| `dsh-tidlly` (DeepSeek Harness bundle) | `dsh-postiz` | tidlly/tidlly-agent, `plugins/dsh-tidlly` | AGPL-3.0 | tag `dsh-v<version>` |
| `@tidlly/node` (Node.js SDK) | `@postiz/node` | this repo, `apps/sdk` | AGPL-3.0 | tag `sdk-v<version>` |
| `n8n-nodes-tidlly` (n8n community node `tidlly`, credential `tidllyApi`) | `n8n-nodes-postiz` | [tidlly/tidlly-n8n](https://github.com/tidlly/tidlly-n8n) (fork of gitroomhq/postiz-n8n) | MIT | tag `v<version>` |

The fork repos work on their default branch `main`; `postiz-main` keeps the upstream
history they were forked from.

## Addresses

| | Default | Override |
|---|---|---|
| Public API (CLI, SDK, n8n Host) | `https://studio.tadween.app/api` (+ `/public/v1/...`); the SDK uses `https://app.tidlly.com/api` | `TIDLLY_API_URL` (CLI, once its rename lands; the SDK reads it first, then the old `TADWEEN_API_URL`), the SDK's second argument, the n8n credential's Host |
| MCP (plugins, `dsh-tidlly`) | `https://studio.tadween.app/mcp-oauth-dynamic` (OAuth), `/mcp` (key) | `baseUrl` on the `tidlly` dsh row |
| CLI `auth:login` device flow | `https://cli-auth.tadween.app` | `--auth-server`, `TADWEEN_AUTH_SERVER` |

The API key goes in `TIDLLY_API_KEY` (the name the renamed CLI reads). Settings → API & MCP shows these
commands with the workspace's own addresses.

`cli-auth.tadween.app` is not deployed: `tidlly auth:login` only works once
the device-flow server in `tidlly/tidlly-agent/server` runs there with an OAuth
app created in tidlly. Until then use the API key (the app's guides only
show the key).

`tidlly media:list` calls `GET /public/v1/media`, which Postiz added after
the last upstream sync; it returns 404 here until that endpoint is merged.

## Publishing

Every package publishes from GitHub Actions with `npm publish --provenance`,
using the repository secret `NPM_TOKEN`. Run the workflow by hand with
`dry_run` to see the tarball first.

One-time setup:

1. npm: create the account and the `tidlly` organization (for `@tidlly/node`), with 2FA.
2. npm → Access Tokens: a granular token with read and write on **all packages** (the new names can't be picked before they exist) and **Bypass 2FA** on, or a classic Automation token. Without the bypass, CI publishing fails with EOTP.
3. Add it as `NPM_TOKEN` in Settings → Secrets and variables → Actions of `tidlly/tidlly`, `tidlly/tidlly-agent` and `tidlly/tidlly-n8n`.
4. In each fork, open the Actions tab and click the button to enable workflows if GitHub shows one (forks start with them off).

Release: bump `version` in the package's `package.json`, commit, then push the
tag from the table above (for the SDK: `git tag sdk-v1.0.0 && git push origin sdk-v1.0.0`).
