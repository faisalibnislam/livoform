// @vitest-environment node
import { describe, expect, test, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("node:dns", () => ({
  lookup: (host: string, _o: unknown, cb: (e: null, a: { address: string; family: number }[]) => void) =>
    cb(null, host === "rebind.example.com" ? [{ address: "93.184.216.34", family: 4 }, { address: "127.0.0.1", family: 4 }] : [{ address: "93.184.216.34", family: 4 }]),
}));

const { publicOnlyLookup, pinnedPost } = await import("./pinnedPost");

function look(host: string, all = false) {
  return new Promise<unknown[]>((resolve) => publicOnlyLookup(host, { all }, (...a) => resolve(a)));
}

describe("publicOnlyLookup", () => {
  test("hands back only the public addresses it checked", async () => {
    const [err, address] = await look("hooks.example.com");
    expect(err).toBeNull();
    expect(address).toBe("93.184.216.34");
  });

  test("refuses a name that also answers with a private address", async () => {
    const [err] = await look("rebind.example.com", true);
    expect(err).toMatchObject({ code: "ENOTPUBLIC" });
  });
});

describe("pinnedPost", () => {
  test("never sends to a private or plain-http address", async () => {
    await expect(pinnedPost("https://127.0.0.1/hook", {}, "{}")).resolves.toEqual({ error: "not-public" });
    await expect(pinnedPost("http://hooks.example.com/hook", {}, "{}")).resolves.toEqual({ error: "not-public" });
  });
});
