import { expect, test } from "vitest";
import { api } from "../_generated/api";
import { backend, type Backend } from "./fixtures.helpers";

/**
 * Wrong reset codes are counted once per account, however the address is
 * typed. Convex Auth keys its guess limit on the address as given, so before
 * auth.ts settled on one spelling, each change of case or trailing space got
 * ten fresh guesses at the same emailed code.
 */

async function account(t: Backend, email: string) {
  await t.run(async (ctx) => {
    const userId = await ctx.db.insert("users", { email });
    await ctx.db.insert("authAccounts", { userId, provider: "password", providerAccountId: email });
  });
}

async function guess(t: Backend, email: string) {
  await t
    .action(api.auth.signIn, {
      provider: "password",
      params: { flow: "reset-verification", email, code: "000000", newPassword: "a-long-new-password" },
    })
    .catch(() => null);
}

test("every spelling of an address shares one count of wrong reset codes", async () => {
  const t = backend();
  await account(t, "ann@example.com");
  for (const spelling of ["ann@example.com", "Ann@example.com", "ann@example.com ", " ANN@EXAMPLE.COM"]) {
    await guess(t, spelling);
  }
  const limits = await t.run((ctx) => ctx.db.query("authRateLimits").collect());
  expect(limits.map((l) => l.identifier)).toEqual(["ann@example.com"]);
  expect(Math.floor(limits[0]!.attemptsLeft)).toBe(10 - 4);
  // Four sign-ins, each hashing a password: about 2s here, past 5s on a slow CI runner.
}, 20_000);
