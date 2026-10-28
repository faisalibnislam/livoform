/**
 * Tells search engines that use IndexNow (Bing, which ChatGPT search and
 * Copilot draw on, plus Yandex, Seznam and Naver) which pages changed, so they
 * recrawl them now instead of whenever they next pass by.
 *
 * Reads the live sitemap and sends the pages whose last-modified date is in
 * the last few days; `--all` sends every page (for a first run). Run by
 * .github/workflows/indexnow.yml after each production deploy, or by hand:
 *
 *   node scripts/indexnow.mjs [--all]
 *
 * The key is public by design: the engines check it against the file of the
 * same name at the site's root, so it is read from that file's name here
 * (public/<32 hex characters>.txt) rather than written out twice.
 */

import { readdirSync } from "node:fs";

const SITE = "https://livoform.com";
const keyFile = readdirSync(new URL("../public/", import.meta.url)).find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (!keyFile) throw new Error("No IndexNow key file in public/.");
const KEY = keyFile.slice(0, -4);
const RECENT_DAYS = 3;

const all = process.argv.includes("--all");
const xml = await (await fetch(`${SITE}/sitemap.xml`)).text();
const since = Date.now() - RECENT_DAYS * 86_400_000;
const urls = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)]
  .map(([, entry]) => ({
    loc: /<loc>(.*?)<\/loc>/.exec(entry)?.[1],
    mod: Date.parse(/<lastmod>(.*?)<\/lastmod>/.exec(entry)?.[1] ?? ""),
  }))
  .filter((u) => u.loc && (all || u.mod >= since))
  .map((u) => u.loc);

if (!urls.length) {
  console.log("IndexNow: nothing changed recently.");
  process.exit(0);
}

// GitHub hears about a deployment a moment before its files are served
// everywhere, so the engine may not find the key file yet (403). Wait and
// try again a few times before giving up.
let res;
for (let attempt = 1; attempt <= 4; attempt++) {
  res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: urls }),
  });
  if (res.status !== 403 || attempt === 4) break;
  console.log(`IndexNow: key not found yet (403), retrying in 30s (${attempt}/3)`);
  await new Promise((r) => setTimeout(r, 30_000));
}
console.log(`IndexNow: sent ${urls.length} URLs, ${res.status} ${res.statusText}`);
// 200 and 202 are both success; anything else fails the job so it is noticed.
if (res.status !== 200 && res.status !== 202) process.exit(1);
