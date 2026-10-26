import { expect, test } from "vitest";
import { api } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { backend, person, type Backend } from "./fixtures.helpers";

/** Another session for the same person, as signing in again makes. */
async function session(t: Backend, userId: Id<"users">) {
  const sessionId = await t.run((ctx) => ctx.db.insert("authSessions", { userId, expirationTime: Date.now() + 86_400_000 }));
  return { sessionId, as: t.withIdentity({ subject: `${userId}|${sessionId}` }) };
}

const alerts = (t: Backend) =>
  t.run(async (ctx) => (await ctx.db.query("inbox").collect()).filter((n) => n.title.startsWith("New sign-in")).length);

test("a sign-in alerts only from a browser this account has not used, or was signed out", async () => {
  const t = backend();
  const me = await person(t, "maya@example.com");
  const laptop = "11111111-aaaa-bbbb-cccc-000000000001";
  const phone = "22222222-aaaa-bbbb-cccc-000000000002";

  // The very first sign-in has nothing to compare against.
  await me.as.mutation(api.security.touch, { device: "Chrome on Mac", browser: laptop });
  expect(await alerts(t)).toBe(0);

  // Signing in again on the same browser, after the session ran out: quiet.
  const again = await session(t, me.userId);
  await again.as.mutation(api.security.touch, { device: "Chrome on Mac", browser: laptop });
  expect(await alerts(t)).toBe(0);

  // A browser never seen before: alerted.
  const other = await session(t, me.userId);
  await other.as.mutation(api.security.touch, { device: "Safari on iPhone", browser: phone });
  expect(await alerts(t)).toBe(1);

  // Signed out from Settings, it is a stranger again.
  await me.as.mutation(api.security.signOutSession, { sessionId: other.sessionId });
  const back = await session(t, me.userId);
  await back.as.mutation(api.security.touch, { device: "Safari on iPhone", browser: phone });
  expect(await alerts(t)).toBe(2);

  // An older app without a browser id keeps the old behaviour: every new session alerts.
  const old = await session(t, me.userId);
  await old.as.mutation(api.security.touch, { device: "Firefox on Windows" });
  expect(await alerts(t)).toBe(3);
});
