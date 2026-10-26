import { expect, test } from "vitest";
import { backend, person } from "./fixtures.helpers";
import { sha256Hex } from "../model/apiKeys";
import { API_RATE } from "../model/apiAuth";

test("the v1 API is limited per account per minute, like v2", async () => {
  const t = backend();
  const me = await person(t, "me@example.com");
  const token = `fk_live_${"ab".repeat(24)}`;
  await t.run(async (ctx) =>
    ctx.db.insert("apiKeys", { ownerId: me.userId, name: "Test", prefix: token.slice(0, 12), hash: await sha256Hex(token), createdAt: Date.now() }),
  );
  const get = () => t.fetch("/api/v1/forms", { headers: { Authorization: `Bearer ${token}` } });
  for (let i = 0; i < API_RATE.free.max; i++) expect((await get()).status).toBe(200);
  const over = await get();
  expect(over.status).toBe(429);
});
