import { afterEach, expect, test, vi } from "vitest";
import { api } from "../_generated/api";
import { backend, form, person } from "./fixtures.helpers";

afterEach(() => vi.unstubAllEnvs());

/** A Pro form with an AI follow-up switched on, published. */
async function aiForm() {
  const t = backend();
  const owner = await person(t, "owner@example.com");
  await t.run((ctx) => ctx.db.patch(owner.userId, { plan: "pro", planStatus: "active" } as never));
  const formId = await form(t, owner.userId, { status: "draft", security: { spam: false, rateLimit: false, multiple: true } });
  const q = await owner.as.mutation(api.blocks.add, { formId, kind: "field", type: "long-text", title: "How was it?" });
  await owner.as.mutation(api.blocks.update, { blockId: q, patch: { followUp: { on: true, instruction: "speed" } } });
  await owner.as.mutation(api.forms.publish, { formId });
  const send = () => t.mutation(api.publicForm.submit, { formId, partial: false, answers: [{ blockId: q, value: "fine" }] });
  const charged = async (responseId: string) =>
    t.run(async (ctx) => ({
      response: (await ctx.db.get(responseId as never)) as { aiCharge?: string } | null,
      allowance: await ctx.db.query("aiAllowance").collect(),
    }));
  return { t, owner, send, charged };
}

test("a Pro form whose AI reads the answers is charged once per response", async () => {
  const { send, charged } = await aiForm();
  const sent = await send();
  const { response, allowance } = await charged(sent.responseId);
  expect(response?.aiCharge).toBe("allowance");
  expect(allowance[0]?.responses).toBe(1);
});

test("a Free form with AI rules left from Pro is not charged: the AI does not run", async () => {
  const { t, owner, send, charged } = await aiForm();
  await t.run((ctx) => ctx.db.patch(owner.userId, { plan: "free", planStatus: undefined } as never));
  const sent = await send();
  const { response, allowance } = await charged(sent.responseId);
  expect(response?.aiCharge).toBeUndefined();
  expect(allowance.every((a) => !a.responses)).toBe(true);
});

test("nothing is charged while AI is switched off for the owner", async () => {
  const { t, owner, send, charged } = await aiForm();
  await t.run((ctx) => ctx.db.insert("aiAccess", { userId: owner.userId, enabled: false, changedAt: Date.now() } as never));
  const sent = await send();
  expect((await charged(sent.responseId)).response?.aiCharge).toBeUndefined();
});
