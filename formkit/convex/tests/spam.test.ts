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

function cloudflareSays(success: boolean) {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ success }), { status: 200 })));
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
  test("a real puzzle is sixteen bits; tests solve easier ones", async () => {
    vi.unstubAllEnvs();
    const { t, formId } = await setup();
    expect((await t.mutation(api.publicForm.puzzle, { formId })).bits).toBe(16);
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
