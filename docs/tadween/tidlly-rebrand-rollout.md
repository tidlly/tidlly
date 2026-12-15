# Tidlly rebrand: domain and app rollout plan

Tadween becomes **Tidlly** (from "tidy"). This plan moves the product from `tadween.app` /
`studio.tadween.app` to `tidlly.com` / `app.tidlly.com` without breaking logins, connected
channels, payments, the public API, MCP clients or old media links.

Written 2026-12-15. Start only after the logo and the Arabic name are approved.

## Where things stand (2026-12-15)

| Address | Today | After the rollout |
|---|---|---|
| `tadween.app` | Landing site | 301 to `tidlly.com`, page by page |
| `studio.tadween.app` | The app, API, MCP | Browser pages 301 to `app.tidlly.com`; `/api`, `/mcp`, `/mcp-oauth*`, `/.well-known/*` keep working |
| `media.tadween.app` | R2 bucket `tadween-media` | Kept forever: published posts link to it |
| `tidlly.com`, `www` | Same landing as tadween.app (no redirect) | The landing site |
| `app.tidlly.com` | Mirrors the app; login does not work yet | The app |
| `m.tidlly.com` | Second custom domain on `tadween-media` | Media URL for new uploads |

- Production runs on Google Cloud (`tidlly-prod-1`, 34.18.152.14, Doha) behind Cloudflare. Both zones
  use Cloudflare Origin CA certificates on the server (valid to 2041), so nothing needs renewing.
- nginx: `/etc/nginx/sites-available/tadween.app` and `/etc/nginx/sites-available/tidlly.com`.
- Email: Zoho mailboxes exist for both domains; app email goes out through Resend on `tadween.app`.

## Why login does not work on app.tidlly.com yet

Everything domain-specific is derived from a few settings:

- `FRONTEND_URL` sets the login cookie domain (`getCookieUrlFromDomain` in `auth.controller.ts`), every
  OAuth return address (`${FRONTEND_URL}/integrations/social/<provider>`) and Stripe return URLs.
- `NEXT_PUBLIC_BACKEND_URL`, `MAIN_URL` (CORS), `MCP_URL`, `CLOUDFLARE_BUCKET_URL`,
  `EMAIL_FROM_ADDRESS`, `EMAIL_REPLY_TO` in `/opt/tadween/app.env`.
- The landing is built with `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_APP_URL` and `NEXT_PUBLIC_API_URL` as
  build args in `.github/workflows/build-tadween-images.yml`, so its links change only with a new build.

One app instance sets cookies for one domain, so the switch is a single cutover, not a gradual one.
Every user signs in again once after it.

## Do now (not part of the rebrand)

1. [ ] **Legal hosting disclosure is out of date.** The landing build arg
   `NEXT_PUBLIC_LEGAL_HOSTING_PROVIDER` still says "Amazon Web Services (servers and file storage)".
   Since 2026-12-15 it is Google Cloud (servers) and Cloudflare R2 (file storage). Change the build arg
   and redeploy the landing; check `docs/tadween/legal.md` and `docs/tadween/deploy.md` too.
2. [ ] Shut down the stopped AWS EC2 box once production on Google has run cleanly for a few days.

## Phase 1: preparation (1 to 2 weeks before, no user impact)

Add the new addresses everywhere first. Remove nothing old until Phase 3.

### Providers that need the new return address added

Add `https://app.tidlly.com/integrations/social/<provider>` (keep the studio.tadween.app one). Configured
in production today:

1. [ ] Facebook, Instagram, Threads (Meta app: also App Domains, privacy policy URL, data deletion URL; verify
   `tidlly.com` in Meta Business for the pixel and Conversions API)
2. [ ] X
3. [ ] LinkedIn
4. [ ] TikTok (verify `tidlly.com` in the developer portal the same way `tadween.app` was, with a TXT record;
   a domain change can trigger app review, so start early)
5. [ ] YouTube and Google sign-in (Google Cloud OAuth client: authorized JavaScript origin
   `https://app.tidlly.com`, redirect URI, authorized domain `tidlly.com` verified in Search Console. Changing
   the app name, logo or domains on the consent screen can trigger brand verification again: allow days to weeks)
6. [ ] Google Business Profile (GMB)
7. [ ] Pinterest
8. [ ] Reddit
9. [ ] Tumblr
10. [ ] Discord
11. [ ] Slack
12. [ ] Mastodon
13. [ ] Dribbble
14. [ ] Kick
15. [ ] Whop
16. [ ] GitHub (login)
17. [ ] Apple sign-in (Services ID: domain `app.tidlly.com` and return URL)
18. [ ] Beehiiv uses an API key only: nothing to change

### Other outside services

19. [ ] **reCAPTCHA**: add `app.tidlly.com` and `tidlly.com` to the site key's domains, or sign-up fails after cutover.
20. [ ] **Resend**: add and verify `tidlly.com` (DKIM, SPF, return-path records in the Cloudflare tidlly.com zone).
21. [ ] **Stripe**: business name, website, support email, statement descriptor, branding. Keep the webhook URL
    on `studio.tadween.app/api` (it keeps working); add a tidlly endpoint later if wanted.
22. [ ] **Crisp**: add the new website domain.
23. [ ] **PostHog / Sentry / GTM / Google Ads**: add `tidlly.com` and `app.tidlly.com` to allowed domains and
    final URLs.
