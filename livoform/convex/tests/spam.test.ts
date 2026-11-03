import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "../_generated/api";
import { backend, form, person, type Backend } from "./fixtures.helpers";
import type { Id } from "../_generated/dataModel";
import { solve } from "../../src/components/live/puzzle";

/** Solves a real puzzle, as the browser does. */
async function solvedPass(t: Backend, formId: Id<"forms">) {
  const p = await t.mutation(api.publicForm.puzzle, { formId });
  expect(await t.mutation(api.publicForm.solvePuzzle, { id: p.id, nonce: await solve(p.challenge, p.bits) })).toBe(true);
  return p.id;
}

beforeEach(() => vi.stubEnv("LIVOFORM_PUZZLE_BITS", "8"));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function cloudflareSays(success: boolean, extra: Record<string, unknown> = {}) {
  const said = { success, hostname: "livoform.com", action: "livoform-form", ...extra };
  const fetch = vi.fn(async () => new Response(JSON.stringify(said), { status: 200 }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

async function setup(security: Record<string, unknown> = {}) {
  const t = backend();
  const owner = await person(t, "owner@example.com");
  const formId = await form(t, owner.userId, { status: "draft", security: { spam: true, rateLimit: false, multiple: true, ...security } });
  const q = await owner.as.mutation(api.blocks.add, { formId, kind: "field", type: "short-text", title: "Name" });
  await owner.as.mutation(api.forms.publish, { formId });
  const send = (extra: Record<string, unknown> = {}) =>
    t.mutation(api.publicForm.submit, { formId, partial: false, durationMs: 60_000, answers: [{ blockId: q, value: "Ada" }], ...extra });
  return { t, formId, q, send };
}

describe("spam check", () => {
  test("a real puzzle is twenty bits; tests solve easier ones", async () => {
    vi.unstubAllEnvs();
    const { t, formId } = await setup();
    expect((await t.mutation(api.publicForm.puzzle, { formId })).bits).toBe(20);
  });

  test("a submission with no pass is turned away, whatever it claims", async () => {
    const { send } = await setup();
    await expect(send()).rejects.toThrow(/did not send/);
    // The old tick box is no longer trusted.
    await expect(send({ human: true })).rejects.toThrow(/did not send/);
  });

  test("a solved puzzle sends, once", async () => {
    const { t, formId, send } = await setup();
    const pass = await solvedPass(t, formId);
    await expect(send({ pass })).resolves.toBeTruthy();
    await expect(send({ pass })).rejects.toThrow(/did not send/);
  });

  test("a puzzle that is not solved, or solved wrong, is no pass", async () => {
    const { t, formId, send } = await setup();
    const p = await t.mutation(api.publicForm.puzzle, { formId });
    await expect(send({ pass: p.id })).rejects.toThrow(/did not send/);
    // A wrong answer spends the puzzle: no second guess.
    let wrong = 0;
    const { puzzleSolved } = await import("../publicForm");
    while (await puzzleSolved(p.challenge, String(wrong), p.bits)) wrong++;
    expect(await t.mutation(api.publicForm.solvePuzzle, { id: p.id, nonce: String(wrong) })).toBe(false);
    await expect(send({ pass: p.id })).rejects.toThrow(/did not send/);
  });

  test("a pass from one form does not work on another", async () => {
    const a = await setup();
    const pass = await solvedPass(a.t, a.formId);
    const owner = await person(a.t, "two@example.com");
    const other = await form(a.t, owner.userId, { status: "draft", security: { spam: true, rateLimit: false, multiple: true } });
    const q = await owner.as.mutation(api.blocks.add, { formId: other, kind: "field", type: "short-text", title: "Name" });
    await owner.as.mutation(api.forms.publish, { formId: other });
    await expect(
      a.t.mutation(api.publicForm.submit, { formId: other, partial: false, pass, answers: [{ blockId: q, value: "Ada" }] }),
    ).rejects.toThrow(/did not send/);
  });

  test("finishing a saved partial needs a pass too", async () => {
    const { t, formId, q } = await setup();
    const saved = await t.mutation(api.publicForm.submit, { formId, partial: true, answers: [{ blockId: q, value: "Ad" }] });
    const finish = (extra: Record<string, unknown> = {}) =>
      t.mutation(api.publicForm.submit, { formId, partial: false, resumeToken: saved.resumeToken, answers: [{ blockId: q, value: "Ada" }], ...extra });
    await expect(finish()).rejects.toThrow(/did not send/);
    await expect(finish({ pass: await solvedPass(t, formId) })).resolves.toBeTruthy();
  });

  test("forms with the check off send without a pass", async () => {
    const { send } = await setup({ spam: false });
    await expect(send()).resolves.toBeTruthy();
  });
});

describe("Turnstile", () => {
  test("a passed check sends, once", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "secret");
    cloudflareSays(true);
    const { t, formId, send } = await setup();
    const pass = await t.action(api.publicForm.verifyHuman, { formId, token: "tok" });
    expect(pass).toBeTruthy();
    await expect(send({ pass })).resolves.toBeTruthy();
    await expect(send({ pass })).rejects.toThrow(/did not send/);
  });

  test("a failed check gives no pass; the puzzle still works", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "secret");
    cloudflareSays(false);
    const { t, formId, send } = await setup();
    expect(await t.action(api.publicForm.verifyHuman, { formId, token: "bad" })).toBeNull();
    await expect(send({ pass: await solvedPass(t, formId) })).resolves.toBeTruthy();
  });
});

