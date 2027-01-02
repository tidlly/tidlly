# Super-admin console

`/admin` is the instance owner's console (`User.isSuperAdmin`). This page covers its layout, the DataTable every list uses, the Subscribers page, provider keys and the endpoints. What the console configures (registration, features, plans, branding) is in [super-admin.md](super-admin.md).

## Access

- Routes live in `apps/frontend/src/app/(app)/(admin)/admin/*`, outside the customer `(site)` group, so none of the customer chrome (workspace sidebar, top bar, billing gate, CopilotKit) loads.
- `admin/layout.tsx` (server) asks `/user/self` and redirects anyone who isn't a super admin to `/launches`. That only hides the UI: every API route below is behind `AuthMiddleware` + `PlatformAdminGuard` and answers 403 (Postiz's own `/admin/errors` and `/admin/stats` answer 400).
- While impersonating, the console keeps working for the real super admin (the guard reads the flag the auth middleware keeps for the real login).

## Layout

`components/tidlly/admin/admin.layout.tsx` provides what the pages need (signed-in user context, Mantine modals for Postiz's language/log-out dialogs, toaster, the console's TanStack Query client, Radix's direction and tooltip providers) and renders `AdminShell` (`admin.shell.tsx`).

The frame is shadcn/ui's inset sidebar: the sidebar sits on the page's ground and the header and page live in one raised panel.

- **Sidebar** (`ADMIN_NAV`): Overview, then Customers · Growth · Product · System. The header's first button or ⌘\ / Ctrl+\ collapses it to a 48 px icon rail; the choice is kept in the `tdw-admin-side` cookie. Below 1026 px it is a sheet opened from the menu button; it closes on navigation. The active row's ground glides between rows (Motion `layoutId`).
- **Foot**: the customer app's `AccountMenu`, drawn as a profile block (avatar, name, email).
- **Header** (inside the panel): sidebar toggle, `Group › Page`, global search, "Back to app" as an icon button and the environment badge.
- **Global search** (`admin.search.tsx`): a command palette. The top-bar button, `/` or ⌘K / Ctrl+K opens a centred panel (Animate UI's Radix Dialog). With nothing typed it lists the console's pages (`ADMIN_NAV`, passed in as `nav`); typing filters them and queries the Subscribers and Users list endpoints with `pageSize=5`. Arrows move, Enter opens the row (`?open=<id>` on its page, or the page itself), Esc closes.
- **Page body**: `AdminPage({ title, action, narrow, children })`. The header already names the page, so the title is for screen readers only and no description is shown; `action` is a row of buttons at the end side; `narrow` keeps settings pages in an 880 px column.
- **Theme and language**: the components read the `--adm-*` colour roles set in `apps/frontend/src/app/tidlly/admin.scss` (Tailwind `adm-*` names in `tailwind.config.cjs`), light and dark. Everything uses logical properties; in Arabic the sidebar sits on the right and sheets come from the left. Chrome strings use `useT` with `tdw_admin_*` / `tdw_dt_*` keys (en + ar). Copy inside the older pages (Features, Plans, Branding…) is still English only.

## Components and data

The console has its own component set in `components/tidlly/admin/ui`, written the shadcn/ui way (Tailwind classes, `cva` variants, `cn`) on Animate UI's Radix primitives (`@animate-ui/react/primitives/radix-ui/*`), so menus, dialogs, sheets, switches and tabs move on the app's motion system. It is the one place in the app that uses these libraries (see CLAUDE.md).

| File | What it holds |
| --- | --- |
| `button`, `input`, `badge`, `card`, `table`, `misc` | Button, Input/Textarea/Label, Badge, Card, Table parts, Skeleton/Separator/Alert |
| `dialog` | Dialog and Sheet |
| `menus` | DropdownMenu, Popover, Tooltip, Select |
| `controls` | Switch, Checkbox, Tabs, RadioGroup |
| `chart` | `ChartContainer` and tooltip for Recharts |
| `kit` | Page-level blocks with the prop shapes the pages use: `Section`, `Row`, `Banner`, `StatTile`, `Drawer`, `ConfirmDialog`, option-list `Select`… |
| `data-table` | The list component (below) |

Icons, `RollingNumber`, the toaster and the lists' URL helpers are the app's own (`components/tidlly/ui`).

Data: `admin.api.tsx` has one TanStack Query hook per resource (`useAdminQuery`, cached under `['admin', path]`). After a save a page calls `refetch()`, or `setData(saved)` to write the answer into the cache. The rest of the app stays on SWR, and pages still refresh the public settings copy through SWR (`INSTANCE_SETTINGS_KEY`).

## DataTable

`components/tidlly/admin/ui/data-table.tsx`: shadcn/ui's data table on TanStack Table v9. One component for every admin list. It takes the same props as the kit's `DataTable` (`components/tidlly/ui/data.table.tsx`, still used by customer screens) and uses its URL helpers.

### Modes

| Mode | When | Who does search / filter / sort / paging |
| --- | --- | --- |
| server | `query` + `onQueryChange` from `useTableQuery` | The API. State is in the URL. |
| client | `mode="client"` or no `onQueryChange` | The table, over the `rows` it was given. For short registries (channel types, plans, endpoint list), not database tables. |

### Props

| Prop | Type | Notes |
| --- | --- | --- |
| `id` | string | Remembers hidden columns and density in localStorage (`tdw-dt:<id>:*`), and names the CSV file. |
| `columns` | `DataColumn<R>[]` | `key`, `label`, `title` (plain name for the Columns menu and CSV), `render`, `width`, `align`, `sortable` (server: `key` is the API sort key; client: compares `sortValue`), `hideable` (default true), `defaultHidden`, `csv` (value written to the CSV; columns without it are not exported). |
| `rows`, `rowKey` | | The current page (server) or every row (client). |
| `total` | number | Server mode: total rows for the query. |
| `query`, `onQueryChange` | `TableQuery`, `(patch) => void` | `{ page (0-based), pageSize, sort, order, search, filters }`. |
| `loading`, `error`, `onRetry` | | First load shows skeleton rows; a refresh dims the current rows; an error shows the message and a Try again button. |
| `searchable`, `searchPlaceholder`, `searchText` | | Search box (debounced 300 ms). `searchText` is the client-mode haystack. |
| `filters` | `DataFilter<R>[]` | `{ key, label, options, match? }`, one Select each ("Label: All" clears). `match` is client mode only. "Clear" resets search and filters. |
| `toolbar` | ReactNode | Extra buttons before the Columns / density / export icons. |
| `onRowClick`, `activeKey` | | Clickable rows (Enter too); `activeKey` highlights the open one. |
| `selectable`, `bulkActions(selected, clear)` | | Checkbox column (page-level select all) and a sticky bulk bar. Selection clears when the query changes. |
| `empty` | ReactNode | Shown when there are no rows and nothing is filtered ("Nothing matches these filters." otherwise). |
| `exportAll` | `() => Promise<R[]>` | Server mode CSV of the whole current query. `useExportAll()` (admin.api.tsx) walks the list endpoint at `pageSize=100`, at most 50 pages (5,000 rows). Client mode exports the filtered rows. The file has a UTF-8 BOM so Excel opens Arabic correctly, and cells starting with `= + - @` are prefixed with `'` so a spreadsheet never runs them as formulas. |
| `paginate` | boolean | false = no footer (short lists). |

### URL state (`useTableQuery({ filters, pageSize })`)

`?page` (1-based), `size` (20/50/100), `sort`, `order`, `q`, and one param per filter key. Defaults are left out of the URL. Typing in search replaces the history entry; every other change pushes one, so Back walks through views. Unrelated params are kept. `tableQueryString(query)` turns it into the API query (`page` 0-based, `pageSize`, `sort`, `order`, `search`, filters). `useOpenRow()` reads/writes `?open=<id>` for the row whose drawer is open, so a drawer survives reload and can be linked.

### Drawer (Sheet)

`components/tidlly/ui/drawer.tsx`: `Drawer({ open, onClose, title, description, footer, size: 'md' | 'lg' })`. Slides in from the inline end (left in Arabic), scrim and Escape close it, full width on phones.

## Pages

| Page | List | Row opens |
| --- | --- | --- |
| Overview | the period switch on top (`admin.period.tsx`: `usePeriod` + `PeriodBar`, shared with Usage stats; opens on the last 30 days) and the tiles and charts follow it: new users, new workspaces and new subscriptions with the change against the equal range before (`GET /admin/console/growth?from&to`), channels connected, posts and errors (from `GET /admin/stats`), new users per day and the per-platform charts. Each tile's hint carries the current total; Workspaces by plan and Needs attention show the current state. No change is shown for Today or for new subscriptions (a cancelled subscription's row is deleted) | links to Users and Subscribers (newest first), Channels, Errors, Usage stats |
| Subscribers `/admin/organizations` | server DataTable, filters Plan / Status, sort by workspace, plan, cancel date, channels, members, created; bulk copy owner emails / ids; CSV | workspace drawer |
| Users | server DataTable, filters Status / Role, sort by name, email, last seen, joined; bulk activate / deactivate; CSV | user drawer (workspaces, change plan, impersonate, activate) |
| Channels | client DataTable (order matters, 30-odd rows), filters Show (focus networks / all), Status, In Add channel; order arrows are disabled while filtered | keys drawer |
| Plans | client DataTable | plan dialog |
| Features, Branding | forms (unchanged) | |
| Post errors | server DataTable over Postiz's `GET /admin/errors` (search = user email, filters Platform / unknown first) | error drawer with the provider response and "Copy debug code" |
| Usage stats | `admin.stats.tsx` over Postiz's `GET /admin/stats`: period switch (`PeriodBar` from `admin.period.tsx`; opens on the last 30 days, custom from/to with the kit's `DatePicker`, `admin/ui/date-picker.tsx`, never a native date input), four totals, one client DataTable with a row per platform and a column per count, and two small tables (post source, connected apps). Upstream's `components/admin/admin-stats.component.tsx` is no longer mounted | |
| API | backend URL, Swagger, MCP (copy buttons), public API / webhooks state, the console endpoints grouped by area with a search and a method filter. The list is static (`AREAS` in `admin.api.page.tsx`): add a row when a route is added to `AdminConsoleController` | |
| Telegram alerts | Telegram header card (status, bot, test message, chat ID), events grouped Customers / Billing / Reports; the two follow-up delays sit inside their event rows | |
| Blog `/admin/blog` | client DataTable of the posts written here (cover thumbnail, language, kind, status Draft / Scheduled / Published, goes live, last edited), filters Language / Status; New post | the editor `/admin/blog/:id` (`/admin/blog/new` for a new post) |

