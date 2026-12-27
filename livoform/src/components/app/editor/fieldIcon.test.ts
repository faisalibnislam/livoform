import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { FIELD_TYPES } from "./fieldTypes";

test("every entry in the library has its own icon, not the fallback", () => {
  const map = readFileSync(new URL("./FieldIcon.tsx", import.meta.url), "utf8");
  const named = new Set([...map.matchAll(/^ {2}"?([a-z0-9-]+)"?: [A-Z]\w+,$/gm)].map((m) => m[1]));
  expect(FIELD_TYPES.filter((t) => !named.has(t.icon)).map((t) => t.type)).toEqual([]);
});
