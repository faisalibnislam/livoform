"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { ArrowRight, Copy } from "lucide-react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { Badge, Button, EmptyState, Textarea } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";
import { useContextMenu } from "@/components/ui/ContextMenu";
import { copyWithToast } from "@/lib/clipboard";
import { fullTime, relativeTime } from "@/components/app/bits";

/** Support tickets. A reply goes out as Livoform, under the person's own name. */
export function AdminSupport() {
  const toast = useToast();
  const tickets = useQuery(api.admin.tickets, {});
  const reply = useMutation(api.admin.replyToTicket);
  const [open, setOpen] = useState<Id<"tickets"> | null>(null);
  const [body, setBody] = useState("");
  const menu = useContextMenu();

  const current = tickets?.find((t) => t._id === open) ?? null;

  if (tickets && tickets.length === 0) {
    return (
      <section className="lf-panel">
        <EmptyState title="No tickets" description="Questions customers send appear here." />
      </section>
    );
  }

  const openTicket = (id: Id<"tickets">) => {
    setOpen(id);
    setBody("");
  };

  return (
    <div className="lf-resp-layout">
      <section className="lf-panel" data-pad="none">
        <div className="lf-rows">
          {(tickets ?? []).map((t) => (
            <div
              key={t._id}
              className="lf-row"
              role="button"
              tabIndex={0}
              onClick={() => openTicket(t._id)}
              {...menu(
                () => [
                  { label: "Open", icon: <ArrowRight size={16} aria-hidden />, onSelect: () => openTicket(t._id) },
                  {
                    label: "Copy email",
                    icon: <Copy size={16} aria-hidden />,
                    divide: true,
                    onSelect: () => copyWithToast(t.fromEmail, "Email copied", toast),
                  },
                ],
                { label: `Actions for ${t.subject}`, title: t.subject },
              )}
              onKeyDown={(e) => {
                if (e.key === "Enter") setOpen(t._id);
              }}
              style={open === t._id ? { background: "var(--blue-50)" } : undefined}
            >
              <span className="lf-row-main">
                <span className="lf-row-title">{t.subject}</span>
                <span className="lf-row-meta">
                  {t.fromName} · {t.fromEmail} · {relativeTime(t.openedAt)}
                </span>
              </span>
              <span className="lf-row-side" style={{ display: "inline-flex", gap: 6 }}>
                {t.priority && <Badge tone="error">Priority</Badge>}
                <Badge
                  tone={t.state === "open" ? "warning" : t.state === "answered" ? "info" : "neutral"}
                >
                  {t.state === "open" ? "Open" : t.state === "answered" ? "Answered" : "Closed"}
                </Badge>
              </span>
            </div>
          ))}
        </div>
      </section>

      <aside className="lf-panel" style={{ position: "sticky", top: 24 }}>
        {!current ? (
          <p style={{ margin: 0, fontSize: 14, color: "var(--color-text-tertiary)" }}>
            Pick a ticket and the thread opens here.
          </p>
        ) : (
          <>
            <h3 style={{ marginBottom: 2 }}>{current.subject}</h3>
            <p className="lf-panel-lede">
              {current.fromName} · {current.fromEmail}
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {current.messages.map((m, i) => (
                <div
                  key={i}
                  style={{
                    padding: "12px 14px",
                    borderRadius: "var(--radius-card-inner)",
                    background: "var(--neutral-50)",
                  }}
                >
                  <div style={{ fontSize: 13, color: "var(--color-text-tertiary)" }}>
                    {m.who} · {fullTime(m.at)}
                  </div>
                  <div style={{ marginTop: 5, fontSize: 14.5, lineHeight: 1.55 }}>{m.body}</div>
                </div>
              ))}
            </div>

            <div style={{ marginTop: 16 }}>
              <Textarea
                rows={4}
                value={body}
                aria-label="Your reply"
                placeholder="Answer plainly, and say what happens next."
                onChange={(e) => setBody(e.target.value)}
              />
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
              <Button
                disabled={!body.trim()}
                onClick={async () => {
                  await reply({ ticketId: current._id, body });
                  setBody("");
                  toast("Reply sent");
                }}
              >
                Send the reply
              </Button>
              <Button
                variant="secondary"
                disabled={!body.trim()}
                onClick={async () => {
                  await reply({ ticketId: current._id, body, close: true });
                  setBody("");
                  toast("Replied and closed");
                }}
              >
                Reply and close
              </Button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
