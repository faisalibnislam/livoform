# Staging payment, OAuth and integration checks — 15 November 2026

**Status: normal production build passes; provider success flows are blocked by staging configuration and test-account setup.** The checks below distinguish deployed behavior from local regression tests. No payment was made, no provider account was connected, no email/chat message was sent, and no application or backend was deployed.

## Environment verified

- Vercel project: `livoform` (`prj_rKOoQmpI5Xr9FJMD48tKmydBdwDX`). The local link still has the historical display name `formkit`; the project ID resolves to Livoform.
- Latest preview: <https://livoform-oh78utwe4-faisalibnislam.vercel.app>, deployment `dpl_FbLEV6nvwkx6aafpv9Mi8QDSsNZc`, READY, commit `99a8222f78d41ad98a90059a761f8b632667075f` on a Dependabot branch. This does **not** contain the local audit fixes.
- Preview/development Convex: `confident-goat-482`; production: `formal-terrier-849`. Vercel has separate deployment keys and backend URLs for those targets.
- Protected preview requests used authenticated `vercel curl`. Deployment protection remains enabled.

## Deployed checks

| Check | Observed result |
| --- | --- |
| OAuth authorization route | HTTP 302, but redirects to **production** `https://livoform.com/connect`. Staging isolation failure. |
| OAuth discovery | HTTP 200; issuer and authorization/token/registration endpoints all advertise **production** `https://livoform.com`. Staging isolation failure. |
| Integration callback with invalid state | HTTP 302 with `connected=expired`, correctly rejecting the state, but redirects to the obsolete **`https://formkit.app`** origin. |
| OAuth token exchange with invalid code | HTTP 400, `invalid_grant`. |
| OAuth registration with a JavaScript redirect | HTTP 400, `invalid_redirect_uri`. |
| Polar webhook without a signature | HTTP 403, `Invalid signature`. |
| Stripe webhook for an unknown account | HTTP 404, `Unknown account`. |

Rejection tests may create normal staging rate-limit/security-log records. They did not create customers, forms, subscriptions or provider connections.

## Required staging setup

Environment names were inspected without reading provider secrets. The preview backend currently has email auth, JWT/JWKS, AI and development seed settings, but none of the following provider settings:

| Area | What is needed before success testing |
| --- | --- |
| Origin alignment | Choose one stable staging frontend URL. Set preview Vercel `NEXT_PUBLIC_SITE_URL` and staging Convex `SITE_URL` to that same origin. Currently these are `https://livoform.com` and `https://formkit.app`, respectively. Rebuild the preview after changing the public variable. |
| Secret storage | Configure staging-only `SECRETS_KEY` securely before connecting provider accounts. Never replace an existing encryption key without migrating stored ciphertext. |
| Polar billing | Staging `POLAR_SERVER=sandbox`, `POLAR_ACCESS_TOKEN`, `POLAR_WEBHOOK_SECRET`; sandbox products and a webhook at `https://confident-goat-482.convex.site/polar/webhook`. No Polar variables are presently configured. |
| Stripe form payments | A designated test workspace/user, a restricted `rk_test_…` key connected through the app, and a test-mode webhook for that payment account. Account credentials were not inspected. Do not substitute live keys. |
| Google sign-in | Staging `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`, with the Convex Auth callback registered for the staging backend. |
| Google Sheets | `GOOGLE_INTEGRATION_CLIENT_ID` and `GOOGLE_INTEGRATION_CLIENT_SECRET`; a test Google account. |
| Notion | `NOTION_CLIENT_ID` and `NOTION_CLIENT_SECRET`; a test workspace/database. |
| Airtable | `AIRTABLE_CLIENT_ID` and `AIRTABLE_CLIENT_SECRET`; a test base/table. |
| HubSpot | `HUBSPOT_CLIENT_ID` and `HUBSPOT_CLIENT_SECRET`; a test portal. |

Register each integration callback at the chosen staging origin under `/integrations/callback/<google|notion|airtable|hubspot>`. Keep provider credentials in the backend/provider dashboards, not this document or chat. Staging webhook delivery through the frontend also needs its own matching proxy-secret configuration if using the signed delivery relay.

The environment selection and secure credential setup were requested from the user. No production credentials or settings were copied to preview, and no origin was changed to an arbitrarily selected temporary branch deployment.

## Fixes made locally in this follow-up

- OAuth registration rejects JSON null, arrays and primitives with a controlled `invalid_client_metadata` response; null previously threw.
- Loopback OAuth redirect matching now checks query, fragment and user information as well as host/path. Only the port can vary, preserving desktop-client support. This follows [RFC 8252 §8.4](https://www.rfc-editor.org/rfc/rfc8252#section-8.4).
- Integration callbacks have a 30-second backend timeout and return a non-cacheable HTTP 503 with the existing retry guidance on network failure. The callback is not automatically retried because its authorization code may already have been consumed.
- No styling, visible navigation, feature flags, package scripts or version numbers changed.

Six new OAuth regression cases and three callback assertions failed before their fixes. The final suite passes **1,268 tests across 111 files**, including ten new tests. Provider HTTP calls in the unit tests remain mocked; those passes are not real-provider staging sign-off.

## Production build

`npm run build` succeeds using the normal Next.js 16.4.3 Turbopack path, including frontend TypeScript and all 337 static pages. The old failure persisted in generated `.next/cache/turbopack` state after a sandbox-denied worker socket. A direct socket probe succeeded; archiving only that generated cache made the unchanged build pass. No bundler/configuration workaround was introduced. The original generated cache remains archived locally under `.next/cache/turbopack-before-staging-*`.

A second normal build passed with the final fixes and regenerated cache. Convex TypeScript passed; lint reported zero errors and the same 11 existing warnings. Running this build with `npm start` and Chromium returned HTTP 200 for `/`, `/signin`, and `/integrations` with no captured page exceptions; OAuth discovery returned HTTP 200 advertising S256. This smoke test used the real production bundle, not fixture aliases. The local server was stopped afterward.

## Success flows still to execute

Once the environment above is ready and the reviewed local code is deployed to preview:

1. Polar sandbox checkout and cancellation; verify paid plan/seat state, webhook replay idempotency, and billing reconciliation.
2. Stripe test checkout success/cancellation/retry, webhook settlement and replay, and payment-return reconciliation; verify one response and no duplicate charge.
3. Google sign-in, cancellation, verified-email/account-link handling, logout and reauthentication.
4. MCP OAuth consent → authorization code/PKCE → scoped API access → refresh rotation → replay rejection → revoke, all on the staging origin.
5. Each configured integration: consent/cancellation, target setup, response delivery, update without duplication, token refresh and disconnect. Use designated test destinations only; outgoing chat/email delivery requires explicitly authorized destinations.

These remaining flows cannot honestly be marked passed until sandbox credentials and test accounts are available.
