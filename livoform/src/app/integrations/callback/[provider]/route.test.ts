// @vitest-environment node
import { afterEach, expect, test, vi } from "vitest";

vi.mock("@convex-dev/auth/nextjs/server", () => ({ convexAuthNextjsToken: vi.fn(async () => "session-token") }));
const { GET } = await import("./route");

afterEach(() => vi.unstubAllGlobals());

const callback = () => GET(new Request("https://staging.example/integrations/callback/google?code=test&state=test&provider=notion"), {
  params: Promise.resolve({ provider: "google" }),
});

test("integration callback forwards the session, authoritative provider and backend redirect", async () => {
  const fetcher = vi.fn(async () => new Response(null, { status: 302, headers: { location: "https://staging.example/app?connected=google" } }));
  vi.stubGlobal("fetch", fetcher);
  const res = await callback();
  expect(res.status).toBe(302);
  expect(res.headers.get("location")).toBe("https://staging.example/app?connected=google");
  const [url, init] = (fetcher.mock.calls as unknown as [string, RequestInit][])[0]!;
  expect(new URL(url, "https://backend.example").searchParams.get("provider")).toBe("google");
  expect(init).toMatchObject({ redirect: "manual", cache: "no-store", headers: { Authorization: "Bearer session-token" } });
  expect(init.signal).toBeInstanceOf(AbortSignal);
});

test.each([new TypeError("fetch failed"), new DOMException("Timed out", "TimeoutError")])("integration callback handles backend outages: %s", async (error) => {
  vi.stubGlobal("fetch", vi.fn(async () => { throw error; }));
  const res = await callback();
  expect(res.status).toBe(503);
  expect(res.headers.get("cache-control")).toBe("no-store");
  expect(await res.text()).toContain("try again");
});

test("integration callback handles a backend response without a redirect", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response("Bad request", { status: 400 })));
  expect((await callback()).status).toBe(400);
});
