import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api } from "../_generated/api";
import { aiIntent, screenIntent } from "../model/aiIntent";
import { readGo, SPOTS, type Account } from "../model/appGuide";
import { backend, person } from "./fixtures.helpers";

/**
 * Livoform AI as a helper: "how do I…" is answered with the way there, from
 * the app's map and the person's own account. It asks which company or form
 * when there is more than one, with them as choices, then offers to open the
 * place and point at the button. It never presses one.
 */

type Sent = {
  systemInstruction: { parts: { text: string }[] };
  contents: { role: string; parts: { text?: string }[] }[];
  generationConfig: { responseSchema?: { properties?: Record<string, unknown> } };
};

const sentBodies = () =>
  (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls
    .filter(([url]) => String(url).includes("generativelanguage"))
    .map(([, init]) => JSON.parse(String((init as RequestInit).body)) as Sent);

/** Each model call answers with the next payload. */
function modelSays(...replies: unknown[]) {
  const queue = [...replies];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (String(url).includes("generativelanguage")) {
        const next = queue.length > 1 ? queue.shift() : queue[0];
        const body = { candidates: [{ content: { parts: [{ text: JSON.stringify(next) }] } }], usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 10 } };
        return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
      }
      return new Response("{}", { status: 200, headers: { "content-type": "application/json" } });
    }),
  );
}

