#!/usr/bin/env node
// Gives the local dev account and a few made-up teammates the demo photos from
// public/people, so avatars show up when testing on localhost.
//
//   node scripts/dev-faces.mjs you@example.com
//
// Dev deployment only: it refuses unless CONVEX_DEPLOYMENT in .env.local is a
// dev one, and convex/devSeed.ts refuses unless that deployment has
// LF_DEV_SEED=1 (`npx convex env set LF_DEV_SEED 1`). Running it again
// replaces the photos and adds nothing twice.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const root = new URL("..", import.meta.url);
const env = readFileSync(new URL(".env.local", root), "utf8");
const deployment = /^CONVEX_DEPLOYMENT=(\S+)/m.exec(env)?.[1] ?? "";
if (!deployment.startsWith("dev:")) {
  console.error(`Not a dev deployment (${deployment || "none"}). Stopping.`);
  process.exit(1);
}

const ownerEmail = process.argv[2];
if (!ownerEmail) {
  console.error("Usage: node scripts/dev-faces.mjs <your dev account's email>");
  process.exit(1);
}

// The same faces src/lib/people.ts gives these names in the demos.
const OWNER_FACE = 45;
const TEAMMATES = [
  { name: "Ravi Menon", email: "ravi@studionine.test", role: "editor", face: 13 },
  { name: "Ben Carter", email: "ben@northstar.test", role: "commenter", face: 62 },
  { name: "Hana Kim", email: "hana@fieldnote.test", role: "editor", face: 22 },
  { name: "Aisha Okafor", email: "aisha@studionine.test", role: "viewer", face: 16 },
];

const photo = (n) => readFileSync(new URL(`public/people/${n}.webp`, root)).toString("base64");
const people = [
  { name: "You", email: ownerEmail, photo: photo(OWNER_FACE) },
  ...TEAMMATES.map(({ face, ...p }) => ({ ...p, photo: photo(face) })),
];

execFileSync("npx", ["convex", "run", "devSeed:faces", JSON.stringify({ ownerEmail, people })], {
  cwd: root,
  stdio: "inherit",
});
console.log(`Saved photos for ${ownerEmail} and ${TEAMMATES.length} teammates.`);
