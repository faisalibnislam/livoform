import { expect, test } from "vitest";
import { HostCache } from "./hostCache";

test("host lookups stay bounded while frequently visited domains remain cached", () => {
  const cache = new HostCache<{ live: boolean } | null>(2);
  cache.set("known.example", { live: true });
  cache.set("old-unknown.example", null);
  expect(cache.get("known.example")).toEqual({ live: true });
  cache.set("new-unknown.example", null);
  expect(cache.get("old-unknown.example")).toBeUndefined();
  expect(cache.get("known.example")).toEqual({ live: true });
  expect(cache.get("new-unknown.example")).toBeNull();
});

test("refreshing a host does not evict another entry", () => {
  const cache = new HostCache<number>(2);
  cache.set("a.example", 1);
  cache.set("b.example", 2);
  cache.set("a.example", 3);
  expect(cache.get("a.example")).toBe(3);
  expect(cache.get("b.example")).toBe(2);
});

test("many distinct unrecognized hosts cannot grow the default cache indefinitely", () => {
  const cache = new HostCache<null>();
  for (let i = 0; i < 1000; i++) cache.set(`unknown-${i}.example`, null);
  let retained = 0;
  for (let i = 0; i < 1000; i++) if (cache.get(`unknown-${i}.example`) === null) retained++;
  expect(retained).toBe(256);
});