beforeEach(() => {
  vi.stubEnv("GEMINI_API_KEY", "test-key");
  vi.stubEnv("AUTH_RESEND_KEY", "");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const settingsScreen = {
  path: "/app/settings",
  title: "Settings",
  text: "Settings. Account. Profile.",
  actions: [{ name: "go", description: "Opens a page.", params: "{ to: string }", confirm: false }],
};

test("asking how is a question, never a job: no rules written, no questions added", () => {
  const none = { hasForm: false, hasDraft: false };
  const form = { hasForm: true, hasDraft: false };
  expect(aiIntent("how do I delete companies?", none)).toBe("chat");
  expect(aiIntent("How do I add logic to this form", form)).toBe("chat");
  expect(aiIntent("how can I add a question about budget", form)).toBe("chat");
  expect(aiIntent("where is the export button", none)).toBe("chat");
  expect(aiIntent("is there a way to use my own domain", none)).toBe("chat");
  // The jobs themselves still go to their jobs.
  expect(aiIntent("Add a question about budget", form)).toBe("append");
  expect(aiIntent("make a booking form for my salon", none)).toBe("create");
  // With a page open, a how question is answered there.
  expect(screenIntent("how do I invite someone?", "chat", { hasForm: false, acts: true })).toBe("screen");
});

test("which company: the model is given the map and the account, and offers the companies as choices", async () => {
  const t = backend();
  const owner = await person(t, "maya@example.com");
  const involets = await t.run((ctx) => ctx.db.insert("companies", { ownerId: owner.userId, name: "Involets" }));
  await t.run((ctx) => ctx.db.insert("companies", { ownerId: owner.userId, name: "Studio Nine" }));

  modelSays({
    reply: "Which company do you want to delete?",
    steps: [],
    choices: [
      { label: "Involets", send: "Involets" },
      { label: "Studio Nine", send: "Studio Nine" },
    ],
    go: [],
    actions: [],
  });
  const first = await owner.as.action(api.ai.run, { text: "how do I delete companies?", screen: settingsScreen });
  expect(first).toMatchObject({
    kind: "screen",
    text: "Which company do you want to delete?",
    choices: [
      { label: "Involets", send: "Involets" },
      { label: "Studio Nine", send: "Studio Nine" },
    ],
    go: [],
    actions: [],
  });

  const [sent] = sentBodies();
  const system = sent!.systemInstruction.parts.map((p) => p.text).join("");
  // The map, the content policy, and the account's real companies all reach the model.
  expect(system).toContain("Livoform's map.");
  expect(system).toContain("company.delete");
  expect(system).toContain("Livoform's content policy.");
  const asked = sent!.contents.at(-1)!.parts.map((p) => p.text).join("");
  expect(asked).toContain('"name":"Involets"');
  expect(asked).toContain('"name":"Studio Nine"');
  expect(asked).toContain(`"key":"${involets}"`);
  // Only the companies' own keys can come back as a place to switch to.
  expect(JSON.stringify(sent!.generationConfig.responseSchema)).toContain("settings.company");

  // They tap Involets: the next answer opens Settings → Company for it, pointing at Delete company.
  modelSays({
    reply: "Here is where you delete Involets.",
    steps: ["Open Settings → Company for Involets.", "2. Press Delete company.", "Confirm in the dialog."],
    choices: [],
    go: [{ place: "settings.company", company: involets, spot: "company.delete" }],
    actions: [],
  });
  const second = await owner.as.action(api.ai.run, {
    text: "Involets",
    screen: settingsScreen,
    history: [
      { from: "user", text: "how do I delete companies?" },
      { from: "fk", text: "Which company do you want to delete?" },
    ],
  });
  expect(second).toMatchObject({
    kind: "screen",
    steps: ["Open Settings → Company for Involets.", "Press Delete company.", "Confirm in the dialog."],
    go: [
      {
        place: "settings.company",
        label: "Open Settings → Company for Involets",
        href: "/app/settings?tab=company",
        company: involets,
        spot: "company.delete",
        spotLabel: "Delete company",
      },
    ],
  });

  // Nothing was deleted, switched or spent: the helper only answers.
  expect(await t.run((ctx) => ctx.db.get(involets))).not.toBeNull();
  expect((await t.run((ctx) => ctx.db.get(owner.userId)))?.space).toBeUndefined();
  const status = await owner.as.query(api.credits.status, {});
  expect(status?.used.edits ?? 0).toBe(0);
});

test("the helper's answers are free and still paced by the request limit", async () => {
  const t = backend();
  const owner = await person(t, "pace@example.com");
  modelSays({ reply: "Settings → Members, then Invite.", steps: ["Open Settings → Members."], choices: [], go: [{ place: "settings.team", spot: "team.invite" }], actions: [] });
  const outs = [];
  for (let i = 0; i < 61; i++) outs.push(await owner.as.action(api.ai.run, { text: "how do I invite someone?", screen: settingsScreen }));
  expect(outs[0]).toMatchObject({ kind: "screen", go: [{ href: "/app/settings?tab=team", spot: "team.invite" }] });
  expect(outs.some((o) => o.kind === "say" && /a lot of requests/.test(o.text))).toBe(true);
});

const account: Account = {
  current: "me:u1",
  role: "owner",
  companies: [
    { key: "me:u1", name: "Maya", personal: true, role: "owner", plan: "Free", canDelete: false, open: true },
    { key: "c1", name: "Involets", personal: false, role: "owner", plan: "Free", canDelete: true, open: false },
    { key: "c2", name: "Acme", personal: false, role: "admin", plan: "Pro", canDelete: false, open: false },
  ],
  forms: [{ id: "f1", title: "Client intake", status: "published", responses: 3 }],
  members: [],
};

test("only real places, companies, forms and buttons come back", () => {
  const out = readGo(
    {
      go: [
        { place: "settings.danger", spot: "company.delete" },
        { place: "settings.company", company: "someone-elses", spot: "company.delete" },
        // Acme is not theirs to delete: the place opens, but nothing is pointed at.
        { place: "settings.company", company: "c2", spot: "company.delete" },
        // A button on a different page is not pointed at either.
        { place: "settings.plan", spot: "team.invite" },
        { place: "form.logic", form: "f1" },
        { place: "form.logic", form: "not-theirs" },
      ],
      choices: [{ label: "Involets", send: "" }, { label: "involets", send: "x" }, { label: "", send: "y" }],
    },
    account,
  );
  expect(out.go).toEqual([
    { place: "settings.company", label: "Open Settings → Company for Acme", href: "/app/settings?tab=company", company: "c2" },
    { place: "settings.plan", label: "Open Settings → Plan", href: "/app/settings?tab=plan" },
    { place: "form.logic", label: "Open Client intake's Logic tab", href: "/app/forms/f1?tab=logic" },
  ]);
  expect(out.choices).toEqual([{ label: "Involets", send: "Involets" }]);
});

test("the helper can only open and point: nothing it returns can press a button", () => {
  const out = readGo(
    { go: [{ place: "settings.company", company: "c1", spot: "company.delete", do: "delete", confirm: true, run: "remove" }] },
    account,
  );
  // Whatever else the model sends, a place is a page, a company to switch to and a button to ring.
  expect(Object.keys(out.go[0]!).sort()).toEqual(["company", "href", "label", "place", "spot", "spotLabel"]);
  expect(out.go[0]!.href.startsWith("/app/")).toBe(true);
  // Spots are buttons to point at, never actions: none of them names a function to call.
  for (const s of Object.values(SPOTS)) expect(Object.keys(s).every((k) => ["place", "label", "owner"].includes(k))).toBe(true);
});
