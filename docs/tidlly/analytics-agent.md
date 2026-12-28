# Analytics and Agent

The Tadween versions of `/analytics` and `/agents`. Both pages keep Postiz's data and runtime and replace only the screens. Postiz's own components (`components/platform-analytics/*`, `components/agents/*`) stay in the tree untouched, apart from one `export` on `LoadMessages`, so upstream syncs merge cleanly.

| Page | Tadween component | Styles |
| --- | --- | --- |
| `/analytics` | `components/tidlly/analytics/analytics.component.tsx` | `app/tidlly/analytics.scss` |
| `/agents/new`, `/agents/[id]` | `components/tidlly/agent/agent.workspace.tsx` (layout), `agent.chat.tsx` (page) | `app/tidlly/agent.scss` |

Both are wrapped in `TidllyScope` (`.tdw-ui`), so they use the kit's token aliases (`--primary`, `--card`…) and nothing leaks into Postiz screens. Light/dark come from the `--tdw-*` tokens; RTL uses logical properties; motion is turned off under `prefers-reduced-motion`.

## Data

| What | Request | Notes |
| --- | --- | --- |
| Channels | `GET /integrations/list` (`useIntegrationList`) | Same SWR key as the calendar. |
| Network names (agent channel panel) | `GET /integrations` (`useAgentNetworks`, SWR key `agent-networks`) | Unchanged Postiz endpoint; `social[].name` by identifier ("LinkedIn Page"). |
| Network numbers | `GET /analytics/:integration?date=N` | Unchanged Postiz endpoint. Only requested for a channel that has an analytics API, is enabled and doesn't need reconnecting. |
| Posts published | `GET /analytics/posts/published?from=ISO&to=ISO[&integration=id]` | **New.** `GetPublishedPostsDto` → `AnalyticsController.getPublishedPosts` → `PostsService.getPublishedPostsSummary` → `PostsRepository.getPublishedPostDates` / `getPublishedPosts` / `countPublishedPosts`. Org-scoped; top-level `PUBLISHED` posts of non-deleted channels. The client sends its local day boundaries (at most 366 days apart), so the counts and the chart's day buckets use the same window. Returns `{ total, previous, published, posts }`: exact counts for the range and the same length of time before it, every post's `{ publishDate, integration { id, name, providerIdentifier } }` (up to 5,000) for the per-day and per-network counts, and the 10 newest posts as `{ id, publishDate, releaseURL, excerpt, integration { id, name, picture, providerIdentifier } }` (plain-text excerpt, 280 characters). |
| Saved chats | `GET /copilot/list`, `GET /copilot/:id/list` | Unchanged; SWR key `threads` as before. |
| Agent runtime | `POST /copilot/agent` (CopilotKit single endpoint, agent `postiz`) | Unchanged, including the `manualPosting` action (`Hooks`) and the `[--Media--]` / `[--integrations--]` blocks the composer appends to each message. |

The ranges each network answers for (`ANALYTICS_RANGES` in `analytics.hooks.tsx`) are the same per-identifier lists as Postiz's `platform.analytics.tsx`, which stays for upstream syncs. Update both when a network gains or loses analytics (a provider-level `analyticsRanges` returned by `/integrations/list` would make this one source; not done here). A network that isn't listed has no analytics API and shows "Posts only".

## Reusable pieces

### `KpiTile` (`analytics.parts.tsx`)

One number with its label, an optional change against the previous period and a sparkline.

```tsx
<KpiTile label="Posts published" value="50" delta={12.5} deltaLabel="vs the 30 days before" trend={[1, 3, 2, 5]} />
```

`delta` is a percentage; pass `null` when the data can't say (it is never invented). It shows as a pill next to the label: green up, red down (the sparkline turns red too), grey flat. `loading` renders the skeleton until the tile has had numbers once; after that the tile keeps its last numbers, dimmed, and rolls them digit by digit to the new ones (Motion, `analytics.motion.tsx`). Key tiles by what they show, so a different metric or channel starts afresh instead of rolling from another's number.

### `ChartCard` + `TidllyChart` (`analytics.parts.tsx`, `analytics.chart.tsx`)

