import { expect, test } from "vitest";
import { api } from "../_generated/api";
import { backend, person } from "./fixtures.helpers";

/** Deleting a company takes its name, typed, as well as the click. */

test("a company is deleted only when its name is typed", async () => {
  const t = backend();
  const owner = await person(t, "owner@example.com");
  const companyId = await t.run((ctx) => ctx.db.insert("companies", { ownerId: owner.userId, name: "Involets" }));

  await expect(owner.as.mutation(api.companies.remove, { companyId, confirm: "" })).rejects.toThrow(/Involets/);
  await expect(owner.as.mutation(api.companies.remove, { companyId, confirm: "involet" })).rejects.toThrow();
  expect(await t.run((ctx) => ctx.db.get(companyId))).not.toBeNull();

  await owner.as.mutation(api.companies.remove, { companyId, confirm: " Involets " });
  expect(await t.run((ctx) => ctx.db.get(companyId))).toBeNull();
});
