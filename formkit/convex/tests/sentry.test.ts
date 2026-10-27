import { afterEach, expect, test, vi } from "vitest";
import { mask, parseDsn, reportError } from "../model/sentry";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const DSN = "https://abc123def456@o1.ingest.us.sentry.io/42";

test("the DSN gives the envelope address and key", () => {
  expect(parseDsn(DSN)).toEqual({ endpoint: "https://o1.ingest.us.sentry.io/api/42/envelope/", key: "abc123def456" });
  expect(parseDsn("")).toBeNull();
  expect(parseDsn("not a dsn")).toBeNull();
});

test("emails and tokens are masked", () => {
  expect(mask("Polar 422: ada@example.com already has a subscription")).toBe("Polar 422: [email] already has a subscription");
  expect(mask("key sk_live_51Hx9aBcDeFgHiJkLmNoPqRsTuVwXyZ0123456789 refused")).toBe("key [token] refused");
  expect(mask("TypeError: cannot read properties of undefined")).toBe("TypeError: cannot read properties of undefined");
});

test("a caught error is sent to Sentry as an envelope, without personal details", async () => {
  vi.stubEnv("SENTRY_DSN", DSN);
  vi.spyOn(console, "error").mockImplementation(() => {});
  const sent = vi.fn(async (_url: string, _init: RequestInit) => new Response("{}"));
  vi.stubGlobal("fetch", sent);
  await reportError(new Error("Seats for kim@example.com not updated"), "Seats not updated", { status: "500" });
  expect(sent).toHaveBeenCalledTimes(1);
  const [url, init] = sent.mock.calls[0]!;
  expect(url).toBe("https://o1.ingest.us.sentry.io/api/42/envelope/");
  expect((init.headers as Record<string, string>)["X-Sentry-Auth"]).toContain("sentry_key=abc123def456");
  const [, item, body] = String(init.body).split("\n");
  expect(JSON.parse(item!)).toEqual({ type: "event" });
  const event = JSON.parse(body!);
  expect(event.tags).toMatchObject({ runtime: "convex", where: "Seats not updated", status: "500" });
  expect(event.exception.values[0].value).toBe("Seats for [email] not updated");
  expect(JSON.stringify(event)).not.toContain("kim@example.com");
});

test("without a DSN nothing is sent, and a failing Sentry never throws", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const sent = vi.fn(async () => {
    throw new Error("offline");
  });
  vi.stubGlobal("fetch", sent);
  await reportError(new Error("x"), "Somewhere");
  expect(sent).not.toHaveBeenCalled();
  vi.stubEnv("SENTRY_DSN", DSN);
  await expect(reportError(new Error("x"), "Somewhere")).resolves.toBeUndefined();
  expect(sent).toHaveBeenCalledTimes(1);
});

test("Convex's own log line is masked too", async () => {
  const lines: string[] = [];
  const spy = vi.spyOn(console, "error").mockImplementation((...a: unknown[]) => void lines.push(a.map(String).join(" ")));
  await reportError(new Error(`Polar said no for kim@example.com with ${"c3".repeat(20)}`), "Polar");
  spy.mockRestore();
  expect(lines.join("\n")).not.toMatch(/kim@example\.com|c3c3c3c3c3c3c3c3c3c3c3c3c3c3c3c3/);
  expect(lines.join("\n")).toContain("[email]");
});
