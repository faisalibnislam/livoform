import { expect, test } from "vitest";
import { prefilled } from "./prefill";

const hidden = { _id: "h", kind: "field", type: "hidden", key: "client_id" };

test("a hidden field takes its value from the link", () => {
  expect(prefilled([hidden], "?client_id=k57abc123&utm_source=mail")).toEqual({ h: { value: "k57abc123" } });
  expect(prefilled([hidden], "?client_id=a%26b%20c")).toEqual({ h: { value: "a&b c" } });
});

test("without one it takes its default, or stays empty", () => {
  expect(prefilled([{ ...hidden, defaultValue: "none" }], "")).toEqual({ h: { value: "none" } });
  expect(prefilled([hidden], "?other=1")).toEqual({});
});

test("a value is cut at 500 characters, and a field with no key takes nothing", () => {
  expect(prefilled([hidden], `?client_id=${"x".repeat(900)}`).h!.value).toHaveLength(500);
  expect(prefilled([{ ...hidden, key: null }], "?client_id=1")).toEqual({});
});

test("a choice only takes one of its options", () => {
  const pick = { _id: "c", kind: "field", type: "single-choice", key: "plan", options: ["Small", "Large"] };
  expect(prefilled([pick], "?plan=large")).toEqual({ c: { value: "Large" } });
  expect(prefilled([pick], "?plan=huge")).toEqual({});
});
