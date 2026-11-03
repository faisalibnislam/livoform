import { afterEach, expect, test, vi } from "vitest";
import { api } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { backend, form, person } from "./fixtures.helpers";
import { quizLate } from "../publicForm";

afterEach(() => vi.useRealTimers());

/** A ten-minute quiz on Core, published, with one marked question. */
async function timedQuiz(timeLimit: number | null = 10) {
  const t = backend();
  const owner = await person(t, "owner@example.com");
  await t.run((ctx) => ctx.db.patch(owner.userId, { plan: "core", planStatus: "active" } as never));
  const formId = await form(t, owner.userId, {
    status: "draft",
    security: { spam: false, rateLimit: false, multiple: true },
    quiz: { enabled: true, results: "instant", ...(timeLimit ? { timeLimit } : {}) },
  });
  const q = await owner.as.mutation(api.blocks.add, { formId, kind: "field", type: "short-text", title: "Capital of France?" });
  await owner.as.mutation(api.forms.publish, { formId });
  const send = (extra: Record<string, unknown> = {}) =>
    t.mutation(api.publicForm.submit, { formId, partial: false, answers: [{ blockId: q, value: "Paris" }], ...extra });
  const quizOf = async (responseId: Id<"responses">) =>
    (await t.run((ctx) => ctx.db.get(responseId)))!.quiz as { late?: boolean; startedAt?: number } | undefined;
  return { t, owner, formId, send, quizOf };
}

test("a timed quiz sent with its attempt, in time, is not late", async () => {
  const { t, formId, send, quizOf } = await timedQuiz();
  const a = await t.mutation(api.publicForm.startQuiz, { formId, deviceId: "d1" });
  const sent = await send({ attemptId: a.attemptId, deviceId: "d1" });
  const quiz = await quizOf(sent.responseId);
  expect(quiz?.late).toBeUndefined();
  expect(quiz?.startedAt).toBe(a.startedAt);
});

test("a timed quiz sent without an attempt cannot skip the timer: it is marked late", async () => {
  const { send, quizOf } = await timedQuiz();
  const sent = await send();
  expect((await quizOf(sent.responseId))?.late).toBe(true);
});

test("an attempt already used for another response, or from another quiz, does not count", async () => {
  const { t, owner, formId, send, quizOf } = await timedQuiz();
  const a = await t.mutation(api.publicForm.startQuiz, { formId, deviceId: "d1" });
  const first = await send({ attemptId: a.attemptId });
  expect((await quizOf(first.responseId))?.late).toBeUndefined();
  const again = await send({ attemptId: a.attemptId });
  expect((await quizOf(again.responseId))?.late).toBe(true);

  // Another form's attempt is not this quiz's clock.
  const otherForm = await form(t, owner.userId);
  const foreign = await t.run((ctx) => ctx.db.insert("quizAttempts", { formId: otherForm, startedAt: Date.now() }));
  const sent = await send({ attemptId: foreign });
  expect((await quizOf(sent.responseId))?.late).toBe(true);
});

test("a quiz with no timer is never late, attempt or not", async () => {
  const { send, quizOf } = await timedQuiz(null);
  const sent = await send();
  expect((await quizOf(sent.responseId))?.late).toBeUndefined();
});

test("quizLate: the attempt's clock, a kept mark on edits, never in preview", () => {
  const start = 1_000_000;
  expect(quizLate(10, { startedAt: start }, null, false, start + 10 * 60_000)).toBe(false);
  expect(quizLate(10, { startedAt: start }, null, false, start + 12 * 60_000)).toBe(true);
  expect(quizLate(10, null, null, false)).toBe(true);
  expect(quizLate(10, null, null, true)).toBe(false);
  expect(quizLate(undefined, null, null, false)).toBe(false);
  const sent = { partial: false, quiz: { late: undefined } } as never;
  expect(quizLate(10, null, sent, false)).toBe(false);
});

test("marking a quiz by hand needs a plan with quizzes", async () => {
  const { t, owner, send } = await timedQuiz(null);
  const sent = await send();
  const r = await t.run((ctx) => ctx.db.get(sent.responseId));
  const blockId = r!.answers[0]!.blockId;
  await owner.as.mutation(api.quiz.grade, { responseId: sent.responseId, blockId, got: 1 });
  await t.run((ctx) => ctx.db.patch(owner.userId, { plan: "free", planStatus: undefined } as never));
  await expect(owner.as.mutation(api.quiz.grade, { responseId: sent.responseId, blockId, got: 0 })).rejects.toThrow();
});
