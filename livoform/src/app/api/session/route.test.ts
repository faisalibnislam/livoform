import { expect, test, vi } from "vitest";

vi.mock("@convex-dev/auth/nextjs/server", () => ({ convexAuthNextjsToken: async () => "jwt" }));

const { GET } = await import("./route");
const ask = (headers: Record<string, string>) => GET(new Request("https://livoform.com/api/session", { headers }));

test("the token is given only to Livoform's own pages", async () => {
  expect(await (await ask({ "sec-fetch-site": "same-origin", "sec-fetch-mode": "cors" })).json()).toEqual({ token: "jwt" });
  expect((await ask({ "sec-fetch-site": "cross-site", "sec-fetch-mode": "cors" })).status).toBe(403);
  expect((await ask({ "sec-fetch-site": "same-origin", "sec-fetch-mode": "navigate" })).status).toBe(403);
  // Browsers too old to send the headers are answered as before.
  expect(await (await ask({})).json()).toEqual({ token: "jwt" });
});
