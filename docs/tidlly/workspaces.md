# Workspaces on one plan

A Business or Agency workspace can create more workspaces (one per brand or client). The
new workspaces run on the plan of the workspace that pays for it: no second subscription,
no extra charge.

| Plan (tier) | Workspaces, counting the first | Channels | AI credits a month |
|---|---|---|---|
| Creator (`STANDARD`) | 1 | 5 | 250 |
| Business (`TEAM`) | 5 | 40, shared by all 5 | 750, one balance |
| Agency (`PRO`) | unlimited | unlimited | 2000, one balance |

The numbers are the defaults in `tidlly.defaults.ts` (`DEFAULT_PLANS`). The live values
are the plans in **Admin → Plans** (`Plan.workspaces`, `Plan.channels`; `-1` = unlimited).
Loading the defaults there, or saving a plan, applies them.

## Data model

- `Organization.parentId`: the workspace whose plan this one runs on (`null` = it pays for
  itself). Set once, when the workspace is created from another; never changed.
- `Plan.workspaces`: how many workspaces one subscription covers, counting the first
  (default `1`, `-1` unlimited). It overlays the tier as `pricing[tier].workspaces`
  (`PlansService.getPricing`, `UNLIMITED` for `-1`).
- A new workspace is created by `OrganizationRepository.createWorkspace`: its creator and
  every owner of the paying workspace are its owners (`SUPERADMIN`), so the payer always
  sees and runs it. It has its own API key, no trial (`allowTrial`/`isTrailing` false), no
  waitlist place and no free-plan access of its own.

## How a child workspace gets the plan

Nothing is copied: the places that read a workspace's plan resolve the parent.

- **Requests in the app** (`AuthMiddleware`), **API keys** (`PublicAuthMiddleware`),
  **OAuth / MCP tokens** (`OAuthRepository.findByAccessToken`) and impersonation load the
  workspace with its parent's subscription in place of its own
  (`onParentPlan` / `PARENT_SUBSCRIPTION` in `organization.repository.ts`). So
  `/user/self` reports the parent's tier, and `req.org.subscription` is the plan.
- **Limits** (`AccessService.forOrganizationId` and `forOrganization`, used by the
  permission checks, posts per month, publishing and AI): a child has its parent's access
  (sign-up date, waitlist place, subscription) while the plan covers it.
- **Coverage**: a plan covers the oldest children first, up to `Plan.workspaces − 1`
  (`AccessService.coversWorkspace`, the child's rank from `AccessRepository.getOrganization`).
  A child the plan doesn't cover (cancelled, or downgraded below the number of
  workspaces) is **paused**: mode `none` with `paused: true`, so `PermissionsService.check`
  allows it nothing (like a waitlisted workspace), AI refuses it (`meterAi`), the public
  API and `/mcp` refuse it (`PublicAuthMiddleware`, `resolveAuth` in `start.mcp.ts`),
  `subscription` loaded as `null` (`OrganizationService.withPlanCoverage`, applied to
  `req.org` in the auth middleware and to `getOrgByIdWithSubscription`), and
  `/user/self` reports `workspacePaused: true` with tier `FREE`. Nothing is deleted or
  disabled for it; it resumes on its own when the plan covers it again. Its channels
  don't count toward the plan's limit while it is paused. Without Stripe (nothing
  limited) every child is covered; an early-access parent with Stripe covers none.
- **A deleted parent** leaves its children on their own (no parent plan).
- **Trials**: a child is on a trial while the paying workspace is
  (`SubscriptionService.isOnTrial`), so trial limits (videos, clipping, reused
  channels) apply there too.
- **Channels** are counted across the family (`AccessService.workspaceFamily`: the
  paying workspace and the children its plan covers) against the plan's limit
  (`AccessService.channelLimitFor`: the higher of the paying workspace's
  `Subscription.totalChannels` and the plan's channels, so a raised plan applies at once
  without rewriting stored rows): in `PermissionsService.check` (connecting a channel) and
  `IntegrationService.enableChannel` (turning one back on). `/user/self.totalChannels` is
  the workspace's own active channels plus what the plan has left
  (`AccessService.workspaceChannelLimit`), so the app's "add channel" checks stay right in
  every workspace.
