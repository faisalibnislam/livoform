import { expect, test } from "vitest";
import { api } from "../_generated/api";
import { cleanThanks, riskyPattern, webUrl } from "../model/safeInput";
import { backend, form, person } from "./fixtures.helpers";

test("thank-you links are http(s) only, whichever way they are saved", async () => {
  expect(webUrl("javascript:alert(1)")).toBeUndefined();
  expect(webUrl("data:text/html,<script>")).toBeUndefined();
  expect(webUrl("https://acme.com/next")).toBe("https://acme.com/next");
  expect(cleanThanks({ title: "Thanks", buttonUrl: "javascript:x", redirect: "https://acme.com" })).toEqual({ title: "Thanks", buttonUrl: undefined, redirect: "https://acme.com/" });

  const t = backend();
  const me = await person(t, "me@example.com");
  const formId = await form(t, me.userId, { thanks: { title: "Thanks", message: "" } });
  await me.as.mutation(api.forms.patchSettings, { formId, key: "thanks", patch: { buttonUrl: "javascript:alert(1)" } });
  expect(((await t.run((ctx) => ctx.db.get(formId)))!.thanks as { buttonUrl?: string }).buttonUrl).toBeUndefined();
});

test("security settings take only their known switches", async () => {
  const t = backend();
  const me = await person(t, "me@example.com");
  const formId = await form(t, me.userId);
  await me.as.mutation(api.forms.patchSettings, { formId, key: "security", patch: { spam: false, passwordHash: "x", extra: "nope", multiple: "yes" } });
  const security = (await t.run((ctx) => ctx.db.get(formId)))!.security as Record<string, unknown>;
  expect(security).toMatchObject({ spam: false });
  expect(security).not.toHaveProperty("passwordHash");
  expect(security).not.toHaveProperty("extra");
  expect(security).not.toHaveProperty("multiple");
});

test("a pattern that can backtrack for ever is refused", async () => {
  for (const p of ["(a+)+$", "(\\w*)*", "(.+)+@", "(x{1,})*", "(a)\\1"]) expect(riskyPattern(p)).toBe(true);
  for (const p of ["^[A-Z]{2}\\d{4}$", "(ab)+", "\\d+-\\d+", "[a-z]+@[a-z]+\\.com"]) expect(riskyPattern(p)).toBe(false);
  const t = backend();
  const me = await person(t, "me@example.com");
  const formId = await form(t, me.userId);
  const blockId = await me.as.mutation(api.blocks.add, { formId, kind: "field", type: "short-text", title: "Code" });
  await expect(me.as.mutation(api.blocks.update, { blockId, patch: { validation: { pattern: "(a+)+$" } } } as never)).rejects.toThrow(/repeats a group/);
});
