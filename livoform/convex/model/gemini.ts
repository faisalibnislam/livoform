/**
 * The model behind Livoform AI: Google's Gemini API.
 *
 * The key lives in the Convex deployment's environment as GEMINI_API_KEY and
 * never reaches the browser. GEMINI_MODEL, if set, is tried first; after it the
 * list below runs newest first, so a model that is busy (503), rate-limited
 * (429) or retired (404) hands the request on rather than failing it.
 *
 * Small, high-volume jobs (AI logic checks) ask for the "lite" tier: Flash-Lite
 * first (GEMINI_LITE_MODEL, if set, before it), then the Flash list. Every
 * answered call is metered: its tokens, priced for the model that answered,
 * are added to the day's AI cost (aiUsage.ts).
 */

import { internal } from "../_generated/api";
import type { ActionCtx } from "../_generated/server";
import type { Id } from "../_generated/dataModel";
import { costOf } from "./aiPrices";
import { isRefusal, policyFor, REFUSAL, refuses, withRefusal, type Audience } from "./aiPolicy";
import { reportError } from "./sentry";

const MODELS = ["gemini-3.8-flash", "gemini-3.5-flash", "gemini-flash-latest", "gemini-2.5-flash"];
const LITE = ["gemini-3.1-flash-lite", "gemini-3.5-flash-lite"];

/** What a call was for, as the admin console groups AI cost. */
export type AiFeature =
  | "ask.build"
  | "ask.edit"
  | "ask.chat"
  | "ask.insight"
  | "admin.ask"
  | "form.help"
  | "reply"
  | "reply.try"
  | "logic.check"
  | "logic.write"
  | "insights"
  | "transcribe"
  | "search"
  /** Livoform AI on the marketing site, for visitors (siteAssistant.ts). */
  | "site.chat"
  | "site.draft";

/** Who a call is for and why, so its cost lands on the right account. */
export type Meter = {
  ctx: Pick<ActionCtx, "runMutation">;
  feature: AiFeature;
  userId?: Id<"users"> | null;
};
const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";

/** Statuses worth trying the next model for; anything else is final. */
const HAND_ON = new Set([404, 408, 429, 500, 502, 503, 504]);

export class ModelError extends Error {
  constructor(
    message: string,
    public reason: "no-key" | "timeout" | "busy" | "refused" | "empty",
    /** Refused on content: by Livoform's policy or Gemini's safety filters, not a fault. */
    public safety = false,
  ) {
    super(message);
  }
}

/**
 * Gemini's own filters, under Livoform's policy (aiPolicy.ts). Medium and
 * above where the AI acts for someone. Where it reads or answers the public
 * (respondents' answers, replies to them, AI logic), only high: a form's
 * answers can be dark, and a person in crisis must still be read so the
 * owner hears about it.
 */
export function safetySettings(audience: Audience) {
  const reads = audience === "reader" || audience === "reply" || audience === "respondent";
  const threshold = reads ? "BLOCK_ONLY_HIGH" : "BLOCK_MEDIUM_AND_ABOVE";
  return ["HARM_CATEGORY_HARASSMENT", "HARM_CATEGORY_HATE_SPEECH", "HARM_CATEGORY_SEXUALLY_EXPLICIT", "HARM_CATEGORY_DANGEROUS_CONTENT"].map(
    (category) => ({ category, threshold }),
  );
}

/** Why a candidate stopped, when the reason is its content. */
const BLOCKED = new Set(["SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII", "IMAGE_SAFETY", "IMAGE_PROHIBITED_CONTENT"]);

const refused = () => new ModelError(REFUSAL, "refused", true);

export function modelConfigured() {
  return Boolean(process.env.GEMINI_API_KEY);
}

export type Part = { text: string } | { inlineData: { mimeType: string; data: string } };

type Turn = { role: "user" | "model"; parts: Part[] };

