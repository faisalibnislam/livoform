"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import {
  ArrowRight,
  ArrowUp,
  Check,
  ClipboardPaste,
  Copy,
  FileText,
  FileUp,
  GitBranch,
  Loader,
  Palette,
  Paperclip,
  X,
} from "lucide-react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { Badge, Button, Modal, Select, Textarea } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";
import { FieldIcon } from "../editor/FieldIcon";
import { useFlag } from "../useFlags";
import { fieldType } from "../editor/fieldTypes";
import { THEME_PRESETS } from "../../../../convex/model/themePresets";
import { nextMonthLabel, useAsk, type Attachment } from "./AskProvider";
import { openUpgrade, useGate, usePlan } from "@/components/plan/usePlan";
import { PLANS } from "../../../../convex/model/plans";
import { LivoformAiMark } from "@/components/brand/LivoformAiMark";

const statusNote = (s: string) =>
  s === "published" ? "Live" : s === "closed" ? "Closed" : s === "archived" ? "Archived" : "Draft";

/* ---------- the conversation ---------- */

export function AskThread() {
  const { thread, busy, plan, send, open } = useAsk();
  const last = thread.length - 1;
  const end = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [thread.length, busy]);

  return (
    <div className="lf-ask-thread" aria-live="polite">
      {thread.map((m, i) => (
        <div key={m.id} className="lf-ask-msg" data-from={m.from}>
          {m.from === "fk" && (
            <span className="lf-ask-mark" aria-hidden>
              <LivoformAiMark size={26} />
            </span>
          )}
          <div>
            <p>{m.text}</p>
            {m.steps && (
              <ol className="lf-ask-steps">
                {m.steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            )}
            {m.go && (
              <div className="lf-ask-go">
                {m.go.map((g, i) => (
                  <button key={i} type="button" className="lf-ask-go-btn" onClick={() => void open(g)}>
                    <span>
                      <strong>{g.label}</strong>
                      {g.spotLabel && <span>Points at {g.spotLabel}</span>}
                    </span>
                    <ArrowRight size={16} strokeWidth={1.8} aria-hidden />
                  </button>
                ))}
              </div>
            )}
            {/* Only the newest reply's choices can be tapped: an older question has been answered. */}
            {m.choices && i === last && (
              <div className="lf-ask-chips" role="group" aria-label="Suggested replies">
                {m.choices.map((c, j) => (
                  <button key={j} type="button" className="lf-ask-chip" disabled={busy} onClick={() => void send(c.send)}>
                    {c.label}
                  </button>
                ))}
              </div>
            )}
            {m.note && <span className="lf-ask-note">{m.note}</span>}
          </div>
        </div>
      ))}
      {busy && !plan.length && (
        <div className="lf-ask-msg" data-from="fk">
          <span className="lf-ask-mark" aria-hidden>
            <LivoformAiMark size={26} />
          </span>
          <div>
            <p className="lf-ask-typing" aria-label="Livoform is writing">
              <span />
              <span />
              <span />
            </p>
          </div>
        </div>
      )}
      <div ref={end} />
    </div>
  );
}

/* ---------- the composer ---------- */

const ATTACH_ICON = { brief: ClipboardPaste, file: FileText, form: Copy } as const;

const ATTACH_ITEMS = [
  { id: "brief", icon: ClipboardPaste, label: "Paste a brief", hint: "An email or a scope document" },
  { id: "file", icon: FileUp, label: "Upload a doc", hint: "PDF, Word or plain text" },
  { id: "riff", icon: Copy, label: "Riff on a form", hint: "Start from one you already have" },
] as const;