A titled card with a total, around a chart.js area or bar chart. Colours come from `--tdw-*` and update when `<body>` switches theme; animation is off under reduced motion; whole-number data gets whole-number ticks. Pass a memoised `format`.

```tsx
<ChartCard title="Impressions" total="92,356">
  <TidllyChart points={[{ label: '3 Oct', value: 120 }]} format={formatCount} label="Impressions" />
</ChartCard>
```

### `RangePicker` (`analytics.parts.tsx`)

Segmented "last N days" presets plus the FROM–TO date range picker (`analytics.range.tsx`): quick ranges, a month grid (two months on wide screens, one in the phone sheet), typed dates and Apply / Cancel. The range is drawn by two springs measured in days, so the band grows across rows, follows the pointer before the last day is picked, and glides when a quick range is chosen; the months slide in from the side they come from (mirrored right to left). It has its own look (`.tdw-an-rp-*`), not the schedule picker's `.tdw-dp-day`.

```tsx
<RangePicker presets={[7, 30, 90]} value={range} onChange={setRange} maxDays={365} min="2026-01-01" minReason="…" />
```

### `ChannelList` (`analytics.parts.tsx`)

"All channels" plus each channel with its network mark and status: up to N days, posts only, reconnect needed, finish setup, disabled. On phones it becomes a scrolling row of chips.

### `ChannelTotals` (`analytics.parts.tsx`)

