// @vitest-environment node
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { STRICT_PATHS } from "./csp";

/** Every area STRICT_PATHS names needs its own per-request 404. */
const areas = /\(([a-z|]+)\)/.exec(STRICT_PATHS.source)![1]!.split("|");

it.each(areas)("/%s has a catch-all that renders a missing address per request", (area) => {
  const page = new URL(`../app/(missing)/${area}/[...missing]/page.tsx`, import.meta.url);
  expect(existsSync(fileURLToPath(page))).toBe(true);
});