### Subscribers

Each row: workspace, owner email, plan (Tadween plan name for the tier, else the tier), status, billing period and provider, cancel date, channels used / limit, members used / limit, created, Stripe customer and subscription ids (hidden column).

Status is derived from what Postiz stores, first match wins: no live `Subscription` row → **none**; `isLifetime` → **lifetime**; `cancelAt` set → **cancelled**; `Organization.isTrailing` → **trialing**; otherwise **active**. Limits: channels = `Subscription.totalChannels` (what Postiz enforces), members = `Plan.teamMembers` for the tier (−1 unlimited).

The drawer shows the subscription (ids copyable), usage (channels, members, published this month / all time, scheduled, failed in 30 days), members (owner first, each with Impersonate) and channels (name, network, connected / needs reconnecting / disabled; never tokens). Actions: **Impersonate owner** (Postiz's `POST /user/impersonate` with the membership id) and **Change plan** (`PUT /admin/console/organizations/:id/tier`, which refuses Stripe-paying and lifetime workspaces). Refunds, coupons and cancelling stay in the app's Admin menu while impersonating, because they act on the current workspace through Stripe. Nothing on this page calls Stripe.

Not stored, so not shown: the current period end (Stripe only) and subscription history.

### Blog

Website › Blog writes posts for the landing site's blog (the posts written in `apps/landing` code stay there and aren't listed).

