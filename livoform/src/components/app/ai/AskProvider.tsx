"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAction, useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { aiIntent, aiPlan } from "../../../../convex/model/aiIntent";
import { useToast } from "@/components/ui/Toast";
import { spotlight } from "./spotlight";
import type { AiMood } from "@/components/brand/LivoformAiMark";

/**
 * Livoform AI's working state: one conversation, in the drawer that floats over
 * every screen. The thread, the canvas and a pending draft are kept in this
 * browser per person, so a reload or a trip to the builder does not lose them.
 *
 * Every request carries the page: its text as the person sees it, plus what
 * the page registers with useAskScreen (data, actions and the launcher's
 * hint). Actions the AI proposes are carried out by the page that offered
 * them: at once when they only change the view, after a Confirm when they
 * change anything.
 */

export type AskResult = FunctionReturnType<typeof api.ai.run>;
export type Draft = Extract<AskResult, { kind: "draft" }>["draft"];

/** A place Livoform AI offers to open, and a choice it offers to tap. */
export type Go = Extract<AskResult, { kind: "screen" }>["go"][number];
export type Choice = Extract<AskResult, { kind: "screen" }>["choices"][number];

export type Message = {
  id: string;
  from: "user" | "fk";
  text: string;
  note?: string;
  /** The way there, one step at a time. */
  steps?: string[];
  /** Answers to tap, sent as if typed. */
  choices?: Choice[];
  /** Places to open, each pointing at the button that does the job. */
  go?: Go[];
};

export type Canvas =
  | { kind: "draft"; draft: Draft; revised: boolean }
  | { kind: "actions"; items: ProposedAction[]; state: "waiting" | "done" | "gone" }
  | Extract<AskResult, { kind: "added" | "rules" | "theme" | "insight" }>
  | (Extract<AskResult, { kind: "diff" }> & { applied?: boolean });

export type Attachment = {
  kind: "brief" | "form" | "file";
  label: string;
  text?: string;
  formId?: Id<"forms">;
  storageId?: Id<"_storage">;
  mime?: string;
};

/** Something a page lets Livoform AI do, described for the model and run by the page. */
export type ScreenAction = {
  name: string;
  /** One sentence for the model: what it does. */
  description: string;
  /** The args it takes, described for the model, like "{ ids: string[], read: boolean }". */
  params: string;
  /** Changes data: shown with a Confirm button first. Views, filters and moves run at once. */
  confirm: boolean;
  /** Does it, and says what happened. */
  run: (args: Record<string, unknown>) => Promise<string | void> | string | void;
};

/** What a page tells Livoform AI about itself. */
export type Screen = {
  /** The launcher's line on this page, like "Ask about these responses". */
  hint?: string;
  /** What the page knows in structured form: ids, filters, settings. */
  data?: unknown;
  actions?: ScreenAction[];
};

export type ProposedAction = Extract<AskResult, { kind: "screen" }>["actions"][number];

type Saved = { thread: Message[]; canvas: Canvas | null; target: string };

type Ask = {
  thread: Message[];
  canvas: Canvas | null;
  busy: boolean;
  plan: { text: string; done: boolean }[];
  /** How many canvas rows have been revealed, for the one-by-one entrance. */
  shown: number;
  attach: Attachment | null;
  setAttach: (a: Attachment | null) => void;
  /** The form being worked on from the page: a form id, or "new". */
  target: string;
  setTarget: (t: string) => void;
  /** The form any request is about: the open form in the builder, else the target. */
  formId: Id<"forms"> | null;
  left: number;
  limit: number;
  limitOpen: boolean;
  setLimitOpen: (open: boolean) => void;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  /** The launcher's line for the page that is open. */
  hint: string | null;
  /** Pages describe themselves through useAskScreen; this is how it reaches here. */
  register: (id: string, read: () => Screen) => () => void;
  /** Carries out the actions waiting for a Confirm. */
  confirmActions: () => Promise<void>;
  /** What it is doing, for the launcher's face. */
  mood: AiMood;
  /** The chat box says someone is typing. */
  noteTyping: () => void;
  send: (text: string) => Promise<void>;
  /** Opens a place Livoform AI offered and points at its button. Never clicks it. */
  open: (go: Go) => Promise<void>;
  commit: () => Promise<void>;
  discard: () => void;
  applyRewrite: () => Promise<void>;
  newChat: () => void;
};

const AskContext = createContext<Ask | null>(null);

export function useAsk() {
  const ask = useContext(AskContext);
  if (!ask) throw new Error("useAsk is only available inside AskProvider.");
  return ask;
}