export async function generate({
  system,
  turns,
  schema,
  maxTokens = 2048,
  timeoutMs = 40_000,
  temperature = 0.6,
  tier = "flash",
  meter,
  audience,
}: {
  /** The job's own instructions; Livoform's content policy is added after them. */
  system: string;
  turns: Turn[];
  /** An OpenAPI-style schema; the reply is then JSON that matches it. */
  schema?: Record<string, unknown>;
  maxTokens?: number;
  /** For the whole request, across every model tried. */
  timeoutMs?: number;
  temperature?: number;
  /** "lite" for small, frequent jobs: Flash-Lite first, Flash after it. */
  tier?: "flash" | "lite";
  /** Who it talks to, which picks the parts of the content policy that apply. */
  audience: Audience;
  /** Who the call is for and why: its cost is recorded against them. */
  meter: Meter;
}): Promise<{ text: string; model: string }> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    throw new ModelError("Livoform AI has no model key yet. Set GEMINI_API_KEY on the Convex deployment.", "no-key");
  }

  const flash = [process.env.GEMINI_MODEL, ...MODELS];
  const models = (tier === "lite" ? [process.env.GEMINI_LITE_MODEL, ...LITE, ...flash] : flash).filter(
    (m, i, all): m is string => Boolean(m) && all.indexOf(m) === i,
  );
  const deadline = Date.now() + timeoutMs;
  const json = Boolean(schema);
  const canRefuse = refuses(audience);
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: `${system}\n\n${policyFor(audience, json)}` }] },
    contents: turns,
    safetySettings: safetySettings(audience),
    generationConfig: {
      maxOutputTokens: maxTokens,
      temperature,
      ...(schema ? { responseMimeType: "application/json", responseSchema: canRefuse ? withRefusal(schema) : schema } : {}),
    },
  });

  let last: ModelError = new ModelError("The model is busy right now. Try again in a minute.", "busy");
  for (const model of models) {
    const left = deadline - Date.now();
    if (left < 1500) {
      last = new ModelError("That took longer than it should. Try again in a minute.", "timeout");
      break;
    }
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), left);
    let response: Response;
    try {
      response = await fetch(`${ENDPOINT}/${model}:generateContent`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": key },
        body,
        signal: abort.signal,
      });
    } catch {
      clearTimeout(timer);
      last = new ModelError("That took longer than it should. Try again in a minute.", "timeout");
      if (Date.now() >= deadline) break;
      continue;
    }
    clearTimeout(timer);

    if (!response.ok) {
      if (HAND_ON.has(response.status)) {
        last = new ModelError("The model is busy right now. Try again in a minute.", "busy");
        continue;
      }
      // A bad key or a blocked request: another model will say the same.
      const detail = (await response.text()).slice(0, 160);
      if (/safety|prohibited|blocklist|blocked/i.test(detail)) throw refused();
      await reportError(new Error(`Gemini ${model} refused: ${response.status} ${detail}`), "Gemini refused", { model, status: String(response.status) });
      throw new ModelError("The model refused that request.", "refused");
    }

    const payload = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
      promptFeedback?: { blockReason?: string };
      usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number };
    };
    // Billed whether or not the answer is usable, so counted before judging it.
    await charge(meter, model, payload.usageMetadata);
    // Gemini's filters stopped the question or the answer: the same on every model.
    if (payload.promptFeedback?.blockReason || BLOCKED.has(payload.candidates?.[0]?.finishReason ?? "")) throw refused();
    const text = (payload.candidates?.[0]?.content?.parts ?? [])
      .filter((p) => !p.thought)
      .map((p) => p.text ?? "")
      .join("")
      .trim();
    if (!text) {
      last = new ModelError("The model sent back nothing. Try again.", "empty");
      continue;
    }
    if (canRefuse && isRefusal(text, json)) throw refused();
    return { text, model };
  }
  throw last;
}

/** JSON from a reply, forgiving a stray sentence or a code fence around it. */
export function parseJson<T>(text: string): T | null {
  const trimmed = text.replace(/^```(?:json)?\s*|\s*```$/g, "");
  for (const candidate of [trimmed, trimmed.slice(trimmed.indexOf("{"), trimmed.lastIndexOf("}") + 1)]) {
    try {
      return JSON.parse(candidate) as T;
    } catch {
      /* try the next reading */
    }
  }
  return null;
}