- **Editor** (`admin.blog.editor.tsx`): the canvas is the post as the site draws it (cover, Bodoni headline, intro, author line, key takeaways box, body, questions), in the site's light colours in both themes. The body (`admin.blog.body.tsx`) is TipTap, already used by the composer: select text for the format bar (bold, italic, link, heading, subheading, quote, code), press + on an empty line for an image or a block, Markdown shortcuts as you type. Images upload through `POST /media/upload-simple` with `preventSave` (the storage's public URL, no media library row) and need alt text. `@tiptap/react/menus` resolves through a `paths` entry in `tsconfig.base.json`, like `@animate-ui/react/*`.
- **Side panel** (`admin.blog.settings.tsx`, a sheet below 1300px): SEO (Google result preview, web address, search title and description with counts, focus keyphrase, 13 advice checks that never block), Social (share card preview, share title and description, blog card text), Details (language, kind, the other-language version, sources, canonical link). "Before publishing" lists what the post needs to go live; the server checks the same list.
- **States**: draft, scheduled or published. The server stores `DRAFT` or `PUBLISHED` with `publishAt`; a `PUBLISHED` post whose `publishAt` is ahead is scheduled, and the landing site's list (`GET /blog/posts`, public, `BlogController`) only returns posts whose time has passed, so a scheduled post goes live by itself on the site's next refresh (every 60 seconds). The web address and language are fixed once a post is live.
- **Direction**: an Arabic post writes right to left; an English post keeps left to right inside the Arabic app through global.scss's `.lbox`, because that file flips `dir="ltr"`. The headline uses Bodoni Moda (`blogHeadlineFont` in `app/fonts.ts`), as on the site.
- **Storage**: `BlogPost` (Tidlly block of the schema), unique per language and address. The body is TipTap JSON; `BlogService` keeps only the nodes and marks the site draws, http(s) / mailto / relative links and http(s) images. The other-language link is kept both ways.

