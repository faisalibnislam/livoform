# Preview harness (development only)

Almost everything in the signed-in app comes from Convex queries, so you
cannot look at it without a backend. That is how it ended up being written
without ever being rendered.

This harness swaps the Convex client hooks for fixtures, so

    npm run preview

serves the whole app at the real routes (`/app`, `/app/forms`, …) with a
sample account in it. A normal build imports nothing from here:
`next.config.ts` only installs the aliases when `LF_PREVIEW=1`.

`npm run shots` drives a browser over those routes and writes
`preview-shots/`. That pass catches layouts that do not match the
reference renders in `project/shots/`.

The marketing pages name plans by whether Core is on sale, and the preview
can't ask Convex about that. It treats Core as off;
`LF_PREVIEW_CORE=1 npm run preview` draws the pages with Core on sale.

Server-side Convex reads (including published-form metadata and link guards)
also use fixtures. A preview does not need a reachable Convex deployment.

Browser tests start their own preview. If port 3001 is taken, run
`LF_E2E_PORT=3215 npm run e2e`. To use a preview you already started on
purpose, add `LF_E2E_REUSE=1`; otherwise the tests refuse to reuse a server
they don't recognise.
