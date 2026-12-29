import { ConvexError, v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { internalMutation, type MutationCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import { shouldAutoClose } from "./model/forms";
import { servedForm } from "./model/served";
import { admit, answerProblems, store } from "./publicForm";
import { BY_HAND, MAX_ANSWER, MAX_PICKS, endingFor, needsPage, readAnswers, takesMany } from "./agents";

/**
 * POST /api/v2/forms/{id}/responses: an account's own app puts an answer into
 * one of its forms (a lead from its website, say). From there it is a normal
 * response: checked against the published form, counted, announced to
 * webhooks, and answered with whatever emails the form sends.
 *
 * The caller holds the owner's key, so the form's password, its AI agents
 * switch and the limits meant for strangers don't apply. The API's rate
 * limit does.
 */

const SITE = (process.env.SITE_URL ?? "https://livoform.com").replace(/\/$/, "");
const MAX_REF = 100;
const REF_DAYS = 30;
const PRUNE_BATCH = 500;

type Reply = { status: number; body: Record<string, unknown> };
type Problem = { question?: string; message: string };

const refuse = (status: number, message: string, more: { unknown?: string[]; problems?: Problem[] } = {}): Reply => ({
  status,
  body: { error: { status, message, ...more } },
});
const pointer = (id: string) => ({ id, url: `${SITE}/app/responses?open=${id}` });

/** What can't be read as an answer at all. Said plainly, rather than cut short or guessed at. */
function shapeProblems(fields: Doc<"blocks">[], given: Record<string, unknown>): Problem[] {
  const problems: Problem[] = [];
  const seen = new Set<string>();
  for (const [k, raw] of Object.entries(given)) {
    const q = fields.find((x) => x._id === k || (x.key && x.key === k));
    if (!q) continue;
    const bad = (message: string) => problems.push({ question: q._id, message: `${q.title || "A question"}: ${message}` });
    if (seen.has(q._id)) bad("answered twice, by its id and by its key.");
    seen.add(q._id);
    const list = (Array.isArray(raw) ? raw : [raw]).filter((x) => x !== null && x !== undefined && x !== "");
    if (list.some((x) => !["string", "number", "boolean"].includes(typeof x))) bad("send text, a number, true or false, or a list of them.");
    else if (list.length > 1 && !takesMany(q)) bad("takes one answer, not a list.");
    else if (list.length > MAX_PICKS) bad(`takes at most ${MAX_PICKS} answers.`);
    else if (list.some((x) => String(x).length > MAX_ANSWER)) bad(`is longer than ${MAX_ANSWER} characters.`);
  }
  return problems;
}

export async function addResponse(
  ctx: MutationCtx,
  form: Doc<"forms">,
  body: Record<string, unknown>,
  caller: { source: string; name: string },
): Promise<Reply> {
  const { ref, answers: given } = body;
  if (ref !== undefined) {
    if (typeof ref !== "string" || !ref.trim() || ref.length > MAX_REF) return refuse(422, `\`ref\` is text of 1 to ${MAX_REF} characters.`);
    // First of all, so a retry gets its answer even if the form has closed since.
    const before = await ctx.db
      .query("apiRefs")
      .withIndex("by_ref", (q) => q.eq("formId", form._id).eq("source", caller.source).eq("ref", ref))
      .first();
    if (before) return { status: 200, body: pointer(before.responseId) };
  }

  if (form.status !== "published" || shouldAutoClose(form, Date.now())) return refuse(409, "This form isn't taking answers. Publish or reopen it first.");
  const served = await servedForm(ctx, form);
  const stop = await needsPage(ctx, served.form, served.blocks);
  if (stop) return refuse(409, `This form can't be answered through the API. ${stop}`);

  if (!given || typeof given !== "object" || Array.isArray(given) || !Object.keys(given).length) {
    return refuse(422, "`answers` is an object: question id or key to the answer.");
  }
  const fields = served.blocks.filter((x) => x.kind === "field" && !BY_HAND.has(x.type ?? ""));
  const { answers, unknown } = readAnswers(fields, given as Record<string, unknown>);
  if (unknown.length) return refuse(422, "Some answers name no question on the published form, or one that needs an upload, a signature or a recording.", { unknown });
  if (!answers.length) return refuse(422, "Every answer is empty, so there is nothing to add.");
  const misshapen = shapeProblems(fields, given as Record<string, unknown>);
  const problems = misshapen.length
    ? misshapen
    : (await answerProblems(ctx, form, { partial: false, answers })).map((p) => ({ ...(p.blockId ? { question: p.blockId as string } : {}), message: p.message }));
  if (problems.length) return refuse(422, "Some answers need fixing before this can be added.", { problems });

  // No device: one app sends many people's answers, so "one per person" goes by email alone.
  try {
    await admit(ctx, form, { answers }, null);
  } catch (e) {
    if (!(e instanceof ConvexError)) throw e;
    return refuse(409, String(e.data));
  }
  const label = typeof body.source === "string" ? body.source.replace(/\s+/g, " ").trim().slice(0, 80) : "";
  const ending = await endingFor(ctx, form, served, answers);
  const { responseId } = await store(ctx, form, { partial: false, device: "API", source: label || caller.name, ending, answers }, null, false);
  if (ref !== undefined) await ctx.db.insert("apiRefs", { formId: form._id, source: caller.source, ref: ref as string, responseId, at: Date.now() });
  return { status: 201, body: pointer(responseId) };
}

export const pruneRefs = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const old = await ctx.db.query("apiRefs").withIndex("by_at", (q) => q.lt("at", Date.now() - REF_DAYS * 86_400_000)).take(PRUNE_BATCH);
    for (const r of old) await ctx.db.delete(r._id);
    if (old.length === PRUNE_BATCH) await ctx.scheduler.runAfter(0, internal.apiResponses.pruneRefs, {});
    return null;
  },
});
