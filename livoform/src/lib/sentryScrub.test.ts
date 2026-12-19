import { expect, test } from "vitest";
import { isNoise, scrub, scrubUrl } from "./sentryScrub";

test("error reports never carry tokens or answers from a URL", () => {
  expect(scrubUrl("https://livoform.com/r/abc123secret")).toBe("https://livoform.com/r/[token]");
  expect(scrubUrl("https://livoform.com/j/invite-token?x=1")).toBe("https://livoform.com/j/[token]");
  expect(scrubUrl("https://livoform.com/acme/sign-up?email=ada@example.com&budget=5000")).toBe("https://livoform.com/acme/sign-up");
  expect(scrubUrl("https://livoform.com/app/forms/f1#x")).toBe("https://livoform.com/app/forms/f1");
});

test("receipt and support links lose their token, headers never go, and messages are masked", () => {
  expect(scrubUrl("https://livoform.com/receipt/abc123")).toBe("https://livoform.com/receipt/[token]");
  expect(scrubUrl("https://livoform.com/support/t0ken")).toBe("https://livoform.com/support/[token]");
  const event = scrub({
    type: undefined,
    message: "Failed for ada@example.com",
    request: { url: "https://livoform.com/api/v2/forms", headers: { Authorization: `Bearer lf_live_${"a1".repeat(24)}` } },
    exception: { values: [{ type: "Error", value: `token lf_live_${"b2".repeat(24)} rejected` }] },
    breadcrumbs: [{ message: "console: sent to sam@example.org" }],
  } as never);
  expect(event.request?.headers).toBeUndefined();
  expect(JSON.stringify(event)).not.toMatch(/example\.(com|org)|lf_live_/);
});

test("only reports nobody can act on are dropped", () => {
  const event = (type: string, value: string, mechanism = "auto.browser.global_handlers.onunhandledrejection") =>
    ({ exception: { values: [{ type, value, mechanism: { type: mechanism, handled: false } }] } }) as never;
  expect(isNoise(event("ReferenceError", "Can't find variable: EmptyRanges", "onerror"))).toBe(true);
  expect(isNoise(event("TypeError", "Failed to fetch (livoform.com)"))).toBe(true);
  expect(isNoise(event("AbortError", "The operation was aborted."))).toBe(true);
  // A failed request our code caught and reported still counts, as does any other bug.
  expect(isNoise(event("TypeError", "Failed to fetch", "generic"))).toBe(false);
  expect(isNoise(event("TypeError", "x is not a function"))).toBe(false);
  expect(isNoise(event("ReferenceError", "Can't find variable: answers", "onerror"))).toBe(false);
  expect(isNoise({} as never)).toBe(false);
});
