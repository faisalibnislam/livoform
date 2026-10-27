import { expect, test } from "vitest";
import { scrub, scrubUrl } from "./sentryScrub";

test("error reports never carry tokens or answers from a URL", () => {
  expect(scrubUrl("https://formkit.app/r/abc123secret")).toBe("https://formkit.app/r/[token]");
  expect(scrubUrl("https://formkit.app/j/invite-token?x=1")).toBe("https://formkit.app/j/[token]");
  expect(scrubUrl("https://formkit.app/acme/sign-up?email=ada@example.com&budget=5000")).toBe("https://formkit.app/acme/sign-up");
  expect(scrubUrl("https://formkit.app/app/forms/f1#x")).toBe("https://formkit.app/app/forms/f1");
});

test("receipt and support links lose their token, headers never go, and messages are masked", () => {
  expect(scrubUrl("https://formkit.app/receipt/abc123")).toBe("https://formkit.app/receipt/[token]");
  expect(scrubUrl("https://formkit.app/support/t0ken")).toBe("https://formkit.app/support/[token]");
  const event = scrub({
    type: undefined,
    message: "Failed for ada@example.com",
    request: { url: "https://formkit.app/api/v2/forms", headers: { Authorization: `Bearer fk_live_${"a1".repeat(24)}` } },
    exception: { values: [{ type: "Error", value: `token fk_live_${"b2".repeat(24)} rejected` }] },
    breadcrumbs: [{ message: "console: sent to sam@example.org" }],
  } as never);
  expect(event.request?.headers).toBeUndefined();
  expect(JSON.stringify(event)).not.toMatch(/example\.(com|org)|fk_live_/);
});