/**
 * House voice. Models read "sentence case" as licence for all-lowercase now
 * and then, and drift into American spelling; both are corrected here rather
 * than trusted to the prompt.
 */
export function voice(input: string) {
  let out = String(input)
    .replace(/\b(summar|personal|organ|recogn|analy|priorit|custom|optim|minim|maxim|categor)iz(e|es|ed|ing|ation|ations)\b/gi, (m, a, b) => `${a}is${b}`)
    .replace(/\bcolor(s|ed|ing|ful)?\b/g, (m) => `colour${m.slice(5)}`)
    .replace(/\bColor(s|ed|ing|ful)?\b/g, (m) => `Colour${m.slice(5)}`)
    .replace(/\bfavorite(s)?\b/g, (m) => `favourite${m.slice(8)}`)
    .replace(/\bcenter(s|ed)?\b/g, (m) => `centre${m.slice(6)}`)
    .replace(/\bi\b/g, "I")
    // No em dashes in anything a person reads: a comma does the same job.
    .replace(/\s*—\s*/g, ", ")
    .replace(/\s+–\s+/g, ", ")
    .replace(/,\s*([.,;:!?])/g, "$1");
  out = out.replace(/(^|[.!?]\s+|\n\s*)([a-z])/g, (m, pre: string, ch: string) => pre + ch.toUpperCase());
  return out.trim();
}

/** Adds one answered call to the day's AI cost. Never fails the call it measures. */
async function charge(
  meter: Meter,
  model: string,
  usage: { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number } | undefined,
) {
  if (!usage) return;
  const input = usage.promptTokenCount ?? 0;
  const output = (usage.candidatesTokenCount ?? 0) + (usage.thoughtsTokenCount ?? 0);
  try {
    await meter.ctx.runMutation(internal.aiUsage.record, {
      who: meter.userId ?? "-",
      feature: meter.feature,
      model,
      input,
      output,
      usd: costOf(model, input, output, Date.now()),
    });
  } catch (e) {
    await reportError(e, "AI cost not recorded");
  }
}

/* ------------------------------------------------------------------ */
/* Embeddings, for search by meaning                                    */

export const EMBED_MODEL = "gemini-embedding-001";
export const EMBED_DIMS = 768;

/**
 * Vectors for up to 100 texts in one call: "document" for what is stored,
 * "query" for what someone searches. Costed like any call, from the length
 * of the text (the API does not count it back).
 */
export async function embed(texts: string[], task: "document" | "query", meter: Meter): Promise<number[][]> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new ModelError("Search by meaning has no model key yet.", "no-key");
  if (!texts.length) return [];
  const res = await fetch(`${ENDPOINT}/${EMBED_MODEL}:batchEmbedContents`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      requests: texts.map((text) => ({
        model: `models/${EMBED_MODEL}`,
        content: { parts: [{ text: text.slice(0, 8000) }] },
        taskType: task === "document" ? "RETRIEVAL_DOCUMENT" : "RETRIEVAL_QUERY",
        outputDimensionality: EMBED_DIMS,
      })),
    }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new ModelError("Search by meaning is busy. Try again in a minute.", res.status === 429 ? "busy" : "refused");
  const data = (await res.json()) as { embeddings?: { values?: number[] }[] };
  const vectors = (data.embeddings ?? []).map((e) => e.values ?? []);
  if (vectors.length !== texts.length || vectors.some((v) => v.length !== EMBED_DIMS)) throw new ModelError("The search index answered oddly.", "empty");
  const input = Math.ceil(texts.reduce((n, t) => n + Math.min(t.length, 8000), 0) / 4);
  try {
    await meter.ctx.runMutation(internal.aiUsage.record, {
      who: meter.userId ?? "-",
      feature: meter.feature,
      model: EMBED_MODEL,
      input,
      output: 0,
      usd: costOf(EMBED_MODEL, input, 0, Date.now()),
    });
  } catch {
    /* never fail the call it measures */
  }
  return vectors;
}