## Provider keys

"Keys" are the app credentials each provider needs (LinkedIn client id/secret, X API key/secret…), listed per provider in `PROVIDER_CREDENTIALS` (`tidlly.defaults.ts`). They used to be env-only.

- **Storage**: `ProviderCredential { name (env var name) @id, value, updatedAt, updatedBy }`. `value` is encrypted with `AuthService.fixedEncryption` (AES-256-CBC keyed from `JWT_SECRET`, the helper Postiz uses for organization API keys and third-party keys).
- **Resolution** (`ProviderCredentialsService`, registered in `DatabaseModule`): console value first, then the deployment's env var. Upstream provider code reads `process.env.<NAME>` in 28 files when it builds an auth URL, refreshes a token or publishes; instead of rewriting those reads (which would conflict with every upstream sync), the service is the one place that resolves the value and publishes it on `process.env` for exactly the names in `PROVIDER_CREDENTIALS`. It runs at start-up and every 60 s in every process that loads `DatabaseModule`: the backend and the orchestrator's Temporal worker. No workflow or activity changed. Removing a console value restores the env var captured at start-up.
- **Write-only**: `PUT /admin/console/providers/:identifier/credentials { values: { NAME: "value" | null } }`. Only names that provider declares are accepted; `null` or `""` removes the console value. Responses and `GET /admin/console/providers` carry `{ name, set, source: console | env | null, unreadable, secret, last4, updatedAt, editable, envOnlyReason, usedBy }` and never a value. `secret` (the name contains SECRET/TOKEN/KEY/MNEMONIC/PASSWORD) masks the input and withholds `last4`. A save is one Prisma transaction; refreshes run one after another so an older read can't overwrite a newer save.
- **Env-only names**: `TELEGRAM_TOKEN` (the Telegram bot is created when the module is imported) and `NEYNAR_CLIENT_ID` (the web app reads it too).
- **Caveats**: a key shared by two channel types (LinkedIn profile and page, Facebook and Instagram) changes both, which the drawer says. Google sign-in reads `YOUTUBE_CLIENT_ID/SECRET` at import, so a console value for YouTube does not change Google sign-in until the env var is set. If `JWT_SECRET` changes, stored values can't be decrypted; the service logs it, falls back to env and reports `unreadable`, and the drawer asks for the value again.

