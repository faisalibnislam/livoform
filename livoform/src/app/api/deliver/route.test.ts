// @vitest-environment node
import { createHmac } from "node:crypto";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const pinnedPost = vi.fn(async () => ({ status: 200 }));
vi.mock("@/lib/pinnedPost", () => ({ pinnedPost }));
const { POST } = await import("./route");

const SECRET = "test-secret";
beforeEach(() => vi.stubEnv("LIVOFORM_PROXY_SECRET", SECRET));
afterEach(() => {
  vi.unstubAllEnvs();
  pinnedPost.mockClear();
});

function call(body: string, at = Date.now(), secret = SECRET) {
  const mac = createHmac("sha256", secret).update(`deliver:${at}:${body}`).digest("hex");
  return POST(new Request("https://livoform.com/api/deliver", { method: "POST", body, headers: { "x-livoform-delivery": `${at}.${mac}` } }));
}

const job = JSON.stringify({ url: "https://hooks.example.com/x", headers: { "Content-Type": "application/json" }, body: "{}" });

test("a delivery signed with the shared secret is sent", async () => {
  const res = await call(job);
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ status: 200 });
  expect(pinnedPost).toHaveBeenCalledWith("https://hooks.example.com/x", { "Content-Type": "application/json" }, "{}");
});

test("an unsigned, wrongly signed or stale delivery is refused", async () => {
  expect((await POST(new Request("https://livoform.com/api/deliver", { method: "POST", body: job }))).status).toBe(401);
  expect((await call(job, Date.now(), "other")).status).toBe(401);
  expect((await call(job, Date.now() - 10 * 60_000)).status).toBe(401);
  expect(pinnedPost).not.toHaveBeenCalled();
});

test("without the secret set, the route isn't there", async () => {
  vi.stubEnv("LIVOFORM_PROXY_SECRET", "");
  expect((await call(job)).status).toBe(404);
});

test.each(["null", "[]", "true", "123", '"text"', '{"url":"https://hooks.example.com/x","body":"{}","headers":[]}'])("malformed signed payload %s is refused without forwarding", async (body) => {
  const res = await call(body);
  expect(res.status).toBe(400);
  expect(pinnedPost).not.toHaveBeenCalled();
});
