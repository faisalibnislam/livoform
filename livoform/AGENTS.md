<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Versions and releases

Livoform's version is `MAJOR.UPDATE.PATCH` (`1.0.00`, `1.10.100`): the rules
and every check are `src/lib/version.ts` and `src/lib/release.ts`, and the
record is `src/content/releases.json`. Read the README's "Versions and
releases" before touching any of it.

- **Ordinary work never changes the version.** Fixing a bug, adding a
  feature or finishing a task does not run `npm run release` or edit
  `releases.json`, `package.json`'s version or the lockfile's.
- **Release only when asked.** "Release a small update" is `patch`, "release a
  big update" is `update`. An explicit type from the person always wins.
- **"Prepare a release" with no type:** read the commits since the newest
  release's tag (or `releasedAt`), choose `update` for significant new
  features, several important additions or a substantially changed workflow,
  and `patch` for fixes, refinements, performance, security and maintenance.
  When unsure, `patch`. Say in a sentence why, list the notes from the actual
  changes (nothing invented), and run it with `--dry-run`; write it only once
  the person approves.
- **Never choose `major` yourself**, however large the changes. Only when the
  person asks for a major release, and only with `--confirm-major <version>`
  naming the version they asked for.
- Never push, publish or deploy a release or its tag without approval.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
