"use client";

import { useEffect, useState } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import { Check, Copy, CreditCard, ExternalLink, KeyRound, Link2, Power, RefreshCw, RotateCcw, Send, Trash2, Unplug } from "lucide-react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { Badge, Button, Field, Input, Modal, Select, Switch } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";
import { useContextMenu } from "@/components/ui/ContextMenu";
import { copyWithToast } from "@/lib/clipboard";
import { ProChip } from "@/components/plan/UpgradeSheet";
import { openUpgrade, upgradeOnPlanError, useGate } from "@/components/plan/usePlan";
import { Row, errorText } from "../settings/bits";
import { fullTime } from "../bits";
import { BrandLogo, StripeWordmark, type Brand } from "@/components/brand/BrandLogo";

type Kind = "webhook" | "slack" | "discord" | "teams" | "sheets";
type AppKind = "gsheets" | "notion" | "airtable" | "hubspot";
const APP_KINDS: AppKind[] = ["gsheets", "notion", "airtable", "hubspot"];
const APP_BRAND: Record<AppKind, Brand> = { gsheets: "sheets", notion: "notion", airtable: "airtable", hubspot: "hubspot" };
const APP_HINT: Record<AppKind, string> = {
  gsheets: "A spreadsheet Livoform makes in your Google Drive, with a row for each response, kept up to date.",
  notion: "A database in a Notion page you pick, with a page for each response.",
  airtable: "A table in an Airtable base you pick, with a record for each response.",
  hubspot: "Each person who leaves an email becomes a HubSpot contact, or updates theirs.",
};

const KINDS: { kind: Kind; label: string; icon: React.ReactNode; hint: string; feature: "connect.webhooks" | "connect.slack" | "connect.sheets" }[] = [
  {
    kind: "webhook",
    label: "Webhook",
    icon: <BrandLogo brand="webhook" />,
    hint: "Every new response, as JSON, to an address of yours, such as your own code or an automation tool.",
    feature: "connect.webhooks",
  },
  {
    kind: "slack",
    label: "Slack",
    icon: <BrandLogo brand="slack" />,
    hint: "A short message in a channel for each new response.",
    feature: "connect.slack",
  },
  {
    kind: "discord",
    label: "Discord",
    icon: <BrandLogo brand="discord" />,
    hint: "A message in a Discord channel for each new response.",
    feature: "connect.slack",
  },
  {
    kind: "teams",
    label: "Microsoft Teams",
    icon: <BrandLogo brand="teams" />,
    hint: "A card in a Teams channel for each new response.",
    feature: "connect.slack",
  },
  {
    kind: "sheets",
    label: "Google Sheets, by link",
    icon: <BrandLogo brand="sheets" />,
    hint: "A sheet you make reads your responses from a private link. Nothing to sign in to.",
    feature: "connect.sheets",
  },
];

function useCopy() {
  const toast = useToast();
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      window.setTimeout(() => setCopied(null), 1500);
    } catch {
      toast("Copy that by hand. The browser blocked it");
    }
  };
  return { copied, copy };
}

