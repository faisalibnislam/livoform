import { expect, test } from "vitest";
import { internal } from "../_generated/api";
import { backend, form, person } from "./fixtures.helpers";
import { RULES } from "../model/rateLimit";

test("AI logic on a live form takes a slot before each model call, per device and per form", async () => {
  const t = backend();
  const owner = await person(t, "owner@example.com");
  const formId = await form(t, owner.userId);
  const reserve = (deviceId?: string) => t.mutation(internal.aiLogic.reserve, { formId, deviceId });
  for (let i = 0; i < RULES.aiLogicPerDevice.max; i++) expect(await reserve("phone")).toBe(true);
  expect(await reserve("phone")).toBe(false);
  // Another device still has its own allowance.
  expect(await reserve("laptop")).toBe(true);
  // Callers that send no device share a tenth of the form's.
  for (let i = 0; i < RULES.aiLogicPerForm.max / 10; i++) expect(await reserve()).toBe(true);
  expect(await reserve()).toBe(false);
});
