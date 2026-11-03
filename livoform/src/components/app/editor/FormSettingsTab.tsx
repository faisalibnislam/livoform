"use client";

import { useSeededQuery, useViewer } from "@/lib/seed";
import { SITE_URL } from "@/lib/site";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAction, useMutation, useQuery } from "convex/react";
import { Bell, CircleCheck, CreditCard, Eye, GraduationCap, Inbox, KeyRound, Lock, Mail, Plug, Plus, Reply, Send, Settings2, ShieldCheck, Trash2, TriangleAlert, Unlock, Clock } from "lucide-react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { Button, Field, IconButton, Input, Modal, Select, Switch } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";
import { fullTime } from "../bits";
import { CloseFormDialog } from "../dialogs/CloseFormDialog";
import { localZone, zoneOptions } from "../time";
import { ClosingRules, OpeningRule, closeWhenLabel } from "./ClosingRules";
import { LanguagesSection } from "./LanguagesSection";
import { ConnectionsSection, PaymentsSection } from "./ConnectionsSection";
import { AiReplySection } from "./AiReplySection";
import { QuizSection } from "./QuizSection";
import { DraftArea, DraftPill } from "./Draft";
import { openPreview } from "./previewBus";
import { FormLinks, OwnerSummary, PublishedUnderPicker } from "./PublishedUnder";
import { tracked } from "./saveStatus";
import { useSettingsDraft } from "./useSettingsDraft";
import { useAskScreen } from "../ai/AskProvider";
import { ProChip } from "@/components/plan/UpgradeSheet";
import { openUpgrade, useGate } from "@/components/plan/usePlan";

import { AiIcon } from "@/components/brand/AiIcon";
/**
 * A form's own settings.
 *
 * Notifications belong to the form, not the account: a support form and a job
 * application go to different people. The account's address only supplies the
 * first draft.
 */

type Notify = {
  to: string;
  subject: string;
  body: string;
  routes: { when?: string; value?: string; to?: string }[];
  confirm: boolean;
  replyTo: string;
  confirmSubject: string;
  confirmBody: string;
  confirmAttach: boolean;
};

type Security = {
  multiple: boolean;
  editAfter: boolean;
  password: boolean;
  passwordSet: boolean;
  /** Stored the old way: it opens nothing until it is set again. */
  passwordReset?: boolean;
  spam: boolean;
  rateLimit: boolean;
  requireEmail: boolean;
};

type Section = "general" | "responses" | "notifications" | "ai" | "quiz" | "security" | "submission" | "connections" | "payments" | "emails";

const ICON = { size: 17, strokeWidth: 1.8, "aria-hidden": true } as const;
type SectionItem = { value: Section; label: string; hint: string; icon: React.ReactNode };
const GROUPS: { label: string; items: SectionItem[] }[] = [
  {
    label: "Form",
    items: [
      { value: "general", label: "General", hint: "Owner, links and language", icon: <Settings2 {...ICON} /> },
      { value: "responses", label: "Responses", hint: "Limits and closing", icon: <Inbox {...ICON} /> },
      { value: "submission", label: "Submission", hint: "What happens after", icon: <CircleCheck {...ICON} /> },
      { value: "security", label: "Security", hint: "Passwords and spam", icon: <ShieldCheck {...ICON} /> },
      { value: "quiz", label: "Quiz", hint: "Scores and answers", icon: <GraduationCap {...ICON} /> },
    ],
  },
  {
    label: "Messages",
    items: [
      { value: "notifications", label: "Notifications", hint: "Emails to you and them", icon: <Bell {...ICON} /> },
      { value: "ai", label: "AI", hint: "Replies, and help on the form", icon: <AiIcon {...ICON} /> },
      { value: "emails", label: "Email log", hint: "Everything sent", icon: <Mail {...ICON} /> },
    ],
  },
  {
    label: "Connect",
    items: [
      { value: "connections", label: "Connections", hint: "Sheets, Slack, apps, webhooks", icon: <Plug {...ICON} /> },
      { value: "payments", label: "Payments", hint: "Take payment with Stripe", icon: <CreditCard {...ICON} /> },
    ],
  },
];
const SECTIONS = GROUPS.flatMap((g) => g.items);

const VARIABLES = ["{{name}}", "{{email}}", "{{form_name}}", "{{submitted_at}}"];
const DEFAULT_NOTE = "This form is closed. Thank you to everyone who answered.";

function notifyDefaults(stored: unknown, email: string): Notify {
  const n = (stored ?? {}) as Partial<Notify>;
  return {
    to: n.to ?? email,
    subject: n.subject ?? "New response to {{form_name}}",
    body: n.body ?? "{{name}} ({{email}}) just submitted {{form_name}}.",
    routes: n.routes ?? [],
    confirm: !!n.confirm,
    replyTo: n.replyTo ?? email,
    confirmSubject: n.confirmSubject ?? "We have your answers to {{form_name}}",
    confirmBody:
      n.confirmBody ?? "Thank you {{name}}. We have your answers and will come back to you shortly.",
    confirmAttach: n.confirmAttach !== false,
  };
}

