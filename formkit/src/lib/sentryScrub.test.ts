import { expect, test } from "vitest";
import { scrub, scrubUrl } from "./sentryScrub";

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
