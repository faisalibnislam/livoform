# Preview harness (development only)

The signed-in application is drawn almost entirely from Convex queries, so it
cannot be looked at without a backend - which is how it came to be written
without ever being rendered.

This harness swaps the Convex client hooks for fixtures, so

    npm run preview

serves the whole app at the real routes (`/app`, `/app/forms`, …) with a
representative account in it. Nothing here is imported by a normal build:
`next.config.ts` only installs the aliases when `LF_PREVIEW=1`.

`npm run shots` drives a browser over those routes and writes
`preview-shots/` - the pass that catches a layout that does not match the
reference renders in `project/shots/`.

The marketing pages name plans by whether Core is on sale, which the preview
can't ask Convex about: it is off, and `LF_PREVIEW_CORE=1 npm run preview`
draws them with Core on sale.

Server-side Convex reads (including published-form metadata and link guards)
also use fixtures. A preview does not need a reachable Convex deployment.

Browser tests start their own preview. If port 3001 is occupied, run
`LF_E2E_PORT=3215 npm run e2e`. To deliberately use a preview you already
started, add `LF_E2E_REUSE=1`; tests otherwise refuse to reuse an unknown server.
