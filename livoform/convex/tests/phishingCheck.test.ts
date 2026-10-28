import { expect, test } from "vitest";
import { api, internal } from "../_generated/api";
import { phishingSignals, stripLinks, worthFlagging, worthHolding } from "../model/phishing";
import { backend, form, makeStaff, person } from "./fixtures.helpers";

/**
 * A form is looked at as it goes live: one asking for credentials goes in
 * the moderation queue, and one from a new free account that does so under a
 * brand's name or with account-scare wording waits for staff before it
 * collects anything. Free accounts' confirmation emails carry no links.
 */


test("the signs: credentials asked for, a brand named, scare wording", () => {
  const phish = phishingSignals({ title: "PayPal: verify your account" }, [{ kind: "field", type: "short-text", title: "Your PayPal password" }]);
  expect(worthHolding(phish)).toBe(true);
  const wifi = phishingSignals({ title: "Conference check-in" }, [{ kind: "field", type: "short-text", title: "Wi-Fi password you were given" }]);
  expect(worthFlagging(wifi)).toBe(true);
  expect(worthHolding(wifi)).toBe(false);
  const plain = phishingSignals({ title: "Book a table" }, [{ kind: "field", type: "short-text", title: "Your name" }]);
  expect(worthFlagging(plain)).toBe(false);
});

test("a new free account's phishing form is held until staff look, and dismissing reopens it", async () => {
  const t = backend();
  const owner = await person(t, "new@example.com");
  const formId = await form(t, owner.userId, { status: "draft", title: "Microsoft 365: your mailbox is full" });
  await owner.as.mutation(api.blocks.add, { formId, kind: "field", type: "short-text", title: "Email password" });
  await owner.as.mutation(api.forms.publish, { formId });

  const held = await t.run((ctx) => ctx.db.get(formId));
  expect(held).toMatchObject({ status: "closed", closing: expect.objectContaining({ closedBy: "Livoform" }) });
  const [row] = await t.run((ctx) => ctx.db.query("moderation").collect());
  expect(row).toMatchObject({ formId, state: "locked", statusBeforeLock: "published" });
  expect(row!.reason).toMatch(/held: asks for .*password/);

  const staff = await person(t, "staff@livoform.com");
  await makeStaff(t, staff, "owner");
  await staff.as.mutation(api.admin.resolveReport, { reportId: row!._id, state: "dismissed" });
  expect((await t.run((ctx) => ctx.db.get(formId)))!.status).toBe("published");
  // Cleared once, it isn't flagged again on the next publish.
  await owner.as.mutation(api.forms.publish, { formId });
  expect(await t.run((ctx) => ctx.db.query("moderation").collect())).toHaveLength(1);
  expect((await t.run((ctx) => ctx.db.get(formId)))!.status).toBe("published");
});

test("a form that only asks for a password is flagged, not held", async () => {
  const t = backend();
  const owner = await person(t, "events@example.com");
  const formId = await form(t, owner.userId, { status: "draft", title: "Conference check-in" });
  await owner.as.mutation(api.blocks.add, { formId, kind: "field", type: "short-text", title: "Wi-Fi password you were given" });
  await owner.as.mutation(api.forms.publish, { formId });
  expect((await t.run((ctx) => ctx.db.get(formId)))!.status).toBe("published");
  expect(await t.run((ctx) => ctx.db.query("moderation").collect())).toEqual([expect.objectContaining({ state: "open" })]);
});

test("free accounts' confirmation emails carry no links; email addresses stay", async () => {
  const stripped = stripLinks("Thanks! Log in at https://evil.example/login or secure-paypal.help/verify. Questions: help@acme.com");
  expect(stripped).not.toMatch(/evil\.example|secure-paypal/);
  expect(stripped).toContain("help@acme.com");
  const t = backend();
  const owner = await person(t, "free@example.com");
  const formId = await form(t, owner.userId, {
    notify: { confirm: true, confirmSubject: "Thanks", confirmBody: "Finish at https://evil.example/x today" },
  });
  const email = await owner.as.mutation(api.blocks.add, { formId, kind: "field", type: "email", title: "Email" });
  const responseId = await t.run((ctx) =>
    ctx.db.insert("responses", {
      formId,
      ownerId: owner.userId,
      submittedAt: Date.now(),
      partial: false,
      answeredCount: 1,
      totalCount: 1,
      status: "new",
      respondentEmail: "victim@example.com",
      answers: [{ blockId: email, question: "Email", value: "victim@example.com" }],
    } as never),
  );
  const job = await t.query(internal.notifications.forResponse, { responseId });
  expect(job?.confirmation?.message).not.toContain("evil.example");
});