export function AskComposer({ placeholder, autoFocus }: { placeholder?: string; autoFocus?: boolean }) {
  const ask = useAsk();
  const toast = useToast();
  // "Build from a brief" is a flag; off, there is nothing to attach.
  const canAttach = useFlag("ai.brief");
  const briefGate = useGate("ai.brief");
  const [value, setValue] = useState("");
  const [menu, setMenu] = useState(false);
  const [modal, setModal] = useState<"brief" | "riff" | null>(null);
  const [reading, setReading] = useState(false);
  const file = useRef<HTMLInputElement | null>(null);
  const box = useRef<HTMLTextAreaElement | null>(null);
  const uploadUrl = useMutation(api.users.generateUploadUrl);

  useEffect(() => {
    if (!menu) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== "Escape") return;
      setMenu(false);
    };
    window.addEventListener("keydown", close as never);
    window.addEventListener("pointerdown", close);
    return () => {
      window.removeEventListener("keydown", close as never);
      window.removeEventListener("pointerdown", close);
    };
  }, [menu]);

  // The box grows with what is typed, up to a limit.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
  }, [value]);

  const submit = () => {
    if (!value.trim() || ask.busy) return;
    const text = value;
    setValue("");
    void ask.send(text);
  };

  async function readFile(f: File) {
    if (f.size > 8 * 1024 * 1024) {
      toast("That file is over 8 MB", { detail: "Paste the part that matters as a brief instead.", tone: "error" });
      return;
    }
    setReading(true);
    try {
      const name = f.name.toLowerCase();
      let attach: Attachment;
      if (name.endsWith(".pdf")) {
        const url = await uploadUrl({});
        const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/pdf" }, body: f });
        const { storageId } = (await res.json()) as { storageId: Id<"_storage"> };
        attach = { kind: "file", label: f.name, storageId, mime: "application/pdf" };
      } else if (name.endsWith(".docx")) {
        // A .docx is a zip; the words are in word/document.xml.
        const { strFromU8, unzipSync } = await import("fflate");
        const files = unzipSync(new Uint8Array(await f.arrayBuffer()), { filter: (x) => x.name === "word/document.xml" });
        const xml = strFromU8(files["word/document.xml"] ?? new Uint8Array());
        const text = xml
          .replace(/<\/w:p>/g, "\n")
          .replace(/<w:tab\/>/g, " ")
          .replace(/<[^>]+>/g, "")
          .replace(/&amp;/g, "&")
          .replace(/&lt;/g, "<")
          .replace(/&gt;/g, ">")
          .replace(/&quot;/g, '"')
          .replace(/&apos;/g, "'")
          .replace(/\n{3,}/g, "\n\n")
          .trim();
        if (!text) throw new Error("There is no text in that document.");
        attach = { kind: "file", label: f.name, text };
      } else {
        attach = { kind: "file", label: f.name, text: (await f.text()).slice(0, 60000) };
      }
      ask.setAttach(attach);
      box.current?.focus();
    } catch (e) {
      toast("Could not read that file", { detail: e instanceof Error ? e.message : undefined, tone: "error" });
    } finally {
      setReading(false);
    }
  }

  function pickAttach(id: (typeof ATTACH_ITEMS)[number]["id"]) {
    if (id === "file") file.current?.click();
    else setModal(id);
  }

  const Icon = ask.attach ? ATTACH_ICON[ask.attach.kind] : Paperclip;

  return (
    <div className="lf-ask-composer">
      {ask.attach && (
        <div className="lf-ask-attached">
          <Icon size={15} strokeWidth={1.8} aria-hidden />
          <span>{ask.attach.label}</span>
          <button type="button" aria-label="Remove attachment" onClick={() => ask.setAttach(null)}>
            <X size={14} strokeWidth={1.8} aria-hidden />
          </button>
        </div>
      )}
      <div className="lf-ask-input">
        {canAttach && (
        <span style={{ position: "relative" }}>
          <button
            type="button"
            className="lf-ask-round"
            aria-label="Add something to work from"
            aria-haspopup="menu"
            aria-expanded={menu}
            disabled={reading}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => (briefGate.locked ? openUpgrade({ feature: "ai.brief" }) : setMenu((m) => !m))}
            title={briefGate.locked ? "Working from a brief is part of Pro" : undefined}
          >
            {reading ? <Loader size={17} strokeWidth={1.8} className="lf-spin" aria-hidden /> : <Paperclip size={17} strokeWidth={1.8} aria-hidden />}
          </button>
          {menu && (
            <span role="menu" aria-label="Add something" className="lf-ask-menu" onPointerDown={(e) => e.stopPropagation()}>
              {ATTACH_ITEMS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenu(false);
                    pickAttach(a.id);
                  }}
                >
                  <span className="lf-ask-menu-icon">
                    <a.icon size={16} strokeWidth={1.8} aria-hidden />
                  </span>
                  <span>
                    <span className="lf-ask-menu-label">{a.label}</span>
                    <span className="lf-ask-menu-hint">{a.hint}</span>
                  </span>
                </button>
              ))}
            </span>
          )}
        </span>
        )}
        <textarea
          ref={box}
          rows={1}
          value={value}
          autoFocus={autoFocus}
          aria-label="Livoform AI"
          placeholder={placeholder ?? (ask.formId ? "Ask for a change, or how to do something" : "Ask how to do something, or describe a form")}
          onChange={(e) => {
            setValue(e.target.value);
            ask.noteTyping();
          }}
          onKeyDown={(e: KeyboardEvent<HTMLTextAreaElement>) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              submit();
            }
          }}
        />
        <button
          type="button"
          className="lf-ask-round lf-ask-send"
          aria-label="Send"
          disabled={!value.trim() || ask.busy}
          onClick={submit}
        >
          <ArrowUp size={17} strokeWidth={2} aria-hidden />
        </button>
      </div>
      <input
        ref={file}
        type="file"
        accept=".pdf,.docx,.txt,.md,text/plain,application/pdf"
        aria-hidden
        tabIndex={-1}
        style={{ display: "none" }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void readFile(f);
        }}
      />
      {modal === "brief" && <BriefModal onClose={() => setModal(null)} />}
      {modal === "riff" && <RiffModal onClose={() => setModal(null)} />}
    </div>
  );
}

