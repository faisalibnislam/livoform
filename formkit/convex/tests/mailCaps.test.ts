import { afterEach, expect, test, vi } from "vitest";
import { internal } from "../_generated/api";
import { backend, person } from "./fixtures.helpers";
import { PER_ACCOUNT, PER_RECIPIENT } from "../model/mailCaps";

afterEach(() => vi.useRealTimers());

test("one address gets at most five respondent emails a day, from every account together", async () => {
  vi.useFakeTimers();
  const t = backend();
  const a = await person(t, "a@example.com");
  const b = await person(t, "b@example.com");
  const take = (ownerId: typeof a.userId, to: string) => t.mutation(internal.notifications.takeMail, { ownerId, to });
  for (let i = 0; i < PER_RECIPIENT.max; i++) expect(await take(i % 2 ? a.userId : b.userId, "Victim@Example.com")).toBe(true);
  expect(await take(a.userId, "victim@example.com")).toBe(false);
  expect(await take(b.userId, "victim@example.com")).toBe(false);
  // Someone else is unaffected, and the next day the address is open again.
  expect(await take(a.userId, "other@example.com")).toBe(true);
  vi.advanceTimersByTime(24 * 60 * 60_000 + 1);
  expect(await take(a.userId, "victim@example.com")).toBe(true);
});

test("a Free account sends at most its daily allowance to respondents", async () => {
  const t = backend();
  const a = await person(t, "a@example.com");
  for (let i = 0; i < PER_ACCOUNT.free.max; i++) {
    expect(await t.mutation(internal.notifications.takeMail, { ownerId: a.userId, to: `p${i}@example.com` })).toBe(true);
  }
  expect(await t.mutation(internal.notifications.takeMail, { ownerId: a.userId, to: "one-more@example.com" })).toBe(false);
});

test("a confirmation past the cap is skipped and logged, not sent", async () => {
  const t = backend();
  const a = await person(t, "a@example.com");
  vi.stubEnv("AUTH_RESEND_KEY", "");
  const { sendToRespondent } = await import("../notifications");
  for (let i = 0; i < PER_RECIPIENT.max; i++) await t.mutation(internal.notifications.takeMail, { ownerId: a.userId, to: "x@example.com" });
  const result = await t.action(async (ctx) => sendToRespondent(ctx as never, a.userId, { to: ["x@example.com"], subject: "Hi", text: "Hi" }));
  expect(result.state).toBe("skipped");
  vi.unstubAllEnvs();
});
