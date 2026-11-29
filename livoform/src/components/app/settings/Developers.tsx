"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { useConfirmed } from "@/components/app/Reauth";
import { Check, Copy, KeyRound, Trash2, Unplug } from "lucide-react";
import { api } from "../../../../convex/_generated/api";
import { SCOPES, SCOPE_TEXT, type Scope } from "../../../../convex/model/apiAuth";
import { Button, Checkbox, Field, Input, Modal, Select } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";
import { useContextMenu } from "@/components/ui/ContextMenu";
import { copyWithToast } from "@/lib/clipboard";
import { SITE_URL } from "@/lib/site";
import { relativeTime } from "../bits";
import { Panel, errorText } from "./bits";

/**
 * Settings → Developers, on every plan: API keys, connecting an AI assistant
 * over MCP, and the apps already connected.
 */

const MCP_URL = `${SITE_URL}/api/mcp`;
const STARTER: Scope[] = ["forms:read", "forms:write", "forms:publish", "responses:read"];

function CopyLine({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="lf-dns-cell lf-copyline"
      onClick={async () => {
        await navigator.clipboard.writeText(text).catch(() => {});
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1500);
      }}
    >
      <span style={{ whiteSpace: "pre-wrap", wordBreak: "break-all", textAlign: "left" }}>{text}</span>
      {copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
    </button>
  );
}

function KeysPanel() {
  const toast = useToast();
  const keys = useQuery(api.controls.apiKeys, {});
  const create = useConfirmed(useMutation(api.controls.createApiKey));
  const revoke = useMutation(api.controls.revokeApiKey);
  const [name, setName] = useState("");
  const [scopes, setScopes] = useState<Set<Scope>>(new Set(STARTER));
  const [fresh, setFresh] = useState<string | null>(null);
  const [expires, setExpires] = useState<"never" | "30" | "90" | "365">("90");
  const menu = useContextMenu();

  type Key = NonNullable<typeof keys>[number];

  async function revokeKey(k: Key) {
    await revoke({ keyId: k._id });
    toast("Key revoked", { detail: "Anything using it stops working now." });
  }

  const keyMenu = (k: Key) =>
    menu(
      () => [
        { label: "Copy key prefix", icon: <Copy size={16} aria-hidden />, onSelect: () => copyWithToast(k.prefix, "Key prefix copied", toast) },
        { label: "Revoke", icon: <Trash2 size={16} aria-hidden />, tone: "danger", divide: true, onSelect: () => revokeKey(k) },
      ],
      { label: `Actions for ${k.name}`, title: k.name },
    );

  return (
    <Panel
      title="API keys"
      spot="developers.keys"
      lede={
        <>
          For your own code, automation tools, and AI tools that take a key (Claude Code, Cursor). Each key does only what you tick.{" "}
          <Link href="/api-docs" className="lf-linkbtn" target="_blank">
            How the API works
          </Link>
        </>
      }
    >
      <Field label="Name" help="What it is for, so you know which to revoke.">
        <Input value={name} placeholder="Claude Code on my laptop" onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label="Expires" help="A key that stops working by itself does less harm if it leaks.">
        <Select
          value={expires}
          onChange={(v) => setExpires(v as typeof expires)}
          ariaLabel="When the key expires"
          options={[
            { value: "30", label: "In 30 days" },
            { value: "90", label: "In 90 days" },
            { value: "365", label: "In a year" },
            { value: "never", label: "Never" },
          ]}
        />
      </Field>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, margin: "14px 0" }}>
        {SCOPES.map((s) => (
          <Checkbox
            key={s}
            label={SCOPE_TEXT[s].label}
            description={SCOPE_TEXT[s].detail}
            checked={scopes.has(s)}
            onChange={(on) =>
              setScopes((p) => {
                const next = new Set(p);
                if (on) next.add(s);
                else next.delete(s);
                return next;
              })
            }
          />
        ))}
      </div>
      <Button
        iconLeft={<KeyRound size={16} strokeWidth={1.8} aria-hidden />}
        disabled={scopes.size === 0}
        onClick={async () => {
          try {
            setFresh(
              await create({ name, scopes: [...scopes], ...(expires === "never" ? {} : { expiresInDays: Number(expires) as 30 | 90 | 365 }) }),
            );
            setName("");
          } catch (e) {
            toast(errorText(e, "That key was not made."));
          }
        }}
      >
        Create key
      </Button>
      {(keys ?? []).length > 0 && (
        <div className="lf-rows" style={{ marginTop: 16 }}>
          {keys!.map((k) => (
            <div key={k._id} className="lf-row" data-static="true" {...keyMenu(k)}>
              <span className="lf-row-main">
                <span className="lf-row-title">{k.name}</span>
                <span className="lf-row-meta">
                  {k.prefix}… · {k.scopes.map((s) => SCOPE_TEXT[s].label.toLowerCase()).join(", ")} · made {relativeTime(k.createdAt)} ·{" "}
                  {k.lastUsedAt ? `last used ${relativeTime(k.lastUsedAt)}` : "never used"}
                  {k.expired ? " · expired" : k.expiresAt ? ` · expires ${new Date(k.expiresAt).toLocaleDateString()}` : ""}
                  {k.webhooks ? ` · ${k.webhooks === 1 ? "1 webhook" : `${k.webhooks} webhooks`}, removed with it` : ""}
                </span>
              </span>
              <span className="lf-row-side">
                <Button
                  variant="ghost"
                  size="sm"
                  iconLeft={<Trash2 size={15} strokeWidth={1.8} aria-hidden />}
                  onClick={() => revokeKey(k)}
                >
                  Revoke
                </Button>
              </span>
            </div>
          ))}
        </div>
      )}
      {fresh && (
        <Modal
          title="Your new API key"
          description="Copy it now. Livoform keeps only a fingerprint and cannot show it again."
          onClose={() => setFresh(null)}
          width={560}
          footer={<Button onClick={() => setFresh(null)}>Done</Button>}
        >
          <CopyLine text={fresh} />
        </Modal>
      )}
    </Panel>
  );
}