The Overview's "Channel totals" card: one row per channel, every channel listed, with the posts published in the range and the network's first three numbers for it (the same series, in the same order, that the channel view puts on its tiles; compact: "29.4K", "318K"). A row opens its channel. Each row makes the channel view's own request (`dataWindow` in `analytics.hooks.tsx` gives both the same `/analytics/:id?date=N`, so the SWR cache and the backend's one-hour cache are shared), with the range cut to what the network keeps: "Network numbers from Nov 29" under the name when it is shorter (the Posts cell keeps the whole range), "It only keeps its last 30 days" when none of it is left. Only channels that can report load (not disabled, waiting on setup, needing a reconnect, or on a network without an API); the others say why in one quiet line. A row loads once it scrolls near the screen (IntersectionObserver, as the media library's next page), so a workspace with many channels doesn't call every network at once. Networks in `BILLED_ANALYTICS` (`analytics.hooks.tsx`, X today: it bills each request) wait for "Show numbers", asked once per range. No previous-period request is made here.

The selected channel lives in the address bar (`?channel=ID`, `useAnalyticsChannel`), next to `from` and `to`: refresh, back and shared links keep it, and an unknown id falls back to the Overview.

```tsx
<ChannelTotals channels={channels} rangesFor={rangesFor} range={range} posts={{ [channelId]: 12 }} onSelect={setSelectedId} />
```

### Channel posts (`GET /analytics/channel-posts`, `ChannelPostsCard`)

Each channel's own posts read from its network, whoever posted them (from Tidlly or in the app), with their lifetime numbers: the optional provider method `channelPosts(integration, since)`, implemented for YouTube, Facebook, Instagram (both), LinkedIn Page, Threads, Pinterest and TikTok through Post for Me. `PostsService.channelPosts` reads them for a 30, 90 or 365-day window, at most 100 a channel (`CHANNEL_POSTS_CAP`), four channels at a time with 20 seconds each, and keeps each list an hour in Redis (a failed read 10 minutes). Posts are never stored. A post sent from Tidlly is recognised by its `releaseId` (a Facebook video post also by its video id, a Post for Me post by its own id), and posts sent from Tidlly that a list missed (a story, past the cap, within the hour) are added from our posts.

The Overview counts these lists for the channels that have them (its tiles, chart, Channel totals and By network), and Tidlly's published posts for the others. A list stopped at its cap marks the range ("Up to 100 recent posts a channel"), and the change is left out when the previous period isn't fully known. On a channel's page, `ChannelPostsCard` lists its posts in the range: thumbnail, text, date, numbers (newest or most viewed first), a "Sent from Tidlly" badge, and the posts whose numbers weren't read (only the newest are asked, a request each) say so.

### `ChatThreadList` (`agent.workspace.tsx`)

New chat, search and the saved chats. Used in the desktop rail and in the phone sheet (`TidllySheet`).

### `ChatBubble` (`agent.parts.tsx`)

The user's message: text (escaped, `dir="auto"`), attached images and videos as thumbnails, the channel block dropped. The assistant side reuses CopilotKit's `AssistantMessage` (markdown, copy, regenerate) behind a Smart (Papyrus gold) mark.

### `ToolCard` (`agent.parts.tsx`)

One card per tool the agent runs, registered once with `useDefaultTool`. Known tools get a sentence ("Scheduled 3 posts", "Checked your channels"…); the scheduling tool also lists each post (channel, local date, text, preview link) and an "Open in calendar" button for that week. Unknown tools show their name and the raw input/output under "Details".

### Agent layout (`agent.workspace.tsx`)

Like Postiz's agent page: channels on the start side, the conversation in the middle, saved chats on the end side. `AgentTopBar` holds the chat title; on phones (≤1025px) both side panels are hidden and open as sheets from its "Channels (n)" and Chats buttons. The layout renders whatever the AI state is, so the channels and chats stay usable when AI isn't configured.

### `ChannelPanel` (`agent.parts.tsx`)

Every connected channel, multi-select, as in Postiz's `AgentList` (`components/agents/agent.tsx`). Each row is a `role="checkbox"` with the channel's avatar and network badge, its name, the network name and its state (Reconnect needed / Finish setup / Disabled). Disabled channels show but can't be ticked; "Select all" skips them. It has the "n of m selected" count, Select all / Clear, a search field from 6 channels, customer filters when the workspace has more than one customer, and a collapsed mode (avatars with a tick) behind Postiz's `collapseMenu` cookie. The panel is the only control that changes the selection; it lives in `AgentWorkspaceContext.selected`, which `agent.chat.tsx` sends exactly as Postiz does: CopilotKit `properties.integrations` (the full channel objects) and the `[--integrations--]` block appended to each message.

```tsx
<ChannelPanel collapsed={collapsed} onCollapse={setCollapsed} /> // desktop panel
<ChannelPanel />                                                  // phone sheet (the sheet has the title)
```

### `SuggestedPrompts` (`agent.parts.tsx`)

The empty-chat greeting: it tells the user to pick channels in the panel (on the left in English, on the right in Arabic; "Tap Channels at the top" on phones) and offers four LinkedIn-first prompts in the UI language. A prompt fills the composer; it doesn't send.

## States

| Page | State | What shows |
| --- | --- | --- |
| Analytics | No channels | Empty state with "Go to the calendar to add channels". |
| Analytics | Network without an API (e.g. LinkedIn profile) | Banner "No analytics from this network"; Tadween's own numbers still show. |
| Analytics | `refreshNeeded` / `inBetweenSteps` / `disabled` | Card with Reconnect (Postiz's refresh flow) or a link to the calendar. |
| Analytics | Network returned `[]` | Postiz's "needs to be refreshed" message with Refresh Channel. |
| Analytics | Request failed | "Couldn't load … analytics" with Try again and Reconnect. |
| Analytics | Loading | Skeleton tiles and charts. |
| Analytics (Channel totals) | Network with one total per request (TikTok, followers) and a range that doesn't end today | "Its totals show when the range ends today". |
| Analytics (Channel totals) | Request failed / returned `[]` | "Couldn't load its numbers" with Try again / "Refresh the channel to see its numbers". |
| Agent | No OpenAI key (`ai.available` false) | Channels and chats as usual; the conversation shows "AI isn't configured" (admins also see the three steps to turn it on) above a disabled composer. |
| Agent | Empty chat | Greeting and suggested prompts. |
| Agent | Running | "Thinking…", the send button becomes Stop, tool cards spin until done. |

## Not done

- Rename and delete chats: the backend has no endpoints for them.
- Deltas for network metrics only show when the network reports `percentageChange`; Postiz's providers mostly send 0, so most tiles show none.
- One grand total across networks on "All channels": each network names and counts its numbers differently (views, impressions, unique viewers), so Channel totals shows each channel's own numbers instead of adding them up.
- Channel posts on X (each request is billed) and native TikTok (`video.list` isn't approved yet).