/** Null when the account does not have Livoform AI. */
export function useAskMaybe() {
  return useContext(AskContext);
}

let screenSeq = 0;

/**
 * A page telling Livoform AI what it shows and what it can do. Called on every
 * render with the page's current state; the AI reads it only when a request
 * goes out, so nothing re-renders for it.
 */
export function useAskScreen(screen: Screen | null) {
  const ask = useContext(AskContext);
  const latest = useRef(screen);
  useEffect(() => {
    latest.current = screen;
  });
  const [id] = useState(() => `s${screenSeq++}`);
  const hint = screen?.hint;
  const register = ask?.register;
  useEffect(() => {
    if (!register) return;
    return register(id, () => latest.current ?? {});
    // The hint is read at registration, so a new one registers again.
  }, [register, id, hint]);
}

/** The page as the person sees it, without the drawer or the launcher. */
function pageText() {
  const main = document.getElementById("lf-app-main") ?? document.querySelector("main");
  return (main?.innerText ?? "").replace(/\n{3,}/g, "\n\n").trim().slice(0, 14000);
}

const KEY = "fk.ask.v1.";

/** How long the launcher's face holds a reply, a done or an error before it is idle again. */
const SETTLE = { replied: 1400, done: 1600, error: 1300 } as const;

function load(userId: string): Saved {
  try {
    const raw = window.localStorage.getItem(KEY + userId);
    if (raw) {
      const s = JSON.parse(raw) as Saved;
      return { thread: s.thread ?? [], canvas: s.canvas ?? null, target: s.target ?? "new" };
    }
  } catch {
    /* private window or cleared storage: start fresh */
  }
  return { thread: [], canvas: null, target: "new" };
}

function reduced() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion:reduce)").matches;
}

let seq = 0;
const nextId = () => `m${Date.now().toString(36)}${(seq++).toString(36)}`;

export function nextMonthLabel() {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth() + 1, 1).toLocaleDateString("en-GB", { day: "numeric", month: "long" });
}

/**
 * Always in the tree, whether or not the account has Livoform AI: with no
 * userId it provides nothing. Wrapping the app only once the account had
 * loaded would change the tree's shape and rebuild the whole page - the
 * tabs visibly blinking a moment after every load.
 */
