# Deploying Tadween

Production is one Google Cloud VM (tidlly-prod-1) running the Docker Compose stack in `/opt/tidlly` (project `tidlly`; `/opt/tadween` is a link to it). Merging into `main` deploys it.

## What happens after a merge

1. GitHub Actions runs **Build Tidlly images** (`.github/workflows/build-images.yml`).
   - It builds only the images whose files changed since the commit the current `production` image was built from. Each image records that commit in its `tidlly.sha` label.
   - The app image is the whole repository except `apps/landing`, `apps/docs`, `docs` and `var/tidlly`.
   - The landing image is `apps/landing` plus the root install files.
   - The docs image (docs.tidlly.com) is `apps/docs`, which has its own lockfile.
   - A merge that changes only `docs` or Markdown files outside `apps/docs` builds nothing.
   - A newer merge cancels a build that is still running. The new build includes both changes.
   - Only a build of the latest `tadween` commit is tagged `production`. Re-running an older build therefore can't take production back.
2. The images are pushed to GHCR tagged with their version, `latest` and `production`. A GitHub release `<Postiz release>-tadween.<n>` is published. Its number is reserved when the build starts, so a cancelled build never hands its number to another commit.
3. On the server, `tidlly-auto-deploy.timer` runs `/opt/tidlly/auto-deploy.sh` every 3 minutes. When `production` points at an image that hasn't been deployed yet, the script does this:
   1. Tags the running image `rollback`.
   2. Recreates only that service. The database, Temporal, Redis and Elasticsearch are not touched.
   3. Waits up to 5 minutes for the service to run the new image and answer.
      - App: `/api/instance/settings`, the frontend, and every pm2 process online with no restarts for 20 seconds.
      - Landing and docs: the home page.
   4. On success it removes older images of that service, keeping `production` and `rollback`. On failure it switches back to `rollback` and sends an error event to the backend's Sentry project. Either way, untagged leftovers are removed.

   Each build is tried once. A failed build is not deployed again until a newer one replaces it. If pulling fails for 30 minutes (GHCR down, disk full), that's reported to Sentry too.

An app deploy restarts the single app container, which runs the backend, frontend and orchestrator. Expect about a minute of 502s while it starts. A container start also runs `prisma db push`.

## TikTok sandbox scopes

`PRODUCTION_BRANCH` is a repository variable (Settings → Secrets and variables → Actions → Variables). It names a branch whose own commits production needs on top of `tadween`. Today that branch is `temp/tiktok-sandbox-scopes`.

- The app build merges that branch into the merged `tadween` commit inside the build job, and never pushes the result.
- If the merge conflicts, the build fails. Merge `tadween` into the branch by hand, then re-run the build.
- A commit pushed to that branch builds nothing by itself. To ship it, run a manual build with **deploy** ticked.
- Once TikTok approves the scopes, delete the variable and run a manual build with **deploy** ticked. After that, builds come straight from `tadween`.

## Day to day

| Task | How |
| --- | --- |
| See what happened | `journalctl -u tidlly-auto-deploy -n 100`, and the Actions tab |
| Pause auto-deploy | `touch /opt/tidlly/auto-deploy.paused` (remove the file to resume) |
| Deploy a build now | Actions → Build Tadween images → Run workflow on `tadween`, tick **deploy**. It builds every image, and only a run on the latest `tadween` commit deploys. |
| Roll back the app | Pause auto-deploy first, then `cd /opt/tidlly && TIDLLY_TAG=rollback docker compose up -d --no-deps app` |
| Roll back the landing | `TIDLLY_TAG=production TIDLLY_LANDING_TAG=rollback docker compose up -d --no-deps landing` |
| Roll back the docs | `TIDLLY_TAG=production TIDLLY_DOCS_TAG=rollback docker compose up -d --no-deps docs` |
| Recreate a service by hand (e.g. after editing `app.env`) | Use the tag the container runs now, not `production`: after a rolled-back deploy, `production` is the broken build. For the app: `TIDLLY_TAG=$(docker inspect -f '{{.Config.Image}}' tidlly-app-1 \| cut -d: -f2) docker compose up -d --no-deps app`. Never run a bare `docker compose up`: it falls back to `latest`, which any manual build also pushes. |
| Rehearse a failed deploy | `ONLY=landing REHEARSE_FAILURE=1 /opt/tidlly/auto-deploy.sh`, run as `ubuntu`, never with `sudo` (root-owned state files stop the timer). It deploys the newest landing image only if it hasn't been deployed yet, treats it as unhealthy, rolls back and alerts. |

Pause auto-deploy before merging anything risky, then watch that deploy yourself. That includes schema changes and upstream syncs.

**Rolling back across a schema change:** an older image starts with its own, older `schema.prisma`, and `prisma db push` may refuse to drop the newer columns. If that happens the rollback doesn't come up either.

## Installing on a new server

From the repository root:

```bash
scp var/tidlly/auto-deploy.sh ubuntu@<server>:/opt/tidlly/auto-deploy.sh
scp var/tidlly/tidlly-auto-deploy.service var/tidlly/tidlly-auto-deploy.timer ubuntu@<server>:/tmp/
ssh ubuntu@<server> 'chmod 750 /opt/tidlly/auto-deploy.sh \
  && sudo mv /tmp/tidlly-auto-deploy.* /etc/systemd/system/ \
  && sudo systemctl daemon-reload \
  && sudo systemctl enable --now tidlly-auto-deploy.timer'
```

`auto-deploy.sh` isn't part of the image, so after changing it, copy it to the server again.

## Registry (since 19 Dec 2026)
The repository moved from xerk/tadween to tidlly/tidlly, so "Build Tidlly images" pushes to
`ghcr.io/tidlly/tidlly-app`, `ghcr.io/tidlly/tidlly-landing` and `ghcr.io/tidlly/tidlly-docs`
(`github.repository_owner`). The server pulls them without a login, so all three packages must stay public. `/opt/tidlly/auto-deploy.sh`
has `REGISTRY=ghcr.io/tidlly` and `/opt/tidlly/docker-compose.yml` uses the same names. The old
`ghcr.io/xerk/tadween-*` images are no longer built.

## Names (since 19 Dec 2026)
Branch `main` (was `tadween`), workflow `.github/workflows/build-images.yml` ("Build Tidlly images"),
images `ghcr.io/tidlly/tidlly-app`, `ghcr.io/tidlly/tidlly-landing` and `ghcr.io/tidlly/tidlly-docs` with labels `tidlly.sha` /
`tidlly.version`, versions `<Postiz release>-tidlly.<n>` (older releases keep `-tadween.<n>`).
On the server: `/opt/tidlly` (Compose project `tidlly`, containers `tidlly-*`, volumes `tidlly_*`),
`tidlly-auto-deploy.timer`, `TIDLLY_TAG` / `TIDLLY_LANDING_TAG` / `TIDLLY_DOCS_TAG`, and the daily backup
`/etc/cron.d/tidlly-backup`. The old `tadween_*` volumes were left in place after the copy as a
rollback; remove them once the new stack has run cleanly for a while.

## Docs site (since 22 Dec 2026)
docs.tidlly.com is `apps/docs`: Compose service `docs` on `127.0.0.1:4400` (tag `TIDLLY_DOCS_TAG`), an nginx
block in `/etc/nginx/sites-available/tidlly.com` with `client_max_body_size 12m` for the playground's uploads,
and a proxied A record in Cloudflare. On a new server, add the Compose service before `auto-deploy.sh`: a
deploy that fails is not tried again until a newer image (or remove `/opt/tidlly/.auto-deploy/docs`).
