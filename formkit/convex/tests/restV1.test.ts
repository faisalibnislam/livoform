import { expect, test } from "vitest";
import { backend, form, person } from "./fixtures.helpers";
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

test("a v1 key reads only what its permissions allow", async () => {
  const t = backend();
  const me = await person(t, "me@example.com");
  const formId = await form(t, me.userId);
  const key = async (token: string, scopes?: string[]) =>
    t.run(async (ctx) =>
      ctx.db.insert("apiKeys", { ownerId: me.userId, name: "Test", prefix: token.slice(0, 12), hash: await sha256Hex(token), scopes, createdAt: Date.now() }),
    );
  const publishOnly = `fk_live_${"cd".repeat(24)}`;
  const legacy = `fk_live_${"ef".repeat(24)}`;
  await key(publishOnly, ["forms:publish"]);
  await key(legacy);
  const get = (token: string, path: string) => t.fetch(path, { headers: { Authorization: `Bearer ${token}` } });

  expect((await get(publishOnly, `/api/v1/forms/${formId}/responses`)).status).toBe(403);
  expect((await get(publishOnly, "/api/v1/forms")).status).toBe(403);
  // Keys from before permissions read forms and responses, as they always did.
  expect((await get(legacy, `/api/v1/forms/${formId}/responses`)).status).toBe(200);
});