export function AskProvider({
  userId,
  limit,
  used,
  children,
}: {
  userId: string | null;
  limit: number;
  used: number;
  children: ReactNode;
}) {
  const toast = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const run = useAction(api.ai.run);
  const commitDraft = useMutation(api.ai.commit);
  const rewrite = useMutation(api.ai.applyRewrite);
  const switchCompany = useMutation(api.spaces.setCurrent);

  const [thread, setThread] = useState<Message[]>([]);
  const [canvas, setCanvas] = useState<Canvas | null>(null);
  const [target, setTarget] = useState<Saved["target"]>("new");
  const [busy, setBusy] = useState(false);
  const [plan, setPlan] = useState<{ text: string; done: boolean }[]>([]);
  const [shown, setShown] = useState(Number.MAX_SAFE_INTEGER);
  const [attach, setAttach] = useState<Attachment | null>(null);
  const [limitOpen, setLimitOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const timers = useRef<number[]>([]);
  // The launcher's face: thinking while a request is out; replied, done or an
  // error for a moment after; typing while the chat box is being written in.
  const [mood, setMood] = useState<AiMood>("idle");
  const moodTimer = useRef<number | null>(null);
  const signal = useCallback((m: AiMood, holdMs = 0) => {
    if (moodTimer.current !== null) window.clearTimeout(moodTimer.current);
    moodTimer.current = null;
    setMood(m);
    if (holdMs) moodTimer.current = window.setTimeout(() => setMood("idle"), holdMs);
  }, []);
  const busyRef = useRef(false);
  const noteTyping = useCallback(() => {
    if (!busyRef.current) signal("typing", 1500);
  }, [signal]);
  // Pages on screen, newest last; each is read only when a request goes out.
  const screens = useRef(new Map<string, () => Screen>());
  const [hint, setHint] = useState<string | null>(null);
  const register = useCallback((id: string, read: () => Screen) => {
    screens.current.set(id, read);
    setHint([...screens.current.values()].map((r) => r().hint).filter(Boolean).pop() ?? null);
    return () => {
      screens.current.delete(id);
      setHint([...screens.current.values()].map((r) => r().hint).filter(Boolean).pop() ?? null);
    };
  }, []);
  // The actions the pages offer now, by name; a later page wins a shared name.
  const offered = useCallback(() => {
    const all = new Map<string, ScreenAction>();
    for (const read of screens.current.values()) for (const a of read().actions ?? []) all.set(a.name, a);
    for (const a of goAction(router)) if (!all.has(a.name)) all.set(a.name, a);
    return all;
  }, [router]);
  // The saved conversation is read once the account is known, and again if
  // a different account signs in.
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  if (userId && loadedFor !== userId) {
    const saved = load(userId);
    setLoadedFor(userId);
    setThread(saved.thread);
    setCanvas(saved.canvas);
    setTarget(saved.target);
    setPlan([]);
    setAttach(null);
    setLimitOpen(false);
    setDrawerOpen(false);
  }

  // The form the builder has open wins over the page's picker.
  const editing = /^\/app\/forms\/([^/?#]+)/.exec(pathname ?? "")?.[1] as Id<"forms"> | undefined;
  const forms = useQuery(api.forms.picker, userId ? {} : "skip");
  const pickable = target !== "new" && forms?.some((f) => f._id === target);
  const formId = editing ?? (pickable ? (target as Id<"forms">) : null);

  useEffect(() => {
    if (!userId || loadedFor !== userId) return;
    try {
      window.localStorage.setItem(KEY + userId, JSON.stringify({ thread: thread.slice(-60), canvas, target }));
    } catch {
      /* storage full or blocked: the conversation just will not survive a reload */
    }
  }, [userId, loadedFor, thread, canvas, target]);

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => clearTimers, []);

  const say = useCallback((text: string, note?: string, more?: Pick<Message, "steps" | "choices" | "go">) => {
    setThread((t) => [...t, { id: nextId(), from: "fk", text, note, ...more }]);
  }, []);

  /** Canvas rows arrive one at a time, unless motion is reduced. */
  const reveal = useCallback((count: number) => {
    clearTimers();
    if (reduced()) {
      setShown(Number.MAX_SAFE_INTEGER);
      return;
    }
    setShown(0);
    for (let i = 1; i <= count; i++) {
      timers.current.push(window.setTimeout(() => setShown(i), 120 + i * 170));
    }
    timers.current.push(window.setTimeout(() => setShown(Number.MAX_SAFE_INTEGER), 120 + (count + 1) * 170));
  }, []);

  const left = Math.max(0, limit - used);
  const draft = canvas?.kind === "draft" ? canvas.draft : null;

  /** One proposed action, by the page that offers it now; what happened, in a sentence. */
  const runOne = useCallback(
    async (a: ProposedAction) => {
      const def = offered().get(a.name);
      if (!def) return "That page has moved on, so I did not do it. Ask again from where you are.";
      try {
        return (await def.run(a.args)) || a.summary;
      } catch (e) {
        return e instanceof Error ? `That did not work: ${e.message.replace(/^[\s\S]*Uncaught Error:\s*/, "").split("\n")[0]}` : "That did not work.";
      }
    },
    [offered],
  );

  const confirmActions = useCallback(async () => {
    if (canvas?.kind !== "actions" || canvas.state !== "waiting") return;
    setCanvas({ ...canvas, state: "done" });
    for (const a of canvas.items) {
      const done = await runOne(a);
      if (done) say(done);
    }
    signal("done", SETTLE.done);
  }, [canvas, runOne, say, signal]);

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text || busy) return;
      const intent = aiIntent(text, { hasForm: Boolean(formId), hasDraft: Boolean(draft) });
      if (intent === "create" && left <= 0) {
        setLimitOpen(true);
        return;
      }
      const sending = attach;
      const history = thread.slice(-20).map((m) => ({ from: m.from, text: m.text }));
      setThread((t) => [
        ...t,
        {
          id: nextId(),
          from: "user",
          text: sending?.kind === "form" ? `${text} (based on ${sending.label})` : text,
          note: sending && sending.kind !== "form" ? sending.label : undefined,
        },
      ]);
      setAttach(null);
      setBusy(true);
      busyRef.current = true;
      signal("thinking");

      const steps = aiPlan(intent, sending?.kind === "file" ? sending.label : sending?.kind === "brief" ? "your brief" : undefined);
      setPlan(steps.map((s) => ({ text: s, done: false })));
      clearTimers();
      // Every step but the last ticks off on a clock; the last waits for the answer.
      steps.slice(0, -1).forEach((_, i) => {
        timers.current.push(
          window.setTimeout(
            () => setPlan((p) => p.map((row, j) => (j <= i ? { ...row, done: true } : row))),
            reduced() ? 0 : 700 + i * 1100,
          ),
        );
      });

      const pages = [...screens.current.values()].map((read) => read());
      const data = Object.assign({}, ...pages.map((p) => (p.data && typeof p.data === "object" ? p.data : {})));
      const screen = {
        path: `${window.location.pathname}${window.location.search}`,
        title: document.title,
        text: pageText(),
        data: Object.keys(data).length ? JSON.stringify(data).slice(0, 16000) : undefined,
        actions: [...offered().values()].map(({ name, description, params, confirm }) => ({ name, description, params, confirm })),
      };

      try {
        const result = await run({
          text,
          formId: formId ?? undefined,
          draft: intent === "create" ? undefined : (draft ?? undefined),
          attach: sending ?? undefined,
          history,
          screen,
        });
        clearTimers();
        setPlan([]);
        signal(result.kind === "limit" ? "error" : "replied", result.kind === "limit" ? SETTLE.error : SETTLE.replied);
        switch (result.kind) {
          case "chat":
          case "say":
            say(result.text, result.note);
            break;
          case "limit":
            setLimitOpen(true);
            say(
              result.what === "edits"
                ? `That is this month's ${result.limit} AI edits for this company. AI credits keep Livoform AI going, under Settings → Plan.`
                : `That is this month's ${result.limit} AI-built forms for this company. AI credits keep it going (2 a form), under Settings → Plan.`,
            );
            break;
          case "draft": {
            setCanvas({ kind: "draft", draft: result.draft, revised: result.revised });
            const n = result.draft.items.filter((i) => i.kind === "field").length;
            const paged = result.draft.items.some((i) => i.kind === "pagebreak");
            reveal(result.draft.items.length);
            say(
              result.revised
                ? `${result.note ?? "Changed."} ${n} questions now.`
                : `${n} ${n === 1 ? "question" : "questions"}, ${paged ? "across a few pages" : "on one page"}. ${
                    result.note ?? "Open it in the builder, or tell me what to change."
                  }`,
              result.revised ? "Counted as one AI edit" : `${Math.max(0, result.limit - result.used)} of ${result.limit} AI builds left this month`,
            );
            break;
          }
          case "added":
            setCanvas(result);
            reveal(result.items.length);
            say(
              `Added ${result.items.length} ${result.items.length === 1 ? "question" : "questions"} to ${result.title}, at the end.`,
              "Free. Refining never costs a credit",
            );
            break;
          case "rules":
            setCanvas(result);
            reveal(result.items.length);
            say(
              result.items.length === 1 ? "One rule, live on the form now." : `${result.items.length} rules, live on the form now.`,
              "Edit them on the Logic tab",
            );
            break;
          case "theme":
            setCanvas(result);
            reveal(1);
            say(`Set to ${result.name}.${result.brand ? " Your brand colour is the accent." : ""}`, "See it on the Design tab");
            break;
          case "diff":
            setCanvas(result);
            reveal(result.items.length);
            say(
              `${result.items.length} ${result.items.length === 1 ? "question would change" : "questions would change"}. Nothing is saved until you apply it.`,
            );
            break;
          case "insight":
            setCanvas(result);
            reveal(result.items.length);
            say(result.text);
            break;
          case "screen": {
            say(result.text, undefined, {
              steps: result.steps.length ? result.steps : undefined,
              choices: result.choices.length ? result.choices : undefined,
              go: result.go.length ? result.go : undefined,
            });
            const now = result.actions.filter((a) => !a.confirm);
            const later = result.actions.filter((a) => a.confirm);
            // Views, filters and moves happen at once; anything that changes data waits.
            for (const a of now) {
              const done = await runOne(a);
              if (done) say(done);
            }
            if (later.length) {
              setCanvas({ kind: "actions", items: later, state: "waiting" });
              reveal(later.length);
            }
            break;
          }
        }
      } catch (e) {
        clearTimers();
        setPlan([]);
        const message = e instanceof Error ? e.message.replace(/^[\s\S]*Uncaught Error:\s*/, "").split("\n")[0] : "";
        say(message || "That did not go through. Try again in a moment.", "Nothing spent");
        signal("error", SETTLE.error);
      } finally {
        setBusy(false);
        busyRef.current = false;
      }
    },
    [attach, busy, draft, formId, left, reveal, run, runOne, say, thread, offered, signal],
  );

  const open = useCallback(
    async (go: Go) => {
      try {
        // A company's place is that company's: the app switches to it first.
        if (go.company) await switchCompany({ key: go.company });
      } catch (e) {
        say(e instanceof Error ? e.message.replace(/^[\s\S]*Uncaught Error:\s*/, "").split("\n")[0]! : "That company could not be opened.");
        return;
      }
      router.push(go.href, { scroll: false });
      // On a phone the chat covers the page: it steps aside so the button can be seen.
      if (window.matchMedia("(max-width: 640px)").matches) setDrawerOpen(false);
      if (!go.spot) return;
      // Pointing only: the person clicks it, and confirms whatever it asks.
      const found = await spotlight(go.spot);
      if (!found) say(`I could not find ${go.spotLabel ?? "that button"} on this page. It may need a different role or plan.`);
    },
    [router, say, switchCompany],
  );

  const commit = useCallback(async () => {
    if (!draft) return;
    try {
      const id = await commitDraft({ draft });
      const n = draft.items.filter((i) => i.kind === "field").length;
      setCanvas(null);
      // The builder it opens in is the form's own page; away from it, the page is what is asked about.
      setDrawerOpen(false);
      toast("Form created", { detail: `${draft.title}: ${n} ${n === 1 ? "question" : "questions"}` });
      signal("done", SETTLE.done);
      say(`${draft.title} is in your forms as a draft. Ask me for logic, a theme or a different tone.`);
      router.push(`/app/forms/${id}`);
    } catch (e) {
      toast("Could not create the form", { detail: e instanceof Error ? e.message : undefined, tone: "error" });
      signal("error", SETTLE.error);
    }
  }, [commitDraft, draft, router, say, toast, signal]);

  const discard = useCallback(() => {
    clearTimers();
    setCanvas(null);
  }, []);

  const applyRewrite = useCallback(async () => {
    if (canvas?.kind !== "diff" || canvas.applied) return;
    try {
      const changed = await rewrite({
        formId: canvas.formId,
        items: canvas.items.map((i) => ({ blockId: i.blockId, title: i.after })),
      });
      setCanvas({ ...canvas, applied: true });
      say(`Applied to ${changed} ${changed === 1 ? "question" : "questions"}.`);
      toast("Questions rewritten", { detail: canvas.title });
      signal("done", SETTLE.done);
    } catch (e) {
      toast("Could not apply the rewrite", { detail: e instanceof Error ? e.message : undefined, tone: "error" });
      signal("error", SETTLE.error);
    }
  }, [canvas, rewrite, say, toast, signal]);

  const newChat = useCallback(() => {
    clearTimers();
    setThread([]);
    setCanvas(null);
    setAttach(null);
    setPlan([]);
  }, []);

  const value = useMemo<Ask>(
    () => ({
      thread,
      canvas,
      busy,
      plan,
      shown,
      attach,
      setAttach,
      target,
      setTarget,
      formId,
      left,
      limit,
      limitOpen,
      setLimitOpen,
      drawerOpen,
      setDrawerOpen,
      hint,
      register,
      confirmActions,
      mood,
      noteTyping,
      send,
      open,
      commit,
      discard,
      applyRewrite,
      newChat,
    }),
    [thread, canvas, busy, plan, shown, attach, target, formId, left, limit, limitOpen, drawerOpen, hint, register, confirmActions, mood, noteTyping, send, open, commit, discard, applyRewrite, newChat],
  );

  return <AskContext.Provider value={userId ? value : null}>{children}</AskContext.Provider>;
}

