import { afterEach, expect, test, vi } from "vitest";
import { callerIp, UNSIGNED } from "../model/callerIp";
import { signedIpHeaders } from "../../src/lib/signedIp";

afterEach(() => vi.unstubAllEnvs());

const from = (headers: Record<string, string>) => new Request("https://x.convex.site/agent/forms/a", { headers });

test("a signed address from livoform.com's proxy is trusted", async () => {
  vi.stubEnv("LIVOFORM_PROXY_SECRET", "shared");
  const headers = await signedIpHeaders(from({ "x-real-ip": "203.0.113.7" }));
  expect(await callerIp(from(headers))).toBe("203.0.113.7");
});

test("an address that is unsigned, forged or old is not", async () => {
  vi.stubEnv("LIVOFORM_PROXY_SECRET", "shared");
  expect(await callerIp(from({ "x-forwarded-for": "1.2.3.4" }))).toBe(UNSIGNED);
  expect(await callerIp(from({ "x-livoform-ip": "1.2.3.4" }))).toBe(UNSIGNED);
  const headers = await signedIpHeaders(from({ "x-real-ip": "203.0.113.7" }));
  expect(await callerIp(from({ ...headers, "x-livoform-ip": "198.51.100.1" }))).toBe(UNSIGNED);
  vi.useFakeTimers();
  const old = await signedIpHeaders(from({ "x-real-ip": "203.0.113.7" }));
  vi.advanceTimersByTime(6 * 60_000);
  expect(await callerIp(from(old))).toBe(UNSIGNED);
  vi.useRealTimers();
});

test("before the secret is set, the old headers are read", async () => {
  vi.stubEnv("LIVOFORM_PROXY_SECRET", "");
  expect(await callerIp(from({ "x-forwarded-for": "1.2.3.4, 5.6.7.8" }))).toBe("1.2.3.4");
});
