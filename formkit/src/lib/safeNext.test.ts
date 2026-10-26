import { expect, test } from "vitest";
import { safeNext } from "./safeNext";

test("only paths on this site come back", () => {
  expect(safeNext("/app/forms/abc?tab=responses#x")).toBe("/app/forms/abc?tab=responses#x");
  expect(safeNext("/connect?client=1")).toBe("/connect?client=1");
  for (const bad of [
    null,
    "",
    "https://evil.com",
    "//evil.com",
    "/\\evil.com",
    "/\\/evil.com",
    "/\t/evil.com",
    "/%0a/evil.com".replace("%0a", "\n"),
    "javascript:alert(1)",
    "evil.com",
    "/" + "a".repeat(2001),
  ]) {
    expect(safeNext(bad), String(bad)).toBeNull();
  }
});
