import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { backend, type Backend } from "./fixtures.helpers";
import { cleanDraft, cleanReply, SITE_AI } from "../siteAssistant";
import { solve } from "../../src/components/live/puzzle";
import { signedIpHeaders } from "../../src/lib/signedIp";

beforeEach(() => {
  vi.stubEnv("LIVOFORM_PUZZLE_BITS", "8");
  vi.stubEnv("GEMINI_API_KEY", "test");
  vi.stubEnv("LIVOFORM_PROXY_SECRET", "shared");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function modelSays(json: unknown) {
  const fetch = vi.fn(async (url: string) => {
    if (String(url).includes("generativelanguage")) {
      return new Response(
        JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(json) }] } }], usageMetadata: { promptTokenCount: 4000, candidatesTokenCount: 300 } }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    }
    return new Response("{}", { status: 200 });
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

async function post(t: Backend, body: unknown, ip = "203.0.113.9") {
  const headers = await signedIpHeaders(new Request("https://livoform.com/", { headers: { "x-real-ip": ip } }));
  const res = await t.fetch("/assistant", { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) });
  return (await res.json()) as Record<string, unknown>;
}

/** A chat, the way a browser without Turnstile gets one: by solving the puzzle. */
async function chat(t: Backend, ip?: string, deviceId = "browser-1") {
  const started = await post(t, { op: "start", deviceId }, ip);
  const p = started.puzzle as { id: string; challenge: string; bits: number };
  const solved = await post(t, { op: "solve", id: p.id, nonce: await solve(p.challenge, p.bits) }, ip);
  return solved.token as string;
}

describe("Livoform AI on the website", () => {
  test("a chat needs the bot check first", async () => {
    const t = backend();
    modelSays({ reply: "Hi", links: [], actions: [] });
    expect(await post(t, { op: "ask", token: "made-up", text: "Hello" })).toMatchObject({ refused: "expired" });
    const started = await post(t, { op: "start", deviceId: "b" });
    expect(started.puzzle).toBeTruthy();
    expect(await post(t, { op: "solve", id: (started.puzzle as { id: string }).id, nonce: "wrong" })).toHaveProperty("message");
    const token = await chat(t);
    expect(await post(t, { op: "ask", token, text: "What does Pro cost?" })).toMatchObject({ reply: "Hi" });
  });

  test("answers keep only real pages and sensible actions", () => {
    const out = cleanReply(
      {
        reply: "Pro is **$6** a seat.",
        links: [{ label: "Pricing", href: "/pricing" }, { label: "Made up", href: "/nowhere" }, { label: "Evil", href: "https://evil.example" }],
        actions: [{ kind: "template", label: "Use it", slug: "job-application" }, { kind: "import", label: "Bring it", url: "https://evil.example/x" }, { kind: "signup", label: "" }],
      },
      new Set(["job-application"]),
    );
    expect(out.reply).toBe("Pro is $6 a seat.");
    expect(out.links).toEqual([{ label: "Pricing", href: "/pricing" }]);
    expect(out.actions).toEqual([
      { kind: "template", label: "Use it", slug: "job-application" },
      { kind: "signup", label: "Sign up free" },
    ]);
  });

  test("a chat has a daily number of messages, and so does a browser", async () => {
    const t = backend();
    modelSays({ reply: "Sure", links: [], actions: [] });
    const token = await chat(t);
    for (let i = 0; i < SITE_AI.messagesPerChat; i++) expect(await post(t, { op: "ask", token, text: `Question ${i}` })).toHaveProperty("reply");
    expect(await post(t, { op: "ask", token, text: "One more" })).toMatchObject({ refused: "limit" });
    // A new chat from the same browser is still over its daily limit.
    const again = await chat(t);
    expect(await post(t, { op: "ask", token: again, text: "And again" })).toMatchObject({ refused: "limit" });
  });

  test("drafts have their own, smaller limit", async () => {
    const t = backend();
    modelSays({ title: "Client intake", questions: [{ title: "Your name", type: "short-text" }] });
    const token = await chat(t);
    for (let i = 0; i < SITE_AI.draftsPerChat; i++) expect(await post(t, { op: "draft", token, text: "A client intake form" })).toHaveProperty("draft");
    expect(await post(t, { op: "draft", token, text: "Another" })).toMatchObject({ refused: "limit" });
  });

  test("past the day's budget it rests until tomorrow, and the off switch stops it at once", async () => {
    const t = backend();
    modelSays({ reply: "Sure", links: [], actions: [] });
    const token = await chat(t);
    await t.run((ctx) =>
      ctx.db.insert("aiCost", { day: new Date().toISOString().slice(0, 10), who: "-", feature: "site.chat", model: "m", calls: 1, input: 0, output: 0, usd: SITE_AI.dailyUsd }),
    );
    expect(await post(t, { op: "ask", token, text: "Hello" })).toMatchObject({ refused: "resting" });
    await t.run((ctx) => ctx.db.insert("platform", { key: "siteAi.off", value: true }));
    expect(await post(t, { op: "ask", token, text: "Hello" })).toMatchObject({ refused: "off" });
  });

  test("one address can't open endless chats", async () => {
    const t = backend();
    for (let i = 0; i < SITE_AI.chatsPerAddress.max; i++) expect((await post(t, { op: "start", deviceId: `d${i}` })).puzzle).toBeTruthy();
    expect(await post(t, { op: "start", deviceId: "another" })).toHaveProperty("message");
  });

  test("drafts are cleaned and capped", () => {
    const d = cleanDraft({ title: "T", questions: Array.from({ length: 14 }, (_, i) => ({ title: `Q${i}`, type: i === 0 ? "nonsense" : "email" })) });
    expect(d!.questions).toHaveLength(10);
    expect(d!.questions[0]!.type).toBe("short-text");
    expect(cleanDraft({ title: "", questions: [] })).toBeNull();
  });
});