function BriefModal({ onClose }: { onClose: () => void }) {
  const ask = useAsk();
  const [text, setText] = useState(ask.attach?.kind === "brief" ? (ask.attach.text ?? "") : "");
  return (
    <Modal
      title="Paste a brief"
      description="An email, a scope document, notes from a call. Anything that describes what you need."
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={text.trim().length < 20}
            onClick={() => {
              const words = text.trim().split(/\s+/).length;
              ask.setAttach({ kind: "brief", label: `Brief · ${words} words`, text: text.trim() });
              onClose();
            }}
          >
            Use this brief
          </Button>
        </>
      }
    >
      <Textarea
        rows={10}
        autoFocus
        value={text}
        aria-label="The brief"
        placeholder="Paste it here"
        onChange={(e) => setText(e.target.value)}
      />
    </Modal>
  );
}

function RiffModal({ onClose }: { onClose: () => void }) {
  const ask = useAsk();
  const forms = useQuery(api.forms.picker, {});
  const [pick, setPick] = useState<string | null>(null);
  const list = forms ?? [];
  return (
    <Modal
      title="Riff on a form"
      description="Livoform reads its questions and writes a new form in the same shape."
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={!pick}
            onClick={() => {
              const f = list.find((x) => x._id === pick);
              if (f) ask.setAttach({ kind: "form", label: f.title, formId: f._id });
              onClose();
            }}
          >
            Use this form
          </Button>
        </>
      }
    >
      {list.length ? (
        <Select
          searchable
          ariaLabel="Which form"
          placeholder="Choose a form"
          value={pick}
          onChange={setPick}
          options={list.map((f) => ({ value: f._id, label: f.title, note: statusNote(f.status) }))}
        />
      ) : (
        <p className="lf-ask-quiet">You have no forms yet to start from.</p>
      )}
    </Modal>
  );
}

/* ---------- credits ---------- */

export function AskCredits({ compact }: { compact?: boolean }) {
  const { left, limit, setLimitOpen } = useAsk();
  const ticks = Math.min(limit, 20);
  const lit = limit ? Math.round((left / limit) * ticks) : 0;
  return (
    <div className="lf-ask-credits" data-compact={compact ? "true" : undefined}>
      <div className="lf-ask-credits-row">
        <span className="lf-ask-credits-left">
          {left} of {limit} AI {limit === 1 ? "build" : "builds"} left
        </span>
        {!compact && <span className="lf-ask-quiet">Resets on {nextMonthLabel()}</span>}
        <button type="button" className="lf-ask-link" onClick={() => setLimitOpen(true)}>
          What counts
        </button>
      </div>
      <div className="lf-ask-ticks" aria-hidden>
        {Array.from({ length: ticks }, (_, i) => (
          <span key={i} data-on={i < lit ? "true" : undefined} />
        ))}
      </div>
    </div>
  );
}

