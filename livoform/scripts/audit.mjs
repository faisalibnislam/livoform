// npm audit --omit=dev --audit-level=high, with a short list of advisories
// that have no fix yet. Anything high or critical that is not listed fails.
import { execFileSync } from "node:child_process";

// Remove an entry as soon as a patched version ships.
const ALLOWED = new Map([
  // picomatch <= 4.0.7, no patched release. Reached only through
  // @sentry/nextjs build tooling (rollup, vite), not request handling.
  // Added 2026-11-18.
  ["GHSA-fc5q-39xc-vjpf", "picomatch ReDoS, no fix published"],
]);

let out;
try {
  out = execFileSync("npm", ["audit", "--omit=dev", "--json"], { encoding: "utf8", maxBuffer: 64 << 20 });
} catch (err) {
  // npm audit exits non-zero when it finds anything; the JSON is still on stdout.
  out = err.stdout;
  if (!out) throw err;
}

const report = JSON.parse(out);
const blocking = new Map();
const allowed = new Set();

for (const vuln of Object.values(report.vulnerabilities ?? {})) {
  for (const via of vuln.via) {
    if (typeof via === "string") continue; // points at another package's entry
    if (via.severity !== "high" && via.severity !== "critical") continue;
    const id = via.url?.split("/").pop() ?? String(via.source);
    if (ALLOWED.has(id)) allowed.add(id);
    else blocking.set(id, `${via.severity}: ${via.name} ${via.range} ${via.title} (${via.url})`);
  }
}

for (const id of allowed) console.log(`Allowed ${id}: ${ALLOWED.get(id)}`);
for (const id of ALLOWED.keys()) {
  if (!allowed.has(id)) console.log(`${id} no longer appears in the audit; remove it from scripts/audit.mjs.`);
}

if (blocking.size) {
  console.error(`${blocking.size} high or critical advisories in production dependencies:`);
  for (const line of blocking.values()) console.error(`  ${line}`);
  process.exit(1);
}
console.log("No unlisted high or critical advisories in production dependencies.");
