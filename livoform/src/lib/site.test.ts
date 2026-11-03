import { describe, expect, test } from "vitest";
import { lapsedDomainPath } from "./site";

describe("a custom domain whose plan lapsed", () => {
  test("a form's link goes to the same form on livoform.com", () => {
    expect(lapsedDomainPath("acme", "/contact")).toBe("/acme/contact");
    expect(lapsedDomainPath("acme", "/contact/", "?utm_source=x")).toBe("/acme/contact?utm_source=x");
  });

  test("the root, and paths that name no form, go to livoform.com's home page, never a bare handle", () => {
    expect(lapsedDomainPath("acme", "/")).toBe("/");
    expect(lapsedDomainPath("acme", "/a/b/c")).toBe("/");
  });

  test("resume and results links keep working as they are", () => {
    expect(lapsedDomainPath("acme", "/r/tok123")).toBe("/r/tok123");
    expect(lapsedDomainPath("acme", "/q/tok123", "?x=1")).toBe("/q/tok123?x=1");
  });
});