describe("Turnstile: whose token, and how often", () => {
  test("a token from another site, or another widget, gives no pass", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "secret");
    const { t, formId } = await setup();
    cloudflareSays(true, { hostname: "evil.example" });
    expect(await t.action(api.publicForm.verifyHuman, { formId, token: "tok" })).toBeNull();
    cloudflareSays(true, { hostname: undefined });
    expect(await t.action(api.publicForm.verifyHuman, { formId, token: "tok" })).toBeNull();
    // The sign-in page's widget has no action; the form's has its own.
    cloudflareSays(true, { action: undefined });
    expect(await t.action(api.publicForm.verifyHuman, { formId, token: "tok" })).toBeNull();
    cloudflareSays(true, { action: "signin" });
    expect(await t.action(api.publicForm.verifyHuman, { formId, token: "tok" })).toBeNull();
  });

  test("the form's verified custom domain counts, while the plan has custom domains", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "secret");
    const { t, formId } = await setup();
    const ownerId = await t.run(async (ctx) => (await ctx.db.get(formId))!.ownerId);
    await t.run((ctx) =>
      ctx.db.insert("domains", { ownerId, owner: "me", host: "forms.acme.com", status: "active", addedAt: Date.now() }),
    );
    cloudflareSays(true, { hostname: "forms.acme.com" });
    // Free: no custom domains, so not one of the form's hosts.
    expect(await t.action(api.publicForm.verifyHuman, { formId, token: "tok" })).toBeNull();
    await t.run((ctx) => ctx.db.patch(ownerId, { plan: "business", planStatus: "active" } as never));
    expect(await t.action(api.publicForm.verifyHuman, { formId, token: "tok" })).toBeTruthy();
  });

  test("a form that is not published is refused before Cloudflare is asked", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "secret");
    const { t, formId } = await setup();
    const asked = cloudflareSays(true);
    await t.run((ctx) => ctx.db.patch(formId, { status: "closed" } as never));
    expect(await t.action(api.publicForm.verifyHuman, { formId, token: "tok" })).toBeNull();
    expect(asked).not.toHaveBeenCalled();
  });

  test("one device can only ask so often", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "secret");
    const { t, formId } = await setup();
    const asked = cloudflareSays(true);
    const { RULES } = await import("../model/rateLimit");
    for (let i = 0; i < RULES.verifyPerDevice.max; i++) {
      expect(await t.action(api.publicForm.verifyHuman, { formId, token: "tok", deviceId: "d1" })).toBeTruthy();
    }
    expect(await t.action(api.publicForm.verifyHuman, { formId, token: "tok", deviceId: "d1" })).toBeNull();
    expect(asked).toHaveBeenCalledTimes(RULES.verifyPerDevice.max);
    // Another device is not held up by it.
    expect(await t.action(api.publicForm.verifyHuman, { formId, token: "tok", deviceId: "d2" })).toBeTruthy();
  });

  test("puzzles are limited per device too", async () => {
    const { t, formId } = await setup();
    const { RULES } = await import("../model/rateLimit");
    for (let i = 0; i < RULES.puzzlesPerDevice.max; i++) await t.mutation(api.publicForm.puzzle, { formId, deviceId: "d1" });
    await expect(t.mutation(api.publicForm.puzzle, { formId, deviceId: "d1" })).rejects.toThrow(/a lot of answers/);
  });
});

describe("the browser's solver", () => {
  test("hashes exactly as Web Crypto does", async () => {
    const { sha256 } = await import("../../src/components/live/puzzle");
    for (const text of ["", "abc", "x".repeat(55), "x".repeat(56), "x".repeat(64), "y".repeat(130), "héllo"]) {
      const want = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
      expect(sha256(text)).toEqual(want);
    }
  });

  test("its answers pass the server's check", async () => {
    const { puzzleSolved } = await import("../publicForm");
    for (const challenge of ["00112233445566778899aabbccddeeff", "deadbeefdeadbeefdeadbeefdeadbeef"]) {
      expect(await puzzleSolved(challenge, await solve(challenge, 12), 12)).toBe(true);
    }
  });

  test("the live form's widget action matches the one the server checks", async () => {
    const { TURNSTILE_ACTION } = await import("../publicForm");
    const { FORM_TURNSTILE_ACTION } = await import("../../src/components/live/Turnstile");
    expect(FORM_TURNSTILE_ACTION).toBe(TURNSTILE_ACTION);
  });
});