- **After a plan change** (payment webhooks: `SubscriptionService.modifySubscription` and
  `modifySubscriptionByOrg` → `applyPlanToChildWorkspaces`): the children the new plan
  still covers keep to its shared channel limit and its team rule: the paying workspace
  keeps its channels first, then each child, oldest first, keeps what is left and the
  rest of its channels are disabled. It logs failures and never throws.
- **AI credits** are one balance: `SubscriptionService.getAiCredits`, `chargeAiCredits` and
  the refunds use `AccessService.billingWorkspaceId`, so usage in a child is recorded on
  the paying workspace's `Credits` rows. Video and clipping allowances are shared too:
  `checkCredits` sums the family's usage (each workspace keeps its own rows).
- **Team members** stay per workspace: each workspace can have the plan's number of
  members besides its owner.
- **Free plan cap**: child workspaces never count toward it (`freeWorkspaces` in
  `access.repository.ts` skips rows with a `parentId`).

## Raising channels applies at once

A plan whose channels went up (Business 15 → 40, Agency 40 → unlimited) applies to people
already subscribed right away: the limit read is the higher of the stored
`Subscription.totalChannels` and the plan's channels. Stored rows are not changed; Stripe
writes the new number at the next renewal. The lower-limits guard still refuses a plan
change that would take anything away from paying workspaces, and it covers `workspaces`
too.

## Endpoints (app API, signed-in user)

| Method | Path | What it does |
|---|---|---|
| `GET` | `/user/workspaces` | `{ billingWorkspaceId, used, limit, admin, canCreate }` for the current workspace's plan. `limit` is `-1` for unlimited; `used` counts the paying workspace. |
| `POST` | `/user/workspaces` | Body `{ name }` (1–60 characters). Creates a workspace on the current plan and returns `{ id, name }`. `403` when the caller is not an active admin or owner of the paying workspace; `400` when the plan has no room left. Switch to it with `POST /user/change-org { id }`. |
| `GET` | `/user/organizations` | Now also returns `parentId` for each workspace. |
| `GET` | `/user/self` | Now also returns `parentWorkspaceId` and `workspacePaused`. |

Without Stripe configured (local development, self-hosting) nothing is limited: any
admin can add workspaces. With Stripe, a workspace without a paid or granted plan
(early access, free plan) covers one workspace.

## Billing in a child workspace

- The billing endpoints that buy something (`/billing/embedded`, `/billing/trial`,
  `/billing/trial/plan`, `/billing/subscribe`, `/billing/sync`, `POST /billing/ai-credits`)
  answer `400` in a child workspace (`BillingController.assertOwnPlan`). The app never
  shows a child the first-billing screen (`/user/self.parentWorkspaceId`). A store
  (RevenueCat) sync for a child is skipped and logged; the mobile app should hide
  purchases when `parentWorkspaceId` is set.
- The Billing page shows whose plan the workspace uses, or that it is paused, and a button
  to switch to the paying workspace (`tidlly/billing/parent.plan.tsx`).
- If the paying workspace's subscription ends, its children pause (see Coverage).
- Signing in without a chosen workspace opens a workspace that pays, not a child.

## App

- Sidebar workspace menu (`tidlly/shell/sidebar.tsx`) and the phone More sheet: admins of
  a plan covering more than one workspace see **New workspace** (dialog in
  `tidlly/shell/workspace.create.tsx`), or **Get more workspaces** (to Billing) once the
  plan's workspaces are used.
- Plan cards list "N workspaces" / "Unlimited workspaces" (`featureItems` key
  `workspaces`, only for plans covering more than one).

The mobile app (tadween-mobile) can use the same two endpoints; it only switches
workspaces today.

## Known limits

- Two creations at the same moment can both pass the limit check (one workspace over).
- The admin console lists child workspaces as workspaces without a plan.
- After an upgrade, channels disabled in children by a downgrade stay off until someone
  turns them back on (the paying workspace's come back on their own).
- The upgrade paywall's "N of M channels" counts the current workspace only.
