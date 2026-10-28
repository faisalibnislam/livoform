// @vitest-environment node
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { expect, test, vi } from "vitest";
import { GO_SPOTS, HOW_TO, PLACES, SPOTS, guideText } from "../../../../convex/model/appGuide";
import { spotlight } from "./spotlight";

/**
 * Livoform AI's map against the app itself: every place is a real page, every
 * Settings tab and form tab is on the map, every button it points at is
 * marked in the app, and pointing never presses anything.
 */

const SRC = join(__dirname, "../../..");
const read = (path: string) => readFileSync(join(SRC, path), "utf8");

/** The page file that serves an /app path, under the (app) route group. */
function pageFor(pathname: string) {
  const parts = pathname.split("/").filter(Boolean);
  let dir = join(SRC, "app/(app)");
  for (const part of parts) {
    const exact = join(dir, part);
    if (existsSync(exact)) dir = exact;
    else {
      const dynamic = readdirSync(dir).find((d) => /^\[[^\]]+\]$/.test(d) && statSync(join(dir, d)).isDirectory());
      if (!dynamic) return null;
      dir = join(dir, dynamic);
    }
  }
  return existsSync(join(dir, "page.tsx")) ? join(dir, "page.tsx") : null;
}

test("every place on the map is a real page", () => {
  for (const [id, p] of Object.entries(PLACES)) {
    const pathname = p.path.split("?")[0]!.replace(":form", "f123");
    expect(pageFor(pathname), `${id}: ${p.path}`).not.toBeNull();
  }
});

test("every Settings tab is on the map, under its own name and link", () => {
  const settings = read("components/app/Settings.tsx");
  const tabs = [...settings.matchAll(/\{ value: "([a-z]+)", label: "([^"]+)"/g)].map((m) => ({ value: m[1]!, label: m[2]! }));
  expect(tabs.length).toBeGreaterThanOrEqual(10);
  const onMap = Object.keys(PLACES).filter((k) => k.startsWith("settings."));
  expect(onMap.sort()).toEqual(tabs.map((t) => `settings.${t.value}`).sort());
  for (const t of tabs) {
    const place = PLACES[`settings.${t.value}` as keyof typeof PLACES];
    expect(place.label).toBe(`Settings → ${t.label}`);
    expect(place.path).toBe(t.value === "account" ? "/app/settings" : `/app/settings?tab=${t.value}`);
  }
});

test("every tab of a form's builder is on the map", () => {
  const header = read("components/app/EditorHeader.tsx");
  const tabs = [...header.slice(header.indexOf("const TABS")).matchAll(/\{ id: "([a-z]+)", name: "([^"]+)"/g)].map((m) => m[1]!);
  expect(tabs).toContain("build");
  expect(tabs).toContain("settings");
  for (const tab of tabs) {
    const id = `form.${tab}` as keyof typeof PLACES;
    expect(PLACES[id], `form tab ${tab}`).toBeDefined();
    expect(PLACES[id].path).toBe(tab === "build" ? "/app/forms/:form" : `/app/forms/:form?tab=${tab}`);
  }
});

test("every button the map points at is marked in the app", () => {
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (path.endsWith(".tsx")) files.push(readFileSync(path, "utf8"));
    }
  };
  walk(join(SRC, "components"));
  const all = files.join("\n");
  for (const id of GO_SPOTS) {
    expect(all.includes(`data-ask-spot="${id}"`) || all.includes(`spot="${id}"`), `spot ${id}`).toBe(true);
  }
});

test("the jobs only name spots that exist, and the prompt carries all of it", () => {
  for (const job of HOW_TO) {
    for (const [, id] of job.how.matchAll(/Spot: ([a-z.]+)\./g)) expect(SPOTS, `${job.job} → ${id}`).toHaveProperty([id!]);
  }
  const text = guideText();
  for (const id of Object.keys(PLACES)) expect(text).toContain(`- ${id} (`);
  for (const id of GO_SPOTS) expect(text).toContain(`- ${id}:`);
  // No em dashes in anything people read.
  expect(text).not.toContain("—");
});

test("pointing at a button rings it and never presses it", async () => {
  vi.useFakeTimers();
  const el = {
    getBoundingClientRect: () => ({ width: 120, height: 36 }),
    scrollIntoView: vi.fn(),
    setAttribute: vi.fn(),
    removeAttribute: vi.fn(),
    click: vi.fn(),
    focus: vi.fn(),
    dispatchEvent: vi.fn(),
  };
  const doc = { querySelectorAll: vi.fn(() => [el]) } as unknown as Document;
  vi.stubGlobal("window", { setTimeout: (fn: () => void, ms: number) => setTimeout(fn, ms) });
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  const found = await spotlight("company.delete", doc);
  expect(found).toBe(true);
  expect(doc.querySelectorAll).toHaveBeenCalledWith('[data-ask-spot="company.delete"]');
  expect(el.setAttribute).toHaveBeenCalledWith("data-ask-lit", "true");
  expect(el.scrollIntoView).toHaveBeenCalled();
  expect(el.click).not.toHaveBeenCalled();
  expect(el.focus).not.toHaveBeenCalled();
  expect(el.dispatchEvent).not.toHaveBeenCalled();

  // A button that never shows up is reported, not guessed at.
  const empty = { querySelectorAll: vi.fn(() => []) } as unknown as Document;
  const missing = spotlight("team.invite", empty);
  await vi.advanceTimersByTimeAsync(7000);
  expect(await missing).toBe(false);
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