## Endpoints

All in `AdminConsoleController` (`/admin/console`, `PlatformAdminGuard`) unless marked Postiz.

| Method | Path | Query / body | Returns |
| --- | --- | --- | --- |
| GET | `/admin/console/overview` | | counts |
| GET | `/admin/console/organizations` | `page` (0-based), `pageSize` (1–100, default 20), `sort` (`createdAt`, `name`, `tier`, `cancelAt`, `channels`, `members`), `order` (`asc`/`desc`), `search` (name, owner email, exact id or customer id, ≤120 chars), `tier` (`STANDARD`/`PRO`/`TEAM`/`ULTIMATE`/`NONE`), `status` (`active`/`trialing`/`cancelled`/`lifetime`/`none`) | `{ items, total, page, pageSize, pages }` |
| GET | `/admin/console/organizations/:id` | | workspace detail: subscription, members, channels (no tokens), usage, limits |
| PUT | `/admin/console/organizations/:id/tier` | `{ tier }` | unchanged |
| GET | `/admin/console/users` | `page`, `pageSize`, `sort` (`createdAt`, `lastOnline`, `email`, `name`), `order`, `search` (email, name, exact id, workspace name), `status` (`active`/`inactive`), `role` (`superadmin`/`member`) | `{ items, total, page, pageSize, pages }` (was `{ users, … }`) |
| GET | `/admin/console/users/:id` | | one user, same fields as a list row (opens a drawer for a user not on the current page) |
| PUT | `/admin/console/users/:id/activation` | `{ activated }` | unchanged |
| GET / PUT | `/admin/console/providers` | | now includes `credentials.fields`, and `focus` (in the focus list) |
| PUT | `/admin/console/providers/:identifier/credentials` | `{ values }` | key status list |
| GET | `/admin/console/blog` | | the posts written here, newest edit first, with `status` `DRAFT` / `SCHEDULED` / `PUBLISHED` |
| GET | `/admin/console/blog/:id` | | one post |
| POST / PUT | `/admin/console/blog`, `/admin/console/blog/:id` | `BlogPostDto` (`dtos/tidlly/blog.dto.ts`); `status` `DRAFT` (unpublish), `PUBLISHED` (now) or `SCHEDULED` with `publishAt`; without `status` only the content changes | the saved post |
| DELETE | `/admin/console/blog/:id` | | `{ id }` |
| public GET | `/blog/posts` | | the live posts for the landing site, no drafts, scheduled posts, keyphrases or authors |
| Postiz GET | `/admin/errors` | `page`, `limit`, `platform`, `email`, `unknownFirst` | `{ items, total, page, limit, hasMore }` |

Validation: `dtos/tidlly/admin.list.dto.ts` (class-validator through the global `ValidationPipe({ transform: true })`). `sort` must be letters only; an unknown sort key falls back to the list's default order (newest first) with `id` as tie-breaker, so pages never overlap. Paging, sorting and filtering happen in Prisma (`AdminConsoleRepository`); every query selects explicit fields.

### User analytics

`GET /admin/console/users/:id/analytics` feeds the top of the user sheet (`UserAnalytics` in `admin.users.tsx`): post counts by status and by how they were created (web, MCP, API…), channels, AI credits used and bought, the plan of each workspace and the apps the user authorised over MCP. Posts, channels and credits are stored per workspace, so every member of a shared workspace shows the same numbers. It never returns tokens or keys.
