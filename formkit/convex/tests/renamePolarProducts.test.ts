import { afterEach, expect, test, vi } from "vitest";
import { internal } from "../_generated/api";
import { backend } from "./fixtures.helpers";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

test("renames every product that still carries the old name, across pages, and only those", async () => {
  vi.stubEnv("POLAR_ACCESS_TOKEN", "test-token");
  const old = "Formkit";
  const pages: Record<string, { items: { id: string; name: string }[]; pagination: { max_page: number } }> = {
    "1": { items: [{ id: "p1", name: `${old} Pro (monthly)` }, { id: "p2", name: "Livoform Business (yearly, per seat)" }], pagination: { max_page: 2 } },
    "2": { items: [{ id: "p3", name: `${old} AI credits: 100` }], pagination: { max_page: 2 } },
  };
  const patches: { url: string; body: string }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const u = new URL(String(url));
      if ((init?.method ?? "GET") === "PATCH") {
        patches.push({ url: u.pathname, body: String(init?.body) });
        return new Response("{}", { status: 200 });
      }
      return new Response(JSON.stringify(pages[u.searchParams.get("page") ?? "1"]), { status: 200 });
    }),
  );
  const t = backend();
  const renamed = await t.action(internal.billing.renamePolarProducts, {});
  expect(renamed).toEqual([
    { id: "p1", from: `${old} Pro (monthly)`, to: "Livoform Pro (monthly)" },
    { id: "p3", from: `${old} AI credits: 100`, to: "Livoform AI credits: 100" },
  ]);
  expect(patches).toEqual([
    { url: "/v1/products/p1", body: JSON.stringify({ name: "Livoform Pro (monthly)" }) },
    { url: "/v1/products/p3", body: JSON.stringify({ name: "Livoform AI credits: 100" }) },
  ]);
});