24. [ ] **MCP**: registry name `app.tadween/tadween` is tied to the `v=MCPv1` TXT record on tadween.app. Add the
    same record to tidlly.com before registering a Tidlly name. Claude plugin, ChatGPT app and Glama keep using
    `studio.tadween.app` until each listing is updated, so `MCP_URL` moves last (see Phase 3).
25. [ ] **Browser extension**: rebuild with `EXTENSION_ALLOWED_ORIGINS="https://app.tidlly.com/*"` (keep the old
    origin too during the switch) and submit the update to the Chrome Web Store.
26. [ ] **Mobile app** (Apple bundle, RevenueCat): check which API URL the app uses. Keep
    `studio.tadween.app/api` working until a new app version is out.

### Code changes (one PR, merged right before cutover)

27. [ ] Brand: logo, favicons, app icons, `Logo.tsx`, PWA manifest, email templates, i18n strings
    (Tadween to Tidlly, تدوين to تيدلي), landing content, JSON-LD, `llms.txt`.
28. [ ] Remove hardcoded domains: `consent.banner.tsx` privacy fallback, `email.preview.ts`
    (`studio.tadween.app`, `support@tadween.app`), legal text "Sign in at studio.tadween.app"
    (`legal.en.ts`, `legal.ar.ts`), SDK default API URL (`apps/sdk`), READMEs.
29. [ ] Landing build args in `build-tadween-images.yml`: `NEXT_PUBLIC_SITE_URL=https://tidlly.com`,
    `NEXT_PUBLIC_APP_URL=https://app.tidlly.com`, `NEXT_PUBLIC_API_URL=https://app.tidlly.com/api`, referral and
    consent cookie domains `.tidlly.com`.

## Phase 2: cutover (about 30 minutes, at a quiet hour)

1. [ ] Pause auto-deploy (`touch /opt/tadween/auto-deploy.paused`) and take a database dump (see `TADWEEN_UPSTREAM.md`).
2. [ ] Back up `app.env` as `app.env.bak-tidlly-<date>`, then set `FRONTEND_URL=https://app.tidlly.com`,
   `NEXT_PUBLIC_BACKEND_URL=https://app.tidlly.com/api`, `MAIN_URL=https://tidlly.com`,
   `CLOUDFLARE_BUCKET_URL=https://m.tidlly.com`, `EMAIL_FROM_ADDRESS` / `EMAIL_REPLY_TO` on tidlly.com.
   Leave `MCP_URL` and `ENCRYPTION_KEY` unchanged.
3. [ ] Merge the code PR, build images, recreate the app with
   `TADWEEN_TAG=production TADWEEN_LANDING_TAG=production docker compose --env-file .db.env up -d`.
4. [ ] nginx on `studio.tadween.app`: 301 browser paths to `https://app.tidlly.com$request_uri`; keep proxying
   `/api`, `/mcp`, `/mcp-oauth*` and `/.well-known/*` to the backend (POST requests and webhooks cannot follow
   redirects).
5. [ ] nginx on `tadween.app` and `www.tadween.app`: 301 to `https://tidlly.com$request_uri`, page by page.
6. [ ] Test, in English and Arabic:
   1. [ ] Sign up (reCAPTCHA), email sign-in, Google sign-in, Apple sign-in.
   2. [ ] Connect one channel per provider type, and reconnect an existing channel.
   3. [ ] Schedule and publish a post with an image; the media URL is on `m.tidlly.com`.
   4. [ ] Stripe checkout and the webhook (check the subscription row).
   5. [ ] A transactional email arrives from tidlly.com and passes SPF/DKIM.
   6. [ ] Old links: a `studio.tadween.app/launches` link lands on app.tidlly.com; a `media.tadween.app` image still loads.
   7. [ ] Public API and MCP still answer on `studio.tadween.app`.
7. [ ] Resume auto-deploy and watch Sentry for an hour.
8. [ ] Email customers: new address, sign in once more.

**Rollback**: restore `app.env.bak-tidlly-<date>` and the nginx backups, redeploy the previous image tags.
Nothing in the database changes, so rollback is config only.

## Phase 3: after the cutover

1. [ ] Google Search Console "Change of address" from tadween.app to tidlly.com; same in Bing Webmaster Tools.
2. [ ] Update directories and backlinks (list in `marketing-plans/tadween/backlinks/BACKLINK-STATUS.md`),
   social profiles and bios.
3. [ ] Update the MCP registry, Claude plugin, ChatGPT app and Glama to `app.tidlly.com`; then set
   `MCP_URL=https://app.tidlly.com`.
4. [ ] After 60 to 90 days with no traffic on old return addresses, remove the studio.tadween.app OAuth URIs.
5. [ ] Keep `tadween.app` registered for years: the redirects and `media.tadween.app` depend on it.

## Risks

- **Everyone is signed out once** (the cookie domain changes). Announce it.
- **Google brand re-verification** can take weeks if the consent screen name, logo or domains change. Start in Phase 1.
- **TikTok and Meta reviews** may be triggered by domain changes in app settings. Start in Phase 1.
- **MCP clients** break if `MCP_URL` changes before their listings do. It moves last.
- **Mobile app and browser extension** hold the old URLs in their builds. Keep the old API path alive until new versions ship.
- **SEO** dips for a few weeks after any domain move; page-by-page 301s and the Search Console change of address limit it.