/** Moving around the app: there on every page, so "take me to my responses" works anywhere. */
function goAction(router: ReturnType<typeof useRouter>): ScreenAction[] {
  const places: Record<string, string> = {
    dashboard: "/app",
    forms: "/app/forms",
    responses: "/app/responses",
    analytics: "/app/analytics",
    templates: "/app/templates",
    settings: "/app/settings",
    plan: "/app/settings?tab=plan",
  };
  const tabs = ["build", "design", "logic", "responses", "analytics", "settings"];
  return [
    {
      name: "go",
      description: `Opens a page: ${Object.keys(places).join(", ")}; or one form's tab (${tabs.join(", ")}) by its id from the data.`,
      params: "{ to: string, formId?: string, tab?: string }",
      confirm: false,
      run: (args) => {
        const formId = typeof args.formId === "string" ? args.formId : "";
        const tab = typeof args.tab === "string" && tabs.includes(args.tab) ? args.tab : "build";
        if (formId && /^[a-z0-9]+$/.test(formId)) {
          router.push(tab === "build" ? `/app/forms/${formId}` : `/app/forms/${formId}?tab=${tab}`);
          return `Opened the form's ${tab} tab.`;
        }
        const to = places[String(args.to)];
        if (!to) return "I could not find that page.";
        router.push(to);
        return `Opened ${String(args.to)}.`;
      },
    },
  ];
}
