import { expect, test } from "vitest";
import { api } from "../_generated/api";
import { backend, form, person } from "./fixtures.helpers";

test("the funnel never shows fewer starts than responses, or fewer views than starts", async () => {
  const t = backend();
  const owner = await person(t, "owner@example.com");
  const formId = await form(t, owner.userId, { status: "draft", security: { spam: false, rateLimit: false, multiple: true } });
  const q = await owner.as.mutation(api.blocks.add, { formId, kind: "field", type: "short-text", title: "Your name" });
  await owner.as.mutation(api.forms.publish, { formId });
  // Three people opened and sent it, and no start was recorded for any of them.
  for (const n of [1, 2, 3]) {
    await t.mutation(api.publicForm.recordView, { formId, deviceId: `d${n}` });
    await t.mutation(api.publicForm.submit, { formId, partial: false, answers: [{ blockId: q, value: `Person ${n}` }], deviceId: `d${n}` });
  }
  const data = await owner.as.query(api.analytics.overview, { formId, days: 7 });
  expect(data.views).toBe(3);
  expect(data.starts).toBe(3);
  expect(data.completed).toBe(3);
  expect(data.completionRate).toBe(100);
});
