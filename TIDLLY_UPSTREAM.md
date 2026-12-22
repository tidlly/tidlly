# Keeping Tadween in sync with Postiz

Tadween is built on [Postiz](https://github.com/gitroomhq/postiz-app) (AGPL-3.0). The `main` branch shares Postiz's full git history, so upstream changes come in with a normal `git merge`, never a copy and paste of files.

This file is the rulebook for every sync, by a person or an agent. When a rule here and an upstream change disagree, Tadween wins.

## Where we are

| | |
| --- | --- |
| Upstream remote | `https://github.com/gitroomhq/postiz-app.git`, branch `main` |
| Last synced upstream commit | `9b382b32` (v2.30.0), branch `sync/postiz-v2.30.0`, 2026-12-22. Ported in Tidlly's design: reconnect suggestions (`Integration.scopes` brought back; channels without stored scopes get none), the admin deletion link (in the admin console, our email template) and the yearly to monthly billing notice. Still open: `reconnectSuggested` on the public API and MCP (waits for the owner), and upstream 9efaf51e (deletion link without signing in, after v2.30.0) |
| Previous sync | `9e77f126` (v2.26.4 plus 12 commits), the sync follow-up PR, 2026-12-11 (one calendar badge fix, ported into `tidlly.scss`) |
| Weekly automation | `.github/workflows/upstream-sync.yml` mirrors upstream into `upstream-main` every Monday and opens a sync PR (or an issue with a compare link). Never merge that PR as it is: every merge into `tadween` deploys, so a sync always goes through the procedure below |

Update this table at the end of every sync.

## The three kinds of paths

### 1. Tadween owned: always keep ours

Never take the upstream version of these. If upstream changed the same file, keep Tadween's file and port only the behaviour you want (see "Bringing an upstream UI change in").

Design system and UI

- `apps/frontend/src/components/tidlly/**` (the Tadween UI kit in `tidlly/ui/` and every Tadween screen: shell, workspace, editor, composer-mobile, billing, admin, analytics, board, media, settings, post-page, referral, today, agent, auth, notifications, instance, sheet)
- `apps/frontend/src/app/tidlly/**` and `apps/frontend/src/app/tidlly.scss` (screen styles, `ui-kit.scss`, `consistency.scss`)
- `apps/frontend/src/components/tidlly/ui/tidlly-ui.scss` (tokens; styles only apply inside `.tdw-ui`, wrap screens in `<TidllyScope>`)
- `apps/frontend/src/app/colors.scss`, `global.scss`, `fonts.ts`, `apps/frontend/tailwind.config.cjs`
- `apps/frontend/public/tidlly/**`, `apps/frontend/public/icons/**` changes, logos, favicons
- Redesigned upstream screens that Tadween rewrote in place: `components/billing/**`, `components/new-launch/manage.modal.tsx`, `components/launches/information.component.tsx`, `components/layout/**`, `components/auth/login.tsx`, the calendar and the post modal
- `.claude/skills/animate-ui/**` (the only animation library allowed is Animate UI)

Repository files Tadween rewrote

- `CLAUDE.md`, `SECURITY.md`, `README.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `.github/PULL_REQUEST_TEMPLATE.md`, `.github/ISSUE_TEMPLATE/**`, `chatgpt-app-submission.json`, `i18n.json`, `docker-compose.yaml`
- Upstream's own processes never come in with them. For example, its `CLAUDE.md` lines about GAdvisory (Postiz's advisory platform) were dropped in PR #201: Tadween takes security reports through `SECURITY.md`

Product and business logic

- `libraries/nestjs-libraries/src/database/prisma/tidlly/**` (plans, access modes, platform settings, provider credentials, admin console, brand defaults)
- `apps/backend/src/api/routes/tidlly/**`, `partners.controller.ts`, `services/auth/platform.admin.guard.ts`
- Billing and permissions: `apps/backend/src/services/auth/permissions/**` (Tadween's `access.mode` early / free / paid / waitlisted logic), `billing.controller.ts`, `stripe.service.ts`, anything that reads `plans.service.ts`
- `libraries/nestjs-libraries/src/integrations/social/x.provider.ts` and `refresh.integration.service.ts`: Tadween's X OAuth 2.0 (switches on when `X_CLIENT_ID` and `X_CLIENT_SECRET` are set; tokens stored as `oauth2:<bearer>`). Upstream has its own flag `X_OAUTH_VERSION`; don't bring it back
- `libraries/nestjs-libraries/src/integrations/social/website.provider.ts` (the Website channel)
- Emails: `libraries/nestjs-libraries/src/emails/**` (Tadween templates, translated by the user's `language`)
- `libraries/nestjs-libraries/src/chat/tools/integration.schedule.post.ts`: Tadween's shared `schedule()` (posts a month limit, billing exempt super admins, ChatGPT directory variant)
- Analytics, consent and pixels: `libraries/react-shared-libraries/src/helpers/posthog.tsx`, `libraries/helpers/src/utils/tracking.consent.ts`, Meta pixel code

Branding and text

- Every customer facing "Postiz" is "Tadween" (PR #126). After a sync, look only at the lines the merge adds: `git diff origin/main...HEAD -U0 -- libraries/react-shared-libraries/src/translation apps/frontend/src apps/landing libraries/nestjs-libraries/src/chat | grep -i '^+.*postiz'`, and fix customer facing hits (a plain `git grep Postiz` finds hundreds of old comments). Internal ids (`ui://postiz/...`, package names, `@gitroom/*` imports) stay as they are
- Translations: `libraries/react-shared-libraries/src/translation/locales/*/translation.json` keep Tadween's keys (`tdw_*`, `today_*` …). Take only the new upstream keys (3 way JSON merge), never the whole upstream file. Hebrew (`he`) was removed on purpose
- `i18n.lock`: keep ours, plus upstream's lines for the keys this sync added. Nothing in Tadween reads the file (no lingo.dev run); keeping it close to upstream only keeps future merges small

Infrastructure

- `apps/landing/**` (marketing site, English and Arabic)
- `var/tidlly/**` (auto-deploy), `.github/workflows/build-images.yml`, `upstream-sync.yml`, `Dockerfile.dev` build args, `docs/tidlly/**`, `patches/**`
- `.env.example` sections Tadween wrote (registration modes, X OAuth 2.0, Sentry, pixels, mail)

### 2. Removed on purpose: keep them deleted

When a merge shows `deleted in HEAD and modified in upstream`, keep the delete (`git rm`) unless the feature is being brought back on purpose:

- Automations (controller, frontend `components/automations/**`, orchestrator workflows and activity, `Sections.AUTOMATIONS`)
- Connect link pages (`integrations/connect/**`, `connect.link.tsx`, `integration.connect.tool.ts`)
- Search posts modal, post attachments tool, platform-analytics components, attribution service, upstream pixel providers (`libraries/nestjs-libraries/src/track/pixel.provider.*` and `track/providers/**`; `track.service.ts` and `track.cookies.ts` stay, the billing controller uses them), LinkedIn and X pixel components
- Upstream admin errors and stats pages (Tadween has its own admin console)
- Plus Jakarta Sans font, Postiz logos, `CCLA.md`, `ICLA.md`, Hebrew translation
- Upstream's repository extras: `.github/agents/*.svg`, `.github/assets/gitroom-*`, `.github/FUNDING.yaml` and `.github/sponsors/`

### 3. Safe to take from upstream

Take these as they come, then check they still compile against Tadween's code:

- Social providers in `libraries/nestjs-libraries/src/integrations/social/*` (except `x.provider.ts` and `website.provider.ts`), provider DTOs
- New orchestrator workflows and activities. First check that the merge edits no workflow file already on `main` and changes no activity's parameters (during the `--no-commit` merge: `git diff --cached --name-status origin/main -- apps/orchestrator`; `A` is a new file, `M` an edited one). A workflow already in production is never edited (`CLAUDE.md`); if upstream edited one, stop and ask
- Public API, MCP tools and widgets (`libraries/nestjs-libraries/src/chat/**`) except the schedule tool above
- Security fixes (OAuth, organization isolation, admin only billing data). Always take these, merging them into Tadween's version of the file where needed
- Prisma schema additions (new columns or models). Keep both sides when both added fields

## Conflict playbook

| Conflict | Resolution |
| --- | --- |
| Translation JSON | 3 way merge: ours, plus keys upstream added, plus values upstream changed where ours still equals the merge base. Then rebrand new strings |
| `i18n.lock` | Ours, plus upstream's lines for the keys this sync added |
| UI component, both sides edited | Keep ours. Port the new state, prop or behaviour into our component in our style (e.g. `stripLinks` in the post modal was added to our store selector and memo deps, nothing else) |
| Backend file Tadween refactored | Keep ours, then re-apply the upstream fix by hand (e.g. upstream's MCP widget output fields went into our shared `schedule()`) |
| Permissions or billing | Ours, plus upstream's security guards (admin only checks) |
| `schema.prisma` | Both. New columns need `prisma db push` on deploy, and an older image may not start against them, so back up the database before merging (see the procedure) |
| Delete vs modify | Keep the delete for everything in section 2, even when the path sits under a section 3 folder (the automation workflows and activity, `integration.connect.tool.ts`, `post.attachments.tool.ts`). Anything else: read what it is, then decide |

## Bringing an upstream UI change in

Upstream UI never lands as is. To adopt an upstream feature that has UI:

1. Read the upstream diff for what it does: new store state, API calls, props.
2. Build the UI with Tadween's components from `components/tidlly/ui` (`primitives`, `forms`, `pickers`, `overlays`, `layout`, `feedback`, `drawer`, `data.table`) inside `<TidllyScope>`, using the tokens in `tidlly-ui.scss` and `colors.scss`. No `--color-custom*`, no new npm UI packages, no other animation libraries.
3. Put new strings in `translation.json` for every locale, Tadween branded, with Arabic checked for right to left layout.
4. Match an existing Tadween screen of the same kind before inventing a pattern.

## Sync procedure

```bash
git remote add upstream https://github.com/gitroomhq/postiz-app.git   # once
git fetch origin tadween
git fetch upstream main --tags
git rev-list --count origin/main..upstream/main                   # how far behind
git describe --tags upstream/main                                     # newest release
git log --no-merges --oneline origin/main..upstream/main           # what's new
git worktree add .worktrees/sync -b sync/postiz-<version> origin/main   # the main checkout is shared
cd .worktrees/sync
git merge --no-ff --no-commit upstream/main
git diff --name-only --diff-filter=U                                  # conflicts
```

Then resolve with the playbook above, run `git grep -n -E '^(<<<<<<<|>>>>>>>)'` to be sure nothing is left, commit with a message that lists every conflict and its resolution, push and open a PR against `tadween` using `.github/PULL_REQUEST_TEMPLATE.md` (with a real `# QA` section). The PR build (`build.yml`) builds the frontend, backend and orchestrator (not the landing site). Merge only after a smoke test of the calendar, the post modal, preview, billing and one real post per changed provider.

Every sync is merged with auto-deploy paused (`docs/tidlly/deploy.md`): pause it, back up the database if the schema changed, merge, wait for the image build, resume it and watch the deploy. The backup, on the server:

```bash
docker exec tadween-postgres-1 sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' | gzip > /home/ubuntu/tadween-private/db-before-<label>-<date>.sql.gz
chmod 600 /home/ubuntu/tadween-private/db-before-<label>-<date>.sql.gz
```

Finally update "Where we are" at the top of this file.