function Card({ title, lede, children }: { title?: string; lede?: string; children: React.ReactNode }) {
  return (
    <section className="lf-panel">
      {title && <h3 style={{ margin: lede ? "0 0 6px" : "0 0 14px" }}>{title}</h3>}
      {lede && <p className="lf-panel-lede">{lede}</p>}
      {children}
    </section>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="lf-proprow">
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 14 }}>{label}</div>
        {hint && <div className="lf-proprow-hint">{hint}</div>}
      </div>
      {children}
    </div>
  );
}

export function FormSettingsTab({ formId }: { formId: Id<"forms"> }) {
  const toast = useToast();
  const router = useRouter();
  const form = useSeededQuery(api.forms.get, { formId });
  const redirectGate = useGate("forms.redirect", form?.ownerPlan?.features);
  const pipeGate = useGate("logic.piping", form?.ownerPlan?.features);
  const remindGate = useGate("forms.reminders", form?.ownerPlan?.features);
  const helperGate = useGate("forms.helper", form?.ownerPlan?.features);
  const setHelper = useMutation(api.forms.setHelper);
  const setReminder = useMutation(api.forms.setReminder);
  const viewer = useViewer();
  const log = useQuery(api.notifications.log, { formId });
  const update = useMutation(api.forms.update);
  const patch = useMutation(api.forms.patchSettings);
  const setClosing = useMutation(api.forms.setClosing);
  const setPassword = useAction(api.forms.setPassword);
  const setAgents = useMutation(api.agents.setEnabled);
  const softDelete = useMutation(api.forms.softDelete);
  const sendTest = useAction(api.notifications.sendTest);

  // `?section=` opens one straight away, as the inbox's Google Sheets button does.
  const asked = useSearchParams().get("section");
  const [section, setSection] = useState<Section>(SECTIONS.find((s) => s.value === asked)?.value ?? "general");
  // On a phone the menu is a row that scrolls; keep the open section in sight.
  const nav = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const row = nav.current;
    const open = row?.querySelector<HTMLElement>('[aria-current="page"]');
    if (row && open && row.scrollWidth > row.clientWidth) row.scrollLeft = open.offsetLeft - 12;
  }, [section]);
  const [closing, setClosingOpen] = useState<null | "close" | "reopen">(null);
  const [trash, setTrash] = useState(false);
  const [pw, setPw] = useState<string | null>(null);

  const [notify, patchNotify] = useSettingsDraft<Notify>(
    formId,
    "notify",
    notifyDefaults(form?.notify, viewer?.email ?? ""),
  );
  const [security, patchSecurity] = useSettingsDraft<Security>(
    formId,
    "security",
    (form?.security ?? {
      multiple: true,
      editAfter: false,
      password: false,
      passwordSet: false,
      spam: true,
      rateLimit: true,
      requireEmail: false,
    }) as Security,
  );

  // What Livoform AI may change here: a fixed set of keys, each after a Confirm.
  const pick = (a: Record<string, unknown>, keys: string[], kind: "boolean" | "string") =>
    Object.fromEntries(keys.filter((k) => typeof a[k] === kind).map((k) => [k, kind === "string" ? String(a[k]).slice(0, 2000) : a[k]]));
  useAskScreen(
    form
      ? {
          hint: "Ask or change a setting",
          data: {
            form: {
              id: formId,
              title: form.title,
              status: form.status,
              section,
              notify: { to: notify.to, confirm: notify.confirm, replyTo: notify.replyTo },
              security: { multiple: security.multiple, editAfter: security.editAfter, spam: security.spam, rateLimit: security.rateLimit, requireEmail: security.requireEmail },
              closing: form.closing ?? null,
              thanks: form.thanks ?? null,
            },
          },
          actions: [
            {
              name: "settings_section",
              description: `Shows one section of the form's settings: ${SECTIONS.map((x) => x.value).join(", ")}.`,
              params: "{ section: string }",
              confirm: false,
              run: (a) => {
                const to = SECTIONS.find((x) => x.value === a.section);
                if (!to) return "There is no section by that name.";
                setSection(to.value);
                return `Opened ${to.label}.`;
              },
            },
            {
              name: "settings_closing",
              description: "Closes or reopens the form now, or sets when it closes: a date, or after a number of responses (null turns that rule off).",
              params: "{ closeNow?: boolean, reopen?: boolean, closeAt?: string (ISO date) | null, closeAfter?: number | null, message?: string }",
              confirm: true,
              run: async (a) => {
                const closeAt = a.closeAt === null ? null : typeof a.closeAt === "string" ? Date.parse(a.closeAt) : undefined;
                if (closeAt !== undefined && closeAt !== null && Number.isNaN(closeAt)) return "I could not read that date.";
                const closeAfter = a.closeAfter === null ? null : typeof a.closeAfter === "number" ? Math.max(1, Math.round(a.closeAfter)) : undefined;
                await tracked(
                  setClosing({
                    formId,
                    closeNow: a.closeNow === true || undefined,
                    reopen: a.reopen === true || undefined,
                    closing: {
                      ...(closeAt !== undefined ? { closeAt } : {}),
                      ...(closeAfter !== undefined ? { closeAfter } : {}),
                      ...(typeof a.message === "string" ? { message: a.message.slice(0, 500) } : {}),
                    },
                  }),
                );
                return "Updated when the form closes.";
              },
            },
            {
              name: "settings_notify",
              description: "Changes who is emailed about each response, and the confirmation email sent to the person who answered.",
              params: "{ to?: string (emails, comma separated), subject?: string, confirm?: boolean, replyTo?: string, confirmSubject?: string, confirmBody?: string }",
              confirm: true,
              run: async (a) => {
                const p = { ...pick(a, ["to", "subject", "replyTo", "confirmSubject", "confirmBody"], "string"), ...pick(a, ["confirm"], "boolean") };
                if (!Object.keys(p).length) return "Nothing to change.";
                await tracked(patch({ formId, key: "notify", patch: p }));
                return "Updated the notifications.";
              },
            },
            {
              name: "settings_security",
              description: "Switches who can answer and how: several answers per person, changing an answer after sending, spam protection, one answer a minute per device, an email address required.",
              params: "{ multiple?: boolean, editAfter?: boolean, spam?: boolean, rateLimit?: boolean, requireEmail?: boolean }",
              confirm: true,
              run: async (a) => {
                const p = pick(a, ["multiple", "editAfter", "spam", "rateLimit", "requireEmail"], "boolean");
                if (!Object.keys(p).length) return "Nothing to change.";
                await tracked(patch({ formId, key: "security", patch: p }));
                return "Updated who can answer.";
              },
            },
            {
              name: "settings_thanks",
              description: "Changes the thank-you screen people see after sending.",
              params: "{ title?: string, message?: string }",
              confirm: true,
              run: async (a) => {
                const p = pick(a, ["title", "message"], "string");
                if (!Object.keys(p).length) return "Nothing to change.";
                await tracked(patch({ formId, key: "thanks", patch: p }));
                return "Updated the thank-you screen.";
              },
            },
            {
              name: "settings_title",
              description: "Renames the form or changes its description.",
              params: "{ title?: string, description?: string }",
              confirm: true,
              run: async (a) => {
                const p = pick(a, ["title", "description"], "string");
                if (!Object.keys(p).length) return "Nothing to change.";
                await tracked(update({ formId, patch: p }));
                return "Updated the form's name.";
              },
            },
          ],
        }
      : null,
  );

  if (!form) return null;

  const zone = form.closing?.timezone ?? viewer?.timezone ?? localZone();
  const fields = form.blocks.filter((b) => b.kind === "field");
  const hasEmailQuestion = fields.some((b) => b.type === "email");
  const agentAddress = `${SITE_URL}/api/agent/forms/${form.slug}`;
  const scheduled = !!(form.closing?.closeAt || form.closing?.closeAfter);
  const patchThanks = (p: Record<string, string>) =>
    tracked(
      update({
        formId,
        patch: { thanks: { title: "Thank you", message: "", ...(form.thanks ?? {}), ...p } },
      }),
    );

  async function test(which: "notification" | "confirmation") {
    const r = await sendTest({ formId, which });
    if (r.state === "sent") toast(`Test sent to ${r.to}`);
    else toast("That test did not go out", { detail: r.detail, tone: "error" });
  }

  return (
    <div className="lf-formsettings">
      <nav ref={nav} className="lf-settings-nav lf-no-scrollbar" aria-label="Settings section">
        {GROUPS.map((g) => (
          <div key={g.label} className="lf-settings-group">
            <span className="lf-settings-group-label">{g.label}</span>
            {g.items.map((it) => (
              <button
                key={it.value}
                type="button"
                className="lf-settings-link"
                aria-current={section === it.value ? "page" : undefined}
                onClick={() => setSection(it.value)}
              >
                <span className="lf-settings-link-icon">{it.icon}</span>
                <span className="lf-settings-link-text">
                  <span>{it.label}</span>
                  <small>{it.hint}</small>
                </span>
              </button>
            ))}
          </div>
        ))}
      </nav>

      <div className="lf-formsettings-body">

      {section === "general" && (
        <Card
          title="Owner and links"
          lede="Who this form belongs to, and where people find it. Changing the owner moves the form to that company’s or person’s link and branding."
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <OwnerSummary form={form} />
            {form.mine && (viewer?.companies.length ?? 0) > 0 && (
              <Row label="Published under" hint="Your own name, or one of your companies">
                <div style={{ width: 280, maxWidth: "100%" }}>
                  <PublishedUnderPicker formId={formId} form={form} />
                </div>
              </Row>
            )}
            <FormLinks form={form} live={form.status === "published" || form.status === "closed"} />
            {form.status !== "published" && form.status !== "closed" && (
              <p className="lf-proprow-hint" style={{ margin: 0 }}>
                Not published, so the link does not open yet. Visitors get a “page not found”
                {form.links.livoform ? ", or your domain’s home page" : ""}.
              </p>
            )}
          </div>
        </Card>
      )}

      {section === "general" && (
        <Card title="General">
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <Field label="Form name">
              <DraftPill
                size="md"
                value={form.title}
                wrapStyle={{ maxWidth: 420 }}
                onCommit={(title) => title.trim() && tracked(update({ formId, patch: { title: title.trim() } }))}
              />
            </Field>
            <Field label="Description" help="Only you see it. It helps when a list of forms gets long.">
              <DraftArea
                rows={2}
                value={form.description ?? ""}
                placeholder="What this form is for, in a line."
                onCommit={(description) => tracked(update({ formId, patch: { description } }))}
              />
            </Field>
            <Row label="Time zone" hint="Used for closing dates and timestamps">
              <div style={{ width: 250 }}>
                <Select
                  size="sm"
                  ariaLabel="Time zone"
                  searchable
                  searchPlaceholder="Search time zones"
                  value={zone}
                  options={zoneOptions()}
                  onChange={(timezone) => tracked(setClosing({ formId, closing: { timezone } }))}
                />
              </div>
            </Row>
          </div>
        </Card>
      )}

      {section === "general" && <LanguagesSection formId={formId} features={form.ownerPlan?.features} ai={form.aiOn} />}

      {section === "responses" && (
        <>
          <Card title="Responses">
            <Row label="Allow multiple submissions" hint="One person can answer more than once">
              <Switch
                checked={security.multiple}
                label="Allow multiple submissions"
                onChange={(multiple) => patchSecurity({ multiple })}
              />
            </Row>
            <Row label="Allow editing after submit" hint="Respondents get an edit link">
              <Switch
                checked={security.editAfter}
                label="Allow editing after submit"
                onChange={(editAfter) => patchSecurity({ editAfter })}
              />
            </Row>
            <Row
              label="Remind people who stop partway"
              hint="One email with their link back, to anyone who gave an address and did not finish. Say on the form that you may."
            >
              <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {remindGate.locked && <ProChip feature="forms.reminders" onClick={() => openUpgrade({ feature: "forms.reminders" })} />}
                <Select
                  size="sm"
                  ariaLabel="Remind people who stop partway"
                  value={String(form.remindHours ?? "")}
                  options={[
                    { value: "", label: "Never" },
                    ...[3, 6, 12, 24, 48, 72].map((h) => ({ value: String(h), label: h < 24 ? `After ${h} hours` : `After ${h / 24} ${h === 24 ? "day" : "days"}` })),
                  ]}
                  onChange={remindGate.guard((v: string) => tracked(setReminder({ formId, hours: v ? Number(v) : null })))}
                />
              </span>
            </Row>
          </Card>

          <Card
            title="Closing"
            lede="A closed form keeps every response and stops accepting new ones. The link and embed still work, and visitors see your message instead of the questions."
          >
            <div className="lf-closestate" data-state={form.status === "closed" ? "closed" : scheduled ? "scheduled" : "open"}>
              <span className="lf-closestate-mark">
                {form.status === "closed" ? (
                  <Lock size={16} strokeWidth={1.8} aria-hidden />
                ) : scheduled ? (
                  <Clock size={16} strokeWidth={1.8} aria-hidden />
                ) : (
                  <Unlock size={16} strokeWidth={1.8} aria-hidden />
                )}
              </span>
              <span style={{ flex: 1, minWidth: 200 }}>
                <span style={{ display: "block", fontSize: 15, fontWeight: 500 }}>
                  {form.status === "closed"
                    ? "Closed"
                    : scheduled
                      ? "Live, closing is scheduled"
                      : form.status === "draft"
                        ? "A draft, not live yet"
                        : "Live"}
                </span>
                <span className="lf-proprow-hint" style={{ display: "block", fontSize: 13.5 }}>
                  {form.status === "closed"
                    ? `Closed ${form.closing?.closedBy === "automatically" ? "automatically" : "by you"}${
                        form.closing?.closedAt ? ` ${fullTime(form.closing.closedAt)}` : ""
                      }. ${form.responses.toLocaleString("en-US")} responses are safe in your inbox.`
                    : scheduled
                      ? closeWhenLabel(form.closing, form.responses, zone)
                      : "New answers are accepted. Schedule a closing time below, or close it by hand."}
                </span>
              </span>
              {form.status === "closed" ? (
                <Button
                  variant="secondary"
                  size="sm"
                  iconLeft={<Unlock size={15} strokeWidth={1.8} aria-hidden />}
                  onClick={() => setClosingOpen("reopen")}
                >
                  Reopen now
                </Button>
              ) : (
                form.status === "published" && (
                  <Button
                    variant="secondary"
                    size="sm"
                    iconLeft={<Lock size={15} strokeWidth={1.8} aria-hidden />}
                    onClick={() => setClosingOpen("close")}
                  >
                    Close now
                  </Button>
                )
              )}
            </div>

            {(form.status === "draft" || form.status === "closed") && <OpeningRule formId={formId} opensAt={form.opensAt} zone={zone} />}
            <ClosingRules formId={formId} closing={form.closing} responses={form.completed} zone={zone} />

            <div style={{ paddingTop: 6 }}>
              <Field label="Message visitors see when it is closed">
                <DraftArea
                  rows={2}
                  value={form.closing?.message ?? DEFAULT_NOTE}
                  placeholder={DEFAULT_NOTE}
                  onCommit={(message) => tracked(setClosing({ formId, closing: { message } }))}
                />
              </Field>
              <Button
                variant="ghost"
                size="sm"
                style={{ marginTop: 10, paddingLeft: 6 }}
                iconLeft={<Eye size={15} strokeWidth={1.8} aria-hidden />}
                onClick={() => openPreview({ closed: true })}
              >
                Preview closed screen
              </Button>
            </div>
          </Card>
        </>
      )}

      {section === "notifications" && (
        <>
          <Card
            title="Tell me about a response"
            lede="Sent every time someone answers this form. Variables are replaced with the response."
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <Field label="Send to" help="Separate several addresses with a comma.">
                <DraftPill
                  size="md"
                  icon={<Mail size={17} strokeWidth={1.8} aria-hidden />}
                  value={notify.to}
                  placeholder="you@example.com"
                  wrapStyle={{ maxWidth: 420 }}
                  onCommit={(to) => patchNotify({ to })}
                />
              </Field>
              <Field label="Subject">
                <DraftPill
                  size="md"
                  value={notify.subject}
                  wrapStyle={{ maxWidth: 520 }}
                  onCommit={(subject) => patchNotify({ subject })}
                />
              </Field>
              <Field label="Message">
                <DraftArea rows={3} value={notify.body} onCommit={(body) => patchNotify({ body })} />
              </Field>
              <div className="lf-chiprow">
                <span style={{ fontSize: 13.5, color: "var(--color-text-tertiary)" }}>Variables</span>
                {VARIABLES.map((v) => (
                  <span key={v} className="lf-chip">
                    {v}
                  </span>
                ))}
              </div>
              <div>
                <Button
                  variant="secondary"
                  size="sm"
                  iconLeft={<Send size={15} strokeWidth={1.8} aria-hidden />}
                  onClick={() => test("notification")}
                >
                  Send me a test
                </Button>
              </div>
            </div>
          </Card>

          <Card
            title="Send some responses elsewhere"
            lede="A rule sends the notification to someone else when an answer matches. The first rule that matches wins; anything that matches nothing goes to the address above."
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {notify.routes.map((r, i) => {
                const setRoute = (p: Partial<Notify["routes"][number]>) =>
                  patchNotify({ routes: notify.routes.map((x, j) => (j === i ? { ...x, ...p } : x)) });
                return (
                  <div key={i} className="lf-route">
                    <div style={{ flex: 1, minWidth: 170 }}>
                      <div className="lf-sublabel">When</div>
                      <Select
                        size="sm"
                        value={r.when || null}
                        ariaLabel="Which question"
                        placeholder="Pick a question"
                        options={fields.map((b) => ({ value: b._id as string, label: b.title || "Untitled question" }))}
                        onChange={(when) => setRoute({ when })}
                      />
                    </div>
                    <div style={{ flex: 1, minWidth: 140 }}>
                      <div className="lf-sublabel">is</div>
                      <DraftPill
                        value={r.value ?? ""}
                        placeholder="An answer"
                        aria-label="Which answer"
                        onCommit={(value) => setRoute({ value })}
                      />
                    </div>
                    <div style={{ flex: 1.4, minWidth: 190 }}>
                      <div className="lf-sublabel">send to</div>
                      <DraftPill
                        icon={<Mail size={15} strokeWidth={1.8} aria-hidden />}
                        value={r.to ?? ""}
                        placeholder="name@example.com"
                        aria-label="Send to"
                        onCommit={(to) => setRoute({ to })}
                      />
                    </div>
                    <IconButton
                      label={`Remove rule ${i + 1}`}
                      onClick={() => patchNotify({ routes: notify.routes.filter((_, j) => j !== i) })}
                    >
                      <Trash2 size={15} strokeWidth={1.8} aria-hidden />
                    </IconButton>
                  </div>
                );
              })}

              {notify.routes.length === 0 && (
                <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: "var(--color-text-tertiary)" }}>
                  No rules yet. Every response goes to {notify.to || "you"}.
                </p>
              )}

              <div>
                <Button
                  variant="secondary"
                  size="sm"
                  iconLeft={<Plus size={15} strokeWidth={1.8} aria-hidden />}
                  onClick={() => patchNotify({ routes: [...notify.routes, { when: "", value: "", to: "" }] })}
                >
                  Add a rule
                </Button>
              </div>
            </div>
          </Card>

          <section className="lf-panel">
            <div style={{ display: "flex", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
              <div style={{ flex: 1, minWidth: 240 }}>
                <h3 style={{ margin: "0 0 6px" }}>Reply to the person who answered</h3>
                <p className="lf-panel-lede" style={{ marginBottom: 0 }}>
                  A short confirmation, sent to the email address they gave you. It needs an email
                  question on the form.
                </p>
              </div>
              <Switch
                checked={notify.confirm}
                label="Send a confirmation"
                onChange={(on) => {
                  patchNotify({ confirm: on });
                  toast(on ? "Confirmation on" : "Confirmation off", {
                    detail: on ? "Everyone who answers gets a short reply" : "Nobody gets a reply from Livoform",
                  });
                }}
              />
            </div>

            {!hasEmailQuestion && (
              <div className="lf-note" style={{ marginTop: 14 }}>
                <TriangleAlert size={16} strokeWidth={1.8} aria-hidden />
                <span>
                  This form has no email question, so there is nowhere to send it. Add one under
                  Build.
                </span>
              </div>
            )}

            {notify.confirm && (
              <div className="lf-confirm">
                <Field label="Replies go to">
                  <DraftPill
                    size="md"
                    icon={<Reply size={17} strokeWidth={1.8} aria-hidden />}
                    value={notify.replyTo}
                    placeholder="you@example.com"
                    wrapStyle={{ maxWidth: 420 }}
                    onCommit={(replyTo) => patchNotify({ replyTo })}
                  />
                </Field>
                <Field label="Subject">
                  <DraftPill
                    size="md"
                    value={notify.confirmSubject}
                    wrapStyle={{ maxWidth: 520 }}
                    onCommit={(confirmSubject) => patchNotify({ confirmSubject })}
                  />
                </Field>
                <Field label="Message">
                  <DraftArea
                    rows={3}
                    value={notify.confirmBody}
                    onCommit={(confirmBody) => patchNotify({ confirmBody })}
                  />
                </Field>
                <Row label="Include their answers" hint="A plain summary of what they sent">
                  <Switch
                    checked={notify.confirmAttach}
                    label="Include their answers"
                    onChange={(confirmAttach) => patchNotify({ confirmAttach })}
                  />
                </Row>
                <div>
                  <Button
                    variant="secondary"
                    size="sm"
                    iconLeft={<Send size={15} strokeWidth={1.8} aria-hidden />}
                    disabled={!hasEmailQuestion}
                    title={hasEmailQuestion ? undefined : "Add an email question first"}
                    onClick={() => test("confirmation")}
                  >
                    Send me a test
                  </Button>
                </div>
              </div>
            )}
          </section>
        </>
      )}

      {section === "security" && (
        <Card title="Security">
          <Row label="Password protection" hint="Respondents need a password to open the form">
            <Switch
              checked={security.password || pw !== null}
              label="Password protection"
              onChange={async (on) => {
                if (on) {
                  setPw("");
                  return;
                }
                setPw(null);
                // A password stored the old way counts too: switching it off reopens the form.
                if (security.passwordSet || security.passwordReset) {
                  await tracked(setPassword({ formId }));
                  toast("Password removed", { detail: "Anyone with the link can open the form" });
                }
              }}
            />
          </Row>
          {security.passwordReset && pw === null && (
            <div className="lf-note" role="alert" style={{ marginBottom: 12 }}>
              <TriangleAlert size={16} strokeWidth={1.8} aria-hidden />
              <span>
                Livoform now keeps form passwords more securely, so this form’s password needs setting again. Until you do,
                nobody can open the form.
              </span>
            </div>
          )}
          {(pw !== null || security.password) && (
            <div className="lf-password">
              {security.passwordSet && pw === null ? (
                <>
                  <KeyRound size={16} strokeWidth={1.8} aria-hidden />
                  <span style={{ flex: 1, fontSize: 14 }}>A password is set. Share it with the people who should answer.</span>
                  <Button variant="secondary" size="sm" onClick={() => setPw("")}>
                    Change it
                  </Button>
                </>
              ) : (
                <>
                  <Input
                    inputSize="sm"
                    type="password"
                    autoComplete="new-password"
                    placeholder="A password for this form"
                    aria-label="Form password"
                    value={pw ?? ""}
                    onChange={(e) => setPw(e.target.value)}
                    wrapStyle={{ flex: 1, minWidth: 200 }}
                  />
                  <Button
                    size="sm"
                    disabled={(pw ?? "").trim().length < 4}
                    onClick={async () => {
                      try {
                        await tracked(setPassword({ formId, password: pw ?? "" }));
                        setPw(null);
                        toast("Password set", { detail: "People are asked for it before the first question" });
                      } catch (e) {
                        toast("That password was not set", {
                          detail: e instanceof Error ? e.message : undefined,
                          tone: "error",
                        });
                      }
                    }}
                  >
                    Set password
                  </Button>
                </>
              )}
            </div>
          )}
          <Row label="Spam check" hint="A quiet check on every submit. Only suspicious ones are asked to prove it.">
            <Switch checked={security.spam} label="Spam check" onChange={(spam) => patchSecurity({ spam })} />
          </Row>
          <Row label="One submission a minute per device" hint="Stops a script hammering the form">
            <Switch
              checked={security.rateLimit}
              label="One submission a minute per device"
              onChange={(rateLimit) => patchSecurity({ rateLimit })}
            />
          </Row>
          <Row label="Require email" hint="No anonymous responses">
            <Switch
              checked={security.requireEmail}
              label="Require email"
              onChange={(requireEmail) => patchSecurity({ requireEmail })}
            />
          </Row>
          {security.requireEmail && !hasEmailQuestion && (
            <div className="lf-note" style={{ marginTop: 12 }}>
              <TriangleAlert size={16} strokeWidth={1.8} aria-hidden />
              <span>This form has no email question yet, so nobody could submit it. Add one under Build.</span>
            </div>
          )}
          <Row
            label="Let AI agents fill it in"
            hint="Someone's AI assistant can read the questions and send answers for them, without a browser. Their responses are labelled, limited and checked for spam."
          >
            <Switch
              checked={form.agents}
              label="Let AI agents fill it in"
              onChange={async (on) => {
                await tracked(setAgents({ formId, on }));
                toast(on ? "AI agents can fill it in" : "AI agents can no longer fill it in");
              }}
            />
          </Row>
          {form.agents && (
            <Field label="Address for AI agents" help="Agents read the questions here and send answers to it. Password, payment and quiz forms can't be filled in this way.">
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <Input
                  readOnly
                  aria-label="Address for AI agents"
                  value={agentAddress}
                  wrapStyle={{ flex: 1 }}
                  onFocus={(e) => e.currentTarget.select()}
                />
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={async () => {
                    await navigator.clipboard.writeText(agentAddress);
                    toast("Copied", { detail: "The address for AI agents" });
                  }}
                >
                  Copy
                </Button>
              </div>
            </Field>
          )}
        </Card>
      )}

      {section === "submission" && (
        <Card title="After submitting">
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <Field label="Thank-you headline">
              <DraftPill
                size="md"
                value={form.thanks?.title ?? "Thank you"}
                wrapStyle={{ maxWidth: 420 }}
                onCommit={(title) => patchThanks({ title })}
              />
            </Field>
            <Field
              label="Message"
              help={
                pipeGate.locked
                  ? `Quoting an answer with {{key}}, as in “Thanks {{name}}”, is part of ${pipeGate.name}.`
                  : "Quote an answer or a calculation by its key: “Thanks {{name}}, your total is {{total}}.”"
              }
            >
              <DraftArea
                rows={2}
                value={form.thanks?.message ?? ""}
                placeholder="Your answers are in. We will be in touch."
                onCommit={(message) => patchThanks({ message })}
              />
            </Field>
            <Field label="Button label" help="Leave it blank for no button.">
              <DraftPill
                size="md"
                value={form.thanks?.buttonLabel ?? ""}
                placeholder="Visit our website"
                wrapStyle={{ maxWidth: 320 }}
                onCommit={(buttonLabel) => patchThanks({ buttonLabel })}
              />
            </Field>
            <Field label="Button link">
              <DraftPill
                size="md"
                value={form.thanks?.buttonUrl ?? ""}
                placeholder="https://studionine.co"
                wrapStyle={{ maxWidth: 420 }}
                onCommit={(buttonUrl) => patchThanks({ buttonUrl })}
              />
            </Field>
            <Field
              label="Redirect URL"
              help="Sends people straight here after they submit, instead of the thank-you screen. Keys fill in: https://acme.com/thanks?name={{name}}"
            >
              <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <DraftPill
                  size="md"
                  value={form.thanks?.redirect ?? ""}
                  placeholder="https://studionine.co/thanks"
                  wrapStyle={{ maxWidth: 420, flex: 1 }}
                  onCommit={(redirect) =>
                    redirect && redirectGate.locked ? openUpgrade({ feature: "forms.redirect" }) : patchThanks({ redirect })
                  }
                />
                {redirectGate.locked && <ProChip feature="forms.redirect" onClick={() => openUpgrade({ feature: "forms.redirect" })} />}
              </span>
            </Field>
          </div>
        </Card>
      )}

      {section === "ai" && (
        <Card
          title="Livoform AI on your form"
          lede="People answering can ask what a question means or what happens after they send it. It answers from your form's own words, never answers for them, and is off until you turn it on. Each question uses one of your AI responses."
        >
          <Row label="Let people ask Livoform AI" hint="A button on the live form, in the corner.">
            <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {helperGate.locked && <ProChip feature="forms.helper" onClick={() => openUpgrade({ feature: "forms.helper" })} />}
              <Switch
                checked={!!form.helper}
                label="Let people ask Livoform AI"
                onChange={(on) =>
                  on && helperGate.locked ? openUpgrade({ feature: "forms.helper" }) : void tracked(setHelper({ formId, on }))
                }
              />
            </span>
          </Row>
        </Card>
      )}
      {section === "ai" && <AiReplySection formId={formId} form={form} />}

      {section === "quiz" && <QuizSection formId={formId} form={form} />}

      {section === "connections" && <ConnectionsSection formId={formId} features={form.ownerPlan?.features} />}

      {section === "payments" && <PaymentsSection formId={formId} features={form.ownerPlan?.features} />}

      {section === "emails" && (
        <section className="lf-panel" data-pad="none">
          <div style={{ padding: "22px 24px 8px" }}>
            <h3 style={{ margin: 0 }}>Email log</h3>
            <p className="lf-panel-lede" style={{ margin: "6px 0 0" }}>
              Everything Livoform sent on your behalf for this form, newest first.
            </p>
          </div>
          {(log ?? []).length === 0 ? (
            <p style={{ padding: "8px 24px 24px", fontSize: 14, color: "var(--color-text-tertiary)" }}>
              Nothing sent yet.
            </p>
          ) : (
            <div className="lf-rows" style={{ marginTop: 10 }}>
              {(log ?? []).map((e) => (
                <div key={e._id} className="lf-row" data-static="true">
                  <span className="lf-row-main">
                    <span className="lf-row-title">{e.subject}</span>
                    <span className="lf-row-meta">
                      {e.kind} · to {e.to} · {fullTime(e.at)}
                      {(e.state === "failed" || e.state === "skipped") && e.detail ? ` · ${e.detail}` : ""}
                    </span>
                  </span>
                  <span className="lf-row-side">
                    <span
                      className="lf-chip"
                      style={{
                        background:
                          e.state === "sent" ? "var(--green-100)" : e.state === "skipped" ? "var(--yellow-100)" : "var(--red-100)",
                      }}
                    >
                      {e.state === "sent" ? "Sent" : e.state === "skipped" ? "Skipped" : "Failed"}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="lf-panel lf-danger">
        <div style={{ flex: 1, minWidth: 240 }}>
          <div style={{ fontSize: 15.5, fontWeight: 500 }}>Delete this form</div>
          <div className="lf-proprow-hint" style={{ fontSize: 14, marginTop: 4 }}>
            It moves to the Deleted tab with its responses for 60 days, then goes for good.
          </div>
        </div>
        <Button
          variant="destructive"
          iconLeft={<Trash2 size={16} strokeWidth={1.8} aria-hidden />}
          onClick={() => setTrash(true)}
          data-ask-spot="form.delete"
        >
          Delete form
        </Button>
      </section>

      {closing && (
        <CloseFormDialog
          formId={formId}
          status={closing === "reopen" ? "closed" : "published"}
          onClose={() => setClosingOpen(null)}
        />
      )}

      {trash && (
        <Modal
          title={`Delete ${form.title}?`}
          description="It moves to Deleted with its responses, and is removed for good after 60 days. You can restore it any time before then."
          onClose={() => setTrash(false)}
          width={460}
          footer={
            <>
              <Button variant="secondary" onClick={() => setTrash(false)}>
                Cancel
              </Button>
              <Button
                iconLeft={<Trash2 size={16} strokeWidth={1.8} aria-hidden />}
                onClick={async () => {
                  await tracked(softDelete({ formId }));
                  toast("Moved to Deleted", { detail: "Restore it from the Deleted tab within 60 days" });
                  router.push("/app/forms");
                }}
              >
                Move to Deleted
              </Button>
            </>
          }
        >
          {null}
        </Modal>
      )}
      </div>
    </div>
  );
}