/** What the AI allowance counts, and what to do when it runs out. */
export function AskLimitModal() {
  const { left, limit, limitOpen, setLimitOpen } = useAsk();
  const plan = usePlan();
  if (!limitOpen) return null;
  const next = plan?.id === "free" ? "pro" : plan?.id === "pro" ? "business" : null;
  const out = left <= 0;
  return (
    <Modal
      title={out ? "That is this month's AI-built forms" : "What counts"}
      description={
        out
          ? `You have built ${limit} ${limit === 1 ? "form" : "forms"} with Livoform AI this month.`
          : `You have ${left} of ${limit} left this month.`
      }
      onClose={() => setLimitOpen(false)}
      footer={
        <>
          {next && (
            <Button
              variant="secondary"
              onClick={() => {
                setLimitOpen(false);
                openUpgrade({ plan: next });
              }}
            >
              Get {PLANS[next].ai.builds} a month a seat with {PLANS[next].name}
            </Button>
          )}
          <Button onClick={() => setLimitOpen(false)}>Got it</Button>
        </>
      }
    >
      <div className="lf-ask-limit">
        <p>Each company has a monthly AI allowance. Building a whole new form counts as one AI build. Everything else Livoform AI does counts as one AI edit:</p>
        <ul>
          <li>Changing a draft before you open it</li>
          <li>Adding or rewriting questions</li>
          <li>Writing logic rules and picking a theme</li>
          <li>Reading what the responses say, or answering a question</li>
        </ul>
        <p>
          Both come back on {nextMonthLabel()}. Until then, AI credits keep it going: 2 for a new form, 1 for an edit,
          under Settings → Plan.
          {next ? ` ${PLANS[next].name} gives ${PLANS[next].ai.builds} builds a month for each seat.` : ""}
        </p>
      </div>
    </Modal>
  );
}

/* ---------- the canvas ---------- */