function CopyLine({ text }: { text: string }) {
  const { copied, copy } = useCopy();
  return (
    <button type="button" className="lf-dns-cell lf-copyline" onClick={() => copy(text)} title="Copy">
      <span>{text}</span>
      {copied === text ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
    </button>
  );
}

const EVENT_LABEL: Record<string, string> = {
  "response.created": "New",
  "response.updated": "Changed",
  "response.paid": "Paid",
  "response.deleted": "Deleted",
};

/** What each kind's add dialog says: three steps, the app's own page, and the full guide in the help centre. */
const ADDING: Record<
  Exclude<Kind, "sheets">,
  { title: string; description: string; steps: string[]; open?: { label: string; href: string }; guide: string; placeholder: string; name: string }
> = {
  webhook: {
    title: "Add a webhook",
    description: "Every new response is sent, as JSON, to an address you paste here.",
    steps: [
      "Get an https address that takes a POST, from your own code or from an automation tool's webhook trigger.",
      "Copy the address it gives you.",
      "Paste it below and connect, then choose Send a test so the other end sees a sample response.",
    ],
    guide: "webhooks",
    placeholder: "https://example.com/livoform-hook",
    name: "Add to CRM",
  },
  slack: {
    title: "Post to Slack",
    description: "Each new response posts a short message in the channel you pick.",
    steps: [
      "On Slack's apps page, choose Create New App → From scratch, then switch on Incoming Webhooks.",
      "Choose Add New Webhook to Workspace, pick the channel and choose Allow.",
      "Copy the Webhook URL (it starts https://hooks.slack.com) and paste it below.",
    ],
    open: { label: "Open Slack's apps page", href: "https://api.slack.com/apps" },
    guide: "slack",
    placeholder: "https://hooks.slack.com/services/…",
    name: "#new-leads",
  },
  discord: {
    title: "Post to Discord",
    description: "Each new response posts a message in the channel you pick.",
    steps: [
      "In Discord, open the channel's settings (the gear) → Integrations → Webhooks.",
      "Choose New Webhook, name it Livoform, then Copy Webhook URL.",
      "Paste it below (it starts https://discord.com/api/webhooks).",
    ],
    guide: "discord",
    placeholder: "https://discord.com/api/webhooks/…",
    name: "#signups",
  },
  teams: {
    title: "Post to Microsoft Teams",
    description: "Each new response posts a card in the channel you pick.",
    steps: [
      "In Teams, open the channel's ••• menu → Workflows.",
      "Pick “Post to a channel when a webhook request is received”, check the team and channel, and add it.",
      "Copy the address it shows at the end and paste it below.",
    ],
    guide: "microsoft-teams",
    placeholder: "https://….logic.azure.com/workflows/…",
    name: "Sales channel",
  },
};

const SCRIPT = (feed: string) => `function refreshLivoform() {
  var res = UrlFetchApp.fetch("${feed}.json");
  var data = JSON.parse(res.getContentText());
  var sheet = SpreadsheetApp.getActiveSheet();
  sheet.clearContents();
  var rows = [data.columns].concat(data.rows);
  sheet.getRange(1, 1, rows.length, data.columns.length).setValues(rows);
}`;

/** The form's Settings → Connections. */
export function ConnectionsSection({
  formId,
  features,
}: {
  formId: Id<"forms">;
  features?: Record<string, boolean> | null;
}) {
  const toast = useToast();
  const rows = useQuery(api.connections.forForm, { formId });
  const add = useMutation(api.connections.add);
  const setEnabled = useMutation(api.connections.setEnabled);
  const remove = useMutation(api.connections.remove);
  const rotate = useMutation(api.connections.rotateToken);
  const rotateSecret = useMutation(api.connections.rotateSecret);
  const setEvents = useMutation(api.connections.setEvents);
  const replay = useMutation(api.connections.replay);
  const test = useAction(api.connections.test);
  const hooks = useGate("connect.webhooks", features);
  const slack = useGate("connect.slack", features);
  const sheets = useGate("connect.sheets", features);
  const gates = { webhook: hooks, slack, discord: slack, teams: slack, sheets };

  const [adding, setAdding] = useState<Kind | null>(null);
  const [url, setUrl] = useState("");
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [script, setScript] = useState<string | null>(null);
  // Apps over OAuth: which Livoform is set up for, and the person's accounts.
  const apps = useQuery(api.integrations.available, {});
  const begin = useMutation(api.integrations.begin);
  const setupApp = useAction(api.integrations.setup);
  const loadPlaces = useAction(api.integrations.places);
  const [app, setApp] = useState<{ kind: AppKind; provider: string; label: string; accountId: string; places: { id: string; name: string }[] | null; place: string } | null>(null);
  const appsGate = useGate("connect.apps", features);
  const menu = useContextMenu();

  type Conn = NonNullable<typeof rows>[number];

  async function sendTest(c: Conn) {
    setBusy(c._id);
    try {
      const r = await test({ connectionId: c._id });
      if (r.ok) toast("Test delivered");
      else toast("The test did not arrive", { detail: r.detail ?? `Answered ${r.status}`, tone: "error" });
    } catch (e) {
      toast(errorText(e, "The test did not go out."));
    } finally {
      setBusy(null);
    }
  }

  async function removeConnection(c: Conn, name: string) {
    await remove({ connectionId: c._id });
    toast(`${name} removed`);
  }

  const newSecret = async (c: Conn) => setSecret(await rotateSecret({ connectionId: c._id }));

  async function newFeedLink(c: Conn) {
    await rotate({ connectionId: c._id });
    toast("New link made", { detail: "The old one no longer works. Update your sheet." });
  }

  const connectionMenu = (c: Conn, name: string) =>
    menu(
      () => [
        {
          label: c.enabled ? "Turn off" : "Turn on",
          icon: <Power size={16} aria-hidden />,
          onSelect: () => void setEnabled({ connectionId: c._id, enabled: !c.enabled }),
        },
        c.kind !== "sheets" &&
          !c.place && {
            label: "Send a test",
            icon: <Send size={16} aria-hidden />,
            disabled: busy === c._id,
            onSelect: () => void sendTest(c),
          },
        c.place?.url && {
          label: `Open ${c.place.name}`,
          icon: <ExternalLink size={16} aria-hidden />,
          onSelect: () => window.open(c.place!.url!, "_blank", "noopener"),
        },
        c.url && {
          label: "Copy address",
          icon: <Copy size={16} aria-hidden />,
          divide: true,
          onSelect: () => copyWithToast(c.url!, "Address copied", toast),
        },
        c.feed && {
          label: "Copy sheet formula",
          icon: <Copy size={16} aria-hidden />,
          divide: true,
          onSelect: () => copyWithToast(`=IMPORTDATA("${c.feed}")`, "Formula copied", toast),
        },
        c.feed && { label: "Make a new link", icon: <RefreshCw size={16} aria-hidden />, onSelect: () => void newFeedLink(c) },
        c.kind === "webhook" &&
          !c.place && { label: "New secret", icon: <KeyRound size={16} aria-hidden />, onSelect: () => void newSecret(c) },
        {
          label: "Remove",
          icon: <Trash2 size={16} aria-hidden />,
          tone: "danger",
          divide: true,
          onSelect: () => void removeConnection(c, name),
        },
      ],
      { label: `Actions for ${c.label ?? name}`, title: c.label ?? name },
    );

  /**
   * Signing in to an app happens in a new tab, so this page and anything on
   * it stay as they are. The tab lands on a page that says it worked and
   * closes itself; this page sees the new account arrive and carries on.
   */
  const [waiting, setWaiting] = useState<{ kind: AppKind; provider: string; known: string[] } | null>(null);
  async function signIn(kind: AppKind, provider: string) {
    // Opened before anything is awaited, so the browser counts it as the click's own tab.
    const tab = window.open("", "_blank");
    try {
      const to = await begin({ provider, returnTo: "/app/connected" });
      setWaiting({ kind, provider, known: (apps?.accounts ?? []).filter((a) => a.provider === provider).map((a) => a.id) });
      if (tab) {
        tab.location.href = to;
        toast(`Finish signing in on the new tab`, { detail: "This page carries on by itself once you have." });
      } else window.location.assign(to);
    } catch (e) {
      tab?.close();
      toast(errorText(e, "That could not start."));
    }
  }
  const arrived = waiting ? apps?.accounts.find((a) => a.provider === waiting.provider && !waiting.known.includes(a.id)) : undefined;
  useEffect(() => {
    if (!waiting || !arrived) return;
    // After this render, so the setup dialog opens from a settled page.
    const t = window.setTimeout(() => {
      setWaiting(null);
      void startApp(waiting.kind, arrived.id);
    }, 0);
    return () => window.clearTimeout(t);
    // startApp reads the newest accounts itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arrived?.id, waiting]);

  async function startApp(kind: AppKind, accountId?: string) {
    const p = apps?.providers.find((x) => x.kind === kind);
    if (!p) return;
    const gate = kind === "gsheets" ? sheets : appsGate;
    if (gate.locked) {
      openUpgrade({ feature: kind === "gsheets" ? "connect.sheets" : "connect.apps" });
      return;
    }
    const account = apps!.accounts.find((a) => (accountId ? a.id === accountId : a.provider === p.id));
    if (!account) {
      await signIn(kind, p.id);
      return;
    }
    setApp({ kind, provider: p.id, label: p.label, accountId: account.id, places: null, place: "" });
    if (kind === "notion" || kind === "airtable") {
      try {
        const places = await loadPlaces({ accountId: account.id as never });
        setApp((cur) => (cur && cur.accountId === account.id ? { ...cur, places, place: places[0]?.id ?? "" } : cur));
      } catch (e) {
        toast(errorText(e, "That account did not answer."));
      }
    }
  }

  const start = (kind: Kind) => {
    if (gates[kind].locked) {
      openUpgrade({ feature: KINDS.find((k) => k.kind === kind)!.feature });
      return;
    }
    if (kind === "sheets") {
      void create("sheets");
      return;
    }
    setUrl("");
    setLabel("");
    setAdding(kind);
  };

  async function create(kind: Kind) {
    setBusy("add");
    try {
      const r = await add({ formId, kind, url: kind === "sheets" ? undefined : url, label: label || undefined });
      setAdding(null);
      if (r.secret) setSecret(r.secret);
      else toast(kind === "sheets" ? "Sheets link made" : "Connected");
    } catch (e) {
      if (!upgradeOnPlanError(e)) toast(errorText(e, "That did not connect."));
    } finally {
      setBusy(null);
    }
  }

  const hasSheet = rows?.some((r) => r.kind === "sheets");
  // What this form already sends to the app being set up, so the dialog leads with it.
  const already = app ? ((rows ?? []).find((c) => c.kind === app.kind && c.place)?.place ?? null) : null;
  const thing = app?.kind === "gsheets" ? "spreadsheet" : app?.kind === "notion" ? "database" : app?.kind === "airtable" ? "table" : "account";

  return (
    <section className="lf-panel" data-ask-spot="form.connections">
      <h3 style={{ margin: "0 0 6px" }}>Connections</h3>
      <p className="lf-panel-lede">Send each new response somewhere else the moment it arrives.</p>

      <div className="lf-connect-kinds">
        {KINDS.filter((k) => k.kind !== "sheets" || !hasSheet).map((k) => (
          <button key={k.kind} type="button" className="lf-connect-kind" onClick={() => start(k.kind)}>
            <span className="lf-connect-icon">{k.icon}</span>
            <span style={{ flex: 1, minWidth: 0, textAlign: "left" }}>
              <span style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 500 }}>
                {k.label}
                {gates[k.kind].locked && <ProChip feature={k.feature} />}
              </span>
              <span className="lf-proprow-hint">{k.hint}</span>
            </span>
          </button>
        ))}
      </div>

      {(apps?.providers.length ?? 0) > 0 && (
        <div className="lf-connect-kinds" style={{ marginTop: 10 }}>
          {APP_KINDS.filter((k) => apps!.providers.some((p) => p.kind === k)).map((k) => {
            const p = apps!.providers.find((x) => x.kind === k)!;
            const locked = (k === "gsheets" ? sheets : appsGate).locked;
            const account = apps!.accounts.find((a) => a.provider === p.id);
            return (
              <button key={k} type="button" className="lf-connect-kind" onClick={() => void startApp(k)}>
                <span className="lf-connect-icon"><BrandLogo brand={APP_BRAND[k]} /></span>
                <span style={{ flex: 1, minWidth: 0, textAlign: "left" }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 500 }}>
                    {p.label}
                    {locked && <ProChip feature={k === "gsheets" ? "connect.sheets" : "connect.apps"} />}
                  </span>
                  <span className="lf-proprow-hint">
                    {APP_HINT[k]} {account ? `Connected as ${account.label}.` : "You sign in to it once."}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      {(rows ?? []).map((c) => {
        const meta =
          KINDS.find((k) => k.kind === c.kind) ??
          ({ kind: c.kind, label: apps?.providers.find((p) => p.kind === c.kind)?.label ?? "App", icon: c.kind in APP_BRAND ? <BrandLogo brand={APP_BRAND[c.kind as AppKind]} /> : <Link2 size={17} strokeWidth={1.8} aria-hidden />, hint: "", feature: "connect.sheets" } as (typeof KINDS)[number]);
        return (
          <div key={c._id} className="lf-domainrow">
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }} {...connectionMenu(c, meta.label)}>
              <span className="lf-connect-icon">{meta.icon}</span>
              <strong style={{ fontWeight: 500 }}>{c.label ?? meta.label}</strong>
              {c.madeBy && <Badge tone="neutral">Added by {c.madeBy}</Badge>}
              {c.last ? (
                c.last.ok ? (
                  <Badge tone="success">Delivered</Badge>
                ) : (
                  <Badge tone="error">Last one failed</Badge>
                )
              ) : c.kind !== "sheets" ? (
                <Badge tone="neutral">Nothing sent yet</Badge>
              ) : null}
              <span style={{ flex: 1 }} />
              <Switch
                checked={c.enabled}
                label={c.enabled ? "On" : "Off"}
                onChange={(enabled) => void setEnabled({ connectionId: c._id, enabled })}
              />
              {c.kind !== "sheets" && !c.place && (
                <Button
                  variant="ghost"
                  size="sm"
                  iconLeft={<Send size={15} strokeWidth={1.8} aria-hidden />}
                  disabled={busy === c._id}
                  onClick={() => sendTest(c)}
                >
                  {busy === c._id ? "Sending…" : "Send a test"}
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                iconLeft={<Trash2 size={15} strokeWidth={1.8} aria-hidden />}
                onClick={() => removeConnection(c, meta.label)}
              >
                Remove
              </Button>
            </div>

            {c.url && <p className="lf-proprow-hint lf-connect-url">{c.url}</p>}
            {c.place && (
              <p className="lf-proprow-hint" style={{ margin: "6px 0 0" }}>
                Into{" "}
                {c.place.url ? (
                  <a href={c.place.url} target="_blank" rel="noreferrer" className="lf-linkbtn">
                    {c.place.name}
                  </a>
                ) : (
                  c.place.name
                )}
                . Changed responses update what they became there.
              </p>
            )}

            {c.kind !== "sheets" && !c.place && (
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
                <span className="lf-proprow-hint" style={{ margin: 0 }}>
                  Sends:
                </span>
                {Object.keys(EVENT_LABEL)
                  .filter((e) => c.kind === "webhook" || e !== "response.deleted")
                  .map((e) => {
                    const on = c.events.includes(e);
                    return (
                      <button
                        key={e}
                        type="button"
                        className="lf-filter"
                        aria-pressed={on}
                        onClick={async () => {
                          try {
                            await setEvents({ connectionId: c._id, events: on ? c.events.filter((x) => x !== e) : [...c.events, e] });
                          } catch (err) {
                            toast(errorText(err, "That did not change."));
                          }
                        }}
                      >
                        {EVENT_LABEL[e]}
                      </button>
                    );
                  })}
                {c.kind === "webhook" && (
                  <Button
                    variant="ghost"
                    size="sm"
                    iconLeft={<KeyRound size={15} strokeWidth={1.8} aria-hidden />}
                    onClick={() => newSecret(c)}
                  >
                    New secret
                  </Button>
                )}
              </div>
            )}

            {c.feed && (
              <div className="lf-connect-sheet">
                <p className="lf-proprow-hint" style={{ margin: "10px 0 8px" }}>
                  In any cell of a Google Sheet, type this. The sheet refreshes it about once an hour:
                </p>
                <CopyLine text={`=IMPORTDATA("${c.feed}")`} />
                <p className="lf-proprow-hint" style={{ margin: "12px 0 0" }}>
                  Want it every few minutes?{" "}
                  <button type="button" className="lf-linkbtn" onClick={() => setScript(c.feed)}>
                    Use the Apps Script instead
                  </button>
                  . Anyone with the link can read the responses, so keep it private.{" "}
                  <button
                    type="button"
                    className="lf-linkbtn"
                    onClick={() => newFeedLink(c)}
                  >
                    make a new link
                  </button>{" "}
                  if it got out.
                </p>
              </div>
            )}

            {c.recent.length > 0 && (
              <details className="lf-connect-log">
                <summary>Recent deliveries</summary>
                {c.recent.map((d, i) => (
                  <div key={i} className="lf-connect-logrow">
                    <span className="lf-chip" style={{ background: d.ok ? "var(--green-100)" : "var(--red-100)" }}>
                      {d.status || "-"}
                    </span>
                    <span>{fullTime(d.at)}</span>
                    {d.event && <span className="lf-proprow-hint">{EVENT_LABEL[d.event] ?? d.event}</span>}
                    {d.attempt > 1 && <span className="lf-proprow-hint">try {d.attempt}</span>}
                    {d.detail && <span className="lf-proprow-hint lf-connect-detail">{d.detail}</span>}
                    {d.canReplay && (
                      <Button
                        variant="ghost"
                        size="sm"
                        iconLeft={<RotateCcw size={14} strokeWidth={1.8} aria-hidden />}
                        onClick={async () => {
                          try {
                            await replay({ deliveryId: d.id });
                            toast("Sending it again");
                          } catch (err) {
                            toast(errorText(err, "That could not be sent again."));
                          }
                        }}
                      >
                        Send again
                      </Button>
                    )}
                  </div>
                ))}
              </details>
            )}
          </div>
        );
      })}

      <p className="lf-proprow-hint" style={{ margin: "14px 0 0" }}>
        A delivery that fails is tried again after a minute, then after ten. Webhooks are signed. Here is{" "}
        <a href="/api-docs#webhooks" target="_blank" className="lf-linkbtn">
          how to check the signature
        </a>
        .
      </p>

      {adding && (
        <Modal
          title={ADDING[adding as Exclude<Kind, "sheets">].title}
          description={ADDING[adding as Exclude<Kind, "sheets">].description}
          icon={<BrandLogo brand={adding as Brand} size={26} />}
          onClose={() => setAdding(null)}
          width={520}
          footer={
            <>
              <Button variant="secondary" onClick={() => setAdding(null)}>
                Cancel
              </Button>
              <Button disabled={!url.trim() || busy === "add"} onClick={() => void create(adding)}>
                {busy === "add" ? "Connecting…" : "Connect"}
              </Button>
            </>
          }
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <ol className="lf-connect-steps">
              {ADDING[adding as Exclude<Kind, "sheets">].steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <p className="lf-connect-links">
              {ADDING[adding as Exclude<Kind, "sheets">].open && (
                <a href={ADDING[adding as Exclude<Kind, "sheets">].open!.href} target="_blank" rel="noreferrer" className="lf-linkbtn">
                  {ADDING[adding as Exclude<Kind, "sheets">].open!.label}
                  <ExternalLink size={13} strokeWidth={1.8} aria-hidden />
                </a>
              )}
              <a href={`/help/${ADDING[adding as Exclude<Kind, "sheets">].guide}`} target="_blank" rel="noreferrer" className="lf-linkbtn">
                Full step-by-step guide
                <ExternalLink size={13} strokeWidth={1.8} aria-hidden />
              </a>
            </p>
            <Field label="Address">
              <Input
                value={url}
                autoFocus
                placeholder={ADDING[adding as Exclude<Kind, "sheets">].placeholder}
                onChange={(e) => setUrl(e.target.value)}
                icon={<Link2 size={17} strokeWidth={1.8} aria-hidden />}
              />
            </Field>
            <Field label="Name" help="Only you see this.">
              <Input
                value={label}
                placeholder={ADDING[adding as Exclude<Kind, "sheets">].name}
                onChange={(e) => setLabel(e.target.value)}
              />
            </Field>
          </div>
        </Modal>
      )}

      {app && (
        <Modal
          title={`Send responses to ${app.label}`}
          description={APP_HINT[app.kind]}
          icon={<BrandLogo brand={APP_BRAND[app.kind]} size={26} />}
          onClose={() => setApp(null)}
          width={520}
          footer={
            <>
              <Button variant="secondary" onClick={() => setApp(null)}>
                Cancel
              </Button>
              {already?.url && (
                <a href={already.url} target="_blank" rel="noreferrer" className="ui-btn" data-variant="primary" data-size="md">
                  <ExternalLink size={16} strokeWidth={1.8} aria-hidden /> Open the {thing}
                </a>
              )}
              <Button
                variant={already ? "secondary" : "primary"}
                disabled={busy === "app" || ((app.kind === "notion" || app.kind === "airtable") && !app.place)}
                onClick={async () => {
                  setBusy("app");
                  try {
                    const made = await setupApp({ formId, accountId: app.accountId as never, place: app.place || undefined });
                    setApp(null);
                    toast(`Connected to ${app.label}`, { detail: `New responses go into ${made.name}.` });
                  } catch (e) {
                    if (!upgradeOnPlanError(e)) toast(errorText(e, "That did not connect."));
                  } finally {
                    setBusy(null);
                  }
                }}
              >
                {busy === "app"
                  ? "Setting it up…"
                  : already && app.kind !== "hubspot"
                    ? "Make a new one"
                    : app.kind === "gsheets"
                      ? "Make the spreadsheet"
                      : app.kind === "hubspot"
                        ? "Connect"
                        : "Make it"}
              </Button>
            </>
          }
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {already && (
              <div className="lf-domainrow">
                <p style={{ margin: 0, fontSize: 14 }}>
                  This form already sends responses to{" "}
                  {already.url ? (
                    <a href={already.url} target="_blank" rel="noreferrer" className="lf-linkbtn">
                      {already.name}
                    </a>
                  ) : (
                    <strong>{already.name}</strong>
                  )}
                  .
                </p>
                {app.kind !== "hubspot" && (
                  <p className="lf-proprow-hint" style={{ margin: "4px 0 0" }}>
                    New responses keep going there. A new one starts another {thing}, which gets new responses too.
                  </p>
                )}
              </div>
            )}
            <p className="lf-proprow-hint" style={{ margin: 0 }}>
              Signed in as {apps?.accounts.find((a) => a.id === app.accountId)?.label}.{" "}
              <button
                type="button"
                className="lf-linkbtn"
                onClick={() => {
                  const kind = app.kind;
                  setApp(null);
                  void signIn(kind, app.provider);
                }}
              >
                Use another account
              </button>
            </p>
            {(app.kind === "notion" || app.kind === "airtable") && (
              <Field
                label={app.kind === "notion" ? "The page to make the database in" : "The base to make the table in"}
                help={app.kind === "notion" ? "Only pages you shared with Livoform when you connected are listed." : undefined}
              >
                {app.places === null ? (
                  <p className="lf-proprow-hint" style={{ margin: 0 }}>Looking…</p>
                ) : app.places.length ? (
                  <Select
                    ariaLabel="Where"
                    value={app.place}
                    options={app.places.map((x) => ({ value: x.id, label: x.name }))}
                    onChange={(place) => setApp({ ...app, place })}
                  />
                ) : (
                  <p className="lf-proprow-hint" style={{ margin: 0 }}>Nothing is shared with Livoform yet. Use another account, and pick a page or base to share.</p>
                )}
              </Field>
            )}
          </div>
        </Modal>
      )}

      {secret && (
        <Modal
          title="The webhook's secret"
          description="This signs every delivery. Copy it now. It is not shown again, and any earlier secret stops working."
          onClose={() => setSecret(null)}
          width={520}
          footer={<Button onClick={() => setSecret(null)}>Done</Button>}
        >
          <CopyLine text={secret} />
        </Modal>
      )}

      {script && (
        <Modal
          title="Refresh with Apps Script"
          description="In your sheet, open Extensions → Apps Script, paste this, and save. Then under Triggers, run refreshLivoform every 5 or 10 minutes."
          onClose={() => setScript(null)}
          width={620}
          footer={<Button onClick={() => setScript(null)}>Done</Button>}
        >
          <pre className="lf-codeblock">{SCRIPT(script)}</pre>
          <div style={{ marginTop: 10 }}>
            <CopyScript text={SCRIPT(script)} />
          </div>
        </Modal>
      )}
    </section>
  );
}

function CopyScript({ text }: { text: string }) {
  const { copied, copy } = useCopy();
  return (
    <Button
      variant="secondary"
      size="sm"
      iconLeft={copied ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
      onClick={() => copy(text)}
    >
      {copied ? "Copied" : "Copy the script"}
    </Button>
  );
}

/** The form's Settings → Payments. */
export function PaymentsSection({
  formId,
  features,
}: {
  formId: Id<"forms">;
  features?: Record<string, boolean> | null;
}) {
  const toast = useToast();
  const data = useQuery(api.payments.settings, { formId });
  const connect = useAction(api.payments.connect);
  const disconnect = useMutation(api.payments.disconnect);
  const save = useMutation(api.payments.setFormPayment);
  const setSecret = useAction(api.payments.setWebhookSecret);
  const gate = useGate("payments", features);
  const [key, setKey] = useState("");
  const [secret, setSecretText] = useState("");
  const [busy, setBusy] = useState(false);
  type Draft = {
    amount: string;
    currency: string;
    /** "" a fixed amount, "choose" pay what you want, or a calculation's name. */
    source: string;
    minimum: string;
    suggested: string;
    label: string;
    quantity: "one" | "question" | "checkout";
    blockId: string;
    max: string;
    promoCodes: boolean;
    tax: "" | "exclusive" | "inclusive";
  };
  const [draft, setDraft] = useState<Draft | null>(null);

  if (!data) return null;
  const p = data.payment;
  const decimals = (c: string) => (c === "jpy" ? 0 : 2);
  const major = (minor: number | undefined, c: string) => (minor !== undefined ? (minor / 10 ** decimals(c)).toFixed(decimals(c)) : "");
  const cur = p?.currency ?? "usd";
  const current: Draft = draft ?? {
    amount: major(p?.amount, cur),
    currency: cur,
    source: p?.choose ? "choose" : (p?.fromCalc ?? ""),
    minimum: major(p?.choose?.minimum, cur),
    suggested: major(p?.choose?.suggested, cur),
    label: p?.label ?? "",
    quantity: p?.quantity?.from ?? "one",
    blockId: (p?.quantity?.blockId as string | undefined) ?? "",
    max: String(p?.quantity?.max ?? 10),
    promoCodes: !!p?.promoCodes,
    tax: p?.tax ? (p.tax.inclusive ? "inclusive" : "exclusive") : "",
  };
  const patch = (x: Partial<Draft>) => setDraft({ ...current, ...x });
  const num = (x: string) => x.replace(/[^0-9.]/g, "");

  async function apply(enabled: boolean) {
    try {
      const choose = current.source === "choose";
      await save({
        formId,
        enabled,
        currency: current.currency,
        amount: current.source ? undefined : Number(current.amount) || undefined,
        fromCalc: current.source && !choose ? current.source : undefined,
        choose: choose
          ? { minimum: Number(current.minimum) || 0, ...(current.suggested ? { suggested: Number(current.suggested) } : {}) }
          : undefined,
        label: current.label || undefined,
        quantity: {
          from: current.quantity,
          ...(current.quantity === "question" && current.blockId ? { blockId: current.blockId as Id<"blocks"> } : {}),
          max: Number(current.max) || 10,
        },
        promoCodes: current.promoCodes,
        tax: current.tax ? { inclusive: current.tax === "inclusive" } : null,
      });
      setDraft(null);
      toast(enabled ? "Payment on" : "Payment off");
    } catch (e) {
      if (!upgradeOnPlanError(e)) toast(errorText(e, "That did not save."));
    }
  }

  return (
    <section className="lf-panel">
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <h3 style={{ margin: "0 0 6px", flex: 1 }}>Take a payment</h3>
        {gate.locked && <ProChip feature="payments" onClick={() => openUpgrade({ feature: "payments" })} />}
        <span style={{ marginBottom: 6 }}>
          <StripeWordmark height={26} />
        </span>
      </div>
      <p className="lf-panel-lede">
        People pay through your own Stripe account as they send the form, and their answers arrive once the payment has
        gone through. The money goes straight to you, and Livoform takes nothing.
      </p>

      {!data.account ? (
        data.mine ? (
          <div className="lf-domainrow">
            <p className="lf-proprow-hint" style={{ margin: "0 0 12px" }}>
              In Stripe, go to Developers → API keys → Create restricted key. Give it <strong>Write</strong> access to{" "}
              <strong>Checkout Sessions</strong>, and to <strong>Webhook Endpoints</strong> so payments are confirmed the moment
              they go through. Nothing else, then paste it here.
            </p>
            <div className="lf-domainadd">
              <Field label="Restricted key">
                <Input
                  value={key}
                  type="password"
                  autoComplete="off"
                  placeholder="rk_live_…"
                  onChange={(e) => setKey(e.target.value)}
                  icon={<CreditCard size={17} strokeWidth={1.8} aria-hidden />}
                />
              </Field>
              <Button
                disabled={!key.trim() || busy}
                onClick={gate.guard(async () => {
                  setBusy(true);
                  try {
                    const r = await connect({ key });
                    setKey("");
                    toast(r.name ? `Connected to ${r.name}` : "Stripe connected", {
                      detail: r.live ? undefined : "This is a test key, so no real money moves.",
                    });
                  } catch (e) {
                    if (!upgradeOnPlanError(e)) toast(errorText(e, "That key did not connect."));
                  } finally {
                    setBusy(false);
                  }
                })}
              >
                {busy ? "Checking…" : "Connect Stripe"}
              </Button>
            </div>
          </div>
        ) : (
          <p className="lf-proprow-hint">The form&rsquo;s owner needs to connect their Stripe account first.</p>
        )
      ) : (
        <>
          <div className="lf-domainrow">
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <CreditCard size={17} strokeWidth={1.8} aria-hidden />
              <strong style={{ fontWeight: 500 }}>{data.account.name ?? "Stripe"}</strong>
              <span className="lf-proprow-hint">key ending {data.account.last4}</span>
              <Badge tone={data.account.live ? "success" : "warning"}>{data.account.live ? "Live" : "Test mode"}</Badge>
              <span style={{ flex: 1 }} />
              {data.mine && (
                <Button
                  variant="ghost"
                  size="sm"
                  iconLeft={<Unplug size={15} strokeWidth={1.8} aria-hidden />}
                  onClick={async () => {
                    await disconnect({});
                    toast("Stripe disconnected", { detail: "Forms stop asking for payment." });
                  }}
                >
                  Disconnect
                </Button>
              )}
            </div>
            {data.webhook && !data.webhook.on && data.mine && (
              <div style={{ marginTop: 12 }}>
                <p className="lf-proprow-hint" style={{ margin: "0 0 8px" }}>
                  Payments are confirmed when people come back from Stripe, and checked every 20 minutes. To confirm them the
                  moment they go through, add a webhook in Stripe (Developers → Webhooks) for{" "}
                  <strong>checkout.session.completed</strong> and the other checkout.session events, sent to:
                </p>
                <CopyLine text={data.webhook.url} />
                <div className="lf-domainadd" style={{ marginTop: 8 }}>
                  <Field label="Its signing secret">
                    <Input value={secret} type="password" autoComplete="off" placeholder="whsec_…" onChange={(e) => setSecretText(e.target.value)} />
                  </Field>
                  <Button
                    variant="secondary"
                    disabled={!secret.trim()}
                    onClick={async () => {
                      try {
                        await setSecret({ secret });
                        setSecretText("");
                        toast("Webhook saved", { detail: "Payments are confirmed as they go through." });
                      } catch (e) {
                        toast(errorText(e, "That secret did not save."));
                      }
                    }}
                  >
                    Save
                  </Button>
                </div>
              </div>
            )}
            {data.webhook?.on && <p className="lf-proprow-hint" style={{ margin: "10px 0 0" }}>Payments are confirmed the moment they go through.</p>}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 16 }}>
            <Field label="Amount">
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <div style={{ minWidth: 200 }}>
                  <Select
                    ariaLabel="Where the amount comes from"
                    value={current.source}
                    onChange={(source) => patch({ source })}
                    options={[
                      { value: "", label: "A fixed amount" },
                      { value: "choose", label: "Pay what you want" },
                      ...data.calcNames.map((n) => ({ value: n, label: `The result of ${n}` })),
                    ]}
                  />
                </div>
                {!current.source && (
                  <div style={{ width: 150 }}>
                    <Input aria-label="Amount" value={current.amount} inputMode="decimal" placeholder="25.00" onChange={(e) => patch({ amount: num(e.target.value) })} />
                  </div>
                )}
                {current.source === "choose" && (
                  <>
                    <div style={{ width: 150 }}>
                      <Input aria-label="The least someone can pay" value={current.minimum} inputMode="decimal" placeholder="At least 5.00" onChange={(e) => patch({ minimum: num(e.target.value) })} />
                    </div>
                    <div style={{ width: 150 }}>
                      <Input aria-label="Suggested amount" value={current.suggested} inputMode="decimal" placeholder="Suggest 10.00" onChange={(e) => patch({ suggested: num(e.target.value) })} />
                    </div>
                  </>
                )}
                <div style={{ width: 120 }}>
                  <Select
                    ariaLabel="Currency"
                    value={current.currency}
                    onChange={(currency) => patch({ currency })}
                    options={data.currencies.map((c) => ({ value: c, label: c.toUpperCase() }))}
                  />
                </div>
              </div>
            </Field>
            <Field label="How many">
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <div style={{ minWidth: 220 }}>
                  <Select
                    ariaLabel="How many"
                    value={current.quantity}
                    onChange={(quantity) => patch({ quantity: quantity as Draft["quantity"] })}
                    options={[
                      { value: "one", label: "One" },
                      ...(data.numberQuestions.length ? [{ value: "question", label: "The answer to a number question" }] : []),
                      { value: "checkout", label: "Picked on the payment page" },
                    ]}
                  />
                </div>
                {current.quantity === "question" && (
                  <div style={{ minWidth: 220 }}>
                    <Select
                      ariaLabel="Which question"
                      placeholder="Pick a question"
                      value={current.blockId || null}
                      onChange={(blockId) => patch({ blockId })}
                      options={data.numberQuestions.map((q) => ({ value: q.id as string, label: q.title }))}
                    />
                  </div>
                )}
                {current.quantity !== "one" && (
                  <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14 }}>
                    at most
                    <span style={{ width: 90 }}>
                      <Input value={current.max} inputMode="numeric" onChange={(e) => patch({ max: e.target.value.replace(/[^0-9]/g, "") })} />
                    </span>
                  </label>
                )}
              </div>
            </Field>
            <Field label="What it is for" help="Shown on the Stripe page and the receipt. Leave it blank to use the form's name.">
              <Input value={current.label} placeholder="Workshop ticket" onChange={(e) => patch({ label: e.target.value })} />
            </Field>
            <Row label="Promotion codes" hint="People can enter a code you made in Stripe for a discount">
              <Switch checked={current.promoCodes} label="Promotion codes" onChange={(promoCodes) => patch({ promoCodes })} />
            </Row>
            <Field label="Tax" help="Stripe Tax works it out from the person's address. Set it up in Stripe first.">
              <div style={{ maxWidth: 320 }}>
                <Select
                  ariaLabel="Tax"
                  value={current.tax}
                  onChange={(tax) => patch({ tax: tax as Draft["tax"] })}
                  options={[
                    { value: "", label: "No tax added" },
                    { value: "exclusive", label: "Stripe Tax, added on top" },
                    { value: "inclusive", label: "Stripe Tax, already in the price" },
                  ]}
                />
              </div>
            </Field>
            <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              {p?.enabled ? (
                <>
                  <Badge tone="success">Taking payments</Badge>
                  {draft && <Button onClick={() => void apply(true)}>Save changes</Button>}
                  <Button variant="secondary" onClick={() => void apply(false)}>
                    Turn off
                  </Button>
                </>
              ) : (
                <Button onClick={gate.guard(() => void apply(true))}>Start taking payments</Button>
              )}
            </div>
          </div>
        </>
      )}
      <p className="lf-proprow-hint" style={{ margin: "16px 0 0" }}>
        Responses show what was paid, with any tax and discount, and exports gain a Payment column. Refunds are made in Stripe.
      </p>
    </section>
  );
}
