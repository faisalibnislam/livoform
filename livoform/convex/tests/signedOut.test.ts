import { ConvexError } from "convex/values";
import { expect, test } from "vitest";
import { api } from "../_generated/api";
import { backend, person } from "./fixtures.helpers";

const codeOf = (p: Promise<unknown>) =>
  p.then(
    () => null,
    (e) => {
      expect(e).toBeInstanceOf(ConvexError);
      const data = (e as ConvexError<string | { code: string }>).data;
      return (typeof data === "string" ? (JSON.parse(data) as { code: string }) : data).code;
    },
  );

test("the app can tell a missing sign-in from a session that ended", async () => {
  const t = backend();
  const ann = await person(t, "ann@example.com");
  expect(await codeOf(ann.as.query(api.forms.summary, {}))).toBeNull();
  expect(await codeOf(t.query(api.forms.summary, {}))).toBe("signed-out");
  await t.run((ctx) => ctx.db.delete(ann.sessionId));
  expect(await codeOf(ann.as.query(api.forms.summary, {}))).toBe("session-ended");
});

test("an account that is gone counts as an ended session", async () => {
  const t = backend();
  const ann = await person(t, "ann@example.com");
  await t.run((ctx) => ctx.db.delete(ann.userId));
  expect(await codeOf(ann.as.query(api.forms.summary, {}))).toBe("session-ended");
});