export function AskCanvas({ inline }: { inline?: boolean }) {
  const ask = useAsk();
  const { canvas, plan, shown, busy } = ask;

  if (busy && plan.length) {
    return (
      <div className="lf-ask-plan">
        <span className="lf-ask-quiet">Working</span>
        {plan.map((p, i) => {
          const active = !p.done && (i === 0 || plan[i - 1]!.done);
          return (
            <div key={p.text} className="lf-ask-step" data-state={p.done ? "done" : active ? "active" : "todo"}>
              <span aria-hidden>
                {p.done ? <Check size={13} strokeWidth={2.2} /> : active ? <Loader size={13} strokeWidth={2} className="lf-spin" /> : null}
              </span>
              {p.text}
            </div>
          );
        })}
        <p className="lf-ask-quiet">A few seconds. Every question is written from scratch.</p>
      </div>
    );
  }

  if (!canvas) {
    if (inline) return null;
    return (
      <div className="lf-ask-blank">
        <span aria-hidden>
          <LivoformAiMark size={44} />
        </span>
        <p>Whatever Livoform builds or changes shows up here.</p>
      </div>
    );
  }

  const reveal = (i: number) => (i < shown ? "true" : undefined);

  switch (canvas.kind) {
    case "draft": {
      const d = canvas.draft;
      const n = d.items.filter((i) => i.kind === "field").length;
      let q = 0;
      return (
        <div className="lf-ask-card">
          <div className="lf-ask-card-head">
            <div>
              <div className="lf-ask-card-title">{d.title}</div>
              <div className="lf-ask-quiet">
                {n} {n === 1 ? "question" : "questions"}
                {d.rules.length ? ` · ${d.rules.length} ${d.rules.length === 1 ? "rule" : "rules"}` : ""}
                {d.endings?.length ? ` · ${d.endings.length} ${d.endings.length === 1 ? "ending" : "endings"}` : ""}
                {d.calc?.length ? ` · ${d.calc.map((c) => c.name).join(", ")}` : ""}
                {d.quiz ? ` · quiz${d.quiz.passMark ? `, pass at ${d.quiz.passMark}%` : ""}` : ""}
                {d.theme ? ` · ${THEME_PRESETS.find((t) => t.id === d.theme)?.name ?? d.theme} theme` : ""}
              </div>
            </div>
            <Badge tone="draft">Draft</Badge>
          </div>
          {d.description && <p className="lf-ask-desc">{d.description}</p>}
          <ol className="lf-ask-rows">
            {d.items.map((it, i) =>
              it.kind === "pagebreak" ? (
                <li key={i} className="lf-ask-page" data-in={reveal(i)}>
                  <span>{it.pageName}</span>
                </li>
              ) : it.kind === "content" ? (
                <li key={i} className="lf-ask-row" data-in={reveal(i)}>
                  <span className="lf-ask-num" />
                  <span className="lf-ask-icon">
                    <FieldIcon name={fieldType(it.type).icon} size={15} />
                  </span>
                  <span className="lf-ask-row-body">
                    <span>{it.title}</span>
                    {it.type === "image" && <span className="lf-ask-help">Add the picture in the builder.</span>}
                  </span>
                  <span className="lf-ask-type">{fieldType(it.type).label}</span>
                </li>
              ) : (
                <li key={i} className="lf-ask-row" data-in={reveal(i)}>
                  <span className="lf-ask-num">{++q}</span>
                  <span className="lf-ask-icon">
                    <FieldIcon name={fieldType(it.type).icon} size={15} />
                  </span>
                  <span className="lf-ask-row-body">
                    <span>
                      {it.title}
                      {it.required && <span className="lf-ask-req"> *</span>}
                    </span>
                    {it.help && <span className="lf-ask-help">{it.help}</span>}
                    {it.options && (
                      <span className="lf-ask-help">
                        {it.options.map((o, k) => (it.points ? `${o} (${it.points[k]})` : o)).join(" · ")}
                      </span>
                    )}
                    {it.rows && <span className="lf-ask-help">Rows: {it.rows.join(" · ")}</span>}
                    {it.correct && <span className="lf-ask-help">Answer: {it.correct.join(" or ")}</span>}
                    {it.type === "hidden" && it.key && <span className="lf-ask-help">From the link as ?{it.key}=</span>}
                  </span>
                  <span className="lf-ask-type">{it.nps ? "NPS" : fieldType(it.type).label}</span>
                </li>
              ),
            )}
            {shown < d.items.length && (
              <li className="lf-ask-ghost" aria-hidden>
                <span />
                <span />
              </li>
            )}
          </ol>
          {d.rules.length > 0 && (
            <div className="lf-ask-sub">
              <span className="lf-ask-quiet">
                <GitBranch size={13} strokeWidth={1.8} aria-hidden /> Logic
              </span>
              {d.rules.map((r, i) => {
                const fields = d.items.filter((it) => it.kind === "field");
                const name = (n: number) => {
                  const f = fields[n - 1];
                  return f && f.kind === "field" ? f.title : `question ${n}`;
                };
                return (
                  <span key={i} className="lf-ask-help">
                    <strong>{r.name}</strong>:{" "}
                    {r.action === "ending"
                      ? `end on “${d.endings?.find((e) => e.id === r.ending)?.name ?? "an ending"}”`
                      : `${r.action === "jump" ? "jump to" : r.action} “${name(r.target ?? 0)}”`}{" "}
                    when “{name(r.when)}”{" "}
                    {r.operator.replace(/-/g, " ")}
                    {r.value ? ` ${r.value}` : ""}
                  </span>
                );
              })}
            </div>
          )}
          <div className="lf-ask-actions">
            <Button iconRight={<ArrowRight size={16} strokeWidth={1.8} aria-hidden />} onClick={() => void ask.commit()}>
              Open in builder
            </Button>
            <Button variant="secondary" onClick={ask.discard}>
              Discard
            </Button>
          </div>
          <div className="lf-ask-chips">
            {["Make it shorter", "Add a question about budget", "Make it warmer", "Add logic"].map((c) => (
              <button key={c} type="button" disabled={ask.busy} onClick={() => void ask.send(c)}>
                {c}
              </button>
            ))}
          </div>
        </div>
      );
    }
    case "added":
      return (
        <div className="lf-ask-card">
          <div>
            <div className="lf-ask-quiet">Added to</div>
            <div className="lf-ask-card-title">{canvas.title}</div>
          </div>
          <ol className="lf-ask-rows">
            {canvas.items.map((it, i) => (
              <li key={i} className="lf-ask-row" data-in={reveal(i)}>
                <span className="lf-ask-icon">
                  <FieldIcon name={fieldType(it.type).icon} size={15} />
                </span>
                <span className="lf-ask-row-body">
                  <span>{it.title}</span>
                  {it.options && <span className="lf-ask-help">{it.options.join(" · ")}</span>}
                </span>
                <span className="lf-ask-type">{fieldType(it.type).label}</span>
              </li>
            ))}
          </ol>
        </div>
      );
    case "rules":
      return (
        <div className="lf-ask-card">
          <div>
            <div className="lf-ask-quiet">Logic on</div>
            <div className="lf-ask-card-title">{canvas.title}</div>
          </div>
          {canvas.items.map((r, i) => (
            <div key={i} className="lf-ask-rule" data-in={reveal(i)}>
              <div className="lf-ask-rule-name">{r.name}</div>
              <div className="lf-ask-help">
                When <strong>{r.when}</strong> {r.operator}
                {r.value ? (
                  <>
                    {" "}
                    <strong>{r.value}</strong>
                  </>
                ) : null}
                , {r.action} <strong>{r.target}</strong>
              </div>
            </div>
          ))}
        </div>
      );
    case "theme":
      return (
        <div className="lf-ask-card">
          <div>
            <div className="lf-ask-quiet">
              <Palette size={13} strokeWidth={1.8} aria-hidden /> Theme on {canvas.title}
            </div>
            <div className="lf-ask-card-title">{canvas.name}</div>
          </div>
          <div className="lf-ask-swatches" aria-hidden>
            {canvas.swatches.map((c, i) => (
              <span key={i} style={{ background: c }} />
            ))}
          </div>
          <p className="lf-ask-quiet">Change it any time on the Design tab.</p>
        </div>
      );
    case "diff":
      return (
        <div className="lf-ask-card">
          <div>
            <div className="lf-ask-quiet">Rewritten {canvas.mode}</div>
            <div className="lf-ask-card-title">{canvas.title}</div>
          </div>
          <div className="lf-ask-diff">
            {canvas.items.map((d, i) => (
              <div key={d.blockId} data-in={reveal(i)}>
                <div className="lf-ask-before">{d.before}</div>
                <div>{d.after}</div>
              </div>
            ))}
          </div>
          {canvas.applied ? (
            <div className="lf-ask-applied">
              <Check size={15} strokeWidth={2} aria-hidden /> Applied. Every question above has been updated.
            </div>
          ) : (
            <div className="lf-ask-actions">
              <Button iconLeft={<Check size={16} strokeWidth={1.8} aria-hidden />} onClick={() => void ask.applyRewrite()}>
                Apply rewrite
              </Button>
              <Button variant="secondary" onClick={ask.discard}>
                Keep as is
              </Button>
            </div>
          )}
        </div>
      );
    case "actions":
      return (
        <div className="lf-ask-card">
          <div>
            <div className="lf-ask-quiet">On this page</div>
            <div className="lf-ask-card-title">
              {canvas.items.length === 1 ? "One change to confirm" : `${canvas.items.length} changes to confirm`}
            </div>
          </div>
          {canvas.items.map((a, i) => (
            <div key={i} className="lf-ask-help" data-in={reveal(i)}>
              {a.summary}
            </div>
          ))}
          {canvas.state === "waiting" ? (
            <div className="lf-ask-actions">
              <Button iconLeft={<Check size={16} strokeWidth={1.8} aria-hidden />} onClick={() => void ask.confirmActions()}>
                Confirm
              </Button>
              <Button variant="secondary" onClick={ask.discard}>
                Cancel
              </Button>
            </div>
          ) : (
            <span className="lf-ask-quiet">Done.</span>
          )}
        </div>
      );
    case "insight":
      return (
        <div className="lf-ask-card">
          <div>
            <div className="lf-ask-quiet">Responses</div>
            <div className="lf-ask-card-title">{canvas.title}</div>
          </div>
          {canvas.items.map((l, i) => (
            <div key={i} className="lf-ask-stat" data-in={reveal(i)}>
              <div>
                <span>{l.k}</span>
                <strong>{l.v}</strong>
              </div>
              <span className="lf-ask-help">{l.n}</span>
            </div>
          ))}
        </div>
      );
  }
}

/** The form being worked on, when there is a choice to make. */
export function AskTarget() {
  const ask = useAsk();
  const forms = useQuery(api.forms.picker, {});
  return (
    <Select
      size="sm"
      searchable
      ariaLabel="What to work on"
      value={ask.formId ?? "new"}
      onChange={ask.setTarget}
      options={[
        { value: "new", label: "A new form" },
        ...(forms ?? []).map((f) => ({ value: f._id, label: f.title, note: statusNote(f.status) })),
      ]}
    />
  );
}