function McpPanel() {
  return (
    <Panel
      title="Use Livoform from an AI assistant"
      lede="Ask Claude, ChatGPT or Cursor to build a form, publish it, or tell you what people said. It works on every plan, and the assistant never deletes anything."
    >
      <Field label="Claude, ChatGPT and other apps" help="Add a custom connector with this address. You will be asked to sign in and choose what it may do.">
        <CopyLine text={MCP_URL} />
      </Field>
      <div style={{ height: 14 }} />
      <Field label="Claude Code" help="Make a key above, then run this in a terminal.">
        <CopyLine text={`claude mcp add --transport http livoform ${MCP_URL} --header "Authorization: Bearer YOUR_KEY"`} />
      </Field>
      <div style={{ height: 14 }} />
      <Field label="Cursor and others that read mcp.json" help="Make a key above and put it in place of YOUR_KEY.">
        <CopyLine text={JSON.stringify({ mcpServers: { livoform: { url: MCP_URL, headers: { Authorization: "Bearer YOUR_KEY" } } } }, null, 2)} />
      </Field>
    </Panel>
  );
}

function AppsPanel() {
  const toast = useToast();
  const apps = useQuery(api.oauth.connectedApps, {});
  const disconnect = useMutation(api.oauth.disconnect);
  const menu = useContextMenu();
  if (!apps?.length) return null;

  async function disconnectApp(a: NonNullable<typeof apps>[number]) {
    await disconnect({ clientId: a.clientId });
    toast(`${a.name} disconnected`);
  }

  return (
    <Panel title="Connected apps" lede="Apps you allowed to use your Livoform. Disconnecting one stops it at once.">
      <div className="lf-rows">
        {apps.map((a) => (
          <div
            key={a.clientId}
            className="lf-row"
            data-static="true"
            {...menu(
              () => [{ label: "Disconnect", icon: <Unplug size={16} aria-hidden />, tone: "danger", onSelect: () => disconnectApp(a) }],
              { label: `Actions for ${a.name}`, title: a.name },
            )}
          >
            <span className="lf-row-main">
              <span className="lf-row-title">{a.name}</span>
              <span className="lf-row-meta">
                {a.scopes.join(", ")} · connected {relativeTime(a.since)}
                {a.lastUsedAt ? ` · last used ${relativeTime(a.lastUsedAt)}` : ""}
                {a.webhooks ? ` · ${a.webhooks === 1 ? "1 webhook" : `${a.webhooks} webhooks`}, removed when disconnected` : ""}
              </span>
            </span>
            <span className="lf-row-side">
              <Button
                variant="ghost"
                size="sm"
                iconLeft={<Unplug size={15} strokeWidth={1.8} aria-hidden />}
                onClick={() => disconnectApp(a)}
              >
                Disconnect
              </Button>
            </span>
          </div>
        ))}
      </div>
    </Panel>
  );
}

export function DevelopersSection() {
  return (
    <>
      <McpPanel />
      <AppsPanel />
      <KeysPanel />
    </>
  );
}
